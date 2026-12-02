# Starter depth checks (opt-in)

None of these runs in `npm run check`, `check:full` or CI. None adds a dependency or changes a lockfile: the two
tools are installed when wanted, and the script prints the exact line when they are missing.

## Soak (dashboard only)

Repeats client-side navigation through the main routes in headless Chromium, collects garbage, and reads heap size, DOM
nodes and event listeners every few cycles. It fails (exit 1) when one of them keeps rising: a straight-line fit with a
slope over the limit and r2 of at least 0.7. Exit 2 means it could not measure (sign-in, a route that redirects, a full
page reload, a step over 60 s).

```sh
npm run dev
SOAK_PASSWORD=<any test value> npm run test:soak     # second terminal; the mock accepts any password
```

| Variable | Default |
|---|---|
| `SOAK_BASE_URL` | `http://localhost:3000` |
| `SOAK_ROUTES` | `/,/categories,/attributes,/units-of-measure,/suppliers,/warehouses` |
| `SOAK_CYCLES`, `SOAK_SAMPLE_EVERY`, `SOAK_WARMUP` | 50, 5, 3 |
| `SOAK_SETTLE_MS` | 400 |
| `SOAK_USERNAME`, `SOAK_PASSWORD` | `admin`, none (a test account only) |
| `SOAK_MAX_HEAP_PER_CYCLE` | 5120 bytes |
| `SOAK_STEP_TIMEOUT_MS` | 60000 |

The limits (0.5 node or listener per cycle, 5 KB of heap) are starting guesses from the performance research, to tune on
the project. The report is `test-results/soak/report.json`.

What it does not do: open dialogs, apply filters, scroll or export, so a leak behind those is not seen. A dev server
holds development-only memory, so the heap line is noisy there; judge nodes and listeners first, and use 300 or more
cycles before trusting the heap line.

## Mutation testing

`npm run test:mutation` changes the code of a few pure modules and checks that a test fails each time. `mutate` in
`stryker.config.json` lists them; `vitest.mutation.config.ts` lists their tests. Add a module to both. It fails under a
score of 50. Not for components.

## Type-aware lint

`npm run lint:types` runs oxlint with `--type-aware`, adding `no-floating-promises`, `no-misused-promises` and
`await-thenable` to the project's own rules (`oxlint.type-aware.config.ts`).
