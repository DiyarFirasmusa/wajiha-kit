// Print check for one or more URLs: renders each page as an A4 print (the print media, in Arabic RTL and English LTR),
// writes a PDF and a screenshot of it, and reports what would look wrong on paper. Needs Playwright (the project's own).
//   node print-check.mjs <outDir> <url> [<url> ...]
// The content is measured at the width between the margins (the page's own @page margin, else 12mm), not at the width of the
// sheet: a 750px table fits an A4 sheet and is still cut on paper. "@page { size: A4 landscape }" is respected.
// A result is labelled with the language the page showed; a language that never showed is a language-not-shown warning.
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

const A4 = { short: 794, long: 1123 };
const DEFAULT_MARGIN = { top: 57, right: 45, bottom: 57, left: 45 }; // 15mm 12mm
const LANGS = [{ name: 'ar', dir: 'rtl' }, { name: 'en', dir: 'ltr' }];
const CAP = 12;

// The page's own @page rule: its orientation and its margins in px (undefined where it sets none).
const readPageRule = () => {
  const probe = document.createElement('div');
  document.body.append(probe);
  const px = (value) => {
    probe.style.cssText = `position:absolute;visibility:hidden;width:${value}`;
    return probe.getBoundingClientRect().width;
  };
  const found = { landscape: false, margin: {} };
  const visit = (rules) => {
    for (const rule of rules) {
      if (rule instanceof CSSPageRule && !rule.selectorText) {
        if (/landscape/.test(rule.style.getPropertyValue('size'))) found.landscape = true;
        for (const side of ['top', 'right', 'bottom', 'left']) {
          const value = rule.style.getPropertyValue(`margin-${side}`);
          if (value && value !== 'auto') found.margin[side] = px(value);
        }
      } else if (rule instanceof CSSMediaRule ? matchMedia(rule.conditionText).matches : rule.cssRules) visit(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules);
    } catch {} // a stylesheet of another origin can't be read
  }
  probe.remove();
  return found;
};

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
    add('error', 'wider-than-page', document.body, `the content is ${root.scrollWidth}px wide and the page has ${width}px between its margins: it is cut off on paper`);
  }
  for (const el of document.querySelectorAll('nav, aside, [role="navigation"], [role="banner"] button, [role="dialog"], [role="alert"], dialog, button, input[type="search"], .toast, [data-sonner-toaster], [class*="cookie"], [class*="sidebar"]')) {
    if (el.closest('[aria-hidden="true"]')) continue;
    if (shown(el)) add('warning', 'screen-only-element', el, 'is printed; hide it with the print styles (hidden print:hidden, or @media print)');
  }
  for (const table of document.querySelectorAll('table')) {
    if (!shown(table)) continue;
    const b = table.getBoundingClientRect();
    if (b.right > width + 1 || b.left < -1) add('error', 'table-cut-off', table, `the table is ${Math.round(b.width)}px wide and goes past the ${width}px between the margins`);
    const rows = table.tBodies[0]?.rows.length ?? 0;
    const head = table.tHead;
    if (rows > 12 && head && getComputedStyle(head).display !== 'table-header-group') {
      add('warning', 'header-not-repeated', table, 'a long table whose heading does not repeat on each page (thead needs display: table-header-group)');
    }
    if (rows > 12 && getComputedStyle(table.tBodies[0].rows[0]).breakInside === 'auto') {
      add('warning', 'row-can-split', table, 'a row can be cut in two across pages (tr needs break-inside: avoid)');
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
    else if (shown(img) && (img.getBoundingClientRect().right > width + 1 || img.getBoundingClientRect().left < -1)) add('error', 'image-cut-off', img, 'goes past the page');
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
const shownLangs = new Set();
try {
  for (const url of urls) {
    for (const lang of LANGS) {
      const context = await browser.newContext({ viewport: { width: A4.short, height: A4.long }, locale: lang.name === 'ar' ? 'ar-IQ' : 'en-US' });
      const page = await context.newPage();
      const tagFor = (shown) => `${String(urls.indexOf(url) + 1).padStart(2, '0')}-${(new URL(url, 'http://x').pathname.split('/').filter(Boolean).slice(-2).join('_').replace(/[^a-z0-9_]+/gi, '_') || 'home').slice(0, 60)}-${shown}`;
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        const shown = await page.evaluate(({ lang: l, dir }) => {
          if (!document.documentElement.getAttribute('dir')) {
            document.documentElement.setAttribute('lang', l);
            document.documentElement.setAttribute('dir', dir);
          }
          return (document.documentElement.lang || l).toLowerCase().split('-')[0];
        }, { lang: lang.name, dir: lang.dir });
        shownLangs.add(shown);
        const tag = tagFor(shown);
        await page.emulateMedia({ media: 'print' });
        await page.evaluate(() => document.fonts.ready);
        const rule = await page.evaluate(readPageRule);
        const margin = { ...DEFAULT_MARGIN, ...rule.margin };
        const [sheetWidth, sheetHeight] = rule.landscape ? [A4.long, A4.short] : [A4.short, A4.long];
        const width = Math.floor(sheetWidth - margin.left - margin.right);
        await page.setViewportSize({ width, height: Math.floor(sheetHeight - margin.top - margin.bottom) });
        const findings = await page.evaluate(inspect, { width, cap: CAP });
        const pdfPath = join(outDir, `${tag}.pdf`);
        await page.pdf({ path: pdfPath, format: 'A4', landscape: rule.landscape, printBackground: false, margin });
        await page.screenshot({ path: join(outDir, `${tag}.png`), fullPage: true });
        for (const f of findings) all.push({ url, lang: shown, pdf: pdfPath, ...f });
      } catch (error) {
        all.push({ url, lang: lang.name, severity: 'error', check: 'load-failed', selector: '', detail: String(error.message ?? error) });
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}

const missing = LANGS.map((l) => l.name).filter((name) => !shownLangs.has(name));
if (shownLangs.size > 0 && missing.length > 0) {
  all.push({ url: urls.join(' '), lang: 'all', severity: 'warning', check: 'language-not-shown', selector: 'html', detail: `no page was shown in ${missing.join(', ')}: give that language's address too (/ar/... and /en/...), or open the app with that language chosen` });
}
const merged = new Map();
for (const f of all) {
  const key = [f.url, f.check, f.selector, f.detail].join('|');
  const entry = merged.get(key) ?? { ...f, lang: undefined, on: [] };
  if (!entry.on.includes(f.lang)) entry.on.push(f.lang);
  merged.set(key, entry);
}
const result = [...merged.values()].map(({ lang, ...rest }) => rest).sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
console.log(JSON.stringify(result, null, 2));
console.error(`${result.filter((f) => f.severity === 'error').length} errors, ${result.filter((f) => f.severity === 'warning').length} warnings, languages shown: ${[...shownLangs].join(', ') || 'none'}`);
process.exit(result.some((f) => f.severity === 'error') ? 1 : 0);
