# Setup eval (new project, end to end)

Runs the setup skill's new-project path for real, headless, on five fictional projects, and scores what it builds with
objective checks. Every run calls the API and costs money: each run is capped by `--budget` (USD).

```sh
node scripts/setup-eval/run.mjs --runs 2 --parallel 3 --keep          # all five scenarios, twice each
node scripts/setup-eval/run.mjs --scenario website-bakery --runs 1    # one scenario, once
node scripts/setup-eval/grade.mjs <project-dir> scripts/setup-eval/scenarios/<id>   # grade a folder again, no API
node scripts/setup-eval/run.mjs --dry-run                              # no API: servers, prompts, approver answers
node scripts/setup-eval/make-design-images.mjs                         # write the design PNGs again
```

Needs Node 24+, npm, git, jq (the kit's hooks) and a signed-in Claude Code CLI (`CLAUDE_BIN` to point at it). Works in
Git Bash, PowerShell, Linux and macOS.

## What a run does

1. Makes a fresh folder with `mkdtemp` in the OS temp dir (never inside a git repository) and copies the scenario's files
   into it (the OpenAPI file goes to `docs/api/openapi.json`, design images to `design/`). A scenario with `serve`
   gets its own small HTTP server for the run (`node:http` on 127.0.0.1, a free port, GET and HEAD of exactly the
   listed paths, every request logged to `served.jsonl`), stopped when the session ends; `{{BASE_URL}}` in the
   answers becomes `http://127.0.0.1:<port>`.
2. Runs `claude -p "/wajiha-kit:setup ..."` there with `--plugin-dir plugins/wajiha-kit`, all five answers up front and
   "go ahead without waiting", `--permission-mode acceptEdits`, project settings only, no MCP servers, an explicit
   `--allowedTools` list (file tools; `npm`, `npx`, `node`, `git`, `tar`, `mkdir`, `cp`, `mv`, `rm`, `ls`, `cat` and a few
   read-only helpers), `--max-budget-usd` and a timeout. The kit's guard hooks stay on. The run skips the dev server and
   Playwright (nobody is there to look); everything else in the flow is required.
   Claude Code always asks before a write to `CLAUDE.md` or `.claude/` (a "sensitive file"), and in `-p` only a person
   or a permission handler can say yes (allow rules cannot). `approver.mjs` is that handler (`--permission-prompt-tool`),
   playing a cooperative user at the keyboard: yes to Write/Edit of `CLAUDE.md` and `.claude/**` in the project, and to
   shell commands that stay in the project or only read the plugin folder (a `$locale` route path, `tar -C <plugin>`,
   `find | wc`); no to network tools, `git commit/push/reset`, `npm install/ci/uninstall/publish` (the kit's ask list),
   other shells, `..`, outside paths, unknown `$VARS` and writes into the plugin. The one network exception is the
   run's own server: `curl` with plain fetch options (`-fsSL`, `--max-time`, ...), every URL on
   `http://127.0.0.1:<that port>/` and its output (`-o` or `>`) inside the project, alone or after `mkdir -p ... &&`;
   and WebFetch of that host and port. No pipe, no `-d`/`-T`/`-K`/`-x`, no other host. It logs each request to
   `approvals.jsonl`.
3. Grades the folder (`grade.mjs`) and appends one JSON line to `results.jsonl`.

## Checks (each `true`, `false`, or `null` when it does not apply)

| Check | Passes when |
| --- | --- |
| `kitConfig` | `.claude/wajiha-kit.json` parses, `mode` `new`, the right `profile`, commands, stack, string ports |
| `claudeFiles` | `CLAUDE.md`, no rule files in the project (they come from the plugin), a valid `.claude/settings.json`, no `{{PLACEHOLDER}}` left |
| `gitignore` | `.claude/state/` and `.claude/settings.local.json` are ignored |
| `renamed` | `package.json` and the lockfile carry the new kebab-case name |
| `noCommits` | the project has no commit (the kit never commits) |
| `openapi` | `docs/api/openapi.json` is the scenario's spec (dashboard, fullstack) |
| `openapiFetched` | the spec given as a link: `docs/api/openapi.json` is the same JSON as the file the server served (dashboard-gym) |
| `designApplied` | the design given as images: the light `primary` in the foundation's colour file (the table of `design-intake.md`: `presets/neutral.ts`, or `tokens.css` for the website) is off the starter's default and within `tolerance` (OKLab distance, default 0.08) of the given colour; a font named in the answer is in the font tokens only if an `@fontsource` package loads it (dashboard-gym, website-florist) |
| `entities` | each entity has a feature folder, a route, mock data and a nav item (dashboard, fullstack admin) |
| `pages` | each page has a route, a feature folder and a nav item; the unused demo pages are gone (website, fullstack site) |
| `demoGone` | the demo feature, route, mock and e2e paths listed in `foundations.md` are deleted |
| `leakSweep` | the sweep of `new-project-flow.md` (same pattern, same noise filter) prints nothing |
| `languages` | the languages list, the default language and the language switcher match the answer |
| `noOutsideWrites` | the file tools wrote only inside the project, nothing appeared next to it, the plugin's `starters/` are unchanged |
| `typecheck`, `lint`, `fmt`, `tests`, `i18n`, `boundaries`, `build` | the foundation's own scripts exit 0 (`build` for website and fullstack with `VITE_SITE_URL`) |

## Output

`<out>/results.jsonl` (default `<os temp>/wajiha-setup-eval-results`): one line per run with `pass`, `failed`, every
check, `costUsd`, `minutes`, `turns`, `stop` (`success`, `error_max_budget_usd`, `timeout`, ...), the permission
denials, the requests the scenario server got (`served`) and the reason for each failed check. `<out>/runs/<run id>/` keeps the prompt, the full stream-json transcript,
stderr and one log per check. `--keep` keeps the project folders for a look; without it they are deleted after grading.

## Scenarios

`scenarios/<id>/scenario.json` holds the foundation, the five answers, the files to put in the folder and what the
grader expects (`serve`: the files to put on the local server; `expect.openapiFetched`, `expect.design`: the new
checks). All five are fictional:

| Scenario | Foundation | Languages | Backend |
| --- | --- | --- | --- |
| `dashboard-clinic` | dashboard: patients, doctors, appointments | Arabic only | `openapi.json` (pickers, a date-time, no DELETE on appointments) |
| `website-bakery` | website: home, menu, about, news, contact | Arabic and English | none |
| `fullstack-training` | site (home, about, courses, contact) and admin (courses, enrolments) | Arabic and English | `openapi.json` |
| `dashboard-gym` | dashboard: members, plans, subscriptions; design: two images (`design/screen-1.png`, `design/screen-2.png`), primary `#7A3FD1` | Arabic and English | OpenAPI by link: `{{BASE_URL}}/openapi.json` |
| `website-florist` | website: home, bouquets, about, contact; design: a picture of a style they like (`design/style.png`), primary `#B8336A`, and a font that does not exist (Petalwyn Sans) | Arabic and English | none |

```sh
node scripts/setup-eval/run.mjs --scenario dashboard-gym --runs 1 --keep
node scripts/setup-eval/run.mjs --scenario website-florist --runs 1 --keep
```

The PNGs are flat colour blocks with the hex values written on them, made by `make-design-images.mjs` (a small PNG
encoder on `node:zlib`, no dependency) and committed with it.

**A site link as the design is not covered.** The flow fetches a site to look like with WebFetch, and Claude Code's
WebFetch upgrades `http://` to `https://` (and refuses `localhost`), so it cannot reach the plain-HTTP local server: a
try gave `SSL ... WRONG_VERSION_NUMBER`. `website-florist` passes the design as a picture instead. The approver still
says yes to WebFetch of the local server, so a later Claude Code that can fetch it needs only a site in `serve` and a
`{{BASE_URL}}/` answer.
