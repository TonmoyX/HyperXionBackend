import { z } from 'zod';

/** Links must be site-relative paths or http(s) URLs — never javascript:/data: URIs. */
const href = z
  .string()
  .max(500)
  .refine((v) => /^\/(?!\/)/.test(v) || /^https?:\/\//i.test(v) || /^mailto:/i.test(v) || v.startsWith('#'), 'Link must be a site path (/…), http(s) URL or mailto:');
const text = (max: number) => z.string().trim().max(max);
const link = z.object({ label: text(60).min(1), href });
const limit = z.number().int().min(1).max(12).optional();
const mediaId = z.string().uuid().nullable().optional();

/** Structured CMS blocks. Unknown block types are rejected; no raw HTML/JS is accepted. */
export const SECTION_SCHEMAS = {
  hero: z.object({ eyebrow: text(80).optional(), title: text(160).min(1), subtitle: text(500).optional(), primaryCta: link.optional(), secondaryCta: link.optional(), backgroundMediaId: mediaId, imageMediaId: mediaId }),
  featured_bodies: z.object({ title: text(120).min(1), subtitle: text(400).optional(), limit }),
  featured_missions: z.object({ title: text(120).min(1), subtitle: text(400).optional(), limit }),
  latest_updates: z.object({ title: text(120).min(1), subtitle: text(400).optional(), limit }),
  roadmap_highlights: z.object({ title: text(120).min(1), subtitle: text(400).optional(), limit }),
  discoveries_quiz: z.object({ title: text(120).min(1), subtitle: text(400).optional(), articleLimit: limit, quizCta: link.optional() }),
  about: z.object({ title: text(120).min(1), bodyMd: text(10000), cta: link.optional(), mediaId }),
  rich_text: z.object({ title: text(160).optional(), bodyMd: text(50000) }),
  cta: z.object({ title: text(160).min(1), bodyMd: text(2000).optional(), button: link }),
  stats: z.object({ title: text(120).optional(), items: z.array(z.object({ label: text(60).min(1), value: text(40).min(1) })).max(8) }),
  faq: z.object({ title: text(120).optional(), items: z.array(z.object({ question: text(300).min(1), answerMd: text(5000) })).max(40) }),
  contact_info: z.object({ title: text(120).optional(), bodyMd: text(5000).optional(), email: z.string().email().optional(), address: text(300).optional() }),
} as const;

export type SectionKey = keyof typeof SECTION_SCHEMAS;
export const SECTION_KEYS = Object.keys(SECTION_SCHEMAS) as SectionKey[];

export function validateSection(key: string, content: unknown): { ok: true; value: Record<string, unknown> } | { ok: false; errors: string[] } {
  const schema = SECTION_SCHEMAS[key as SectionKey];
  if (!schema) return { ok: false, errors: [`Unknown section type "${key}". Allowed: ${SECTION_KEYS.join(', ')}`] };
  const r = schema.safeParse(content ?? {});
  if (!r.success) return { ok: false, errors: r.error.issues.map((i) => `${key}.${i.path.join('.')}: ${i.message}`) };
  return { ok: true, value: r.data as Record<string, unknown> };
}

/** Known site settings and their schemas. */
export const SETTING_SCHEMAS = {
  'site.identity': z.object({ siteName: text(80).min(1), tagline: text(200).optional(), logoMediaId: mediaId }),
  'site.contact': z.object({ email: z.string().email().optional(), phone: text(40).optional(), address: text(300).optional() }),
  'site.social': z.object({ links: z.array(link).max(12) }),
  'site.announcement': z.object({ enabled: z.boolean(), message: text(300), href: href.optional(), tone: z.enum(['info', 'success', 'warning']).default('info') }),
  'site.seo': z.object({ defaultTitle: text(120).min(1), titleTemplate: text(120).optional(), defaultDescription: text(320).optional(), ogImageMediaId: mediaId, twitterHandle: text(40).optional(), googleVerification: text(120).optional(), bingVerification: text(120).optional() }),
  'site.footer': z.object({ text: text(500).optional(), copyright: text(200).optional() }),
  'site.music': z.object({ enabled: z.boolean(), audioMediaId: mediaId, title: text(120).optional(), credit: text(200).optional(), volume: z.number().int().min(5).max(100).default(40) }),
} as const;

export type SettingKey = keyof typeof SETTING_SCHEMAS;
export const SETTING_KEYS = Object.keys(SETTING_SCHEMAS) as SettingKey[];
