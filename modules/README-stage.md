# Writing a film with the stage

`stage.mjs` is one room: a white dotted floor (z = 0, x right, y down the page, z up), cards, words on the floor, one camera with a real depth of field. `film.mjs` runs a film. `film-page.mjs` puts it on a page and lets it grow out of the picture on the home page. `birds-film.mjs` is the full example.

**A film is a pure function of time.** `at(t)` returns the whole picture. Nothing is remembered between two calls, so it can be scrubbed, tested in Node and photographed.

```js
import { Cards, fill, flip, picture } from './stage.mjs';
import { glide, part, saying, shot } from './film.mjs';

export class Little {
  length = 8;                                     // "Your turn" starts here
  chapters = [{ name: 'One card', at: 0 }, { name: 'Your turn', at: 8 }];   // still: the moment shown without motion
  lines = [[0.5, 3, 'One card.'], [4, 8, (t) => `It turned <b>${+(t > 5)}</b> times.`]];
  cards = new Cards(1);
  frame(w, h) {                                   // for each window size; returns the free part [x, y, w, h]
    this.free = [72, 72, w - 144, h - 240];       // leave the lowest 168 px to the words and the line of time
    this.shots = [                                // the camera travels between these, slow in and slow out
      [0, { x: 0, y: 0, zoom: fill(this.free, 180, 90), pitch: 45, yaw: 14, blur: 50 }],
      [8, { zoom: fill(this.free, 1500, 700) }],  // straight from above: equal lengths are equal
    ];
    return this.free;
  }
  at(t, { idle }) {                               // idle: seconds at rest, for what goes on when the time stands
    this.cards.set(0, { x: 0, y: 0, ink: 1, front: picture(0, 0), back: picture(1, 0), ...flip(part(t, 4, 5.2)) });
    return { cam: shot(this.shots, t), cards: this.cards, say: saying(this.lines, t),
      words: [{ s: '47%', x: 53, y: 3, size: 17, alpha: glide(t, 1, 1.4) }] };
  }
  door = { x: 0, y: 0, w: 88 };                    // where the card of the home sheet becomes the first thing of the film
}
```

**The question first.** The player shows the film's question, large, in the place of the words for the first 2.4 seconds (`TITLE`); it has flown there from where it was clicked. Your `lines` start at 2.4 or later, and until about 1.3 s the first thing lies still at the `door`, because the camera is still arriving (the time already runs). `titled(film)` in `tests/film-checks.mjs` tests it.

**The sentence to keep.** `keep` in `content.mjs` is the one sentence that a reader should take home: plain, at most about 11 words, true in the data. The player shows it large, like the question, for `KEEP` = 3.4 seconds after your film and before "Your turn"; then it goes up to the top and stands there, where the question would be. Nothing to do in the film: the player holds its last picture (`at(length - 0.001)`) for that time. So that picture must be calm, with the camera at its last place, and the film is on screen 3.4 s longer than its `length`: aim at a `length` of 36.6 s or less, 40 s in all. In the player `t` and `seek(t)` count these seconds too: `seek(film.length + 1.5)` shows the sentence, `seek(player.end)` is "Your turn". Your methods (`at`, `tick`, `down` ...) always get the film's own time.

**The next film.** At the end the page links to the next question (order of `content.mjs`). The camera then flies over the empty floor into the next film: yours is drawn once more with `come` from 1 to 0, the next one with `come` from 0 to 1. Nothing to do for it, except that your layers follow `state.come`.

The project's module is then only its data:

```js
export const { start, enter, leave, isOpen } = filmPage({ id: 'majority', key: 'm',
  async load(stage) { const set = stage.pictures(0, { width: 128, count: 160 }); /* set.set(i, image or (c, w, h) => draw) */ set.ready(); return new Little(); } });
```

In `content.mjs` give the project `measured` and `research`, then `npm run build`.

A published paper is the same: in `content.mjs` it has `key` (a letter of its own) and `measured`; its module is `modules/<id>.mjs`.

**The end** says little. One line at the top: the name, the sentence to keep, the paper. One row above the line of time: the paper with authors, venue and links (or the research question), in the middle the one sentence for the hand (`say` of your state), at the right the next film. On a tall window they stand below each other, and `settled()` leaves room for them. How the picture was made, what is read off and what is only an example goes into `measured` (a sentence or a list of them) and is shown by "About this picture"; `line` (whose photos, whose map) stays visible.

## The home page: 160 cards on the floor, every work another side of them

`home.mjs` lays them out: 16 x 10 cards of 88 x 66 (4 : 3), card i in reading order, seen from low over them. The camera glides along; the sheet has no end (after the last column comes the first), so leave no large white parts and let nothing depend on an edge. About 50 cards are seen well at a time. **No code of yours runs there and none of your data is loaded**, only two small files in `data/home/`:

- `<id>.webp`, 100 to 220 KB: the pictures in 4 : 3, 16 in a row, no gaps, each filling its card (a photo brings its own white border). 176 x 132 px for photos; the size is read from the file. Name one picture as often as you like.
- `<id>.json`, what the sheet does in its seven seconds:
  `{ "card": 71, "moments": [{ "at": 0, "look": [160 numbers of pictures, -1 for white], "ink": [160 strengths, 0 to 1] }, { "at": 2, "ink": [...] }, ...] }`.
  A moment names only what is new (`ink` not given at all: 1). A card whose picture changes turns over, in a wave; `"how": "melt"` lets it change where it lies (words that grow); one whose strength alone changes lifts and is looked at again. Two to four moments, the last before second 5. Real numbers only: it is the same data as in the film.
- `card`: the place whose picture is the first thing of the film; or `first`: a picture that is not in the sheet. On a click the card in the middle of the window turns to it, the other cards turn white, and the camera dives to it.
- In the film, `door = { x, y, w }` (or a getter, if it depends on the window): place and width of the first thing of the film, at t = 0. In the last part of the way, when the card lies exactly at `door`, `at(t, { come })` takes over. Let the film's first thing look like that card. Your own layers find `state.come` (0 to 1) and should be invisible at 0 and there at 1; cards and words are faded for you.

**The stage** in more detail:

- **Free part**: `freePart(w, h)` from `film.mjs`. Below it every film has a white strip into which the scene fades, for the words; `white: null` in the state takes it away.
- **Camera** `{ x, y, z, zoom, pitch, yaw, roll, blur, focus: [x, y, z] }`. zoom = CSS pixels to a unit at its middle; pitch 0 from above, 40 to 50 low; blur 0 sharp, 50 to 70 for one subject. Pull focus by giving two shots different `focus`.
- **Cards** hold everything in one array. `set(i, {...})` writes only what you give: place, `w h`, `spin`, `axis turn bend`, `front back`, `ink` (exact print strength), `wash` (red), `alpha`, the view `vx vy vw vh` with `cut` (ink outside it goes) and `frame` (blue line), `pw ph` (part of the card that the picture covers). All are listed in `CARD`. `flip(u, w, turns, hop)` turns a card over with its weight; change its ink at u = 0.5, while the back is up.
- **Pictures**: up to four sets, `picture(set, layer)`. Each film fills them in `load`. If two films need them, fill them again in the film's `onstage()`, which is called when it takes the canvas.
- **Words** lie on the floor: `{ s, x, y, z, size, align: 0 | .5 | 1, colour: 'ink' | 'red' | 'blue' | 'ink2', alpha, spin, top }`. Crisp at any size; `top: true` draws them over the cards. Letters are Fraunces; keep to what the font file has.
- **Your own things**: `stage.add({ order: 'floor' | 'top', draw(stage, lens, state) {} })`. Put `ROOM` in your vertex and fragment shaders: `see(point)` places a point, `soft(point)` says how many device pixels it is out of focus. `stage.program(vs, fs)` compiles, `stage.use(program, lens)` sets the camera. Colours leave the shader multiplied by alpha.
- **Hand**: `down(e, lens, t)` returns true if it took hold; then `move`, `up`; also `hover` (returns a cursor), `tap`, `key`. `lens.touch(px, py, z)` is the point under the pointer, `lens.see(x, y, z)` the place on the screen, `lens.hold(px, py, zoom)` where to hold a thing so that it is seen there at that size.
- **What the hand sets going** (a thing that glides on after it is let go) moves in `tick(dt, t)`; return true while it moves.
- **Alive at rest**: return `live: true` while something moves, or `later: seconds` until it will. Otherwise nothing is drawn.
- **Look**: open the page, then `document.querySelector('#memory-page').player.seek(12.5)` shows any moment.
