/* The film of the pizza, as a pure function of time. On a phone somebody searches photos for pizza. A pin stands for what the search remembers of pizza: the
 * middle of all pizza photos it has seen. A circle round it holds the 60 of 1,440 photos that are nearest to it, exactly as measured. An update teaches it
 * new dishes: every photo goes to another place, and the pin has to be moved without learning again. Two things can show the way: how all other photos
 * moved, and how the few kept pizza photos moved. With h kept photos the pin goes h / (h + 2) of the way from the first to the second.
 * Drawn from numbers: where the pin stands and where each kept photo points, seen from above the plane of the two ways (D.ways); who lies in the
 * circle. Laid out for the eye: where in or outside the circle a photo lies (scripts/pizza-table.mjs).
 * In the end, and in "Your turn", 100 photos stand for 100 answers in a larger test with 100 dishes. data/drift is described in drift.mjs,
 * how things move: nature.mjs. */
import { Cards, clamp, fill, lens, mix, picture } from './stage.mjs';
import { chance, freePart, glide, saying, shot } from './film.mjs';
import { develop, drawn, layOut, letGo, reach, slide, spring, tremble } from './nature.mjs';
import { margins, settle, turnPart } from './turn.mjs';
import { PIN } from './pin.mjs';
import { PHONE } from './phone.mjs';

const SIZE = 54,
  KEPT = 60, // a kept photo in the close view
  BORDER = 0.945, // the part of a card that its photo covers
  ALL = 200, // on the table; after them the pizzas it learns from, and the new dishes
  TAUGHT = 30,
  NEW = 20,
  FIVE = 5, // saved photos
  TESTS = 100,
  AT = { taught: ALL, dish: ALL + TAUGHT, saved: ALL + TAUGHT + NEW, test: ALL + TAUGHT + NEW + FIVE, flag: ALL + TAUGHT + NEW + FIVE + TESTS },
  TAU = 2 * Math.PI;
const b = (n) => `<b>${n}</b>`,
  mid = (a, z, u) => [mix(a[0], z[0], u), mix(a[1], z[1], u)];
/** The same pushed by a hand: it goes on for at least so long, loses the same speed in every moment and stands. How far, 0 to 1. */
const slid = (t, T) => 1 - (1 - clamp(t / T)) ** 2;

/* ---------- where the ways lead ---------- */
const UNIT = 36,
  DOWN = (40 * Math.PI) / 180; // so far the way of all others points down the table
/** A way as it was measured, [along the way of all others, across it, to the side of the pizzas], on the table; the pin stood at 0, 0. */
export const spot = ([u, v]) => [UNIT * (u * Math.cos(DOWN) + v * Math.sin(DOWN)), UNIT * (u * Math.sin(DOWN) - v * Math.cos(DOWN))];
/** How far to trust so many photos of its own. */
export const trust = (h) => h / (h + 2);
/** others: where the pin comes to if it follows all other photos; photos: where each saved one says; aim(h): the middle of the first h; pin(h): where it goes. */
export function places(ways) {
  const others = spot(ways.others),
    photos = ways.photos.map(spot),
    aim = (h) => [0, 1].map((k) => photos.slice(0, h).reduce((s, p) => s + p[k], 0) / h),
    pin = (h) => mid(others, aim(h), trust(h));
  return { others, photos, aim, pin, five: pin(FIVE) };
}

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.42,
  after = (t, more = 0) => +(t + READ + more).toFixed(2);
const TYPE = 1.35, // pizza is typed
  LETTER = 0.13,
  FOUND = TYPE + 0.75, // its photos come
  SHOWN = FOUND + 0.72, // You type pizza. The app finds your pizza photos.
  UP = after(SHOWN), // one heavy move back: the phone lies small on a large table
  GONE = UP + 1.2, // it is taken away
  DISHES = GONE + 0.12, // all photos are laid, those that look alike together
  SET = DISHES + 1.6, // the pin is pushed in
  STUCK = SET + 0.26,
  MARK = STUCK + 0.1, // the pizzas stand out
  IDEA = MARK + 0.64, // It keeps similar photos close together, and remembers one place for pizza.
  ROUND = after(IDEA), // a thread at the pin draws the circle
  PALE = ROUND + 0.76,
  COUNT = PALE + 0.7, // 22
  PUSH = after(COUNT), // an update: five handfuls of new dishes are pushed in
  EVERY = 0.4,
  MOVED = PUSH + 3.08, // Now it sees every photo a little differently.
  ROUND2 = after(MOVED),
  PALE2 = ROUND2 + 0.76,
  COUNT2 = PALE2 + 0.72, // But the place stays. Now only 16.
  LINE = after(COUNT2), // the way of all others is laid down
  TRY = LINE + 0.65, // the visitor's hand,
  PULL = TRY + 0.05, // or the film's own
  PULLS = 0.95,
  WORSE = PULL + PULLS + 0.3, // Only 11
  CLEAR = after(WORSE), // the circle is pulled off, the photos go
  IN = CLEAR + 0.36,
  SAVE = IN + 1.38, // one kept photo is put down at the old place,
  GO = SAVE + 0.42, // and goes to its new one
  ONE = GO + 0.68, // It shows where a pizza went.
  BACK = after(ONE), // a little back
  MORE = BACK + 1.02, // four more
  NEXT = 0.24,
  OWN = MORE + 3 * NEXT + 1.0, // But each photo moves in its own way. One alone can mislead.
  TURN = after(OWN), // and without a word: what they say together, with every photo surer
  STEP = 0.42,
  ROAD = TURN + 4 * STEP + 0.2, // the way between: like all others, like these pizzas
  THIRD = ROAD + 0.36, // the pin goes a third of the way for one photo,
  MOST = THIRD + 1.12, // and most of it for five
  AGREE = MOST + 1.1, // So we trust one photo a little, and five much more.
  OUT = after(AGREE),
  ROUND3 = OUT + 1.4,
  PALE3 = ROUND3 + 0.76,
  WON = PALE3 + 0.7, // 26
  FAR = after(WON),
  PRINT = FAR + 1.72, // 100 dishes, left alone: 14. If they move like all others: 29,
  PRINT2 = PRINT + 0.8, // with five old photos of each: 40
  TEST = PRINT2 + 0.84,
  SO = after(TEST), // So a few old photos are enough.
  END = +after(SO).toFixed(1);
export const T = { TYPE, FOUND, SHOWN, UP, GONE, DISHES, SET, IDEA, ROUND, PALE, COUNT, PUSH, MOVED, ROUND2, PALE2, COUNT2, LINE, TRY, PULL, WORSE, CLEAR, IN, SAVE, GO, ONE, BACK, MORE, OWN, TURN, ROAD, THIRD, MOST, AGREE, OUT, ROUND3, WON, FAR, PRINT, PRINT2, TEST, SO, END };
const RISE = 0.9, // in the end the sentence to keep goes up first, then the camera goes a little back
  THERE = 2.3;

/* ---------- a circle drawn with a thread ---------- */
const FIRST_ANGLE = -0.9;
/** A thread is held at the pin and at its end; the end goes round once and leaves the line. u: seconds. Returns { arc, hand, at }. */
function rounds(u, T_ = 1.0) {
  if (u <= 0) return null;
  const out = clamp(u / 0.2),
    r = 1 - (1 - out) ** 2, // it is pulled out
    go = reach(u - 0.18, T_ - 0.28, 0),
    back = clamp((u - T_ + 0.1) / 0.1);
  return { arc: [FIRST_ANGLE, FIRST_ANGLE + TAU * go], hand: back < 1 ? r * (1 - back * back) : 0, at: FIRST_ANGLE + TAU * go };
}
/** The line is a thread too: it is pulled off by its first end, faster and faster. */
const pulled = (u, T_ = 0.4) => clamp(u / T_) ** 2;
/** The pin on its way from one place to the other: pulled out, carried low, pushed in. u: seconds, T_: how long. [part of the way, height]. */
function carried(u, T_ = 0.66) {
  const v = clamp(u / T_);
  if (v <= 0 || v >= 1) return [+(v >= 1), 0];
  const go = reach(v - 0.16, 0.76, 0.02),
    out = clamp(v / 0.22),
    down = clamp((v - 0.76) / 0.24);
  return [go, 40 * (1 - (1 - out) ** 2) * (1 - down * down)];
}
const shaken = tremble({ swings: 9, T: 0.55 });

/* ---------- the larger test ---------- */
/** The stops of the pin in "Your turn": left where it was, then so many old photos for each dish. */
export const STOPS = ['left alone', 0, 1, 2, 5, 10, 20, 'all'];
const FIVE_ = STOPS.indexOf(5);

export class Pizza {
  /** D: drift.json */
  constructor(D) {
    this.D = D;
    this.R = D.radius;
    this.pizza = D.kind.map((k) => D.names[k] === 'Pizza');
    this.cards = new Cards(AT.flag + 1);
    this.sets = Object.fromEntries(Object.entries(D.found).map(([k, l]) => [k, new Set(l)]));
    this.count = Object.fromEntries(Object.entries(D.found).map(([k, l]) => [k, l.filter((i) => this.pizza[i]).length]));
    this.facing = [AT.flag]; // it turns with the camera, always towards us
    // the right answers in 100, for every stop of the pin
    const { never, borrow, about } = D.dishes;
    this.about = about;
    this.tests = STOPS.map((h, k) => ({ h, u: k ? trust(h === 'all' ? about : h) : -0.17, borrow: Math.round(k ? borrow[k - 1] : never) }));
    // which photos are the right ones is an example: in this order
    this.order = Array.from({ length: TESTS }, (_, i) => i).sort((i, j) => chance(i, 21) - chance(j, 21));
    this.rank = Array(TESTS);
    this.order.forEach((i, n) => (this.rank[i] = n));
    this.length = END;
    this.asked = LINE;
    this.chapters = [
      { name: 'What it does', at: 0, still: PUSH - 0.05 },
      { name: 'The problem', at: PUSH, still: LINE - 0.05 },
      { name: 'Try it', at: LINE, still: CLEAR - 0.05 },
      { name: 'Why', at: CLEAR, still: TURN - 0.05 },
      { name: 'The idea', at: ROAD, still: FAR - 0.05 },
      { name: 'The test', at: FAR, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    const c = this.count;
    this.lines = [
      [SHOWN, UP + 0.25, 'You type pizza.<br>The app finds your pizza photos.'],
      [IDEA, ROUND + 0.25, 'It keeps similar photos close together,<br>and remembers one place for pizza.'],
      [COUNT, PUSH + 0.25, `Of the 60 photos closest to that place,<br>${b(c.before)} are pizza. By luck, two or three.`],
      [MOVED, ROUND2 + 0.25, 'An update teaches it 20 new dishes.<br>Now it sees every photo a little differently.'],
      [COUNT2, LINE + 0.25, `But the remembered place stays. Now only ${b(c.stay)}<br>are pizza. Where is pizza now?`],
      [WORSE, CLEAR + 0.25, `Moved like all other photos, it finds ${b(c.others)}.<br>So pizza did not move like the rest.`],
      [ONE, BACK + 0.25, 'Most old photos are deleted. But one pizza<br>photo was kept. It shows where it went.'],
      [OWN, TURN + 0.25, 'One photo alone can mislead,<br>because each photo also moves its own way.'],
      [AGREE, OUT + 0.25, 'So we trust one photo a little,<br>and five photos much more.'],
      [WON, FAR + 0.25, `With five old photos, the search<br>finds ${b(c.five)} pizzas instead of ${b(c.stay)}.`],
      [TEST, SO - 0.02, `With 100 dishes, left alone, ${b(this.tests[0].borrow)} in 100<br>answers are right. With five photos each, ${b(this.tests[FIVE_].borrow)}.`],
      [SO, END, 'So a few old photos are enough<br>to find the places again.'],
    ];
    this.tries = [{ at: TRY, done: () => this.pull > 0.985 && this.stood > 1.7 }];
    this.pull = this.pull0 = 0; // how far the visitor has pulled the pin in the film
    this.stood = 0;
    this.table();
    this.rest();
    this.frame(1440, 900);
  }

  /* ---------- where the photos lie ---------- */
  /** Where the new dishes come in, and what they do to the photos. The places before and after: scripts/pizza-table.mjs. */
  table() {
    this.ways = places(this.D.ways);
    if (!this.D.table) return;
    const spots = (this.spots = this.D.table.map((all) => Array.from({ length: ALL }, (_, i) => [all[2 * i], all[2 * i + 1]])));
    // where the handfuls of new dishes come in and how they come to lie, one over the other
    this.enter = [20, 250, -190, 130, -80].map((y) => [-535, y - 40]);
    this.dish = Array.from({ length: NEW }, (_, n) => {
      const [x, y] = this.enter[Math.floor(n / 4)],
        k = n % 4;
      return [x + [-14, 26, -22, 18][k] + 10 * (chance(n, 3) - 0.5), y + [-47, -14, 17, 46][k] + 8 * (chance(n, 4) - 0.5)];
    });
    // what each handful does to each photo: it goes on a part of its way, the near ones first
    this.pushes = spots[0].map((p, i) => {
      const w = this.enter.map(([, y]) => Math.exp(-(((p[1] - y) / (150 + 0.3 * (p[0] + 600))) ** 2)) + 0.02),
        most = Math.max(...w),
        some = w.map((v) => (v < 0.34 * most ? 0 : v)),
        all = some.reduce((a, v) => a + v),
        total = Math.hypot(spots[1][i][0] - p[0], spots[1][i][1] - p[1]);
      return some.map((v, j) => {
        const far = Math.hypot(p[0] - this.enter[j][0], p[1] - this.enter[j][1]);
        return { part: v / all, start: PUSH + 0.16 + j * EVERY + far / 1900 + 0.035 * chance(i, j), T: Math.max(0.2, Math.sqrt((2 * total * v) / all / 1200)) * (0.85 + 0.5 * chance(i, 13 + j)), side: j < 4 ? 9 * (chance(i, 11 + j) - 0.5) : 0, spin: j < 4 ? 0.1 * (chance(i, 17 + j) - 0.5) : 0 };
      });
    });
  }
  frame(w, h) {
    Object.assign(this, { w, h });
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      turn = (this.turn = turnPart(w, h)),
      // on a tall picture everything is turned: what lies to the right there lies above here
      at = (this.at_ = tall ? ([x, y]) => [y, -x] : (p) => p);
    this.place = this.spots.map((all) => all.map(at));
    this.dishes = this.dish.map(at);
    this.others = at(this.ways.others);
    this.photos = this.ways.photos.map(at);
    this.aim = at(this.ways.aim(FIVE));
    // the phone, and the photos that it finds, on its screen
    this.phone_ = tall ? { w: 128, h: 258, cols: 2, rows: 3, size: 54, top: -58 } : { w: 262, h: 140, cols: 5, rows: 2, size: 38.5, top: -21 };
    const box = [free[0], free[1] - (tall ? 20 : 14), free[2], free[3]],
      over = (W, H, x, y, o) => settle({ box }, free, W, H, { x, y, ...o }),
      phone = this.phone_,
      one = { x: 0, y: 0, zoom: fill(free, phone.w + 22, phone.h + (tall ? 24 : 34)), pitch: tall ? 22 : 34, yaw: tall ? -3 : 6, blur: 14, focus: [0, 0, 6] },
      all = tall ? over(806, 1140, 44, -22, { blur: 12 }) : over(1140, 806, 22, 44, { blur: 12 }),
      // where the ways part: first one kept photo, large; then all five, and the way of the others
      [x1, y1] = this.lies(0),
      lean = tall ? { pitch: 24, yaw: 0, blur: 12 } : { pitch: 38, yaw: 0, blur: 6 },
      first = { ...lean, x: x1 * 0.55, y: y1 * 0.5, zoom: fill(free, tall ? 178 : 300, tall ? 230 : 172), focus: [x1, y1, 0] },
      ways = { ...lean, x: tall ? -40 : 104, y: tall ? -96 : -22, zoom: fill(free, tall ? 392 : 560, tall ? 420 : 322), focus: tall ? [0, -110, 0] : [100, -40, 0] };
    this.test(tall);
    const { W, x, y0: top, H } = this.field,
      field = over(W, H, x, top + H / 2, { blur: 0 });
    this.white = tall ? { ...margins(turn, h), bottom: 158, top: 60 } : { top: 62, bottom: 176, soft: 14 };
    this.shots = [[0, one], [UP, one], [UP + 1.18, all], [IN, all], [IN + 1.34, first], [BACK, first], [BACK + 1.0, ways], [OUT + 0.08, ways], [OUT + 1.38, all], [FAR, all], [FAR + 1.45, field]];
    this.waysZoom = ways.zoom;
    // your turn: the same photos, and the thread on which the pin goes
    const line = this.thread;
    const [above, low] = tall ? [top - 50, line.y + 92] : [top - 40, line.y + 62]; // over the photos stands how many are right
    this.mine = settle(turn, free, W, low - above, { x, y: (above + low) / 2, blur: 0 });
    this.look = [[0, field], [RISE, field], [THERE, this.mine]];
    this.lay(w, h, all);
    return free;
  }
  /** Everything that a hand lays down comes from the edge of the table where the visitor sits: there the picture ends. */
  lay(w, h, all) {
    const edge = (u) => {
      const [x, y] = lens(all, w, h, this.free).touch(w * u, h - 110);
      return [x, y + 130];
    };
    this.laid = layOut(this.place[0], { hands: [edge(0.72), edge(0.28)], every: 0.085, size: 16, seed: 8 });
    // the kept photos: put down at the old place, then pushed to where each says that pizza is now
    this.put = this.photos.map((_, k) => letGo({ w: KEPT, h: KEPT, z: 24 + 2 * k, lean: [[0.07, -0.05, 0.09, -0.08, 0.04][k], 0.06], v: [[-30, 40, 20, -50, 10][k], -420 + 20 * k, -100], whirl: [0.3 - 0.15 * k, 0.3, 0.2 * k - 0.4], slows: 5200 }));
    this.gone = this.photos.map((_, k) => slide({ to: this.lies(k), turn: 0.16 * (chance(k, 3) - 0.5) }));
  }
  /** Where kept photo k lies in the end: its near edge at the end of its way. */
  lies(k) {
    const [x, y] = this.photos[k],
      far = Math.hypot(x, y),
      u = 1 + (0.5 * KEPT) / far;
    return [x * u, y * u];
  }
  /** When kept photo k is put down, and when it starts to go. */
  starts(k) {
    const at = k ? MORE + NEXT * (k - 1) : SAVE;
    return [at, k ? at + 0.34 : GO];
  }
  /** What the first h photos say together; between two whole numbers the arrow swings from one to the next. */
  mean(h) {
    const a = Math.floor(h),
      e = h - a,
      m = (n) => [0, 1].map((k) => this.photos.slice(0, n).reduce((s, p) => s + p[k], 0) / n);
    return e ? mid(m(a), m(a + 1), e) : m(a);
  }
  /** The 100 photos of the larger test, 20 or 10 to a row, and under them the thread. */
  test(tall) {
    const cols = tall ? 10 : 20,
      P = 65,
      x = 2600,
      rows = TESTS / cols;
    this.cell = (i) => [x + ((i % cols) - (cols - 1) / 2) * P + 2 * (chance(i, 31) - 0.5), Math.floor(i / cols) * P + 2 * (chance(i, 32) - 0.5)];
    this.field = { W: cols * P + 8, x, y0: -P / 2 - (tall ? 8 : 6), H: rows * P + (tall ? 150 : 150) };
    const half = tall ? 262 : 470;
    this.thread = { x: x + (tall ? 38 : 60), half, y: rows * P - P / 2 + (tall ? 118 : 104) };
  }

  /* ---------- the film ---------- */
  /** Where photo i lies at time t: { x, y, z, spin, ... }, or null before it is laid. */
  spot(i, t) {
    const own = this.laid[i],
      lies = 0.05 * (chance(i, 9) - 0.5);
    if (t <= DISHES + own.start) return null;
    if (t < PUSH) {
      const o = own.at(t - DISHES);
      o.spin += lies;
      return o;
    }
    const [a, z] = this.place.map((p) => p[i]),
      dx = z[0] - a[0],
      dy = z[1] - a[1],
      long = Math.hypot(dx, dy) || 1;
    let go = 0,
      side = 0,
      spin = 0,
      moves = false;
    for (const p of this.pushes[i]) {
      const u = slid(t - p.start, p.T),
        next = p.side ? slid(t - p.start - EVERY, p.T) : 0;
      if (!p.part) continue;
      go += p.part * u;
      side += p.side * (u - next); // a neighbour pushes it a little to the side, the next one back
      spin += p.spin * (u - next);
      moves ||= (u > 0 && u < 1) || (next > 0 && next < 1);
    }
    const rest = own.at(Infinity).spin;
    return { x: a[0] + dx * go - (dy / long) * side, y: a[1] + dy * go + (dx / long) * side, z: moves ? 0.5 + 2.5 * chance(i, 5) : 0, spin: rest + lies + spin, axis: 0, turn: 0, bend: 0, curl: 0 };
  }
  /** How strongly photo i is printed when it is among the 60 (near: 1) or not (0): pizzas in full colour, the rest pale, and all paler outside. */
  strength(i, near) {
    return this.pizza[i] ? mix(0.42, 1, near) : mix(0.17, 0.42, near);
  }
  ink(i, t, q) {
    const { sets } = this;
    if (t >= PULL - 0.2 && t < CLEAR) {
      // the circle goes with the pin: what comes under it is printed, what it leaves is not
      const [x, y] = this.place[1][i],
        far = Math.hypot(x - q[0], y - q[1]);
      return { ink: this.strength(i, glide(this.R - far, -7, 7)), rough: 0 };
    }
    let was = 1,
      out = { ink: 1, rough: 0 };
    for (const [at, to] of [
      [MARK, this.pizza[i] ? 1 : 0.36],
      [PALE, this.strength(i, +sets.before.has(i))],
      [PUSH, this.pizza[i] ? 1 : 0.5], // all are seen to move
      [PALE2, this.strength(i, +sets.stay.has(i))],
      [CLEAR, null],
      [PALE3, this.strength(i, +sets.five.has(i))],
    ]) {
      if (to === null) {
        was = this.strength(i, +sets.others.has(i));
        const pale = 0.07;
        if (t > at) out = develop(t - at, was, pale, 0.45);
        was = pale;
        continue;
      }
      const from = at + 0.16 * chance(i, 6);
      if (t > from) out = develop(t - from, was, to, 0.54);
      was = to;
    }
    return out;
  }
  /** The pin: { x, y, z, lean }. */
  pinAt(t, pull) {
    if (t < SET) return null;
    const { others } = this,
      at_ = (h) => mid(others, this.aim, trust(h)),
      // it is pushed down from above, and stands at once
      z = t < STUCK ? 330 * (1 - ((t - SET) / (STUCK - SET)) ** 1.6) : 0;
    let p = mid([0, 0], this.others, pull),
      up = 0,
      shake = shaken.at(t - STUCK);
    for (const [at, to] of [[THIRD, at_(1)], [MOST, at_(FIVE)]]) {
      if (t <= at) break;
      const [q, high] = carried(t - at);
      p = mid(p, to, q);
      up = high;
      shake = shaken.at(t - at - 0.66);
    }
    // in the close view it leans towards us, so that its head does not cover the way
    const lean = 0.085 * shake,
      low = glide(t, IN + 0.45, IN + 1.25) * (1 - glide(t, OUT + 0.2, OUT + 1.1)) * (this.tall ? 0.26 : 0.46);
    return { x: p[0], y: p[1], z: z + up, lean: [lean, 0.45 * lean + low] };
  }
  /** The circle and the hand that draws it, at time t: { arc, hand, at }. */
  circleAt(t) {
    const parts = [[ROUND, PUSH], [ROUND2, CLEAR], [ROUND3, Infinity]],
      k = parts.findLastIndex(([a]) => t >= a);
    if (k < 0) return null;
    const [from, off] = parts[k],
      c = rounds(t - from, 0.84);
    if (c && t > off) {
      const u = pulled(t - off);
      if (u >= 1) return null;
      c.arc = [c.arc[0] + TAU * u, c.arc[1]];
    }
    return c;
  }
  /** The threads: the way of all others, the ways of the kept photos and what they say together, and the way between, on which the pin goes. */
  threads(t) {
    const out = [];
    if (t < LINE || t > FAR + 1.5) return out;
    const o = this.others,
      off = pulled(t - OUT - 0.05, 0.4),
      arrow = (end, line, head) => {
        const far = Math.hypot(...end),
          [ux, uy] = end.map((v) => v / far);
        out.push([0, 0, ...end, 0, line]);
        for (const k of [1, -1]) out.push([...end, end[0] - head * (ux * 0.86 - k * uy * 0.5), end[1] - head * (uy * 0.86 + k * ux * 0.5), 0, line]);
      },
      go = reach(t - LINE - 0.05, 0.55, 0) * (1 - off),
      away = 1 - glide(t, IN - 0.3, IN) + glide(t, BACK + 0.2, BACK + 0.9);
    if (go > 0.02 && away > 0) arrow(mid([0, 0], o, go), { wide: 1.9, alpha: Math.min(1, away), under: t > IN }, 15 * clamp(go * 3));
    if (t < GO || off >= 1) return out;
    const together = t > TURN;
    this.photos.forEach((p, k) => {
      const u = this.gone[k].at(t - this.starts(k)[1]),
        [x, y] = this.lies(k),
        g = clamp((Math.hypot(u.x, u.y) - 0.5 * KEPT) / Math.hypot(...p)) * (1 - off);
      if (g > 0.02 && Math.hypot(x, y)) out.push([0, 0, ...mid([0, 0], p, g), 0, { colour: 'red', wide: mix(1.6, 0.9, glide(t, TURN, TURN + 0.3)), alpha: mix(0.95, 0.5, glide(t, TURN, TURN + 0.3)), under: true }]);
    });
    if (together && off < 1) {
      // the arrow of the first photo, then of two, of three: with every photo it turns less
      let h = 1;
      for (let k = 0; k < FIVE - 1; k++) h += reach(t - TURN - 0.12 - STEP * k, 0.36, 0.03);
      const grown = reach(t - TURN, 0.26, 0) * (1 - off);
      if (grown > 0.02) arrow(this.mean(Math.min(FIVE, Math.max(1, h))).map((v) => v * grown), { colour: 'red', wide: 3.6, alpha: 1 }, 20 * grown);
    }
    const g = reach(t - ROAD, 0.4, 0) * (1 - off);
    if (g > 0.02) {
      // red: so far it goes with the pizza photos; blue: what it still has from all others
      const aim = this.aim,
        pin = this.pinAt(t, 1),
        [dx, dy] = [aim[0] - o[0], aim[1] - o[1]],
        long = Math.hypot(dx, dy),
        far = clamp(((pin.x - o[0]) * dx + (pin.y - o[1]) * dy) / long ** 2);
      out.push([...mid(o, aim, Math.min(far, g)), ...mid(o, aim, g), 0, { colour: 'pale', wide: 3.2, alpha: 1, under: true }]);
      if (far > 0.01) out.push([...o, ...mid(o, aim, Math.min(far, g)), 0, { colour: 'red', wide: 3.2, alpha: 1, under: true }]);
      // seven equal parts
      for (let k = 0; k <= 7; k++) if (g >= k / 7 - 1e-6) out.push([o[0] + (dx * k) / 7 - (4.5 * dy) / long, o[1] + (dy * k) / 7 + (4.5 * dx) / long, o[0] + (dx * k) / 7 + (4.5 * dy) / long, o[1] + (dy * k) / 7 - (4.5 * dx) / long, 0, { colour: 'ink', wide: 1.1, alpha: 0.9, under: true }]);
    }
    return out;
  }
  /** The phone, and how it is drawn away: { x, y, z, w, h, spin }. */
  phoneAt(t) {
    if (t > GONE + 0.46) return null;
    const { w, h } = this.phone_,
      go = drawn(this.tall ? [560, 120] : [860, 90], 0.44, 0.2).at(t - GONE);
    return { x: go.x, y: go.y, z: 0, w, h, spin: go.spin, under: true };
  }
  at(t, { calm = false, idle = Infinity, trying = null } = {}) {
    const { cards, tall, big } = this,
      yours = t >= END,
      since = (this.since = yours ? (calm ? Infinity : idle) : -1);
    this.trying_ = trying === 0;
    if (trying === null && t < TRY - 0.01) this.pull0 = 0;
    const pull = trying === 0 ? this.pull : t < PULL ? this.pull0 * +(t >= TRY - 0.005) : mix(this.pull0, 1, reach(t - PULL, PULLS, 0)),
      cam = shot(yours ? this.look : this.shots, yours ? Math.min(since, 9) : t),
      gone = t >= FAR + 1.5,
      pin = gone ? null : this.pinAt(t, pull),
      flat = { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, w: SIZE, h: SIZE, pw: BORDER, ph: BORDER, shade: 1, edge: 1, alpha: 1, ink: 1, rough: 0, wash: 0, frame: 0 };
    // while the ways are looked at, nothing else is on the table
    const there = 1 - glide(t, CLEAR + 0.1, IN) + glide(t, OUT + 0.9, OUT + 1.45),
      bare = there < 1 ? { alpha: there, shade: there, edge: there } : {};
    for (let i = 0; i < ALL; i++) {
      const o = gone ? null : this.spot(i, t);
      cards.set(i, o ? { ...flat, ...o, front: picture(0, i), own: 1.7 * i, ...this.ink(i, t, pin ? [pin.x, pin.y] : [0, 0]), ...bare } : { alpha: 0 });
    }
    // on the screen of the phone
    const phone = this.phoneAt(t),
      { cols, rows, size, top } = this.phone_;
    for (let k = 0; k < TAUGHT; k++) {
      const u = (t - FOUND - 0.05 * k) / 0.2;
      if (!phone || k >= cols * rows || u <= 0) {
        cards.set(AT.taught + k, { alpha: 0 });
        continue;
      }
      const e = glide(u, 0, 1),
        dx = ((k % cols) - (cols - 1) / 2) * (size + 3.4) + (tall ? 0 : 5),
        dy = top + (Math.floor(k / cols) + 0.5) * (size + 3.4),
        [c, s_] = [Math.cos(phone.spin), Math.sin(phone.spin)];
      cards.set(AT.taught + k, { ...flat, x: phone.x + c * dx - s_ * dy, y: phone.y + s_ * dx + c * dy, z: PHONE.thick + 0.1, spin: phone.spin, w: size * (0.7 + 0.3 * e), h: size * (0.7 + 0.3 * e), pw: 1, ph: 1, alpha: clamp(3 * u), shade: 0, edge: 0, front: k || !big ? picture(0, ALL + k) : big[0] });
    }
    for (let n = 0; n < NEW; n++) {
      const j = Math.floor(n / 4),
        [px, py] = this.dishes[n],
        u = slid(t - PUSH - j * EVERY - 0.01 * (n % 4), 0.62) - 1,
        far = u * (430 + 40 * chance(n, 2));
      cards.set(AT.dish + n, {
        ...flat, x: px + (tall ? 0 : far), y: py - (tall ? far : 0), z: 0.7 + 0.8 * (n % 4) + (n % 3) * 0.1, spin: 0.22 * (chance(n, 5) - 0.5) - 0.3 * u * (chance(n, 6) - 0.5),
        alpha: +(t > PUSH && !gone), front: picture(0, AT.dish + n), own: n, ...bare, ...develop(t - PALE2 - 0.14 * chance(n), 1, 0.13, 0.54),
      });
    }
    // the kept photos: each is put down at the old place, goes to its new one, and is taken away in the end
    for (let k = 0; k < FIVE; k++) {
      const [at, start] = this.starts(k),
        u = t - OUT - 0.04 * k;
      let o = t > at - 0.12 && u < 0.4 ? this.put[k].at(t - at) : null;
      if (o) {
        const go = this.gone[k].at(t - start);
        o = { ...o, x: o.x + go.x, y: o.y + go.y, z: o.z + 0.7 + 0.2 * k, spin: o.spin + go.spin + 0.04 * (chance(k, 5) - 0.5) };
        if (u > 0) {
          const g = drawn([0.3 * (o.x - 100), 620], 0.4, 0.4 * (chance(k, 7) - 0.5)).at(u);
          o = { ...o, x: o.x + g.x, y: o.y + g.y, spin: o.spin + g.spin };
        }
      }
      cards.set(AT.saved + k, o ? { ...flat, ...o, w: KEPT, h: KEPT, front: big ? big[1 + k] : picture(0, 0) } : { alpha: 0 });
    }
    this.answers(t, yours, flat);
    // the small flag stands at the pin and always faces us; far away it is larger, so that it can always be read
    const lean = (cam.pitch * Math.PI) / 180,
      larger = (1 + (1.6 / cam.zoom) ** 4) ** 0.25,
      near = glide(t, IN + 0.3, IN + 1.3) * (1 - glide(t, OUT + 0.1, OUT + 1.2)),
      beside = Math.max(clamp((cam.pitch - 28) / 12), near),
      head = pin && [pin.x + pin.lean[0] * PIN.high, pin.y + pin.lean[1] * PIN.high];
    cards.set(AT.flag, pin ? { x: head[0] + 35 * beside * larger, y: head[1] - 2 * Math.cos(lean) - 23 * larger * (1 - beside), z: pin.z + PIN.high - 24 * Math.sin(lean) - 3, w: 48 * larger, h: 21 * larger, axis: Math.PI / 2, turn: lean, spin: 0, front: this.flag ?? -1, ink: 1, pw: 1, ph: 1, alpha: 1 - +tall * near, shade: 0.5 } : { alpha: 0 });
    const circle = gone ? null : this.circleAt(t),
      ties = [...(yours ? this.rail(since) : this.threads(t))],
      mine = yours ? this.pinNow(since) : null,
      say = yours
        ? { text: this.told(), alpha: glide(since, THERE, THERE + 0.3), key: this.touched ? this.told() : 'yours', loud: this.told().replace(/<\/?b>/g, '').replace(/<br>/g, ' ') }
        : trying === 0
          ? { text: this.asks(), alpha: 1, key: `try ${this.pull > 0.985}` }
          : saying(this.lines, t);
    return {
      cam, cards, floor: 1, say, words: this.words(t, yours, since),
      white: yours ? { ...margins(this.turn, 0), ...this.white, bottom: mix(this.white.bottom, this.tall ? 216 : 172, glide(since, 0, 0.6)) } : this.white,
      ...(phone && { phone }),
      ...((pin || mine) && { pin: pin ? { ...pin, big: larger } : mine }),
      ...(circle && pin && { circle: [pin.x, pin.y, this.R, ...circle.arc], ...(circle.hand > 0 && { hand: [pin.x + this.R * circle.hand * Math.cos(circle.at), pin.y + this.R * circle.hand * Math.sin(circle.at)] }) }),
      ...(ties.length && { ties }),
      rings: trying === 0 && pin ? [[pin.x, pin.y, (tall ? 24 : 27) / Math.min(1, cam.zoom), 1]] : mine ? [[mine.x, mine.y, 19 / Math.min(1, cam.zoom), glide(since, THERE - 0.6, THERE - 0.2)]] : [],
      live: yours && since < THERE + 0.4,
    };
  }

  /* ---------- the 100 answers ---------- */
  /** Every photo is printed if its dish is named right, and pale if it is not. */
  answers(t, yours, flat) {
    const { tests, stop, was, cards } = this,
      show = (i, n) => +(this.rank[i] < n),
      n = (k) => tests[k].borrow;
    for (let i = 0; i < TESTS; i++) {
      if (t < FAR) {
        cards.set(AT.test + i, { alpha: 0 });
        continue;
      }
      const [x, y] = this.cell(i),
        late = 0.3 * chance(i, 33),
        // in the film: the places stay; then they move like all others; then five kept photos for each dish
        [from, to, u] = yours ? [n(was), n(stop), this.clock - late] : t < PRINT2 ? [n(0), n(1), t - PRINT - late] : [n(1), n(FIVE_), t - PRINT2 - late],
        [a, z] = [show(i, from), show(i, to)],
        d = develop(u, a ? 1 : 0.15, z ? 1 : 0.15, 0.5);
      cards.set(AT.test + i, {
        ...flat, x, y, w: 60, h: 60, spin: 0.03 * (chance(i, 34) - 0.5), front: picture(0, this.shown(i)), own: 1.7 * i, ...d,
      });
    }
  }
  /** Which photo stands for answer i. */
  shown(i) {
    return (i * 37 + 11) % ALL;
  }
  words(t, yours, since) {
    /** Words come and go in a fifth of a second. */
    const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));
    const out = [],
      { tall, tests, turn } = this;
    const p = this.phoneAt(t);
    if (p) {
      const n = clamp(Math.floor((t - TYPE) / LETTER) + 1, 0, 5) * +(t >= TYPE),
        [c, s_] = [Math.cos(p.spin), Math.sin(p.spin)],
        put = (s, dx, dy, o) => out.push({ s, x: p.x + c * dx - s_ * dy, y: p.y + s_ * dx + c * dy, z: PHONE.thick, spin: p.spin, top: true, align: 0, ...o });
      const [x, y] = tall ? [-56, -99] : [-99, -50];
      put('Photo search', x, y, { size: 7.6, colour: 'blue' });
      if (n) put('pizza'.slice(0, n), x, y + (tall ? 25 : 20), { size: tall ? 21 : 18 });
    }
    // where the ways part
    if (t > IN + 1.2 && t < OUT + 0.4) {
      const off = 1 - glide(t, OUT - 0.02, OUT + 0.2),
        near = t < BACK + 0.6,
        size = turn.two / (near ? this.shots[4][1].zoom : this.waysZoom),
        o = this.others,
        aim = this.aim,
        gone = near ? word(t, GO + 0.42, BACK + 0.25) : word(t, BACK + 0.95),
        put = (text, px, py, o) => out.push({ s: text, x: px, y: py, size, align: 0, top: true, ...o, alpha: off * o.alpha });
      put('old place', tall ? -8 : -10 / (near ? 1.4 : 1), tall ? 0.9 * size : 0.35 * size, { align: 1, alpha: gone });
      if (!near) {
        if (tall) ['like all', 'other photos'].forEach((s, k) => put(s, 26, (0.1 + 1.1 * k) * size, { colour: 'blue', alpha: gone }));
        else put('like all other photos', o[0] - 22, o[1] - 6, { colour: 'blue', align: 1, alpha: gone });
        const one = word(t, THIRD + 0.5, MOST + 0.15),
          five = word(t, MOST + 0.6);
        // beside the middle of the road
        const [x, y] = mid(o, aim, 0.32);
        for (const [alpha, lines] of [[one, ['1 photo:', 'a third of the way']], [five, ['5 photos:', '5 of 7 parts of the way,', 'the rest like all others']]])
          lines.forEach((s, k) => put(s, tall ? o[0] + 10 : x + 48, tall ? y + (1.15 * (k - lines.length) - 4.8) * size : y + (1.15 * k - 0.6) * size, { alpha, align: +tall, colour: k > 1 ? 'blue' : 'red' }));
      }
    }
    if (t >= FAR) {
      const { W, x } = this.field,
        zoom = yours ? mix(this.shots.at(-1)[1].zoom, this.mine.zoom, glide(since, RISE, THERE)) : this.shots.at(-1)[1].zoom,
        size = (tall ? 19 : 24) / zoom,
        y = -65 / 2 - (tall ? 18 : 15),
        // at the left what is there; at the right, or on a tall picture above it, what it is compared with
        left = (s, alpha = 1, colour = 'ink') => out.push({ s, x: x - W / 2 + 4, y, size, align: 0, alpha, colour }),
        right = (s, alpha, colour = 'blue') => out.push({ s, x: tall ? x - W / 2 + 4 : x + W / 2 - 4, y: y - (tall ? 1.35 * size : 0), size, align: +!tall, colour, alpha });
      if (!yours) {
        // the three ways, one after the other, and how many answers each has right
        const low = (TESTS / (tall ? 10 : 20) - 0.5) * 65;
        [['left alone', 0, word(t, FAR + 1.2), 'ink'], ['moved like all others', 1, word(t, PRINT + 0.4), 'ink'], ['with five old photos each', FIVE_, word(t, PRINT2 + 0.4), 'blue']].forEach(([s, k, alpha, colour], i) => {
          if (tall) return out.push({ s: `${tests[k].borrow} in 100 right`, x: x - W / 2 + 4, y: low + (1.6 + 1.5 * i) * size, size, align: 0, alpha, colour }, { s, x: x + W / 2 - 4, y: low + (1.6 + 1.5 * i) * size, size: 0.78 * size, align: 1, alpha, colour });
          const at = x - W / 2 + 4 + (i * W) / 3;
          out.push({ s: `${tests[k].borrow} in 100 right`, x: at, y: low + 2.1 * size, size: 1.35 * size, align: 0, alpha, colour }, { s, x: at, y: low + 3.35 * size, size: 0.9 * size, align: 0, alpha, colour });
        });
      } else {
        left(`${tests[this.stop].borrow} of 100 right`);
        const a = glide(since, THERE - 0.4, THERE),
          { x: X, half, y: Y } = this.thread,
          less = (tall ? 12.5 : 15) / this.mine.zoom,
          two = turn.two / this.mine.zoom,
          at = (u) => X - half + 2 * half * u,
          m = tests[this.stop];
        tests.forEach((o, i) => out.push({ s: i ? String(o.h) : tall ? 'stays' : 'the pin stays', x: at(o.u) + (tall && i === 7 ? 10 : 0), y: Y + (tall ? 36 : 29), size: less, align: 0.5, alpha: a, colour: i === this.stop ? 'blue' : 'ink' }));
        const n = m.h === 'all' ? this.about : m.h;
        out.push({ s: this.stop ? `${n || 'no'} old photo${n === 1 ? '' : 's'} per dish` : '', x: tall ? clamp(at(this.u), x - 185, x + 185) : clamp(at(this.u), at(-0.1), at(0.96)), y: Y - 27 / this.mine.zoom, size: two, align: 0.5, alpha: a * +(this.stop > 0), colour: 'blue' });
      }
    }
    return out;
  }

  /* ---------- your turn ---------- */
  rest() {
    this.stop = this.was = FIVE_; // as the film leaves it
    this.clock = 9; // seconds since the last change
    this.u = this.tests[FIVE_].u; // where the pin stands on its thread, 0 to 1
    this.v = 0;
    this.held = null;
    this.touched = false;
  }
  rail(since) {
    const { x, half, y } = this.thread,
      a = glide(since, THERE - 0.6, THERE - 0.2),
      at = (u) => x - half + 2 * half * u,
      out = [[at(0), y, at(1), y, 0, { colour: 'pale', wide: 1.2, alpha: a }], [at(0), y, at(Math.max(0, this.u)), y, 0, { wide: 1.6, alpha: a }]];
    this.tests.forEach((o, i) => out.push([at(o.u), y - 6, at(o.u), y + 6, 0, { colour: o.u <= this.u + 0.005 && i ? 'blue' : 'pale', wide: 1.3, alpha: a }]));
    return out;
  }
  pinNow(since) {
    const { x, half, y } = this.thread,
      a = glide(since, THERE - 0.6, THERE - 0.2);
    return { x: x - half + 2 * half * this.u, y, z: 0, big: 1.1 / Math.min(1, this.mine.zoom), alpha: a, lean: this.upright(x - half + 2 * half * this.u, y) };
  }
  /** How far the pin leans so that its head is seen over its point: it stands at the edge of the picture. */
  upright(x, y) {
    const l = lens(this.mine, this.w, this.h, this.free),
      [X, Y] = l.touch(...l.see(x, y, 0).slice(0, 2), PIN.high);
    return [(X - x) / PIN.high + 0.1 * clamp(this.v, -1, 1), (Y - y) / PIN.high];
  }
  told() {
    const { h, borrow } = this.tests[this.stop];
    if (!this.touched) return 'How many old photos should we keep<br>of each dish? Pull the pin.';
    if (!this.stop) return `The app was updated, but the places stay:<br>only ${b(borrow)} in 100 are right.`;
    if (h === 0) return `No old photos: every place moves like all others.<br>${b(borrow)} in 100 are right.`;
    if (h === 'all') return `All ${this.about} old photos of each dish: ${b(borrow)}.<br>Hardly more than with five.`;
    return `${h} old photo${h > 1 ? 's' : ''} per dish: ${b(borrow)} in 100 right.<br>It goes ${h} of ${h + 2} parts its own way.`;
  }
  /** To stop k. */
  set(k) {
    this.touched = true;
    if (k === this.stop) return;
    Object.assign(this, { was: this.stop, stop: k, clock: 0 });
    this.speak?.();
  }
  /** Shows the next one; after the last it begins anew. */
  another() {
    this.set((this.stop + 1) % STOPS.length);
  }

  /* ---------- the hand ---------- */
  asks() {
    return this.pull > 0.985 ? `Moved like all other photos,<br>the pin finds only ${b(this.count.others)} pizzas.` : 'Does pizza move like all other photos?<br>Pull the pin along the blue line.';
  }
  drop() {
    this.pull0 = this.pull;
    this.pull = this.stood = 0;
    this.held = null;
  }
  /** What is under the pointer: the pin, or a stop of the thread. */
  under(e, l, t) {
    const wide = e.pointerType === 'touch' ? 34 : 26,
      near = (x, y, z = 0) => (([a, c]) => Math.hypot(a - e.clientX, c - e.clientY) < wide)(l.see(x, y, z));
    if (this.trying_) {
      const [x, y] = mid([0, 0], this.others, this.pull);
      return near(x, y) || near(x, y, PIN.high) ? 'pull' : null;
    }
    if (t < END || this.since < THERE - 0.2) return null;
    const { x, half, y } = this.thread,
      [X, Y] = l.touch(e.clientX, e.clientY),
      u = (X - x + half) / (2 * half);
    return near(x - half + 2 * half * this.u, y) || (Math.abs(Y - y) < 26 / Math.min(1, this.mine.zoom) && u > -0.24 && u < 1.03) ? 'u' : null;
  }
  hover(e, l, t) {
    const what = this.under(e, l, t);
    return what ? (what === 'pull' ? 'grab' : 'ew-resize') : '';
  }
  down(e, l, t) {
    const what = this.under(e, l, t);
    if (!what) return false;
    this.held = what;
    this.move(e, l);
    return true;
  }
  move(e, l) {
    if (!this.held) return;
    const [x, y] = l.touch(e.clientX, e.clientY);
    if (this.held === 'pull') {
      const [a, c] = this.others;
      this.pull = clamp((x * a + y * c) / (a * a + c * c));
      this.stood = 0;
      return;
    }
    const { x: X, half } = this.thread;
    this.u = clamp((x - X + half) / (2 * half), this.tests[0].u, this.tests.at(-1).u);
    this.set(this.tests.reduce((k, o, i) => (Math.abs(o.u - this.u) < Math.abs(this.tests[k].u - this.u) ? i : k), 0));
  }
  up() {
    this.held = null;
  }
  key(e, t) {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (this.trying_ && by) {
      this.pull = clamp(this.pull + 0.125 * by);
      this.stood = 0;
      return true;
    }
    if (t < END || !by || !e.target?.classList?.contains('turn')) return false;
    this.set(clamp(this.stop + by, 0, STOPS.length - 1));
    return true;
  }
  tick(dt, t) {
    this.stood += dt;
    if (t < END) {
      if (this.touched) this.rest();
      return false;
    }
    const before = this.clock;
    this.clock = Math.min(99, this.clock + dt);
    const to = this.tests[this.stop].u;
    if (this.held !== 'u' && (this.u !== to || this.v)) [this.u, this.v] = spring([this.u, this.v], to, dt, 3, 0.75);
    return before < 1 || (this.held !== 'u' && this.u !== to);
  }

  /** The first thing: the phone. */
  get door() {
    return { x: 0, y: 0, w: this.phone_.w };
  }
}
