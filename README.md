# Navish Kumar

The source of [kumarnavish.github.io](https://kumarnavish.github.io/): current work, published papers, background.

- `modules/content.mjs` holds the words. `npm run build` writes them into `index.html`, which is committed, so everything on the home page can be read without JavaScript.
- `modules/app.mjs` follows the address (`#distillation/1` to `/4`, `#majority/1` to `/4`; older addresses are led on by `modules/address.mjs`) and fetches a project's module and data when they are first wanted.
- `modules/distillation.mjs`, `majority.mjs`, `published.mjs`: the pictures. The first two are sheets of tiles; what they share is in `sheet.mjs`, and the colours of all prints are in `ink.mjs`. `maths.mjs`, `gap.mjs`, `tree.mjs` and `published-maths.mjs`: the mathematics, without anything of the page. `press.mjs` sets the words of the tiles with WebGL, or without it on a plain canvas.
- `data/` holds what the pictures show. `tests/data/` holds the full scores of two gaps, packed with gzip, to check it against.
- `modules/open.mjs` is the list of further projects that can be opened. Each brings `modules/<id>-words.mjs`, `modules/<id>.mjs`, `<id>.css` and `data/<id>/`; an empty list leaves only their questions.
- `assets/works/` holds one tile of the picture of each work, for the sheet of years under Background.
- A project whose entry in `content.mjs` has no `data` is listed as a question only.

```bash
npm test        # the mathematics, the data, the page
npm run build   # writes index.html
npm run serve   # http://127.0.0.1:8765
```

There are no dependencies. Sources and licences of data and fonts: [CREDITS.md](CREDITS.md).
