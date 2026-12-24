# CLAUDE.md — {{PROJECT_NAME}}

{{PROJECT_DESCRIPTION}}

One TanStack Start project with two apps: a public, server-rendered **site** and an **admin** dashboard under
`{{ADMIN_PATH}}` (after the language segment when the site has one: `/{lang}{{ADMIN_PATH}}`). They share the toolchain,
the root route, the design tokens and the shared folders; their features, rules and checks are separate, and neither
imports the other.
Rules come from the wajiha-kit plugin (no copies in this project) and load when a matching file is read or edited, not searched. The bar every change
meets: the `quality-bar` rule. This project's own facts: `.claude/rules/project.md`. A main session (not a subagent) that did not start with a
`… — session context` block runs without the kit (not installed, or opened in a parent folder): say so once, with the fix:
`claude plugin marketplace add DiyarFirasmusa/wajiha-kit`, `claude plugin install wajiha-kit@wajiha-kit --scope project`, then open Claude Code here.

| App   | Profile   | Code                                              | Routes                  | Rendering                    |
| ----- | --------- | ------------------------------------------------- | ----------------------- | ---------------------------- |
| site  | website   | `src` outside `{{ADMIN_DIR}}`                     | `{{SITE_ROUTES}}`       | SSR, SEO, public             |
| admin | dashboard | `{{ADMIN_DIR}}`                                   | `{{ADMIN_ROUTES}}`      | `ssr: false`, `noindex`, auth |

Which app is a file in? The longest `path` in `.claude/wajiha-kit.json` → `apps`. The hooks, the rules and the skills
follow that answer: `web-*` skills and the `site` rules for the site, `dash-*` skills and the `admin-*` rules for the admin.

## Hard rules

- **Never import across apps.** `{{ADMIN_DIR}}/**` and the site's features do not import each other. Code both need
  moves down into a shared folder (for example `src/components` for UI, `src/shared` for code without UI) that imports
  no feature and no route. Lint enforces the direction, for `@/` and relative imports alike.
- **Admin code never reaches a public page.** Route files are in the public entry chunk: they import admin code only
  through `import()` or the route's split properties (`component`, `notFoundComponent`), never statically, and
  `router.tsx` imports none. After a change to route files or imports, prove it with the project's bundle check (or
  the source maps of the scripts a public page loads): no admin module may be among them.
- **One i18n instance per request**, in the router context; the admin adds its own bundles to it when its layout loads
  (`beforeLoad`). Text an admin URL shows before that (not found, errors) lives in the shared bundle. The admin owns its
  QueryClient (browser only: it is never put in the router context or returned from `beforeLoad`) and its session store.
- **The admin layout route is `ssr: false`** and its loaders only start requests (`prefetchQuery`, no `await`).
- **Every admin path starts with `{{ADMIN_PATH}}`**, after the language segment when there is one (links, `navigate`,
  redirects, tests). `tsc` cannot catch a missed prefix when the same path exists on the site (`/login`, `/`): grep for it.
- The admin is never indexed: `noindex` header and meta, `Cache-Control: private, no-store`, never in the site's nav or
  `sitemap.xml`. Not disallowed in robots.txt, which would hide the `noindex`.
- Module top-level code must be SSR-safe in both apps (no `window` outside effects; the server bundle still imports the
  admin's route files) and holds no state shared between requests (router, i18n instance, CSP nonce are per request).
- One token system and one stylesheet for both apps; admin-only values, if any, live in that same theme. Never
  hardcode a colour.
- `<html lang dir>` and the theme attribute have one owner, the root route, for both apps (the language from the URL,
  a saved theme applied before first paint). The admin never sets them.
- Env names differ per app (`apiBaseEnv` per app in the config); never reuse one name with two meanings.
- TypeScript strict: no `any`, no `@ts-ignore`, no `as` to silence the compiler. No hardcoded user-facing strings.
- Never test against the live site ({{LIVE_HOST}}). Use MSW, local mocks or UAT ({{UAT_HOST}}).
- Never touch deploy config (`.github/`, `deploy/`, `server/`, the `build` script) or generated files.
- One branch per task from `origin/{{DEFAULT_BRANCH}}`. Ask before every commit and push. Never open or merge a PR,
  never push to {{PROTECTED_BRANCHES}}.

## Commands

```sh
{{PM_RUN}} dev            # one dev server on :{{DEV_PORT}} serves both apps
{{PM_RUN}} typecheck      # whole project
{{PM_RUN}} lint:check
{{PM_RUN}} test           # unit tests of both apps
{{PM_RUN}} i18n:validate  # every locale file of both apps
{{PM_RUN}} build          # last
```

The gate runs each app's own related-tests and i18n commands on its own files (`apps[].commands`).

## Folder layout (an example: `project.md` and existing code win)

```text
src/
├── routes/
│   ├── __root.tsx        → the one root for both apps (document, <html lang dir>, theme, robots meta)
│   ├── _site/ _site.tsx  → the site's routes and layout
│   └── admin/ admin.tsx  → the admin's routes; admin.tsx = layout (ssr: false, noindex, guard, providers)
├── features/             → the SITE (feature folders, server functions, SEO)
├── admin/                → the ADMIN (api, features, guards, layout, locales, services, store…)
├── components/ shared/   → code both apps use (UI / no UI); imports no feature and no route
├── style/                → the one token system and stylesheet
└── router.tsx  routeTree.gen.ts   → shared; the route tree is generated, never edited
```

With a language segment both apps sit under it: the site under `$locale/`, the admin under `$locale_/admin` (the
trailing `_` keeps the language in the URL without the site's layout).

Inside each app the layout rules of its profile apply (`website`: feature folders under `src/features`;
`dashboard`: one folder per backend resource under `{{ADMIN_DIR}}/features`).

## Task delivery

- Say which app a task is for before starting; a new route goes under that app's routes folder.
- Implement directly: `task`, `web-create-route` / `-feature` / `-server-fn` / `-seo-page` for the site,
  `dash-create-route` / `-table` / `-crud` / `-filter-bar` / `-detail` / `-settings-form` for the admin,
  `verify` before saying done, `review` before asking to commit a non-trivial change.
- Refactor mode: `/wajiha-kit:refactor-mode` restructures one app at a time.

## Branches and environments

- Task branches come from `origin/{{DEFAULT_BRANCH}}`; the user opens PRs from
  `https://github.com/{{GITHUB_REPO}}/compare/{{DEFAULT_BRANCH}}...<branch>?expand=1`.
- Conventional commits (`fix(admin-users): …`), never `--no-verify`.

## How the user talks (short, mixed languages, typos: read intent, not spelling)

| They write                        | They mean                                                       |
| --------------------------------- | --------------------------------------------------------------- |
| `commit`, `commit push`, `yes`    | Approval to commit **and** push the task branch (`commit-push`) |
| `continue`                        | Resume the last unfinished step; don't restart or re-ask        |
| `all`, `check all`, `other pages` | Every occurrence in the right app, proven by grep               |
| `link`, `link pr`                 | Print the compare link + PR description (`commit-push`)         |
| `why …?`, `explain`               | Answer only, no edits                                           |
| a Figma link                      | Match it exactly (`figma-match`)                                |

## Conventions

- Logical CSS properties only (`rtl.md`). Every async UI state handles loading, error and empty.
- Comments explain why, never what. Files stay under 500 lines. Every task ships with tests (`testing.md`).
