// The admin part of the route sweep: sign in on the mock API, then measure each admin page in the project's
// language and screen size. The guard runs by itself.
import type { Page } from '@playwright/test';
import { ADMIN_PAGES, expect, test } from '../fixtures/app';
import { flattenKeys, measureLayout } from '../harness/measure';
import { measureMobile } from '../harness/mobile';

async function signIn(page: Page, t: (key: string) => string): Promise<void> {
  await expect(page.getByRole('heading', { level: 1, name: t('login.title') })).toBeVisible();
  await page.getByRole('textbox', { name: t('login.username'), exact: true }).fill('demo');
  await page.getByRole('textbox', { name: t('login.password'), exact: true }).fill('any-password');
  await page.getByRole('button', { name: t('login.submit') }).click();
}

test.describe('admin route sweep @smoke', () => {
  test('login', async ({ page, open, strings, t }) => {
    await open('/admin/login');
    await expect(page.getByRole('heading', { level: 1, name: t('login.title') })).toBeVisible();
    expect(await measureLayout(page, flattenKeys(strings))).toEqual([]);
  });

  for (const target of ADMIN_PAGES) {
    test(`${target.name}`, async ({ page, open, localized, strings, t, isMobile }, testInfo) => {
      await open(target.path);
      await signIn(page, t);
      await expect(page).toHaveURL(localized(target.path));
      await expect(page.getByRole('heading', { level: 1, name: t(target.title) })).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect(await measureLayout(page, flattenKeys(strings))).toEqual([]);
      if (isMobile) {
        // On the phone project, as in the site's sweep: a control under 24 px or covered by something else fails.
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
