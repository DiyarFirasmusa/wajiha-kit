/**
 * Renders public/icon.svg into the PNG icons browsers and phones need
 * (favicon, apple-touch-icon, PWA 192/512, maskable). Uses the Chromium that
 * Playwright already installs (`npm run e2e:install`). Run: `npm run icons`.
 * Replace public/icon.svg with your own mark first (square, with or without a
 * background).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = (name: string): string =>
  fileURLToPath(new URL(`../public/${name}`, import.meta.url));

const source = `data:image/svg+xml;base64,${readFileSync(root('icon.svg')).toString('base64')}`;

/** `phone`: the phone cuts its own shape out of it, so it needs full corners and room around the mark (maskable safe zone). */
const jobs: { file: string; size: number; phone: boolean }[] = [
  { file: 'favicon-32.png', size: 32, phone: false },
  { file: 'apple-touch-icon.png', size: 180, phone: true },
  { file: 'icon-192.png', size: 192, phone: false },
  { file: 'icon-512.png', size: 512, phone: false },
  { file: 'icon-maskable-512.png', size: 512, phone: true },
];

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  /** The icon's own background, read at the middle of its top edge; white for a mark without one. */
  const background = await page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const context = new OffscreenCanvas(64, 64).getContext('2d');
    if (!context) {
      return 'white';
    }
    context.drawImage(image, 0, 0, 64, 64);
    const [red, green, blue, alpha] = context.getImageData(32, 1, 1, 1).data;
    return alpha === 255 ? `rgb(${red} ${green} ${blue})` : 'white';
  }, source);
  for (const { file, size, phone } of jobs) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<body style="margin:0;background:${phone ? background : 'transparent'}"><img src="${source}" alt="" width="${size}" height="${size}" style="display:block;transform:scale(${phone ? 0.82 : 1})"></body>`,
    );
    writeFileSync(root(file), await page.screenshot({ omitBackground: true }));
    console.log(`wrote public/${file}`);
  }
} finally {
  await browser.close();
}
