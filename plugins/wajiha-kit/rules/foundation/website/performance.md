---
paths:
  - 'src/routes/**'
  - 'src/shared/components/picture.tsx'
  - 'src/**/*.lazy.tsx'
  - 'vite.config.ts'
  - 'web-vitals.budgets.json'
  - 'scripts/check-bundle-size.mjs'
---

# Performance

- The first picture of a page (usually the LCP) is an `<img>` in the server HTML: never lazy, `fetchPriority="high"`,
  at most one or two per page. Everything below the first screen is `loading="lazy"`.
- Every picture has `width` and `height` (or an `aspect-*` box); a video that autoplays has a `poster`.
- Above-the-fold data comes from the route loader, never from a fetch after hydration.
- No third-party script by default (analytics, chat, maps, video). Ask first; then load it after hydration.
- A heavy library (chart, editor, 3D, spreadsheet, PDF, animation) lives in a `*.lazy.tsx` file reached only by
  `import()`. One static import anywhere else defeats the lazy load. Never `moment`, never all of `lodash`.
- Ask before adding a dependency and say its gzip size.
- Animate `transform` and `opacity` only. No `transition-all`, no `unload` listener.
- Say "faster" only with numbers before and after from `npm run check:bundle` and `npm run check:vitals`.
- Budgets live in `scripts/check-bundle-size.mjs` and `web-vitals.budgets.json`. Raise one only on purpose, in the
  commit that needs it, and say why.
- `npm run test` runs `scripts/perf-patterns.test.ts`, which fails on these mistakes.
