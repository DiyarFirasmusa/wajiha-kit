# Wajiha Kit website

The public site of the plugin: Astro (static), English at `/` and Arabic at `/ar/`. Live at https://www.wajihakit.com.
It is not part of the plugin and is not installed into projects.

```bash
cd site
npm ci
npm run dev        # http://localhost:4321/
npm run check      # types (must stay at 0 errors)
npm run build      # site/dist
npm run og         # share images, after a build (needs Chrome)
```

Building needs `bash`, `git` and `jq`: the safety-check demo runs the plugin's real `guard-bash.sh` and prints what it
answers.

## Deploy (Vercel)

Vercel project `wajiha-kit`, connected to `main`: a push publishes. `wajihakit.com` redirects to `www.wajihakit.com`.

Import the repository with **Root Directory** set to `site`, and keep "Include source files outside of the Root Directory"
on: the build reads `../plugins` and `../examples`. `vercel.json` holds the rest. Canonical links use
`https://www.wajihakit.com` (or `SITE_URL` when it is set); only `npm run dev` uses `http://localhost:4321`.

## How it stays true to the plugin

- Counts, version, rule files and hook events are read from `../plugins/wajiha-kit` at build time.
- The build fails when the plugin has a skill, agent, rule file, hook event or example project with no copy here (or the
  reverse). What to add, in both languages:

  | Added to the plugin | Add here |
  | ------------------- | -------- |
  | a skill | one line in `src/content/catalogue.ts`, its page in `src/content/guide/skills/<group>.ts`, why and when in `src/content/guide/purpose.ts` |
  | an agent | one line in `src/content/catalogue.ts`, its page in `src/content/guide/agents.ts`, why and when in `src/content/guide/purpose.ts` |
  | a rule file | `src/content/guide/rules.ts` and `purpose.ts` (a new folder also needs a name in `src/content/*-details.ts`) |
  | a hook event | `src/content/*-details.ts` and `src/content/guide/checks.ts` and `purpose.ts` |
  | an example project | `src/content/guide/examples.ts` |

- Prose claims are written by hand. Review them when the plugin's behaviour changes: the pages say what the kit does
  today (for example "known risky commands", "updates are off after setup"), and the setup questions say the setup is
  being updated until the next version ships.

## Words

Every sentence is a pair: `t('English', 'العربية')` in `src/content/**`. Rules for the words: plain language for people
who build with AI and for backend developers, one name per thing (kit, specialist, safety check, reviewer, backend), no
prices, and the only person named is Diyar Firas with his GitHub link. A Latin word inside Arabic text is wrapped in the
isolate marks `⁦ … ⁩`. Arabic is Modern Standard Arabic.

## Pages

`src/pages/[...path].astro` builds every route in both languages from `src/lib/routes.ts`: the home page, the topic
pages (`src/content/guide/pages.ts`), and one page per skill, agent, rule file and hook event. The topic pages are
components in `src/components/pages/`. A new topic page is an entry in `PAGES`, a place in `SECTIONS` and a component in
`BODIES` (the rights, privacy and terms pages share `Legal.astro` and live in `src/content/guide/legal.ts`).

Each skill, agent, rule and check says why it exists and when it applies (`src/content/guide/purpose.ts`), then shows
the plugin's own file in full, read at build time (`src/content.config.ts`, `src/lib/reference.ts`).

## The home page

`src/components/Home.astro` puts the parts in order. Each part carries its mark `n/of` (`home9/SectionMark.astro`), and
the header names the same parts with the same numbers (`places` in `src/components/Header.astro`): when a part is added,
moved or removed, change the three together.

| n | Part | Component | What it shows |
| - | ---- | --------- | ------------- |
| – | `#intro` | `home9/Hero.astro` | the title, and the opening console playing a first run (`client/life.ts`) |
| 1 | `#builds` | `home9/Builds.astro` | three tabs (site, dashboard, both); the words and four cards with small pictures beside a console, both ending level |
| 2 | `#why` | `home9/Compare.astro` | the same request twice: Claude alone (its console says Claude) and with the kit, marked from a lane between them |
| 3 | `#foundation` | `home9/Foundation.astro` | four developer panes (package.json, `src`, the terminal, the headers) that keep working while on screen |
| 4 | `#example` | `home9/Example.astro` | six steps in two rows of Wajiha consoles, joined by one line that draws with the scroll (`client/road.ts`) |
| 5 | `#install` | `home9/GetIt.astro` | the two steps to start, the message to copy |

The house look, kept the same in every part:

- **One window.** Every picture is a Wajiha console (`home9/Console.astro`: the `WjHead` strip with the kit's mark,
  `my-shop / main` and its state, your message, the changes strip, the reply box `WjBox`). The broken side of the
  comparison is the only console that is Claude's alone.
- **Two sides.** Words on the reading side, the console on the other, and the two end at the same height.
- **Orange only on buttons.** Turquoise marks what is done or lit; red only marks what is broken.
- **No empty room in a box.** A pane fills its card; a card stretches to its row.
- **Alive only on screen.** Loops start when their part is seen (`data-alive`), and nothing moves for a visitor who
  asked for less motion.
- **Floating cards only on a console's edge**, never over the conversation or the words.
- The ground is the grid of lines with two slow lights in the kit's colours (`home9/docs-space.css`, `html::before`);
  the pointer lights the grid around it (`body::before`, `client/pointer.ts`).
- The header lifts into a floating bar once the page moves, and the footer is a console window
  (`src/styles/chrome-console.css`, imported by `Header.astro` and `SiteFooter.astro`).

## Scripts and styles

`src/client/app.ts` starts the scripts on every page load (each in its own `try`, with one `AbortSignal` that ends them
on the next navigation). The ones the home page leans on:

| Script | Does |
| ------ | ---- |
| `alive.ts` | marks a part `.is-alive` while on screen and `.has-started` once seen |
| `reveal.ts` | motion tied to the scroll (parts rise, windows turn in) |
| `hub.ts` | walks the cards of a `[data-hub]` one by one (`data-on`); pointing at one holds it |
| `vs.ts` | lights the comparison's numbered marks with the parts they point at |
| `road.ts` | draws the "how it works" line from where the steps really are, and draws it as the page scrolls |
| `aim.ts` | the demo pointer in a `[data-aim]` part: it moves to what is lit and presses it |
| `tilt.ts` | a card leans to the mouse (`--rx`, `--ry`) and knows where the mouse is on it (`--mx`, `--my`) |
| `select.ts` | selected words get a small "Copy" pill |
| `page-chrome.ts` | the header: its ground, the part being read, the reading line, the menu |

Styles come in two parts:

- **Every page.** `src/styles/site.css` (imported by `src/layouts/Layout.astro`) puts the shared files into cascade
  layers (`tokens`, `base`, `header`, … `docs-space`, `theme-light`, then `skin` and `touch`); `selection.css` comes
  after it.
- **The home page.** `src/components/Home.astro` imports `src/styles/home9/index.css`, which is not layered, so it wins
  over the shared layers; each part then imports its own file from its component (`console.css`, `gets.css`,
  `compare-pic.css`, `foundation.css`, `windows.css`, `path-rich.css` through the index, `floats.css`, `hero-life.css`),
  and `home9/center.css` is imported last.

Two rules that save an afternoon:

- **Do not add an `@import` to an index file while `npm run dev` runs**: the dev server answers 500 (ENOENT) until it
  restarts. Import a new stylesheet from its component instead, then check that `curl http://localhost:4321/ar/`
  answers 200.
- When you change a rule, search the later files for the same selector first: a later file or an unlayered one wins.

`npm run build` also checks that the Content-Security-Policy in `vercel.json` matches the inline scripts of the build;
when an inline script changes, `npm run csp` writes the new policy.

## Share images

`npm run og` (after `npm run build`) runs Chrome on `design/og/og.html` and writes the share images: `public/og.jpg`,
`public/og-ar.jpg` and one `public/og/<page>[-ar].jpg` per guide page (title, words and section colour read from the built
page), plus copies in `../brand/cover/`. Set `CHROME` to the browser's path if it is not found.
