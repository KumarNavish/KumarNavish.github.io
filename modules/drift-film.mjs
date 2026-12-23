/* The film of the pizza, as a pure function of time. A pin stands for what the AI remembers of pizza: the middle of all pizza photos it has seen. A circle
 * round it holds the 60 of 1,440 photos that are nearest to it, exactly as measured. New dishes push every photo to another place, and the pin has to
 * be moved without learning again. Two things can show the way: how all other photos moved, and how the few saved pizza photos moved. With h saved
 * photos the pin goes h / (h + 2) of the way from the first to the second.
 * Drawn from numbers: where the pin stands and where each saved photo points, seen from above the plane of the two ways (D.ways); who lies in the
 * circle. Laid out for the eye: where in or outside the circle a photo lies (scripts/pizza-table.mjs).
 * In the end, and in "Your turn", 100 photos stand for 100 answers in a larger test with 100 dishes. data/drift is described in drift.mjs,
 * how things move: nature.mjs. */
import { Cards, clamp, fill, lens, mix, picture } from './stage.mjs';
import { chance, freePart, glide, saying, shot } from './film.mjs';
import { develop, drawn, layOut, reach, spring, tremble } from './nature.mjs';
import { margins, settle, turnPart } from './turn.mjs';
import { PIN } from './pin.mjs';

const SIZE = 54,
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
const NEAR = 1.3,
  LAY = NEAR + 1.35, // a hand lays down the others
  SET = LAY + 1.48, // the pin is pushed in
  STUCK = SET + 0.26,
  IDEA = STUCK + 0.6, // The pin marks their middle.
  AWAY = after(IDEA), // the photos are taken away
  UP = AWAY + 0.72, // one heavy move back
  DISHES = UP + 1.38, // all dishes are laid
  ROUND = DISHES + 1.72, // a thread at the pin draws the circle
  PALE = ROUND + 0.86,
  COUNT = PALE + 0.7, // Search for pizza ... 22
  PUSH = after(COUNT), // new dishes: five handfuls are pushed in
  EVERY = 0.43,
  MOVED = PUSH + 2.53, // It sees every photo differently. The pin stays.
  ROUND2 = after(MOVED),
  PALE2 = ROUND2 + 0.86,
  COUNT2 = PALE2 + 0.72, // Now only 16
  LINE = after(COUNT2), // the way of all others is laid down
  TRY = LINE + 0.7, // the visitor's hand,
  PULL = TRY + 0.1, // or the film's own
  PULLS = 1.02,
  WORSE = PULL + PULLS + 0.35, // Only 11
  CLEAR = after(WORSE), // the circle is pulled off, the photos bleach
  IN = CLEAR + 0.5,
  SAVE = IN + 1.4, // one saved photo is put down
  ONE = SAVE + 0.85, // It hints where the pizzas went.
  THIRD = after(ONE), // the pin goes a third of the way
  MORE = THIRD + 1.6, // four more
  MOST = MORE + 1.05,
  AGREE = MOST + 1.45, // Five are a better guide
  OUT = after(AGREE),
  ROUND3 = OUT + 1.44,
  PALE3 = ROUND3 + 0.86,
  WON = PALE3 + 0.72, // 26
  FAR = after(WON),
  TEST = FAR + 1.52, // 100 dishes: 14
  PRINT = after(TEST), // one photo each: 32 on their own,
  BLUE = PRINT + 0.82, // and three more thanks to the others
  LAST = BLUE + 0.6,
  FULL = after(LAST), // five photos each
  ALMOST = FULL + 0.81, // almost as well as all
  END = +after(ALMOST, 0.1).toFixed(1);
export const T = { NEAR, LAY, SET, IDEA, AWAY, UP, DISHES, ROUND, PALE, COUNT, PUSH, MOVED, ROUND2, PALE2, COUNT2, LINE, TRY, PULL, WORSE, CLEAR, IN, SAVE, ONE, THIRD, MORE, MOST, AGREE, OUT, ROUND3, WON, FAR, TEST, PRINT, BLUE, LAST, FULL, ALMOST, END };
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
const ONE_ = STOPS.indexOf(1),
  FIVE_ = STOPS.indexOf(5);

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
    // the right answers in 100, for every stop of the pin: borrowing from all others, and with a separate way for every dish
    const { never, borrow, own, about } = D.dishes;
    this.about = about;
    this.tests = STOPS.map((h, k) => ({ h, u: k ? trust(h === 'all' ? about : h) : -0.17, borrow: Math.round(k ? borrow[k - 1] : never), own: Math.round(k ? own[k - 1] : never) }));
    // which photos are the right ones is an example: in this order
    this.order = Array.from({ length: TESTS }, (_, i) => i).sort((i, j) => chance(i, 21) - chance(j, 21));
    this.rank = Array(TESTS);
    this.order.forEach((i, n) => (this.rank[i] = n));
    this.length = END;
    this.chapters = [
      { name: 'Its memory', at: 0, still: AWAY - 0.05 },
      { name: 'New dishes', at: AWAY, still: LINE - 0.05 },
      { name: 'All others', at: LINE, still: CLEAR - 0.05 },
      { name: 'Old photos', at: CLEAR, still: FAR - 0.05 },
      { name: '100 dishes', at: FAR, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    const c = this.count,
      [, , one] = this.tests;
    this.lines = [
      [IDEA, AWAY + 0.3, 'An AI saw 30 pizzas. It remembers<br>only their middle: the pin.'],
      [COUNT, PUSH + 0.3, `Search for pizza: the 60 photos closest<br>to the pin. ${b(c.before)} are pizza.`],
      [MOVED, ROUND2 + 0.3, 'New dishes change how it sees every photo.<br>The pin stays at the old place.'],
      [COUNT2, LINE + 0.3, `Now only ${b(c.stay)} are pizza.<br>And most old photos are deleted.`],
      [WORSE, CLEAR + 0.3, `Worse: only ${b(c.others)} are pizza.<br>Pizza did not move like the rest.`],
      [ONE, THIRD + 0.3, 'One old pizza photo was kept.<br>It hints where the pizzas went.'],
      [AGREE, OUT + 0.3, 'Five are a better guide. So the pin<br>goes much further towards them.'],
      [WON, FAR + 0.3, `With five old photos, ${b(c.five)} are pizza.`],
      [TEST, PRINT + 0.2, 'Now 100 dishes. The AI sees a photo<br>and must name the dish.'],
      [LAST, FULL + 0.2, `One old photo per dish: alone, ${b(one.own)} right.<br>Borrowing from the others, ${b(one.borrow)}.`],
      [ALMOST, END, 'Five old photos per dish do almost<br>as well as all.'],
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
        return { part: v / all, start: PUSH + 0.16 + j * EVERY + far / 3600 + 0.035 * chance(i, j), T: Math.max(0.2, Math.sqrt((2 * total * v) / all / 2300)) * (0.85 + 0.5 * chance(i, 13 + j)), side: j < 4 ? 9 * (chance(i, 11 + j) - 0.5) : 0, spin: j < 4 ? 0.1 * (chance(i, 17 + j) - 0.5) : 0 };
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
    this.aims = [1, FIVE].map((n) => at(this.ways.aim(n)));
    this.stands = [1, FIVE].map((n) => at(this.ways.pin(n)));
    // the pizzas it learns from: round the place of the pin
    this.taught = Array.from({ length: TAUGHT }, (_, n) => {
      const r = 39 * Math.sqrt(n + 1.6),
        a = 2.45 + n * 2.39996;
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    const [x0, y0] = this.taught[0],
      box = [free[0], free[1] - (tall ? 20 : 14), free[2], free[3] - (tall ? 0 : 0)],
      over = (W, H, x, y, o) => settle({ box }, free, W, H, { x, y, ...o }),
      near = { x: 4, y: 6, zoom: tall ? fill(free, 440, 420) : fill(free, 540, 372), pitch: 43, yaw: 5, blur: 40, focus: [0, 0, 0] },
      one = { x: x0 + 1, y: y0 - 2, zoom: fill(free, 86, 74), pitch: 45, yaw: 14, blur: 62, focus: [x0, y0, 0] },
      all = tall ? over(806, 1140, 44, -22, { blur: 12 }) : over(1140, 806, 22, 44, { blur: 12 }),
      // where the ways part: the old place of the pin, the way of the others, the photos
      ways = tall ? over(400, 400, -20, -105, { blur: 14 }) : over(560, 392, 118, -30, { blur: 14 });
    this.test(tall);
    const { W, x, y0: top, H } = this.field,
      field = over(W, H, x, top + H / 2, { blur: 0 });
    this.white = tall ? { ...margins(turn, h), bottom: 158, top: 60 } : { top: 62, bottom: 176, soft: 14 };
    this.shots = [[0, one], [NEAR, one], [LAY, near], [UP, near], [UP + 1.35, all], [IN, all], [IN + 1.4, ways], [OUT, ways], [OUT + 1.4, all], [FAR, all], [FAR + 1.5, field]];
    // your turn: the same photos, and the thread on which the pin goes
    const line = this.thread;
    this.mine = settle(turn, free, W, line.y + (tall ? 92 : 62) - top, { x, y: (top + line.y + (tall ? 92 : 62)) / 2, blur: 0 });
    this.look = [[0, field], [RISE, field], [THERE, this.mine]];
    this.lay(w, h, near, all);
    return free;
  }
  /** Everything that a hand lays down comes from the edge of the table where the visitor sits: there the picture ends. */
  lay(w, h, near, all) {
    const edge = (cam, u, more) => {
        const [x, y] = lens(cam, w, h, this.free).touch(w * u, h - 110);
        return [x, y + more];
      },
      two = (cam, more) => [edge(cam, 0.72, more), edge(cam, 0.28, more)];
    this.first = layOut(this.taught.slice(1), { hands: two(near, 60), every: 0.26, size: 7, seed: 3 });
    this.laid = layOut(this.place[0], { hands: two(all, 130), every: 0.092, size: 15, seed: 8 });
    const [x, y] = this.photos[2];
    this.put = this.photos.map((p, k) => layOut([p], { hands: [[x + 40, y + 520]], every: 0.2, size: 1, seed: 11 + k })[0]);
  }
  /** The 100 photos of the larger test, 20 or 10 to a row, and under them the thread. */
  test(tall) {
    const cols = tall ? 10 : 20,
      P = 65,
      x = 2600,
      rows = TESTS / cols;
    this.cell = (i) => [x + ((i % cols) - (cols - 1) / 2) * P + 2 * (chance(i, 31) - 0.5), Math.floor(i / cols) * P + 2 * (chance(i, 32) - 0.5)];
    this.field = { W: cols * P + 8, x, y0: -P / 2 - (tall ? 62 : 46), H: rows * P + (tall ? 80 : 60) };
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
    return this.pizza[i] ? mix(0.36, 1, near) : mix(0.13, 0.4, near);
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
      [PALE, this.strength(i, +sets.before.has(i))],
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
    const [one, five] = this.stands,
      // it is pushed down from above, and stands at once
      z = t < STUCK ? 330 * (1 - ((t - SET) / (STUCK - SET)) ** 1.6) : 0;
    let p = mid([0, 0], this.others, pull),
      up = 0,
      shake = shaken.at(t - STUCK);
    for (const [at, to] of [[THIRD + 0.22, one], [MOST + 0.22, five]]) {
      if (t <= at) break;
      const [q, high] = carried(t - at);
      p = mid(p, to, q);
      up = high;
      shake = shaken.at(t - at - 0.66);
    }
    const lean = 0.085 * shake;
    return { x: p[0], y: p[1], z: z + up, lean: [lean, 0.45 * lean] };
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
  /** The threads: the way of all others, the ways of the saved photos, and the one from the first to the second on which the pin goes. */
  threads(t, pin) {
    const out = [];
    if (t < LINE || t > FAR + 1.5) return out;
    const o = this.others,
      off = pulled(t - OUT - 0.05, 0.4),
      far = Math.hypot(...o),
      go = reach(t - LINE - 0.05, 0.6, 0) * (1 - off),
      end = mid([0, 0], o, go),
      line = { wide: 1.7, alpha: 1, under: t > IN };
    if (go > 0.02) {
      out.push([0, 0, ...end, 0, line]);
      const [ux, uy] = o.map((v) => v / far),
        s = 15 * clamp(go * 3);
      for (const k of [1, -1]) out.push([...end, end[0] - s * (ux * 0.86 - k * uy * 0.5), end[1] - s * (uy * 0.86 + k * ux * 0.5), 0, line]);
    }
    if (t < SAVE || off >= 1) return out;
    this.photos.forEach((p, k) => {
      const start = (k ? MORE + 0.13 * k : SAVE) + 0.42,
        g = reach(t - start, 0.42, 0) * (1 - off);
      if (g > 0.02) out.push([0, 0, ...mid([0, 0], p, g), 0, { colour: 'red', wide: 1.1, alpha: 0.9, under: true }]);
    });
    // from where the others lead to where the saved photos lead: in h + 2 equal parts
    if (t > THIRD) {
      const h = t < MOST ? 1 : FIVE,
        aim = this.aims[h > 1 ? 1 : 0],
        g = h > 1 ? reach(t - MOST, 0.45, 0) : reach(t - THIRD, 0.45, 0) * (1 - pulled(t - MORE, 0.35));
      const g1 = g * (1 - off);
      if (g1 > 0.02) {
        out.push([...o, ...mid(o, aim, g1), 0, { colour: 'ink', wide: 1.1, alpha: 0.9, under: true }]);
        const n = Math.hypot(aim[0] - o[0], aim[1] - o[1]),
          [nx, ny] = [-(aim[1] - o[1]) / n, (aim[0] - o[0]) / n];
        for (let k = 0; k <= h + 2; k++) {
          const [x, y] = mid(o, aim, k / (h + 2));
          if (g1 >= k / (h + 2) - 0.001) out.push([x - 5 * nx, y - 5 * ny, x + 5 * nx, y + 5 * ny, 0, { colour: 'ink', wide: 1.3, alpha: 1 }]);
        }
      }
    }
    return out;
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
    for (let k = 0; k < TAUGHT; k++) {
      const front = k || !big ? picture(0, ALL + k) : big[0],
        [px, py] = this.taught[k],
        lies = 0.13 * (chance(k, 3) - 0.5);
      let o = null;
      if (t < UP) {
        // the first one lies there; the others are laid round it; two hands draw them all away
        const group = (py > 20 ? 0 : 0.13) + (px > 0 ? 0 : 0.07) + 0.05 * chance(k, 2),
          u = t - AWAY - group;
        if (!k) o = { x: px, y: py, spin: lies };
        else if (t > LAY + this.first[k - 1].start) o = this.first[k - 1].at(t - LAY);
        if (o && k) o.spin += lies;
        if (o && u > 0) {
          const g = drawn([-0.45 * px + (px > 0 ? 120 : -120), 640], 0.5, 0.5 * (chance(k, 7) - 0.5)).at(u);
          o = { ...o, x: o.x + g.x, y: o.y + g.y, spin: o.spin + g.spin, z: 0.5 + 3 * chance(k, 4), alpha: +(u < 0.5) };
        }
      }
      cards.set(AT.taught + k, o ? { ...flat, ...o, front } : { alpha: 0 });
    }
    for (let n = 0; n < NEW; n++) {
      const j = Math.floor(n / 4),
        [px, py] = this.dishes[n],
        u = slid(t - PUSH - j * EVERY - 0.01 * (n % 4), 0.4) - 1,
        far = u * (430 + 40 * chance(n, 2));
      cards.set(AT.dish + n, {
        ...flat, x: px + (tall ? 0 : far), y: py - (tall ? far : 0), z: 0.7 + 0.8 * (n % 4) + (n % 3) * 0.1, spin: 0.22 * (chance(n, 5) - 0.5) - 0.3 * u * (chance(n, 6) - 0.5),
        alpha: +(t > PUSH && !gone), front: picture(0, AT.dish + n), own: n, ...bare, ...develop(t - PALE2 - 0.14 * chance(n), 1, 0.13, 0.54),
      });
    }
    // the saved photos: each is put down where it says that pizza is now, and taken away again
    for (let k = 0; k < FIVE; k++) {
      const start = k ? MORE + 0.13 * k : SAVE,
        own = this.put[k],
        u = t - OUT - 0.04 * k;
      let o = t > start && u < 0.4 ? own.at(t - start + own.start) : null;
      if (o) {
        o = { ...o, z: o.z + 0.7 + 0.2 * k, spin: o.spin + 0.05 * (chance(k, 3) - 0.5) };
        if (u > 0) {
          const g = drawn([0.3 * (o.x - 100), 620], 0.4, 0.4 * (chance(k, 7) - 0.5)).at(u);
          o = { ...o, x: o.x + g.x, y: o.y + g.y, spin: o.spin + g.spin };
        }
      }
      cards.set(AT.saved + k, o ? { ...flat, ...o, front: big ? big[1 + k] : picture(0, 0) } : { alpha: 0 });
    }
    this.answers(t, yours, flat);
    // the small flag stands at the pin and always faces us; far away it is larger, so that it can always be read
    const lean = (cam.pitch * Math.PI) / 180,
      larger = (1 + (1.6 / cam.zoom) ** 4) ** 0.25,
      near = glide(t, IN + 0.3, IN + 1.4) * (1 - glide(t, OUT + 0.1, OUT + 1.2)),
      beside = Math.max(clamp((cam.pitch - 28) / 12), near),
      head = pin && [pin.x + pin.lean[0] * PIN.high, pin.y + pin.lean[1] * PIN.high];
    cards.set(AT.flag, pin ? { x: head[0] + 35 * beside * larger, y: head[1] - 2 * Math.cos(lean) - 23 * larger * (1 - beside), z: pin.z + PIN.high - 24 * Math.sin(lean) - 3, w: 48 * larger, h: 21 * larger, axis: Math.PI / 2, turn: lean, spin: 0, front: this.flag ?? -1, ink: 1, pw: 1, ph: 1, alpha: 1 - +tall * near, shade: 0.5 } : { alpha: 0 });
    const circle = gone ? null : this.circleAt(t),
      ties = [...(yours ? this.rail(since) : this.threads(t, pin)), ...this.edges(t, yours)],
      mine = yours ? this.pinNow(since) : null,
      say = yours
        ? { text: this.told(), alpha: glide(since, THERE, THERE + 0.3), key: this.touched ? this.told() : 'yours', loud: this.told().replace(/<\/?b>/g, '').replace(/<br>/g, ' ') }
        : trying === 0
          ? { text: this.asks(), alpha: 1, key: `try ${this.pull > 0.985}` }
          : saying(this.lines, t);
    return {
      cam, cards, floor: 1, say, words: this.words(t, yours, since),
      white: yours ? { ...margins(this.turn, 0), ...this.white, bottom: mix(this.white.bottom, this.tall ? 216 : 172, glide(since, 0, 0.6)) } : this.white,
      ...((pin || mine) && { pin: pin ? { ...pin, big: larger } : mine }),
      ...(circle && pin && { circle: [pin.x, pin.y, this.R, ...circle.arc], ...(circle.hand > 0 && { hand: [pin.x + this.R * circle.hand * Math.cos(circle.at), pin.y + this.R * circle.hand * Math.sin(circle.at)] }) }),
      ...(ties.length && { ties }),
      rings: trying === 0 && pin ? [[pin.x, pin.y, (tall ? 24 : 27) / Math.min(1, cam.zoom), 1]] : mine ? [[mine.x, mine.y, 19 / Math.min(1, cam.zoom), glide(since, THERE - 0.6, THERE - 0.2)]] : [],
      live: yours && since < THERE + 0.4,
    };
  }

  /* ---------- the 100 answers ---------- */
  /** Every photo is printed if its dish is named right, and red if it is not. */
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
        // in the film: the pins stay; one photo, each dish on its own; the same, and what the others give; five photos
        [from, to, u] = yours ? [n(was), n(stop), this.clock - late] : t < BLUE ? [n(0), tests[ONE_].own, t - PRINT - late] : t < FULL ? [tests[ONE_].own, n(ONE_), t - BLUE - 0.2 * late] : [n(ONE_), n(FIVE_), t - FULL - late],
        [a, z] = [show(i, from), show(i, to)],
        d = develop(u, a ? 1 : 0.13, z ? 1 : 0.13, 0.5),
        e = glide(u, 0, 0.45);
      cards.set(AT.test + i, {
        ...flat, x, y, w: 60, h: 60, spin: 0.03 * (chance(i, 34) - 0.5), front: picture(0, this.shown(i)), own: 1.7 * i, ...d, wash: 0.4 * mix(1 - a, 1 - z, e),
      });
    }
  }
  /** A blue edge round the answers that only the others make right (or that a dish gets right only on its own). */
  edges(t, yours) {
    const { tests, order } = this,
      k = yours ? this.stop : ONE_,
      a = yours ? glide(this.since, THERE - 0.5, THERE) * glide(this.clock, 0.2, 0.5) : glide(t, BLUE, BLUE + 0.3) * (1 - glide(t, FULL, FULL + 0.3));
    if (a <= 0) return [];
    const [lo, hi] = [tests[k].borrow, tests[k].own].sort((p, q) => p - q),
      line = { colour: 'blue', wide: 2.2, alpha: a };
    return order.slice(lo, hi).flatMap((i) => {
      const [x, y] = this.cell(i),
        h = 31.5;
      return [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].map(([p, q, u, v]) => [x + p * h, y + q * h, x + u * h, y + v * h, 0, line]);
    });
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
    // where the ways part
    if (t > CLEAR && t < OUT + 0.4) {
      const off = 1 - glide(t, OUT - 0.02, OUT + 0.2),
        z = this.shots[6][1].zoom,
        size = turn.two / z,
        o = this.others,
        [h, at] = t < MOST ? [1, THIRD] : [FIVE, MOST],
        [x, y] = this.stands[h > 1 ? 1 : 0];
      const shows = glide(t, IN + 1.4, IN + 1.6),
        put = (text, px, py, o) => out.push({ s: text, x: px, y: py, size, align: 0, top: true, ...o, alpha: off * o.alpha }),
        [px, py] = this.photos[0];
      put('Here it was', -12, 5, { align: 1, alpha: shows });
      put('like all other photos', tall ? o[0] + 24 : 0.5 * o[0] - 8, tall ? o[1] - 64 : 0.5 * o[1] + 18, { colour: 'blue', alpha: shows, align: 1 });
      put('like this old pizza', px - (tall ? 24 : 0), py - 36, { colour: 'red', align: 0.5, alpha: glide(t, SAVE + 0.6, SAVE + 0.8) * (1 - glide(t, MORE - 0.2, MORE)) });
      if (t > THIRD && !(t > MORE && t < MOST)) {
        const a = glide(t, at + 0.9, at + 1.1);
        // how far, in the parts that the line is cut into, and the rule
        const X = x + (tall ? (h > 1 ? 26 : -20) : 28),
          Y = y + (tall ? -34 : 32),
          align = +(tall && h === 1);
        put(`${h} of ${h + 2} parts`, X, Y, { alpha: a, align });
        put('photos / (photos + 2)', X, Y + 0.95 * size, { size: 0.72 * size, colour: 'ink2', alpha: a, align });
      }
    }
    if (t >= FAR) {
      const { W, x } = this.field,
        zoom = yours ? mix(this.shots.at(-1)[1].zoom, this.mine.zoom, glide(since, RISE, THERE)) : this.shots.at(-1)[1].zoom,
        size = (tall ? 19 : 24) / zoom,
        y = -65 / 2 - (tall ? 18 : 15),
        // at the left what is there; at the right, or on a tall picture above it, what it is compared with
        left = (s, alpha = 1) => out.push({ s, x: x - W / 2 + 4, y, size, align: 0, alpha }),
        right = (s, alpha, colour = 'blue') => out.push({ s, x: tall ? x - W / 2 + 4 : x + W / 2 - 4, y: y - (tall ? 1.35 * size : 0), size, align: +!tall, colour, alpha });
      if (!yours) {
        const [stay, , one] = tests,
          own = word(t, PRINT + 0.4, FULL + 0.2),
          five = word(t, FULL + 0.5);
        left(`the pins stay: ${stay.borrow} of 100 right`, word(t, 0, PRINT + 0.2));
        if (tall) {
          // the first above, the second under it
          right(`each dish on its own: ${one.own} of 100 right`, own, 'ink');
          out.push({ s: `borrowing from the others: ${one.borrow} of 100`, x: x - W / 2 + 4, y, size, align: 0, colour: 'blue', alpha: word(t, BLUE + 0.35, FULL + 0.2) });
        } else {
          left(`each dish on its own: ${one.own} of 100 right`, own);
          right(`borrowing from the others: ${one.borrow} of 100 right`, word(t, BLUE + 0.35, FULL + 0.2));
        }
        left(`${FIVE} old photos per dish: ${tests[FIVE_].borrow} of 100 right`, five);
        right(`all old photos: ${tests.at(-1).borrow} of 100 right`, five, 'ink');
      } else {
        left(`${tests[this.stop].borrow} of 100 right`);
        const a = glide(since, THERE - 0.4, THERE),
          { x: X, half, y: Y } = this.thread,
          less = (tall ? 12.5 : 15) / this.mine.zoom,
          two = turn.two / this.mine.zoom,
          at = (u) => X - half + 2 * half * u,
          m = tests[this.stop];
        if (m.borrow !== m.own) out.push({ s: m.borrow > m.own ? `blue edge: right thanks to the other${tall ? 's' : ' dishes'}` : tall ? 'blue edge: right on its own' : 'blue edge: right if each dish is on its own', x: x + W / 2 - 4, y, size: tall ? less : 0.8 * two, align: 1, colour: 'blue', alpha: a });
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
    const { h, borrow, own } = this.tests[this.stop];
    if (!this.touched) return 'How many old photos should we keep<br>of each dish? Pull the pin.';
    if (!this.stop) return `The AI has learned, but the pins stay:<br>only ${b(borrow)} of 100 are right.`;
    if (h === 0) return `No old photos: every pin moves like all others.<br>${b(borrow)} are right.`;
    const many = h === 'all' ? `All ${b('59')} old photos per dish` : `${b(h)} old photo${h > 1 ? 's' : ''} per dish`;
    if (borrow > own) return `${many}: ${b(borrow)} right.<br>Each dish on its own: only ${b(own)}.`;
    if (borrow === own) return `${many}: ${b(borrow)} right.<br>Each dish on its own: ${b(own)} as well.`;
    return `${many}: ${b(borrow)} right.<br>Each dish on its own: ${b(own)}.`;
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
    return this.pull > 0.985 ? `Now only ${b(this.count.others)} of the 60 are pizza.` : 'The blue line shows how all other photos moved.<br>Pull the pin along it.';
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

  /** The card of the home sheet turns into the first pizza. */
  get door() {
    const [x, y] = this.taught[0];
    return { x, y, w: SIZE };
  }
}
