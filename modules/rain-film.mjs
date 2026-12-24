/* The film of the 160 versions of a weather program, as a pure function of time. One window in the rain: the program says 90%. 160 versions of it say other
 * numbers. Each window goes to the place of its answer, dry on the left and rain on the right. They learn from the last 14 days, round by round, from two starts.
 * Then all 160 become one ball: left and right is their middle, further back they are further apart, and its height is how badly they fit the days. The ground
 * under it is cut open. With the usual measure, the spread squared, it is long and gets no steeper higher up, and a ball that takes plain steps down creeps. With the
 * spread itself the same heights lie closer: a bowl, where higher means steeper, so every round is sure to take a part of the height, and the number of rounds
 * is promised before the start.
 * Worked out, not drawn: the ground, every run, every promise (published-maths.mjs), and 160 runs in data/natural-gradient/starts.json. The days are real
 * days of Seattle. Drawn freely: hills, light and drops in the windows. The ground: ground.mjs, the windows: windows.mjs, the drops: glass.mjs. */
import { Cards, clamp, fill, lens as eye, mix, picture, travel } from './stage.mjs';
import { chance as luck, framed, freePart, glide, saying, shot } from './film.mjs';
import { dolly, layOut, reach } from './nature.mjs';
import { margins, settle, sink, turnPart } from './turn.mjs';
import { Ground, quantile } from './published-maths.mjs';
import { dropsAt, KEYS, Pane, take } from './glass.mjs';
import { DROP, EACH, PANE } from './windows.mjs';
import { back, DEEP, FAR, HIGH, LEFT, NEAR, OVER, place, RIGHT, S, SQUARE } from './ground.mjs';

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
export const EARLY = 50; // after so many rounds the film asks
const BALL = 210, // its radius
  HIGHUP = [0.3, 3]; // from here it shows how plain steps go on both grounds,
export const STEP = 0.02, // each so long for every unit that the ground is steep,
  STEPS = 36; // so many
const EVERY = 3; // after so many it leaves a mark
/** Plain steps downhill from a place, on the ground with the square of the spread (map 1) or with the spread (0): [[m, c], ...]. */
export function steps(ground, [m, c], map, rounds = STEPS) {
  const out = [[m, c]];
  for (let k = 0; k < rounds; k++) {
    const { along, back: b_ } = ground.at(m, c);
    m -= STEP * along;
    c = map ? Math.sqrt(Math.max(1e-4, c * c - (STEP * b_ * SQUARE * SQUARE) / (2 * c))) : c - STEP * b_;
    out.push([m, c]);
  }
  return out;
}

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is still, and nothing moves for READ seconds from then on. */
const READ = 1.42,
  after = (t, more = 0) => +(t + READ + more).toFixed(2);
const SAID = 2.4, // A new weather program says 90%.
  UP = after(SAID), // back over all the windows
  ALL = UP + 1.6, // We ask 160 versions of it. They do not agree.
  LINE = after(ALL), // every window goes to the place of its answer
  THERE_ = LINE + 1.95, // so many say dry, so many rain
  DAYS = THERE_ + 0.25, // the 14 days are laid down
  LEARN = DAYS + 1.84, // So all 160 learn ...
  RUN = after(LEARN),
  STOP = RUN + 1.2, // After 50 rounds ... When can we trust them?
  RUNON = after(STOP, 0.2),
  TRY = RUNON + 1.2, // after 220 rounds they rest: the visitor's hand,
  PULL = TRY + 0.1, // or the film's own
  RUN2 = PULL + 1.05,
  RUNS = 1.3,
  SAME = RUN2 + RUNS + 0.15, // Almost the same answer.
  AWAY = after(SAME), // the days are taken away
  GATHER = AWAY + 0.35, // the windows fly together into one ball
  RISE = GATHER + 1.25, // the ground comes up out of the table
  HOLD = RISE + 1.75, // All 160 are now one ball.
  LIFT = after(HOLD), // it is put high up
  CREEP = LIFT + 1.05, // and takes 36 steps down
  PACE = 2,
  FLAT = CREEP + PACE + 0.1, // High up, this ground is almost flat.
  MAP = after(FLAT), // the spread is measured differently
  BOWL = MAP + 1.75, // the same ground is a bowl
  OFF = after(BOWL), // we go nearer
  STEEP = OFF + 1.5, // In a bowl, higher always means steeper.
  BEAT = after(STEEP), // 36 steps again, without a word
  BACK = BEAT + PACE + 0.5, // it is carried to the first start
  SHARE = BACK + 1.05, // So before it starts, we can promise
  ROLL = after(SHARE), // it rolls, and the promised line sinks
  ROLLS = 2.3,
  NEEDED = ROLL + ROLLS + 0.1, // It needed 220.
  MANY = after(NEEDED), // 160 balls
  FALL = MANY + 0.65,
  FALLS = 1.2,
  LAST = FALL + FALLS + 0.15, // the promise held
  END = +after(LAST, 0.05).toFixed(1);
export const T = { SAID, UP, ALL, LINE, DAYS, LEARN, RUN, STOP, RUNON, TRY, PULL, RUN2, SAME, AWAY, GATHER, RISE, HOLD, LIFT, CREEP, FLAT, MAP, BOWL, OFF, STEEP, BEAT, BACK, SHARE, ROLL, NEEDED, MANY, FALL, LAST, END };
const FLIES = 0.6; // so long a window flies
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
    this.rests = this.along(this.first, Infinity); // where the first run ends
    this.creeps = steps(g, HIGHUP, 1);
    this.rolls = steps(g, this.creeps.at(-1), 0);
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
    this.length = END;
    this.asked = RUNON;
    this.chapters = [
      { name: 'What it does', at: 0, still: LINE - 0.05 },
      { name: 'The problem', at: DAYS, still: RUNON - 0.15 },
      { name: 'Try it', at: RUNON, still: AWAY - 0.05 },
      { name: 'Why', at: AWAY, still: BEAT - 0.05 },
      { name: 'The idea', at: BACK, still: ROLL - 0.05 },
      { name: 'The test', at: MANY, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    const some = (r, k) => b(this.yes([r.m.at(k), r.c.at(k)])),
      { rounds, took } = this.first;
    this.lines = [
      [SAID, UP + 0.3, `Will it rain at the wedding tomorrow?<br>This weather program says ${b('90%')}.`],
      [ALL, LINE + 0.3, `How sure is it? We ask ${b(N)} versions:<br>the more they agree, the surer it is.`],
      [LEARN, RUN + 0.3, `They disagree. So all ${N} learn from the last<br>${b(WEEKS)} days, and change a little every round.`],
      [STOP, RUNON + 0.1, `After ${b(EARLY)} rounds, ${some(this.first, EARLY)} say rain.<br>How long must they learn at most?`],
      [SAME, AWAY + 0.3, `Almost the same: ${some(this.second, -1)} say rain.<br>But nobody can try every start.`],
      [HOLD, LIFT + 0.3, `All ${b(N)} are now one ball. The better<br>they fit the ${WEEKS} days, the lower it lies.`],
      [FLAT, MAP + 0.3, 'Here, higher does not mean steeper. So the ball<br>creeps, and we cannot promise an end.'],
      [BOWL, OFF + 0.3, 'We only measure the spread of answers differently,<br>and the same ground becomes a bowl.'],
      [STEEP, BEAT + 0.3, 'In a bowl, higher means steeper. So each round<br>takes at least a fixed share of the height.'],
      [SHARE, ROLL + 0.3, `So before it starts, we can promise:<br>from here, at most ${b(number(rounds))} rounds.`],
      [NEEDED, MANY + 0.3, `It needed ${b(took)}. We proved such a promise<br>for a fast method that works well in practice.`],
      [LAST, END, `From many other starts, the promise held, too.<br>So we know before we start when to stop.`],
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
    this.ends = tall ? 2.7 : 3.3;
    this.size = tall ? 2 : 1.6; // of a window there
    const box = [free[0], free[1] - 8, free[2], free[3] + 8],
      W = 2 * this.ends * S + 240,
      top = tall ? -1980 : -790,
      foot = tall ? 2900 : 1960;
    this.days = this.wet.map((_, k) => (tall ? [((k % 7) - 3) * 640, -1700 + 500 * Math.floor(k / 7)] : [(k - (WEEKS - 1) / 2) * 384, -580]));
    this.daySize = tall ? 6.6 : 4;
    const flat = { x: 0, y: (top + foot) / 2, zoom: fill(box, W, foot - top), blur: 0 };
    this.flat = flat;
    this.laid = layOut(this.days, { hands: [[1500, foot + 1500], [-1500, foot + 1500]], every: 0.13, size: 4, seed: 4 });
    /* the camera */
    const one = { x, y, zoom: tall ? fill(free, 92, 80) : fill(free, 108, 73), pitch: 15, yaw: -5, blur: 26, focus: [x, y, 0] },
      rim = (map = 0, right = RIGHT) => [0, 0.25, 0.5, 0.75, 1].flatMap((u) => [NEAR, 0.7, 1.6, FAR].map((c) => ((m) => place(m, c, this.height(m, c), map))(mix(LEFT, right, u)))),
      mine = turn.box,
      room = [box[0], tall ? 100 : 80, box[2], h - (tall ? 226 : 188) - (tall ? 100 : 80) - 12],
      all = settle({ box: room }, free, cols * CW - 8, rows * CH - 8, { y: SHEET, blur: 0 }),
      // the ground cut open, from the side: what stands behind the cut, and the cut down to the table
      cut = (this.cut = this.home[0] + 0.28),
      base = (map) => [[S * cut, back(FAR, map), 0], [S * cut, back(NEAR, map), 0]],
      side = tall ? { pitch: 72, yaw: -46 } : { pitch: 79, yaw: -86 },
      low = this.fits(side, [...rim(1, cut), ...base(1)], tall ? [room[0] + 50, room[1], room[2] - 50, room[3]] : [room[0] + 90, room[1] + 6, room[2] - 90, room[3] - 6]),
      // as the ground grows shorter, it stays in the middle
      along = { ...low, y: low.y + (back(FAR, 0) - back(FAR, 1)) / 2 },
      way = tall ? { pitch: 62, yaw: -40 } : { pitch: 65, yaw: -48 },
      bowl = this.fits(way, [...rim(0), [S * LEFT, 0, 0], [S * RIGHT, 0, 0], [S * RIGHT, back(FAR, 0), 0]], room),
      last = this.fits(way, [...rim(0), [S * RIGHT, 0, 0]], mine);
    this.side = this.fits({ pitch: 72, yaw: tall ? -46 : -62 }, [...rim(0), ...rim(1)], mine);
    this.shots = [[0, one], [UP, one], [ALL - 0.05, all], [LINE + 0.1, all], [THERE_ - 0.1, flat], [RISE, flat], [HOLD - 0.1, low], [MAP + 0.1, low], [BOWL - 0.1, along], [OFF, along], [STEEP - 0.1, bowl]];
    const wide = bowl;
    this.look = [[0, wide], [UPWARD, wide], [THERE, last]];
    const [bx, by, bw, bh] = mine;
    this.other = tall ? { at: [bx, by + bh + 4], align: 0 } : { at: [bx + bw, by + bh - 24], align: 1 };
    this.white = { ...margins(turn, h), bottom: tall ? 226 : 188, soft: 30 }; // the sentences of the film are higher than those of your turn
    this.sunk = margins(turn, h).bottom;
    return free;
  }
  /** The camera that looks this way and has all the points in a box of the screen. */
  fits(way, points, box) {
    return framed({ x: 0, y: -2000, z: 1000, zoom: 0.08, ...way }, points, box, this.w, this.h, this.free);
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

  /** When window i leaves for the ball. */
  leaves(i) {
    return GATHER + 0.65 * (0.75 * luck(i, 6) + 0.25 * luck(i, 2));
  }
  /** Where a height is reached to the right of the lowest place. */
  edge(h) {
    let [a, z] = [this.home[0], RIGHT];
    for (let k = 0; k < 30; k++) this.height((a + z) / 2, this.home[1]) < h ? (a = (a + z) / 2) : (z = (a + z) / 2);
    return place(a, this.home[1], h);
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
    const { first, second } = this,
      carry = (from, to, at, long = 0.95) => between(from, to, reach(t - at, long, 0));
    if (t < RUNON) return this.along(first, EARLY * clamp((t - RUN) / (STOP - RUN - 0.15)) ** 1.4);
    if (t < TRY) return this.along(first, mix(EARLY, first.took, clamp((t - RUNON) / (TRY - RUNON - 0.15)) ** 1.4));
    if (t < RUN2) return carry(this.from, AGAIN, PULL, 0.85);
    if (t < LIFT) return this.along(second, Rain.rounds(second, (t - RUN2) / RUNS));
    if (t < CREEP) return carry(this.along(second, Infinity), HIGHUP, LIFT);
    if (t < BEAT) return Rain.step(this.creeps, Rain.steps(t, CREEP));
    if (t < BACK) return Rain.step(this.rolls, Rain.steps(t, BEAT));
    if (t < ROLL) return carry(this.rolls.at(-1), START, BACK);
    return this.along(first, this.passed(t));
  }
  /** How many plain steps are done, both times at the same pace; and where the ball is then. */
  static steps(t, at) {
    return STEPS * clamp((t - at) / PACE);
  }
  static step(way, k) {
    const a = Math.min(way.length - 2, Math.floor(k));
    return between(way[a], way[a + 1], k - a);
  }
  /** How high it is carried over the ground at t. */
  carried(t) {
    return [LIFT, BACK].reduce((z, at) => z + (t > at && t < at + 0.95 ? 700 * Math.sin(Math.PI * reach(t - at, 0.95, 0)) : 0), 0);
  }
  /** Rounds that have passed while the promised line sinks. */
  passed(t) {
    return this.first.rounds * clamp((t - ROLL) / ROLLS) ** 2.6;
  }
  /** On the ground, or carried over it. */
  sphere([m, c], { map = 0, up = 1, lift = 0, r = BALL, colour = 'blue', alpha = 1 } = {}) {
    const g = place(m, c, this.height(m, c), map, up);
    // it touches the ground beside its lowest point
    const { along, back: b_ } = this.ground.at(m, c),
      dy = map ? mix(1, (2 * c) / SQUARE, map) : 1,
      n = [(-up * HIGH * along) / S, (up * HIGH * b_) / dy / DEEP, 1],
      long = Math.hypot(...n);
    return [g[0] + (r * n[0]) / long, g[1] + (r * n[1]) / long, g[2] + (r * n[2]) / long + lift, r, colour, alpha, g[2]];
  }
  /** A piece of the ground under the ball as a flat plate: it shows how steep the ground is there. */
  plate([m, c], { map, up }, grown, { faces, lines }) {
    if (grown <= 0) return;
    const { along, back: b_ } = this.ground.at(m, c),
      dy = mix(1, (2 * c) / SQUARE, map),
      // how much higher for every unit of the table to the right, and down the page
      [gx, gy] = [(up * HIGH * along) / S, (-up * HIGH * b_) / dy / DEEP],
      flat = Math.hypot(gx, gy) || 1,
      long = Math.hypot(1, flat),
      a = [gx / flat / long, gy / flat / long, flat / long],
      q = [-gy / flat, gx / flat, 0],
      mid = place(m, c, this.height(m, c), map, up),
      at = (u, v, z) => mid.map((w, k) => w + grown * (640 * u * a[k] + 330 * v * q[k]) + (k === 2 ? z : 0)),
      [A, B, C, D] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => at(u, v, 12)),
      quad = (P, Q, R, W, colour, alpha) => faces.push([[...P, ...Q, ...R], colour, alpha], [[...P, ...R, ...W], colour, alpha]);
    quad(A, B, C, D, 'blue', 0.42);
    [[A, B], [B, C], [C, D], [D, A]].forEach(([P, Q]) => lines.push([...P, ...Q, 1.4, 'blue', grown]));
  }
  /** Marks that the ball leaves after every few steps, and under each how high it was, on the cut side of the ground. */
  marks(way, k, map, left, { balls, lines }) {
    for (let j = 0; j <= k; j += EVERY) {
      const [m, c] = way[j],
        h = this.height(m, c);
      balls.push(this.sphere(way[j], { map, r: 0.6 * BALL * left, colour: 'pale' }));
      const y = back(c, map),
        top = place(this.cut, c, this.height(this.cut, c), map)[2];
      if (h > 0.05) lines.push([S * this.cut, y, OVER, S * this.cut, y, mix(OVER, top, left), this.tall ? 0.9 : 1.6, 'blue', 0.8]);
    }
  }

  /** The side of the ground where it is cut open: from the curve down to the table. */
  section({ map, up, alpha, cut }, { faces, lines }) {
    const n = 90;
    let was = null;
    for (let k = 0; k <= n; k++) {
      const c = NEAR + (FAR - NEAR) * (k / n) ** 1.6,
        g = place(cut, c, this.height(cut, c), map, up),
        foot = [g[0], g[1], 0];
      if (was) {
        faces.push([[...was[0], ...g, ...foot], 'side', alpha], [[...was[0], ...foot, ...was[1]], 'side', alpha]);
        lines.push([...was[0], ...g, 1.5, 'line', alpha]);
      }
      was = [g, foot];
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
  at(t, { trying = null, idle = 0 } = {}) {
    const { cards, hand } = this,
      yours = t >= END;
    if (trying === null && t < TRY - 0.01) this.from = this.rests;
    const held = trying === 0 || yours,
      // until it is touched the crowd sways a little: it can be pushed
      sway = trying === 0 && hand.phase === 'rest' ? 0.07 * Math.sin(2.4 * idle) * clamp(idle) : 0,
      ball = held ? [hand.at[0] + sway, hand.at[1]] : this.ball(t),
      map = yours ? hand.map : t < GATHER + 1.3 ? 0 : glide(t, RISE, RISE + 0.6) * (1 - glide(t, MAP + 0.1, MAP + 1.65)),
      up = yours ? 1 : glide(t, RISE + 0.4, HOLD - 0.1),
      stands = [S * ball[0], 130 + 0.45 * this.deep(ball[1]), 0], // among the windows
      out = { lines: [], faces: [], balls: [] };
    this.n = this.m = 0;
    this.now = held ? hand.at : ball;
    this.trying = trying === 0;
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
      if (t > GATHER) {
        // it flies up and into the ball
        const f = clamp((t - this.leaves(i)) / FLIES);
        if (f >= 1 || yours) {
          cards.set(i, { alpha: 0 });
          continue;
        }
        const g = f * f * (3 - 2 * f),
          s = mix(this.size, 0.35, g);
        this.window(i, mix(x, stands[0], g), mix(y, stands[1], g), 3 + i * 0.1 + 900 * Math.sin(Math.PI * g) * 0.5 + BALL * g, s, p, null, 0);
        continue;
      }
      this.window(i, mix(x0, x, u), mix(y0, y, u), u > 0 && u < 1 ? 2 + i * 0.1 : 0, mix(1, this.size, u), p, null, 0);
    }
    /* the 14 days: they are there as long as the table is flat */
    this.wet.forEach((_, k) => {
      const lies = this.laid[k],
        off = clamp((t - AWAY - 0.012 * k) / 0.32) ** 2,
        s = this.daySize;
      if (yours || t < DAYS + lies.start || off >= 1) return cards.set(N + k, { alpha: 0 });
      const o = lies.at(t - DAYS);
      cards.set(N + k, { ...o, y: o.y - off * 1800, z: o.z * s, spin: o.spin + 0.04 * (luck(k, 7) - 0.5), w: PANE.w * s, h: PANE.h * s, front: picture(0, k), ink: 1, alpha: 1 });
    });
    /* the ball: it grows with every window that comes in */
    if (t >= GATHER) {
      const all = yours ? 1 : this.z.reduce((n, _, i) => n + clamp((t - this.leaves(i) - FLIES + 0.12) / 0.12), 0) / N,
        r = BALL * Math.cbrt(all),
        lies = up < 1 && t < HOLD,
        o = this.sphere(ball, { map, up, r, lift: yours ? hand.lift : this.carried(t) });
      if (lies) [o[0], o[1], o[2]] = [mix(stands[0], o[0], glide(t, RISE, HOLD - 0.1)), mix(stands[1], o[1], glide(t, RISE, HOLD - 0.1)), Math.max(o[2], r)];
      if (r > 1) out.balls.push(o);
      if (!yours && t > CREEP) {
        const shrunk = 1 - clamp((t - MAP) / 0.3);
        if (shrunk > 0) this.marks(this.creeps, Rain.steps(t, CREEP), 1, shrunk, out);
        const gone = 1 - clamp((t - BACK) / 0.3);
        if (t > BEAT && gone > 0) this.marks(this.rolls, Rain.steps(t, BEAT), 0, gone, out);
      }
    }
    const ground = t > RISE ? { map, up, alpha: yours ? 1 : glide(t, RISE + 0.15, RISE + 0.7), ring: -1 } : null;
    if (ground && !yours) {
      ground.cut = mix(this.cut, RIGHT + 0.05, glide(t, BACK + 0.1, SHARE - 0.1));
      if (t < SHARE - 0.1) this.section(ground, out);
      this.plate(ball, ground, glide(t, CREEP - 0.1, CREEP + 0.15) * (1 - glide(t, BEAT, BEAT + 0.2)), out);
    }
    if (yours && hand.map > 0) this.plate(ball, ground, hand.map, out);
    /* the promise */
    const { first } = this;
    if (yours) ground.ring = hand.ring;
    else if (t >= SHARE - 0.35 && t < NEEDED + 9) ground.ring = first.gap * first.share ** this.passed(t) * clamp((t - SHARE + 0.35) / 0.3);
    /* 160 starts */
    const some = yours ? 1 - clamp(hand.time / 0.5) : 1;
    if (t >= MANY && some > 0)
      this.starts.forEach((r, i) => {
        const down = clamp((t - MANY - 0.05 - 0.5 * luck(i, 3)) / 0.32);
        if (down <= 0) return;
        const k = clamp((t - FALL - 0.2 * luck(i, 4)) / (FALLS - 0.2)) * (KEPT - 1),
          a = Math.min(KEPT - 2, Math.floor(k));
        out.balls.push(this.sphere(between(r.at[a], r.at[a + 1], k - a), { lift: 1800 * (1 - down * down), r: 85, alpha: some }));
      });
    // while the spread is squared, the reader sees the ground from the side
    const cam = !yours ? shot(this.shots, t) : hand.map ? travel(this.look[2][1], this.side, dolly(hand.map)) : shot(this.look, hand.time);
    return {
      cam, cards, windows: this.drawn(), ...out, ground, floor: 1, words: this.words(t, cam), white: yours ? { ...sink(this.white, this.sunk, clamp((hand.time - UPWARD) / 0.6)), soft: this.tall ? 14 : 30 } : this.white, live: (yours && hand.time < GIVE) || (trying === 0 && hand.phase === 'rest'),
      say: yours ? { text: this.told(), alpha: word(hand.time, THERE), key: hand.phase + hand.goal, loud: this.told().replace(/<br>/g, ' ').replace(/<\/?b>/g, '') } : trying === 0 ? this.asks() : saying(this.lines, t),
    };
  }
  words(t, cam) {
    const { tall, hand, flat } = this,
      out = [],
      yours = t >= END,
      size = (tall ? 17 : 28) / flat.zoom,
      end = this.ends * S,
      /* what each version says, on its glass */
      own = 1 - glide(t, LINE, LINE + 0.35);
    if (own > 0)
      for (let i = 0; i < N; i++) {
        const p = sure(START[0] + START[1] * this.z[i]),
          [x, y] = this.slots[i];
        out.push({ s: `${Math.round(100 * p)}%`, x, y: y + 23, z: 2.2, size: 17, align: 0.5, top: true, colour: gloom(p) > 0.5 ? 'white' : 'blue', alpha: own });
      }
    /* how many of them say rain */
    const there = word(t, THERE_ - 0.3, AWAY + 0.3),
      learns = this.trying ? hand.phase !== 'rest' && hand.run : t > RUN,
      ball = this.now,
      rain = this.yes(ball),
      low = tall ? -430 : 1330;
    if (there > 0) {
      out.push({ s: `${N - rain} say dry`, x: -end, y: low, size, alpha: there }, { s: `${rain} say rain`, x: end, y: low, size, align: 1, alpha: there });
      const n = this.trying ? hand.passed : t < RUNON ? EARLY * clamp((t - RUN) / (STOP - RUN - 0.15)) ** 1.4 : t < TRY ? mix(EARLY, this.first.took, clamp((t - RUNON) / (TRY - RUNON - 0.15)) ** 1.4) : t > RUN2 ? Rain.rounds(this.second, (t - RUN2) / RUNS) : 0;
      if (learns && n > 0) out.push({ s: `round ${number(Math.round(n))}`, x: 0, y: tall ? -430 : -80, size, align: 0.5, colour: 'blue', alpha: there });
    }
    // what the ground means
    const px = (n) => n / cam.zoom,
      up = (x, y, z, o) => out.push({ x, y, z, stand: true, top: true, ...o }),
      cut = word(t, HOLD - 0.3, LIFT + 0.2);
    if (cut > 0) {
      const at = (c, o) => ((p) => up(p[0], p[1], p[2], { size: px(tall ? 16 : 21), colour: 'ink', alpha: cut, ...o }))(place(this.cut, c, this.height(this.cut, c), 1));
      at(FAR, { s: 'fits badly', align: 1, z: place(this.cut, FAR, this.height(this.cut, FAR), 1)[2] + px(tall ? 9 : 12) });
      at(this.home[1], { s: 'fits well', align: 1, y: back(this.home[1], 1) + BALL + px(tall ? 4 : 12), z: OVER / 2 });
    }
    // how many rounds have passed, over the ball
    const over = (s, alpha) => {
        const [x, y, z] = this.sphere(ball, { map: t > MAP ? 0 : 1 }),
          left = t > BEAT ? 1.6 * BALL * (tall ? 0.8 : 1) : 0; // its marks lie to the right
        if (alpha > 0) up(x - left, y, z + (left ? 0.3 : 1) * BALL + px(tall ? 14 : 18), { s, size: px(tall ? 19 : 26), align: left ? 1 : tall ? 0.8 : 0.5, colour: 'blue', alpha });
      };
    if (!yours) {
      over(`${Math.round(Rain.steps(t, CREEP))} rounds`, word(t, CREEP, MAP + 0.25));
      over(`${Math.round(Rain.steps(t, BEAT))} rounds`, word(t, BEAT, BACK + 0.2));
      // in front of the bowl, under the ball: its rounds, and in the end what the 160 say
      const under = (s, alpha, colour) => alpha > 0 && up(S * this.home[0], 420, 0, { s, size: px(tall ? 18 : 25), align: 0.5, colour, alpha });
      under(`the ball: ${number(Math.min(this.first.took, Math.round(this.passed(t))))} rounds`, word(t, ROLL, MANY + 0.2), 'blue');
      under(`${rain} of ${N} say rain`, word(t, LAST), 'ink');
      // the promise lies on its line and sinks with it
      const line = word(t, SHARE - 0.1, MANY + 0.2);
      if (line > 0) {
        const { first } = this,
          h = first.gap * first.share ** this.passed(t),
          [x, y, z] = this.edge(h);
        up(x + px(tall ? 10 : 34), y, z - px(8), { s: t > ROLL ? `${tall ? '' : 'our '}promise: ${number(Math.round(this.passed(t)))}${tall ? '' : ' rounds'}` : 'our promise', size: px(tall ? 16 : 23), colour: 'ink', alpha: line });
      }
    }
    if (!yours) return out;
    // blue words at a place of the screen, upright on the table
    const l = eye(cam, this.w, this.h, this.free),
      [x, y] = l.touch(...this.other.at);
    out.push({ x, y, size: this.turn.two / l.see(x, y)[2], stand: true, top: true, align: this.other.align, colour: 'blue', s: hand.goal ? 'Our measure' : 'The usual measure', alpha: word(hand.time, THERE) });
    return out;
  }

  /* ---------- the hand ---------- */
  rest() {
    this.from = this.rests;
    this.hand = { at: [...this.rests], phase: 'rest', clock: 0, run: null, time: 0, passed: 0, map: 0, goal: 0, ring: -1, lift: 0 };
  }
  asks() {
    const { phase } = this.hand;
    return phase === 'there'
      ? { text: `Almost the same: ${b(this.yes(this.hand.at))} say rain.`, alpha: 1, key: 'there' }
      : phase === 'rolls' ? { text: 'They learn again.', alpha: 1, key: 'rolls' }
        : { text: `After ${b(this.first.took)} rounds, almost nothing changes.<br>Now push them to another start.`, alpha: 1, key: 'try' };
  }
  told() {
    const { phase, run, map, goal } = this.hand;
    if (goal || map > 0.5) return 'With the usual measure, higher does not mean steeper,<br>and the simple proof gives no promise.';
    if (phase === 'held') return `From here we promise:<br>at most ${b(number(this.ground.promise(...this.hand.at).rounds))} rounds.`;
    if (phase === 'rolls') return `Our promise: at most ${b(number(run.rounds))} rounds.`;
    if (phase === 'there') return `The ball needed ${b(number(run.took))} rounds. Our careful promise,<br>made before the start, was at most ${b(number(run.rounds))}.`;
    return 'Put the ball anywhere and let go.<br>We promise how long it takes at most.';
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
      h.at = between(this.rests, START, u);
      h.lift = 420 * Math.sin(Math.PI * u);
      if (h.time >= GIVE) h.ring = this.height(...h.at);
      live = true;
    }
    // the ground bends to the other measure
    const go = (key, to, long) => {
      if (h[key] === to) return;
      h[key] = calm.matches ? to : to > h[key] ? Math.min(to, h[key] + dt / long) : Math.max(to, h[key] - dt / long);
      live = true;
    };
    go('map', h.goal, 1.3);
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
    let best = [0, 0],
      far = Infinity,
      [m0, m1, c0, c1] = [LEFT + 0.05, RIGHT - 0.05, NEAR + 0.05, FAR - 0.05];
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
    if (t < END) {
      const [x, y] = lens.touch(e.clientX, e.clientY),
        [m, c] = this.hand.at;
      return Math.abs(x - S * m) < S * Math.max(1, 2.2 * c) && y > -150 && y < 330 + this.deep(c);
    }
    const [x, y, z, r] = this.sphere(this.hand.at, { up: 1 }),
      [a, c, unit] = lens.see(x, y, z);
    return Math.hypot(e.clientX - a, e.clientY - c) < Math.max(30, r * unit * 1.8);
  }
  /** On the words that change the measure. */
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
  /** The usual measure, the spread squared, or not. */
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
    this.held = [lens.touch(e.clientX, e.clientY), this.hand.at];
    return true;
  }
  move(e, lens) {
    if (this.time < END) {
      // to the sides: drier or wetter; up: the answers go apart, down: together
      const [x, y] = lens.touch(e.clientX, e.clientY),
        [[X, Y], [m, c]] = this.held;
      this.hand.at = [clamp(m + (x - X) / S, -2.6, 2.6), clamp(c * Math.exp((Y - y) / 1400), 0.25, 1.95)];
      return;
    }
    this.hand.at = this.under(e.clientX, e.clientY, lens, this.time);
    this.hand.ring = this.height(...this.hand.at);
  }
  up() {
    this.go();
  }
  key(e, t) {
    const h = this.hand;
    if (t < END || h.phase === 'rolls') return false;
    if (e.key === 's') this.square();
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      h.at = [h.at[0], clamp(h.at[1] * (e.key === 'ArrowUp' ? 1.25 : 0.8), NEAR + 0.05, FAR - 0.05)];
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
