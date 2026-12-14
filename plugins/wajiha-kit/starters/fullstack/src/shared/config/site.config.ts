// Site-wide facts in one place. Names are per language; everything else is language-free.
// The business is fictional: replace these values (and the locale bundles) for a real project.
import type { Locale } from '@/shared/lib/i18n/languages';

export const SITE = {
  names: { ar: 'شركة المثال', en: 'Example Company' } satisfies Record<Locale, string>,
  email: 'hello@example.com',
  phone: '+000 000 000 0000',
  /** Share image: 1200x630 PNG in /public. Chat apps do not read SVG. */
  ogImage: { path: '/share/og-default.png', width: 1200, height: 630 },
  /** Browser bar colour: the default preset's light --primary (src/shared/style/tokens/presets/neutral.ts). */
  themeColor: '#18181b',
  /**
   * The theme a first-time visitor sees: 'system' follows the device, 'dark' or 'light' forces that side until
   * the visitor picks the other one with the theme button (the choice is saved). Read by the theme init script.
   */
  defaultTheme: 'system' as 'system' | 'light' | 'dark',
} as const;

export function siteName(locale: Locale): string {
  return SITE.names[locale];
}
