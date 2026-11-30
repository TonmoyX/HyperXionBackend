import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { CacheService } from '../cache/cache.service';
import { ContentEventsService } from '../cache/content-events.service';
import { MediaService } from '../media/media.service';
import { presentMedia } from '../media/media.presenter';
import { AppError } from '../common/http/app-error';
import { Paginated, pageArgs } from '../common/http/paginated';
import { slugify } from '../common/utils/slug';
import { cleanMarkdown } from '../common/utils/markdown';
import { publishedNow } from '../common/utils/dates';
import { isPublic } from '../common/utils/publishing';
import { ArticleAdminQueryDto, ArticlePublicQueryDto, CreateArticleDto, UpdateArticleDto } from './dto/article.dto';

const include = { coverMedia: true, author: { select: { id: true, displayName: true } } };

@Injectable()
export class ArticlesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
    private readonly events: ContentEventsService,
    private readonly media: MediaService,
  ) {}

  async adminList(q: ArticleAdminQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.ArticleWhereInput = {
      ...(q.status && { status: q.status }),
      ...(q.kind && { kind: q.kind }),
      ...(q.q && { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { slug: { contains: q.q, mode: 'insensitive' } }] }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.article.findMany({ where, skip, take, orderBy: { updatedAt: 'desc' }, include }),
      this.prisma.article.count({ where }),
    ]);
    return new Paginated(items.map((a) => ({ ...a, coverMedia: a.coverMedia ? this.media.toAdmin(a.coverMedia) : null })), total, page, limit);
  }

  async adminGet(id: string) {
    const a = await this.prisma.article.findUnique({ where: { id }, include });
    if (!a) throw AppError.notFound('Article');
    return { ...a, coverMedia: a.coverMedia ? this.media.toAdmin(a.coverMedia) : null };
  }

  async create(dto: CreateArticleDto, userId: string) {
    if (dto.coverMediaId) await this.media.assertAttachable(dto.coverMediaId, 'image');
    const a = await this.prisma.$transaction(async (tx) => {
      const created = await tx.article.create({ data: { ...dto, slug: dto.slug ?? slugify(dto.title), contentMd: cleanMarkdown(dto.contentMd), authorId: userId, status: 'draft' } });
      await this.audit.record({ action: 'article.created', entityType: 'article', entityId: created.id, after: created }, tx);
      return created;
    });
    return this.adminGet(a.id);
  }

  async update(id: string, dto: UpdateArticleDto) {
    const before = await this.prisma.article.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Article');
    if (dto.coverMediaId) await this.media.assertAttachable(dto.coverMediaId, 'image');
    const after = await this.prisma.$transaction(async (tx) => {
      const u = await tx.article.update({ where: { id }, data: { ...dto, ...(dto.contentMd !== undefined && { contentMd: cleanMarkdown(dto.contentMd) }) } });
      await this.audit.record({ action: 'article.updated', entityType: 'article', entityId: id, before, after: u }, tx);
      return u;
    });
    await this.events.changed({ domain: 'articles', wasPublic: isPublic(before), isPublic: isPublic(after), slug: after.slug, extraTags: before.slug !== after.slug ? [`articles:${before.slug}`] : [] });
    return this.adminGet(id);
  }

  async setStatus(id: string, status: 'published' | 'draft' | 'archived', at?: Date) {
    const before = await this.prisma.article.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Article');
    if (status === 'published' && (!before.contentMd || !before.summary)) throw AppError.validation('Add a summary and content before publishing.', ['summary', 'contentMd']);
    const after = await this.prisma.$transaction(async (tx) => {
      const u = await tx.article.update({ where: { id }, data: { status, ...(status === 'published' && { publishedAt: at ?? before.publishedAt ?? new Date() }) } });
      await this.audit.record({ action: `article.${status === 'draft' ? 'unpublished' : status}`, entityType: 'article', entityId: id, before: { status: before.status }, after: { status, publishedAt: u.publishedAt } }, tx);
      return u;
    });
    await this.events.changed({ domain: 'articles', wasPublic: isPublic(before), isPublic: isPublic(after), slug: after.slug });
    return this.adminGet(id);
  }

  async publicList(q: ArticlePublicQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const r = await this.cache.wrap(`public:articles:list:${JSON.stringify({ ...q, page, limit })}`, 120, async () => {
      const where: Prisma.ArticleWhereInput = {
        ...publishedNow(),
        ...(q.kind && { kind: q.kind }),
        ...(q.tag && { tags: { has: q.tag } }),
        ...(q.featured !== undefined && { isFeatured: q.featured }),
        ...(q.q && { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { summary: { contains: q.q, mode: 'insensitive' } }] }),
      };
      const [items, total] = await this.prisma.$transaction([
        this.prisma.article.findMany({ where, skip, take, orderBy: { publishedAt: 'desc' }, include }),
        this.prisma.article.count({ where }),
      ]);
      return { items: items.map((a) => this.card(a)), total };
    });
    return new Paginated(r.items, r.total, page, limit);
  }

  async publicGet(slug: string) {
    return this.cache.wrap(`public:articles:detail:${slug}`, 120, async () => {
      const a = await this.prisma.article.findFirst({ where: { slug, ...publishedNow() }, include });
      if (!a) throw AppError.notFound('Article');
      const related = await this.prisma.article.findMany({
        where: { ...publishedNow(), id: { not: a.id }, OR: [{ kind: a.kind }, ...(a.tags.length ? [{ tags: { hasSome: a.tags } }] : [])] },
        orderBy: { publishedAt: 'desc' },
        take: 3,
        include,
      });
      return { ...this.card(a), contentMd: a.contentMd, seoTitle: a.seoTitle, seoDescription: a.seoDescription, updatedAt: a.updatedAt, related: related.map((r) => this.card(r)) };
    });
  }

  private card(a: Prisma.ArticleGetPayload<{ include: typeof include }>) {
    return {
      id: a.id,
      slug: a.slug,
      title: a.title,
      kind: a.kind,
      summary: a.summary,
      tags: a.tags,
      isFeatured: a.isFeatured,
      publishedAt: a.publishedAt,
      author: a.author ? { displayName: a.author.displayName } : null,
      coverImage: presentMedia(a.coverMedia),
    };
  }
}
