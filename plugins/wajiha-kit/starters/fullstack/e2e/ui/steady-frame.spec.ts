import { expect, PAGES, test } from '../fixtures/app';

// The frame (header, logo, footer) is one thing on every page: scrolling may change its colour, never its box,
// and the logo starts at the same edge on every page. See the layout-shift and one-layout skills.
const SCROLL_BY = 400;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

test.describe('steady frame', () => {
  test('the header keeps its box when the page scrolls', async ({ page, localized }) => {
    await page.goto(localized(PAGES[0].path), { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
    const header = page.locator('header').first();
    const logo = header.locator('a').first();
    const read = async (): Promise<{ header: Box; logo: Box }> => {
      const box = async (target: typeof header): Promise<Box> => {
        const found = await target.boundingBox();
        expect(found).not.toBeNull();
        return found as Box;
      };
      return { header: await box(header), logo: await box(logo) };
    };
    const before = await read();
    await page.mouse.wheel(0, SCROLL_BY);
    await page.waitForFunction((by) => window.scrollY >= by / 2, SCROLL_BY);
    await page.waitForTimeout(800);
    const after = await read();
    expect(after).toEqual(before);
  });

  test('the logo starts at the same edge on every page', async ({ page, localized }) => {
    const places: Array<{ name: string; x: number; y: number; headerHeight: number }> = [];
    for (const target of PAGES) {
      await page.goto(localized(target.path), { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
      const logo = await page.locator('header').first().locator('a').first().boundingBox();
      const header = await page.locator('header').first().boundingBox();
      expect(logo).not.toBeNull();
      expect(header).not.toBeNull();
      places.push({
        name: target.name,
        x: Math.round(
          (await page.evaluate(() => document.dir)) === 'rtl'
            ? (logo as Box).x + (logo as Box).width
            : (logo as Box).x,
        ),
        y: Math.round((logo as Box).y),
        headerHeight: Math.round((header as Box).height),
      });
    }
    const [first] = places;
    for (const place of places) {
      expect(place, place.name).toEqual({ ...first, name: place.name });
    }
  });
});
