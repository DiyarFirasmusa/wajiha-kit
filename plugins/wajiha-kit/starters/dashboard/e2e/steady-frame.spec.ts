// The frame is one thing on every page: the top bar and the sidebar keep the same box when you move between pages.
import { expect, loginAs, PAGES, test } from './fixtures/app';

test('the top bar and the sidebar keep their boxes on every page', async ({
  page,
  mockApi,
}) => {
  await mockApi.backend();
  await loginAs(page, mockApi);
  const frame = async (): Promise<unknown[]> => {
    // Right after signing in the login page can still be on screen: wait for the app frame itself.
    await expect(page.locator('header[data-slot="topbar"]')).toBeVisible();
    await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0, {
      timeout: 15_000,
    });
    const parts = [
      page.locator('header[data-slot="topbar"]'),
      page.locator('aside').filter({ has: page.locator('nav') }),
    ];
    return Promise.all(parts.map((part) => part.boundingBox()));
  };
  const first = await frame();
  expect(first[0]).not.toBeNull();
  expect(first[1]).not.toBeNull();
  for (const target of PAGES) {
    await page.goto(target.path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    expect(await frame(), target.name).toEqual(first);
  }
});
