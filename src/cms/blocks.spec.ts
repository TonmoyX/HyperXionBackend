import { validateSection, SETTING_SCHEMAS } from './blocks';

describe('CMS blocks', () => {
  it('accepts valid hero content', () => {
    const r = validateSection('hero', { title: 'HyperXion', primaryCta: { label: 'Explore', href: '/explore' } });
    expect(r.ok).toBe(true);
  });

  it('rejects javascript: links', () => {
    const r = validateSection('cta', { title: 'Go', button: { label: 'x', href: 'javascript:alert(1)' } });
    expect(r.ok).toBe(false);
  });

  it('rejects unknown block types', () => {
    expect(validateSection('raw_html', { html: '<script>' }).ok).toBe(false);
  });

  it('validates settings', () => {
    expect(SETTING_SCHEMAS['site.announcement'].safeParse({ enabled: true, message: 'Hi' }).success).toBe(true);
    expect(SETTING_SCHEMAS['site.identity'].safeParse({ siteName: '' }).success).toBe(false);
  });
});
