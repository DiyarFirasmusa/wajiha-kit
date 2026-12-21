# CLAUDE.md — {{PROJECT_NAME}}

{{PROJECT_DESCRIPTION}}

An admin dashboard: signed-in staff list, filter, create, edit and delete
records behind permission checks. Arabic default (RTL), English LTR.

Stack: React SPA on Vite, TypeScript (strict), router: {{ROUTER}} (the one already in the project: never
replace it), TanStack Query, TanStack Table, Zustand 5 (client state
only), axios, react-hook-form + zod 4, base-ui / shadcn-style primitives,
Tailwind CSS v4 tokens, i18next, sonner, Sentry. Tests: Vitest + Testing
Library + MSW, Playwright + axe. oxlint, oxfmt, husky + lint-staged +
commitlint. Package manager: **npm**.

The bar every change meets: `.claude/rules/quality-bar.md`. Area rules: `.claude/rules/`
(loaded on read or edit of a matching file, not on search).

## Hard rules

- Every file under `src/` is `.ts` / `.tsx`. No `any`, no `@ts-ignore` /
  `@ts-expect-error`, no `as` to silence the compiler. Use `unknown` and narrow.
- The stack and the folder structure are fixed: do not add or swap a framework, a router or a library, and do not
  move, rename or delete folders. Copy the pattern of the nearest existing file (`structure.md`).
- The URL owns a list's page, page size, sort and filters (`routing.md`); the
  Query cache owns server data. Neither is copied into `useState` or Zustand.
- Every route behind login has a permission guard and every action checks its
  permission (`permissions.md`); the backend still decides.
- Only the API clients toast API results and handle 401 (`api-layer.md`).
- A submit or a destructive action is single-flight (a ref, not `isPending`); delete confirms first (`forms-crud.md`).
- No hardcoded user-facing strings: every string goes in both `ar` and `en`.
- No PII in Sentry or logs (`error-monitoring.md`).
- Never test against the live site ({{LIVE_HOST}}). Use MSW, local mocks or UAT ({{UAT_HOST}}).
- Never touch deploy config (`.github/`, `deploy/`, `server/`, the `build` script).
- One branch per task from `origin/{{DEFAULT_BRANCH}}`. Ask before every commit
  and push. Never open or merge a PR, never push to {{PROTECTED_BRANCHES}}.

## Commands

```sh
npm run dev               # Vite on :{{DEV_PORT}}
npm run typecheck         # tsc --noEmit
npm run lint:check        # oxlint (npm run lint fixes)
npm run fmt:check         # oxfmt (npm run fmt writes)
npm run test              # vitest run; one file: npx vitest run <path>
npm run i18n:validate     # when translations changed
npm run test:e2e          # Playwright on :{{E2E_PORT}}; when a route, flow or layout changed
npm run build             # last
npm run check             # typecheck + lint:check + test
```

## Folder layout

The project's own folders (`project.md` and the existing code) are the layout. Full rule: `.claude/rules/structure.md`.
New code goes next to the files of the same kind. The kit's example paths (`features/`, `components/`, `api/`, …) are
names for the kind of file, not folders to create.

- **Containers render, hooks think.** A page container is JSX plus one page hook.
- **A file lives in the deepest folder that contains every importer.** A page never imports a sibling page.
- **Imports go up, never sideways.** Same import style (relative or `@/…`) as the code around it.

## API layer (full rules: `api-layer.md`)

- `privateApi` (Bearer, single-flight refresh on 401 + one retry) and
  `publicApi` (no token) in `src/api/`. Base URL from `{{API_BASE_ENV}}`.
- The interceptors unwrap the response envelope (when the backend has one) and
  toast every mutation success and every error, in one place.
- Endpoints in `constants/api.ts`, keys from `qk` in `constants/query-keys.ts`.
- Mirror the backend's OpenAPI exactly: field names, paging shape, enums,
  nullables. Missing or wrong backend behaviour gets reported, not faked.

## Task delivery

- Implement directly: `task` for a new task, `dash-create-route` / `-table` /
  `-crud` / `-filter-bar` / `-detail` / `-settings-form`, `verify` before saying done,
  `review` before asking to commit a non-trivial change.
- Long runs: keep a todo list and keep going until done or truly blocked.

## Branches and environments

- Task branches come from `origin/{{DEFAULT_BRANCH}}`; the user opens PRs from
  `https://github.com/{{GITHUB_REPO}}/compare/{{DEFAULT_BRANCH}}...<branch>?expand=1`.
- Conventional commits (`fix(users): …`), never `--no-verify`.

## How the user talks (short, mixed languages, typos: read intent, not spelling)

| They write                         | They mean                                                         |
| ---------------------------------- | ----------------------------------------------------------------- |
| `commit`, `commit push`, `yes`     | Approval to commit **and** push the task branch (`commit-push`)   |
| `continue`                         | Resume the last unfinished step; don't restart or re-ask          |
| `all`, `check all`, `other pages`  | Every occurrence, proven by a final grep                          |
| `link`, `link pr`                  | Print the compare link + PR description (`commit-push`)           |
| `why …?`, `explain`                | Answer only, no edits                                             |
| `fast`                             | Shortest correct path; the gates still run                        |
| a Figma link                       | Match it exactly (`figma-match`)                                  |

## Conventions

- Logical CSS properties only (`rtl.md`). Every async UI state handles loading,
  error and empty; API errors are toasted by the client, validation errors
  show inline on the field.
- Comments explain why, never what. Files stay under 500 lines. Every task
  ships with tests (`testing.md`).

## Glossary

| Term        | Meaning                                            |
| ----------- | -------------------------------------------------- |
| Entity      | One backend resource with its own feature folder   |
| Row action  | An action on one table row (view, edit, delete)    |
| Bulk action | An action on the selected rows of the current page |
| UAT         | {{UAT_HOST}}, the test environment                 |
| …           | _project terms go here_                            |
