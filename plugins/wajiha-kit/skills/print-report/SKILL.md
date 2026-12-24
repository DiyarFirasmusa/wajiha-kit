---
name: print-report
description: Build or fix a printable page, report, certificate, receipt, official letter or PDF export (A4, Arabic RTL and English LTR) and check it as paper, with a real print preview, a PDF and a script that finds what is cut off or printed that should not be. Use for print, printable, PDF export, report, certificate, A4, "@media print", "page break", "طباعة", "تقرير", "شهادة", "وصل", "كتاب رسمي", "تصدير PDF", "يطلع مقطوع بالطباعة".
argument-hint: "[route ...]"
---

# Print report

Values written `<name>` below (`<devPort>`, `<uatHost>`, `<liveHost>`, …) are this project's: read them from `.claude/wajiha-kit.json` (`liveHosts[0]` for `<liveHost>`), else from `CLAUDE.md`.

Government and institutional screens end on paper: a report, a statement, a certificate, an official letter, a receipt. A page that looks right on screen is
often wrong on paper (a sidebar printed, a table cut at the edge, a heading alone at the bottom of a page, a dark background, Arabic text that flips). This skill
builds the print side of a page and checks the result as paper. Never on `<liveHost>`: use `<devPort>` or `<uatHost>`.

## 1. Look at what the project already does

- `.claude/patterns.md` (the `pattern-miner` skill) and a search for `print:`, `@media print` and `@page` show whether the project prints already, and how
  (Tailwind `print:` variants, a print stylesheet, a PDF made on the server). Copy that, never add a second way.
- The reference (Figma frame, image, sample document the user gave) is the page to match. Without one for a printed page, ask for a sample: a printed document has a fixed form.
- A document the backend renders as PDF is not this skill's job: the front end only shows or downloads it. Say so and stop.

## 2. Build it

- One print view per document, a real route or a section of the page, not a copy of the screen. Hide what is screen-only: navigation, sidebar, filters, buttons,
  toasts, dialogs, pagination controls (`print:hidden`, or `@media print { … { display: none } }`).
- Page: `@page { size: A4; margin: 15mm 12mm; }`. Print on white with dark text; background colours are dropped by many printers, so meaning must not depend on one
  (a status is its text, not only its colour). Use `print-color-adjust: exact` only where a coloured band is part of the official form.
- Direction: the document follows the language of the report (`dir` on the root of the document). Numbers, dates, IBANs, file numbers and phone numbers that must
  read left to right sit in an element with `dir="ltr"` (the `i18n-rtl-build` skill has the rules). One digit style per document, the project's.
- Tables: `thead { display: table-header-group }` (the heading repeats on each page), `tr { break-inside: avoid }`, a total row that stays with its table, a column
  width that adds up to the page: no fixed pixel widths wider than 700 px (A4 portrait leaves 703 px between 12mm margins).
- Breaks: `h1, h2, h3 { break-after: avoid }`, a signature block or stamp area `break-inside: avoid`, `break-before: page` for each new section that starts a page.
- Header and footer of the document (the ministry or client name, the report title, the date, page numbers) belong to the document: a repeating header in a table
  header or `position: fixed` block, never a hard-coded page number.
- Fonts: the same web font as the screen, loaded before printing (`document.fonts.ready`); an Arabic font that is missing prints as boxes.
- A print button calls `window.print()` on the print view only; it is hidden in print and has a label in each language.

## 3. Check it as paper

```
node "${CLAUDE_PLUGIN_ROOT}/skills/print-report/references/print-check.mjs" <outDir> <url> [<url> ...]
```

It needs Playwright (the project's own; set `CHROME_PATH` for an installed Chrome). It opens each page on A4 with the print media, with the browser in Arabic and in English
(a language in the address needs one address per language), measures at the width between the margins of the page's `@page` rule (portrait or landscape), writes a PDF and a full-page screenshot of each into `<outDir>`, and prints one entry per problem (the languages it appears in under `on`):

- errors: `wider-than-page`, `table-cut-off`, `image-cut-off`, `broken-image`, `load-failed`; exit code 1 means at least one error.
- warnings: `screen-only-element` (a nav, button or dialog is printed), `row-can-split`, `header-not-repeated`, `heading-alone-at-page-end`, `dark-background`, `mixed-digits`,
  `language-not-shown` (no page came up in that language, so it is not checked).

Then open the PDF yourself (the screenshot, or the PDF in the browser): page count is what the user expects, the first page matches the sample, Arabic is joined and runs
right to left, numbers read correctly, nothing is cut at the edge, the last page is not empty. A warning is a judgement: fix it unless the document needs it (a printed
status colour band is on purpose), and say which you left.

## 4. Report

What was built (route, files), the PDF and screenshot paths, the script's last output, the warnings left and why, and what was not checked (a long document with real data
that the mocks do not have, a printer, a paper size other than A4). Give the PDF to the user as the proof (`update-pdf` for the changed screens).
