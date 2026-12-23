/* Where in Boston does a delivery take longest? A van on its way through one piece of the city, and how long it stands at two stops; the 100 stops of
 * that piece; all 795 pieces with their streets, laid on the plan of the city; the same pieces in order, from the fewest to the most long stops; two
 * rounds of 100 stops, side by side; and in the end the city under the visitor's hand.
 * A pure function of time; how things move: nature.mjs and van.mjs. The numbers of the pieces are read off a figure; the drive and the places of the
 * stops are only an example. */
import { clamp, fill, mix } from './stage.mjs';
import { chance, freePart, part, saying, shot } from './film.mjs';
import { dice, drawn, letGo, reach, shove, spring } from './nature.mjs';
import { margins, settle, sink, turnPart } from './turn.mjs';
import { Pieces, SIDE, bar, disc, ring } from './city.mjs';
import { drive, road, trip } from './van.mjs';

const b = (s) => `<b>${s}</b>`,
  RED = [0.812, 0.208, 0.09],
  BLUE = [0.247, 0.357, 0.753],
  INK = [0.078, 0.094, 0.169],
  HERO = 676,
  // where the van drives, along the streets of this piece and out of it; 0 to 255 is 450 metres
  ROUTE = [[18, 165], [127, 87], [207, 182], [91, 288], [-64, 426]],
  STOPS = [[40, 149], [88, 115], [160, 126], [126, 254]], // where it stands at first, its two stops, and where it goes then
  VAN = 0.95,
  LAP = 150, // seconds: two and a half minutes are once round
  FAST = 130, // so many seconds pass in one
  STANDS = [63, 262], // so long it stands at the two stops
  MEDIAN = [95, 147], // seconds a stop: residential streets, city streets
  SIZE = 17, // how much larger two pieces lie beside the sheet
  DX = 16.2, // a place in the sheet
  DY = 13.6,
  COLS = 35,
  ROWS = 23,
  CARRY = 0.5, // so long a hand has a piece on the way
  READ = 1.4, // a sentence is there and all lies still
  after = (t, more = 0) => +(t + READ + more).toFixed(2);
/** So many seconds as hours and minutes, for a round of 100 stops. */
const round = (s) => `${Math.floor(s / 3600)}h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}`;
const PLACES = [['Brighton', 78, 160, 0.5], ['Charlestown', 360, 24, 1], ['East Boston', 480, 24, 0.5], ['South Boston', 455, 222, 0.5], ['Dorchester', 392, 340, 0.5], ['Hyde Park', 190, 640, 0.5], ['West Roxbury', 62, 560, 0.5]];
/** The hand of a watch goes on in ticks of 15 seconds, each a little too far and back. */
const ticks = (s, all) => {
  if (s >= all) return all;
  const n = Math.floor(s / 15),
    u = (s / 15 - n) * 0.115; // seconds since the tick
  return Math.min(all, 15 * (n - Math.exp(-42 * u) * Math.cos(95 * u) * +(n > 0)));
};
const word = (t, a, z = Infinity) => part(t, a, a + 0.22) * (1 - part(t, z - 0.22, z));

/* ---------- the way of the van ---------- */
const UNIT = SIDE / 255,
  way = road(ROUTE.map((p) => p.map((v) => (v - 127.5) * UNIT))),
  along = ([x, y]) => {
    let best = 0,
      far = Infinity;
    for (let s = 0; s < way.long; s += 0.02) {
      const [a, c] = way.at(s),
        d = Math.hypot(a - (x - 127.5) * UNIT, c - (y - 127.5) * UNIT);
      if (d < far) [far, best] = [d, s];
    }
    return best;
  },
  PLACE = STOPS.map(along),
  HOW = { go: 8, brake: 10, side: 13 },
  LEGS = [drive(way, PLACE[0], PLACE[1], HOW), drive(way, PLACE[1], PLACE[2], HOW), drive(way, PLACE[2], PLACE[3], { go: 22, brake: 24, side: 55, top: 22 })];

/** A hand takes a district of the city together, as it lies there, and goes over the sheet with it from the left to the right; every piece leaves the
 * hand a little before its column, with the hand's speed, slides and stands. some: which; X, Y: from where; sx, sy: where to; left: where the sheet begins;
 * row: how high up the hand goes over it; first: seconds until it is at its left edge, where that lies under the city. */
function dealtOut(some, start, { X, Y, sx, sy, left, row, first, fast, sway, crooked }) {
  const mean = (A) => some.reduce((a, i) => a + A[i], 0) / some.length,
    mid = [mean(X), mean(Y)],
    SLIDE = 0.24,
    soft = (u) => ((v) => v * v * (3 - 2 * v))(clamp(u)),
    ramp = (u) => (u < 0.3 ? (u * u) / 0.6 : u - 0.15),
    near = Math.max(0.2, (left - mid[0]) / fast + 0.15), // here it is over the sheet
    x = (u) => (first ? (u < first ? mix(mid[0], left, soft(u / first)) : left + fast * ramp(u - first)) : mid[0] + fast * ramp(u)),
    y = (u) => mix(mid[1], row, soft(u / (first || near))),
    close = (u) => mix(1, 0.42, soft(u / 0.24)),
    turn = (u) => sway * Math.sin(Math.PI * Math.min(1, u / 0.7));
  return some.map((r, k) => {
    const dx = X[r] - mid[0],
      dy = Y[r] - mid[1],
      high = 2 + 0.1 * (k % 30),
      at = (u) => [x(u) + close(u) * (dx - turn(u) * dy), y(u) + close(u) * (dy + turn(u) * dx)];
    let u = first;
    while (at(u)[0] + ((at(u + 0.002)[0] - at(u)[0]) / 0.002) * (SLIDE / 2) < sx[r] && u < 4) u += 1 / 480;
    const [a, b] = at(u),
      T = start + u + SLIDE;
    return {
      r, start, T,
      at(t) {
        const now = t - start;
        if (now <= 0) return [X[r], Y[r], 0, 0];
        if (now < u) return [...at(now), high * Math.min(1, now * 12), turn(now)];
        const s = 1 - clamp((T - t) / SLIDE) ** 2;
        return [mix(a, sx[r], s), mix(b, sy[r], s), t >= T ? 0 : high * Math.min(1, 8 * (1 - s)), mix(turn(u), crooked(r), s)];
      },
    };
  });
}
// how a large piece is put down, and the first one on its stops: heavy paper from a few centimetres
const put = [
    letGo({ w: 240, h: 262, z: 17, lean: [0.03, 0.05], v: [30, -70, -140], whirl: [0.2, 0.3, 0.1], rest: -0.012 }),
    letGo({ w: 240, h: 262, z: 20, lean: [-0.045, 0.03], v: [-40, -50, -110], whirl: [0.3, -0.2, -0.12], rest: 0.015 }),
    letGo({ w: 150, h: 160, z: 34, lean: [0.06, -0.04], v: [0, 0, -100], whirl: [-0.3, 0.2, 0.2], rest: 0 }),
  ];

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. */
const VANS = 2.4, // A van brings parcels in Boston.
  GO = after(VANS),
  QUICK = GO + LEGS[0].T, // it stands
  SHORT = QUICK + 0.78, // This stop is quick.
  ON = after(SHORT),
  LONG = ON + LEGS[1].T,
  SLOW = LONG + 0.1 + STANDS[1] / FAST + 0.06, // This one takes longer ...
  RISE = after(SLOW), // the camera goes up
  HUNDRED = RISE + 1.4, // the van drives on, and the 100 stops are put down
  MANY = HUNDRED + 2.14, // Longer than 2½ minutes: 59 of 100 ...
  COVER = after(MANY), // a piece as red as that is laid on them
  PULL = COVER + 0.3 + put[2].T + 0.01, // the camera goes back
  LAY = PULL + 1.66, // the other pieces are laid
  BOSTON = LAY + 2.22, // Boston, in 795 pieces ...
  SORT = after(BOSTON, 0.1), // they are slid into order
  SIDEBY = SORT + 2.62, // over to the sheet
  TWO = SIDEBY + 1.32, // one from each end is put down large
  ENDS = TWO + 1.1, // Few long stops ... Many ...
  WATCH = after(ENDS), // how long a stop takes
  SECONDS = WATCH + MEDIAN[1] / FAST + 0.06, // Residential streets: 95 ...
  RACE = after(SECONDS), // two rounds
  HOURS = RACE + 2.32, // 100 stops, ...
  END = after(HOURS);
export const T = { VANS, GO, QUICK, SHORT, ON, LONG, SLOW, RISE, HUNDRED, MANY, COVER, PULL, LAY, BOSTON, SORT, SIDEBY, TWO, ENDS, WATCH, SECONDS, RACE, HOURS, END };
const OVER = 0.05, // your turn: over to the city,
  BACK = OVER + 1.4, // where the two large ones go back,
  HOME = BACK + 0.32, // where the pieces go back,
  LIFT = HOME + 1.93, // and one is lifted out;
  UP = 0.95, // so long it is on its way
  READY = LIFT + UP;

const van = trip(way, [[GO, LEGS[0]], [ON, LEGS[1]], [HUNDRED, LEGS[2]]], { size: 0.69 * VAN }),
  // the two rounds: the way is a straight line, a unit is a second
  lane = MEDIAN.map((s) => 100 * s),
  straight = (long) => ({ long, at: (s) => [s, 0], bend: () => 0 }),
  TOP = 8300,
  RUNS = lane.map((l) => drive({ ...straight(l), bend: () => 0 }, 0, l / 1000, { go: 11, brake: 30, top: TOP / 1000, side: 1 }));

/* ---------- handfuls ---------- */
/** The pieces in handfuls of neighbours, about `size` each: first those that lie farthest that way, `from` [x, y] to see. */
function handfuls(X, Y, size, from, seed) {
  const roll = dice(seed),
    left = new Set(X.keys()),
    out = [];
  while (left.size) {
    let first = -1,
      most = -Infinity;
    for (const i of left) {
      const d = X[i] * from[0] + Y[i] * from[1];
      if (d > most) [most, first] = [d, i];
    }
    const near = (i) => Math.hypot(X[i] - X[first], Y[i] - Y[first]),
      some = [...left].sort((i, j) => near(i) - near(j)).slice(0, Math.round(size * roll.between(0.75, 1.25)));
    some.forEach((i) => left.delete(i));
    out.push(some);
  }
  return out;
}
/** One piece on its way over the table, a little over what lies there: { start, T, at(t): [x, y, z, spin] }. */
const sent = (start, from, to, high, turn, spin) => {
  const move = shove({ to: [to[0] - from[0], to[1] - from[1]], turn, spin });
  return { start, T: start + move.T, at: (t) => ((o) => [from[0] + o.x, from[1] + o.y, o.done >= 1 ? 0 : high * Math.min(1, 12 * (1 - o.done)), o.spin])(move.at(t - start)) };
};
/** A pose of nature.mjs as City draws it. */
const posed = ({ x, y, z, spin, axis, turn }) => ({ x, y, z, spin, tilt: [-Math.sin(turn) * Math.cos(axis), -Math.sin(turn) * Math.sin(axis)] });

export class Deliveries {
  /** boston: { x, y, k: 0 city streets, 1 residential ones, p: share of long stops } of the pieces */
  constructor(boston) {
    this.B = boston;
    this.n = boston.p.length;
    // the order of the sheet: the fewest long stops first
    this.order = [...boston.p.keys()].sort((i, j) => boston.p[i] - boston.p[j] || boston.y[i] - boston.y[j] || boston.x[i] - boston.x[j]);
    this.rank = [];
    this.order.forEach((j, r) => (this.rank[j] = r));
    this.hero = this.rank[HERO];
    this.pieces = new Pieces(this.n);
    this.board = new Pieces(this.n);
    this.X = this.order.map((j) => boston.x[j] - 252.8);
    this.Y = this.order.map((j) => boston.y[j] - 337.4);
    this.p = this.order.map((j) => boston.p[j]);
    this.long = Math.round(100 * this.p[this.hero]);
    this.pair = [44, 759]; // one from each end of the order: residential streets, city streets
    this.hand = {};
    this.let();
    this.length = END;
    this.chapters = [
      { name: 'One van', at: 0, still: COVER - 0.05 },
      { name: '795 areas', at: COVER, still: SORT - 0.05 },
      { name: 'Quick to slow', at: SORT, still: WATCH - 0.05 },
      { name: 'Two rounds', at: WATCH, still: END - 0.25 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [VANS, GO + 0.5, 'A van delivers parcels in Boston.'],
      [SHORT, ON + 0.5, 'This stop is quick.'],
      [SLOW, RISE + 0.5, 'This one takes longer than 2½ minutes.'],
      [MANY, COVER + 0.4, `In this area, ${b(this.long)} of 100 stops take longer.`],
      [BOSTON, SORT + 0.5, `This is Boston in ${b(this.n)} small areas.<br>Red areas have more long stops.`],
      [ENDS, WATCH + 0.4, 'Quick areas are mostly residential streets.<br>Slow areas are mostly big city streets.'],
      [SECONDS, RACE + 0.4, `A typical residential stop takes ${b(MEDIAN[0])} seconds.<br>On big city streets it takes ${b(MEDIAN[1])}.`],
      [HOURS, END, `100 typical residential stops take ${b(round(lane[0]))}.<br>On big city streets they take ${b(round(lane[1]))}.`],
    ];
    this.frame(1440, 900);
  }
  /** lists: the streets of the pieces as in the file; 100 places on those of the first piece, for its 100 stops. */
  onstreets(lists) {
    const all = [];
    for (const { kind, at } of lists[HERO])
      if (kind > 1)
        for (let i = 2; i < at.length; i += 2) {
          const [x, y, X, Y] = [at[i - 2], at[i - 1], at[i], at[i + 1]].map((v) => (v / 255 - 0.5) * SIDE),
            l = Math.hypot(X - x, Y - y);
          for (let d = 0.12; d < l; d += 0.24) {
            const q = [mix(x, X, d / l) - ((Y - y) / l) * 0.2 * (all.length % 2 ? 1 : -1), mix(y, Y, d / l) + ((X - x) / l) * 0.2 * (all.length % 2 ? 1 : -1)],
              [a, c] = [Math.abs(q[0]), Math.abs(q[1]) / 0.953];
            if (Math.max(a, a * 0.5 + c * 0.866) < 6.6) all.push(q);
          }
        }
    // spread them: each new one is the farthest from those before
    const out = [all[7]],
      far = all.map((q) => Math.hypot(q[0] - out[0][0], q[1] - out[0][1]));
    while (out.length < 100) {
      const k = far.reduce((m, v, i) => (v > far[m] ? i : m), 0);
      out.push(all[k]);
      all.forEach((q, i) => (far[i] = Math.min(far[i], Math.hypot(q[0] - all[k][0], q[1] - all[k][1]))));
    }
    const mixed = out.map((_, i) => i).sort((i, j) => chance(i, 3) - chance(j, 3));
    // a hand puts them down along the way, those near each other together
    const turn = ({ x, y }) => Math.atan2(y - this.Y[this.hero], x - this.X[this.hero]);
    this.stops = out.map(([x, y], i) => ({ x: x + this.X[this.hero], y: y + this.Y[this.hero], long: mixed[i] < this.long })).sort((p, q) => turn(p) - turn(q));
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      last = (this.last = turnPart(w, h)),
      n = this.n,
      { X, Y, hero } = this,
      W = (COLS + 0.5) * DX,
      H = ROWS * DY,
      // the sheet lies beside the city, on a tall picture under it
      sheet = (this.sheet = tall ? { x: 0, y: 346 + 40 + H / 2, w: W, h: H } : { x: 262 + 60 + W / 2, y: 343 - H / 2, w: W, h: H });
    this.sx = new Float64Array(n);
    this.sy = new Float64Array(n);
    for (let r = 0; r < n; r++) {
      const c = Math.floor(r / ROWS),
        q = r % ROWS;
      // slid there by hand: not one lies exactly in its row
      this.sx[r] = sheet.x + (c - (COLS - 1) / 2 + (q % 2 ? 0.25 : -0.25)) * DX + 0.8 * (chance(r, 3) - 0.5);
      this.sy[r] = sheet.y + (q - (ROWS - 1) / 2) * DY + 0.7 * (chance(r, 5) - 0.5);
    }
    // two pieces large beside the sheet, on a tall picture over it; under it the two rounds
    const big = 14.32 * SIZE;
    this.large = [-1, 1].map((k) => (tall ? [sheet.x + (k * (W - big)) / 2, sheet.y - H / 2 - 24 - 8.3 * SIZE * 0.953] : [sheet.x + k * (W / 2 + 40 + big / 2), sheet.y]));
    const left = tall ? sheet.x - W / 2 : this.large[0][0] - big / 2,
      right = tall ? sheet.x + W / 2 : this.large[1][0] + big / 2,
      step = tall ? 54 : 56,
      low = sheet.y + H / 2 + 46,
      up = tall ? this.large[0][1] - 8.3 * SIZE : sheet.y - H / 2,
      bottom = low + step + (tall ? 26 : 50),
      both = { x: sheet.x, y: (up + bottom) / 2, zoom: fill(free, right - left, bottom - up) },
      letters = (tall ? 14 : clamp(w / 85, 15, 19)) / both.zoom,
      from = left + 5.4 * letters + 62;
    this.rows = { left, letters, y: [low, low + step], watch: left + 5.4 * letters + 30, from, unit: (right - from - 14) / lane[1] };
    // in the end the city, and beside it one piece, large
    this.low = margins(last, h).bottom;
    const size = tall ? 17 : 34,
      pw = 14.32 * size,
      ph = 16.54 * 0.953 * size,
      W2 = tall ? 524 : 524 + 70 + pw,
      H2 = tall ? 692 + 20 + ph : 692;
    this.print = { size, x: tall ? 0 : 262 + 70 + pw / 2, y: tall ? 346 + 20 + ph / 2 : 0 };
    const [hx, hy] = [X[hero], Y[hero]],
      street = tall
        ? { x: hx - 1.95, y: hy - 0.35, zoom: fill(free, 9.8, 9), pitch: 38, yaw: -29, blur: 14 }
        : { x: hx - 1.6, y: hy - 0.4, zoom: fill(free, 12.6, 6.6), pitch: 46, yaw: -8, blur: 26 },
      piece = { x: hx, y: hy, zoom: fill(free, 17, 16.4) },
      city = tall ? { x: 0, y: 177, zoom: fill(free, W, 1046) } : { x: (sheet.x + W / 2 - 262) / 2, y: 14, zoom: fill(free, sheet.x + W / 2 + 262, 726) };
    this.shots = [[0, street], [RISE, street], [HUNDRED, piece], [PULL, piece], [LAY, city], [SIDEBY, city], [TWO, both]];
    this.look = [[0, both], [OVER, both], [BACK, settle(last, free, W2, H2, { x: tall ? 0 : (W2 - 524) / 2, y: tall ? (H2 - 692) / 2 : 0 })]];
    this.carry(city, h);
    return free;
  }
  /** Who is moved when: laid on the plan from the visitor's edge of the table, slid into order, and slid back to where they belong. */
  carry(city, h) {
    const { X, Y, sx, sy, free, tall } = this,
      roll = dice(17),
      edge = city.y + (h - free[1] - free[3] / 2) / city.zoom + 60,
      crooked = (r) => 0.05 * (chance(r, 7) - 0.5);
    this.laid = [];
    this.sorted = [];
    this.home = [];
    handfuls(X, Y, 38, [0.2, -1], 3).forEach((some, k) => {
      const at = LAY + 0.02 + (tall ? 0.062 : 0.074) * k + roll.between(-0.02, 0.02),
        mid = [X, Y].map((A) => some.reduce((a, i) => a + A[i], 0) / some.length),
        hand = [mid[0] * 0.35 + (k % 2 ? 1 : -1) * 90 + roll.between(-30, 30), edge + 60];
      // in the hand they lie close together
      for (const r of some) this.laid[r] = sent(at + roll.between(0, 0.07), [hand[0] + 0.45 * (X[r] - mid[0]), hand[1] + 0.45 * (Y[r] - mid[1])], [X[r], Y[r]], roll.between(1.5, 4), roll.between(-0.9, 0.9), 0);
    });
    // the later ones may already be over the sheet when the last is still taken
    handfuls(X, Y, 62, tall ? [0.3, 1] : [1, 0.25], 8).forEach((some, k) => {
      const row = this.sheet.y + roll.between(-70, 70);
      for (const o of dealtOut(some, SORT + 0.02 + 0.142 * k + roll.between(-0.02, 0.02), { X, Y, sx, sy, left: this.sheet.x - this.sheet.w / 2 - 20, row, first: tall ? 0.36 : 0, fast: tall ? 2000 : 1750, sway: roll.between(0.08, 0.2) * roll.side(), crooked })) this.sorted[o.r] = o;
    });
    // when the last one has left the plan, that is drawn away
    this.bare = Math.max(...this.sorted.map((m) => m.start)) + 0.34;
    // back they go the same way: every district is gathered from the sheet and laid out where it belongs
    const [a, z] = [Math.min(...this.sorted.map((m) => m.start)), Math.max(...this.sorted.map((m) => m.T))],
      quick = (z - a) / 1.9;
    this.home = this.sorted.map((m) => ({ T: HOME + (z - m.start) / quick, at: (t) => m.at(z - (t - HOME) * quick) }));
  }
  /** Where piece r is at time t (since: how long it has been your turn): [x, y, z, spin], or null when it is not there yet. */
  where(r, t, since) {
    const { X, Y, hero } = this;
    if (since >= this.home[r].T - 1e-6) return [X[r], Y[r], 0, 0];
    if (since >= HOME) return this.home[r].at(since);
    if (t >= this.sorted[r].start) return this.sorted[r].at(t);
    if (r === hero) return t < PULL ? null : [X[r], Y[r], 0, 0];
    return t < this.laid[r].start ? null : this.laid[r].at(t);
  }
  at(t, { idle = Infinity, calm = false } = {}) {
    const { pieces, n, hero, X, Y, p, hand, tall, rows } = this,
      yours = t >= END,
      since = (this.since = yours ? ((this.calm = calm) ? Infinity : idle) : -1),
      cam = shot(yours ? this.look : this.shots, yours ? since : t),
      marks = [],
      over = [],
      prints = [],
      vans = [],
      parcels = [],
      words = [];
    /* the plan of the city on the table: pale, all of it one map */
    const plan = t < this.bare + 0.5,
      away = plan ? drawn([-1500, 60], 0.5, 0).at(t - this.bare) : null;
    if (plan && (this.planned !== away.x || !this.spread)) {
      for (let r = 0; r < n; r++) this.board.set(r, X[r] + away.x, Y[r] + away.y, 0, 1, 0, 1, 0, -0.3);
      this.planned = away.x;
      this.spread = true;
    }
    /* the pieces */
    const taken = this.taken(t, since);
    for (let r = 0; r < n; r++) {
      const at = taken.some((o) => o.i === r) ? null : this.where(r, t, since);
      if (!at) pieces.set(r, X[r], Y[r], 0, 1, p[r], 0);
      else pieces.set(r, at[0], at[1], at[2] + (yours ? 2.6 * (hand.lift.get(r)?.[0] ?? 0) : 0), 1, p[r], 1, at[3], 0.5);
    }
    prints.push(...taken);
    /* the drive */
    if (t < LAY) {
      const o = van.at(t),
        x = X[hero],
        y = Y[hero];
      if (cam.zoom * VAN > 2.5) vans.push({ ...o, x: x + o.x, y: y + o.y, size: VAN });
      // the two stops are marked on the street: once round is two and a half minutes
      if (t < PULL) [QUICK, LONG].forEach((a, i) => { // from then on a piece lies on them
        const [u, v] = way.at(PLACE[i + 1]),
          s = ticks(clamp((t - a - 0.1) * FAST, 0, STANDS[i]), STANDS[i]);
        this.stopwatch(marks, x + u, y + v, 0.95, s);
        // the parcel, set down on the pavement
        if (t > a + 0.12) {
          const [q, w] = way.at(PLACE[i + 1] + 0.1),
            side = Math.atan2(w - v, q - u),
            go = reach(t - a - 0.12, 0.42, 0.04),
            out = mix(0.2, 0.5, go);
          parcels.push({ x: x + u - Math.sin(side) * out - 0.12 * Math.cos(side), y: y + v + Math.cos(side) * out - 0.12 * Math.sin(side), z: 0.26 * (1 - clamp(go) ** 3), way: side + 0.25 + 0.5 * i - 0.3 * go, size: 0.3 });
        }
      });
      /* the hundred stops: small counters, let fall from a hand */
      if (this.stops && t < PULL)
        this.stops.forEach((s, i) => {
          const u = t - HUNDRED - 0.06 - 0.155 * Math.floor(i / 9) - 0.09 * chance(i, 2);
          if (u > 0) marks.push(disc(s.x, s.y - Math.max(0, 0.9 - 62 * u * u), 0.01, 0.17 * (s.long ? 1.15 : 0.85), s.long ? RED : BLUE));
        });
    }
    /* the two rounds: every stop is a piece of the line, as long as it takes */
    if (t > SIDEBY && since < BACK) {
      ['Residential', 'City'].forEach((s, k) => {
        const y = rows.y[k],
          at = 1000 * RUNS[k].at(yours ? Infinity : t - RACE).s,
          one = MEDIAN[k],
          colour = k ? RED : BLUE;
        words.push({ s, x: rows.left, y: y + 0.33 * rows.letters, size: rows.letters });
        this.stopwatch(over, rows.watch, y, 20, ticks(clamp((yours ? Infinity : t - WATCH) * FAST, 0, one), one), colour);
        for (let i = 0; i * one < at; i++) over.push(bar(rows.from + i * one * rows.unit, y, 0.01, Math.max(0.4, Math.min(one, at - i * one) * rows.unit - 0.22 * one * rows.unit), tall ? 7 : 10, colour));
        vans.push({ x: rows.from + at * rows.unit + (tall ? 8 : 12), y, z: 0, way: 0, size: tall ? 17 : 26 });
      });
    }
    const ready = yours ? word(since, READY) : 0;
    if (ready > 0) for (const [s, x, y, align] of PLACES) words.push({ s, x: x - 252.8, y: y - 337.4, size: this.last.less / cam.zoom, align, alpha: ready, colour: 'ink' });
    const say = yours ? { text: this.tell(), alpha: Math.min(ready, hand.told), key: 'yours' + (this.answered ? hand.said : '') } : saying(this.lines, t),
      strip = { bottom: tall ? 142 : 128, soft: tall ? 40 : 60 };
    return {
      cam, board: plan ? this.board : null, pieces, marks, vans, parcels, prints, over, words, say, layer: this.layer, live: yours && since < READY + 0.3,
      white: yours ? sink(strip, this.low, part(since, OVER, BACK)) : strip,
    };
  }
  /** A watch on the ground: once round is two and a half minutes; what is more goes on in red outside it. */
  stopwatch(list, x, y, r, s, colour = BLUE) {
    list.push(ring(x, y, 0.004, r, 0.03 * r, 0, 1, INK));
    if (s > 0) list.push(ring(x, y, 0.005, r, 0.15 * r, 0, Math.min(1, s / LAP), colour));
    if (s > LAP) list.push(ring(x, y, 0.006, r * 1.19, 0.15 * r, 0, s / LAP - 1, RED));
  }
  /** The pieces that are in a hand or lie large: [{ i, x, y, z, size, spin, tilt }]. */
  taken(t, since) {
    const { hero, X, Y, sx, sy, hand } = this,
      out = [];
    if (since < 0) {
      // the first one is laid on its stops
      if (t >= COVER && t < PULL) {
        // brought from the edge of the table; the scale here is another: nine to a unit
        const o = posed(put[2].at(t - COVER - 0.3)),
          left = clamp((COVER + 0.3 - t) / 0.3) ** 2;
        out.push({ ...o, i: hero, size: 1, x: X[hero] + o.x / 9 + 17 * left, y: Y[hero] + o.y / 9 + 24 * left, z: o.z / 9, spin: o.spin - 0.25 * left });
      }
    }
    // one from each end, taken up and put down large; and back again
    if (t >= TWO && since < BACK + 0.55) {
      this.pair.forEach((r, k) => {
        const back = since > BACK + 0.05 * k,
          u = back ? 1 - clamp((since - BACK - 0.05 * k) / 0.5) : clamp((t - TWO - 0.14 * k) / CARRY),
          from = [sx[r], sy[r]];
        if (u > 0) out.push(this.held(r, from, [...this.large[k], SIZE], u, back ? null : [put[k], t - TWO - 0.14 * k - CARRY], put[k].at(9).spin));
      });
    }
    if (since >= LIFT) {
      if (!hand.big.size && !this.touched) {
        const u = clamp((since - LIFT) / CARRY);
        out.push(this.held(hero, [X[hero], Y[hero]], [this.print.x, this.print.y, this.print.size], u, [put[0], since - LIFT - CARRY], 0.008));
      } else for (const [r, o] of hand.big) out.push(this.held(r, [X[r], Y[r]], [this.print.x, this.print.y, this.print.size], o.u, o.to ? [put[r % 2], o.down] : null, 0.008));
    }
    return out;
  }
  /** A piece on the way from its place (u: 0) up to the eye, where it is seen larger, and over; at u: 1 it is let go: down = [take, seconds since].
   * Without `down` it comes back that way. rest: how crooked it lies there. */
  held(i, [x, y], [X, Y, size], u, down, rest) {
    if (u >= 1 && down) return { ...((o) => ({ ...o, x: X + o.x, y: Y + o.y }))(posed(down[0].at(down[1]))), i, size };
    const to = down ? posed(down[0].at(0)) : { x: 0, y: 0, z: 0, spin: rest, tilt: [0, 0] },
      go = reach(clamp(u), 1, 0.012),
      arc = 4 * go * (1 - go);
    return {
      i, x: mix(x, X + to.x, go), y: mix(y, Y + to.y, go) - 22 * arc, z: Math.max(0.5, to.z * go + 60 * arc), size: size ** clamp(go),
      spin: to.spin * go + 0.1 * arc * (i % 2 ? 1 : -1), tilt: to.tilt.map((v, k) => v * go + [0.05, 0.07][k] * arc),
    };
  }

  /* ---------- your turn ---------- */
  /** The card of the home sheet, a piece of the city, turns into the one where the van is. */
  get door() {
    return { x: this.X[this.hero], y: this.Y[this.hero], w: SIDE, fade: [0.6, 0.86] };
  }
  tell() {
    const r = this.hand.said,
      n = b(Math.round(100 * this.p[r]));
    if (!this.answered) return `Tap the map to find a quick area. Here, ${n} of 100 stops take long.`;
    // against the other pieces: more than half of them have more long stops, or fewer
    const than = (more) => this.p.filter((p) => (more ? p > this.p[r] : p < this.p[r])).length > this.n / 2,
      means = than(true) ? 'fewer than in most of Boston' : than(false) ? 'more than in most of Boston' : 'about the middle for Boston';
    return `${this.B.k[this.order[r]] ? 'A residential' : 'A city'} area. ${n} of 100 stops take long, ${means}.`;
  }
  /** pick: the piece that was tapped; big: those that are on their way or lie large: u: how far, to: 1 there, 0 back, down: seconds since it was let go;
   * said: the one of which the sentence speaks, told: how strong it stands there; over: the one under the mouse, lift: how far each is lifted a little. */
  let() {
    Object.assign(this.hand, { pick: this.hero, big: new Map(), said: this.hero, told: 1, over: -1, lift: new Map() });
    this.touched = this.answered = false;
  }
  tick(dt, t) {
    const { hand } = this;
    if (t < END) {
      if (this.touched || hand.lift.size) this.let();
      return false;
    }
    let live = false;
    // what lies under the mouse comes up a little, as if a finger went under it
    for (const [r, now] of hand.lift) {
      const to = +(r === hand.over),
        next = spring(now, to, dt, 5, 0.6);
      if (next[0] !== now[0]) live = true;
      next[0] || to ? hand.lift.set(r, next) : hand.lift.delete(r);
    }
    for (const [r, o] of hand.big) {
      if (o.to && o.u >= 1) {
        if (o.down < put[r % 2].T) live = true;
        o.down += dt;
        continue;
      }
      live = true;
      o.u += o.to ? dt / CARRY : -dt / 0.5;
      if (o.to) o.down = Math.max(0, (o.u - 1) * CARRY);
      else if (o.u <= 0) hand.big.delete(r);
    }
    // first the thing, then what is said of it
    const { pick } = hand,
      there = !this.touched || (hand.big.get(pick)?.down ?? 0) >= put[pick % 2].T;
    if (hand.said !== pick) {
      hand.told = Math.max(0, hand.told - dt / 0.15);
      if (there && !hand.told) {
        hand.said = pick;
        this.answered = true;
      }
      live = true;
    } else if (hand.told < 1) {
      hand.told = Math.min(1, hand.told + dt / 0.22);
      live = true;
    }
    return live;
  }
  /** The piece of the city under a point of the screen, or -1. */
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    let best = -1,
      far = 10;
    for (let r = 0; r < this.n; r++) {
      const d = Math.hypot(x - this.X[r], y - this.Y[r]);
      if (d < far) [far, best] = [d, r];
    }
    return best;
  }
  /** Piece r is taken out of the map and put down large; the one that lay there goes back to its place. */
  choose(r) {
    const { hand } = this;
    if (r < 0 || r === hand.pick) return;
    if (!this.touched) hand.big.set(hand.pick, { u: 1, to: 1, down: 9 });
    for (const o of hand.big.values()) if (o.to) Object.assign(o, { to: 0, u: clamp(o.u) });
    // a hand that has one on the way back takes it again; else it begins a moment after the other has been lifted
    const o = hand.big.get(r) ?? { u: -0.18 };
    hand.big.delete(r);
    hand.big.set(r, Object.assign(o, { to: 1, down: 0 }));
    hand.pick = r;
    this.touched = true;
    if (this.calm) {
      hand.big = new Map([[r, { u: 1, to: 1, down: 9 }]]);
      Object.assign(hand, { said: r, told: 1 });
      this.answered = true;
    }
  }
  /** Everything lies where it belongs. */
  open_(t) {
    return t >= END && this.since >= READY;
  }
  hover(e, lens, t) {
    if (!this.open_(t)) return '';
    const r = this.find(e, lens),
      { hand } = this;
    hand.over = e.pointerType === 'mouse' ? r : -1;
    if (hand.over >= 0 && !hand.lift.has(r)) hand.lift.set(r, [0, 0]);
    return r < 0 ? '' : 'pointer';
  }
  tap(e, lens, t) {
    if (!this.open_(t)) return t >= END;
    const r = this.find(e, lens);
    this.choose(r);
    return true;
  }
  key(e, t) {
    if (t < END) return false;
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d) this.choose(clamp(this.hand.pick + d, 0, this.n - 1));
    return !!d;
  }
}
