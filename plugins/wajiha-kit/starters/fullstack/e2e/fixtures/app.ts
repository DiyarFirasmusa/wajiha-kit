import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test as base, type Response } from '@playwright/test';
import { ARTICLES } from '../../src/features/site/news/data/articles';
import { installGuard, type Guard } from '../harness/guard';

export type Language = 'ar' | 'en';

export type AppOptions = {
  /** The language this project visits (the URL prefix). */
  language: Language;
};

type AppFixtures = {
  /** '/about' becomes '/ar/about' or '/en/about' for the project's language. */
  localized: (path: string) => string;
  /**
   * The site's own text for a key in the project's language ('contact.submit'). Tests find buttons and
   * messages through it, so changing the demo copy in the locale files does not break them.
   */
  t: (key: string) => string;
  /**
   * Opens a language-free path and waits until React has taken over the page (the root sets
   * <html data-hydrated="true">). Click only after this: a click on server HTML is a plain browser action.
   */
  open: (path: string) => Promise<Response | null>;
  /**
   * Always on: the test fails on a console error, a hydration warning, an uncaught exception or an answer of
   * 400 and above. A test that provokes one on purpose calls guard.allow(status, urlPattern) first.
   */
  guard: Guard;
  /** The locale files of the project's language, as one object. */
  strings: Strings;
};

type Strings = Record<string, Record<string, string>>;

// Every locale file of one language (any "locales/<language>.json" under src), merged like the app does.
// Read from disk, not imported: the app's own JSON imports need Vite.
const SRC = fileURLToPath(new URL('../../src', import.meta.url));

function readStrings(language: Language): Strings {
  const strings: Strings = {};
  for (const file of readdirSync(SRC, { recursive: true, encoding: 'utf8' })) {
    if (file.replaceAll('\\', '/').endsWith(`locales/${language}.json`)) {
      Object.assign(strings, JSON.parse(readFileSync(join(SRC, file), 'utf8')) as Strings);
    }
  }
  return strings;
}

export const test = base.extend<AppOptions & AppFixtures>({
  language: ['ar', { option: true }],

  localized: async ({ language }, provide) => {
    await provide((path) => `/${language}${path === '/' ? '' : path}`);
  },

  t: async ({ language }, provide) => {
    const strings = readStrings(language);
    await provide((key) => {
      const [group = '', name = ''] = key.split('.');
      const text = strings[group]?.[name];
      if (text === undefined) {
        throw new Error(`no "${key}" in the ${language} locale files`);
      }
      return text;
    });
  },

  open: async ({ page, localized }, provide) => {
    await provide(async (path) => {
      const response = await page.goto(localized(path));
      await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
      return response;
    });
  },

  strings: async ({ language }, provide) => {
    await provide(readStrings(language));
  },

  guard: [
    async ({ page }, provide) => {
      const guard = await installGuard(page);
      await provide(guard);
      expect(
        guard.problems(),
        'no console errors, hydration warnings, failed or 4xx/5xx requests',
      ).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

const firstArticle = ARTICLES[0];
if (firstArticle === undefined) {
  throw new Error(
    'the e2e tests need at least one article in src/features/site/news/data/articles.ts',
  );
}

/** The first article in the data, so replacing the demo articles does not break the tests. */
export const ARTICLE = { slug: firstArticle.slug, date: firstArticle.date };

/** Every public page, language-free. Add a new page here and every spec that loops over it covers it. */
export const PAGES = [
  { name: 'home', path: '', route: '/:locale' },
  { name: 'about', path: '/about', route: '/:locale/about' },
  { name: 'services', path: '/services', route: '/:locale/services' },
  { name: 'news', path: '/news', route: '/:locale/news' },
  { name: 'article', path: `/news/${ARTICLE.slug}`, route: '/:locale/news/:slug' },
  { name: 'contact', path: '/contact', route: '/:locale/contact' },
] as const;

/**
 * The admin pages, opened by admin-sweep.spec.ts after signing in. `title` is the page heading's text key.
 */
export const ADMIN_PAGES = [
  { name: 'overview', path: '/admin', route: '/:locale/admin', title: 'overview.title' },
  {
    name: 'suppliers',
    path: '/admin/suppliers',
    route: '/:locale/admin/suppliers',
    title: 'suppliers.title',
  },
  {
    name: 'settings',
    path: '/admin/settings',
    route: '/:locale/admin/settings',
    title: 'settings.title',
  },
] as const;

/** Every route the sweeps open. */
export const SWEPT_ROUTES: string[] = [...PAGES, ...ADMIN_PAGES].map((page) => page.route);

/**
 * Page routes the sweeps do not open, each with the spec that does. scripts/route-coverage.test.ts fails for
 * a page route that is in neither list.
 */
export const COVERED_ELSEWHERE: Record<string, string> = {
  '/': 'e2e/raw/status-codes.spec.ts',
  '/:locale/admin/login': 'e2e/ui/admin-sweep.spec.ts',
  '/:locale/admin/forbidden': 'e2e/ui/admin-flows.spec.ts',
};

/** A 404 page that still has the site header (unknown page under a valid language). */
export const NOT_FOUND_PATH = '/does-not-exist';

/** A message containing this text makes the e2e webhook receiver answer 500 (see scripts/e2e-server.mjs). */
export const WEBHOOK_FAIL_MARKER = 'e2e-webhook-fail';
