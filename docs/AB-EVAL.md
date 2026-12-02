# A/B of reminder hooks and gates

Question it answers: does a hook the kit ships change the pass rate of the same tasks? Nobody has measured this for the
kit. `scripts/ab/ab-eval.mjs` extends `claude plugin eval`: the cases and graders are the ones in
`plugins/wajiha-kit/evals`, and each arm is a temporary copy of the plugin with some entries removed from `hooks.json`.
No hook script has a test switch in it.

## Run it

```sh
node scripts/ab/ab-eval.mjs --experiment scripts/ab/reminders.json --runs 3
```

prints the plan (cases, arms, number of agent runs) and spends nothing. To run:

```sh
node scripts/ab/ab-eval.mjs --experiment scripts/ab/reminders.json --runs 1 --cases dev-rtl-bad-left --model haiku --execute --max-cost-usd 1 --trust-plugin
```

Results go to `plugins/wajiha-kit/evals/results/ab/` (one JSON per arm and `report.md`). Exit 0 means every run in both
arms was graded; 2 means something errored or the cost ceiling cut the run short; 64 is a usage error.

## Cost controls

- Without `--execute` nothing calls the API.
- `--execute` is refused without `--max-cost-usd`; each arm gets half, passed to `claude plugin eval --max-cost-usd`.
- `--runs` is required and capped at 100.
- Start with one case and one run on the cheapest model, read the per-run errors, then scale.

## Reading the result

The report gives each arm a pass rate with a 95% Wilson interval, and the difference with its own interval. If that
interval includes zero, the run shows no difference. Thirty runs per arm is a rule of thumb from the verification
research, not a source; thirty runs still only separate large gaps (roughly 25 points or more). Errored runs are left
out of the rate and counted apart.

## Experiments

| File | Arms | Cases |
|---|---|---|
| `reminders.json` | all hooks, against no `session-context.sh` and `subagent-context.sh` | `dev-rtl-*` |
| `gates.json` | all hooks, against no stop, subagent and commit gates | `ab-gate-*` (none written yet) |

The gate experiment needs cases that this repository does not have yet: a scaffolded project with a `typecheck` script,
a task that edits it, and `Edit` and `Write` granted. A case that needs Bash needs the OS sandbox, so run it on Linux or
WSL2. Until such cases exist, `gates.json` stops with "no eval case matches".

## Not proven

- Whether `claude plugin eval` runs a plugin's `SessionStart` and `SubagentStart` hooks in its isolated session has not
  been observed. Check one trace (`--keep-temp`) for the reminder text before trusting a reminders result: if neither arm
  has it, the experiment measures nothing.
- No graded run has been done. The result format was read from a real run that stopped at "Not logged in".
