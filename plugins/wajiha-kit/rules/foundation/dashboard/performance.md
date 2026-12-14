---
paths:
  - 'src/routes/**'
  - 'src/features/**/*.tsx'
  - 'src/shared/components/**'
  - 'vite.config.ts'
  - 'web-vitals.budgets.json'
  - 'src/components/**'
---

# Performance

- `check:vitals` fails on slow loading, layout shift, blocked time and frames over 50 ms while the page scrolls. It
  measures the signed-out page only: check a signed-in screen with a DevTools trace.
- A heavy library (chart, spreadsheet, PDF, editor) is loaded with `import()`, never in the first load.
- Animate `transform` and `opacity` only. No `transition-all`.
- Say "faster" only with numbers before and after.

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
