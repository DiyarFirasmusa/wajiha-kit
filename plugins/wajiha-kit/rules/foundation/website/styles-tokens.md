---
paths:
  - 'src/shared/style/**'
  - 'src/shared/components/**'
  - 'src/features/**/*.tsx'
  - 'public/site.webmanifest'
  - '**/*.css'
---

# Styles and design tokens

- One hand-written token file: `src/shared/style/tokens.css` (colours in light and dark, the font stacks, radius,
  spacing, the type ramp). Nothing is generated. `styles.css` imports Tailwind, the font and the tokens, and holds the
  few global rules (focus ring, `surface-primary`, `icon-directional`, reduced motion).
- Use role-based utilities: `bg-bg`, `bg-surface`, `bg-surface-sunken`, `text-text`, `text-muted`, `text-primary`,
  `border-border`, `text-danger`, `bg-primary text-on-primary`, `p-gutter`, `py-section`, `shadow-card`. No hex or
  `rgb()` in components, no arbitrary pixel values for spacing, no inline `style=` (the CSP forbids inline styles in
  production).
- Changing a colour: edit its `light-dark(light, dark)` pair in `tokens.css` (one palette, no second copy of the dark
  values: `color-scheme: light dark` follows the system and `data-theme` forces a side). If it is `--primary` (light) or
  `--bg` (dark), update `themeColor` in `src/shared/config/site.config.ts` (`site.config.test.ts` fails when they drift), and
  keep text contrast at AA (4.5:1): `e2e/ui/a11y.spec.ts` runs axe in light and dark. `public/site.webmanifest` repeats
  both colours (`theme_color` is `SITE.themeColor.light`, `background_color` is `--bg` in light): `site.config.test.ts`
  fails when they drift.
- A coloured block that holds buttons or links uses the `surface-primary` utility, not `bg-primary`: it also sets
  `--focus`, so the focus ring stays visible inside it.
- Buttons and cards: the class constants in `src/shared/components/button-styles.ts` (`buttonPrimary`,
  `buttonSecondary`, `card`), joined with `cx`. Touch targets are at least `min-h-11`.
- Dark mode follows the system through CSS. The theme button sets `data-theme` and saves it; a small inline script in
  `__root.tsx` (with the request nonce) applies a saved choice before the first paint. `ThemeToggle` and
  `src/shared/utils/theme.ts` (`toggleTheme`, no store: the attribute is the state) own that: do not set
  `data-theme` anywhere else.
- Fonts are local: Cairo (variable) from `@fontsource-variable/cairo`, preloaded per language from `src/shared/style/fonts.ts` (`PRELOAD_FONTS`, read by `__root.tsx`);
  English uses the system font stack. No third-party fonts, CDNs or icon fonts (the CSP allows none). Icons are small
  inline SVG components in `src/shared/components/icons.tsx`.
- Images go through `Picture` with width and height (no layout shift: `e2e/ui/layout-shift.spec.ts` fails above CLS
  0.01). The covers are SVG, so article pages keep the default PNG share image.
- No library that injects `<style>` at runtime (the CSP is `style-src 'self'`). If you add one that does, look for the
  option that turns the injection off and move the few rules it needed into a CSS file; the e2e CSP check will show
  you if you missed one.
- An area stylesheet (the CSS of one page or one shared component, imported by that component) wraps its rules in
  `@layer components { ... }`. Unlayered CSS beats every Tailwind utility on the same element, so a `ps-4` next to
  the class would silently lose. A shared component (used by two features) keeps its CSS beside it in
  `src/shared/components/`, not in one page's stylesheet.
- A per-item value (a stagger index, a bar height, a progress width) cannot be a `style` attribute under
  `style-src 'self'`. In order of preference: a class per step (`:nth-child(n)` delays, or a fixed set of fraction
  classes `h-1/4`, `h-1/2` ...); a `data-*` attribute matched in CSS (`[data-step='3']`); or a CSS variable set from
  a ref in an effect (`element.style.setProperty('--h', value)`: the CSSOM is not an inline `style` attribute, so the
  CSP allows it, and nothing renders on the server without it, so give the CSS a default).
- `npm run check:css` catches left/right properties and utilities, `translateX`, `transform-origin` with left/right
  and `linear-gradient(90deg/270deg | to left/right)`, which do not mirror in RTL. Mirror them under `[dir='rtl']` and
  mark the line `physical-css-ok: why`.
- A shared component (used by two features) has its own stylesheet beside it (`src/shared/components/<name>.css`,
  imported by the component, rules inside `@layer components`): its keyframes never live in one page's CSS.
- Identity tokens go into the token file with the others, by role, never as hex in a component: an always-dark
  surface (`--console-bg`, `--console-text`, the same value in both themes: `light-dark(#111, #111)` or a plain
  value), small fixed sizes (`--size-dot`, `--size-marker` mapped to `--spacing-*` or `--size-*` utilities), and
  layout facts (`--header-h`, used by the sticky header and by `scroll-padding-top`). A new text/surface pair is
  added to the contrast test.
- Dark-first or light-first: set `SITE.defaultTheme` (`'system' | 'dark' | 'light'`) in `src/shared/config/site.config.ts`. The
  init script applies it before the first paint when the visitor has saved no choice; the tokens read `data-theme` as
  usual. Without JavaScript the device setting still decides.
- Every reset and element selector goes inside `@layer base`: unlayered CSS beats every utility, so
  `[data-x] a { color: inherit }` silently kills `text-*` on links.
- A control that shows text keeps that text in its accessible name (WCAG 2.5.3): add extra words as `sr-only` text inside
  it, not an `aria-label` that says something else. `aria-hidden` text inside the control still counts as visible.
- Status and brand text on each `-soft` tint is checked at 4.5:1 in both themes by a test, from setup and after every colour
  change, not only by axe on the pages that happen to show it.
