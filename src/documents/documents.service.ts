import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { CacheService } from '../cache/cache.service';
import { ContentEventsService } from '../cache/content-events.service';
import { MediaService } from '../media/media.service';
import { mediaUrl, presentMedia } from '../media/media.presenter';
import { AppError } from '../common/http/app-error';
import { Paginated, pageArgs } from '../common/http/paginated';
import { slugify } from '../common/utils/slug';
import { cleanMarkdown } from '../common/utils/markdown';
import { publishedNow } from '../common/utils/dates';
import { isPublic, publishData } from '../common/utils/publishing';
import { CreateDocumentDto, DocumentAdminQueryDto, DocumentPublicQueryDto, UpdateDocumentDto } from './dto/document.dto';

const include = { file: true, coverMedia: true };
type Doc = Prisma.DocumentGetPayload<{ include: typeof include }>;

/** Openly shared PDF library (Rocket Science and future collections). */
@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
    private readonly events: ContentEventsService,
    private readonly media: MediaService,
  ) {}

  // ── Admin ────────────────────────────────────────────────

  async adminList(q: DocumentAdminQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.DocumentWhereInput = {
      collection: q.collection ?? 'rocket-science',
      ...(q.status && { status: q.status }),
      ...(q.q && { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { topic: { contains: q.q, mode: 'insensitive' } }, { authors: { contains: q.q, mode: 'insensitive' } }] }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.document.findMany({ where, skip, take, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }], include }),
      this.prisma.document.count({ where }),
    ]);
    return new Paginated(items.map((d) => this.presentAdmin(d)), total, page, limit);
  }

  async topics(collection = 'rocket-science', publicOnly = false) {
    const rows = await this.prisma.document.findMany({
      where: { collection, topic: { not: null }, ...(publicOnly && publishedNow()) },
      distinct: ['topic'],
      select: { topic: true },
      orderBy: { topic: 'asc' },
    });
    return rows.map((r) => r.topic as string);
  }

  async adminGet(id: string) {
    const d = await this.prisma.document.findUnique({ where: { id }, include });
    if (!d) throw AppError.notFound('Document');
    return this.presentAdmin(d);
  }

  private async findOrThrow(id: string) {
    const d = await this.prisma.document.findUnique({ where: { id } });
    if (!d) throw AppError.notFound('Document');
    return d;
  }

  private async assertPdf(id: string) {
    const asset = await this.media.assertAttachable(id);
    if (asset.mimeType !== 'application/pdf') throw new AppError('VALIDATION_ERROR', 'The document file must be a PDF.', HttpStatus.UNPROCESSABLE_ENTITY, ['fileMediaId']);
  }

  async create(dto: CreateDocumentDto, userId: string) {
    await this.assertPdf(dto.fileMediaId);
    if (dto.coverMediaId) await this.media.assertAttachable(dto.coverMediaId, 'image');
    const d = await this.prisma.$transaction(async (tx) => {
      const created = await tx.document.create({
        data: { ...this.toData(dto), title: dto.title, fileMediaId: dto.fileMediaId, slug: dto.slug ?? slugify(dto.title), status: 'draft', createdBy: userId } as Prisma.DocumentUncheckedCreateInput,
      });
      await this.audit.record({ action: 'document.created', entityType: 'document', entityId: created.id, after: created }, tx);
      return created;
    });
    return this.adminGet(d.id);
  }

  async update(id: string, dto: UpdateDocumentDto) {
    const before = await this.findOrThrow(id);
    if (dto.fileMediaId) await this.assertPdf(dto.fileMediaId);
    if (dto.coverMediaId) await this.media.assertAttachable(dto.coverMediaId, 'image');
    const after = await this.prisma.$transaction(async (tx) => {
      const u = await tx.document.update({ where: { id }, data: this.toData(dto) as Prisma.DocumentUncheckedUpdateInput });
      await this.audit.record({ action: 'document.updated', entityType: 'document', entityId: id, before, after: u }, tx);
      return u;
    });
    await this.changed(before, after);
    return this.adminGet(id);
  }

  async setStatus(id: string, status: 'published' | 'draft' | 'archived', at?: Date) {
    const before = await this.findOrThrow(id);
    if (status === 'published' && !before.summary) throw AppError.validation('Add a summary before publishing.', ['summary']);
    const after = await this.prisma.$transaction(async (tx) => {
      const u = await tx.document.update({ where: { id }, data: status === 'published' ? publishData(before, at) : { status } });
      await this.audit.record({ action: `document.${status === 'draft' ? 'unpublished' : status}`, entityType: 'document', entityId: id, before: { status: before.status }, after: { status: u.status, publishedAt: u.publishedAt } }, tx);
      return u;
    });
    await this.changed(before, after);
    return this.adminGet(id);
  }

  private async changed(before: { status: never | string; publishedAt: Date | null; slug: string; collection: string }, after: { status: string; publishedAt: Date | null; slug: string }) {
    await this.events.changed({
      domain: 'documents',
      wasPublic: isPublic(before as never),
      isPublic: isPublic(after as never),
      slug: after.slug,
      extraTags: [before.collection, ...(before.slug !== after.slug ? [`documents:${before.slug}`] : [])],
    });
  }

  // ── Public ───────────────────────────────────────────────

  async publicList(q: DocumentPublicQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const collection = q.collection ?? 'rocket-science';
    const r = await this.cache.wrap(`public:documents:list:${JSON.stringify({ ...q, collection, page, limit })}`, 120, async () => {
      const where: Prisma.DocumentWhereInput = {
        ...publishedNow(),
        collection,
        ...(q.topic && { topic: q.topic }),
        ...(q.level && { level: q.level }),
        ...(q.featured !== undefined && { isFeatured: q.featured }),
        ...(q.q && { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { summary: { contains: q.q, mode: 'insensitive' } }, { authors: { contains: q.q, mode: 'insensitive' } }] }),
      };
      const [items, total, topics] = await Promise.all([
        this.prisma.document.findMany({ where, skip, take, orderBy: [{ sortOrder: 'asc' }, { publishedAt: 'desc' }], include }),
        this.prisma.document.count({ where }),
        this.topics(collection, true),
      ]);
      return { items: items.map((d) => this.presentPublic(d)), total, topics };
    });
    return new Paginated(r.items, r.total, page, limit, { topics: r.topics });
  }

  async publicGet(slug: string) {
    return this.cache.wrap(`public:documents:detail:${slug}`, 120, async () => {
      const d = await this.prisma.document.findFirst({ where: { slug, ...publishedNow() }, include });
      if (!d) throw AppError.notFound('Document');
      const related = await this.prisma.document.findMany({
        where: { ...publishedNow(), collection: d.collection, id: { not: d.id }, ...(d.topic ? { topic: d.topic } : {}) },
        take: 3,
        orderBy: { sortOrder: 'asc' },
        include,
      });
      return { ...this.presentPublic(d), descriptionMd: d.descriptionMd, seoTitle: d.seoTitle, seoDescription: d.seoDescription, sourceUrl: d.sourceUrl, updatedAt: d.updatedAt, related: related.map((x) => this.presentPublic(x)) };
    });
  }

  /** Counts a download and returns the file URL to redirect to. */
  async download(slug: string, count = true) {
    const d = await this.prisma.document.findFirst({ where: { slug, ...publishedNow() }, include: { file: true } });
    if (!d || (d.file.status !== 'ready' && d.file.status !== 'archived')) throw AppError.notFound('Document');
    if (count) await this.prisma.document.update({ where: { id: d.id }, data: { downloadCount: { increment: 1 } } });
    return mediaUrl(d.file.objectKey, d.file.provider);
  }

  // ── Mapping ──────────────────────────────────────────────

  private toData(dto: UpdateDocumentDto): Record<string, unknown> {
    return { ...dto, ...(dto.descriptionMd !== undefined && { descriptionMd: cleanMarkdown(dto.descriptionMd) }) };
  }

  private fileInfo(d: Doc) {
    return d.file.status === 'ready' || d.file.status === 'archived'
      ? { url: mediaUrl(d.file.objectKey, d.file.provider), byteSize: Number(d.file.byteSize), filename: d.file.originalFilename, mimeType: d.file.mimeType }
      : null;
  }

  private presentPublic(d: Doc) {
    return {
      id: d.id,
      slug: d.slug,
      collection: d.collection,
      title: d.title,
      summary: d.summary,
      topic: d.topic,
      level: d.level,
      authors: d.authors,
      publisher: d.publisher,
      publishedYear: d.publishedYear,
      license: d.license,
      tags: d.tags,
      isFeatured: d.isFeatured,
      downloadCount: d.downloadCount,
      publishedAt: d.publishedAt,
      file: this.fileInfo(d),
      coverImage: presentMedia(d.coverMedia),
    };
  }

  private presentAdmin(d: Doc) {
    return { ...d, file: this.media.toAdmin(d.file), coverMedia: d.coverMedia ? this.media.toAdmin(d.coverMedia) : null };
  }
}
