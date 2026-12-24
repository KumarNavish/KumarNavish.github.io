# Navish Kumar

The source of [kumarnavish.github.io](https://kumarnavish.github.io/): current work, published papers, background.

- `modules/content.mjs` holds the words. `npm run build` writes them into `index.html`, which is committed, so everything on the home page can be read without JavaScript.
- `modules/app.mjs` follows the address (`#memory/1` and further chapters, the same for every work; older addresses are led on by `modules/address.mjs`) and fetches a project's module and data when they are first wanted.
- One module for each work (`modules/<id>.mjs`): it fetches the data and pictures and starts the work's film. `modules/*-film.mjs` say what is seen at every moment, `film.mjs` plays them, `film-page.mjs` puts them on their page and `stage.mjs` draws them (`README-stage.md`). `home.mjs` is the table of bird photos at the top of the home page, `data/home/` its pictures.
- `rooms.mjs` plays the moving pictures beside the questions and leads from them into the films and back. `scripts/loops.mjs` cuts them from the films into `data/loops/`; run it again when a film has changed.
- `maths.mjs`, `gap.mjs` and `published-maths.mjs`: the mathematics, without anything of the page. `strips.mjs` draws strips of paper, whole, lifted at one end, or cut into anything from two pieces to thousands of hairs.
- `data/` holds what the films show, with the credits of all photos. `memory.mjs` says how the birds are packed. `tests/data/` holds what the pages are checked against, packed with gzip: the full scores of one sentence, and every measured view of the birds on the home page.

```bash
npm test        # the mathematics, the data, the page
npm run build   # writes index.html
npm run serve   # http://127.0.0.1:8765
```

Every film ends in "Your turn". What is measured, read off or only an example in a picture stands in the card "About this work" on its page (`measured` in `content.mjs`). On a slow computer the pictures get coarser by themselves (`Pace` in `stage.mjs`); without WebGL each chapter is a picture and a sentence.

There are no dependencies. Sources and licences of data and fonts: [CREDITS.md](CREDITS.md).
