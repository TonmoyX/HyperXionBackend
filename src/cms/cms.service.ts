import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { CacheService } from '../cache/cache.service';
import { ContentEventsService } from '../cache/content-events.service';
import { presentMedia } from '../media/media.presenter';
import { AppError } from '../common/http/app-error';
import { Paginated, pageArgs } from '../common/http/paginated';
import { slugify } from '../common/utils/slug';
import { publishedNow } from '../common/utils/dates';
import { isPublic } from '../common/utils/publishing';
import { AdminListQueryDto } from '../common/dto/list-query.dto';
import { SETTING_KEYS, SETTING_SCHEMAS, validateSection, type SettingKey } from './blocks';
import { CreateNavItemDto, CreatePageDto, SectionInputDto, UpdateNavItemDto, UpdatePageDto } from './dto/cms.dto';

const HREF_OK = (v: string) => /^\/(?!\/)/.test(v) || /^https?:\/\//i.test(v) || /^mailto:/i.test(v) || v.startsWith('#');

/** Pages + structured sections, navigation menus and site settings. */
@Injectable()
export class CmsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
    private readonly events: ContentEventsService,
  ) {}

  // ── Pages ────────────────────────────────────────────────

  async adminPages(q: AdminListQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.PageWhereInput = {
      ...(q.status && { status: q.status }),
      ...(q.q && { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { slug: { contains: q.q, mode: 'insensitive' } }] }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.page.findMany({ where, skip, take, orderBy: [{ pageType: 'asc' }, { title: 'asc' }], include: { _count: { select: { sections: true } } } }),
      this.prisma.page.count({ where }),
    ]);
    return new Paginated(items, total, page, limit);
  }

  async adminPage(id: string) {
    const page = await this.prisma.page.findUnique({ where: { id }, include: { sections: { orderBy: { position: 'asc' } } } });
    if (!page) throw AppError.notFound('Page');
    return page;
  }

  async createPage(dto: CreatePageDto) {
    const sections = this.validateSections(dto.sections ?? []);
    const page = await this.prisma.$transaction(async (tx) => {
      const p = await tx.page.create({
        data: {
          title: dto.title,
          slug: dto.slug ?? slugify(dto.title),
          pageType: dto.pageType ?? 'standard',
          seoTitle: dto.seoTitle,
          seoDescription: dto.seoDescription,
          status: 'draft',
          sections: { create: sections.map((s, i) => ({ sectionKey: s.sectionKey, contentJson: s.contentJson as Prisma.InputJsonValue, isEnabled: s.isEnabled ?? true, position: i })) },
        },
      });
      await this.audit.record({ action: 'page.created', entityType: 'page', entityId: p.id, after: { ...p, sections } }, tx);
      return p;
    });
    return this.adminPage(page.id);
  }

  async updatePage(id: string, dto: UpdatePageDto) {
    const before = await this.adminPage(id);
    const sections = dto.sections ? this.validateSections(dto.sections) : undefined;
    const after = await this.prisma.$transaction(async (tx) => {
      const { sections: _s, ...fields } = dto;
      void _s;
      const p = await tx.page.update({ where: { id }, data: fields });
      if (sections) {
        await tx.pageSection.deleteMany({ where: { pageId: id } });
        await tx.pageSection.createMany({
          data: sections.map((s, i) => ({ pageId: id, sectionKey: s.sectionKey, contentJson: s.contentJson as Prisma.InputJsonValue, isEnabled: s.isEnabled ?? true, position: i })),
        });
      }
      await this.audit.record({ action: 'page.updated', entityType: 'page', entityId: id, before, after: { ...p, sections: sections ?? before.sections } }, tx);
      return p;
    });
    await this.pageChanged(before, after);
    return this.adminPage(id);
  }

  async setPageStatus(id: string, status: 'published' | 'draft' | 'archived') {
    const before = await this.adminPage(id);
    if (status !== 'published' && before.pageType === 'home') throw AppError.invalidState('The homepage cannot be unpublished or archived.');
    const after = await this.prisma.$transaction(async (tx) => {
      const p = await tx.page.update({ where: { id }, data: { status, ...(status === 'published' && { publishedAt: before.publishedAt ?? new Date() }) } });
      await this.audit.record({ action: `page.${status === 'draft' ? 'unpublished' : status}`, entityType: 'page', entityId: id, before: { status: before.status }, after: { status } }, tx);
      return p;
    });
    await this.pageChanged(before, after);
    return this.adminPage(id);
  }

  private validateSections(sections: SectionInputDto[]) {
    const errors: string[] = [];
    const out = sections.map((s) => {
      const r = validateSection(s.sectionKey, s.contentJson);
      if (!r.ok) {
        errors.push(...r.errors);
        return s;
      }
      return { ...s, contentJson: r.value };
    });
    if (errors.length) throw AppError.validation('One or more page sections are invalid.', errors);
    return out;
  }

  private async pageChanged(before: { status: string; publishedAt: Date | null; slug: string }, after: { status: string; publishedAt: Date | null; slug: string }) {
    await this.events.changed({ domain: 'pages', wasPublic: isPublic(before as never), isPublic: isPublic(after as never), slug: after.slug, extraTags: before.slug !== after.slug ? [`pages:${before.slug}`] : [] });
  }

  async publicPage(slug: string) {
    return this.cache.wrap(`public:pages:${slug}`, 300, async () => {
      const page = await this.prisma.page.findFirst({
        where: { slug, ...publishedNow() },
        include: { sections: { where: { isEnabled: true }, orderBy: { position: 'asc' } } },
      });
      if (!page) throw AppError.notFound('Page');
      // Resolve media references inside blocks to public URLs.
      const ids = new Set<string>();
      for (const s of page.sections) {
        const c = s.contentJson as Record<string, unknown>;
        for (const k of ['backgroundMediaId', 'imageMediaId', 'mediaId']) if (typeof c[k] === 'string') ids.add(c[k] as string);
      }
      const assets = ids.size ? await this.prisma.mediaAsset.findMany({ where: { id: { in: [...ids] } } }) : [];
      const map = new Map(assets.map((a) => [a.id, presentMedia(a)]));
      return {
        id: page.id,
        slug: page.slug,
        title: page.title,
        pageType: page.pageType,
        seoTitle: page.seoTitle,
        seoDescription: page.seoDescription,
        publishedAt: page.publishedAt,
        updatedAt: page.updatedAt,
        sections: page.sections.map((s) => {
          const c = { ...(s.contentJson as Record<string, unknown>) };
          if (typeof c.backgroundMediaId === 'string') c.backgroundMedia = map.get(c.backgroundMediaId) ?? null;
          if (typeof c.mediaId === 'string') c.media = map.get(c.mediaId) ?? null;
          if (typeof c.imageMediaId === 'string') c.image = map.get(c.imageMediaId) ?? null;
          return { id: s.id, sectionKey: s.sectionKey, position: s.position, content: c };
        }),
      };
    });
  }

  // ── Navigation ───────────────────────────────────────────

  adminNavigation() {
    return this.prisma.navigationItem.findMany({ orderBy: [{ location: 'asc' }, { sortOrder: 'asc' }] });
  }

  async createNav(dto: CreateNavItemDto) {
    if (!HREF_OK(dto.href)) throw AppError.validation('Link must be a site path (/…), http(s) URL or mailto:');
    const item = await this.prisma.navigationItem.create({ data: { ...dto, isExternal: dto.isExternal ?? /^https?:/i.test(dto.href) } });
    await this.audit.record({ action: 'navigation.created', entityType: 'navigation_item', entityId: item.id, after: item });
    await this.events.changed({ domain: 'navigation', wasPublic: false, isPublic: item.isEnabled });
    return item;
  }

  async updateNav(id: string, dto: UpdateNavItemDto) {
    if (dto.href && !HREF_OK(dto.href)) throw AppError.validation('Link must be a site path (/…), http(s) URL or mailto:');
    if (dto.parentId === id) throw AppError.validation('An item cannot be its own parent.');
    const before = await this.prisma.navigationItem.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Navigation item');
    const after = await this.prisma.navigationItem.update({ where: { id }, data: dto });
    await this.audit.record({ action: 'navigation.updated', entityType: 'navigation_item', entityId: id, before, after });
    await this.events.changed({ domain: 'navigation', wasPublic: before.isEnabled, isPublic: after.isEnabled });
    return after;
  }

  async deleteNav(id: string) {
    const before = await this.prisma.navigationItem.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Navigation item');
    await this.prisma.navigationItem.delete({ where: { id } });
    await this.audit.record({ action: 'navigation.deleted', entityType: 'navigation_item', entityId: id, before });
    await this.events.changed({ domain: 'navigation', wasPublic: before.isEnabled, isPublic: false });
    return { deleted: true };
  }

  async publicNavigation() {
    return this.cache.wrap('public:navigation:all', 300, async () => {
      const items = await this.prisma.navigationItem.findMany({ where: { isEnabled: true }, orderBy: { sortOrder: 'asc' } });
      const build = (location: string, parentId: string | null): unknown[] =>
        items
          .filter((i) => i.location === location && i.parentId === parentId)
          .map((i) => ({ id: i.id, label: i.label, href: i.href, isExternal: i.isExternal, children: build(location, i.id) }));
      return { header: build('header', null), footer: build('footer', null) };
    });
  }

  // ── Settings ─────────────────────────────────────────────

  async adminSettings() {
    const rows = await this.prisma.siteSetting.findMany({ orderBy: { key: 'asc' } });
    return { values: Object.fromEntries(rows.map((r) => [r.key, r.value])), keys: SETTING_KEYS, updatedAt: Object.fromEntries(rows.map((r) => [r.key, r.updatedAt])) };
  }

  async updateSettings(values: Record<string, unknown>, userId: string) {
    const errors: string[] = [];
    const parsed: [SettingKey, unknown][] = [];
    for (const [key, value] of Object.entries(values)) {
      const schema = SETTING_SCHEMAS[key as SettingKey];
      if (!schema) {
        errors.push(`Unknown setting "${key}".`);
        continue;
      }
      const r = schema.safeParse(value);
      if (!r.success) errors.push(...r.error.issues.map((i) => `${key}.${i.path.join('.')}: ${i.message}`));
      else parsed.push([key as SettingKey, r.data]);
    }
    if (errors.length) throw AppError.validation('Settings are invalid.', errors);
    await this.prisma.$transaction(async (tx) => {
      for (const [key, value] of parsed) {
        const before = await tx.siteSetting.findUnique({ where: { key } });
        await tx.siteSetting.upsert({
          where: { key },
          create: { key, value: value as Prisma.InputJsonValue, updatedBy: userId },
          update: { value: value as Prisma.InputJsonValue, updatedBy: userId },
        });
        await this.audit.record({ action: 'settings.updated', entityType: 'site_setting', entityId: key, before: before?.value, after: value }, tx);
      }
    });
    await this.events.changed({ domain: 'site', wasPublic: true, isPublic: true });
    return this.adminSettings();
  }

  async publicSettings() {
    return this.cache.wrap('public:site:settings', 300, async () => {
      const rows = await this.prisma.siteSetting.findMany({ where: { isPublic: true } });
      const values = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, Record<string, unknown>>;
      const mediaIds = [values['site.seo']?.ogImageMediaId, values['site.identity']?.logoMediaId, values['site.music']?.audioMediaId].filter((x): x is string => typeof x === 'string');
      const assets = mediaIds.length ? await this.prisma.mediaAsset.findMany({ where: { id: { in: mediaIds } } }) : [];
      const m = new Map(assets.map((a) => [a.id, presentMedia(a)]));
      if (values['site.seo']?.ogImageMediaId) values['site.seo'].ogImage = m.get(values['site.seo'].ogImageMediaId as string) ?? null;
      if (values['site.identity']?.logoMediaId) values['site.identity'].logo = m.get(values['site.identity'].logoMediaId as string) ?? null;
      // Background music: only exposed when switched on and the file is ready.
      if (values['site.music']) {
        const audio = values['site.music'].enabled && values['site.music'].audioMediaId ? (m.get(values['site.music'].audioMediaId as string) ?? null) : null;
        values['site.music'] = { ...values['site.music'], audio };
      }
      return values;
    });
  }
}
