import { toPublicPath } from '@/shared/lib/i18n/address';
import {
  ADDRESS,
  LANGUAGES,
  LOCALES,
  DEFAULT_LOCALE,
  type AddressStyle,
  type Locale,
} from '@/shared/lib/i18n/languages';

export type SeoEnv = { siteUrl: string; allowIndexing: boolean };

/** Lowercase, no query, no hash, no trailing slash. "/" stays "/". */
export function normalizePath(path: string): string {
  const withoutQuery = path.split(/[?#]/)[0] ?? '';
  const lower = withoutQuery.toLowerCase();
  const withSlash = lower.startsWith('/') || lower === '' ? lower : `/${lower}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : withSlash;
}

/**
 * The public URL path of a page in a language: ('ar', '/about') gives '/ar/about'; ('ar', '') gives '/ar'. With
 * another ADDRESS style the default language may lose its prefix and every path may end with a slash.
 */
export function localizedPath(locale: Locale, path: string, style: AddressStyle = ADDRESS): string {
  const normalized = normalizePath(path);
  const internal =
    normalized === '/' || normalized === '' ? `/${locale}` : `/${locale}${normalized}`;
  return toPublicPath(internal, style);
}

export function absoluteUrl(siteUrl: string, path: string): string {
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function canonicalUrl(siteUrl: string, locale: Locale, path: string): string {
  return absoluteUrl(siteUrl, localizedPath(locale, path));
}

export type AlternateLink = { hrefLang: string; href: string };

/**
 * Every language version of a page plus x-default (the default language).
 * Each page lists all of them, itself included, so the pairs link back to each other.
 */
export function alternateLinks(siteUrl: string, path: string): AlternateLink[] {
  return [
    ...LOCALES.map((locale) => ({
      hrefLang: LANGUAGES[locale].hreflang,
      href: canonicalUrl(siteUrl, locale, path),
    })),
    { hrefLang: 'x-default', href: canonicalUrl(siteUrl, DEFAULT_LOCALE, path) },
  ];
}
