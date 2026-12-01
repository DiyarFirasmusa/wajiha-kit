---
name: layout-shift
description: Find and fix anything on a page that jumps, resizes or moves when it should not - a header that changes shape on scroll, content pushed down by late images, fonts, banners or skeletons, a scrollbar that shifts the page, a logo or sidebar that sits at another edge on another page. Use for layout shift, CLS, jumping layout, visual stability, "the header changes", "the page moves", "not smooth", "قفز التخطيط", "الهدر يتغير شكله". Also for keeping a whole website on one layout (one header, footer, container width and edge for every page type), for "one layout", "same max-w", "الموقع كله لياوت وحده".
---

# Layout shift

Values written `<name>` below (`<defaultBranch>`, `<devPort>`, `<githubRepo>`, `<liveHost>`, `<uatHost>`, …) are this project's: read them from `.claude/wajiha-kit.json` (`liveHosts[0]` for `<liveHost>`), else from `CLAUDE.md`.

A shift is a visible box that changes its position or size between two frames without the user asking for it.
Two kinds, and both count: the one the browser scores (CLS, budget under 0.1) and the one the browser does not
score but the user sees (the header that changes shape on scroll, the logo that sits at another edge on the next
page, a menu that slides when the page loads). Fix both.

## Rules

1. **A fixed or sticky bar never changes its box.** Scrolling may change its colour, background, blur, shadow and
   border colour. It must not change `height`, `padding`, `inset`, `margin`, `width`, `border-radius`, `top`, or the
   size of its logo and links. A "floating bar" that lifts and shrinks on scroll is a jump, not a transition.
2. **The same part sits at the same place on every page.** Header, logo, footer and the page's side edges use the
   one `--edge` token (see `references/one-layout.md`). A page may not give the logo its own padding to line it up with its own
   sidebar.
3. **Reserve the space before the thing arrives.** Images and video: `width` and `height` (or `aspect-ratio`).
   Embeds, banners, cookie notices: a fixed `min-height` box. Lists loading from the API: a skeleton with the rows'
   real height. Never push content down after first paint: overlay it (a fixed toast) or reserve its room.
4. **Fonts do not move text.** `font-display: swap` plus a metric-matched fallback (`size-adjust`,
   `ascent-override` in the fallback's `@font-face`); preload only the first-paint font file.
5. **The scrollbar does not move the page.** `scrollbar-gutter: stable` on `html`, so a page that gets long does
   not shift every centred box by the scrollbar width.
6. **Animate only `transform` and `opacity`** (and colour). Animating `height`, `top`, `left`, `margin` or `width`
   is a layout change on every frame. An expanding panel: `grid-template-rows: 0fr → 1fr`, or a `transform`.
7. **Client-only state does not change the first paint's layout.** Theme, language, "is logged in", a viewport size
   read in `useEffect`: render the server's answer first with the same box sizes, or hide with `visibility` or
   `opacity`, never `display` or a component of another size.
8. **A route change keeps the frame.** Header, sidebar and footer are one component in a layout route, so they stay
   mounted. Only `main` changes, with a view transition (`defaultViewTransition: true`) or a short fade.

## Find it

Measure, do not guess. Do the first three on every page type (home, a content page, a form or table page), at 1440
and at 390 wide, in every language (RTL changes where things sit).

1. **Score:** inject a `PerformanceObserver` for `layout-shift` before the page loads and read the sum of entries
   whose `hadRecentInput` is false. The offenders are the entries' `sources[].node`.
   ```js
   await page.addInitScript(() => {
     window.__cls = 0;
     new PerformanceObserver((list) => {
       for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
     }).observe({ type: 'layout-shift', buffered: true });
   });
   ```
2. **Geometry on scroll:** read `getBoundingClientRect()` of the header, the logo, the nav links and the footer at
   scroll 0 and after `window.scrollTo(0, 400)`. Every x, width and height must be equal.
3. **Geometry across pages:** read the same rects on two different pages. The logo's x, the header's height and the
   content's side edges must be equal.
4. **Throttle:** CPU 4x and Slow 4G, reload, and look (a screenshot every 100 ms) for anything that moves after
   first paint.
5. **Search the CSS** for the usual causes: `grep -rnE 'is-scrolled|scrolled|sticky|position: fixed' src`, then read
   what the scrolled state changes. Also `grep -rnE 'body:has|data-page' src`: a page restyling the shared header.

## Fix it

For each offender: name the node, say which rule above it breaks, change the smallest thing (usually remove a size
change from the scrolled state, or give the box a reserved size), and measure again. Do not hide a shift with
`overflow: hidden` or `contain` on the whole page.

Keep it fixed with a test: the website starter has `e2e/ui/layout-shift.spec.ts` (the score) and
`e2e/ui/steady-frame.spec.ts` (the header's box on scroll, the logo's place on every page).

## One layout for the whole site

When pages of different types do not share the header, width, edge or logo position, follow
`references/one-layout.md` (one shell, one width token, one header, and the check that compares the boxes on every page).

## Report

The page type, width and language checked; CLS before and after; the node each shift came from and the rule it
broke; what you changed; the test that now guards it.
