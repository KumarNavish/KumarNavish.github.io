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
    this.shots = [                                // the camera travels between these, a heavy thing, and stands still between two equal ones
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

**The end** says little. At the top one line: the name, the sentence to keep, the paper. Then the thing, large. Under it one sentence for the hand (`say` of your state), then one quiet row: "About this work" and the next question; then the line of time, whose names show only while the pointer moves. Everything else stands in the card that "About this work" opens: `about` (what the work asks and why, in a few plain sentences), title, authors, venue and links (or the research question), what the paper says in technical terms, and behind one line `measured` (how the page was made, what is read off and what is only an example; a sentence or a list of them) and `line` (whose photos, whose map).

`turn.mjs` keeps all of these pages alike: `const turn = turnPart(w, h)` gives `box`, the free piece for the thing, and the two sizes of letters, `two` and `less`, in pixels (`turn.two / zoom` on the floor); `settle(turn, free, W, H, { x, y })` is the camera from above that shows W x H in that box; `margins` and `sink` give the white over and under it. A label must say something that neither the sentence nor the thing says. What can be pressed is blue.

## How things move

A unit of the table is a millimetre, a card is a photo print of heavy paper. `nature.mjs` works out every movement once, from a seed, and looks it up. Each gives `{ T, at(t) }`: how many seconds it lasts, as long as it lasts, and the pose at `t` seconds, which goes straight into `cards.set`. Nothing is stretched to fit: ask for `T` and plan with it.

- **Cause first.** A hand nobody sees puts down, turns over, slides or takes away one thing or one handful. Nothing moves by itself, nothing fades in or out where a real thing would be brought or taken.
- **One thing at a time**: the camera, or things, or words. A sentence comes when all is still, and nothing moves for 1.2 seconds after it is there. In that second the player lets the film's time run slower (`pace`), so that a longer sentence can be read; `tests/reading.test.mjs` checks this, and that no film takes a minute. The camera stands still, not almost still. Three to five moves in a film.
- **Weight.** Falling gets faster and faster; sliding loses the same speed in every moment and stops dead. No `glide` on a thing.
- **Never the same twice**: another take or seed for every card, its own moment (`chance(i)`), a place not quite in the row (2 mm), an angle not quite straight (1.5 degrees).
- **Quiet.** Small and low. If a movement is noticed before what it means, make it smaller.

```js
// put down by a hand: 18 takes, each comes to rest at 0, 0, so add its place
const o = laid(i).at(t - start); cards.set(i, { ...o, x: x + o.x, y: y + o.y });
// your own: how high, how fast, how it is held; slows: the hand slows down before; ahead(400): so long before it was still 400 mm away
letGo({ z: 28, v: [40, -500, -100], lean: [0.05, 0.08], slows: 5000 });
// many, handful after handful, from the visitor's edge of the table (birds-film: lay). Places are added already, `start` is counted from the first one
const all = layOut(places, { hands: [[380, 760], [-380, 760]], every: 0.17, size: 12, seed: 5 });
if (t > all[i].start) cards.set(i, { alpha: 1, ...all[i].at(t) }); else cards.set(i, { alpha: 0 });
// one thrown over the table, to lie 200 right and 600 up from the hand
dealt([200, -600], i);
// pushed over the table: with a speed, or to a place; against a neighbour
slide({ to: [90, 0], turn: 0.02 });  const [own, other] = nudge([500, 0], [1, 0]);
// pushed by a hand that stays on it for `push` mm: faster and faster, then friction alone
pushed({ to: [420, 90], turn: 0.02 });
// turned over by a hand; `from` and `rest`: how crooked it lies before and after. Change `ink` or `front` while its back is up
turnOver({ seed: 11, seconds: 0.46, from: 0.01, rest: -0.01 });          // about 0.75 s in all, .let is when the fingers let go
turnOver({ seed: 4, to: 1, from: -0.01, rest: 0.01, back: true });       // and back to its front
// a small flat piece: pushed, let go on the way, stopped by friction at its place (city-film, trips-film; a heavy globe turns the same way)
shove({ to: [300, -80], turn: 0.4, spin: 0.02, push: 3 });
// the hands of a watch, set with the crown: notch after notch, each a tiny bit too far and back
const hour = 10 + crown(-6).at(t - start);
// taken away, faster and faster, to the edge of the table
drawn([0, 400], 0.36);
// a pin, a thread, a scale, a needle: from 0 to 1 and a little too far, less every time
const angle = mix(a, b, swing({ swings: 2.4, loss: 0.22 }).at(t - start));
// a hand moves something: most of the way in one go, then a small correction
const x = mix(a, b, reach(t - start, 0.8, 0.06));
// a print develops or bleaches; the mean strength is exactly `ink` at every moment, `own` makes every print come in its own way
cards.set(i, { ...develop(t - start, before, after, 1.1), own: 1.7 * i });
// let go by the visitor: it keeps its speed, is stopped by friction, at `near` places only; what is left is drawn there by a spring
coast({ x, v, stop: 4, a: 0, b: 1, near: (q) => Math.round(q * 8) / 8 });  [x, v] = spring([x, v], to, dt);
```

The camera needs nothing: `shot` is a heavy thing on wheels, slow to start, late to stop. Give a move 1.4 seconds or more, and two equal shots to stand between. A card has `curl` and `len` for paper lifted at one edge, `rough` and `own` for the developing; `film: 1` shows the pale blue film instead of white where the picture has not come yet; its shadow closes where an edge touches the table. Things pushed in a pile want a `z` of about a millimetre each while they move, so that they throw shadows on each other.

`node scripts/motion.mjs birds` (or another film, or `all`) reads a film and says for every sentence whether it comes alone and how long all rests after it, how often the camera moves, how many cards are on their way at once and how many of their movements are one and the same. Put the numbers you reach into your film's test, as in `tests/birds-film.test.mjs`. Then look: strips of a picture every 0.05 s for one movement, every 0.4 s for the film.

## The home page: 160 cards on the floor, every work laid over the one before

`home.mjs` lays them out: 16 x 10 cards of 88 x 66 (4 : 3), card i in reading order, seen from low over them. The camera stands still. Hands lay the prints of the next work over them (`layOut`), then all rests for five seconds or more, in which only what the work itself shows happens; what is covered is taken off the pile, and while nothing moves nothing is drawn. About 35 cards are seen well at a time. **No code of yours runs there and none of your data is loaded**, only two small files in `data/home/`:

- `<id>.webp`, 100 to 220 KB: the pictures in 4 : 3, 16 in a row, no gaps, each filling its card (a photo brings its own white border). 176 x 132 px for photos; the size is read from the file. Name one picture as often as you like.
- `<id>.json`, what happens on the table after the work was laid:
  `{ "card": 71, "moments": [{ "at": 0, "look": [160 numbers of pictures, -1 for white], "ink": [160 strengths, 0 to 1] }, { "at": 2, "ink": [...] }, ...] }`.
  A moment names only what is new (`ink` not given at all: 1). Where a picture changes, another print is put on the card; if a moment would change more than 44 of them, only the 22 nearest to the middle, and the others stay. Where the strength alone changes, the print bleaches or develops where it lies (`develop`). A moment that only goes back to the first is left out. Two to four moments, the last before second 5. Real numbers only: it is the same data as in the film.
- `card`: the place whose picture is the first thing of the film; or `first`: a picture that is not in the sheet. On a click a print of it is put on the card in the middle, the others bleach, and the camera goes down to it.
- In the film, `door = { x, y, w }` (or a getter, if it depends on the window): place and width of the first thing of the film, at t = 0. In the last part of the way, when the card lies exactly at `door`, `at(t, { come })` takes over. Let the film's first thing look like that card. Your own layers find `state.come` (0 to 1) and should be invisible at 0 and there at 1; cards and words are faded for you.

## The stage in more detail


- **Free part**: `freePart(w, h)` from `film.mjs`. Below it every film has a white strip into which the scene fades, for the words; `white: null` in the state takes it away.
- **Camera** `{ x, y, z, zoom, pitch, yaw, roll, blur, focus: [x, y, z] }`. zoom = CSS pixels to a unit at its middle; pitch 0 from above, 40 to 50 low; blur 0 sharp, 50 to 70 for one subject. Pull focus by giving two shots different `focus`.
- **Cards** hold everything in one array. `set(i, {...})` writes only what you give: place, `w h`, `spin`, `axis turn bend`, `front back`, `ink` (exact print strength), `wash` (red), `alpha`, the view `vx vy vw vh` with `cut` (ink outside it goes) and `frame` (blue line), `pw ph` (part of the card that the picture covers). All are listed in `CARD`. `flip(u, w, turns, hop)` turns a card over with its weight; change its ink at u = 0.5, while the back is up.
- **Pictures**: up to four sets, `picture(set, layer)`. Each film fills them in `load`. If two films need them, fill them again in the film's `onstage()`, which is called when it takes the canvas.
- **Words** lie on the floor: `{ s, x, y, z, size, align: 0 | .5 | 1, colour: 'ink' | 'red' | 'blue' | 'ink2', alpha, spin, top }`. Crisp at any size; `top: true` draws them over the cards, `stand: true` holds them upright to the camera. Letters are Fraunces; keep to what the font file has.
- **Your own things**: `stage.add({ order: 'floor' | 'top', draw(stage, lens, state) {} })`. Put `ROOM` in your vertex and fragment shaders: `see(point)` places a point, `soft(point)` says how many device pixels it is out of focus. `stage.program(vs, fs)` compiles, `stage.use(program, lens)` sets the camera. Colours leave the shader multiplied by alpha.
- **Hand**: `down(e, lens, t)` returns true if it took hold; then `move`, `up`; also `hover` (returns a cursor), `tap`, `key`. `lens.touch(px, py, z)` is the point under the pointer, `lens.see(x, y, z)` the place on the screen, `lens.hold(px, py, zoom)` where to hold a thing so that it is seen there at that size.
- **What the hand sets going** (a thing that glides on after it is let go) moves in `tick(dt, t)`; return true while it moves.
- **Alive at rest**: return `live: true` while something moves, or `later: seconds` until it will. Otherwise nothing is drawn.
- **Look**: open the page, then `document.querySelector('#memory-page').player.seek(12.5)` shows any moment.
