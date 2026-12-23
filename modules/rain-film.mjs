/* The film of the 160 forecasters, as a pure function of time. One window in the rain: an AI gives rain 90%. 160 copies of it disagree. Each window goes
 * to the place of its answer, and one ball holds them all: left and right is their middle, further back they are further apart. They learn from the last
 * 14 days, from two starts, to the same end. Then the table shows the ground they roll on. With the spread squared a straight string cuts through it; with
 * the spread itself it is a bowl. In a bowl every round is sure to close a part of the way, so the number of rounds is promised before the start.
 * Worked out, not drawn: the ground, every run, every promise (published-maths.mjs), and 160 runs in data/natural-gradient/starts.json. The days are real
 * days of Seattle. Drawn freely: hills, light and drops in the windows. The ground: ground.mjs, the windows: windows.mjs, the drops: glass.mjs. */
import { Cards, clamp, fill, lens as eye, mix, picture, travel } from './stage.mjs';
import { chance as luck, freePart, glide, saying, shot } from './film.mjs';
import { dolly, layOut, reach } from './nature.mjs';
import { margins, settle, sink, turnPart } from './turn.mjs';
import { Ground, quantile } from './published-maths.mjs';
import { dropsAt, KEYS, Pane, take } from './glass.mjs';
import { DROP, EACH, PANE } from './windows.mjs';
import { back, DEEP, FAR, HIGH, NEAR, OVER, place, S, WIDE } from './ground.mjs';

const N = 160,
  CW = 96,
  CH = 74,
  SHEET = 900; // where the middle of the 160 windows lies at first
export const WEEKS = 14, // the days it learns from
  KEPT = 24,
  DAY = '2014-04-27'; // the morning after them
/** Did it rain on each of these days? */
export const wetDays = ({ from, wet }) => {
  const day = Math.round((Date.parse(DAY) - Date.parse(from)) / 864e5);
  return [...wet.slice(day - WEEKS, day)].map(Number);
};
const b = (n) => `<b>${n}</b>`,
  number = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ','),
  sure = (x) => 1 / (1 + Math.exp(-x)),
  between = (p, q, u) => p.map((v, k) => mix(v, q[k], u));
/** Where the ball starts, [middle, spread]: first, for the second time, and what the hand does to show what the ball is. */
export const START = [-1, 1.5],
  AGAIN = [2, 1.7];
const CLOSE = [-1, 0.45],
  BALL = 140; // its radius

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is still, and nothing moves for READ seconds from then on. */
const READ = 1.42,
  after = (t, more = 0) => +(t + READ + more).toFixed(2);
const SAID = 2.4, // This AI says 90%.
  UP = after(SAID, 0.3), // back over all the windows
  ALL = UP + 1.6, // 160 copies of it disagree.
  LINE = after(ALL), // every window goes to the place of its answer
  DOWN = LINE + 2.05, // the ball is put down
  FAN = DOWN + 0.35,
  SHOW = FAN + 0.6, // a hand pushes it to the front and pulls it back
  ONE = SHOW + 2.1, // One ball moves them all.
  DAYS = after(ONE), // the 14 days are laid down
  RUN = DAYS + 1.35, // it learns
  RUNS = 1.7,
  KNOW = RUN + RUNS + 0.15, // Now 130 of 160 say rain.
  TRY = after(KNOW), // the visitor's hand,
  PULL = TRY + 0.1, // or the film's own
  RUN2 = PULL + 1.05,
  SAME = RUN2 + RUNS + 0.15, // They agree again.
  RISE = after(SAME), // the ground comes up out of the table
  HILL = RISE + 2.5, // This is the ground.
  STRING = after(HILL), // a string is stretched
  CUT = STRING + 0.75, // It cuts through the ground.
  MAP = after(CUT), // the squares are taken back
  MORE = MAP + 1.75, // more strings
  BOWL = MORE + 0.85, // Every string stays above.
  OFF = after(BOWL), // the strings go, the ball is carried up
  PROMISE = OFF + 2.0, // at most 4,817 rounds
  ROLL = after(PROMISE), // it rolls, and the promised line sinks
  ROLLS = 3.4,
  TOOK = ROLL + ROLLS + 0.15, // It took 220.
  MANY = after(TOOK), // 160 balls
  FALL = MANY + 0.95,
  FALLS = 2.2,
  LAST = FALL + FALLS + 0.15,
  END = +after(LAST, 0.2).toFixed(1);
export const T = { SAID, UP, ALL, LINE, DOWN, ONE, DAYS, RUN, KNOW, TRY, PULL, RUN2, SAME, RISE, HILL, STRING, CUT, MAP, BOWL, OFF, PROMISE, ROLL, TOOK, MANY, FALL, LAST, END };
const UPWARD = 0.8, // the sentence to keep goes up first; then the camera goes a little back
  THERE = 2.3, // words
  GIVE = 2.6; // and then it is the reader's
const calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') ?? {};
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.25, z === Infinity ? 1 : (z - t) / 0.25));

/* ---------- the windows ---------- */
/** How wet the glass is for a chance of rain, in steps, and how dark the sky is. */
const level = (p) => (p <= 0.5 ? 0 : p < 0.65 ? 1 : p < 0.82 ? 2 : 3),
  gloom = (p) => clamp((p - 0.3) / 0.4);
const TAKES = 9, // so many stories of a small pane, each also seen in a mirror
  NEARS = 3, // and of one that is seen from near, with finer drops
  takes = {},
  small = (i) => (takes[i] ??= take(40 + i, { size: [0.7, 2.3], many: 44, hold: 2.05 })),
  fine = (i) => (takes['f' + i] ??= take(70 + i, { size: [0.3, 1.5], many: 190, hold: 1.75 }));
/** Works all of them out, one after the other, with a pause for the page after each. */
export async function prepare(pause = () => new Promise((then) => setTimeout(then))) {
  for (const make of [hero, ...Array.from({ length: TAKES }, (_, i) => () => small(i)), ...Array.from({ length: NEARS }, (_, i) => () => fine(i))]) {
    make();
    await pause();
  }
}
/** The one window: it has rained for a while, it rains until the first words, and once more after them. */
const BEFORE = 6;
function hero() {
  if (takes.hero) return takes.hero;
  const p = new Pane(14, { size: [0.3, 1.6], many: 62, hold: 1.62 }),
    at = [];
  p.shower(BEFORE, BEFORE - 1);
  at.push(p.t);
  for (const s of [[2.25, 1.55, 1.3], [2.5, 1.75, 1.3]]) {
    p.shower(...s);
    at.push(p.t);
  }
  return (takes.hero = Object.assign(p.told(), { at }));
}
const heroTime = (t) => {
  const { at } = hero(),
    go = (k, a) => mix(at[k], at[k + 1], clamp((t - a) / (at[k + 1] - at[k])));
  return t < SAID + READ ? go(0, 0) : go(1, SAID + READ);
};

export class Rain {
  /** weather: weather.json; starts: natural-gradient/starts.json */
  constructor(weather, starts) {
    this.wet = wetDays(weather);
    const g = (this.ground = new Ground(WEEKS, this.wet.filter(Boolean).length));
    this.home = [g.m, g.c]; // the lowest place
    this.first = g.run(...START);
    this.second = g.run(...AGAIN);
    this.starts = starts.map(([rounds, took, ...at]) => ({ rounds, took, at: Array.from({ length: KEPT }, (_, k) => [at[2 * k] / 1000, at[2 * k + 1] / 1000]) }));
    // the 160: each always as many spreads away from the middle
    this.z = Array.from({ length: N }, (_, i) => quantile((i + 0.5) / N));
    const say = this.z.map((z) => sure(START[0] + START[1] * z));
    this.hero = say.findIndex((p) => Math.round(100 * p) === 90);
    this.yes = ([m, c]) => this.z.filter((z) => m + c * z > 0).length;
    this.mixed = [];
    Array.from({ length: N }, (_, i) => i).sort((i, j) => luck(i, 7) - luck(j, 7)).forEach((i, k) => (this.mixed[i] = k));
    this.cards = new Cards(N + WEEKS);
    this.panes = new Float32Array(EACH * N);
    this.drops = new Float32Array(DROP * 4000);
    this.found = new Float32Array((KEYS + 1) * 1200);
    // the strings: the first one straight back from near the lowest place, and others, each between two places
    this.strings = [[[g.m, 0.7], [g.m, FAR]], [[-3.6, 1.2], [3.2, 6.4]], [[-3.4, 5.4], [2.6, 0.5]], [[-3.2, 3.2], [3.6, 3.4]], [[-1.6, 7.6], [3.7, 1.6]]];
    const { rounds, took } = this.first;
    this.length = END;
    this.chapters = [
      { name: '160 answers', at: 0, still: LINE - 0.05 },
      { name: 'One ball', at: LINE, still: TRY - 0.4 },
      { name: 'Any start', at: TRY, still: RISE - 0.05 },
      { name: 'The ground', at: RISE, still: MAP - 0.05 },
      { name: 'A bowl', at: MAP, still: OFF - 0.05 },
      { name: 'The promise', at: OFF, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [SAID, UP + 0.3, `Will it rain at the wedding tomorrow?<br>This AI says ${b('90%')}.`],
      [ALL, LINE + 0.3, `${b(N)} copies of it disagree.<br>How sure can we be?`],
      [ONE, DAYS + 0.3, 'One ball moves them all.<br>Further back, their answers spread more.'],
      [KNOW, TRY, `They learn from the last ${b(WEEKS)} days.<br>Now ${b(this.yes([this.first.m.at(-1), this.first.c.at(-1)]))} of ${N} say rain.`],
      [SAME, RISE + 0.3, 'Again they agree. But nobody can<br>try every start.'],
      [HILL, STRING + 0.3, `Under the ball lies a ground. The higher,<br>the worse they fit the ${WEEKS} days.`],
      [CUT, MAP + 0.3, 'Usually this spread is squared.<br>Then a tight string cuts through the ground.'],
      [BOWL, OFF + 0.3, 'We leave the spread as it is: a bowl.<br>Every string stays above it.'],
      [PROMISE, ROLL + 0.3, `In a bowl, every round leads closer.<br>We promise: at most ${b(number(rounds))} rounds.`],
      [TOOK, MANY + 0.3, `It stayed below the promised line.<br>It took ${b(number(took))} rounds.`],
      [LAST, END, `${b(N)} other starts: all keep their promise.<br>Now we can plan the wedding.`],
    ];
    this.tries = [{ at: TRY, done: () => this.hand.phase === 'there' && this.hand.clock > 1.3 }];
    this.rest();
    this.frame(1440, 900);
  }

  /* ---------- the places ---------- */
  height(m, c) {
    return this.ground.at(m, c).L - this.ground.least;
  }
  frame(w, h) {
    Object.assign(this, { w, h });
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      turn = (this.turn = turnPart(w, h)),
      cols = tall ? 10 : 16,
      rows = N / cols;
    // the one window lies near the middle; its neighbour changes places with it
    const mixed = [...this.mixed],
      at = tall ? 74 : 72;
    mixed[mixed.indexOf(at)] = mixed[this.hero];
    mixed[this.hero] = at;
    this.slots = mixed.map((k) => [((k % cols) + 0.5 - cols / 2) * CW, SHEET + (Math.floor(k / cols) + 0.5 - rows / 2) * CH]);
    const [x, y] = this.slots[this.hero];
    this.near = this.slots.map(([a, c], i) => i !== this.hero && Math.abs(a - x) < 2.6 * CW && Math.abs(c - y) < 2.6 * CH);
    // on the line: as far as there is room; what is surer than that lies at its end
    this.ends = tall ? 3.1 : 4.1;
    this.size = tall ? 1.9 : 1.36; // of a window there
    const box = [free[0], free[1] - 8, free[2], free[3] + 8],
      W = 2 * this.ends * S + 240,
      top = tall ? -2850 : -2080,
      foot = tall ? 2300 : 1720;
    this.days = this.wet.map((_, k) => (tall ? [((k % 7) - 3) * 700, -2540 + 530 * Math.floor(k / 7)] : [(k - (WEEKS - 1) / 2) * 486, -1700]));
    this.daySize = tall ? 7.2 : 5;
    const flat = { x: 0, y: (top + foot) / 2, zoom: fill(box, W, foot - top), blur: 0 };
    this.laid = layOut(this.days, { hands: [[1500, foot + 1500], [-1500, foot + 1500]], every: 0.2, size: 4, seed: 4 });
    /* the camera */
    const one = { x, y, zoom: tall ? fill(free, 92, 80) : fill(free, 108, 73), pitch: 15, yaw: -5, blur: 26, focus: [x, y, 0] },
      rim = (far, map = 0, side = WIDE) =>
        [-1, -0.5, 0, 0.5, 1].flatMap((u) => [NEAR, 1, far / 2, far].map((c) => place(side * u, c, this.height(side * u, c), map))),
      heap = [[-900, 200, 0], [1300, 200, 0], [S * this.home[0], 130 + this.deep(this.home[1]), 0]],
      mine = turn.box,
      room = [box[0], tall ? 84 : 88, box[2], h - (tall ? 226 : 188) - (tall ? 84 : 88) - 20],
      all = settle({ box: room }, free, cols * CW - 8, rows * CH - 8, { y: SHEET, blur: 0 }),
      low = this.fits({ pitch: 70, yaw: tall ? -48 : -58 }, [...rim(FAR, 0), ...rim(FAR, 1)], room),
      bowl = this.fits({ pitch: 52, yaw: -12 }, [...rim(tall ? 3.6 : 4.4, 0, tall ? 2.7 : 3.6), ...heap], room),
      wide = this.fits({ pitch: 57, yaw: -30 }, [...rim(FAR), ...heap], room),
      last = this.fits({ pitch: 57, yaw: -30 }, [...rim(FAR), ...heap], mine);
    this.side = this.fits({ pitch: 70, yaw: tall ? -48 : -58 }, [...rim(FAR, 0), ...rim(FAR, 1), ...heap], mine);
    this.shots = [[0, one], [UP, one], [ALL - 0.05, all], [LINE + 0.1, all], [DOWN, flat], [RISE, flat], [HILL - 0.1, low], [OFF, low], [PROMISE - 0.1, bowl], [MANY, bowl], [MANY + 1.3, wide]];
    this.look = [[0, wide], [UPWARD, wide], [THERE, last]];
    const [bx, by, bw, bh] = mine;
    this.other = tall ? { at: [bx, by + bh + 4], align: 0 } : { at: [bx + bw, by + bh - 24], align: 1 };
    this.white = { ...margins(turn, h), bottom: tall ? 226 : 188, soft: 30 }; // the sentences of the film are higher than those of your turn
    this.sunk = margins(turn, h).bottom;
    return free;
  }
  /** The camera that looks this way and has all the points in a box of the screen. */
  fits(way, points, [bx, by, bw, bh]) {
    const cam = { x: 0, y: -2000, z: 1000, zoom: 0.08, blur: 0, ...way };
    for (let n = 0; n < 12; n++) {
      const l = eye(cam, this.w, this.h, this.free),
        all = points.map((p) => l.see(...p)),
        [x0, x1, y0, y1] = [0, 1].flatMap((k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))]),
        dx = ((x0 + x1) / 2 - bx - bw / 2) / cam.zoom,
        dy = ((y0 + y1) / 2 - by - bh / 2) / cam.zoom;
      cam.x += l.R[0] * dx + l.N[0] * dy;
      cam.y += l.R[1] * dx + l.N[1] * dy;
      cam.z += l.R[2] * dx + l.N[2] * dy;
      cam.zoom *= Math.min(bw / (x1 - x0), bh / (y1 - y0));
    }
    return cam;
  }
  /** Where window i lies when the ball is at [m, c]: on the line at its own answer, in a heap that is as high as many of them say about the same. */
  spot(i, [m, c]) {
    const z = this.z[i],
      x = clamp(m + c * z, -this.ends, this.ends),
      deep = Math.max(0.45 * PANE.h * this.size, this.deep(c) * Math.exp((-z * z) / 2));
    return [S * x, 130 + ((i * 0.6180339887) % 1) * deep];
  }
  /** How deep the heap is at its middle, for a spread c: as deep as so many windows for every millimetre of the line need. */
  deep(c) {
    return (N / Math.sqrt(2 * Math.PI) / (c * S)) * PANE.w * PANE.h * this.size ** 2 * 0.9;
  }

  /* ---------- the ball ---------- */
  /** Where a run is, a part u (0 to 1) of its rounds. */
  along(r, rounds) {
    const k = clamp(rounds, 0, r.took),
      a = Math.floor(k),
      z = Math.min(r.took, a + 1);
    return [mix(r.m[a], r.m[z], k - a), mix(r.c[a], r.c[z], k - a)];
  }
  /** The rounds that have passed when the ball rolls for u of its time. */
  static rounds(r, u) {
    return r.took * clamp(u) ** 1.7;
  }
  /** The place of the ball at time t of the film. */
  ball(t) {
    const { home, first, second } = this;
    if (t < RUN) return between(START, CLOSE, reach(t - SHOW, 0.8, 0) - reach(t - SHOW - 1, 0.85, 0));
    if (t < TRY) return this.along(first, Rain.rounds(first, (t - RUN) / RUNS));
    if (t < RUN2) return between(this.from, AGAIN, reach(t - PULL, 0.85, 0));
    if (t < OFF) return this.along(second, Rain.rounds(second, (t - RUN2) / RUNS));
    if (t < ROLL) return between(home, START, reach(t - OFF - 0.35, 1.2, 0));
    return this.along(first, this.passed(t));
  }
  /** Rounds that have passed while the promised line sinks. */
  passed(t) {
    return this.first.rounds * clamp((t - ROLL) / ROLLS) ** 3.2;
  }
  /** On the ground, or carried over it. */
  sphere([m, c], { map = 0, up = 1, lift = 0, r = BALL, colour = 'blue', alpha = 1 } = {}) {
    const g = place(m, c, this.height(m, c), map, up);
    // it touches the ground beside its lowest point
    const { along, back: b_ } = this.ground.at(m, c),
      dy = map ? mix(1, (2 * c) / FAR, map) : 1,
      n = [(-up * HIGH * along) / S, (up * HIGH * b_) / dy / DEEP, 1],
      long = Math.hypot(...n);
    return [g[0] + (r * n[0]) / long, g[1] + (r * n[1]) / long, g[2] + (r * n[2]) / long + lift, r, colour, alpha, g[2]];
  }
  /** A string between two places, as far as `u` stretched: { lines, faces }: red where it runs under the ground. */
  string([p, q], u, map, faces, lines, only) {
    if (u <= 0) return;
    const A = place(...p, this.height(...p), map),
      B = place(...q, this.height(...q), map),
      n = only ? 24 : 48;
    let was = null;
    for (let k = 0; k <= n; k++) {
      const P = between(A, B, (u * k) / n),
        y = -P[1] / DEEP,
        // the spread that lies so far back
        c = map < 1e-3 ? y : ((q_) => (Math.sqrt((1 - map) ** 2 + 4 * q_ * y) - (1 - map)) / (2 * q_))(map / FAR),
        m = P[0] / S,
        g = place(m, c, this.height(m, c), map);
      if (was) {
        const over = P[2] + was[0][2] >= g[2] + was[1][2] - 3,
          colour = over ? 'blue' : 'red';
        if (only) lines.push([...was[1], ...g, 0.6, 'ink', 0.4]); // its trace on the ground
        lines.push([...was[0], ...P, only ? 1.5 : 2.4, colour, 1]);
        if (!only) {
          lines.push([...was[1], ...g, 1, 'ink', 0.75]);
          for (const f of [[...was[0], ...P, ...g], [...was[0], ...g, ...was[1]]]) faces.push([f, colour, over ? 0.16 : 0.34]);
        }
      }
      was = [P, g];
    }
  }

  /* ---------- the picture ---------- */
  /** Puts a window with its drops into the picture. */
  window(i, x, y, z, s, p, story, u) {
    const { panes, found } = this,
      mirror = luck(i, 8) < 0.5 ? -1 : 1,
      dark = gloom(p);
    this.cards.set(i, { x, y, z, w: PANE.w * s, h: PANE.h * s, ink: 1, alpha: 1 });
    panes.set([x, y, z, p, i + 1, dark, 1, s], EACH * this.n++);
    if (!u) return;
    const n = dropsAt(story, u, found);
    if ((this.m + n) * DROP > this.drops.length) {
      const more = new Float32Array(2 * this.drops.length + n * DROP);
      more.set(this.drops);
      this.drops = more;
    }
    for (let k = 0; k < n; k++) {
      const a = k * (KEYS + 1);
      this.drops.set([x + s * mirror * found[a], y + s * found[a + 1], z, s, found[a + 2], found[a + 3], mirror * found[a + 4], found[a + 5], found[a + 6], i + 1, p, dark, x, y, 1, 0], this.m++ * DROP);
    }
  }
  drawn() {
    const { n, m } = this;
    return { n, data: this.panes.subarray(0, EACH * n), drops: { n: m, data: this.drops.subarray(0, DROP * m) } };
  }
  /** What is printed of day k of the 14: one window and its drops, for windows.mjs. */
  print(k) {
    const own = small(k % TAKES);
    this.n = this.m = 0;
    this.window(k, 0, 0, 0, 1, this.wet[k] ? 0.95 : 0.05, own, this.wet[k] ? own.R[2 + (k % 2)] : 0);
    return this.drawn();
  }
  at(t, { trying = null } = {}) {
    const { cards, hand } = this,
      yours = t >= END;
    if (trying === null && t < TRY - 0.01) this.from = this.home;
    const held = trying === 0 || yours,
      ball = held ? hand.at : this.ball(t),
      map = yours ? hand.map : glide(t, RISE, RISE + 0.6) * (1 - glide(t, MAP, MAP + 1.6)),
      up = yours ? 1 : glide(t, RISE + 0.35, HILL - 0.1),
      out = { lines: [], under: [], faces: [], balls: [] };
    this.n = this.m = 0;
    /* the windows */
    const go = LINE + 0.1;
    for (let i = 0; i < N; i++) {
      const p = sure(ball[0] + ball[1] * this.z[i]),
        [x0, y0] = this.slots[i],
        u = reach(t - go - 0.45 * luck(i, 5), 1.35, 0);
      if (t < go) {
        const own = i === this.hero ? hero() : this.near[i] ? fine(i % NEARS) : small(i % TAKES);
        this.window(i, x0, y0, 0, 1, p, own, i === this.hero ? heroTime(t) : own.R[level(p)]);
        continue;
      }
      const [x, y] = this.spot(i, ball);
      this.window(i, mix(x0, x, u), mix(y0, y, u), u > 0 && u < 1 ? 2 + i * 0.1 : 0, mix(1, this.size, u), p, null, 0);
    }
    /* the 14 days: they are there as long as the table is flat */
    this.wet.forEach((_, k) => {
      const lies = this.laid[k],
        off = clamp((t - RISE - 0.03 * k) / 0.4) ** 2,
        s = this.daySize;
      if (yours || t < DAYS + lies.start || off >= 1) return cards.set(N + k, { alpha: 0 });
      const o = lies.at(t - DAYS);
      cards.set(N + k, { ...o, y: o.y - off * 2600, z: o.z * s, spin: o.spin + 0.04 * (luck(k, 7) - 0.5), w: PANE.w * s, h: PANE.h * s, front: picture(0, k), ink: 1, alpha: 1 });
    });
    /* the ball, and what it holds */
    if (t >= DOWN) {
      const fallen = clamp((t - DOWN) / 0.3),
        carried = t > OFF + 0.35 && t < ROLL ? 420 * Math.sin(Math.PI * reach(t - OFF - 0.35, 1.2, 0)) : 0;
      out.balls.push(this.sphere(ball, { map, up, lift: 2600 * (1 - fallen * fallen) + carried + (yours ? hand.lift : 0) }));
      const fan = clamp((t - FAN) / 0.45) * (1 - clamp((t - RISE) / 0.25)),
        from = [S * ball[0], back(ball[1], 0), 12];
      if (fan > 0)
        for (let i = 0; i < N; i++) {
          const x = clamp(ball[0] + ball[1] * this.z[i], -this.ends, this.ends) * S;
          out.under.push([...from, ...between(from, [x, 60, 0], fan), 0.45, 'blue', 0.34]);
        }
    }
    const ground = t > RISE ? { map, up, alpha: yours ? 1 : glide(t, RISE + 0.15, RISE + 0.7), ring: -1 } : null;
    /* the strings */
    if (yours) {
      if (hand.pulls > 0) this.string(this.strings[0], clamp(hand.pulls), hand.map, out.faces, out.lines);
    } else if (t > STRING && t < OFF + 0.4) {
      const gone = clamp((t - OFF) / 0.35) ** 2;
      this.strings.forEach((s, k) => this.string(s, (k ? reach(t - MORE - 0.12 * k, 0.45, 0) : reach(t - STRING, 0.6, 0)) * (1 - gone), map, out.faces, out.lines, k));
    }
    /* the promise */
    const { first } = this;
    if (yours) ground.ring = hand.ring;
    else if (t >= PROMISE - 0.4 && t < MANY) ground.ring = first.gap * first.share ** this.passed(t) * clamp((t - PROMISE + 0.4) / 0.35);
    /* 160 starts */
    const some = yours ? 1 - clamp(hand.time / 0.5) : 1;
    if (t >= MANY && some > 0)
      this.starts.forEach((r, i) => {
        const down = clamp((t - MANY - 0.05 - 0.55 * luck(i, 3)) / 0.32);
        if (down <= 0) return;
        const k = clamp((t - FALL - 0.2 * luck(i, 4)) / (FALLS - 0.2)) * (KEPT - 1),
          a = Math.min(KEPT - 2, Math.floor(k));
        out.balls.push(this.sphere(between(r.at[a], r.at[a + 1], k - a), { lift: 1500 * (1 - down * down), r: 62, alpha: some }));
      });
    // while the spread is squared, the reader sees the ground from the side
    const cam = !yours ? shot(this.shots, t) : hand.map ? travel(this.look[2][1], this.side, dolly(hand.map)) : shot(this.look, hand.time);
    return {
      cam, cards, windows: this.drawn(), ...out, ground, floor: 1, words: this.words(t, cam), white: yours ? { ...sink(this.white, this.sunk, clamp((hand.time - UPWARD) / 0.6)), soft: this.tall ? 14 : 30 } : this.white, live: yours && hand.time < GIVE,
      say: yours ? { text: this.told(), alpha: word(hand.time, THERE), key: hand.phase + hand.goal, loud: this.told().replace(/<br>/g, ' ').replace(/<\/?b>/g, '') } : trying === 0 ? this.trying() : saying(this.lines, t),
    };
  }
  words(t, cam) {
    const { tall, hand } = this,
      out = [],
      yours = t >= END,
      { zoom } = this.shots[4][1],
      size = (tall ? 17 : 21) / zoom,
      end = this.ends * S,
      flat = word(t, DOWN - 0.3, RISE + 0.3);
    if (flat > 0) out.push({ s: 'dry', x: -end, y: 640 + size, size, alpha: flat }, { s: 'rain', x: end, y: 640 + size, size, align: 1, alpha: flat });
    // how many rounds have passed
    const passed = yours ? hand.run && Math.min(hand.passed, hand.run.rounds) : t > ROLL && this.passed(t),
      there = yours ? +(hand.phase === 'rolls') : word(t, ROLL, ROLL + ROLLS);
    if (there > 0 && passed !== null) out.push({ s: `round ${number(Math.round(passed))}`, x: 2100, y: 330, size: (tall ? 17 : 21) / (yours ? this.look[2][1] : this.shots.at(-3)[1]).zoom, top: true, stand: true, colour: 'blue', alpha: there });
    if (!yours) return out;
    // blue words at a place of the screen, upright on the table
    const l = eye(cam, this.w, this.h, this.free),
      [x, y] = l.touch(...this.other.at);
    out.push({ x, y, size: this.turn.two / l.see(x, y)[2], stand: true, top: true, align: this.other.align, colour: 'blue', s: hand.goal ? 'Back to the bowl' : 'Square the spread', alpha: word(hand.time, THERE) });
    return out;
  }

  /* ---------- the hand ---------- */
  rest() {
    this.from = this.home;
    this.hand = { at: [...this.home], phase: 'rest', clock: 0, run: null, time: 0, passed: 0, map: 0, goal: 0, pulls: 0, ring: -1, lift: 0 };
  }
  trying() {
    const { phase } = this.hand;
    return phase === 'there'
      ? { text: 'They agree again.', alpha: 1, key: 'there' }
      : phase === 'rolls' ? { text: 'They learn again.', alpha: 1, key: 'rolls' }
        : { text: 'Pull the ball to another start<br>and let go.', alpha: 1, key: 'try' };
  }
  told() {
    const { phase, run, map, goal } = this.hand;
    if (goal || map > 0.5) return 'Now the string cuts through the ground.<br>Here our proof fails.';
    if (phase === 'held') return `From here we promise:<br>at most ${b(number(this.ground.promise(...this.hand.at).rounds))} rounds.`;
    if (phase === 'rolls') return `We promised: at most ${b(number(run.rounds))} rounds.`;
    if (phase === 'there') return `We promised at most ${b(number(run.rounds))} rounds.<br>It took ${b(number(run.took))}.`;
    return 'Put the ball anywhere and let go.<br>We promise when it arrives.';
  }
  drop() {
    this.from = [...this.hand.at];
    this.hand.phase = 'rest';
  }
  tick(dt, t) {
    const h = this.hand,
      yours = t >= END;
    if (!yours && h.time) this.rest();
    let live = false;
    if (yours && h.time < GIVE) {
      h.time = calm.matches ? GIVE : Math.min(GIVE, h.time + dt);
      // meanwhile the ball is carried up to the first start
      const u = reach(h.time - 0.6, 1.4, 0);
      h.at = between(this.home, START, u);
      h.lift = 420 * Math.sin(Math.PI * u);
      if (h.time >= GIVE) h.ring = this.height(...h.at);
      live = true;
    }
    // the string is stretched while the spread is squared
    const go = (key, to, long) => {
      if (h[key] === to) return;
      h[key] = calm.matches ? to : to > h[key] ? Math.min(to, h[key] + dt / long) : Math.max(to, h[key] - dt / long);
      live = true;
    };
    go('map', h.goal, 1.3);
    go('pulls', h.goal || h.map > 0 ? 1 : 0, 0.7);
    if (h.phase === 'rolls') {
      h.clock += dt;
      const u = calm.matches ? 1 : clamp(h.clock / (yours ? ROLLS : RUNS)),
        passed = yours ? h.run.rounds * u ** 3.2 : Rain.rounds(h.run, u);
      h.at = this.along(h.run, passed);
      h.passed = passed;
      h.ring = yours ? h.run.gap * h.run.share ** passed : -1;
      if (u === 1) Object.assign(h, { phase: 'there', clock: 0 });
      return true;
    }
    if (h.phase === 'there' && h.clock < 2) {
      h.clock += dt;
      live = true;
    }
    return live;
  }
  here(t) {
    return t >= END ? this.hand.time >= GIVE : t === TRY;
  }
  /** The place of the ground, or of the table, that is seen at a place of the screen. */
  under(px, py, lens, t) {
    if (t < END) {
      const [x, y] = lens.touch(px, py);
      return [clamp(x / S, -2.6, 2.6), clamp(-y / DEEP, 0.25, 1.95)];
    }
    let best = [0, 0],
      far = Infinity,
      [m0, m1, c0, c1] = [-WIDE + 0.15, WIDE - 0.15, NEAR + 0.05, 7];
    for (let n = 0; n < 4; n++) {
      const dm = (m1 - m0) / 20,
        dc = (c1 - c0) / 20;
      for (let i = 0; i <= 20; i++)
        for (let j = 0; j <= 20; j++) {
          const m = m0 + i * dm,
            c = c0 + j * dc,
            [x, y] = lens.see(...place(m, c, this.height(m, c))),
            d = Math.hypot(x - px, y - py);
          if (d < far) [best, far] = [[m, c], d];
        }
      m0 = Math.max(m0, best[0] - dm);
      m1 = Math.min(m1, best[0] + dm);
      c0 = Math.max(c0, best[1] - dc);
      c1 = Math.min(c1, best[1] + dc);
    }
    return best;
  }
  onBall(e, lens, t) {
    const [x, y, z, r] = this.sphere(this.hand.at, { up: +(t >= END) }),
      [a, c, unit] = lens.see(x, y, z);
    return Math.hypot(e.clientX - a, e.clientY - c) < Math.max(30, r * unit * 1.8);
  }
  /** On the words that square the spread. */
  onWords(e, t) {
    const { at: [x, y], align } = this.other,
      { two } = this.turn,
      wide = 8.6 * two,
      a = e.clientX - (x - align * wide),
      c = e.clientY - y;
    return t >= END && a > -12 && a < wide + 12 && c > -1.6 * two && c < 0.9 * two;
  }
  hover(e, lens, t) {
    if (!this.here(t)) return '';
    return this.onWords(e, t) ? 'pointer' : !this.hand.goal && this.onBall(e, lens, t) ? 'grab' : '';
  }
  /** The spread squared, or not. */
  square() {
    this.hand.goal = 1 - this.hand.goal;
  }
  tap(e, lens, t) {
    if (!this.here(t) || !this.onWords(e, t)) return t >= END;
    this.square();
    return true;
  }
  down(e, lens, t) {
    if (!this.here(t) || this.hand.goal || this.hand.map || !this.onBall(e, lens, t)) return false;
    Object.assign(this.hand, { phase: 'held', run: null, ring: t >= END ? this.height(...this.hand.at) : -1, lift: 0 });
    this.time = t;
    return true;
  }
  move(e, lens) {
    this.hand.at = this.under(e.clientX, e.clientY, lens, this.time);
    if (this.time >= END) this.hand.ring = this.height(...this.hand.at);
  }
  up() {
    this.go();
  }
  key(e, t) {
    const h = this.hand;
    if (t < END || h.phase === 'rolls') return false;
    if (e.key === 's') this.square();
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      h.at = [h.at[0], clamp(h.at[1] * (e.key === 'ArrowUp' ? 1.25 : 0.8), NEAR + 0.05, 7)];
      Object.assign(h, { phase: 'held', run: null, ring: this.height(...h.at), lift: 0 });
    } else return false;
    return true;
  }
  /** It is let go. */
  go() {
    const h = this.hand;
    if (h.phase === 'rolls') return;
    h.run = this.ground.run(...h.at);
    Object.assign(h, { phase: 'rolls', clock: 0 });
  }
  /** The card of the home sheet turns into the first window. */
  get door() {
    const [x, y] = this.slots[this.hero];
    return { x, y, w: PANE.w };
  }
}
