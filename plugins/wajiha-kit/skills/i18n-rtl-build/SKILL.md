---
name: i18n-rtl-build
description: Deep check of Arabic and English support - formatter module and digit policy, plural forms, key parity, bidi isolation, icon mirroring, locale URLs and hreflang, RTL in tables, charts and exports. Slash-only, run it before a release or when a client reports wrong numbers, dates or direction.
disable-model-invocation: true
---

# i18n and RTL build review

1. Scan (read-only): `"${CLAUDE_PLUGIN_ROOT}/scripts/kit-audit.sh" i18n <app folder>`. The starters already fail the build
   on physical Tailwind classes (`check-logical-css`), so this scan covers the rest.
2. Read the rules: `"${CLAUDE_PLUGIN_ROOT}/scripts/kit-rules.sh" show i18n`, then `rtl` (and `i18n-rtl` for a website).
3. Check by reading:
   - One formatter module owns numbers, dates, currency and plurals. The client decides the digit policy (Latin or
     Arabic-Indic) and the calendar (Gregorian or Hijri); the code states it, it does not depend on the browser. Check
     what `ar` and `ar-IQ` resolve to on the target runtime: they can differ by ICU version.
   - Arabic has six plural forms; no `count === 1 ?` shortcuts. Every key exists in every shipped language.
   - IDs, phone numbers, emails and file names inside Arabic text are isolated (`dir="ltr"` or `<bdi>`).
   - Icons that show direction (back, next, chevrons) mirror; logos, play buttons and numbers do not.
   - Arabic font stack and line height are set; locale URLs have a canonical and hreflang pair (website).
   - Tables, charts, PDF and Excel exports follow the page direction; chart axes are checked, not just the legend.
4. Report: file and line, what the user sees wrong in each language, the smallest fix. Anything that needs a client
   decision (digits, calendar, copy) goes in a question list, not into code.
