// The route sweep: every page of PAGES (scripts/route-coverage.test.ts keeps it equal to src/routes), in each
// project's language and screen size. The guard (console, hydration, HTTP) runs by itself.
import { LANGUAGES } from '../../src/shared/lib/i18n/languages';
import { expect, PAGES, test } from '../fixtures/app';
import { flattenKeys, measureLayout } from '../harness/measure';
import { measureMobile } from '../harness/mobile';

test.describe('route sweep @smoke', () => {
  for (const target of PAGES) {
    test(`${target.name}`, async ({ page, open, language, strings, isMobile }, testInfo) => {
      const response = await open(target.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('html')).toHaveAttribute('dir', LANGUAGES[language].dir);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      expect(await measureLayout(page, flattenKeys(strings))).toEqual([]);
      if (isMobile) {
        // On the phone project: a control under 24 px or covered by something else fails; under 44 px is a note.
        const report = await measureMobile(page);
        await testInfo.attach('tap-target-notes', {
          body: JSON.stringify(report.notes, null, 2),
          contentType: 'application/json',
        });
        expect(report.findings).toEqual([]);
      }
    });
  }
});
