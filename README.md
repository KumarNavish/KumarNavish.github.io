# Navish Kumar · Continual learning

[Research](https://kumarnavish.github.io/#research) · [Publications](https://kumarnavish.github.io/#papers) · [All work](https://kumarnavish.github.io/#timeline)

The personal research site of Navish Kumar, PhD researcher at the University of Basel.

## Structure

- **Home** opens on *the night sky* (`hero/`, [its contract](hero/README.md)), then **Research**: two sentences, then a ledger. Every piece of work is one entry: what it keeps (and what that stands in for) and what he found it loses, or, where that form is not true of a paper, what it found. The four current lines come first ([modules/chapters.mjs](modules/chapters.mjs)), each with its question, one open question and the designer's figure; then the earlier papers, what he built, and a line to write to him. Then the complete **Publications** list and **About**. The page is written as HTML by the build, so it reads without JavaScript.
- **Every other route** is one page template ([modules/render.mjs](modules/render.mjs)): title, authors, venue, links, the kept and lost pair where home uses it, the figure (current work), *In brief* (the mathematics, displayed formulas on their own line), at most one figure that computes an exact example of the paper ([modules/figures.mjs](modules/figures.mjs), [modules/mechanisms.mjs](modules/mechanisms.mjs)), the open question or *Limits*, and the neighbouring work. `#work/<id>` and `#project/<id>` resolve through each record's `routes` ([modules/content.mjs](modules/content.mjs)); `#chapter/<slug>` opens the current line's page at `#work/<slug>`; `#timeline` (and `#now`, `#past`, `#frontier`) is the index of all work by year.
- One accent, vermilion (`--pin`), with one meaning: kept (the opening's kept stars, the ledger's kept lines, a paper figure's kept summary).

## Figures for the current work

The designer's, as [hero/README.md](hero/README.md) writes them: `memory` (silent-memory) is mounted live by `hero/figure.mjs`, shares the opening's WebGL surface and is disposed on every route change; its four captions are text without JavaScript. `pointers` (signed-drift), `light` (sparse-cache) and `majority` are pictures with alt text and a caption. On home the figure sits under what is kept; on a work's page it takes the column width.

## Development

```bash
npm run build   # writes index.html; commit it
npm test        # unit tests, the reference mathematics and the opening's own checks
npm run serve   # http://127.0.0.1:8765
node scripts/page_e2e.mjs --shots /tmp/review   # browser checks at 1440 and 390 against npm run serve
```

The site is static, with no dependencies. [Reference mathematics](tests/reference) for the four current lines are small modules with seeded property tests. [tests/site.test.mjs](tests/site.test.mjs) checks the page, the publication list against the data and every published address; [scripts/page_e2e.mjs](scripts/page_e2e.mjs) checks the opening, the ledger and its four figures, every route, navigation, focus, reduced motion, no WebGL and no JavaScript in Chromium (Playwright).
