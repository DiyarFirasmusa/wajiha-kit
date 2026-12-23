// Compares a screenshot of the built screen with the reference image and prints the difference as numbers.
//   node visual-diff.mjs <reference.png|jpg> <screenshot.png> [<out-diff.png>] [--threshold 0.1] [--max 0.02]
// No dependency except Playwright: both images are drawn on a canvas in a browser page. The reference is scaled to
// the width of the screenshot (the height follows the reference's ratio, and the shorter image is padded), so a Figma
// export at 2x and a 1x screenshot compare fairly. Prints JSON {diffPercent, maxPercent, comparedPixels, regions[]}; every
// diffPercent is in percent (2.5 means 2.5 percent of the pixels), for the whole image and for each region. The regions
// are the 4x4 grid cells with the most difference, so the fix starts at a place, not at "something differs".
// shadePercent counts the pixels that are close but of another shade (a cream page where the reference is white): too small a
// step for diffPercent, and the eye sees it at once on a large area. Above 10 percent the check does not pass.
// Exit code 1 when the difference is above --max, a fraction (default 0.02 = 2 percent of the pixels), or the shade is off. Set CHROME_PATH to use an
// installed Chrome/Chromium instead of Playwright's own.
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { createRequire } from 'node:module';
import { join } from 'node:path';
// Playwright is the project's own: it is looked up from the folder the command runs in, not from this script's folder.
const projectRequire = createRequire(join(process.cwd(), 'noop.js'));
const playwright = (() => {
  for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
    try {
      return projectRequire(name);
    } catch {}
  }
  console.error('Playwright is not installed here. Run this from the project (npm i -D @playwright/test) or from a folder that has it.');
  process.exit(69);
})();
const { chromium } = playwright;


const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  if (i === -1) return fallback;
  const value = Number(args[i + 1]);
  args.splice(i, 2);
  return Number.isFinite(value) ? value : fallback;
};
const threshold = flag('--threshold', 0.1);
const max = flag('--max', 0.02);
const [referencePath, shotPath, outPath] = args;
if (!referencePath || !shotPath) {
  console.error('usage: node visual-diff.mjs <reference> <screenshot> [<out-diff.png>] [--threshold 0.1] [--max 0.02]');
  process.exit(64);
}
const dataUrl = (path) => {
  const type = extname(path).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
  return `data:${type};base64,${readFileSync(path).toString('base64')}`;
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
const result = await page.evaluate(
  async ({ reference, shot, threshold }) => {
    const load = (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('image did not load'));
        img.src = src;
      });
    const [ref, scr] = await Promise.all([load(reference), load(shot)]);
    const width = scr.naturalWidth;
    const refHeight = Math.round((ref.naturalHeight * width) / ref.naturalWidth);
    const height = Math.max(refHeight, scr.naturalHeight);
    const pixels = (img, h) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#ff00ff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, h);
      return ctx.getImageData(0, 0, width, height);
    };
    const a = pixels(ref, refHeight);
    const b = pixels(scr, scr.naturalHeight);
    const out = new ImageData(width, height);
    const grid = Array.from({ length: 16 }, () => 0);
    let different = 0;
    let shaded = 0;
    const limit = threshold * 255 * Math.sqrt(3);
    for (let i = 0; i < a.data.length; i += 4) {
      const dr = a.data[i] - b.data[i];
      const dg = a.data[i + 1] - b.data[i + 1];
      const db = a.data[i + 2] - b.data[i + 2];
      const distance = Math.sqrt(dr * dr + dg * dg + db * db);
      const p = i / 4;
      const x = p % width;
      const y = (p - x) / width;
      if (distance > limit) {
        different++;
        grid[Math.min(3, Math.floor((y * 4) / height)) * 4 + Math.min(3, Math.floor((x * 4) / width))]++;
        out.data.set([255, 0, 60, 255], i);
      } else if (distance > 8) {
        shaded++;
        out.data.set([255, 190, 60, 255], i);
      } else {
        const gray = (b.data[i] + b.data[i + 1] + b.data[i + 2]) / 3;
        out.data.set([gray, gray, gray, 90], i);
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').putImageData(out, 0, 0);
    const cell = (width * height) / 16;
    const regions = grid
      .map((count, index) => ({ row: Math.floor(index / 4) + 1, col: (index % 4) + 1, diffPercent: Math.min(100, +((count / cell) * 100).toFixed(2)) }))
      .filter((r) => r.diffPercent > 0)
      .sort((x, y) => y.diffPercent - x.diffPercent)
      .slice(0, 5);
    return {
      width,
      height,
      sizeMismatch: Math.abs(refHeight - scr.naturalHeight) > 4 ? { referenceHeightAtWidth: refHeight, screenshotHeight: scr.naturalHeight } : null,
      comparedPixels: width * height,
      diffPercent: +((different / (width * height)) * 100).toFixed(2),
      shadePercent: +((shaded / (width * height)) * 100).toFixed(2),
      fraction: different / (width * height),
      regions,
      png: canvas.toDataURL('image/png').split(',')[1],
    };
  },
  { reference: dataUrl(referencePath), shot: dataUrl(shotPath), threshold },
);
await browser.close();
const { png, fraction, ...summary } = result;
if (outPath) writeFileSync(outPath, Buffer.from(png, 'base64'));
const MAX_SHADE_PERCENT = 10;
const pass = fraction <= max && summary.shadePercent <= MAX_SHADE_PERCENT;
console.log(JSON.stringify({ ...summary, maxPercent: +(max * 100).toFixed(2), maxShadePercent: MAX_SHADE_PERCENT, pass, diffImage: outPath ?? null }, null, 2));
process.exit(pass ? 0 : 1);
