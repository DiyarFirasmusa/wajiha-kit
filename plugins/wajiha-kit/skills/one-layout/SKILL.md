---
name: one-layout
description: Keep a whole website on ONE layout - one shell (header, main, footer), one container width and edge token, one logo position - so no page has its own frame or its own padding. Use when building or reviewing a website with several page types (home, docs, blog, forms), when header, footer and sections do not share the same width, when a page type looks like another site, or for "layout auto", "one layout", "same max-w", "الموقع كله لياوت وحده".
---

# One layout

Values written `<name>` below (`<defaultBranch>`, `<devPort>`, `<githubRepo>`, `<liveHost>`, `<uatHost>`, …) are this project's: read them from `.claude/wajiha-kit.json` (`liveHosts[0]` for `<liveHost>`), else from `CLAUDE.md`.

A site is one layout with different content, not several layouts glued together. A visitor who goes from the home
page to a docs page must feel the same room: same header, same logo place, same side edges, same footer.

## The shape

```text
routes/$locale.tsx          the ONE layout route: ground, header, <main><Outlet/></main>, footer
  index.tsx                 home: content only
  docs/…                    docs: content only (its side menu lives inside <main>, not in the header)
  blog/…, forms, 404        content only
```

- The layout route is written once. Page routes never render their own header, footer, a wrapper `div` with a width,
  or `min-h-screen`.
- The shell does not know which page it holds. A page's own look is a class on that page's root inside `<main>`,
  never a `body:has(...)` or `[data-page=…]` rule that restyles the header or footer.

## One width, one edge

- One token for the side edge (`--edge`) and one for the content's maximum width (for example `--max`), defined once
  in `tokens.css`. Header, every section, footer and the page's own content use them: `padding-inline: var(--edge)`
  on a full-bleed bar, `max-inline-size: var(--max); margin-inline: auto` on a centred block.
- A section may have a full-bleed background, but its text starts at the same edge as the header's logo.
- No page sets its own side padding to line a part up with something on that page (a docs header padded to sit above
  the side menu is exactly this). Fix the part, not the header.
- No `max-w-*`, `px-*` or fixed width on the header, footer or a section's inner wrapper outside these tokens.
  Run `grep -rnE 'max-w-|max-inline-size|padding-inline' src` and justify every hit that is not the token.

## One header

- Same height (`--bar`), same logo box, same links on every page. On scroll the header changes only its colour (see
  `layout-shift`). A page type may add or hide a link (the docs search), never move the logo.
- A page that needs a side menu puts it inside `main`, in a grid that starts at the same `--edge`.

## Check

1. Open the home page and two other page types at 1440 and 390 wide, in every language. Read
   `getBoundingClientRect()` of the logo, the header, the first section's text and the footer's text: x and widths
   match on every page.
2. Scroll 400px: the header's box is unchanged.
3. `grep -rnE 'body:has|data-page|:root\[data-' src` shows no rule that changes the header or footer for one page.
4. The e2e `e2e/ui/steady-frame.spec.ts` of the website starter compares those boxes; keep it passing.

## Report

The tokens and where they are defined, the pages compared, any part that did not match and how it was fixed, and
the e2e that guards it.
