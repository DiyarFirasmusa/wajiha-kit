# CLAUDE.md

A public company website, server-rendered, no admin and no database. Arabic (RTL) is the default language, English
(LTR) is equal; the language is the first URL segment (`/ar/...`, `/en/...`). The only write path is the contact
form, a server function that posts to a webhook. The long guide for people is `STRUCTURE.md` (Arabic). This file is
the short version for you. The demo company is fictional: replace it, never invent a real name.

Stack: React 19, TanStack Start + Router (file routes, Nitro server), TypeScript strict, Tailwind v4 with one token
file, i18next (one instance per request, in the router context, typed keys), react-hook-form + zod 4 (contact form
only). No state library: the theme is the `data-theme` attribute, the phone menu is `useState`. Tests: Vitest +
Testing Library, Playwright + axe. oxlint, oxfmt, husky, commitlint. Package manager: npm. Node 24+ (`.nvmrc`, `engines`, `engine-strict`).
No TanStack Query, axios, MSW or Base UI: the content is static and the form is one server function.

Rules come from the wajiha-kit plugin (no files in this project) and load by path: `routing-seo`, `i18n-rtl`, `content`, `styles-tokens`,
`contact-form`, `security-headers`, `testing`.

A main session (not a subagent) that did not start with a `… — session context` block runs without the kit (not installed, or
opened in a parent folder): say so once, with the fix: `claude plugin marketplace add DiyarFirasmusa/wajiha-kit`,
`claude plugin install wajiha-kit@wajiha-kit --scope project`, then open Claude Code in this folder.

## Hard rules

- No user-facing string in code: `t('group.key')`, every language (`LOCALES`) in the same change. Keys are typed: a
  typo fails `npm run typecheck`.
- Logical CSS only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`): no `ml-`, `mr-`, `left`, `right`.
- Colours and fonts come from `src/shared/style/tokens.css` utilities (`bg-surface`, `text-muted`, `text-primary`).
  No hex, no inline `style=`. A block filled with the brand colour uses `surface-primary`, not `bg-primary`.
- No `<title>` or `<meta>` in components: every page declares them in `head()` through `seo()`. The one exception is
  `ThemeColorMeta` in the root document (the router keeps one meta per name, so two `theme-color` tags cannot go in `head()`).
- Images go through `Picture` (width, height and alt are required). An article or page that is missing throws
  `notFound()` (a real 404), never a "not found" text with a 200.
- The CSP is strict (`style-src 'self'`, no inline script without the request nonce, no eval): no library that injects
  styles, no inline `style=`, no third-party host that is not listed in `THIRD_PARTY`
  (`src/shared/server/security-headers.ts`). Import `z` from `@/shared/lib/zod`, never from `'zod'` (lint enforces it;
  zod's own fast path would use eval).
- A new env value goes into `src/shared/env/schema.ts` and `.env.example` together. `VITE_*` reaches the browser:
  never a secret. `public-env.ts` reads the two browser values by hand on purpose (no zod in the browser bundle).
- No default import of `i18next`: use `useTranslation` (components) or `getFixedT` (outside React).
- No module-level state shared between requests: the router, the i18n instance and the CSP nonce are per request.
- No `any`, no `@ts-ignore`, no `!`, no `console.log`, files under 400 lines, kebab-case file names.
- Nothing hardcodes `'ar'` or `'en'`: the language list, direction, hreflang, fonts and date format come from
  `LOCALES` / `LANGUAGES` (`src/shared/lib/i18n/languages.ts`). `params.locale` is already a `Locale`: no `toLocale`.
- Article text is read only through `src/content/articles.ts` (async, per language), never imported by a page.
- A submit is single-flight (`createSingleFlight`) and handles loading, error and success.
- Never edit: `src/routeTree.gen.ts` (generated: `npm run routes`), `.env*`, `.github/`, `deploy/` (read it, do not change it).
- Ask before every commit and push. Conventional commits (commitlint). One branch per task.
- Every view that loads data has loading, error (with retry) and empty states.
- No `dangerouslySetInnerHTML` with data from outside the repo.
- No `!important` (the one reduced-motion rule in `styles.css` is the exception).
- No letter spacing on Arabic text.
- Never invent an API endpoint or field: ask what the backend gives.
- No commented-out code.
- No personal data in any log.
- Latin words, codes and numbers inside Arabic text get `dir="ltr"` or `<bdi>`; figures use `tabular-nums`.
- Text that can shrink inside a flex or grid gets `min-w-0` with `truncate` or a line clamp.
- Text sizes are named (the type scale), never pixel values, and nothing is smaller than 12px.
- A class string used in more than one place gets a named constant.
- A loading skeleton has the same grid and box sizes as the content it replaces.
- Menus and dialogs close with Escape, every input has a label, and an icon-only button has a name.

## Commands

```text
npm run setup:env         # once: copies .env.example to .env.local (build and dev read it)
npm run dev               # http://localhost:5190 (fixed port: strictPort). A server: it never exits, so do not run it in the foreground of a script
npm run routes            # regenerates src/routeTree.gen.ts from src/routes and exits (1-2 s): run it after adding a route file
npm run typecheck | lint:check | fmt (writes) | fmt:check | i18n:validate | check:env | check:css | check:tooling | check:images | check:licenses | lint:probe | test
npm run check             # all of the above in one run
VITE_SITE_URL=https://example.com npm run build   # then: npm run check:bundle (page size budget, form libs only on /contact)
npm run test:e2e          # builds, serves the production build on :5191 (E2E_PORT=5461 to change), Playwright
npm run check:vitals      # after build: fails on slow load, page jumps, stutter while scrolling and weight (web-vitals.budgets.json; in CI)
npm run check:full        # check + build + check:bundle + test:e2e
npm run lint:types        # opt-in type-aware lint (prints the install line when its tool is missing); not in check
npm run test:mutation     # opt-in mutation test of the pure modules in stryker.config.json; not in check
npm run routes:manifest   # every route of src/routes with its kind and params
```

One unit file: `npx vitest run path/to/file.test.ts`. One e2e project: `npx playwright test --project=en-desktop`;
`E2E_SKIP_BUILD=1` reuses the last build. After adding a route file run `npm run routes` (it exits; `npm run dev` would
not). After adding, renaming or copying files run `npm run fmt`.

Every e2e test is watched: a console error, a hydration warning, an uncaught exception or an answer of 400 and above
fails it. A test that provokes one on purpose calls `guard.allow(404, /pattern/)` first (`e2e/harness/`).

## Folder map

```text
src/routes/            thin route files: path, head(), loader, the component import
  __root.tsx           <html lang dir>, CSS, fonts, theme init script, robots meta for failed pages
  $locale.tsx          typed language param (`params.parse`: an unknown language does not match), header + footer
  $.tsx  $locale/$.tsx splat routes: any unmatched URL is a real 404 (title and noindex come from its status)
  $locale/             index, about, services, contact, news/index, news/$slug
  index.tsx            "/" redirects to a language (cookie, Accept-Language, default)
  robots[.]txt.ts  sitemap[.]xml.ts
src/features/website/<page>/   index.tsx, locales/<language>.json, use-<page>-page.ts only when the page loads data
  contact/{components,hooks,server,validations}   news/pages/article/ (the head and page of one article)
src/content/           the CMS seam: articles.ts (async API), articles.data.ts + bodies/<slug>.ts (demo data), types.ts
src/features/fallback/  not-found and route-error pages
src/shared/            components/ (header, footer, Picture, ArticleCard), hooks/ (create it for a hook more than one
                       feature uses: use-<name>.ts, no JSX), env/, lib/i18n (registry, resources, key
                       types), lib/seo (seo, pageHead), lib/zod.ts, server/ (security headers, env check, "/" redirect),
                       style/ (tokens, fonts), utils/ (theme, dates), locales/
src/shared/config/     site.config.ts (name, email, phone, share image), nav.config.ts (menu, footer, sitemap) and
                       canonical-site.ts (the pages and slug routes the server may redirect to)
src/start.ts           request middleware: body limit, CSRF, canonical redirect, security + cache headers
src/test/              setup.ts, render.tsx      e2e/  raw/ (server answers)  ui/ (browser)  fixtures/
scripts/               checks (env, css, i18n, tooling, bundle) and the e2e server
```

## Add a page

Every file an added page touches, in order (nothing else: the tests read NAV, the route tree and `PAGES`):

1. `src/features/website/<page>/index.tsx` and `locales/<language>.json` for every language (loaded by a glob: no
   registration; the validator checks them).
2. `src/shared/lib/i18n/i18next.d.ts`: `import type x from '@/features/website/<page>/locales/<default>.json'` and
   `& typeof x` (the typed keys; the validator fails if you forget).
3. `src/routes/$locale/<page>.tsx`: copy `about.tsx`; its head is `pageHead(params.locale, '/$locale/<page>')` and its
   `beforeLoad` loads the page's own text (`loadPageText('website/<page>', ...)`: page text is not in the entry script).
4. `npm run routes` (regenerates `src/routeTree.gen.ts` and exits), then `npm run fmt`.
5. `src/shared/config/nav.config.ts`: one `navItem(...)` (menu, footer, sitemap and head: `labelKey`, `metaTitleKey`,
   `metaDescriptionKey`), and the `nav.<page>` key in `src/shared/locales/<language>.json`. Without it the page
   would ship with no title, description or canonical, so `npm run typecheck` fails (the error names the route) and
   `src/routing-head.test.ts` fails too.
6. `e2e/fixtures/app.ts`: add the page to `PAGES` (SEO, axe, layout-shift, smoke and route sweep loops), with its
   `route` as `npm run routes:manifest` prints it. `npm test` fails for a page route that no sweep opens.
7. Only if the page is a new kind (a form, a heavy widget): give it a line in `BUDGETS` in
   `scripts/check-bundle-size.mjs`. A page removed or renamed leaves that list in the same commit (it answers 404).

A page that should not be in the header and footer (a site with many guides or legal pages) still gets its `NAV`
entry, with `menu: false`: head, sitemap and the route checks read `NAV`; the header and footer read `MENU`.

Write a route file in one step (the Write tool, or write the full file elsewhere and move it). While `npm run dev`
runs, the router plugin fills a file it sees empty with its own scaffold ("Hello ...") and may rewrite route files
(`EPERM rename .tanstack/tmp` on Windows): stop dev, or write the whole file at once, then `npm run routes`.

A page with a slug (`/$locale/<parent>/$slug`, like an article) is not in NAV: its head is its own `*-head.ts`, its
sitemap entries come from `src/content/sitemap-entries.ts`, and it needs one line in `src/shared/config/canonical-site.ts`
(`slugRoutes`; a slug of two or more segments, `/$locale/rules/$group/$name`, is `{ segments: 2, resolve }`) so a link in another case is redirected to the stored spelling; `routing-head.test.ts` fails
without it, and its `SAMPLE_PARAMS` needs a sample for a new parameter name.
Then `npm run check` and `npm run test:e2e`.

## Add a language

One registry, `src/shared/lib/i18n/languages.ts`. Every file an added language touches (the full steps are in
the kit rule `i18n-rtl`); no test file is on this list, because tests are built from `LOCALES`:

1. `languages.ts`: the code in `LOCALES` and an entry in `LANGUAGES`. Then `npm run typecheck` lists the rest:
2. `src/shared/config/site.config.ts` (`SITE.names`), `src/shared/style/fonts.ts` (`PRELOAD_FONTS`),
   `src/content/articles.data.ts` (each article's `text`) and each `src/content/bodies/<slug>.ts`.
3. `<code>.json` beside every `locales/ar.json`, in every folder (`npm run i18n:validate` lists the missing ones).
4. `npm run check` (add `npm run test:e2e`): green with no edit to a test. A test that fails after a new language
   was hard-coding the old list: fix the test to read `LOCALES`, never delete the assertion. Tests use `zz`, not a
   real code, for "an unsupported language", so no real language collides with them.

## A site with no form

Remove the contact page and everything that only it needs, in one change: the `contact/` feature folder and
`src/routes/$locale/contact.tsx` (then `npm run routes`); its `NAV` entry and `nav.contact` keys; `CONTACT_WEBHOOK_URL`
from `src/shared/env/schema.ts`, its test, `src/shared/server/env.server.ts` and `check-env-plugin.ts` (and their tests), `vite.config.ts`
and `.env.example` (`npm run check:env` proves they agree); `e2e/ui/contact.spec.ts` and the contact lines in the
other specs and `PAGES`; `/ar/contact` in `scripts/check-bundle-size.mjs` (then the form markers can go too);
`react-hook-form`, `@hookform/resolvers` and, if nothing else validates, `zod` from `package.json`. `deploy/` is not
yours to edit: tell the owner that the `/_serverFn/` rate limit in `deploy/nginx/site.conf` is now unused (it is
harmless). Search the tree for `contact` and `CONTACT_` before you call it done.

## Add a language string

Page text: `src/features/website/<page>/locales/<language>.json`. Text used everywhere (nav, footer, errors):
`src/shared/locales/`. Same key, same `{{variables}}` in both files, shape `group.key`. Use `t('group.key')` with a
literal key. `npm run i18n:validate` checks it.

## Add a contact form field

`validations/contact-schema.ts` (schema and `EMPTY_CONTACT`), `components/contact-form.tsx` (label, input,
`aria-invalid`, `aria-describedby`), the error and label keys in the feature's `locales/` (a new error message
also goes into `CONTACT_MESSAGES`, so the form can translate it with a typed key),
`server/deliver-contact.server.ts` (the JSON posted to the webhook), and the tests next to them. Keep the honeypot
`contactRef` and its odd name.

## When a second feature needs a piece of another

Features never import each other. When a second feature needs a component, hook or helper that lives in one
feature, promote it in one change: move the file (and its test) to `src/shared/components/`, `src/shared/hooks/`
or `src/shared/utils/`; give it plain props (no feature types, no feature locale keys: it takes text as props, or its
keys move to `src/shared/locales/`); update the first feature's import; then use it from the second. Never copy it,
and never import across features "just this once". Three copies of one small frame is the signal to promote it.

## How we write code

- Components are named `function` declarations: no arrow components, no `React.FC`.
- One exported component per file (`icons.tsx`, the icon set, is the exception). No barrel files.
- Props are an `interface XProps` above the component, destructured in the signature.
- `interface` for object shapes, `type` for unions and derived types.
- Data and logic live in hooks; a page's `index.tsx` renders.
- Conditional markup is a ternary with `null`, not `&&`.
- Early returns use braces.
- A short handler is an inline arrow; a longer one is a named function. Callback props are `onX`.
- A promise you do not await gets `void`.
- Derived booleans read `isX` or `canX`.
- Do not create a variable, function or component that is used once: write it where it is used, and name it when a
  second place needs it. Fixed lists at the top of a file and `Props` interfaces are allowed, and so is moving a part
  out of a file that passes 400 lines.

## Conventions

- Every plain page: `head: ({ params }) => pageHead(params.locale, '/$locale/<page>')`. One `<h1>` per page;
  `<main id="main">` comes from `LocaleLayout`. A page that reads content gets it from its route `loader`
  (`getArticle(params.slug, params.locale)`), and head and component read the same `loaderData`. Cards and
  components in `src/shared` take plain props and import no feature.
- Tests sit next to the file. A test that needs the browser (`window`, storage) is named `*.dom.test.ts`.
- Commit messages: `type(scope): subject`. Definition of done: `npm run check` (+ `npm run build`,
  `npm run check:bundle` and `npm run test:e2e` when a route, a header or the UI changed).
