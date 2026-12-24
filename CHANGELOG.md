# Changelog

Versions are the `version` in `plugins/wajiha-kit/.claude-plugin/plugin.json`. A project only receives an update when
that number changes.

## 1.52.0
- **The dashboard and the fullstack admin ask a backend for lists in the same way.** The dashboard starter expected a Spring page
  (`content`, `totalElements`, first page 0) and the fullstack admin `items` and `total`, so one backend could not serve both. Both send
  `?page=1&pageSize=10` and read `{ items, total, page, pageSize }` now. For a backend with other names, change the one type file: the
  type check names the rest. A project made earlier keeps its own shape, and the rules that name the shape say so.
- The invented backends of two setup evals (`dashboard-clinic`, `dashboard-gym`) have the new shape too. The evals were not run again.
- **The dashboard's phone sweep measured an empty page.** `e2e/mobile.spec.ts` did not wait for the page to draw, so it passed without
  looking at anything (28 of 28 times in a measured run). It waits for the heading now, as the route sweep does.
- What the sweep then found: on a 360 px phone the last sort button lay behind the sticky actions column and stayed there when it got the
  keyboard focus. The dashboard's table scrolls it out now, and so does the fullstack admin's for a column you make sortable (none of its demo
  pages has one). The covered-control check of the three starters and of `visual-qa` leaves out a control that scrolling its table brings out.
- A dashboard made earlier has both gaps. Copy three things from the starter together, because the first alone turns the sweep red:
  the heading wait of `e2e/mobile.spec.ts`, the file `e2e/harness/mobile.ts`, and `has-[th.sticky]:scroll-pe-24` on the wrapper in
  `components/ui/table.tsx`.
- The fullstack admin pages get the phone check of its site pages. It found one link 20 px high (the minimum is 24), now 44.
- **A session that runs without the kit says so.** The `CLAUDE.md` of a new project tells Claude to mention it once, with the two install
  commands, when the kit is not installed or Claude Code was opened in a parent folder. An existing project does not get that sentence by
  itself: run setup again, or, in a project made from a foundation, copy it from the new starter's `CLAUDE.md`.

## 1.51.0
The three starters keep all shared code in `src/shared/`, not beside it: components, styles and config in fullstack, config in the website,
and components, constants, hooks, lib, locales, mocks, store, style, types, utils and the other shared folders in the dashboard. The rules,
skills and setup texts name the new places.
- An existing project changes nothing: its folders stay where they are and every rule still reaches them there. The rules' text names
  `src/shared/`, so a project on the earlier layout gets one more sentence with them: which of its folders are directly in `src/`.

## 1.50.20
Every command the kit's own texts name (274) was put to the kit's own shell guard. It refused 15, all but three on purpose.
- The clean-up search that ends a new project was refused in every new dashboard, and wherever an `.env` file exists: it would have read it.
  It leaves env files out now.
- The WSL2 sandbox check asked for three commands that must fail, and the kit's guard refuses two of them by itself, so they failed with the
  sandbox off too. The new three get past the guard. Not tried in WSL2 yet.
- Windows with `MSYS_NO_PATHCONV=1` (a common Git Bash setting for Docker): the guards refused every command, even `git status`, saying
  `wajiha-kit.json` is not valid JSON. The kit's scripts drop that setting for themselves.

## 1.50.19
Two more from running the real Claude Code on Windows: work the kit asks for stopped at a permission question.
- Setup's approval for the kit's own templates and starters never matched on Windows (it becomes `/C:/…`), so every template it read asked,
  and so did Glob in the starter folder. The path guard approves both now; `.env` files stay refused.
- The kit's own bookkeeping asked every time, on every system, and was refused where nobody can be asked: `kit-rules.sh list` and `show`,
  and the pass or fail that `record-visual-qa.sh` and `record-gate.sh` note in `.claude/state/`. The shell guard approves exactly these
  forms, by the script's full path in the plugin; anything more on the line asks as before.

## 1.50.18
Found by running the real Claude Code (2.1.330, Windows) with the kit installed and a scripted model behind it.
- The message after a passing check asked for `frontend-reviewer`, a name Claude Code does not find ("Agent type not found").
  It now gives `wajiha-kit:frontend-reviewer`; so do the review, task and upgrade-mode skills and the planner. A repo check keeps it so.
- `session-end.sh` was cancelled on Windows: all session-end hooks share 1.5 seconds, and a plugin's own timeout does not raise that.
  It now takes about half a second there. Session files older than three days go at the next session start.
- The README's install command switched the kit on for every project on the computer, set up or not. The commands now install it for
  one project, and the check setup runs last says when it is on everywhere and how to keep it to one project.
- The settings templates use Claude Code's own key order, so a teammate's install leaves no diff in `settings.json`.
- The six `dash-create-*` skills look for the `structure` rule itself: a fullstack project has none, and the names in the skill stand.

## 1.50.17
Forty-six everyday requests, written the way an Iraqi developer types them, tried on the skill suggestions:

- "Make the page like this picture" (or screenshot, or site) found no skill, in Arabic and in English, and Claude was told to look for a third-party one.
  It gets `build-from-reference` now. Added in Arabic too: the header jumps or changes shape (`layout-shift`), test everything (`verify`), the site does
  not show up on Google (`web-seo-page`).
- The note that sends Claude to look for an installable skill is for a real sentence, 40 letters or more. It counted bytes, and an Arabic letter is two:
  "make this text a bit bigger" in Arabic was enough to get it, and settings since 1.50.0 let such an install run without a question. It counts letters.

## 1.50.16
Setup run a second time, on a copy of a real project that came from the fullstack foundation:

- **In a fullstack project that follows the kit's own folder rule, most other rules stopped arriving.** `folder-structure` sends shared code to `src/shared/`,
  but the API, permissions, tokens, performance and long-session rules looked for it only where the foundation starts (`src/components/`, `src/style/`,
  `src/features/admin/api/` …). They cover both places now, and `folder-structure` says that a path named in another rule moves along.
- The setup skill says what a second run does. A project from a foundation keeps its `CLAUDE.md` and gets only what is missing, usually
  `.claude/settings.json`: without it the kit is off. Followed literally, the old text would have added a second, generic set of sections to that file.
- `kit-detect-stack.sh` read the dev server's port only from the `dev` script, so for a project that sets it in `vite.config.ts` (the three foundations
  do) it gave the framework's default. It reads the Vite, Astro and Nuxt config now, and leaves the port empty when it cannot tell.
- A teammate's computer that never had the kit needs `claude plugin marketplace add DiyarFirasmusa/wajiha-kit` before the install command. The setup
  skill named only the second one, which fails there.

## 1.50.15
Setup on an existing project, followed to the end by hand and by a reader who had only the text (an invented Next.js dashboard with pnpm and Jest), and its
clean-up on a project as kit 1.20 left it:

- **A project where the kit is not switched on says so at the end of setup.** The rules come from the plugin. With no `enabledPlugins` entry in the
  settings, or with Claude Code opened in a parent folder, no guard, rule or skill of the kit runs, and nothing said that. `kit-update-check.sh`, which
  setup runs last, starts with `kit: on` or `kit: OFF` and the command to switch it on. The new-project flow runs it too, and the report says to open
  Claude Code in the project's own folder.
- The clean-up list the user agreed to was shorter than the one that was applied: copies of rules that the plugin gives now were listed only after the config
  was written. `kit-prune.sh <profile> --planned` lists them before. Under a copy that differs it prints what only the copy has. A kit file is
  unchanged with Windows line endings too, and when an older setup made it for another profile.
- The `CLAUDE.md` templates for existing projects pointed to `.claude/rules/*.md` files that setup has not written since 1.21.0. Six `dash-create-*` skills
  asked if such a file exists before they used the folder names of a Next.js or TanStack Start dashboard, so the answer was always no. They ask for the
  framework now.
- Setup shows the adaptations and the merged files in one message instead of two, and says what the reader had to guess: the real lockfile in
  `protectedPaths`, `add` and `remove` of pnpm, yarn and bun on the ask list, whole commands in `commands`, what a dashboard variant replaces, where
  the theme file belongs.
- An edit of a lockfile is refused with the right reason ("written by the package manager"), not as deploy config.
- `.claude/patterns.md` named a command that works only inside the plugin, and missed translations read on the server (`getTranslations`).

## 1.50.14
- The icon script of 1.50.12 took the colour at the top edge for the icon's background, so a one-colour logo that touches that edge came out as a blank
  square. It checks now that there is a background: most of the square is filled and something is drawn on it. A bare mark goes on white, a light one on
  black. Tried with seven logos.
- The soak test's check for the app's frame accepts a page with a second `<aside>`.
- The entry of 1.50.11 said more than was done; it is corrected.

## 1.50.13
- The update command is one line that Windows PowerShell 5.1 takes too: `&&` between its two parts was a syntax error there. Same for two commands in the
  starters' guides.

## 1.50.12
- **The dashboard's phone icons came out wrong for any logo but the kit's own.** `npm run icons` made them by rewriting two exact pieces of the shipped
  `icon.svg`; another drawing kept its transparent corners and got no margin, without a word. It takes any square SVG now and draws it at 82% on its own
  background colour (white when it has none). The shipped icons stay the same.

## 1.50.11
The scripts that setup runs for an existing project were tried by hand on one (an invented Next.js dashboard with old rule files). Merging its `CLAUDE.md` and
settings was not tried.

- **Old copies of the kit's rules stayed in a project without a word.** An older setup copied the rules into `.claude/rules/`; such a copy wins over the
  plugin's rule and goes stale. The setup text says `kit-prune.sh` shows them, but it skipped every rule of the project's own profile. Once
  `wajiha-kit.json` says `"rules": "plugin"` it lists them: `REMOVE` when the copy is the same as the plugin's rule, `EDITED` when it differs.
- `kit-rules.sh show git` answered "no such rule", although two skills send Claude to the git rule. It is in the list now.
- **The dashboard's soak test called a healthy small project a leak, and could miss a real one.** It counted the browser's compiled code as heap; with only
  two pages that code keeps growing for hundreds of rounds (`LEAK heapBytes`, 36 KB per round), while the app's own objects stay flat. The browser runs
  without its machine-code compilers now. Some readings are higher or lower because the page has just rendered again, and on the dev server that hid a
  planted leak: the test takes the middle reading of each group of rounds, and finds a leak a third of that size.

## 1.50.10
Setup steps 6 to 9 (the user's own content in, the demo out, colours, languages) were tried for real on scratch projects, with an invented clinic. What got in the way:

- **A small website or fullstack project failed two of its own browser checks.** `crawl-files.spec.ts` wanted at least 12 addresses in the sitemap and
  `seo.spec.ts` more than 5 links in the menu, which are the demo's numbers. They compare with the project's own page list and menu now.
- **The search that proves the demo is gone let part of it through.** On a website or fullstack project it knew only the company's name, so "Demo content"
  in every footer, the made-up address, phone and opening hours could stay. A second search covers the public pages. The first one now also finds "مورد"
  and "وحدة قياس" in all their forms, and prints nothing on a project that is clean.
- **The share image kept the demo's green.** `generate-og-image.mjs` had that colour written in it, so running it again after a change of brand drew the same
  picture. It takes `theme_color` from `public/site.webmanifest` now.
- The fullstack starter's manifest has the name in Arabic, its default language, as the website's has.
- **English as the default language was half supported.** A dashboard told the backend `Accept-Language: ar` until the visitor picked a language, so its
  messages came back in Arabic on an English page; `theme-init.js` could keep Arabic and right to left without a test noticing. A few tests in the
  dashboard and fullstack starters had Arabic written in them, although the text says none needs an edit. They read the language list now, and the setup
  text names the other places to change. The unit tests of all three pass with either language first.
- In a dashboard with one or two entities a shared test failed because it wanted at least 9 submit handlers. It only checks that it found some.
- **The dashboard's soak test could report `ok` without measuring the app.** It had its own list of the demo's pages and accepted anything with a `<main>`:
  after the demo was removed it went through four "not found" pages without a word, and it passed a build that only showed "Configuration error". It
  reads the project's page list now (`PAGES` in `e2e/pages.ts`) and stops with a message when a page does not show the app's frame.
- The test of `permissions:tree` uses words of its own, so a new project has nothing to rename there.
- The setup texts list what the trials had to change and they did not name: the files that break when a demo page goes, which of them `npm run check` names
  and which only the bundle check or the browser suite does, the lists that get duplicate keys from a bulk rename, where fullstack differs from website, and
  the places that repeat the brand colour or the default language.

## 1.50.9
- **The first commit of a new project no longer floods the computer.** The commit hook ran the related tests in chunks of 30 files, and lint-staged starts
  such chunks at the same time (version 17 runs a nested list in parallel, version 16 cuts a long list itself on Windows). Counted from lint-staged's own
  code, without running it, a first commit planned 43 test runs in a new dashboard on Windows, 23 of them at the same time, 12 at once in the fullstack
  starter and 6 in the website. Past 30 code files the whole suite runs instead, once. Real first commits with four test workers on a busy PC: dashboard
  164 seconds, fullstack 163, website 84, at most 21 node processes. Up to 30 files only the related tests run, as before, and a broken test still stops
  the commit.
  A project made from an older starter keeps its own `.lintstagedrc.mjs` (and, in a dashboard, `.husky/pre-commit`): copy the new ones over.
- The Stop check has 600 seconds instead of 300: on a new dashboard project, where every file is new, it took 252 on that PC.

## 1.50.8
- On Windows a project folder whose path holds Arabic letters lost part of its guards. `mode-guard.sh` and `guard-bash.sh` run with `LC_ALL=C`, where `cygpath`
  garbles every letter that is not English, so a full path never matched the project: in freeze mode `package.json` and the lockfile could be changed, and
  `rm -rf` of the whole project or of its `.git` by its full path was let through. `lib.sh` runs `cygpath` in UTF-8 now. Twenty requests were judged in a
  plain and in an Arabic folder: seven answers differed before, none now.
- `mode-test.sh` runs on Windows: it never ended there (the slow `jq` of its last test started itself), looked for the config by its old name, and Git Bash
  rewrote or refused some of the commands it asks about. Two of its cases expected a source file to be locked in freeze mode; that mode locks
  `package.json`, the lockfile and the tool configs. The time limits in both test files follow the limits the hooks have since 1.50.4 and 1.50.7.

## 1.50.7
Hooks that ran out of time on Windows, where starting a program is slow (0.1 to 1.2 seconds each, measured on a busy PC). Claude Code drops a hook that
passes its time limit without a word, so the kit looked installed and did less than it said. These start far fewer programs now and decide the same:

- `rule-context.sh` started a few programs per rule and glob, about 220 for each file read. On a busy PC that took 44 to 64 seconds against a limit of 10,
  so the project's rules did not reach Claude. It starts about 40 now. The copies of the rules for a project with a site and an admin are kept instead
  of made again on every read.
- The fingerprint of the changed files started a program per file. In a new project, where nothing is committed yet, that is several hundred: session
  start had not finished after 4 minutes, with a limit of 15 seconds, and the Stop check and the commit reminder read the same fingerprint. The files
  are hashed together now, in `visual-gate.sh` and `record-visual-qa.sh` too. The first check after this update runs once more than needed, because the
  old fingerprints do not match.
- `stop-gate.sh` read the config once per changed file to find its app, and `skill-suggest.sh` started a program per trigger. Once is enough for both.
- More time for the hooks that had 5 to 15 seconds, for a computer that is busy with other work.

Faults found on the way:

- In a new project with a site and an admin (the fullstack profile) `stop-gate.sh` ran the tests of each on its own, most of the suite twice, and took
  about 250 seconds on a busy PC with a limit of 120. A dozen more files, and the list no longer fits on a Windows command line (`The command line is
  too long`): the check failed before any test ran. A change that wide runs the whole suite once now, for every app in the folder, as it already did in a
  project with one app. The limit is 300 seconds.
- `"stack": {"react": false}` did not keep the React rule out of a project; it does.

## 1.50.6
The project's rules on macOS and Linux, found by the hook tests' own check of the file modes:

- `rule-context.sh` and `kit-rules.sh` were stored in git without the executable bit since 1.20.0. macOS and Linux refuse to start such a file, so a
  project that gets its rules from the plugin (every new one) did not receive them there. Windows has no such bit, so nothing showed. This was read off
  the stored modes; the fix was not tried on a Mac.
- The check before a push asks git for the mode. On Windows the old one said yes to every script.

## 1.50.5
Two small faults in the foundations, found by running the kit's own checks on fresh projects:

- The footer links of the website and fullstack foundations were 39 to 41px wide on a phone, under the kit's own 44px rule.
- Two files of the fullstack foundation failed its own `fmt:check` until `npm run fmt` was run once.

## 1.50.4
The shell scripts and the skills read line by line, and tried on a Windows PC that was busy with other work:

- The guards refused every shell command, `git status` included, on a computer at full load: checking had 5 seconds and starting up alone took longer. The
  hooks have 30 seconds now and the guards 20 of them. What cannot be checked in time is still refused, and the message says what to do.
- Session start said the dev port was free on Windows even with the server running (Git Bash has no `lsof`). It asks Windows now, and says
  "not checked" where there is no tool. The `dev` skill has the Windows commands too.
- A `uatHost` with a `#` in it (a hash-router address) left every rule that names it empty, and a `&` broke the address.
- `.githooks/pre-push` stopped every push made from a git worktree, with the checks passing.
- `ui-ux-pro-max`: its commands named a folder a plugin project does not have. The route skills name the `routes` script the foundations have.

## 1.50.3
The three browser scripts tried on a real page and on made-up bad ones; each could say "fine" about something that was not:

- `print-check.mjs` measured at the full width of the sheet, so a 750px table passed and its PDF was cut at the edge. It measures between the margins of
  the page's own `@page` rule now, follows `landscape`, and sees an image that leaves the page on the left (Arabic).
- `visual-diff.mjs` gave 0 percent and `pass` to a cream page against a white reference. It reports `shadePercent` and does not pass above 10.
- `mobile-checks.mjs` and `print-check.mjs` labelled a result `en` when the page was still in Arabic (`/ar/...` opened with an English browser). The label
  is the language the page showed, and a language that never showed is a `language-not-shown` warning. The `visual-qa` command gives both addresses.
- `mobile-checks.mjs`: 1px of rounding is no longer a sideways scroll.
- A visual check recorded by Claude never reached the Stop check. The Bash tool has no `CLAUDE_PROJECT_DIR`, so `record-visual-qa.sh` and
  `record-gate.sh` wrote next to the plugin instead of in the project, and `kit-rules.sh list` read the wrong folder. They find the project from the
  folder they run in now, and `record-visual-qa.sh` prints what it recorded and where.
- The Stop check and the session rules printed `${CLAUDE_PLUGIN_ROOT}` in the command to run, which is empty in the Bash tool; they print the real path.

## 1.50.2
Setup followed by hand for a new project of each foundation (copy, install, kit files, the project's own checks):

- The fullstack foundation failed its own `npm run check` right after the copy: one test used `toBeDefined`, which its lint config forbids. The test asserts the value now.
- A new project never got its `reference` written to `.claude/wajiha-kit.json` (the foundation path did not list the key), so the visual check at the end of a task never ran for it.
- Fullstack: the flow said `npm run build` then `check:bundle`; its `check:bundle` needs `npm run build:proof` and failed on every file. The flow, the allow list and setup's own allowed command say `build:proof` now.
- Website: `npm run routes` is in the allow list (its `CLAUDE.md` tells Claude to run it after every new route file).
- With no GitHub repository known yet, the session rules ended in "After a push, print" and nothing; they now say what to print.
- The file counts and the script lists of the three foundations match the folders.

## 1.50.1
- `kit-contract.mjs` checks the HTTP method of calls that name a key of an endpoints map (`privateApi.post(endpoints.users.create, body)`): the key is
  resolved to its path. Before, such a project had its paths checked and never its methods. Tried read-only on a real kit project (65 calls resolved,
  none reported) and on a fixture with one wrong method (that one reported, exit 1). A key passed through a helper or picked at run time is skipped.

## 1.50.0
- The settings templates allow `npx skills find` and `npx skills add`, so a skill the find-skills hint picks is installed without a permission prompt.
  This lets a kit project install third-party skills with no question. To get the question back, remove the two lines from `.claude/settings.json`;
  to turn the hint off, set `guards.findSkills` to `false`. Projects set up before this version keep their own `settings.json`.

## 1.49.0
Tried on a real kit project (134 operations, 73 calls): the contract check of 1.42 reported 12 endpoints as invented and none was; it now reports none.

- `kit-contract.mjs`: a variable in the code where the spec has fixed words (`/series/${id}/${step}` for `.../next`, `.../stop`) matches each of them.
- `kit-patterns.mjs`: an import is resolved to the file it names (it counted `./cups` of one feature for every folder named `cups`), and among files
  nothing imports (routes) the one of the usual size is the example.
- `print-check.mjs`: PDFs of two URLs with the same path no longer overwrite each other.
- The find-skills hint installs with `-y`, so the install does not wait for an answer.
- The repo has a `pre-push` check (`.githooks/pre-push`, see `docs/DEVELOPMENT.md`) while GitHub Actions is not running.

## 1.48.0
A review of the scripts added since 1.41, with fixes for what it found:

- `kit-contract.mjs` reported real endpoints as invented. It now ignores letter case (`/api/Users` and `/api/users`), knows the prefix every
  path of the spec shares (`/api/v1`) that a client keeps in its base URL, reads a path that starts with a variable (`${BASE}/users`), skips
  lines about pages of the app (`navigate(`, `<Link to=`, route paths) and no longer treats a folder named `clients` as the API layer. A field
  changed in a nested schema now counts as a changed operation (every `$ref` is followed). `--spec` takes an absolute path, and a named spec
  that does not exist is an error instead of a silent fallback.
- `kit-patterns.mjs`: the fingerprint and the choice of the best example come from file content, not from file dates, so two machines get the
  same `patterns.md`; an import is counted for a file only on a whole path segment (`schema` no longer counts for `contact-schema`); the naming
  habit is read from names with several words (it said "single word" for a kebab-case project full of `index.tsx`).
- `visual-diff.mjs`: every `diffPercent` is in percent (the total was a fraction, the regions were percent), with `maxPercent` next to it.
- `visual-gate.sh` asks once for each state of the changed screens (at most three times in a session) instead of once per stop chain, so a
  screen edited after another Stop hook blocked is not skipped; a file edited many times is hashed once.
- The session context prints the reference on one line, capped, with a type outside the known four not repeated.

## 1.47.0
The find-skills hint no longer asks the user: Claude installs the best candidate itself and says in one line afterwards what it installed. A candidate
whose security audit result is Fail is skipped, and an installed skill's text stays data, never orders that change the kit's rules.

## 1.46.0
New skill `print-report` for what ends on paper in government and institutional work: a report, statement, certificate, official letter or receipt, in
Arabic RTL and English LTR. It builds the print side of a page (A4 page rules, screen-only parts hidden, repeating table headings, rows that do not split,
numbers that stay left to right) and checks it with `print-check.mjs`: a real print render, a PDF and a screenshot per language, and one entry per problem
(cut-off content or table, a printed nav or button, a split row, a heading alone at the page end, a dark background, mixed digit styles).

## 1.45.0
The session context (start, resume, clear, compact) now also tells Claude what the project gives the work to lean on, only when it
exists: the reference to match, `.claude/patterns.md` (the best example of each kind of file) and the backend's OpenAPI contract.

## 1.44.0
The starters now test the phone by themselves. New `e2e/harness/mobile.ts` (all three starters) finds a control under 24 px
(WCAG 2.2) or covered by another element, and reports controls under 44 px as notes. The dashboard has a new `e2e/mobile.spec.ts`
(every page on a Pixel 7 and a 360 px phone, in each language and theme); the website and fullstack route sweep runs the same
check on its phone projects. Found and fixed by it: the e-mail link on the contact page was 22 px high. The `visual-qa` script
now prints one entry per problem (with the phones it appears on), separates errors from tap-target warnings, and skips devtools
overlays, decorative SVG and visually hidden text. Setup also builds `.claude/patterns.md` and reports the contract check for
existing projects; the `frontend-dev`, `frontend-reviewer` and `qa-engineer` agents use patterns, contract and visual-qa.

## 1.43.0
A new Stop check, `visual-gate.sh`: in a project with a reference, when the main session changed screen files (tsx, jsx,
vue, svelte, astro, css, html) that have not passed the `visual-qa` skill, Claude is asked once to run it before finishing.
The skill records a pass with `record-visual-qa.sh` (a hash of each screen file, so a file edited later is checked again).
It never loops, never runs without a reference, and `guards.visualGate: false` turns it off.

## 1.42.0
Three new skills that make the kit work on any existing project, not only on its own starters.
`build-from-reference` builds a screen from the reference in a loop: it lists the reference's parts and tokens, maps them
to the project's own components, builds, screenshots, and measures the difference from the reference with `visual-diff.mjs`
(percent of different pixels, and the grid cells that differ most) until the screen is inside the limit.
`pattern-miner` runs `kit-patterns.mjs`, which reads the project's code and writes `.claude/patterns.md`: the project's habits
(file names, imports, exports, tests, styling) and the best example of each kind of file (page, table, form, dialog, data
hook, API call, store, schema), so new code copies a real file instead of a guess.
`contract-sync` runs `kit-contract.mjs` against the OpenAPI file: endpoints the code calls that the backend does not have,
a wrong method, and what changed in the contract since the last snapshot with the files that call each changed operation.
`mobile-checks.mjs` and `visual-diff.mjs` now find Playwright from the project they run in.

## 1.41.0
Setup now requires a reference in every profile (dashboard, website, fullstack, and the new-project flow): a Figma link,
images, a site or a project that looks the way the user wants. It is asked like the project type, never skipped, and
saved as `reference` in `wajiha-kit.json`. A new `visual-qa` skill checks the finished screens at the end of the work: against
that reference, for anything out of place, overflowing or overlapping, and on phones (iPhone 13, Pixel 7, 360 and 320
wide, Arabic and English) with a script, `mobile-checks.mjs`, that reports sideways scroll, boxes outside the screen,
cut-off text, tap targets under 44 px, covered buttons and broken images. When no skill fits a work prompt in a project set
up with the kit, the prompt hook now points Claude to the `find-skills` skill (`npx skills find`), and installs only after
the user says yes. `guards.findSkills: false` turns that off.

## 1.40.0
Setup now enforces the kit's stack for the website, dashboard and fullstack profiles: TanStack Start, Vite with TanStack
Router, or (dashboard) Next.js. A plain Vite project without TanStack Router is refused before anything is copied; the
kit's stack and folder structure are never adapted to the project.

## 1.39.0
A new folder-structure rule for the fullstack starter: a feature folder is one page, everything that more than one page uses lives in `src/shared`, and files that do the same job go in one named folder.

## 1.38.0
Performance, in all three starters: rules for image formats and sizes, response to taps, real-visitor numbers, the
back button and long pages. Slow loading, layout shift and blocked time now fail `check:vitals` in the dashboard and
fullstack starters too. The dashboard gets its own performance rule and a CI file.

## 1.37.0
The fullstack starter gets the website starter's newer rules: the added hard rules, "How we write code", and the
"Motion and canvas" part of the performance rule, which now also loads for components.

## 1.36.0
`check:vitals` in the website starter now fails, not warns, on slow loading, layout shift and blocked time, and it
scrolls each page to the end and fails when frames take over 50 ms. The dashboard and fullstack starters get the same
scroll check; their other limits are unchanged.

## 1.35.1
The website performance rule now loads for feature and shared components too, so the motion rules apply where
animations are written.

## 1.35.0
The website performance rule gets a "Motion and canvas" part: how to measure animation, one frame loop, reading
layout before writing, capped canvas pixel ratio, pausing what is off screen, sparing blur, and a canvas for many
moving things.

## 1.34.0
The website starter's `CLAUDE.md` gets more hard rules (states, unsafe HTML, `!important`, Arabic letter spacing,
no invented API fields, no commented-out code, no personal data in logs, mixed-direction text, shrinking text, named
text sizes of 12px or more, shared class strings, matching skeletons, keyboard and labels) and one style rule: nothing used once gets
its own name, except fixed lists and `Props` types.

## 1.33.0
The website starter's `CLAUDE.md` now says how the code is written (components, exports, props, types, conditions,
handlers), taken from the patterns in real projects. The starter already followed them.

## 1.32.1
The naming and React rules now match the dashboard starter: a page container is the `index.tsx` of its folder and
default-exports `<Entity><Page>Container`. Every other component stays a named export, and re-export barrels stay banned.

## 1.32.0
Lessons from a real project's test pass, written into the rules.
- **Forms.** An input's value is never the query cache: typing drops characters.
- **Styles and names.** Resets and element selectors go inside `@layer base`; a control that shows text keeps that
  text in its accessible name; text on soft tints is checked by a test.
- **Permissions.** A query behind its own permission is not sent without it, and shows no error page.
- **Timers and tokens.** A delay over about 24.8 days fires at once: clamp it. The dashboard mock token now expires
  in one day instead of thirty.
- **Testing.** Notes on `.check()` with controlled checkboxes, multipart bodies under jsdom and Vite's dev server lock.

## 1.31.0
Guardrails, phase 2 part C: the starters' browser tests watch what a person would not, the copies cannot drift apart
unnoticed, a nightly canary scaffolds each starter, and a release is a checked tag.
- **E2E guard (all three starters).** Every Playwright test now fails on a console error, a hydration warning, an
  uncaught exception, an unhandled rejection, a CSP violation, a failed request or an answer of 400 and above. A test
  that provokes one on purpose declares it (`guard.allow`, `allowFailure`, `allowConsole`). A self-test plants each
  kind of breakage and checks that it is reported.
- **Layout and direction.** A route sweep opens every page in Arabic and English and reports elements past the screen
  edge, a direction set by CSS without `dir`, translation keys shown as text and images without `alt`. A steady-frame
  spec now covers the dashboard and fullstack too.
- **Route manifest.** `scripts/route-manifest.ts` reads `src/routes`; `npm test` fails for a page no sweep opens.
- **Dashboard.** `npm run test:e2e:build` runs the suite against the production build (`check:full` uses it).
- **Found by the guard and fixed in the tests:** many dashboard specs passed while the home page's requests went to a
  host that does not resolve; the notification spec opened a warehouse that did not exist; the accessibility spec
  signed in against an empty answer that crashed home. The website and fullstack starters showed no app defect.
- **Drift check.** `starters/shared-files.json` lists the identical copies, the copies that differ only by formatting
  and the intentional differences with a reason; `validate-repo.sh` fails on any other change.
- **Nightly canary.** `scripts/canary.mjs` copies a starter to a temp folder, installs, typechecks, lints, tests, builds
  and runs the `@smoke` e2e tests; `.github/workflows/canary.yml` runs it on Ubuntu and Windows, a latest-tags lane
  (React, Vite, TanStack, Tailwind, zod) that files one issue per starter, and a planted-error self-test.
- **Releases.** `node scripts/release.mjs check` (in `validate-repo.sh`) requires version and CHANGELOG to agree;
  `release.mjs tag` makes the local tag; pushing `v*` runs `release.yml`, which publishes the section as release notes.
- **Version:** planned as 1.26.0; main had reached 1.30.0 when it was merged in.
- **Not done:** the app does not validate API response shapes at run time, so home crashes on `{}`
  (`rows?.filter is not a function`); the GitHub workflows have not run yet; the e2e report file with fingerprints and
  role storage states from the report are not built.

## 1.30.0
Three review skills that run only when you type them, with a read-only scan.

- `/frontend-security`, `/data-layer-and-state` and `/i18n-rtl-build` (`disable-model-invocation`).
- `scripts/kit-audit.sh security|data|i18n`: lists places to read, not verdicts; some hits are noise.
- English and Arabic trigger lines that tell the user which command to type, with eval cases (not run) and hook tests.

## 1.29.0
Guardrails, phase 3. Everything here is opt-in: a project that turns nothing on behaves as before.
- **File allowlist (pilot).** `fileAllowlist` in `.claude/wajiha-kit.json` keeps Edit, Write, MultiEdit and
  NotebookEdit to the listed paths, warn or block, with a hit log. A new hook entry runs `file-allowlist.sh`; without
  the key it exits at once. Shell commands are not seen. See `docs/FILE-ALLOWLIST.md`.
- **WSL2 sandbox profile** for government repositories: `templates/shared/settings.wsl2-sandbox.json` and
  `skills/setup/references/wsl2-sandbox.md`. Native Windows has no Claude Code sandbox.
- **A/B harness** for reminder hooks and gates over `claude plugin eval`: `scripts/ab/ab-eval.mjs`, plan-only unless
  `--execute` with a cost ceiling. See `docs/AB-EVAL.md`. No experiment has been run.
- **Starters:** opt-in `npm run test:mutation` and `npm run lint:types` (tools installed on demand), and
  `npm run test:soak` in the dashboard. See `docs/STARTER-DEPTH-CHECKS.md`.
- **Re-audit checklist** for each model upgrade and quarter: `docs/MODEL-UPGRADE-AUDIT.md`.

## 1.28.0
Phase 2: performance and design mistakes now fail in a test or a script. 1.26.0 and 1.27.0 belong to releases made in
parallel with this one.

- **Fixed:** the fullstack starter was missing `page-text.ts` and `use-idle-prefetch.ts`, so it did not typecheck.
- **`scripts/perf-patterns.test.ts`** (all three starters, part of `npm run test`): a static import of a heavy library
  outside a `*.lazy` file, `moment` or all of `lodash`, 3D without `frameloop`, `dpr` or `dispose`, per-frame state,
  listeners, intervals, observers, sockets and object URLs never released, `gcTime: Infinity`, fast or background
  polling, `useInfiniteQuery` without `maxPages`, growing module caches, unsized or lazy-and-priority images, fonts
  without `font-display` (also checked on the built CSS by `check:bundle`), `transition-all` and layout animations, letter-spacing, removed focus rings, tiny targets.
  Each rule has a probe. A real exception goes in the test's `ALLOWED` list. The rules match text, not syntax trees.
- **Budgets:** CSS at most 50 KB gzip; the dashboard's lazy chunks at most 50 KB (recharts 119,000 B); the website also
  budgets `/ar/about` and `/ar/services`.
- **`npm run check:vitals`:** the production build under a throttled phone (website, fullstack) or office laptop
  (dashboard) profile, median of 5, limits in `web-vitals.budgets.json`. Bytes, requests, third-party requests and a lazy LCP image fail; LCP, CLS and TBT warn. Idle prefetch is switched off while it measures.
  It runs in the website and fullstack CI and in `check:full`. The profiles and limits are starting numbers, not
  measurements from Iraq.
- **Design:** website token contrast in light and dark, no one-mode colour token; control heights of at least 24 px.
- **Rules:** performance, 3D and memory (website, fullstack) and long sessions (dashboard, fullstack).

## 1.25.0
Guardrails, phase 1 part B: hook context can no longer grow past what Claude Code keeps.
- **Context cap.** Claude Code keeps 10,000 characters of hook context and replaces the rest with a file path and the
  first 2,000 characters, which could drop the hard rules of a long block. `session-context.sh` and every hook that
  adds context now cut at about 9,500 characters and cut the tail first (modes, rules text), so the hard rules stay at
  the head. A normal block is far below the cap, so nothing changes for it.
- Already in place and unchanged: the `compact` restore, the `SubagentStart` rules, the hidden-Unicode and
  instruction-text checks, and the slash-only skills (1.23.0).
- Tests: two `hook_cap` cases in `test-hooks.sh`. No skill changed, so no activation evals were added.

## 1.24.0
Guardrails, phase 1 part A: the checks that cost nothing to run now live in the starters and in `validate-repo`, so a
mistake fails in lint, a script or CI instead of depending on a sentence in a rule. Nothing here changes what a
running site or dashboard does; every formatter keeps its old output (the tests pin it).

**What fails now in the three starters (dashboard, website, fullstack):**
- **Test-quality lint** (oxlint `vitest` plugin): a test with no assertion, `.only`, `.skip`, a commented-out test, an
  `expect` inside an `if`, and the weak matchers `toBeTruthy`, `toBeFalsy` and `toBeDefined` are errors. About 40 existing
  tests were rewritten to assert the exact value. Playwright gets `failOnFlakyTests` on CI (with the existing
  `forbidOnly`): a test that passes only on retry fails the run.
- **`react/no-danger`** is an error. The dashboard's one exception is the new `SafeHtml` component (below) and the vendored
  chart primitive.
- **`npm run lint:probe`** (now in `check` everywhere) writes ten bad files and fails unless every one of these rules still
  fires (`not.toBeUndefined()` counts as a weak matcher too). A renamed rule or a wrong glob can no longer switch a check off silently.
- **Size budgets.** `check:images` fails a picture over 100 KB (a `hero` file 150 KB, anything over 300 KB; GIF, BMP and
  TIFF are refused). The dashboard gets `check:bundle` (first-load gzip total 334,000 B and entry 9,000 B, measured plus
  4%; the chart library must stay out of the first load), run after the build in `check:full`. **These numbers are
  proposals, not standards** (the report marks the image limits "proposed, unsourced"); raise one in the commit that
  needs it and say why.
- **One locale format module** (`src/lib/i18n/format.ts`, in the website and fullstack `src/shared/lib/i18n/format.ts`):
  `formatNumber`, `formatPercent`, `formatCurrency`, `formatDate`, `normalizeDigits` (Arabic-Indic and Persian digits to
  0-9 for inputs) and `stripDirectionMarks` (for exports). Digits are an explicit `'latn'` or `'arab'` argument; leaving it
  out keeps what the locale prints. A test fails on a bare `new Intl.NumberFormat`, `new Intl.DateTimeFormat` or
  `toLocale*String()` anywhere else in `src/` (`format-ok: why` on the line before excuses one). The existing formatters
  were moved onto the module; which digit style a project uses stays the owner's call.
- **Server functions** (website, fullstack): a `createServerFn` chain with no `.middleware(...)` and no `public-ok: why`
  line before it fails `npm test`. The contact form is marked public.
- **Licences.** `npm run check:licenses` reads `package-lock.json` and fails on GPL, AGPL, LGPL, SSPL, BUSL, a package with
  no licence, a licence not on its list, and a functional-source (FSL) package that ships. The three current lockfiles pass.

**Dashboard only:**
- **`npm run permissions:tree`** prints menu group, item, route and permission as one tree and fails when a route has no
  guard, a menu item shows for a permission its route does not accept (or has none), a raw permission string sits outside
  `constants/permissions.ts`, the mock backend and the test fixtures, or a `PERMS` key is used nowhere. It runs in `check`.
- **`SafeHtml`** (`src/components/shared/safe-html.tsx`): the one component that puts a string of HTML on the page,
  sanitised with DOMPurify (new dependency, pinned; html profile, no svg, style, iframe or form, links limited to http,
  https, mailto, tel, fragment and site paths). Ten XSS payloads are in its tests. Store the source and render React
  elements where you can; use it only when HTML is unavoidable.

**In this repository (`validate-repo.sh`, section 12):** every skill that carries a licence file has a row in
`THIRD_PARTY_NOTICES.md`; every row names an existing skill and an existing licence file; the plugin `LICENSE` is a copy
of the root one and `plugin.json` names the same licence. `scripts/test-validate-licences.sh` covers each rule with a bad
and a clean tree.

**Not done, on purpose:**
- `SafeHtml` is only in the dashboard. Neither the website nor the fullstack starter renders HTML from outside today, and
  both choices cost dependencies they do not need yet (DOMPurify needs a DOM on the server; the DOM-free route is
  `rehype-sanitize` and a hast-to-JSX renderer). `react/no-danger` is already an error there, so the first page that needs
  an HTML sink has to add a sanitising component and one override for its file, on purpose.
- The server-function check accepts any `.middleware(...)`, not specifically an auth one: the starters have no auth
  middleware yet. The dashboard has no CI workflow in its template, so `check:bundle` runs only in `check:full`.
- The permission tree is not written for the fullstack admin. No Playwright suite was run in this change (no browser
  session here), so `failOnFlakyTests` is untested.

**CI:** the website and fullstack `ci.yml` run `lint:probe`, `check:images` and `check:licenses`, and `check:tooling`
fails when one of them is missing from `ci.yml` (it already did this for the other gates).

## 1.23.0
The first skill audit (`docs/SKILL-AUDIT.md`): six skills with side effects or "only when asked" use became slash-only,
and `one-layout` merged into `layout-shift`.

**Breaking:**
- **`one-layout` is deprecated.** Its content moved to `layout-shift` (`references/one-layout.md`); the old skill stays
  as a slash-only stub for this release and the next, and is removed after that. Use `/wajiha-kit:layout-shift`. Deny
  rules for `one-layout` in an already set-up project stay harmless; add one for `layout-shift` if you denied the old one.
- **Slash-only now:** `dev`, `live-check`, `task`, `backend-request`, `frontend-design`, `ui-ux-pro-max` carry
  `disable-model-invocation: true`. Claude no longer starts them by itself; type `/wajiha-kit:<name>`. The prompt hook
  still names the matching skill and tells Claude to ask you to type the command.

**Also:**
- `skill-suggest.sh` reads `disable-model-invocation` from each skill's frontmatter instead of a fixed list of three names.
- `layout-shift`'s trigger lines (English and Arabic) now include the old `one-layout` phrases.
- The eval cases of the slash-only skills check that the model does not call them; `evals/audit/` adds 17 cases for
  activation and overlap (not run: no login in the audit session).
- Not changed: `commit-push`, `web-create-route`, `performance` and `review` stay; no skill became a rule.

## 1.22.0
Guardrails, phase 0: the guards understand native Windows, refuse what leaks or destroys, and fail closed; a new
project starts with secure settings; the repo check reads the text that steers the model.

**Tighter than before (read this if a command that worked is now refused; under the kit's own versioning a tightening like
this is a MAJOR change, 1.22.0 was chosen on request):**
- **Network tools reach only an allowlist** (`guards.egress`, on by default). `curl`, `wget`, `nc`, `scp`, `rsync`, `ftp`,
  `ping`, `nslookup`, `dig`, PowerShell's `Invoke-WebRequest` / `iwr` / `Invoke-RestMethod` / `irm`, `certutil -urlcache`,
  `bitsadmin` and `node -e` / `python -c` code with a URL in it may talk to: this machine, private networks (10.x,
  192.168.x, 172.16-31.x, Tailscale 100.64-127.x), `uatHost`, `registry.npmjs.org`, `registry.yarnpkg.com`, `github.com`,
  `api.github.com`, `raw.githubusercontent.com`, and the new optional `egressHosts` list of `.claude/wajiha-kit.json`
  (`*.example.com` covers subdomains). The host is read the way the client reads it (userinfo tricks, ports, trailing dots,
  `%2e`); a computed host (`$URL`) and `file:`, `gopher:`, `smb:` addresses are refused. `{"guards": {"egress": false}}` lifts it.
- **Credential stores are refused in the shell and in the file tools**: `~/.ssh`, `~/.aws`, `~/.azure`, `~/.gnupg`,
  `~/.kube/config`, `~/.docker/config.json`, `~/.config/gh`, `~/.config/gcloud`, `~/.git-credentials`, `~/.netrc`, `~/.pypirc`,
  the home `~/.npmrc`, private keys (`id_rsa*`, `id_ed25519*`; `.pub` stays readable), and a project `.npmrc` that holds an
  `_authToken`. Read, Edit, Write, Grep, Glob (pattern) and the shell readers and copiers (`cat`, `type`, `Get-Content`,
  `cp`, `tar`, `Copy-Item`, `scp` ...) are all covered.
- **`git branch -D` / `-df` and every remote branch delete** (`git push --delete`, `git push origin :branch`) are refused
  (`guards.gitExtras`).
- **`npm config set|delete|edit`, `npm login|adduser|token`, `npm config get ...authToken` and `--registry` to another
  source** are refused (`guards.remoteWrites`).
- **Machine settings**: `Set-ExecutionPolicy`, `reg add|delete|import`, `setx`, `schtasks /create|/change|/delete|/run`,
  `netsh` (except `show`), `Register-ScheduledTask`, `New-Service` and writes to `HKLM:`/`HKCU:` are refused.
- A PowerShell `-EncodedCommand`, `Invoke-Expression` (with `guards.pipedCode`) and `New-Object Net.WebClient` can't be
  read by a regex and are refused. `node -e` / `python -c` code that runs programs or deletes files is refused.

**Windows spellings the guards now normalise:**
- `guard-bash.sh`: absolute binaries (`/bin/rm`, `C:\...\git.exe`), `.exe` / `.cmd` / `.bat`, the delete family
  (`rm`, `del`, `erase`, `rd`, `rmdir`, `ri`, `Remove-Item`, with `/s`, `-Recurse`, `-r`, `-Path`, `-LiteralPath`, and
  `%VAR%` targets), and the shell wrappers `cmd /c`, `powershell` / `pwsh -Command`, `wsl`, `sh -c`, `bash -c`,
  `Start-Process`. Text for PowerShell and cmd is read by the new `win-words.awk`, which keeps backslashes in paths;
  the PowerShell tool's own command line goes through it too.
- Paths: `C:\x`, `C:/x`, `/c/x`, `//c/x`, `/mnt/c/x`, `\\?\C:\x`, `%USERPROFILE%`, `$env:USERPROFILE`, `$HOME`, `~`,
  trailing dots and blanks, alternate data streams (`file:stream`) and 8.3 short names (where `cygpath` can expand them)
  become one lower-case form before the credential and `.env` checks (`kit_norm_path`, `kit_secret_path` in `lib.sh`).
- `guard-url.sh` refuses `file:` addresses of credential stores and `.env`, and UNC network shares (`\\host\share`).
  `mode-guard.sh` reads `.exe` names, backslash paths, the PowerShell delete and write aliases and the `cmd` /
  `powershell` / `wsl` wrappers.

**Fail closed:**
- All four guards (`guard-bash`, `guard-paths`, `guard-url`, `mode-guard`) already carried `onFailure: "block"` (Claude
  Code 2.1.295 or later); the suite now asserts it, asserts that the guards' own deadline is below the hook timeout, and
  tests garbage input, an empty input, a crash inside the script (exit, unbound variable, failed command) and a
  missing `jq`. `onFailure` has no effect on Stop, SubagentStop, TaskCompleted or TeammateIdle, and a missing script
  there is only a quiet error: **`session-context.sh` now warns at session start when any script named in
  `hooks.json` is missing**, and the repo check fails on a missing or non-executable one.

**Secure project settings** (`templates/*/settings.json`, what `/wajiha-kit:setup` writes):
`permissions.defaultMode: "default"`, `disableBypassPermissionsMode: "disable"`, `env.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB: "1"`,
deny rules for the credential stores (including the `//c/Users/*/...` Windows forms), forced and remote branch deletes,
`npm config set`, `certutil -urlcache`, `bitsadmin`, `setx` and `Set-ExecutionPolicy`. `curl`, `wget` and PowerShell's web
commands are left to the hook's host allowlist (a permission rule would also stop the localhost calls the dev skills make).
Setup merges these without loosening what the user has. `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` removes credential variables
(for example `NPM_TOKEN`) from the commands Claude runs: an install from a private registry that reads `NPM_TOKEN` needs
the token in the user's `.npmrc` instead.
Deliberately **not** in the template: `sandbox.failIfUnavailable` (native Windows has no sandbox; Claude Code would refuse to
start), `sandbox.allowUnsandboxedCommands` (nothing to forbid there) and `blockReadsOutsideWorkingDirectories` (the plugin's
rule files live outside the project). A sandbox profile belongs in a WSL2 or devcontainer session. Whether
`CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` has any effect on native Windows is not documented.

**Repo checks** (`scripts/validate-repo.sh`, section 11, tested by the new `scripts/test-validate-checks.sh`): hidden
Unicode in skills, agents, rules, templates, hooks, output styles, scripts and docs (bidi controls, zero-width characters,
the soft hyphen, tag characters, a byte order mark inside a file; the Arabic directional marks and joiners are allowed only
in a file that has Arabic letters); instruction-like text aimed at the model ("ignore previous instructions", "do not tell
the user" ...) and HTML comments that carry a directive; a context budget (skill and agent descriptions at most 1,024
characters, next to the existing 150-line cap of the `CLAUDE.md` templates). The check needs GNU grep with `-P` and says so when it is missing.

Tests: a Phase 0 section of 234 cases in `scripts/test-hooks.sh` (a deny and an allow for every new rule), PowerShell and
cmd cases in `scripts/mode-test.sh`, and 25 cases for the new repo checks in `scripts/test-validate-checks.sh`. Not covered: variable indirection, base64, and scripts the model writes and then runs: the
guards are a guard rail, not a sandbox.

## 1.21.0
Existing projects get the kit's rules from the plugin too, and the hook that gives them became safe for big rules.

- **`"rules": "plugin"` in `.claude/wajiha-kit.json`** (the setup writes it for every profile). The shared rules, the
  profile's rules, a dashboard's Next.js or TanStack Start variant rules and, for a fullstack project, the website rules
  of the site and the dashboard rules of the admin (their `paths:` scoped by `kit-scope-rules.sh`) reach Claude by file,
  once per session. Setup no longer copies them: it writes `CLAUDE.md`, `settings.json`, `wajiha-kit.json` and
  `rules/project.md` (the project's own map). A rule file of the same name in the project's `.claude/rules/` wins; setup
  offers to remove unedited kit copies from an older setup.
- **Which rules a project gets:** `nextjs.md` only for Next.js, `react-router.md` only for React Router, `react.md` unless
  `stack.react` is `false`; each `src/...` glob is also tried under every `srcDirs` entry; the placeholders (default
  branch, API env, ports, hosts) are filled in when the rule is given. The tool names in a plugin rule are examples:
  the hook tells Claude to apply the principle with the project's own tools.
- **The 10,000-character cap of a hook's context is respected.** A rule is given with the others while they fit; a rule
  too long to paste (testing, routing-ssr) is given as the file to read, and the rest follow on the next file Claude
  touches. `hook_context` now sends the text through stdin, so a long text no longer hits the Windows argument limit.
- **Agents and subagents.** A subagent has its own seen list, so it gets the rules it needs; at its start it is told to run
  `scripts/kit-rules.sh list` (new: `list` and `show <name>`). `guard-paths.sh` lets Claude read the plugin's rule files
  without a prompt. Wherever a skill or agent says `.claude/rules/<name>.md`, the session banner says it is this rule.

## 1.20.0
The rules of a new project stay in the plugin: nothing of them is written into the project.

- **A project made from a foundation has no `.claude/rules/` files.** The area rules (dashboard 8, website 7, fullstack 6)
  moved from `starters/<name>/.claude/rules/` to `rules/foundation/<name>/`. Claude Code cannot load rules from a
  plugin, so a hook gives them: `rule-context.sh` (PostToolUse on Read, Edit, Write) sends a rule the first time in a
  session that Claude touches a file its `paths:` cover, once per rule. The git rule is sent at session start with the
  project's branch values filled in. A rule file of the same name in the project's own `.claude/rules/` wins.
- **`"foundation"` in `.claude/wajiha-kit.json`** (`dashboard`, `website` or `fullstack`) switches it on. The setup
  writes it. Projects without it, and every existing-project setup, keep their copied rules as before.
- **A plugin update reaches these projects at once**: the rules are not copies.
- The starters' tests and the tooling check no longer read `.claude/`. The repo check (`scripts/validate-repo.sh`)
  now verifies each foundation's rule files: front matter with `paths:`, and every `npm run` they name exists in that
  starter's `package.json`. The setup eval grades "foundation set, no rule files in the project".
- `CLAUDE.md`, `.claude/settings.json` and `.claude/wajiha-kit.json` are still written into the project: Claude Code
  reads them only from there.

## 1.19.0
Two skills and a steadier accessibility test, from rebuilding the kit's own website.

- **`layout-shift`.** Find and fix what jumps: a header that changes shape on scroll, content pushed by late images,
  fonts or banners, a logo at another edge on another page. Rules (a fixed bar only changes colour on scroll, reserve
  space, animate only transform and opacity), how to measure (the `layout-shift` observer and the rects of the header
  and logo on scroll and across pages) and how to fix it.
- **`one-layout`.** One shell, one `--edge` and one maximum width for the whole site, one header height and logo
  place: no page restyles the header or footer for itself.
- **`steady-frame` e2e** in the website starter: the header keeps its box on scroll and the logo starts at the same
  edge on every page, in every language.
- **The axe tests wait for the animations that end.** A text that is still fading in was measured half transparent and
  failed now and then (contrast); the website and fullstack starters' axe specs wait until every finite animation has
  finished before they analyse.

## 1.18.0
Every finding from rebuilding the kit's own website on the website foundation (40 items) is handled in the plugin.

- **The first commit works on Windows.** lint-staged runs each command on chunks of 30 files (`.lintstagedrc.mjs`,
  all three foundations), so committing a freshly copied foundation no longer fails with "The command line is too long".
- **English first needs no test edit.** Tests and e2e specs read the default language, site name and share image from
  the registry and `SITE`; languages are compared without plural suffixes; the link check accepts a `#hash`.
- **Address scheme.** `ADDRESS` in `languages.ts` (website and fullstack): a default language without a URL prefix and
  trailing slashes, used by canonical, hreflang, the sitemap, the language switcher, the router's `rewrite` and the
  301. The defaults are unchanged; both settings are tested and were checked on a real build.
- **Page text loads with its page.** Only shared text is in the entry script; each page's bundle loads in its route's
  `beforeLoad` and is sent with the server HTML for hydration, so no raw key is ever shown. Entry on the demos:
  website 94,793 to 90,875 B gzip, fullstack 95,901 to 93,176 B.
- **Website foundation additions.** `menu: false` keeps a page out of the header and footer (`MENU`); per-page and
  per-language share images (`seo({ image })`, `NAV.shareImage`), all in `public/share/` under one static-file rule;
  `SITE.defaultTheme` for a dark-first or light-first site; slug routes deeper than one segment
  (`{ segments, resolve }`); the 404 and error headings have their own keys and failed-page titles carry the site name.
- **New checks.** `scripts/source-patterns.test.ts` refuses an internal `<a href="/...">` and an ungated `infinite`
  animation; a token-contrast unit test; `check:css` also catches `translateX`, `transform-origin` left/right and
  sideways gradients; `check:tooling` lists files through git; `check:bundle` prints "measured + 4%" per page and names
  the page to remove on a 404. Idle prefetch of menu pages with `router.preloadRoute` (off on save-data and 2G).
- **Fixed in fullstack.** Tailwind skipped `src/features/site`, so some utilities were missing from the build and the
  sticky header covered the article's back link (the navigation e2e test failed on main too).
- **Rules match the lint**, and new recipes: a site with no form, build-time content, area stylesheets in
  `@layer components`, per-item values under the strict CSP, transform-only fills and drifts, pausing loops without
  `!important`, shared component stylesheets, identity tokens, promoting a piece to shared, writing a route file while
  `npm run dev` runs. `npm run fmt` skips `brand/` and `design/`. jsdom stubs for the observers and scrolling.
  Setup explains English-first wording, the first commit, and that the rules load only in the project folder.

## 1.17.2
Setup reads an OpenAPI link reliably.

- **An OpenAPI link goes straight into `docs/api/openapi.json`.** A real run first downloaded it to a temp folder, was
  refused there, and then wrote a guessed spec from the project description. Now the download lands in the project, and
  when a link or a file the user gave can't be read, setup stops and asks for it: it never builds screens on a guessed
  backend. A draft spec is only for a user who said there is none yet.
- The mappings for removing the demo words stay out of `.claude/`, which the kit's guard protects.
- Proven end to end: a dashboard with its OpenAPI given as a link and its design as two images, and a website with its
  design as an image and a font that doesn't exist, both pass every check (`scripts/setup-eval/`: `dashboard-gym`,
  `website-florist`).

## 1.17.1
Windows fixes found by running the full hook test suite there.

- **Skill hints work in a Windows checkout.** Git for Windows turns line endings into CRLF, which left a `\r` on every
  trigger pattern, so no prompt ever got a hint. The repository now keeps LF everywhere (`.gitattributes`), and both
  readers drop a trailing `\r`.
- **A skill's own references open without a prompt on Windows.** The `C:\` path from Claude Code never matched the
  plugin's own path; `.`, `..` and `//` steps are still judged on the path as sent.
- **The shipped i18n validator finds locale files on Windows.** It reported 0 bundles and passed, so the edit hook never
  caught a missing or empty translation in an existing project (the three foundations' own validators were not affected).

## 1.17.0
A new project from five plain questions, on one of three verified foundations; a smaller kit; the hooks work on Windows.

- **Skills 41 to 32.** Removed `typescript-advanced-types`, `web-design-guidelines`, `explain`, `fix-everywhere` and
  `i18n-conventions` (their short essentials moved into `scope.md` and `i18n.md`). Merged `branch-status` into `sync-main`,
  `pr-link` into `commit-push` ("link pr" prints the compare link and a PR description, no commit needed),
  `tanstack-query-key-conventions` into `create-hook` (`references/query-keys.md`) and `vercel-react-best-practices` into
  `performance` (`references/react-rules.md`, the rules that fit Vite and TanStack Start). The old trigger phrases, Arabic
  included, now fire the surviving skill.
- **Hooks 10 events to 8.** Removed the failed-tool log (nothing read it) and the macOS-only desktop alert.
- Every skill description is 300 characters or fewer; two agents no longer list their MCP tools twice.
- The `react` profile's `forms`, `data-and-state` and `routing` rules load only for matching files. `quality-bar.md` lost
  its repeated "before you say done" list; `scope.md` states the live site and deploy config once, in `CLAUDE.md`.
- **New project path in `/wajiha-kit:setup`.** *New project* in an empty folder asks five plain questions (project type, "tell me about your project", design, OpenAPI link or file,
  languages), shows a summary, then copies the dashboard, website or fullstack foundation from `starters/`, writes `CLAUDE.md`, `.claude/rules/`, `settings.json` and
  `wajiha-kit.json`, replaces the demo content with the user's pages and entities (from `docs/api/openapi.json` when given), applies the design and runs the foundation's checks
  until green. The details are in `skills/setup/references/` (no new skill, agent or hook). Run for real with headless Claude Code sessions on three
  fictional projects (a dashboard, a website, a site with an admin; `scripts/setup-eval/`): each passed all checks (config, rules, demo removed, leak sweep,
  languages, typecheck, lint, format, tests, i18n, build) in two runs in a row.
- **The three foundations** (`starters/dashboard`, `starters/website`, `starters/fullstack`) went through three rounds of expert critique with an
  independent check of every finding; the last round found no high-severity issue in any of them.
- **The templates for existing projects teach what the foundations do:** single-flight submits by a ref, delete forgets the record's queries,
  language in the URL with hreflang, splat 404s with noindex, CSP nonce and cache headers, per-request i18n, e2e on the real production server.
- **Windows.** The edit hook formats and lints again (it compared `C:\proj\src\a.ts` with `/c/proj` and skipped every file); the mode guard reads
  `C:\` paths; the shell guard allows deletes inside the project; the Stop gate runs the whole suite when a change is too wide for one command line.
- Run `/wajiha-kit:setup` again to get the changed rules: copied rules don't update by themselves.

## 1.16.0
Run `/frontend-kit:setup` again to get the new rules: copied rules don't update by themselves.

- **Any stack.** How code is split is the rule: one job per unit, view / state / data / pure logic apart, one direction,
  one owner. Folder trees, file names, languages and libraries in the rules and skills are examples. Who decides: what
  the user said, then the project's own pattern, then the framework's convention, then the kit's example.
- **The project map.** `project.md` gets a table: for each role, where it lives and one real example file. Setup fills it
  from the code and the user approves it; an example layout is offered only to an empty project. Outside React, setup no
  longer copies React rules or offers TanStack, Zustand or react-hook-form.
- **create-store, create-component, create-form and create-hook** start from the project's nearest example, with a short
  reference per stack (React, Vue, Svelte, Angular, plain). The TanStack, Zustand and react-hook-form detail moved into
  their `references/`, read whenever that library is installed, also beside existing code, so website and dashboard
  projects keep it. The query example passes the abort `signal`, and the persisted store example has a `version` and
  keeps only stored values that are still valid. Measured in real sessions on five
  stacks, a project with no shared state yet (10 runs each): no new or uninstalled dependency in 10 (8 before), the
  project's own storage helper reused in 10 (4 before), the state in the cart's feature folder in 4 (0 before; the rest
  used an existing shared folder, as before, once a new one). Component, hook and form: imports only of installed
  packages in 15 of 15 (10 before). A real dashboard: `tsc` passes in 6 of 6, as before.
- **Skills read their own files.** A skill's `references/` lie outside the project, so Claude Code asked for each one
  (and refused them in non-interactive runs): the dashboard and website skills' full examples never loaded there. The
  file guard now allows a Read of the plugin's own skill files, and nothing else: a path with a `.` or `..` step or a
  `//` gets no approval, links are followed, and a dot name below `skills/` is refused. Checked in a real session with the
  plugin installed under `~/.claude/plugins/`.
- Setup runs its own scripts and reads the templates without a prompt for each.
- The profile `react` keeps its name for compatibility: it is any other frontend, in any stack. JSX is written only
  where the framework uses it (React, Preact, Solid).
- `structure.md`: the project decides places, names and libraries; the principles decide how new code is written and
  split, also where existing code breaks one (the report says so). No barrel files, a page's view gets its data from
  one place, and size limits are a reason to look. An empty row of the project map means: follow the nearest code.
- Setup's detection table lists what `kit-detect-stack.sh` really detects (Nuxt, SvelteKit, Angular, Pinia, vue-i18n…).

## 1.15.4
- Updates are described as they work. `/plugin marketplace update` alone never updated the installed plugin, and
  `autoUpdate` does nothing outside interactive sessions or where updates are disabled, as in the Claude desktop app.
  By hand: `claude plugin marketplace update frontend-kit && claude plugin update frontend-kit@frontend-kit`.
- `/frontend-kit:setup` ends with `kit-update-check.sh` and says whether updates will arrive by themselves.

## 1.15.3
- **Data loss fixed, update before you run the hook self-test.** In 1.15.2 and earlier, when no temp folder could be made
  `test-hooks.sh` took the folder it was started in for its temp folder: it wrote fixtures there and deleted it at the
  end, `.git` and uncommitted work included. It now stops before any write or delete unless it has the folder mktemp just
  made. The same check is in `mode-test.sh` and `scripts/e2e-bench.sh` (which could also copy from or to the root of the
  disk). All three ignore a `GIT_DIR` inherited from a git hook, which sent their git commands to the caller's repository.
- The hook self-test no longer depends on the project that lends it `node_modules`: it writes its own lint and format
  configs and uses the kit's validator. It failed on a project without an oxlint config.
- `scripts/validate-repo.sh` runs `scripts/test-temp-safety.sh`, which keeps this from coming back.

## 1.15.2
- The bundled Chrome DevTools MCP server no longer sends to Google: usage statistics are off (`--no-usage-statistics`),
  and so is the CrUX lookup that sent the URLs of traced pages (`--no-performance-crux`). Performance traces report lab
  data only, without real-user field data. Chrome's own traffic and the server's npm update check are not affected.

## 1.15.1
- The bundled browser MCP servers are pinned to checked versions instead of `@latest`: `chrome-devtools-mcp` 1.12.0 and
  `@playwright/mcp` 0.0.84. Both are outside the ranges of the published advisories at the time of pinning. They need
  Node 20.19 or later (chrome-devtools), and move only with a kit release.

## 1.15.0
Needs Claude Code 2.1.295 or later. Run `/frontend-kit:setup` again: rules and settings already copied into a project do
not update by themselves.

- **The gate works in any folder.** Without `srcDirs` (or when none of its folders exists) the Stop gate and post-edit see
  code wherever it is: before, code outside src, app, pages, components and lib passed a failing typecheck unseen. Vue,
  Svelte, Astro, HTML and SCSS files are formatted and linted. Vue and Svelte are typechecked with `vue-tsc` and
  `svelte-check` when installed (a sound project was blocked by tsc before). Detection knows Vue, Nuxt, SvelteKit,
  Angular, Astro and Solid. An ESLint without a config is a note, not an error.
- **Working modes** (`/frontend-kit:mode`): maintenance, upgrade, freeze, and per checkout hotfix, read-only and prototype,
  beside new, existing and refactor. The default adds nothing. A guard rail, not a sandbox. New skill `upgrade-mode`, new
  output style "Audit report".
- **Agents:** four new read-only ones (frontend-security-reviewer, i18n-rtl-reviewer, seo-auditor, upgrade-analyst). Every
  agent's tools match its prompt, the plugin's own MCP tool names work, and the prompts follow the project's stack and
  languages. `planner` no longer has Bash.
- **Rules:** five new shared ones (accessibility, security, formatting, dependencies, typescript) and two for the react
  profile that setup copies only for their stack (nextjs, react-router). Corrected: stale library APIs, `noindex` without
  a robots `Disallow`, Tailwind logical names, Arabic plurals, WCAG 2.2 target size.
- **Guards:** live hosts are seen behind `npx` and the like and in the plugin's own browser tools. A recursive delete
  through a variable is refused (`$CLAUDE_PROJECT_DIR` is empty in the Bash tool). Shell writes follow the file rules, a
  recursive search over a `.env` is refused, and so are code piped into a shell, publish and deploy, another package
  manager's install, `git stash drop`, `gh release create` and `gh workflow run`. Nine switches under `guards` in
  `frontend-kit.json`. A change that loosens the kit's protections is put to the user, and refused where nobody can be
  asked. Fewer false refusals: `ENV=…`, a worktree from main, read-only registry commands, Monitor WebSockets.
- **Settings templates:** installs are asked for, the `git fetch` and `git stash` pre-approvals are narrow, more secret
  files are denied, and `Edit(./server/**)` left the deny list (`protectedPaths` still holds it).
- Not yet covered: `.astro` files without the project's own typecheck, lint of files changed through Bash, guards on
  Windows. The four new agents' evals have not been run.

## 1.14.3
- The skill hint understands Arabic: standard, Iraqi, English words in Arabic letters, and English inside Arabic. One
  spelling for hamza forms, ة/ه, ى/ي and diacritics; attached prefixes and endings come off (`skill-triggers-ar.txt`,
  `arabic-hints.awk`). On 114 Arabic requests not seen while the rules were written it named the right skill for 95
  (18 before; English: 77 for the same requests, unchanged), with 5 false hints on 123 unrelated prompts (14 before).
  Those five were then fixed.
- Everyday talk stays silent (`شلون` or `ليش` alone no longer suggests `explain`), while the same words in an app's domain
  (a restaurant, a bank, a school) still get hints.
- A project's own skill with an Arabic description can be hinted. The hook gives the same answer in every locale and
  stays inside its timeout on long pastes (it reads the start and the end).
- `validate-repo.sh` fails when a skill lacks a trigger in either language or an Arabic rule names a group that is not
  defined.

## 1.14.2
- Start dashboard: two causes of React error #418 on a direct load, reproduced and fixed in a real app. Text in the
  prerendered shell stays in the default language until hydrated (English users landing on `/403` through a redirect hit
  this every time), and an unknown URL is a catch-all route `$.tsx` (every bad URL hit it, in both languages).
  `framework.md`, `structure.md`, `testing.md` and the variant's `CLAUDE.md` say so. An app set up earlier gets the rules
  by re-running setup; its code needs the two changes.
- Docs and descriptions: 39 skills, 9 hook events, 60 of 62 evals, four profiles, install from GitHub, the guards' limits.
  `validate-repo.sh` fails when those counts or profiles go stale.

## 1.14.1
- `guard-bash` reads a command the way the shell does (`shell-words.awk`: quotes, line continuations, heredocs,
  substitutions, keywords, subshells) and follows code handed to another command (`bash -c`, `eval`, `xargs`,
  `find -exec`, `git rebase -x`, git aliases). Closed: git's abbreviated options (`--forc`, `reset --har`), `checkout -f`,
  `switch --discard-changes`, cherry-pick / revert / am / pull onto a protected branch, `core.hooksPath` through
  `git config`, `heads/main` and wildcard refspecs, GraphQL PR creation, `find -delete`, capitals in hosts and file names.
- Fewer false blocks: a commit message may name a blocked command, `git checkout -b x && git commit` works from main,
  quoted paths with spaces work with `rm`, reading pull requests through `gh api` is allowed.
- A push or a recursive delete whose target is a variable is refused (write the name out). So is what can't be checked
  inside the hook's timeout (a command over 100 KB, a single word over 16 KB): a hook that times out lets it through.
- `guard-paths` follows links and ignores case (`.ENV`, `.GITHUB/`); `guard-url` ignores a trailing dot and capitals.
- The Stop gate also checks work committed during the session, changes that only delete files, Arabic file names and a
  project nested inside its repository. Committing what just passed does not run it again.
- `post-edit` shows oxlint warnings for route files such as `$id.tsx` and `[id].tsx`.
- Guard messages don't assume husky; the PR message reads the compare link from the origin remote.
- Settings templates allow `git rebase` only in its plain forms, because `git rebase -x` runs any command. A project
  set up earlier keeps its old rule until setup is run again; the guard covers it meanwhile.
- The repo checks take private names from a git-ignored `.private-names`.

## 1.14.0
- Every playground is now a complete app with at least five routes, built by real kit sessions (cost no object): the Next.js and
  TanStack Start dashboards have six areas each; `fresh-next`, `fresh-rr`, `fresh-vite-ts`, `fresh-vite-js`, `classic-jest` and
  `mono` are Bazaar storefronts (home, products with URL state, product detail, login with a safe `redirect`, account, order
  detail, 404; 75-122 tests each, build green); `legacy-messy` grew in its legacy style without the kit. Their reports drove this release.
- The generic `react` profile stopped assuming TanStack: `routing.md` has React Router (data and framework mode) and Next.js
  App Router sections (Cache Components, `next typegen`, 404 status, title templates, pre-hydration forms); `react.md` and
  `naming.md` say their router lines are TanStack's; `testing.md` covers Jest, `createMemoryRouter`, the one allowed
  `next/navigation` stub, `navigator.locks` and the route-file test ignore pattern.
- New `react/rules/auth.md` for apps that hold their own tokens, from the bugs the reviewer found in every build: single-flight
  and cross-tab refresh with `navigator.locks` and a timeout, rotation is not a new user (key tab sync on a session id), only a
  real rejection ends a session, a session epoch so a late refresh cannot undo sign-out, cache reset, no redirect ping-pong,
  an internal-only `redirect` parameter (`/.//evil.com`), pre-hydration forms.
- Rules load where the code is: globs match a monorepo's `apps/*/src`, Next's and React Router's `app/` and `.jsx`/`.js` files.
  Rules for no-i18n-library and plain-CSS projects, so they stop demanding Arabic strings and Tailwind utilities.
- Setup: rewrite rule globs to `srcDirs`, write the real `commands` (typecheck, lint, test, build, dev), search for leftover
  `{{`; the `task` skill stays on a branch that already carries the setup; `verify` and `dev` read the project's commands;
  `create-form` and `create-store` allow a project without react-hook-form or Zustand; `frontend-dev` and `frontend-reviewer` read
  the stack from `frontend-kit.json`.
- Hooks: a project with no `build` script may get one (an existing one stays protected); oxlint no longer warns about route files.
- Mock API: orders carry `currency`, order items carry the product `slug`; an `analyst` demo account has no `orders.view`.

## 1.13.0
- The Next.js and TanStack Start dashboard variants now follow a merged folder structure: the kit's feature-first ownership
  rules plus the layout of two production projects. Next takes a production Next.js site's shape (`layouts/`, `components/{modals,wrappers,cards}`,
  `contexts/`, `config/`, `i18n/`, `api/{client,errors,services}`, `loading.tsx` per route group); Start takes a production
  TanStack Start portal's shape (one `src/shared/` root for everything global, `layout/<shell>/`, flat `features/`,
  `tabs/` and `steps/`). Each variant has a `rules/structure.md` with the tree, a path map from the names the shared rules
  and skills use, and the rules that decide. Folder structure only: no locale in the URL, no barrels.
- Both variants were then migrated and grown by real kit sessions to six areas each (Overview, Orders, Products, Customers,
  Staff, Settings) with detail pages: Next 290 unit + 40 e2e, Start 138 unit + 70 e2e, `check:full` green, reviewer findings
  fixed. Their reports fed fixes: the path map covers `api/core`, app-wide services, `layouts/errors` and the shell shape;
  structure files load for more folders; the shared dashboard rules point to the path map.
- Skills: examples use named container exports (`naming.md`), `dash-create-*` read the path map, route regeneration and
  `loadFeatureLocale` are marked conditional, setup copies and describes the new rule.

## 1.12.0
- Playwright e2e on all three dashboard frameworks, written by real kit sessions against fake-API route mocks:
  Vite (32 tests, incl. a role without `orders.view` sent to `/403`), Next.js (18 tests, 90/90 over a 5x repeat) and
  TanStack Start (22 tests, 110/110). Each covers sign-in with the redirect param, the areas, URL state surviving
  reload and back, viewer vs admin action, the `/403` redirect (also after signing in through the form) and axe in
  Arabic and English. `npm run check:full` passes on both new ones.
- `testing.md` gained "Dashboard specifics": the API URL is baked at build time so the fake URL goes into the build;
  Next runs `next build && next start` into its own `distDir`; Start serves `dist/client` with a `_shell.html` fallback
  (not `vite preview`, not `--outDir`); name the fixture callback `provide`; check the e2e port before touching code when
  every test fails (a foreign dev server on the port made a whole suite red, silently, through `reuseExistingServer`).
- The Start variant ships `e2e/serve-spa.ts`; setup copies a variant's `e2e/` files. `react.md` no longer says "no
  Next.js" without naming the variant; the Playwright Next.js reference warns about the baked `NEXT_PUBLIC_*` values.

## 1.11.2
- The TanStack Start dashboard variant was built end to end by a real kit session (login, shell, orders list with URL
  state, detail with a permission-guarded status change, `/403`, Arabic/English): typecheck, lint, 72 tests and `vite build`
  (SPA shell `_shell.html`) pass; sign-in redirect, viewer vs admin action and `/403` were checked in a browser. The session
  found a hydration mismatch for English users on reload; `framework.md` now describes the custom client entry that
  restores the session and language before hydrating.

## 1.11.1
- The Next.js dashboard variant was built end to end (login, shell, orders list with URL state, order detail with a
  permission-guarded action, `/403`, Arabic/English) by a real kit session: typecheck, lint, 101 tests and `next build` pass,
  and the sign-in, redirect, viewer-vs-admin action and `/403` were checked in a browser. It used `dash-create-route`,
  `-table`, `-filter-bar`, `-detail`, `verify` and the reviewer agent.
- `routing.md` (Next) gained a testing section (memory App Router, no `vi.mock('next/navigation')`).
- Setup tells the user to commit the kit files before the first task (the first task otherwise stops to ask).

## 1.11.0
- The `dashboard` profile now runs on three frameworks, chosen in `/frontend-kit:setup` (question 2b): Vite + TanStack Router
  (as before), TanStack Start in SPA mode, or Next.js (App Router). The variants live in
  `templates/dashboard/variants/<variant>/` and replace only the router-bound parts (`CLAUDE.md`, `routing.md`,
  `error-monitoring.md`, a `framework.md` for Start, and the `stack` / `generatedPaths` config). Tables, forms, permissions, the API
  layer and the `dash-*` skills are shared.
- `dash-create-route` has a Next.js reference (`references/next-routes.md`): thin pages, `proxy.ts` + layout guards,
  zod over `useSearchParams` with a `useListSearch` helper, no loaders.
- `validate-repo.sh` checks every variant (150-line cap, config, rule frontmatter, mentioned in the setup skill).

## 1.10.0
- `examples/`: seven reference projects (three from real runs of the skills, four generated with the detection script).
- The package manager is read from `package.json` (`packageManager`) when there is no lockfile.
- `/frontend-kit:setup` writes `.claude/frontend-kit.json` first and stops when Claude Code refuses a write in `.claude/`,
  so unadapted rule files are never left behind; running it again finishes the job.
- Repository tidy-up: this changelog, `docs/TESTING.md`, a docs index, a rewritten README, example checks in `validate-repo.sh` and CI.

## 1.9.0
- Monorepos: `kit-detect-stack.sh` reads pnpm/npm/yarn workspaces and lists the packages as `apps` (with `cwd`); the Stop
  gate runs an app's related tests inside its package.
- `kit-scope-rules.sh` also moves the paths written in a rule's text, not only its `paths:` globs.
- Setup no longer claims that denied skills disappear from Claude's list (they are blocked, not hidden; verified).
- First end-to-end run with real Claude sessions: setup (react, fullstack, refactor, new), scoped rule loading, deny rules, live hooks.

## 1.8.0
- The `frontend-status` plugin was removed from the marketplace (not a target of the kit).

## 1.7.1
- `quality-bar.md` ends with a five-point "before you say done" checklist; `post-edit.sh` warns on `any`, `as any`,
  `as unknown as` and `@ts-ignore` without needing a linter.
- Benchmark: rubric 90/90 with the kit against 81/90 without; heldout evals 98%.

## 1.7.0
- Evals for every skill (trigger cases), quiet and no-autofire cases, explicit agent-quality cases; `scripts/e2e-bench.sh` and
  `scripts/bench-judge.sh` (kit against bare, scored by the project's checks and a rubric judge).
- Skill descriptions tuned by measurement (`create-component`, `create-store`, `create-hook`, `task`).
- A solution-style `tsconfig.json` is checked with `tsc -b`; source folders are detected when `srcDirs` is not set;
  `kit-detect-stack.sh`.

## 1.6.x
- `fullstack` profile and `apps` in `frontend-kit.json` (a site and an admin in one tree): per-app commands, scoped rules
  (`kit-scope-rules.sh`), skills of both apps stay available. (1.6.0)
- `kit-package-scripts.sh` adds only the scripts the project's own tools support; an `AGENTS.md` is imported, not copied. (1.6.1)

## 1.5.0
- Setup sends one proposal and waits for approval before writing; `kit-prune.sh` moves another profile's rules to
  `.claude/kit-backup/`; settings templates deny the other profile's skills with `Skill(frontend-kit:<name>)`.

## 1.4.0
- Stack-neutral `react` profile; setup asks "new / existing / refactor", then the kind of project; stack detection; hooks work with
  oxlint/eslint/biome, oxfmt/prettier/biome, vitest/jest and any source folder; `refactor-mode` skill.

## 1.3.0
- After a passing Stop gate, one code review by the `frontend-reviewer` agent (Opus). `claude plugin eval` cases for RTL.

## 1.2.x
- `skill-suggest` (names the skills that fit each prompt), `commit-gate`, `stopGate.tests: "all"`, settings templates declare
  the marketplace with `autoUpdate`; plan mode points at a personal `/spec` skill (1.2.1).

## 1.1.x
- Fixes from the first bench (mock API, website, dashboard): wrong facts in rules, hook false positives (oxlint "no files",
  ar/en parity mid-edit), shipped `validate-i18n.ts`, theme and lint baselines, new rules and skills; repo checks and CI.

## 1.0.0
- First marketplace: the `frontend-kit` plugin (skills, agents, hooks, templates) and `/frontend-kit:setup`.
