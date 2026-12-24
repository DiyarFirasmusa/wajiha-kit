# CLAUDE.md

A public website and an admin dashboard in one TanStack Start project. Arabic (RTL) is the default language,
English (LTR) is equal. The public site is server-rendered; the admin lives at `/{lang}/admin`, renders in the
browser only (`ssr: false`), is never indexed, and talks to an API (a mock API inside the browser until you
connect a backend). The long guide for people is `STRUCTURE.md` (Arabic). This file is the short version for you.

Stack: React 19, TanStack Start + Router (file routes), TypeScript strict, Tailwind v4 with one token system,
Base UI, TanStack Query 5 (admin only), Zustand, react-hook-form + zod 4, i18next (one instance, in the router
context), axios (admin API only), MSW (the mock API). Tests: Vitest + Testing Library, Playwright + axe.
oxlint, oxfmt, husky, commitlint. Package manager: npm. Node 24+.

Rules come from the wajiha-kit plugin (no files in this project) and load by path: `routing`, `api-layer`, `i18n-rtl`, `styles-tokens`,
`permissions`, `testing`.

A main session (not a subagent) that did not start with a `… — session context` block runs without the kit (not installed, or
opened in a parent folder): say so once, with the fix: `claude plugin marketplace add DiyarFirasmusa/wajiha-kit`,
`claude plugin install wajiha-kit@wajiha-kit --scope project`, then open Claude Code in this folder.

## Hard rules

- `src/features/site` and `src/features/admin` never import each other. `src/shared` (UI, styles and config
  included) never imports a feature or a route (and `shared/components` no server code). Shared code goes down into `shared/components`
  (UI) or another `shared` folder (no UI). Lint enforces it for `@/` and for relative paths; `npm run check:boundaries` proves it.
- `axios` only inside `src/features/admin/api`, and only `api/` and `<x>.service.ts` import `api/client` or
  `api/endpoints`: pages, hooks and components go through the service. Only tests import `mocks/` or `src/test/`.
  The site never imports TanStack Query or MSW; route files and `router.tsx` never import the admin statically.
  No default import of `i18next`: use `useTranslation`.
- Admin code must not reach the public pages. `src/routes/$locale_/admin.tsx` and the other admin route files
  are in the public entry chunk: import admin code there only through `import()` or the route's split
  properties (`component`, `notFoundComponent`). `npm run check:bundle` fails on a leak or a size regression.
- Admin pages: URL starts `/{lang}/admin`; links use `to="/$locale/admin/..."` with `params={{ locale }}`.
  Never add an admin route to the public `NAV` (it does not compile). The admin stays `noindex`, out of
  `sitemap.xml`, and not `Disallow`ed in `robots.txt`.
- No user-facing string in code: `t('group.key')`, both `ar` and `en` in the same change.
- Logical CSS only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`): no `ml-`, `mr-`, `left`, `right`.
- No hardcoded colours or spacings: token utilities only (`bg-surface`, `text-text-primary`, ...).
- The CSP is strict (`style-src 'self'`, no inline script without a nonce, no eval): no style-injecting
  libraries, no inline `style=` for layout, no third-party script without an entry in `THIRD_PARTY`
  (`src/shared/server/security-headers.ts`). `VITE_*` values reach the browser: never a secret.
- No `any`, no `@ts-ignore`, no `!`, no `console.log`, files under 400 lines. Every async view handles
  loading, error and empty. A submit is single-flight.
- Never edit: `src/routeTree.gen.ts`, `src/shared/style/theme.css`, `src/shared/style/preset.css` (generated), `.env*`,
  `.github/`, `deploy/`, `public/mockServiceWorker.js` (a build with the mock off drops it from `.output`).
- Ask before every commit and push. Conventional commits (commitlint). One branch per task.
- A failed view offers a retry.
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

## How we write code

- Components are named `function` declarations: no arrow components, no `React.FC`.
- One exported component per file (`icons.tsx` and `dialog-layout.tsx`, sets of small parts, are the exceptions). No
  barrel files.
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

## Commands

```text
npm run dev               # :5190, admin on the MOCK API (any login; see "Mock API users")
npm run dev:api           # :5190, admin on the real API from .env.local (VITE_ADMIN_API_MOCK=false)
npm run typecheck | lint:check | fmt (writes) | fmt:check | i18n:validate | test
npm run tokens            # regenerate src/shared/style/theme.css and preset.css from src/shared/style/tokens
npm run check             # everything above plus env, css, tooling, boundaries, lint probe, image sizes, licences, unit tests (which include the format, server-function and link patterns)
npm run build             # production build in .output (no source maps; Docker runs this)
npm run build:proof       # the same plus hidden source maps, MOVED OUT of .output into .proof-maps/ (never served);
                          # then run check:bundle: every public page (sitemap, both languages, not-found) stays in
                          # budget and loads no admin module, and no .map is in .output or served
npm run check:maps        # fails when .output holds a source map (the Dockerfile runs it after its build)
npm run test:e2e          # builds, serves the production build on :5191 (E2E_PORT=5441 to change), Playwright
npm run check:vitals      # after build: LCP, CLS, JS bytes of the built site (web-vitals.budgets.json; in CI)
npm run check:full        # check + build:proof + check:bundle + test:e2e
npm run lint:types        # opt-in type-aware lint (prints the install line when its tool is missing); not in check
npm run test:mutation     # opt-in mutation test of the pure modules in stryker.config.json; not in check
npm run routes:manifest   # every route of src/routes with its kind and params
# Every e2e test fails on a console error, hydration warning or 4xx/5xx unless it called guard.allow first.
```

One test file: `npx vitest run path/to/file.test.tsx`. One e2e project: `npx playwright test --project=en-desktop`.
After adding a route file run `npm run dev` or `npm run build` once: it regenerates `src/routeTree.gen.ts`.
After renaming or generating files run `npm run fmt`.

## Folder map

```text
src/routes/            thin route files: path, search validation, guards, head(), the component import
  __root.tsx           <html lang dir>, CSS, fonts, robots meta (noindex for the admin and failed pages)
  $locale.tsx $locale/ the public site (/ar, /en ...)  with the site header and footer
  $locale_/admin.tsx   the admin layout route (ssr: false), $locale_/admin/{login,_shell/*}
src/features/site/     the public site: <page>/{index.tsx,<page>-head.ts,locales/}, layout, config/nav.config.ts, i18n/resources.ts
src/features/admin/    the admin: <feature>/{index.tsx,use-<x>-page.ts,<x>.service.ts,use-<x>-queries.ts,prefetch.ts,validations.ts,locales/}
  api/ store/ guards/ layout/ constants/permissions.ts mocks/ i18n/ types/api.ts components/can.tsx locales/
src/shared/            everything both parts share: env, i18n, seo, server (headers), store, hooks, utils, and
src/shared/components/  UI: common/ is the only folder the public site uses; ui/ (primitives), table/, dialog/, fields/ are the
                        admin's kit (the site must not import them; check:bundle fails if they reach a public page); locales/
src/shared/style/       tokens/*.ts (source) -> theme.css, preset.css (generated); styles.css; component css
src/shared/config/      site.config.ts
src/test/              setup, MSW server, render helpers     e2e/  raw/ (server answers)  ui/ (browser)
```

## Add a public page

`src/features/site/<page>/` with `index.tsx`, `<page>-head.ts` (copy `about/about-head.ts`) and `locales/{ar,en}.json`;
add `src/routes/$locale/<page>.tsx` with `beforeLoad: ({ params, context }) => loadPageText('<page>', toLocale(params.locale), context.i18n)`
(the page's text loads with its route, `src/features/site/i18n/page-text.ts`; no registration); run
`npm run dev` once; for the menu, footer and sitemap add one `navItem` line in `nav.config.ts` and a `nav.<page>`
key in `src/shared/locales/`; add the page to `PAGES` (or `ADMIN_PAGES`) in
`e2e/fixtures/app.ts` with its `route` (`npm run routes:manifest`; `npm test` fails for a page no sweep opens). A simple page is flat (copy `about/`);
a page with a form or a server function splits into `components/`, `hooks/`, `server/`, `validations/` (copy `contact/`);
a page with a detail route nests it (`news/pages/article/`). Admin entities are always flat (copy `suppliers/`).

## Add an admin entity

Copy `src/features/admin/suppliers/` to `<entity>/` and rename (about 19 new files for a customers page: the folder has 17,
with 2 locale files and 5 test files, plus the route and `mocks/<entity>.ts`; 10 existing files change). Then: types in
`types/api.ts`, paths in `api/endpoints.ts`, keys in `api/query-keys.ts`, permissions in `constants/permissions.ts`
(a group with `read`, `write` and `delete`: `crudHandlers` and the nav test assume all three), a route file
`src/routes/$locale_/admin/_shell/<entity>.tsx` (copy `suppliers.tsx`), one line in `layout/nav-config.ts` plus the
`admin.nav<Entity>` label in `features/admin/locales/{ar,en}.json`. The mock API: sample rows in `mocks/seed.ts`
(write `seed<Entity>(index)` like `seedSupplier` and build the list with `Array.from`; lint rejects
`.map((row) => ({ ...row }))`), the list in `mocks/db.ts` (type and `resetMockDb`), a copy of `mocks/suppliers.ts` to
`mocks/<entity>.ts` (it is one `crudHandlers({...})` call: list, create, update, delete, search, paging, 401 and 403
come from `mocks/crud.ts`; do not hand-write handlers), and one `...<entity>Handlers` line in `mocks/handlers.ts`. Tests:
copy the feature's tests (the permission test `layout/nav-permissions.dom.test.ts` checks the new nav item against
its route guard by itself). Locale files are picked up by folder (no registration). The full step list with the
order and the traps is in `STRUCTURE.md`.

Traps: a word swap does not translate the Arabic text (`مورد`, `الموردين` in `locales/ar.json`) nor the seed code
`SUP-` and the id prefix `sup` in `mocks/<entity>.ts`: search for them by hand. The copy has list, create, edit and
delete; for fewer operations remove the matching pieces (a `delete` step touches the service, the queries file, the page
hook, `index.tsx`, the row actions, the locale keys and the tests) but keep the three-permission group. The overview page and
its `Overview` type (`overview/`, its own `prefetch.ts`) count suppliers only: a new entity does not appear there until
you edit `types/api.ts`, the mock's overview handler and the page. The copied page tests assume 23 sample rows
(a third page, `SUP-021` becomes `CUS-021`): seed at least 23, or change those numbers.

## Mock API users (`npm run dev` and e2e)

Any name signs in as administrator. `viewer`: read only, every change answers 403. `expired`: signs in, then
every request answers 401. `blocked`: the login answers 401. The mock enforces permissions like a backend.

## When a second feature needs a piece of another

Features never import each other. When a second feature needs a component, hook or helper that lives in one
feature, promote it in one change: move the file (and its test) to `src/shared/components/common/` (UI) or another `src/shared/` folder (hooks,
utils: no UI); give it plain props (no feature types, no feature locale keys: it takes text as props, or its
keys move to `src/shared/locales/`); update the first feature's import; then use it from the second. Never copy it,
and never import across features "just this once". Three copies of one small frame is the signal to promote it.

## Conventions

- Language is the URL prefix. The router context holds one i18n instance per request; the admin adds its
  texts lazily (`loadAdminI18n`). Texts every admin URL needs before that (not found, errors) live in `src/shared/locales`.
- Every admin page sets `head: adminHead('<feature>.title')`. The page has one `<h1>`; `#admin-main` is the `<main>`.
- List state (search, filter, page) lives in the URL and is validated in the route (`validateSearch`).
- Errors from the API are toasted once by the API layer; a caller that shows the error itself passes
  `silentError: true`. A success toast is `successMessage: '<key>'` on the request. A save form sends with
  `silentError: true` and calls `reportSaveError(form, error, FIELDS)` (`lib/apply-field-errors.ts`): the backend's
  field errors (Spring `errors[]`, Problem Details, a map; `api/problem.ts`) appear under their inputs, anything else is toasted.
- The admin session is written only by `store/session.ts` (`startSession`, `endSession`); leaving it (sign-out, 401)
  goes through `layout/end-session.ts`. One admin QueryClient (`getAdminQueryClient()`); route loaders only start
  `prefetchQuery` (never await, never block the page). A 401 that returns before `AdminRoot` mounted (a loader's
  prefetch on a hard reload) is kept by `api/session-events.ts` and delivered to the first listener: do not
  replace that with a check in a page. The stored session is versioned (`store/session-storage.ts`): another or no
  version is erased, with the old token, not migrated.
- Commit messages: `type(scope): subject`. Definition of done: `npm run check` (+ `npm run test:e2e` when a
  route or UI changed).
