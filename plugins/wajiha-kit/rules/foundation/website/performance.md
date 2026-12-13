---
paths:
  - 'src/routes/**'
  - 'src/features/**/*.tsx'
  - 'src/shared/components/**'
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
- `check:vitals` fails on slow loading, layout shift, blocked time and frames over 50 ms while the page scrolls.
  Fix the page; do not raise the limit.
- Say "faster" only with numbers before and after from `npm run check:bundle` and `npm run check:vitals`.
- Budgets live in `scripts/check-bundle-size.mjs` and `web-vitals.budgets.json`. Raise one only on purpose, in the
  commit that needs it, and say why.
- `npm run test` runs `scripts/perf-patterns.test.ts`, which fails on some of these mistakes.

## Motion and canvas

- Measure animation with a DevTools Performance trace: the same page and scroll before and after, CPU slowed 4x, one
  tab open. Compare busy time on the main thread and GPU, not frames per second.
- One `requestAnimationFrame` loop drives the motion, not one per effect and never `setInterval`. It draws nothing when
  nothing changed.
- In a frame, read layout values first and write styles after. No new objects or arrays per frame.
- Every canvas caps its pixel ratio (`Math.min(devicePixelRatio, 2)`, lower on large screens).
- What is off screen is paused (`IntersectionObserver`): animations, loops and videos. One video plays at a time.
- `filter: blur` and `backdrop-filter` go on a few elements, never on many moving ones.
- When dozens of things move at once, draw them on one canvas instead of one element each, with a fallback.

## Images, response, visitors

- A photo is WebP or AVIF, with `srcset` and `sizes` so a phone does not download the desktop file.
- A tap or click shows something at once; heavy work in a handler waits for the next frame (keep the response under
  200 ms).
- The speed checks run on one machine and are not real visitors. To measure real ones, ask the owner where the numbers
  go, then send them with the `web-vitals` library.
- Keep "back" instant: no `unload` listener and no `Cache-Control: no-store` on an ordinary page.
- A long page skips far-down sections with `content-visibility: auto` and a `contain-intrinsic-size`; check that
  nothing jumps.
