# Navish Kumar

The source of [kumarnavish.github.io](https://kumarnavish.github.io/): current work, published papers, background.

- `modules/content.mjs` holds the words. `npm run build` writes them into `index.html`, which is committed, so everything on the home page can be read without JavaScript.
- `modules/app.mjs` follows the address (`#memory`: the model, `#memory/1` and further numbers: the parts of its film, the same for every work; older addresses are led on by `modules/address.mjs`) and fetches a project's module and data when they are first wanted.
- One module for each work (`modules/<id>.mjs`): it fetches the data and pictures and starts the work's film. `film-page.mjs` puts a film on its page and `film.mjs` plays it. One film is made of pictures: `reel.mjs` plays the video of `data/majority/`, stops it at marks for the words, and needs no WebGL. All others play on the table of `town.mjs`, and `town-film.mjs` says how to write one: `birds-film.mjs` (with `town-birds.mjs`, the blocks with a photo on top), `town-pizza.mjs`, `town-words.mjs`, `town-rain-film.mjs` and `town-city-film.mjs` (which extend their models `town-rain.mjs` and `town-city.mjs`), and `town-clocks.mjs`, `town-guests.mjs` and `town-beam.mjs`, whose thing is in the visitor's hand before, in and after the film (`town-tale.mjs`). `stage.mjs` is an older room for cards (`README-stage.md`). `home.mjs` moves the photograph at the top of the home page: a table with the four current works on it. `scripts/desk.mjs` lays that table from the films' own things and `scripts/desk-shot.mjs` takes its pictures and short films into `data/home/`; `pieces.mjs` says where on it each work lies.
- `rooms.mjs` plays the moving pictures beside the questions and leads from them into the films and back. `scripts/loops.mjs` cuts them from the films into `data/loops/` (that of `majority` is a piece of its video); run it again when a film has changed.
- `maths.mjs`, `gap.mjs` and `published-maths.mjs`: the mathematics, without anything of the page.
- `data/` holds what the films show, with the credits of all photos. `memory.mjs` says how the birds are packed. `tests/data/` holds what the pages are checked against, packed with gzip: the full scores of one sentence.

```bash
npm test        # the mathematics, the data, the page
npm run build   # writes index.html
npm run serve   # http://127.0.0.1:8765
```

Every film ends in "Your turn". What is measured, read off or only an example in a picture stands in the card "About this work" on its page (`measured` in `content.mjs`). On a slow computer the pictures get coarser by themselves (`Pace` in `stage.mjs`); without WebGL each chapter is a picture and a sentence.

There are no dependencies. Sources and licences of data and fonts: [CREDITS.md](CREDITS.md).
