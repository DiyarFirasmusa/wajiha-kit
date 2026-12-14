import { describe, expect, it } from 'vitest';
import { SITE, siteName } from '@/shared/config/site.config';
import { LANGUAGES, LOCALES } from '@/shared/lib/i18n/languages';
import { seo, type HeadParts } from './seo';

const env = { siteUrl: 'https://example.test', allowIndexing: true };

function meta(parts: HeadParts, key: 'name' | 'property', value: string): string | undefined {
  const found = parts.meta.find(
    (entry) => key in entry && (entry as Record<string, string>)[key] === value,
  );
  return found === undefined ? undefined : (found as { content: string }).content;
}

const base = {
  locale: 'en',
  path: '/about',
  title: 'About us',
  description: 'A short description.',
} as const;

describe('seo()', () => {
  it('builds title with the site name, description and canonical', () => {
    const parts = seo(base, env);
    expect(parts.meta[0]).toEqual({ title: `About us | ${siteName('en')}` });
    expect(meta(parts, 'name', 'description')).toBe('A short description.');
    expect(parts.links).toContainEqual({ rel: 'canonical', href: 'https://example.test/en/about' });
  });

  it('does not repeat the site name on the home page', () => {
    const parts = seo({ ...base, path: '', title: `${siteName('en')}: consulting` }, env);
    expect(parts.meta[0]).toEqual({ title: `${siteName('en')}: consulting` });
    expect(parts.links).toContainEqual({ rel: 'canonical', href: 'https://example.test/en' });
  });

  it('adds hreflang for every language and x-default', () => {
    const alternates = seo(base, env).links.filter((link) => link.rel === 'alternate');
    expect(alternates.map((link) => link.hrefLang)).toEqual([
      ...LOCALES.map((locale) => LANGUAGES[locale].hreflang),
      'x-default',
    ]);
  });

  it('sets the Open Graph locale per language and lists every other language as an alternate', () => {
    for (const locale of LOCALES) {
      const parts = seo({ ...base, locale }, env);
      expect(meta(parts, 'property', 'og:locale')).toBe(LANGUAGES[locale].ogLocale);
      const alternates = parts.meta
        .filter((entry) => 'property' in entry && entry.property === 'og:locale:alternate')
        .map((entry) => ('content' in entry ? entry.content : ''));
      expect(alternates).toEqual(
        LOCALES.filter((other) => other !== locale).map((other) => LANGUAGES[other].ogLocale),
      );
    }
  });

  it('uses an absolute share image with its size, and the big card', () => {
    const parts = seo(base, env);
    expect(meta(parts, 'property', 'og:image')).toBe(`https://example.test${SITE.ogImage.path}`);
    expect(meta(parts, 'property', 'og:image:width')).toBe(String(SITE.ogImage.width));
    expect(meta(parts, 'property', 'og:image:height')).toBe(String(SITE.ogImage.height));
    expect(meta(parts, 'name', 'twitter:card')).toBe('summary_large_image');
  });

  it('takes a per-page share image, one for all languages or one per language', () => {
    const own = seo({ ...base, image: '/share/about.png' }, env);
    expect(meta(own, 'property', 'og:image')).toBe('https://example.test/share/about.png');
    expect(meta(own, 'property', 'og:image:width')).toBe(String(SITE.ogImage.width));
    const [first, ...rest] = LOCALES;
    const perLanguage = { [first]: '/share/first.png' };
    expect(
      meta(seo({ ...base, locale: first, image: perLanguage }, env), 'property', 'og:image'),
    ).toBe('https://example.test/share/first.png');
    for (const locale of rest) {
      // A language without its own image falls back to the site image.
      expect(meta(seo({ ...base, locale, image: perLanguage }, env), 'property', 'og:image')).toBe(
        `https://example.test${SITE.ogImage.path}`,
      );
    }
  });

  it('is indexable on a production site', () => {
    expect(meta(seo(base, env), 'name', 'robots')).toContain('index, follow');
  });

  it('is noindex everywhere when the site is not allowed to be indexed (staging)', () => {
    const staging = seo(base, { ...env, allowIndexing: false });
    expect(meta(staging, 'name', 'robots')).toBe('noindex, nofollow');
  });

  it('noindex pages get no canonical, no alternates and no JSON-LD', () => {
    const parts = seo({ ...base, noindex: true, jsonLd: [{ '@type': 'Thing' }] }, env);
    expect(meta(parts, 'name', 'robots')).toBe('noindex, nofollow');
    expect(parts.links).toEqual([]);
    expect(parts.scripts).toEqual([]);
  });

  it('emits one JSON-LD script per entry', () => {
    const parts = seo({ ...base, jsonLd: [{ '@type': 'A' }, { '@type': 'B' }] }, env);
    expect(parts.scripts).toHaveLength(2);
    expect(parts.scripts[0]?.type).toBe('application/ld+json');
  });

  it('marks articles with their published time', () => {
    const parts = seo({ ...base, type: 'article', publishedTime: '2026-01-02' }, env);
    expect(meta(parts, 'property', 'og:type')).toBe('article');
    expect(meta(parts, 'property', 'article:published_time')).toBe('2026-01-02');
  });
});
