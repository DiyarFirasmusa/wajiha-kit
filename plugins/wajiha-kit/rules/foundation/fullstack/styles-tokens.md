---
paths:
  - 'src/shared/style/**'
  - 'scripts/generate-tokens.ts'
  - 'src/shared/components/ui/**'
  - 'src/shared/components/common/**'
  - '**/*.css'
  - 'src/style/**'
  - 'src/components/ui/**'
  - 'src/components/common/**'
---

# Styles and design tokens

- One token system for the site and the admin. The source is TypeScript in `src/shared/style/tokens/`
  (`presets/*.ts` colours in light and dark, `status.ts`, `foundation.ts` fonts, spacing, radius, type ramp).
  `src/shared/style/theme.css` and `preset.css` are generated: run `npm run tokens` after changing a token, never edit them.
  `tokens.test.ts` fails when they are out of date; `contrast.test.ts` fails on a colour pair under WCAG AA.
- One stylesheet (`src/shared/style/styles.css`) is loaded by every page. Component CSS (`button.css`, `input.css`,
  `select.css`, `pagination.css`, `actions.css`, `badge.css`) is imported there. Small components use Tailwind
  token utilities; add a CSS file only for what utilities cannot express.
- Use role-based names: `bg-background`, `bg-surface`, `text-text-primary`, `text-text-muted`, `border-stroke`,
  `bg-primary text-primary-foreground`, spacing like `p-card` and `gap-row`. No hex or `rgb()` in components, no
  arbitrary pixel values for spacing, no inline `style=` (the CSP forbids inline styles in production).
- Logical properties only (see the i18n-rtl rule). Dark mode follows the system through CSS, and the theme button
  sets `data-theme` before first paint (a script in `__root.tsx`, with the nonce).
- The focus ring and reduced motion are single global rules in `styles.css`: do not remove outlines in components.
- Base UI: the admin wraps its tree in `<CSPProvider disableStyleElements>` (`AdminRoot`) because Base UI would inject a
  `<style>` that `style-src 'self'` blocks; the two rules it needs live in `select.css`. No toast, tooltip or modal
  library that injects styles at runtime (the toaster is hand-written for that reason).
- Two button systems exist: the site uses the constants in `shared/components/common/button-styles.ts`; the admin and the shared
  primitives use `shared/components/ui/button.tsx` (`buttonVariants`). Today only the admin uses `shared/components/ui`, `table`, `dialog` and `fields` (the site never imports them and `check:bundle`
  fails if they reach a public page). If the site ever needs a primitive, move it down into `shared/components/common` first.
- Fonts are local (Cairo, preloaded for Arabic pages). Images get width and height. No third-party fonts or CDNs.
- A shared component (used by two features) has its own stylesheet beside it (`src/shared/style/<name>.css` or beside the component in `src/shared/components/common/`,
  imported by the component, rules inside `@layer components`): its keyframes never live in one page's CSS.
- Identity tokens go into the token file with the others, by role, never as hex in a component: an always-dark
  surface (`--console-bg`, `--console-text`, the same value in both themes: `light-dark(#111, #111)` or a plain
  value), small fixed sizes (`--size-dot`, `--size-marker` mapped to `--spacing-*` or `--size-*` utilities), and
  layout facts (`--header-h`, used by the sticky header and by `scroll-padding-top`). A new text/surface pair is
  added to the contrast test.
- Dark-first or light-first: set `SITE.defaultTheme` (`'system' | 'dark' | 'light'`) in `src/shared/config/site.config.ts`. The
  init script applies it before the first paint when the visitor has saved no choice.
- Every reset and element selector goes inside `@layer base`: unlayered CSS beats every utility, so
  `[data-x] a { color: inherit }` silently kills `text-*` on links.
- A control that shows text keeps that text in its accessible name (WCAG 2.5.3): add extra words as `sr-only` text inside
  it, not an `aria-label` that says something else. `aria-hidden` text inside the control still counts as visible.
