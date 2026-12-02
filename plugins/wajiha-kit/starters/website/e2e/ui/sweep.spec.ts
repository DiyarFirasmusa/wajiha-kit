// The route sweep: every page of PAGES (scripts/route-coverage.test.ts keeps it equal to src/routes), in each
// project's language and screen size. The guard (console, hydration, HTTP) runs by itself.
import { LANGUAGES } from '../../src/shared/lib/i18n/languages';
import { expect, PAGES, test } from '../fixtures/app';
import { flattenKeys, measureLayout } from '../harness/measure';

test.describe('route sweep @smoke', () => {
  for (const target of PAGES) {
    test(`${target.name}`, async ({ page, open, language, strings }) => {
      const response = await open(target.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('html')).toHaveAttribute('dir', LANGUAGES[language].dir);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      expect(await measureLayout(page, flattenKeys(strings))).toEqual([]);
    });
  }
});
