# Skill audit 1: wajiha-kit 1.21.0

Measure and propose only. Nothing in `skills/`, `agents/` or `hooks/` was changed. Every number comes from a file in this repo or from a command run on 2026-12-01 (Claude Code 2.1.330); anything else is marked *inference* or *not measured*. All classifications in section 4 are **hypotheses to test**, not decisions.

## 0. Summary

1. **Always-on cost is 3,624 tokens** (`claude plugin details`): 34 skills about 2,750, 14 agents about 930. Every skill description is short (179 to 446 chars, the cap is 1,536), so the cost comes from the *count*, not the length. At a 200K window the 1% listing budget is about 2,000 tokens (docs, quoted in the research report), so descriptions of the least-used skills would be dropped; at 1M (about 10,000) all fit. Which window the owner uses: *not measured*.
2. **A project pays for the other profile's skills.** `setup` adds deny rules for them, but the setup text says the entries stay in the list ("verified"). A website project lists 6 `dash-*` skills (about 480 tokens), a dashboard project lists 4 `web-*` plus `one-layout` (about 440). That is 12 to 13% of the always-on cost.
3. **The overlap is mostly layered, not duplicated.** Word overlap between the `create-*` skills is low; `dash-create-crud` and `dash-create-settings-form` call `create-form`. Only two merges have evidence: `one-layout` into `layout-shift` (51%, they reference each other) and, weakly, `web-create-route` into `web-create-feature` (56%).
4. **Activation already has a deterministic backup.** 33 of 34 skills (all but `setup`) have a line in both `skill-triggers.tsv` and `skill-triggers-ar.txt`, and `skill-suggest.sh` already tells Claude to say "type /x" for user-only skills. So making side-effect skills slash-only is cheap to adopt.
5. **`claude plugin details` counts slash-only skills as always-on** (`mode` 80, `setup` 80, `upgrade-mode` 80, `refactor-mode` 60) although the docs (per the research report) say `disable-model-invocation` removes them from context. Until `/context` confirms which is right, every "tokens saved by slash-only" figure below is an upper bound.
6. **Renames are expensive here.** The ten `dash-*`/`web-*` names are hardcoded in the deny lists of three `settings.json` templates (already copied into users' projects), in both trigger files, in README counts and in evals. The CHANGELOG has no `Breaking` heading yet.
7. **Value and activation are unmeasured.** The CLI is not logged in, so no skill has an activation rate or a with/without delta. The classification below rests on structure and overlap only.

## 1. Measurements and what could not be measured

| Item | Result |
|---|---|
| `claude --version` | 2.1.330 |
| `claude plugin details wajiha-kit` (run with `--plugin-dir plugins/wajiha-kit`) | worked offline; numbers used below |
| `claude auth status` | `loggedIn: false`. Per the task I did **not** log in or ask for credentials |
| `claude plugin eval` | exists (`--max-cost-usd`, `--case`, `--ablation`), but needs the API: **not run**. No activation rate, no with/without delta |
| `/skill-doctor` (real use, never-invoked skills) | **not run** (needs a logged-in interactive session) |
| Real use in the last 90 days | **not measured** |
| `/context` listing size in a real session | **not measured** |

Static checks done: frontmatter and sizes of all 48 files, inbound references (grep over skills, agents, scripts, hooks, evals, templates), `git log` per folder (the history starts 2026-11-07, 543 commits), and a crude word overlap (share of the smaller file's distinct 6+ letter words that also occur in the other; a *vocabulary* signal, not proof of duplicate content).

## 2. Inventory

### 2a. Skills (34)

`Lines` counts SKILL.md. `Desc` is description characters (no skill uses `when_to_use`). `Extra` is the other files in the skill folder (files / lines). `DMI` = `disable-model-invocation: true`; no skill sets `user-invocable`. `Trig` = line in both trigger files. `Eval` = eval grader files that name the skill (the new audit cases included). `Commits` = commits touching the folder.

| Skill | Profile | Lines | Desc | Extra | Side effects | DMI | Trig | Eval | Commits | Referenced by |
|---|---|--:|--:|---|---|---|---|--:|--:|---|
| backend-request | shared | 39 | 279 | - | writes docs/backend-requests.md | - | yes | 1 | 1 | skills: dash-create-detail,dash-create-filter-bar,dash-create-table,task,web-create-feature,web-seo-page |
| commit-push | shared | 81 | 262 | - | git add, commit, push | - | yes | 3 | 3 | skills: sync-main,task; scripts: prompt-hints.sh |
| create-component | shared | 52 | 276 | 2 / 66 | writes source files | - | yes | 0 | 2 | skills: figma-match,task; agents: frontend-dev,planner |
| create-form | shared | 54 | 294 | 1 / 87 | writes source files | - | yes | 2 | 2 | skills: dash-create-crud,dash-create-settings-form,task,web-create-feature; agents: frontend-dev,planner |
| create-hook | shared | 55 | 299 | 3 / 180 | writes source files | - | yes | 2 | 2 | skills: task; agents: frontend-dev,planner |
| create-store | shared | 68 | 289 | 5 / 113 | writes source files | - | yes | 1 | 2 | skills: task; agents: frontend-dev,planner |
| dash-create-crud | dashboard | 93 | 289 | 1 / 275 | writes source files | - | yes | 2 | 2 | skills: dash-create-detail,dash-create-route,dash-create-table,setup |
| dash-create-detail | dashboard | 58 | 293 | - | writes source files | - | yes | 1 | 2 | skills: dash-create-route |
| dash-create-filter-bar | dashboard | 98 | 285 | 1 / 295 | writes source files | - | yes | 1 | 2 | skills: dash-create-route,dash-create-table |
| dash-create-route | dashboard | 137 | 290 | 2 / 408 | writes source files | - | yes | 3 | 2 | skills: dash-create-detail,dash-create-settings-form,dash-create-table |
| dash-create-settings-form | dashboard | 50 | 293 | - | writes source files | - | yes | 1 | 2 | skills: dash-create-route |
| dash-create-table | dashboard | 112 | 291 | 2 / 653 | writes source files | - | yes | 2 | 2 | skills: dash-create-route |
| dev | shared | 65 | 284 | - | starts/stops dev server, may kill a pid | - | yes | 2 | 1 | skills: dash-create-route,figma-match,live-check,setup,task; agents: frontend-dev,qa-engineer,seo-auditor; scripts: kit-detect-stack.sh,kit-package-scripts.sh |
| figma-match | shared | 43 | 286 | - | edits UI files | - | yes | 2 | 2 | skills: setup,task; agents: planner; scripts: prompt-hints.sh |
| frontend-design | shared | 54 | 285 | 1 / 177 | edits UI files | - | yes | 2 | 1 | - |
| layout-shift | shared | 74 | 430 | - | edits UI files | - | yes | 1 | 1 | skills: one-layout |
| live-check | shared | 38 | 298 | - | drives the real logged-in Chrome (MCP) | - | yes | 2 | 2 | agents: qa-engineer |
| mode | shared | 62 | 293 | - | runs mode-switch.sh (writes .claude/wajiha-kit.json) | DMI | yes | 0 | 2 | skills: refactor-mode,setup; scripts: mode-guard.sh,mode-lib.sh,mode-prompt.sh,mode-switch.sh,mode-test.sh,session-context.sh |
| one-layout | website | 56 | 446 | - | edits UI files | - | yes | 0 | 1 | skills: layout-shift |
| performance | shared | 94 | 295 | 1 / 55 | edits code, runs measurements | - | yes | 3 | 2 | skills: review,task; agents: performance-optimizer,planner |
| playwright-best-practices | shared | 303 | 292 | 59 / 26064 | writes tests, runs playwright | - | yes | 1 | 3 | agents: test-engineer |
| refactor-mode | shared | 105 | 205 | - | mode-switch.sh + edits code in phases | DMI | yes | 1 | 2 | skills: mode,setup; scripts: mode-guard.sh,mode-lib.sh,mode-prompt.sh,mode-switch.sh,mode-test.sh |
| refactor | shared | 62 | 264 | - | edits code, runs checks | - | yes | 3 | 2 | skills: mode,task; agents: planner,refactor-architect |
| review | shared | 83 | 288 | - | read-only (sub-agents) | - | yes | 4 | 2 | skills: task; scripts: mode-test.sh |
| setup | shared | 317 | 300 | 4 / 369 | writes CLAUDE.md, settings.json, config | DMI | no | 1 | 16 | scripts: kit-detect-stack.sh,kit-package-scripts.sh,kit-prune.sh,kit-scope-rules.sh,kit-update-check.sh,lib.sh,mode-switch.sh |
| sync-main | shared | 49 | 288 | - | git fetch; rebase only on request | - | yes | 3 | 2 | - |
| task | shared | 68 | 283 | - | creates a git branch, edits code | - | yes | 2 | 3 | skills: setup; scripts: mode-test.sh,prompt-hints.sh |
| ui-ux-pro-max | shared | 219 | 296 | 70 / 69009 | runs bundled python search (read-only) | - | yes | 1 | 1 | - |
| upgrade-mode | shared | 63 | 274 | 1 / 20 | mode-switch.sh + edits code, bumps deps | DMI | yes | 0 | 1 | skills: mode; agents: upgrade-analyst; scripts: mode-guard.sh,mode-lib.sh,mode-prompt.sh,mode-switch.sh,mode-test.sh |
| verify | shared | 64 | 280 | - | runs gates; record-gate.sh writes result | - | yes | 2 | 1 | skills: dash-create-crud,dash-create-detail,dash-create-route,dash-create-settings-form,dash-create-table,refactor,refactor-mode,sync-main,task,upgrade-mode; agents: refactor-architect; scripts: commit-gate.sh,mode-test.sh |
| web-create-feature | website | 102 | 283 | 1 / 109 | writes source files | - | yes | 2 | 2 | skills: web-create-route |
| web-create-route | website | 93 | 288 | 1 / 284 | writes source files | - | yes | 2 | 2 | skills: web-create-feature,web-seo-page |
| web-seo-page | website | 101 | 292 | 1 / 203 | writes source files | - | yes | 2 | 2 | skills: web-create-feature,web-create-route; agents: seo-auditor |
| web-server-fn | website | 85 | 280 | 1 / 137 | writes source files | - | yes | 2 | 2 | skills: web-create-feature |

Profile is inferred from the description (`Dashboard profile`, `Website profile`; `one-layout` says website); the other skills are shared. "Referenced by" lists only exact forms (`` `name` ``, `wajiha-kit:name`, `/name`, `name skill`) outside the skill's own folder, the tests and `skill-suggest.sh`. The plain words `dev`, `task`, `review`, `mode` are too common to grep, so those rows may miss prose references.

### 2b. Agents (14)

| Agent | Model | Lines | Desc | Writes? | Always-on / on-invoke tok |
|---|---|--:|--:|---|---|
| accessibility-auditor | sonnet | 87 | 207 | read-only | 60 / 1.0k |
| bug-hunter | opus | 86 | 244 | read-only | 60 / 1.1k |
| frontend-dev | sonnet | 92 | 179 | can write | 50 / 1.2k |
| frontend-reviewer | opus | 121 | 246 | read-only | 70 / 1.7k |
| frontend-security-reviewer | opus | 69 | 290 | read-only | 80 / 2.2k |
| i18n-rtl-reviewer | sonnet | 85 | 251 | read-only | 70 / 1.7k |
| performance-optimizer | sonnet | 78 | 249 | read-only | 70 / 1.0k |
| planner | opus | 101 | 273 | read-only | 70 / 1.1k |
| qa-engineer | sonnet | 109 | 227 | read-only | 60 / 1.4k |
| refactor-architect | opus | 75 | 291 | can write | 80 / 860 |
| seo-auditor | sonnet | 67 | 331 | read-only | 90 / 1.4k |
| test-engineer | sonnet | 94 | 223 | can write | 60 / 1.2k |
| ui-designer | sonnet | 86 | 202 | read-only | 50 / 1.1k |
| upgrade-analyst | opus | 59 | 231 | read-only | 60 / 1.1k |

All 14 agents are shared (any profile), none sets `disable-model-invocation`, and each has one `dev-agent-*-quality` or `info-agent-implicit-*` eval folder. Hooks (8 event types) cost no context tokens (`details` output). No agent change is proposed: together they cost about 930 tokens and overlap only as a reviewer and its specialists (`frontend-reviewer` names `i18n-rtl-reviewer`, `accessibility-auditor` and `frontend-security-reviewer`, by grep).

## 3. Overlap clusters (evidence)

Numbers are the crude vocabulary measure from section 1.

| Cluster | Evidence | Reading |
|---|---|---|
| `create-component` / `create-form` / `create-hook` / `create-store` | four different nouns in the descriptions; each has its own references; only create-component vs figma-match (0.28) and create-form vs dash-create-crud (0.30) were measured | Distinct. One merged `create` skill would save about 200 tokens but widen one description and rename four skills. Not recommended now |
| `dash-create-*` (6) vs `create-*` | `dash-create-crud` line 14 names `create-form`; `dash-create-settings-form` and `web-create-feature` name it too | Layered: dash skills add table, route, URL and permission rules on top |
| `dash-create-*` vs path-scoped rules | `dash-create-crud` shares 49% of its words with `rules/foundation/dashboard/forms-crud.md`, `dash-create-table` 44% with `data-tables.md`; the rules already carry `paths:` | Possible duplicated guidance; test whether the rule alone gives the same code (hypothesis) |
| `web-create-feature` vs `web-create-route` | 56% shared; each names the other; `web-seo-page` names both | Weak merge candidate |
| `refactor` vs `refactor-mode` | 33%; `refactor` holds principles and smells, `refactor-mode` holds the switch, audit and phased plan | Different jobs. Keep both |
| `mode` vs `upgrade-mode` / `refactor-mode` | all three call `mode-switch.sh`; 0.30 and 0.42 is the on/off preamble | Merging saves maintenance only: all are already slash-only. Keep |
| `review` vs built-in `/code-review` | `review` pins the diff against `origin/<defaultBranch>` and reviews on Standards and Spec axes; the built-in skill is listed in this session as a diff/PR reviewer | *Inference:* they differ on the Spec axis and the project rules. Test with `audit-review-ar` and `audit-review-diff` |
| `performance` vs `vercel-react-best-practices` | THIRD_PARTY_NOTICES: `performance/references/react-rules.md` is condensed from Vercel's react-best-practices. The Vercel skill is the owner's global one, not in the plugin | Two skills for one trigger if both are installed. Owner decides |
| `dev` / `live-check` / `verify` | 0.26 and 0.32; `dev` starts the server, `live-check` drives real Chrome, `verify` runs gates and records the result for `commit-gate.sh` | Three jobs. Keep |
| `task` / `commit-push` / `sync-main` | `task` vs `commit-push` 0.39, `sync-main` vs `commit-push` 0.49 (shared git words); `task` names `commit-push` | One flow: start, status, commit. Keep |
| Plugin vs the owner's personal skills | this session lists global `commit-push`, `start-task`, `finish-task`, `backend-check`, `rtl-check` next to the plugin's `commit-push`, `task`, `backend-request` | *Inference:* for the owner two skills answer "commit push". Not an issue for other users of the kit |
| `layout-shift` / `one-layout` / `performance` | layout-shift vs one-layout 0.51 (mutual references), layout-shift vs performance 0.29 | `one-layout` into `layout-shift` |
| `frontend-design` / `ui-ux-pro-max` / `figma-match` | 0.30 and 0.28; the descriptions say "only when the user asks" and "Not for implementing a Figma frame" | Already disambiguated. Keep |

## 4. Scorecard and classification

Dimensions (from the research report): cost, activation, value vs no-skill baseline, overlap, side-effect risk, maintenance, determinism. **Activation rate** and **value** need `claude plugin eval` and were *not measured* (`n/m`); the activation cell shows only what exists: a hook trigger line and eval coverage. Determinism is my inference from reading the body. No 0/1/2 totals are given because two of the seven inputs are missing.

| Skill | Cost: always / on-invoke tok, lines | Activation | Value | Overlap (crude) | Side-effect risk | Maint. (commits) | Determinism (inference) |
|---|---|---|---|---|---|---|---|
| backend-request | 80 / 400, 39 | trigger yes; 1 eval; rate n/m | n/m | - | medium (edits project files) | 1 | low |
| commit-push | 70 / 900, 81 | trigger yes; 3 eval; rate n/m | n/m | sync-main 0.49 | high | 3 | mid |
| create-component | 80 / 780, 52 | trigger yes; 0 eval; rate n/m | n/m | figma-match 0.28 | medium (edits project files) | 2 | low |
| create-form | 80 / 760, 54 | trigger yes; 2 eval; rate n/m | n/m | dash-create-crud 0.30 | medium (edits project files) | 2 | low |
| create-hook | 80 / 740, 55 | trigger yes; 2 eval; rate n/m | n/m | - | medium (edits project files) | 2 | low |
| create-store | 80 / 940, 68 | trigger yes; 1 eval; rate n/m | n/m | - | medium (edits project files) | 2 | low |
| dash-create-crud | 80 / 1.2k, 93 | trigger yes; 2 eval; rate n/m | n/m | forms-crud rule 0.49 | medium (edits project files) | 2 | low |
| dash-create-detail | 80 / 890, 58 | trigger yes; 1 eval; rate n/m | n/m | - | medium (edits project files) | 2 | low |
| dash-create-filter-bar | 80 / 1.1k, 98 | trigger yes; 1 eval; rate n/m | n/m | routing-url-state rule 0.29 | medium (edits project files) | 2 | low |
| dash-create-route | 80 / 1.6k, 137 | trigger yes; 3 eval; rate n/m | n/m | permissions rule 0.31 | medium (edits project files) | 2 | low |
| dash-create-settings-form | 80 / 640, 50 | trigger yes; 1 eval; rate n/m | n/m | - | medium (edits project files) | 2 | low |
| dash-create-table | 80 / 1.2k, 112 | trigger yes; 2 eval; rate n/m | n/m | data-tables rule 0.44 | medium (edits project files) | 2 | low |
| dev | 80 / 600, 65 | trigger yes; 2 eval; rate n/m | n/m | live-check 0.26 | high | 1 | high |
| figma-match | 80 / 400, 43 | trigger yes; 2 eval; rate n/m | n/m | create-component 0.28 | medium (edits project files) | 2 | low |
| frontend-design | 80 / 1.1k, 54 | trigger yes; 2 eval; rate n/m | n/m | ui-ux-pro-max 0.30 | medium (edits project files) | 1 | low |
| layout-shift | 110 / 1.2k, 74 | trigger yes; 1 eval; rate n/m | n/m | one-layout 0.51 | medium (edits project files) | 1 | low |
| live-check | 80 / 410, 38 | trigger yes; 2 eval; rate n/m | n/m | verify 0.32 | high | 2 | low |
| mode | 80 / 1.1k, 62 | trigger yes; 0 eval; rate n/m | n/m | refactor-mode 0.42 | slash-only already | 2 | already a script |
| one-layout | 120 / 740, 56 | trigger yes; 0 eval; rate n/m | n/m | layout-shift 0.51 | medium (edits project files) | 1 | low |
| performance | 80 / 960, 94 | trigger yes; 3 eval; rate n/m | n/m | - | medium (edits project files) | 2 | low |
| playwright-best-practices | 80 / 6.1k, 303 | trigger yes; 1 eval; rate n/m | n/m | - | medium (edits project files) | 3 | low |
| refactor-mode | 60 / 1.7k, 105 | trigger yes; 1 eval; rate n/m | n/m | mode 0.42 | slash-only already | 2 | mid |
| refactor | 70 / 810, 62 | trigger yes; 3 eval; rate n/m | n/m | refactor-mode 0.33 | medium (edits project files) | 2 | low |
| review | 80 / 910, 83 | trigger yes; 4 eval; rate n/m | n/m | - | low (reads or runs checks) | 2 | low |
| setup | 80 / 7.3k, 317 | trigger no; 1 eval; rate n/m | n/m | - | slash-only already | 16 | mid |
| sync-main | 80 / 510, 49 | trigger yes; 3 eval; rate n/m | n/m | commit-push 0.49 | low (reads or runs checks) | 2 | high |
| task | 80 / 820, 68 | trigger yes; 2 eval; rate n/m | n/m | commit-push 0.39 | high | 3 | low |
| ui-ux-pro-max | 80 / 3.9k, 219 | trigger yes; 1 eval; rate n/m | n/m | frontend-design 0.30 | low (reads or runs checks) | 1 | low |
| upgrade-mode | 80 / 1.0k, 63 | trigger yes; 0 eval; rate n/m | n/m | mode 0.30 | slash-only already | 1 | mid |
| verify | 80 / 670, 64 | trigger yes; 2 eval; rate n/m | n/m | live-check 0.32 | low (reads or runs checks) | 1 | mid |
| web-create-feature | 80 / 1.2k, 102 | trigger yes; 2 eval; rate n/m | n/m | web-create-route 0.56 | medium (edits project files) | 2 | low |
| web-create-route | 80 / 950, 93 | trigger yes; 2 eval; rate n/m | n/m | web-create-feature 0.56 | medium (edits project files) | 2 | low |
| web-seo-page | 80 / 1.1k, 101 | trigger yes; 2 eval; rate n/m | n/m | routing-seo rule 0.27 | medium (edits project files) | 2 | low |
| web-server-fn | 80 / 940, 85 | trigger yes; 2 eval; rate n/m | n/m | - | medium (edits project files) | 2 | low |

Risk legend (inference from section 2a): high = git, processes, the real browser or a new branch; medium = edits project files, which is the purpose of the skill; low = reads, reports or runs checks. Agents: 11 of 14 cannot write (frontend-dev, refactor-architect, test-engineer can).

### 4b. Classification (HYPOTHESIS to test, with the reason)

Decision tree from the report, in order: a mechanical rule that must hold becomes a hook or script; guidance tied to files becomes a path-scoped rule; a user-invoked workflow with side effects becomes slash-only; duplicated procedure merges; a lookup-table skill becomes a reference file; near-zero value after two audits is deleted. **No skill meets the delete bar**: that needs a value delta and real use, both *not measured*.

| Skill | Hypothesis | Reason |
|---|---|---|
| backend-request | keep (slash-only maybe) | Writes one doc; no overlap found. |
| commit-push | keep + slash-only | Git side effects. Body already demands a fresh yes. Collides with the owner's personal global `commit-push` (inference from this session's skill list). |
| create-component | keep | Distinct topic; low overlap (0.28 with figma-match, which it hands to). |
| create-form | keep | dash-create-crud and settings-form delegate to it: layered, not duplicated. |
| create-hook | keep | Distinct topic; has eval cases. |
| create-store | keep | Distinct topic; has eval cases. |
| dash-create-crud | keep (test: rule) | 49% of its words also sit in the path-scoped `forms-crud.md` rule: test whether the rule alone gives the same result. |
| dash-create-detail | keep | Unique; no rule covers detail pages. |
| dash-create-filter-bar | keep | Unique topic, 29% overlap with the URL-state rule only. |
| dash-create-route | keep | Largest dash skill (137 lines, 408 ref lines); guards and sidebar are judgment work. |
| dash-create-settings-form | keep | Unique; delegates to create-form. |
| dash-create-table | keep (test: rule) | 44% word overlap with `data-tables.md` rule; the 653 reference lines are the real value. |
| dev | script + slash-only | Mostly mechanical (check port, start, wait, stop); a script could do it. It can stop a process. |
| figma-match | keep | Needs Figma MCP; unique. |
| frontend-design | keep + slash-only | Third party (Anthropic), already "only when asked"; listing saving only. |
| layout-shift | keep (absorbs one-layout) | Target of the merge. |
| live-check | keep + slash-only | Acts in the real logged-in Chrome; judgment work. |
| mode | keep | Already slash-only and script-backed. |
| one-layout | merge into layout-shift | 51% word overlap, they point at each other, same profile; its description (446 chars) is the longest. |
| performance | keep (decide vs Vercel) | references/react-rules.md is condensed from Vercel's skill: if the owner keeps `vercel-react-best-practices` globally the two compete. |
| playwright-best-practices | keep (test: paths) | Third party, 59 files. Test whether a `paths:` limit keeps it out of non-test work. |
| refactor-mode | keep | Slash-only; owns audit and phased plan. Shares the on/off preamble with mode and upgrade-mode. |
| refactor | keep | Principles and smells; not a duplicate of refactor-mode (33% overlap). |
| review | keep (test vs built-in) | Two axes (Standards, Spec) and project rules; built-in /code-review does not know them (inference). Run audit-review-* cases. |
| setup | keep | Slash-only, the entry point; the most-changed skill (16 commits). |
| sync-main | script (read part), keep | Read-only status is plain git; rebase only on request. A script could print the status. |
| task | keep + slash-only | Creates a branch and edits; collides with the owner's global `start-task` (inference). |
| ui-ux-pro-max | keep + slash-only | Third party, 70 files, 3.4 MB; body already says use only when asked for ideas. |
| upgrade-mode | keep | Slash-only; owns upgrade phases. |
| verify | keep | record-gate.sh and commit-gate.sh point at it. |
| web-create-feature | keep (absorbs web-create-route?) | 56% overlap with web-create-route; weak merge candidate. |
| web-create-route | merge into web-create-feature (weak) | See above; it also owns 404 and redirects, so test first. |
| web-seo-page | keep | Unique; seo-auditor agent points at it. |
| web-server-fn | keep | Unique; security-sensitive. |

No skill is proposed for "demote to reference file" on its own: the candidates (`one-layout`, `web-create-route`) become references of their merge target. Agents: keep all 14 (no evidence against any).

## 5. Token cost of the always-on listing and proposed savings

Base from `claude plugin details`: **3,624 tokens**. Per skill 60 to 120 (`one-layout` 120 and `layout-shift` 110 are the longest descriptions). The 34 skill rows sum to 2,750 and the 14 agent rows to 930; the tool rounds each row, hence 3,680 against 3,624.

| Change | Skills affected | Saving (tokens) | Certainty |
|---|---|--:|---|
| Slash-only for the strong list (section 6) | dev, live-check, task, commit-push, backend-request | up to 390 | upper bound: `details` still counts existing slash-only skills |
| Slash-only for third-party design skills | frontend-design, ui-ux-pro-max | up to 160 | same |
| `one-layout` into `layout-shift` | 2 to 1, merged description about 40 longer | about 80 net | estimate |
| `web-create-route` into `web-create-feature` | 2 to 1 | about 50 net | estimate, weak merge |
| One plugin per profile (shared, dashboard, website) | the other profile's skills | 440 to 480 per project | estimate; a breaking packaging change |
| Merge the four `create-*` | 4 to 1 | about 200 | estimate; **not recommended** |
| Path-scope `playwright-best-practices` | 1 | up to 80 | *unverified* that `paths:` hides the entry; check the skills doc first |

With the first three rows the listing falls from 3,624 to about 3,000 tokens; with the profile split as well, to about 2,500. Both stay above the roughly 2,000 tokens of a 200K window, so at that window size the profile split matters more than pruning. On-invoke costs are paid per use and are not in the table: `setup` about 7.3k, `playwright-best-practices` 6.1k, `ui-ux-pro-max` 3.9k.

## 6. Slash-only candidates (`disable-model-invocation: true`)

Already slash-only: `mode`, `refactor-mode`, `setup`, `upgrade-mode`.

| Skill | Why | Cost of the change | Rating |
|---|---|---|---|
| dev | can stop a process on a port (the body asks before `kill <pid>`) | the owner types `/wajiha-kit:dev`; Arabic "شغل السيرفر" would reach it only through the hook hint | strong |
| live-check | acts inside the real logged-in Chrome | none: its description already needs words like "live check" | strong |
| task | creates a branch, then edits code | loses "a ticket link starts a task" unless the hook hint is followed | strong |
| commit-push | git commit and push | the body already demands a fresh yes each time; a daily one-word trigger becomes a slash command | medium: owner's call |
| backend-request | writes `docs/backend-requests.md` | low | medium |
| frontend-design, ui-ux-pro-max | no side effect; listing saving only; both already say "only when asked" | low | listing only |
| sync-main | read-only except rebase on request | would hide a useful read-only status | **no** |
| dash-create-*, web-create-*, create-* | they write files, but that is their whole purpose and the model must start them | would break the main use | **no** |
| review, verify | read or run checks | would break the commit-gate hint | **no** |

Before applying: `skill-suggest.sh` (around line 47) already prints "user-only: tell the user to type /x" for the three mode skills, so only that case list needs extending; then run `bash plugins/wajiha-kit/scripts/test-hooks.sh`.

## 7. Deprecation plan

Facts: plugins have no deprecation state; the manifest `renames` map covers plugin names, not skill names (research report, from the docs; not re-verified here); renaming a skill changes its namespaced command `/wajiha-kit:<name>`. `CHANGELOG.md` has no `Breaking` heading so far (grep).

What a rename or delete touches (found by grep):
- `templates/dashboard|website|react/settings.json`: deny rules `Skill(wajiha-kit:<name>)` for the ten `dash-*`/`web-*` skills. Projects already set up keep the old name, so after a rename the deny rule silently stops working.
- `scripts/skill-triggers.tsv` and `skill-triggers-ar.txt` (`validate-repo.sh` fails on an unknown name).
- The README skill count (checked by `validate-repo.sh`), eval graders that match the name, other skills and agents that name it, `setup` text.

Plan for any skill that is merged or removed (`one-layout` first):
1. **Release N (minor):** add a `Breaking` heading to the CHANGELOG entry naming the old skill, its new home and the removal release. Keep the skill, put one line first in its body ("Deprecated: use `layout-shift`"), set `disable-model-invocation: true`, and move its content into the target as a reference file.
2. Same release: point the old name's trigger lines at the target, and add an eval case that the target fires on the old prompts.
3. **Alias period:** two releases or about 60 days (a heuristic from the report). `/wajiha-kit:setup` on an existing project should list stale deny rules.
4. **Release N+2 (`Breaking`):** delete the folder, trigger lines, README count and evals; bump `version` in `plugin.json` (a project gets updates only when that number changes).
5. A plain rename follows the same steps, with a stub skill that only points to the new name during the alias period.

## 8. Evals added, not run

`plugins/wajiha-kit/evals/audit/` has 16 cases (13 positive, 3 negative; the group name is `audit`, the folder names start with `audit-` as `validate-repo.sh` requires). Each runs 3 times with the `Skill` tool allowed. Positive cases use `tool_used: Skill` with `input_match` on the skill name, so a different skill such as the built-in `code-review` does not count. They cover: review (English and Arabic), refactor, verify, dev (Arabic), live-check, sync-main, task (ticket link), commit-push (Arabic "كومت بش"), figma-match, frontend-design, layout-shift and the create-form or dash-create-crud cluster. Negatives: explain `git rebase`, `useMemo` vs `useCallback`, write a commit message as text; each must call no skill. `bash scripts/validate-repo.sh` passes with them.

`scripts/eval.sh` runs only `dev` and `heldout`, so it does **not** run this group. Once logged in: `claude plugin eval plugins/wajiha-kit --case "audit-*" --no-publish --max-cost-usd 2` (48 agent runs; cost not estimated). Existing groups already cover most skills; this set adds the overlap prompts and Arabic.

## 9. Questions for the owner

1. Which of the 34 skills do you really use in a normal week? (Real use is the input I could not measure; `/skill-doctor` on the PC would show it.)
2. Slash-only: approve for `dev`, `live-check`, `task`? And for `commit-push` (you say "commit push" daily; the hook would then tell you to type `/wajiha-kit:commit-push`) and `backend-request`?
3. Merges: approve `one-layout` into `layout-shift`? Approve or reject `web-create-route` into `web-create-feature`? (Both follow the one-release deprecation in section 7.)
4. Keep the plugin's `performance` and `review` if you also keep the global `vercel-react-best-practices` and the built-in code review?
5. Is one plugin per profile (shared, dashboard, website) acceptable as a breaking change, so a project stops paying 440 to 480 tokens for the other profile? Or leave it as it is?
6. What context window do your sessions use (200K or 1M)? It decides whether the listing overflows at all.
7. Once you are logged in, may the next session run the 16 audit cases and `/context` to settle the open numbers?

## 10. Decisions applied on this branch

The owner delegated the seven questions in section 9; the conservative answer was taken for each. Sections 2 to 7 describe the state **before** these changes.

| # | Question | Decision |
|---|---|---|
| 1 | Which skills are really used | Unknown (real use not measured), so nothing is deleted and no skill is converted into a rule: no skill met the bar in section 4b |
| 2 | Slash-only | `dev`, `live-check`, `task`, `backend-request`, `frontend-design`, `ui-ux-pro-max` now have `disable-model-invocation: true`. `commit-push` stays model-invocable: a daily one-word trigger whose body already requires a fresh yes |
| 3 | Merges | `one-layout` is merged into `layout-shift` (content in `skills/layout-shift/references/one-layout.md`, triggers folded into the `layout-shift` lines). `one-layout` stays as a deprecated slash-only stub for the alias period. `web-create-route` is not merged (weak evidence) |
| 4 | `performance` and `review` | Both kept until the audit cases are run |
| 5 | One plugin per profile | Not done (breaking packaging change); the cost stays at 440 to 480 tokens per project |
| 6 | Context window | Unknown; no action |
| 7 | Run the audit cases and `/context` | Not possible without a login; still open |

Side changes: `skill-suggest.sh` now reads `disable-model-invocation` from each skill's frontmatter instead of a fixed list of three names. The `dev-fires-*` and `audit-*` eval cases of the six slash-only skills became `no-autofire` cases (the skill must not be called by the model); `audit-one-layout-merged` checks that the merged request reaches `layout-shift`. Other skills that say "run the `dev` skill" still work by reading its instructions, but the model cannot call it through the Skill tool (not tested). Removal of the `one-layout` stub follows the plan in section 7.

Known baseline artefact (not caused by this change): `scripts/test-hooks.sh` cannot finish on this Windows PC. `ln -s` in Git Bash makes a real copy of the folder (checked: `ls -ld` shows `d`, not `l`), and native symlinks are refused (`MSYS=winsymlinks:nativestrict` gives "Operation not permitted" without Developer Mode). Every fixture therefore copies the whole `node_modules`, the run exceeds 550 seconds, and the cleanup trap fails with `rm: cannot remove ... node_modules: Is a directory`. A junction would be fast but `rm -rf` on one risks deleting the real `node_modules`, so the script was not changed. Instead, `skill-suggest.sh` was checked by hand on the changed skills (`dev`, `layout-shift` in English and Arabic, `commit-push`) and `validate-repo.sh` passes. To run the full suite use macOS, Linux or Windows with Developer Mode on.
