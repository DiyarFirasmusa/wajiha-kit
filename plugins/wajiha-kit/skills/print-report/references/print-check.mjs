// Print check for one or more URLs: renders each page as an A4 print (the print media, in Arabic RTL and English LTR),
// writes a PDF and a screenshot of it, and reports what would look wrong on paper. Needs Playwright (the project's own).
//   node print-check.mjs <outDir> <url> [<url> ...]
// Set CHROME_PATH to use an installed Chrome/Chromium. Prints a JSON list of findings; exit code 1 when there is an error.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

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

const [outDir, ...urls] = process.argv.slice(2);
if (!outDir || urls.length === 0) {
  console.error('usage: node print-check.mjs <outDir> <url> [<url> ...]');
  process.exit(64);
}
mkdirSync(outDir, { recursive: true });

const A4_WIDTH = 794;
const LANGS = [{ name: 'ar', dir: 'rtl' }, { name: 'en', dir: 'ltr' }];
const CAP = 12;

const inspect = ({ width, cap }) => {
  const found = [];
  const describe = (el) => {
    const parts = [];
    for (let n = el; n && n !== document.body && parts.length < 3; n = n.parentElement) {
      const c = [...n.classList].slice(0, 2).join('.');
      parts.unshift(`${n.localName}${n.id ? '#' + n.id : ''}${c ? '.' + c : ''}`);
    }
    return parts.join(' > ') || el.localName;
  };
  const add = (severity, check, el, detail) => {
    if (found.length < cap) found.push({ severity, check, selector: describe(el), detail });
  };
  const shown = (el) => {
    const s = getComputedStyle(el);
    const b = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0 && b.height > 0;
  };
  const root = document.documentElement;
  if (root.scrollWidth > width + 1) {
    add('error', 'wider-than-page', document.body, `the content is ${root.scrollWidth}px wide on a ${width}px page: it is cut off on paper`);
  }
  for (const el of document.querySelectorAll('nav, aside, [role="navigation"], [role="banner"] button, [role="dialog"], [role="alert"], dialog, button, input[type="search"], .toast, [data-sonner-toaster], [class*="cookie"], [class*="sidebar"]')) {
    if (el.closest('[aria-hidden="true"]')) continue;
    if (shown(el)) add('warning', 'screen-only-element', el, 'is printed; hide it with the print styles (hidden print:hidden, or @media print)');
  }
  for (const table of document.querySelectorAll('table')) {
    if (!shown(table)) continue;
    const b = table.getBoundingClientRect();
    if (b.right > width + 1 || b.left < -1) add('error', 'table-cut-off', table, `the table is ${Math.round(b.width)}px wide and goes past the page`);
    const rows = table.tBodies[0]?.rows.length ?? 0;
    const head = table.tHead;
    if (rows > 12 && head && getComputedStyle(head).display !== 'table-header-group') {
      add('warning', 'header-not-repeated', table, 'a long table whose heading does not repeat on each page (thead needs display: table-header-group)');
    }
    if (rows > 12 && getComputedStyle(table.rows[table.rows.length - 1] ?? table).breakInside === 'auto' && !table.querySelector('tr[style*="break-inside"]')) {
      const rowStyle = getComputedStyle(table.tBodies[0].rows[0]);
      if (rowStyle.breakInside === 'auto') add('warning', 'row-can-split', table, 'a row can be cut in two across pages (tr needs break-inside: avoid)');
    }
  }
  for (const el of document.querySelectorAll('h1, h2, h3')) {
    if (shown(el) && getComputedStyle(el).breakAfter === 'auto') {
      add('warning', 'heading-alone-at-page-end', el, 'a heading can end up alone at the bottom of a page (break-after: avoid)');
      break;
    }
  }
  const bodyStyle = getComputedStyle(document.body);
  const light = (c) => {
    const m = c.match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
    return m.length >= 3 && (m[0] + m[1] + m[2]) / 3 > 235;
  };
  if (!light(bodyStyle.backgroundColor) && bodyStyle.backgroundColor !== 'rgba(0, 0, 0, 0)') {
    add('warning', 'dark-background', document.body, `a dark page background (${bodyStyle.backgroundColor}) wastes ink and is dropped by many printers: print on white`);
  }
  for (const img of document.images) {
    if (shown(img) && (!img.complete || img.naturalWidth === 0)) add('error', 'broken-image', img, 'does not load');
    else if (shown(img) && img.getBoundingClientRect().right > width + 1) add('error', 'image-cut-off', img, 'goes past the page');
  }
  const text = document.body.innerText;
  const digitsAr = /[٠-٩]/.test(text);
  const digitsEn = /\d/.test(text);
  if (document.documentElement.lang?.startsWith('ar') && digitsEn && digitsAr) {
    add('warning', 'mixed-digits', document.body, 'Arabic-Indic and Western digits are both on the page: pick one for the whole report');
  }
  return found;
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const all = [];
try {
  for (const url of urls) {
    for (const lang of LANGS) {
      const context = await browser.newContext({ viewport: { width: A4_WIDTH, height: 1123 }, locale: lang.name === 'ar' ? 'ar-IQ' : 'en-US' });
      const page = await context.newPage();
      const tag = `${new URL(url, 'http://x').pathname.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home'}-${lang.name}`;
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        await page.evaluate(({ lang: l, dir }) => {
          if (!document.documentElement.getAttribute('dir')) {
            document.documentElement.setAttribute('lang', l);
            document.documentElement.setAttribute('dir', dir);
          }
        }, { lang: lang.name, dir: lang.dir });
        await page.emulateMedia({ media: 'print' });
        await page.evaluate(() => document.fonts.ready);
        const findings = await page.evaluate(inspect, { width: A4_WIDTH, cap: CAP });
        const pdfPath = join(outDir, `${tag}.pdf`);
        await page.pdf({ path: pdfPath, format: 'A4', printBackground: false, margin: { top: '15mm', bottom: '15mm', left: '12mm', right: '12mm' } });
        await page.screenshot({ path: join(outDir, `${tag}.png`), fullPage: true });
        for (const f of findings) all.push({ url, lang: lang.name, pdf: pdfPath, ...f });
      } catch (error) {
        all.push({ url, lang: lang.name, severity: 'error', check: 'load-failed', selector: '', detail: String(error.message ?? error) });
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}

const merged = new Map();
for (const f of all) {
  const key = [f.url, f.check, f.selector, f.detail].join('|');
  const entry = merged.get(key) ?? { ...f, lang: undefined, on: [] };
  entry.on.push(f.lang);
  merged.set(key, entry);
}
const result = [...merged.values()].map(({ lang, ...rest }) => rest).sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
console.log(JSON.stringify(result, null, 2));
console.error(`${result.filter((f) => f.severity === 'error').length} errors, ${result.filter((f) => f.severity === 'warning').length} warnings`);
process.exit(result.some((f) => f.severity === 'error') ? 1 : 0);
