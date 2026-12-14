// The route sweep: every page of PAGES and OPEN_PAGES (scripts/route-coverage.test.ts keeps them equal to
// src/routes), in each project's language and theme. The guard runs by itself. The demo backend of src/shared/mocks
// answers the API.
import { expect, loginAs, OPEN_PAGES, PAGES, test } from './fixtures/app';
import { flattenKeys, measureLayout } from './harness/measure';

const WIDTHS = [
  { name: 'desktop', size: { width: 1280, height: 800 } },
  { name: 'phone', size: { width: 375, height: 800 } },
] as const;

for (const width of WIDTHS) {
  test.describe(`route sweep @smoke, ${width.name}`, () => {
    test.use({ viewport: width.size });

    for (const target of OPEN_PAGES) {
      test(`${target.name}`, async ({ page, dir, strings }) => {
        await page.goto(target.path);
        await expect(page.locator('html')).toHaveAttribute('dir', dir);
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0, {
          timeout: 15_000,
        });
        expect(await measureLayout(page, flattenKeys(strings))).toEqual([]);
      });
    }

    for (const target of PAGES) {
      test(`${target.name}`, async ({ page, mockApi, dir, strings }) => {
        await mockApi.backend();
        await loginAs(page, mockApi);
        await page.goto(target.path);
        await expect(page.locator('html')).toHaveAttribute('dir', dir);
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0, {
          timeout: 15_000,
        });
        expect(await measureLayout(page, flattenKeys(strings))).toEqual([]);
      });
    }
  });
}
