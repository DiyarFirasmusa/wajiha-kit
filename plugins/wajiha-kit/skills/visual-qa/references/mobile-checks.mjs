// Mobile layout check for one or more URLs. Needs Playwright (the project's own, or `npx playwright`).
//   node mobile-checks.mjs <outDir> <url> [<url> ...]
// Phones: iPhone 13 (390) and Pixel 7 (412), plus a 360 and a 320 width. Each page is loaded in ar (rtl) and en (ltr)
// by setting <html lang dir> only when the app does not do it by itself: an app that keeps the language in the URL
// (/ar/..., /en/...) is given one URL per language. Set CHROME_PATH to use an installed Chrome/Chromium instead of Playwright's own. Prints a JSON list of findings and writes
// one screenshot per page, phone and language into <outDir>. A result is labelled with the language the page showed, not the one
// asked for; a language that never showed is a language-not-shown warning. Exit code 1 when there is an error.
import { mkdirSync } from 'node:fs';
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
const { chromium, devices } = playwright;


const [outDir, ...urls] = process.argv.slice(2);
if (!outDir || urls.length === 0) {
  console.error('usage: node mobile-checks.mjs <outDir> <url> [<url> ...]');
  process.exit(64);
}
mkdirSync(outDir, { recursive: true });

const PHONES = [
  { name: 'iphone-13', ...devices['iPhone 13'] },
  { name: 'pixel-7', ...devices['Pixel 7'] },
  { name: 'small-360', viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  { name: 'tiny-320', viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
];
const LANGS = [{ name: 'ar', dir: 'rtl' }, { name: 'en', dir: 'ltr' }];
const MIN_TAP = 44;
const CAP = 12;

const inspect = ({ minTap, cap }) => {
  const found = [];
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const describe = (el) => {
    const parts = [];
    for (let n = el; n && n !== document.body && parts.length < 3; n = n.parentElement) {
      const c = [...n.classList].slice(0, 2).join('.');
      parts.unshift(`${n.localName}${n.id ? '#' + n.id : ''}${c ? '.' + c : ''}`);
    }
    return parts.join(' > ');
  };
  const add = (check, el, detail) => { if (found.length < cap) found.push({ check, selector: describe(el), detail }); };
  const clippedByAncestor = (el) => {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const st = getComputedStyle(n);
      if (st.overflowX !== 'visible' || st.overflow !== 'visible') {
        const r = n.getBoundingClientRect();
        if (r.left >= -1 && r.right <= vw + 1) return true;
      }
    }
    return false;
  };
  const shown = (el) => {
    const b = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
  };

  const sideways = document.documentElement.scrollWidth - vw;
  if (sideways > 1) add('horizontal-scroll', document.documentElement, `page is ${sideways}px wider than the screen`);

  for (const el of document.body.querySelectorAll('*')) {
    if (!shown(el)) continue;
    if (el.closest('[class*="tsqd"], [class*="tsrd"], [class*="TanStackRouterDevtools"], [class*="react-query-devtools"], #__next-build-watcher, vite-error-overlay')) continue;
    const b = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    const inFixed = s.position === 'fixed';
    const decorative = el.closest('svg') && el.localName !== 'svg';
    const visuallyHidden = b.width <= 1 || b.height <= 1 || /\bsr-only\b/.test(el.className?.baseVal ?? el.className ?? '');
    if (!inFixed && !decorative && !visuallyHidden && (b.right > vw + 1 || b.left < -1) && b.width <= vw * 3 && !clippedByAncestor(el) && !el.closest('[data-scroll-x], .overflow-x-auto, [style*="overflow-x"], [aria-hidden="true"]')) {
      add('outside-screen', el, `box ${Math.round(b.left)}..${Math.round(b.right)} on a ${vw}px screen`);
    }
    if (!visuallyHidden && el.children.length === 0 && el.textContent.trim() && (s.overflowX === 'hidden' || s.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1 && s.textOverflow !== 'ellipsis') {
      add('text-cut-off', el, `text is ${el.scrollWidth}px in a ${el.clientWidth}px box`);
    }
    if (el.matches('a[href], button, [role="button"], input:not([type="hidden"]), select, textarea, [role="tab"], [role="menuitem"]')) {
      const field = el.matches('input:not([type="checkbox"]):not([type="radio"]), select, textarea');
      const wantW = field ? 40 : minTap;
      const wantH = field ? 40 : minTap;
      if ((b.width < wantW || b.height < wantH) && !(el.matches('a') && el.closest('p, li') && el.textContent.trim().length > 0 && b.height < minTap && el.closest('p'))) {
        add('small-tap-target', el, `${Math.round(b.width)}x${Math.round(b.height)}px, wanted at least ${wantW}x${wantH}`);
      }
      if (b.top >= 0 && b.bottom <= vh) {
        const coverOf = () => {
          const now = el.getBoundingClientRect();
          const cx = Math.min(Math.max(now.left + now.width / 2, 0), vw - 1);
          const cy = Math.min(Math.max(now.top + now.height / 2, 0), vh - 1);
          const top = document.elementFromPoint(cx, cy);
          return top && !el.contains(top) && !top.contains(el) ? top : null;
        };
        // Behind the sticky column of a table that scrolls sideways is fine when scrolling the table brings it out.
        if (coverOf()) el.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'center' });
        const cover = coverOf();
        if (cover) add('covered-control', el, `covered at its centre by ${describe(cover)}`);
      }
    }
    if (el.localName === 'img' && el.complete && el.naturalWidth === 0) add('broken-image', el, 'image did not load');
  }
  return found;
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const all = [];
const shownLangs = new Set();
for (const url of urls) {
  for (const phone of PHONES) {
    for (const lang of LANGS) {
      const { name, ...context } = phone;
      const ctx = await browser.newContext({ ...context, locale: lang.name });
      const page = await ctx.newPage();
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        const shown = await page.evaluate(async (l) => {
          await document.fonts.ready;
          if (!document.documentElement.getAttribute('dir')) {
            document.documentElement.setAttribute('dir', l.dir);
            document.documentElement.setAttribute('lang', l.name);
          }
          return (document.documentElement.lang || l.name).toLowerCase().split('-')[0];
        }, lang);
        shownLangs.add(shown);
        const findings = await page.evaluate(inspect, { minTap: MIN_TAP, cap: CAP });
        const shot = `${outDir}/${new URL(url).pathname.replace(/\W+/g, '_') || 'root'}-${name}-${shown}.png`;
        await page.screenshot({ path: shot, fullPage: true });
        for (const f of findings) all.push({ url, phone: name, lang: shown, shot, ...f });
      } catch (error) {
        all.push({ url, phone: name, lang: lang.name, check: 'load-failed', selector: '', detail: String(error.message ?? error) });
      }
      await ctx.close();
    }
  }
}
await browser.close();
const missing = LANGS.map((l) => l.name).filter((name) => !shownLangs.has(name));
if (shownLangs.size > 0 && missing.length > 0) {
  all.push({ url: urls.join(' '), phone: 'all', lang: 'all', check: 'language-not-shown', selector: 'html', detail: `no page was shown in ${missing.join(', ')}: give that language's address too (/ar/... and /en/...), or open the app with that language chosen` });
}
// One line per problem, not per phone: the same selector and detail on several phones and languages is one finding.
const WARNINGS = new Set(['small-tap-target', 'language-not-shown']);
const merged = new Map();
for (const f of all) {
  const key = [f.url, f.check, f.selector, f.detail.replace(/\d+/g, 'N')].join('|');
  const entry = merged.get(key) ?? { severity: WARNINGS.has(f.check) ? 'warning' : 'error', check: f.check, url: f.url, selector: f.selector, detail: f.detail, on: [], shots: [] };
  const where = `${f.phone}/${f.lang}`;
  if (!entry.on.includes(where)) entry.on.push(where);
  if (f.shot && !entry.shots.includes(f.shot)) entry.shots.push(f.shot);
  merged.set(key, entry);
}
const findings = [...merged.values()].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
console.log(JSON.stringify(findings, null, 2));
console.error(`${findings.filter((f) => f.severity === 'error').length} errors, ${findings.filter((f) => f.severity === 'warning').length} warnings, languages shown: ${[...shownLangs].join(', ') || 'none'}`);
process.exit(findings.some((f) => f.severity === 'error') ? 1 : 0);
