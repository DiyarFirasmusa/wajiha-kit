---
paths:
  - "**/src/**/*.{jsx,tsx,css,scss,sass,less}"
  - "app/**/*.{jsx,tsx,css,scss,sass,less}"
  - "{components,pages}/**/*.{jsx,tsx,css,scss,sass,less}"
---

# Styles

> **Plain CSS** (`stack.styling` is not Tailwind): the same principles with custom-property tokens, logical properties
> (`margin-inline-start`, `padding-inline`), `[dir='rtl']` for the few mirrored things and a `prefers-color-scheme` dark token
> set. The Tailwind utilities below are examples of the intent, not required syntax.

The project's own styling system wins. The kit's example: Tailwind CSS v4 with design tokens (mirrored from the Figma file when there
is one). The tokens, dark overrides and the few component classes live in the
theme CSS file named in `project.md`. Every visual change is checked in
**each theme** and **each language** the project has, on **phone and desktop**.

## Colour: semantic tokens only

Use the semantic utilities the theme defines (background, surface, text,
icon, border, action, status, overlay). They re-point under the dark theme,
so a component written with them needs no `dark:` variant.

- Never hardcode hex or `rgb()` in JSX. A value missing from the tokens is
  added to the theme file (primitive + semantic + dark override), not
  inlined. Older code with hex values: replace them when you touch it.
- Primitives (the raw palette behind the tokens) only when no semantic token fits.
- Muted / tertiary text is for placeholders and meta only. Body copy uses the
  primary / secondary text tokens and must reach 4.5:1 in both themes.
- One primary call to action per surface, styled with the action tokens.

## Typography

- The project's font (self-hosted, `font-display: swap`), with an Arabic face
  that is as readable as the Latin one.
- Keep to the existing size steps rather than inventing new ones; when the
  design gives pixel sizes, map them to those steps. Weights: `font-medium`,
  `font-semibold`, `font-bold`. Where the project's type utilities set size, line height and weight together
  (a type ramp such as `text-b2`), use them alone: no `font-*` or `tracking-*` on top.
- No positive letter-spacing on Arabic (`[&:lang(ar)]:tracking-normal` where Latin is tracked) and no tight line
  height: it clips the marks. Western digits with `tabular-nums` for prices, counters, table numbers and OTP.

## Layout and responsive

- **Mobile first.** Write the phone layout unprefixed, widen with
  `sm:` / `md:` / `lg:`. No horizontal page scroll at 360px (a wide table
  scrolls inside its own container). Touch targets ≥ 44px.
- Logical properties only (`ps-` / `pe-` / `ms-` / `me-`, and for positions `inset-s-` / `inset-e-` on Tailwind 4.2+,
  `start-` / `end-` on older); see `.claude/rules/rtl.md`.
- Full height is `min-h-dvh`, never `100vh` (`svh` for a hero that must not resize). A component in panes or cards
  answers to its container (`@container` + `@md:`), not the viewport.
- A feature newer than the browser floor (`project.md`) is progressive enhancement only.
- Use the radii and shadows the design system already uses. Delineate with a
  subtle border before reaching for a shadow; shadows stay light.

## Tailwind v4 names

On v4 a v3 habit compiles to nothing or to something else:

- Scales moved: v3 `shadow-sm` → `shadow-xs`, `shadow` → `shadow-sm` (also `blur`, `rounded`); `ring` is 1px (`ring-3`).
- Borders default to `currentColor`. `outline-none` removes; `outline-hidden` hides and keeps forced colours.
- `bg-opacity-50` is gone (`bg-black/50`); variables `bg-(--x)`; important last (`flex!`); `hover:` needs a hover device.
- Prefer `bg-linear-to-*`, `shrink-*`, from 4.2 `inset-s-*` (`start-*` still works, deprecated), and from 4.3
  `scrollbar-gutter-stable` where a scrollbar shifts the layout.

## Component classes

The theme file may hold a few `@layer components` classes or `@utility`
rules for pieces whose geometry is shared or animated. Reuse them; add a new
one only when two places share non-trivial geometry or keyframes. Repeated
component styling goes where the project keeps it (the UI kit's variants, `cva`,
or one CSS file per component family such as `button.css`); one-off layout stays
in utilities.

- Every reset and element selector goes inside `@layer base`: unlayered CSS beats every utility, so
  `[data-x] a { color: inherit }` silently kills `text-*` on links.
- A control that shows text keeps that text in its accessible name (WCAG 2.5.3): add extra words as `sr-only` text inside
  it, not an `aria-label` that says something else. `aria-hidden` text inside the control still counts as visible.
- Status and brand text on each `-soft` tint is checked at 4.5:1 in both themes by a test, from setup and after every colour
  change, not only by axe on the pages that happen to show it.

## Icons and images

- One icon family (as `project.md` names, e.g. `lucide-react`). Decorative
  icons get `aria-hidden="true"`; icon-only buttons get an `aria-label`.
  Directional icons mirror with `rtl:-scale-x-100`.
- Images: `width` / `height` (or an `aspect-*` box) to avoid layout shift,
  `loading="lazy"` below the fold, `alt` always.

## Motion

Short (150–300ms, from the project's duration tokens when it has them), purposeful,
`transition-colors` / `transition-transform`. Respect reduced motion for anything that
moves more than a few pixels: the project's one global rule where it has one (no
per-component copy), else `motion-reduce:`. The same for focus: one global focus ring,
never an outline removed in a component.

## No layout shift

The user checks every screen on a phone and rejects any jump. Reserve space
before content arrives: skeletons with the final size, images with
`width`/`height` or `aspect-*`, fixed-height rows for async values (prices,
counters, badges), `min-h-*` on panels that load. Animate `transform` and
`opacity`, never `width`, `height`, `top` or `margin`. Keep sibling spacing on
one scale (the same `gap-*` across a list, phone and desktop alike).

## Never

- Hex colours, inline `style={{}}` for static values, `!important`.
- Under a strict CSP (`style-src` without `'unsafe-inline'`, `security.md`): no `style=` at all in
  server-rendered markup, and no library that injects `<style>` at runtime (turn its injection off and move its few
  rules into a CSS file).
- Blanket descendant overrides (`[&_*]:text-[15px]`).
- `dark:` variants to patch a hardcoded colour — use the token.
- Physical `left` / `right` utilities for layout.

## Token names

One vocabulary, defined in `theme.css` (light + dark): `background`, `surface`, `surface-dim`, `foreground`, `muted`,
`border`, `input`, `ring`, `primary` / `primary-foreground` / `primary-soft`, and `success`, `warning`, `danger`,
`info` each with a `-soft` variant, `neutral-soft`, `overlay`. Utilities: `bg-surface`, `text-muted`,
`border-border`, `text-danger`… Components use these and need no `dark:` variant. A new colour is a new token, not a
hex in a component.

## Horizontal scrollers

Every carousel, rail or nav strip with `overflow-x-auto` is also `relative`: an
absolutely positioned child (a visually hidden label) escapes the clip of a
non-positioned scroller and widens the whole page silently. Playwright asserts
`document.documentElement.scrollWidth <= innerWidth` at 375px in both languages.
