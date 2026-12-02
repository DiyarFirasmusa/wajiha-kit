# Re-audit on a model upgrade, and every quarter

The kit's text, activation and hooks were tuned against one model and one Claude Code version. Run this list when
either changes, and at least once a quarter. Write the answers into a dated note; compare with the last one. Nothing
here is changed from a single run.

Record first: date, Claude Code version (`claude --version`), model ids, kit version.

| # | Re-measure | How | Cost | Act when |
|---|---|---|---|---|
| 1 | Skill and agent listing size | `claude plugin details wajiha-kit`; `/context` and `/doctor` in a session on the PC | free | always-on tokens grew, or descriptions are cut from the list |
| 2 | Skill use and never-fired skills | `/skill-doctor -p` on the PC (not over Remote Control) | free | a skill was never used in 60 to 90 days: follow `docs/SKILL-AUDIT.md` |
| 3 | Activation evals | `bash scripts/eval.sh dev`, then `bash scripts/eval.sh compare` against the saved baseline; the cases in `evals/audit` too | API | a case that passed now fails in 2 of 3 runs |
| 4 | Heldout evals | `bash scripts/eval.sh heldout`, only after the dev changes are final | API | the score is below the last release's |
| 5 | Reminder text and gates | `docs/AB-EVAL.md`: plan first, then run with a cost ceiling | API | the interval shows no difference: consider removing the text |
| 6 | Hooks still run | `bash plugins/wajiha-kit/scripts/test-hooks.sh` and `bash scripts/test-file-allowlist.sh` | free | any failure |
| 7 | Hooks fire inside Claude Code | in a scratch project ask for each: a push to `main`, a read of `.env`, an edit of a lockfile, a fetch of a metadata address. Each must be refused | cents | one goes through |
| 8 | Hook contract | read the hooks page of the docs for new events, tools that write files, and changed output fields; compare with the matchers in `hooks.json` | free | a new write or shell tool is not matched |
| 9 | Context limits | the 10,000 character hook context cap and the skill listing budget | free | a documented limit changed |
| 10 | Sandbox settings | the three checks in `skills/setup/references/wsl2-sandbox.md`, and whether native Windows has a sandbox now | free | a check succeeds that must fail |
| 11 | File allowlist pilot | count right and false hits in the projects' `.claude/state/file-allowlist.log` | free | decide: keep in warn, move to block, or remove |
| 12 | Starter depth checks | in a fresh copy of each starter: `npm run test:mutation`, `npm run lint:types`, and `npm run test:soak` (dashboard) | free | a pinned tool no longer installs, or the score fell |

Quarterly dates to keep: first week of January, April, July and October.
