// The phone sweep: every page as a touch phone (the screen size, the touch input and the phone's own page scaling), in each
// project's language and theme. Sideways overflow, a wrong direction and a raw key fail as in the route sweep; so do a control
// under 24 px and a control that something else covers. Controls under 44 px are attached to the report as notes.
import { expect, loginAs, OPEN_PAGES, PAGES, test } from './fixtures/app';
import { flattenKeys, measureLayout } from './harness/measure';
import { measureMobile } from './harness/mobile';

const PHONES = [
  {
    name: 'pixel 7',
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2.625,
  },
  {
    name: 'small phone',
    viewport: { width: 360, height: 740 },
    deviceScaleFactor: 2,
  },
] as const;

for (const phone of PHONES) {
  test.describe(`phone sweep @smoke, ${phone.name}`, () => {
    test.use({
      viewport: phone.viewport,
      deviceScaleFactor: phone.deviceScaleFactor,
      hasTouch: true,
      isMobile: true,
    });

    for (const target of OPEN_PAGES) {
      test(`${target.name}`, async ({ page, dir, strings }, testInfo) => {
        await page.goto(target.path);
        await expect(page.locator('html')).toHaveAttribute('dir', dir);
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0, {
          timeout: 15_000,
        });
        expect(await measureLayout(page, flattenKeys(strings))).toEqual([]);
        const report = await measureMobile(page);
        await testInfo.attach('tap-target-notes', {
          body: JSON.stringify(report.notes, null, 2),
          contentType: 'application/json',
        });
        expect(report.findings).toEqual([]);
      });
    }

    for (const target of PAGES) {
      test(`${target.name}`, async ({
        page,
        mockApi,
        dir,
        strings,
      }, testInfo) => {
        await mockApi.backend();
        await loginAs(page, mockApi);
        await page.goto(target.path);
        await expect(page.locator('html')).toHaveAttribute('dir', dir);
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0, {
          timeout: 15_000,
        });
        expect(await measureLayout(page, flattenKeys(strings))).toEqual([]);
        const report = await measureMobile(page);
        await testInfo.attach('tap-target-notes', {
          body: JSON.stringify(report.notes, null, 2),
          contentType: 'application/json',
        });
        expect(report.findings).toEqual([]);
      });
    }

    test('keyboard focus brings a sort button out from behind the actions column', async ({
      page,
      mockApi,
    }) => {
      await mockApi.backend();
      await loginAs(page, mockApi);
      await page.goto('/units-of-measure');
      const sort = page.getByRole('columnheader').getByRole('button').last();
      await sort.focus();
      await expect(sort).toBeFocused();
      expect(
        await sort.evaluate((button) => {
          const box = button.getBoundingClientRect();
          return button.contains(
            document.elementFromPoint(
              box.left + box.width / 2,
              box.top + box.height / 2,
            ),
          );
        }),
      ).toBe(true);
    });
  });
}
