# longread

[![CI](https://github.com/vovaddk/longread/actions/workflows/ci.yml/badge.svg)](https://github.com/vovaddk/longread/actions/workflows/ci.yml)

An interactive long-form feature, _The Light That Learned to Bend_: how Augustin Fresnel's rings of glass turned a
lighthouse flame into a beam, how ships learned to read each light's rhythm, and how far the curve of the Earth lets a
light reach. About 2,700 words of original, fact-checked writing with a sources list, set as a magazine page that shows
what modern CSS can do with very little JavaScript.

**Live demo:** https://vovaddk.github.io/longread/

Portfolio demo. _The Slow Hour_ is a fictional publication; the article, diagrams and design are original.

![The hero: a night scene with a lighthouse beam, and the title set in Bodoni Moda](docs/screenshots/1440-hero.png)

![Scrollytelling: the lens diagram stays pinned while the step cards scroll past and the scenes change](docs/scrollytelling.gif)

<img src="docs/screenshots/375-hero.png" alt="The hero on a phone" width="250" /> <img src="docs/screenshots/375-dark-note.png" alt="A sidenote opened as a popover on a phone, in the dark theme" width="250" /> <img src="docs/screenshots/375-chart.png" alt="The range chart on a phone, drawn in its narrow variant" width="250" />

## Features

- **Magazine grid.** One set of named grid lines (`full`, `toc`, `wide`, `text`, `margin`) redefined at three
  breakpoints; the article, its body and every section are `subgrid`s, so a figure deep in the page still lands on the
  page's own text and margin lines.
- **Typography.** Bodoni Moda for display (a Didone, contemporary with Fresnel), Newsreader for text, Martian Mono for
  labels and chart notation; all variable, optical sizing on. Fluid `clamp()` type and spacing scales in `rem + vw`, drop
  cap with `initial-letter` (and a sized-float fallback), small-caps first line, `text-wrap: balance / pretty`,
  hanging punctuation, old-style figures in text and tabular lining figures in tables.
- **Sidenotes that become popovers.** Each note is one element: a native `popover` on narrow screens (positioned with
  anchor positioning, docked to the bottom where unsupported), and on wide screens the same element is shown in the
  margin column beside the line that cites it.
- **Scrollytelling.** Six scenes of a lens panel (bare flame, mirror, solid lens, Fresnel rings, catadioptric prisms,
  rotating lens) in a pinned figure while the steps scroll over it. Scenes are driven by named `view-timeline`s shared
  through `timeline-scope`; without scroll-driven animations an `IntersectionObserver` swaps scenes instead.
- **Three accessible interactive figures**, each with a native data table. Selection is native radios plus `:has()`,
  so the charts work with JavaScript off. Each chart is drawn twice, wide and narrow, and a container query picks the
  one whose labels stay legible at the chart's actual width.
  - Lens orders: a bar chart of the focal lengths of nine classes.
  - Light characters: `Fl`, `Fl(3)`, `Oc`, `Iso`, `Q` and `LFl` drawn over 20 seconds, with an optional blinking lamp.
  - Geographic range: curves for three eye heights, a height slider and the 18 NM nominal-range line.
- **Reading progress** from a `scroll()` timeline, **table of contents** with the current section (native
  `scroll-target-group` / `:target-current`, with an observer fallback that also sets `aria-current`), a **dark theme**
  that follows the system and can be overridden, and a **print stylesheet** (one column, notes inline, tables open, link
  addresses shown).
- **Progressive enhancement throughout.** With JavaScript disabled the whole article reads, the figures work, the margin
  notes and popovers work, and the scrollytelling falls back to a static diagram plus the steps as text. Under
  `prefers-reduced-motion: reduce` nothing animates: scenes switch instantly and the lamp switch is hidden.
- **Fast.** 7.8 KB of JS (plus a popover polyfill loaded only where needed), 43 KB of CSS, five self-hosted woff2 subsets.
  Metric-matched fallback fonts keep the font swap from moving text.

## CSS techniques used

| Technique                                                          | Where                                                          |
| ------------------------------------------------------------------ | -------------------------------------------------------------- |
| Named grid lines + `subgrid` (three levels deep)                   | `layout.css` page grid, `.article`, `.article__body`, sections |
| `clamp()` fluid type and space scales                              | `tokens.css`                                                   |
| `light-dark()`, `color-scheme`, OKLCH colours, `color-mix()`       | `tokens.css`, theme override via `:root:has(meta[…])`          |
| Cascade layers (`@layer reset, tokens, … motion, print`)           | `main.css`                                                     |
| Native CSS nesting                                                 | all stylesheets                                                |
| `animation-timeline: scroll()` / `view()`, `animation-range`       | progress bar, hero beam, reveals, bars, curves                 |
| Named `view-timeline` + `timeline-scope`                           | scrollytelling scenes and the rotating lens                    |
| `position: sticky`                                                 | pinned figure, table of contents rail                          |
| Popover API, `:popover-open`, anchor positioning (`position-area`) | sidenotes, table of contents on narrow screens                 |
| `:has()` state selectors                                           | chart selection, theme icons, open-note button                 |
| Container queries (`@container chart (width < 34rem)`)             | wide/narrow chart drawings, slider layout, diagram labels      |
| `scroll-target-group` + `:target-current`                          | table of contents scroll-spy                                   |
| `initial-letter`, `::first-letter`, `::first-line`                 | drop cap                                                       |
| `text-wrap: balance / pretty`, `hanging-punctuation`, `hyphens`    | headings and body                                              |
| `::details-content` + `interpolate-size`                           | animated data-table disclosures                                |
| `@font-face` `size-adjust` fallbacks                               | zero-shift font loading                                        |
| `@media print`, `@page`                                            | print stylesheet                                               |
| `prefers-reduced-motion` gate around every animation               | `motion.css`                                                   |

## Stack

- [Vite 8](https://vite.dev) and vanilla TypeScript 6 (strict), no framework, no CSS framework
- A small Vite plugin renders the figures into `index.html` at build time from the same TypeScript the browser uses,
  and serves their data-dependent CSS (`:has()` rules, lamp keyframes) as a virtual stylesheet
- Playwright + `@axe-core/playwright` tests, a Lighthouse script, ESLint (`typescript-eslint` strict type-checked) and
  Prettier, GitHub Actions for CI and GitHub Pages

## Project structure

```
index.html            the article; <!-- figure:* --> placeholders are filled at build time
src/
  charts/             data.ts (figures' data and formulas), geometry.ts, render.ts (figures 2–4),
                      lens.ts (figure 1, the scrollytelling diagram)
  enhance/            small progressive enhancements: theme, progress, toc, notes, scrolly, charts
  styles/             tokens, base, layout, article, figures, scrolly, motion, print
  assets/fonts/       latin woff2 subsets + OFL licences
tests/                page, accessibility, no-JS / reduced-motion tests; screenshots for this README
scripts/              lighthouse.mjs, record-gif.mjs, measure-fonts.mjs, debug-cls.mjs
vite.config.ts        figure rendering plugin, font preloads
```

## Scripts

| Command                 | What it does                                                            |
| ----------------------- | ----------------------------------------------------------------------- |
| `npm run dev`           | Start the dev server on port 5791                                       |
| `npm run build`         | Type-check and build the static site into `dist/`                       |
| `npm run preview`       | Serve the build on port 4791                                            |
| `npm run lint`          | ESLint + Prettier check                                                 |
| `npm run typecheck`     | TypeScript only                                                         |
| `npm test`              | Build, serve and run the Playwright tests                               |
| `npm run lighthouse`    | Build and audit with Lighthouse (mobile and desktop); fails below 95    |
| `npm run screenshots`   | Regenerate the README screenshots and `public/og.png`                   |
| `npm run gif`           | Regenerate `docs/scrollytelling.gif`                                    |
| `npm run fonts:measure` | Compare web fonts with their fallbacks (with `npm run preview` running) |

Locally the tests use the installed Google Chrome; CI installs Playwright's Chromium.

## Testing

- **Behaviour:** table of contents (popover on phones, sticky rail with the current section on desktop), sidenotes
  (popover on phones; in the margin, beside their paragraph and not overlapping, on desktop), theme toggle and
  persistence, every chart control, the scrollytelling scenes and pinning, no horizontal overflow at 375, 768 and 1440 px.
- **Accessibility:** axe (WCAG 2.2 AA + best practices) in light and dark at 375, 768 and 1440 px with every data table
  open, and on open popovers; keyboard path through the skip link, notes and chart radios.
- **Progressive enhancement:** the page with JavaScript disabled (article length, static diagram, CSS-only charts,
  native popovers) and with reduced motion (no running animations, discrete scene changes).
- **Layout shift:** the fonts are held back for 1.2 s and the cumulative layout shift must stay under 0.02.
- **Lighthouse** (local run on the production build): 100 / 100 / 100 / 100 on mobile and desktop, LCP 1.3–1.5 s on mobile,
  CLS 0.002.

## Notes

- Vite's `base` is `./`, so the same build works at the domain root and at `/longread/` on GitHub Pages. Every push to
  `main` runs `ci.yml` (lint, types, build, tests, Lighthouse) and `deploy.yml`; in the repository settings set
  Pages → Source to "GitHub Actions".
- `build.cssTarget` is set to browsers with `light-dark()`, otherwise the CSS minifier lowers it into variables that
  ignore the theme override.
- The fallback faces' `size-adjust` values were measured with `scripts/measure-fonts.mjs` on the text above the fold,
  where a font swap would count as layout shift. Measures there use `em`, not `ch`, because `ch` follows whichever font
  is currently showing.
- `index.html` is excluded from Prettier: the whitespace between inline note buttons and the text around them matters.
- Fact sources are listed at the end of the article. Figure 3's flash timings and figure 4's eye heights are
  illustrative; the definitions and the horizon formula follow IALA and nautical-table conventions.
