import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { JobsService } from '../jobs/jobs.service';
import { AppError } from '../common/http/app-error';
import { Paginated, pageArgs } from '../common/http/paginated';
import { sha256 } from '../common/utils/crypto';
import { ALLOWED_MEDIA, sniffMime, validateDeclaredUpload } from './media-rules';
import { StorageRegistry } from './storage/storage.registry';
import { CreateUploadUrlDto, MediaQueryDto, UpdateMediaDto } from './dto/media.dto';
import { mediaUrl, presentMedia, type Variants } from './media.presenter';
import { HttpStatus } from '@nestjs/common';

const UPLOAD_URL_TTL_SECONDS = 15 * 60;
const STALE_PENDING_HOURS = 2;
const RENDITIONS = [
  { name: 'thumb', width: 320 },
  { name: 'small', width: 640 },
  { name: 'medium', width: 1280 },
  { name: 'large', width: 1920 },
];

@Injectable()
export class MediaService implements OnModuleInit {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly jobs: JobsService,
    readonly storage: StorageRegistry,
  ) {}

  onModuleInit() {
    this.jobs.register('process-media', (d: { mediaId: string }) => this.process(d.mediaId));
    this.jobs.register('cleanup-uploads', () => this.cleanupStaleUploads());
  }

  // ── Upload flow ────────────────────────────────────────────

  /** Steps 2-3: validate the request, create a pending record and issue a short-lived upload URL. */
  async createUploadUrl(dto: CreateUploadUrlDto, userId: string) {
    const check = validateDeclaredUpload(dto.mimeType, dto.byteSize);
    if (!check.ok) throw new AppError('UPLOAD_INVALID', check.reason, HttpStatus.UNPROCESSABLE_ENTITY);
    const id = randomUUID();
    const now = new Date();
    const target = this.storage.active();
    const objectKey = `uploads/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${id}.${check.rule.ext}`;

    const asset = await this.prisma.mediaAsset.create({
      data: {
        id,
        uploadedBy: userId,
        provider: target.name,
        bucket: target.bucket,
        objectKey,
        kind: check.rule.kind,
        originalFilename: dto.filename.replace(/[\\/\0]/g, '_').slice(0, 255),
        mimeType: dto.mimeType,
        byteSize: BigInt(dto.byteSize),
        status: 'pending',
        altText: dto.altText,
        caption: dto.caption,
        credit: dto.credit,
        license: dto.license,
        sourceUrl: dto.sourceUrl,
      },
    });
    // Direct browser → R2 upload needs a bucket CORS rule; until one is detected, relay the file through the API.
    const relay = target.name === 'r2' && !this.storage.config.corsConfiguredAt;
    const upload = await (relay ? this.storage.local : target).createUploadUrl(objectKey, dto.mimeType, dto.byteSize, UPLOAD_URL_TTL_SECONDS);
    await this.audit.record({ action: 'media.upload_requested', entityType: 'media', entityId: asset.id, after: { filename: asset.originalFilename, mimeType: asset.mimeType, byteSize: dto.byteSize, intendedUse: dto.intendedUse } });
    return { mediaId: asset.id, upload };
  }

  /** Step 5: verify the uploaded object exists, matches size/signature and belongs to this user. */
  async completeUpload(id: string, userId: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw AppError.notFound('Media');
    if (asset.uploadedBy && asset.uploadedBy !== userId) throw AppError.forbidden('You can only complete your own uploads.');
    if (asset.status !== 'pending') throw AppError.invalidState(`Upload is already ${asset.status}.`);

    const store = this.storage.get(asset.provider);
    const info = await store.head(asset.objectKey);
    if (!info) throw new AppError('UPLOAD_INVALID', 'Uploaded file was not found in storage.', HttpStatus.UNPROCESSABLE_ENTITY);
    const rule = ALLOWED_MEDIA[asset.mimeType];
    const fail = async (reason: string) => {
      await store.delete(asset.objectKey).catch(() => undefined);
      await this.prisma.mediaAsset.update({ where: { id }, data: { status: 'failed', failureReason: reason } });
      await this.audit.record({ action: 'media.upload_rejected', entityType: 'media', entityId: id, after: { reason } });
      return new AppError('UPLOAD_INVALID', reason, HttpStatus.UNPROCESSABLE_ENTITY);
    };
    if (info.size !== Number(asset.byteSize)) throw await fail('Uploaded size does not match the declared size.');
    if (info.size > rule.maxBytes) throw await fail('Uploaded file exceeds the size limit.');
    const head = await store.getRange(asset.objectKey, 64);
    const sniffed = sniffMime(head);
    if (sniffed !== asset.mimeType) throw await fail(`File content (${sniffed ?? 'unknown'}) does not match declared type ${asset.mimeType}.`);

    const updated = await this.prisma.mediaAsset.update({ where: { id }, data: { status: 'processing' } });
    await this.jobs.enqueue('process-media', { mediaId: id });
    await this.audit.record({ action: 'media.upload_completed', entityType: 'media', entityId: id });
    return this.toAdmin(updated);
  }

  /** Step 6 (worker): checksum, dimensions and optimized WebP/AVIF renditions. */
  async process(id: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset || asset.status !== 'processing') return;
    try {
      const store = this.storage.get(asset.provider);
      const original = await store.get(asset.objectKey);
      const checksum = sha256(original);
      if (asset.kind !== 'image') {
        await this.prisma.mediaAsset.update({ where: { id }, data: { status: 'ready', checksumSha256: checksum } });
        return;
      }
      const image = sharp(original, { failOn: 'error', limitInputPixels: 268_402_689 });
      const meta = await image.metadata();
      if (!meta.width || !meta.height) throw new Error('Unable to read image dimensions');
      const variants: Variants = {};
      for (const r of RENDITIONS) {
        if (r.width > meta.width && r.name !== 'thumb') continue;
        const { data, info } = await sharp(original).rotate().resize({ width: Math.min(r.width, meta.width), withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
        const key = `variants/${id}/${r.name}.webp`;
        await store.put(key, data, 'image/webp');
        variants[r.name] = { key, width: info.width, height: info.height, format: 'webp' };
      }
      const avif = await sharp(original).rotate().resize({ width: Math.min(1280, meta.width), withoutEnlargement: true }).avif({ quality: 55 }).toBuffer({ resolveWithObject: true });
      const avifKey = `variants/${id}/medium.avif`;
      await store.put(avifKey, avif.data, 'image/avif');
      variants['medium_avif'] = { key: avifKey, width: avif.info.width, height: avif.info.height, format: 'avif' };

      await this.prisma.mediaAsset.update({
        where: { id },
        data: { status: 'ready', checksumSha256: checksum, width: meta.width, height: meta.height, variants: variants as unknown as Prisma.InputJsonValue },
      });
      this.logger.log(`Processed media ${id} (${Object.keys(variants).length} renditions)`);
    } catch (e) {
      const reason = (e as Error).message.slice(0, 300);
      await this.prisma.mediaAsset.update({ where: { id }, data: { status: 'failed', failureReason: reason } });
      this.logger.error(`Media ${id} processing failed: ${reason}`);
    }
  }

  /** Development-only receiver for local "pre-signed" uploads. */
  async receiveLocalUpload(claims: { key: string; mime: string; size: number }, body: Buffer, contentType?: string) {
    if (contentType && contentType.split(';')[0] !== claims.mime) throw new AppError('UPLOAD_INVALID', 'Content-Type does not match the signed upload.', HttpStatus.UNPROCESSABLE_ENTITY);
    if (body.length !== claims.size) throw new AppError('UPLOAD_INVALID', 'Body size does not match the signed upload.', HttpStatus.UNPROCESSABLE_ENTITY);
    const asset = await this.prisma.mediaAsset.findUnique({ where: { objectKey: claims.key } });
    if (!asset || asset.status !== 'pending') throw AppError.invalidState('Upload is not pending.');
    // Disk-backed providers store the file here; cloud providers (R2 without CORS) receive it relayed by the API.
    const store = this.storage.get(asset.provider);
    await store.put(claims.key, body, claims.mime);
  }

  // ── Library ───────────────────────────────────────────────

  async list(q: MediaQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.MediaAssetWhereInput = {
      ...(q.kind && { kind: q.kind }),
      ...(q.status ? { status: q.status } : { status: { not: 'archived' } }),
      ...(q.q && {
        OR: [
          { originalFilename: { contains: q.q, mode: 'insensitive' } },
          { altText: { contains: q.q, mode: 'insensitive' } },
          { caption: { contains: q.q, mode: 'insensitive' } },
          { credit: { contains: q.q, mode: 'insensitive' } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.mediaAsset.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
      this.prisma.mediaAsset.count({ where }),
    ]);
    return new Paginated(items.map((a) => this.toAdmin(a)), total, page, limit);
  }

  async get(id: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id }, include: { uploader: { select: { id: true, displayName: true } } } });
    if (!asset) throw AppError.notFound('Media');
    const usage = await this.usage(id);
    return { ...this.toAdmin(asset), uploader: asset.uploader, usage, inUse: usageCount(usage) > 0 };
  }

  /** Every place a media asset is referenced — used to block destructive deletes. */
  async usage(id: string) {
    const [bodies, missions, craft, articles, questions, options, pages, settings, documents] = await Promise.all([
      this.prisma.bodyMedia.findMany({ where: { mediaAssetId: id }, select: { role: true, body: { select: { id: true, name: true } } } }),
      this.prisma.missionMedia.findMany({ where: { mediaAssetId: id }, select: { role: true, mission: { select: { id: true, title: true } } } }),
      this.prisma.spacecraftMedia.findMany({ where: { mediaAssetId: id }, select: { role: true, spacecraft: { select: { id: true, name: true } } } }),
      this.prisma.article.findMany({ where: { coverMediaId: id }, select: { id: true, title: true } }),
      this.prisma.question.findMany({ where: { mediaAssetId: id }, select: { id: true, quizId: true, quiz: { select: { title: true } } } }),
      this.prisma.answerOption.findMany({ where: { mediaAssetId: id }, select: { id: true, question: { select: { quizId: true, quiz: { select: { title: true } } } } } }),
      // CMS blocks and settings store media ids inside JSON.
      this.prisma.$queryRaw<{ id: string; title: string }[]>`
        SELECT DISTINCT p.id, p.title FROM page_sections s JOIN pages p ON p.id = s.page_id
        WHERE s.content_json::text LIKE ${'%' + id + '%'}`,
      this.prisma.$queryRaw<{ key: string }[]>`SELECT key FROM site_settings WHERE value::text LIKE ${'%' + id + '%'}`,
      this.prisma.document.findMany({ where: { OR: [{ fileMediaId: id }, { coverMediaId: id }] }, select: { id: true, title: true, fileMediaId: true } }),
    ]);
    return {
      celestialBodies: bodies.map((b) => ({ ...b.body, role: b.role })),
      missions: missions.map((m) => ({ ...m.mission, role: m.role })),
      spacecraft: craft.map((c) => ({ ...c.spacecraft, role: c.role })),
      articles,
      quizzes: [...questions.map((q) => ({ id: q.quizId, title: q.quiz.title })), ...options.map((o) => ({ id: o.question.quizId, title: o.question.quiz.title }))].filter((q, i, a) => a.findIndex((x) => x.id === q.id) === i),
      pages,
      settings: settings.map((r) => r.key),
      documents: documents.map((d) => ({ id: d.id, title: d.title, role: d.fileMediaId === id ? 'pdf' : 'cover' })),
    };
  }

  /**
   * Permanently deletes an unused asset: the database record first (with an audit entry, in one
   * transaction), then the original object and every rendition from storage (local disk, S3 or
   * Cloudflare R2). Storage deletions are retried; anything left over is reported, never silent.
   */
  async deletePermanently(id: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw AppError.notFound('Media');
    const usage = await this.usage(id);
    if (usageCount(usage) > 0) {
      throw new AppError('CONFLICT', 'This media is still in use. Remove it from the listed items before deleting it permanently.', HttpStatus.CONFLICT, describeUsage(usage));
    }
    const keys = [asset.objectKey, ...Object.values((asset.variants as Variants | null) ?? {}).map((v) => v.key)];
    await this.prisma.$transaction(async (tx) => {
      await tx.mediaAsset.delete({ where: { id } });
      await this.audit.record(
        {
          action: 'media.deleted_permanently',
          entityType: 'media',
          entityId: id,
          before: { filename: asset.originalFilename, mimeType: asset.mimeType, byteSize: Number(asset.byteSize), provider: asset.provider, bucket: asset.bucket, objectKeys: keys, credit: asset.credit, license: asset.license },
        },
        tx,
      );
    });
    const store = this.storage.get(asset.provider);
    const failed: string[] = [];
    for (const key of keys) {
      let ok = false;
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        try {
          await store.delete(key);
          ok = true;
        } catch (e) {
          if (attempt === 2) this.logger.error(`Could not delete ${store.name}:${key}: ${(e as Error).message}`);
          else await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        }
      }
      if (!ok) failed.push(key);
    }
    if (failed.length) await this.audit.record({ action: 'media.storage_delete_failed', entityType: 'media', entityId: id, after: { provider: store.name, objectKeys: failed } });
    return { deleted: true, provider: store.name, objectsDeleted: keys.length - failed.length, objectsFailed: failed };
  }

  async update(id: string, dto: UpdateMediaDto) {
    const before = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Media');
    const after = await this.prisma.mediaAsset.update({ where: { id }, data: dto });
    await this.audit.record({ action: 'media.updated', entityType: 'media', entityId: id, before: pickAttribution(before), after: pickAttribution(after) });
    return this.toAdmin(after);
  }

  /** Archive policy: assets are hidden from the library and cannot be newly attached; files are retained. */
  async archive(id: string) {
    const before = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Media');
    const after = await this.prisma.mediaAsset.update({ where: { id }, data: { status: 'archived' } });
    await this.audit.record({ action: 'media.archived', entityType: 'media', entityId: id, before: { status: before.status }, after: { status: 'archived' } });
    return this.toAdmin(after);
  }

  async assertAttachable(id: string, kind?: 'image') {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw AppError.notFound('Media');
    if (asset.status !== 'ready') throw AppError.invalidState('Media must finish processing before it can be attached.');
    if (kind && asset.kind !== kind) throw AppError.validation('Only images can be used here.');
    return asset;
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async scheduledCleanup() {
    await this.jobs.enqueue('cleanup-uploads', {});
  }

  /** Removes expired incomplete uploads (records + any partial objects). */
  async cleanupStaleUploads() {
    const cutoff = new Date(Date.now() - STALE_PENDING_HOURS * 3600_000);
    const stale = await this.prisma.mediaAsset.findMany({ where: { status: { in: ['pending', 'failed'] }, createdAt: { lt: cutoff } }, take: 200 });
    for (const a of stale) {
      await Promise.resolve().then(() => this.storage.get(a.provider).delete(a.objectKey)).catch(() => undefined);
      await this.prisma.mediaAsset.delete({ where: { id: a.id } }).catch(() => undefined);
    }
    if (stale.length) this.logger.log(`Cleaned up ${stale.length} stale uploads`);
  }

  toAdmin<T extends { id: string; objectKey: string; provider: string; byteSize: bigint; variants: Prisma.JsonValue }>(a: T) {
    const variants = (a.variants as Variants | null) ?? {};
    return {
      ...a,
      byteSize: Number(a.byteSize),
      url: mediaUrl(a.objectKey, a.provider),
      thumbnailUrl: variants.thumb ? mediaUrl(variants.thumb.key, a.provider) : null,
      variantUrls: Object.fromEntries(Object.entries(variants).map(([k, v]) => [k, mediaUrl(v.key, a.provider)])),
    };
  }
}

type Usage = Awaited<ReturnType<MediaService['usage']>>;

function usageCount(u: Usage) {
  return u.celestialBodies.length + u.missions.length + u.spacecraft.length + u.articles.length + u.quizzes.length + u.pages.length + u.settings.length + u.documents.length;
}

function describeUsage(u: Usage): string[] {
  return [
    ...u.celestialBodies.map((x) => `Celestial body: ${x.name} (${x.role})`),
    ...u.missions.map((x) => `Mission: ${x.title} (${x.role})`),
    ...u.spacecraft.map((x) => `Spacecraft: ${x.name} (${x.role})`),
    ...u.articles.map((x) => `Article cover: ${x.title}`),
    ...u.quizzes.map((x) => `Quiz: ${x.title}`),
    ...u.pages.map((x) => `CMS page: ${x.title}`),
    ...u.settings.map((k) => `Site setting: ${k}`),
    ...u.documents.map((d) => `Rocket Science document: ${d.title} (${d.role})`),
  ];
}

function pickAttribution(a: { altText: string | null; caption: string | null; credit: string | null; license: string | null; sourceUrl: string | null }) {
  return { altText: a.altText, caption: a.caption, credit: a.credit, license: a.license, sourceUrl: a.sourceUrl };
}

export { presentMedia };
