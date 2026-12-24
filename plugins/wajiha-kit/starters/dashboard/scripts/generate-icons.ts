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
  /**
   * What goes behind the mark on a phone: the icon's own background when it has
   * one (most of the square is filled and something is drawn on it), read at the
   * middle of its top edge. A bare mark gets white, or black when it is light.
   */
  const background = await page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const context = new OffscreenCanvas(64, 64).getContext('2d');
    if (!context) {
      return 'white';
    }
    context.drawImage(image, 0, 0, 64, 64);
    const { data } = context.getImageData(0, 0, 64, 64);
    const top = (64 + 32) * 4;
    const [red = 0, green = 0, blue = 0, alpha = 0] = data.subarray(
      top,
      top + 4,
    );
    let filled = 0;
    let drawnOnIt = 0;
    let brightness = 0;
    for (let at = 0; at < data.length; at += 4) {
      const [r = 0, g = 0, b = 0, a = 0] = data.subarray(at, at + 4);
      if (a === 255) {
        filled += 1;
        brightness += (r + g + b) / 3;
        if (Math.abs(r - red) + Math.abs(g - green) + Math.abs(b - blue) > 48) {
          drawnOnIt += 1;
        }
      }
    }
    const pixels = data.length / 4;
    if (alpha === 255 && filled > pixels * 0.7 && drawnOnIt > pixels * 0.01) {
      return `rgb(${red} ${green} ${blue})`;
    }
    return brightness / filled > 200 ? 'black' : 'white';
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
