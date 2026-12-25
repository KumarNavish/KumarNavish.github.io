/* The film of the weather program, on the table of its model (town-rain.mjs): the same 160 painted blocks, marble, reel and couple.
 * THE ONE PICTURE: before anything starts, the reel lays its thread along a paper ruler to the round where learning ends at the latest; then the 160 learn, and are
 * done when the marble has hardly left the start.
 * What leads there: they disagree, and learn from 14 days; stop too early, and "90%" is worth little; from another start it ends almost alike, but nobody can try all. Why it can
 * be promised: ten of them, lined up by size, always stay between two brass wires; so every round takes at least a fixed share of what is still wrong: a stair, each
 * step so much lower than the one before, that comes to an end. The thread goes as far as the stair.
 * Worked out by the paper's own method (published-maths.mjs), not drawn: every height, both runs, the wires, the stair, the red block, the promise, and the 160
 * other starts (data/natural-gradient/starts.json, far to the right on the same table). A pure function of time; what the hand has moved is added and goes away. */
import { clamp, glide, mix } from './town-film.mjs';
import { quantile } from './published-maths.mjs';
import { AGAIN, EARLY, START } from './rain-days.mjs';
import { HIGH, LOW, N, RainTown, blue, DIP, HALF } from './town-rain.mjs';
import { dropped, EACH, goes, linear, number, pushed, rnd, settle, sheet, tube, WOODS } from './town-pieces.mjs';

const b = (n) => `<b>${n}</b>`,
  sure = (x) => 1 / (1 + Math.exp(-x)),
  BRASS = [0.72, 0.42, 0.09],
  RED = linear('#cf3524'),
  STAIN = linear('#3f6fe0'),
  Z = Array.from({ length: N }, (_, i) => quantile((i + 0.5) / N)),
  TEN = Array.from({ length: 10 }, (_, j) => 8 + 16 * j), // these line up by size
  FIELD = 70, // here the 160 other starts begin
  TALL = 5, // so high is the longest promise there
  RULER = 6000, // rounds on it
  STAIR = 3; // so high is what is wrong at the start
/** What a movement does. */
const [ONE, ALL, DAYS, SOON, TRY, OTHER, WIRES, SHARE, PROMISE, RUN, TEST] = Array.from({ length: 11 }, (_, k) => k);
const SAID = [
  { go: 1.9, part: 'What it does', say: `Will it rain at the wedding tomorrow?<br>This weather program says ${b('90%')}.` },
  { go: 1.7, say: `We ask ${b(N)} versions of it:<br>the more they agree, the surer it is.` },
  { go: 1.8, part: 'The problem', say: `They disagree. So all ${N} learn from the last<br>${b(14)} days, a little every round.` },
  { go: 1.5, say: `After ${b(EARLY)} rounds, ${b(100)} say rain.<br>How long must they learn at most?` },
  { go: 0.3, part: 'Try it', wait: true },
  { go: 3.4, say: `From another start, ${b(134)} say rain: almost<br>the same. But nobody can try every start.` },
  { go: 2.5, part: 'Why', say: 'However long they learn, how much they differ<br>stays between these two wires.' },
  { go: 2.3, say: 'So every round takes at least a fixed share<br>of what is still wrong.' },
  { go: 2.6, part: 'The idea', say: `So before they start, we can promise:<br>at most ${b('4,817')} rounds.` },
  { go: 2.7, say: `They needed ${b(220)}. We proved such a promise<br>for a fast method that works well.` },
  { go: 2, part: 'The test', say: 'From 160 other starts, the promise held, too.<br>Before we start, we know when we may stop.' },
];

/** A brass frame: the upper and the lower wire, which cross in the middle, held by a post at each end. y: where it stands. */
function wires(x0, x1, y, m, [narrow, wide], high) {
  const o = [],
    line = (c) => Array.from({ length: 49 }, (_, i) => ((u) => [mix(x0, x1, u), y, high(sure(m + c * mix(Z[0] * 0.78, Z.at(-1) * 0.78, u))), 0.06])(i / 48)),
    [a, c] = [line(wide), line(narrow)];
  tube(o, a, BRASS, 0.92, 12);
  tube(o, c, BRASS, 0.92, 12);
  for (const i of [0, 48]) {
    const top = Math.max(a[i][2], c[i][2]) + 0.16;
    tube(o, [[a[i][0], y, 0, 0], [a[i][0], y, 0, 0.2], [a[i][0], y, 0.07, 0.2], [a[i][0], y, 0.1, 0.06], [a[i][0], y, top, 0.06], [a[i][0], y, top + 0.02, 0.11], [a[i][0], y, top + 0.12, 0.11], [a[i][0], y, top + 0.18, 0]], BRASS, 0.92, 20); // prettier-ignore
  }
  return o;
}

export class RainFilm extends RainTown {
  /** weather: weather.json; starts: natural-gradient/starts.json */
  constructor(weather, starts) {
    super(weather, SAID);
    this.most = 2 * N + 60;
    const g = (this.ground = this.learned.ground);
    this.first = g.run(...START);
    this.second = g.run(...AGAIN);
    this.starts = starts.map(([rounds, took]) => ({ rounds, took })).sort((a, b) => a.rounds - b.rounds);
    this.home = this.first;
    this.shown = null; // the state the hand gives: only while a hand has moved something
    this.off = 0; // so far the marble is from where the film has it
    this.gone = new Float32Array(N); // and every block
    this.was = 'open';
    this.rest();
  }
  rest() {
    this.mine = { phase: 'rest', clock: 0, run: this.first, k: 0, seen: false };
  }

  /* ---------- the learning ---------- */
  /** The middle and the spread after k rounds of a run. */
  static along(r, k) {
    k = clamp(k, 0, r.took);
    const a = Math.floor(k),
      z = Math.min(r.took, a + 1);
    return [mix(r.m[a], r.m[z], k - a), mix(r.c[a], r.c[z], k - a)];
  }
  static says(i, [m, c]) {
    return sure(m + c * Z[i]);
  }
  /** What is still wrong after k rounds. */
  wrong(r, k) {
    return this.ground.at(...RainFilm.along(r, k)).L - this.ground.least;
  }
  yesAt(state) {
    return Z.filter((z) => state[0] + state[1] * z > 0).length;
  }
  /** Which run it is at time t, after how many rounds, and whether the blocks are only pushed to a start: { run, k, to: a start, u }. */
  phase(t) {
    const p = (...a) => this.part(t, ...a),
      { first, second } = this;
    if (t < this.moves[OTHER][0]) return { run: first, k: EARLY * p(SOON, 0.1, 1) };
    if (this.plain(t, OTHER, 0.38) <= 0) return { run: first, k: mix(EARLY, first.took, p(OTHER, 0, 0.3)) };
    if (this.plain(t, OTHER, 0.6) <= 0) return { run: first, k: first.took, to: second, u: this.plain(t, OTHER, 0.38, 0.58) };
    if (this.plain(t, SHARE, 0.08) <= 0) return { run: second, k: second.took * p(OTHER, 0.6, 1) };
    if (this.plain(t, SHARE, 0.4) <= 0) return { run: second, k: second.took, to: first, u: this.plain(t, SHARE, 0.08, 0.38) };
    return { run: first, k: first.took * p(RUN, 0.12, 0.95) };
  }
  /** How sure block i is of rain at time t. */
  says(i, t, s = this.phase(t)) {
    if (s.to) return goes(i, RainFilm.says(i, RainFilm.along(s.run, s.k)), RainFilm.says(i, RainFilm.along(s.to, 0)), s.u);
    return RainFilm.says(i, RainFilm.along(s.run, s.k));
  }
  /** Where the marble lies in its groove. */
  lay_(t, s = this.phase(t)) {
    if (t > this.moves[SHARE][1]) return 0;
    return s.to ? 1 - glide(s.u, 0, 0.8) : s.k / s.run.took;
  }

  /* ---------- places ---------- */
  open(canvas) {
    super.open(canvas);
    const t = this.town;
    this.word = t.stand(3.9, 1.75, [0.5, 0.66]);
    this.thread_ = t.blocks({ at: new Float32Array([0, 0, 0, 0.5]), size: new Float32Array([1, 0.06, 0.12, 0.12]), look: new Float32Array([0.05, 0.13, 0.55, 0]), near: 1, fine: 1 });
  }
  lay(w, h, tall) {
    const was = this.tall;
    super.lay(w, h, tall);
    this.size = [w, h];
    const s = this.set;
    if (was !== tall) {
      // what the film alone has on the table
      Object.assign(s, tall
        ? { days: Array.from({ length: 14 }, (_, k) => [-4.7 + 1.18 * (k % 7), -6.1 - 1.18 * Math.floor(k / 7)]), row: [-4.95, 1.1, -1.5], stands: [-1.4, -11.4], x0: -4.9, long: 10.4, y: -13.4, every: 500, half: 0.36, ends: [-2.6, -10.7], field: { cols: 8, cell: [1.2, 1.3] } }
        : { days: Array.from({ length: 14 }, (_, k) => [-11.6 + 1.2 * (k % 2), 9.3 - 1.25 * Math.floor(k / 2)]), row: [-5.5, 1.12, -1.62], stands: [-8.3, -1.7], x0: -8.6, long: 22, y: -7.6, every: 250, half: 0.4, ends: [3.9, -5.6], field: { cols: 16, cell: [1.05, 1.2] } }); // prettier-ignore
      s.steps = Math.floor(this.first.rounds / s.every) + 1;
    }
    this.shots = this.cameras(w, h);
    if (this.town && was !== tall) this.made();
  }
  /** Where round k lies on the ruler. */
  at_(k) {
    return this.set.x0 + (this.set.long * k) / RULER;
  }
  cameras(w, h) {
    const { set, tall } = this,
      wide = tall ? 1 : Math.max(1, (1.62 * h) / w),
      low = !tall && h < 700,
      t = (a, c) => (tall ? c : a),
      [hx, hy] = this.spots[this.hero],
      f = set.field,
      fw = f.cols * f.cell[0],
      fd = (N / f.cols) * f.cell[1],
      o = (at, far, yaw, pitch, up, more) => ({ at, far: far * wide, yaw, pitch, shift: [0, up], blur: 0.1, roof: t(0.13, 0.17), foot: t(low ? 0.4 : 0.34, 0.4), ...more }),
      all = o([t(0.4, 0), t(3.4, 5), 0], t(50, 92), t(12, 8), t(39, 46), t(0.15, 0.12)),
      idea = o([t(1.4, 0.3), t(-4, -8), 0.6], t(50, 84), t(5, 4), t(35, 42), t(0.11, 0.09));
    const first = { ...set.cam, blur: 0.12, roof: 0.12, foot: tall ? 0.16 : 0.12 };
    return [
      first,
      o([hx + t(1.6, -1.6), hy - 0.3, 1.5], t(17.5, 29), t(20, 14), t(27, 30), t(0.17, 0.15), { blur: 0.13, foot: t(0.36, 0.44) }),
      all,
      t(o([-1.2, 3.6, 0], 51, 9, 40, 0.15), o([0, 2.6, 0], 98, 7, 47, 0.12)),
      o([t(-0.4, 0), t(1.6, 2.4), 0.3], t(43, 90), t(9, 7), t(37, 46), t(0.13, 0.12)),
      o([t(-0.4, 0), t(1.6, 2.4), 0.3], t(43, 90), t(9, 7), t(37, 46), t(0.13, 0.12)),
      o([t(-0.4, 0), t(1.6, 2.4), 0.3], t(43, 90), t(9, 7), t(37, 46), t(0.13, 0.12)),
      o([t(0.2, 0), t(-1.2, -1.2), 1.4], t(24, 60), t(7, 5), t(23, 28), t(0.13, 0.12)),
      { ...idea, at: [t(-0.6, 0), t(-4.4, -9), 0.8], far: t(39, 72) * wide, pitch: t(31, 38) },
      idea,
      { ...idea, at: [t(0.4, 0.2), t(-3.4, -7.4), 0.6], far: t(47, 84) * wide },
      o([FIELD + fw / 2, fd / 2 - t(1.4, 1.6), 0.8], t(47, 96), t(16, 10), t(36, 42), t(0.14, 0.12)),
      // your turn: the row with the ruler again, but lower, for the groove is needed
      { ...idea, at: [t(0.4, 0.2), t(-3.4, -7.4), 0.6], far: t(49, 84) * wide, foot: t(0.36, 0.42) },
    ].map((c) => ({ lens: 24, ...c }));
  }
  build() {
    super.build();
    this.model = this.printed;
    if (this.set.x0 !== undefined) this.made();
  }
  /** What needs the table itself and belongs to the film. */
  made() {
    const { town, set, second } = this,
      [x, step, y] = set.row,
      [m] = RainFilm.along(second, Infinity),
      { M } = this.ground,
      limits = [Math.min(second.c[0], 1 / Math.sqrt(M)), Math.max(second.c[0], Math.sqrt(2))];
    this.limits_ = limits;
    this.frame_ = town.mesh(wires(x - 0.75, x + 9 * step + 0.75, y - HALF - 0.11, m, limits, (p) => LOW + (HIGH - LOW) * p));
    // the paper ruler
    const wide = 1.7,
      c = sheet(this.tall ? 2048 : 3072, Math.round(((this.tall ? 2048 : 3072) * wide) / (set.long + 2))),
      g = c.getContext('2d'),
      u = c.width / (set.long + 2);
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    for (let k = 0; k <= RULER; k += 100) {
      const X = (1 + (set.long * k) / RULER) * u,
        big = k % 1000 === 0;
      g.fillRect(X - 0.02 * u, 0, 0.04 * u, (big ? 0.62 : k % 500 ? 0.22 : 0.4) * u);
      if (!big || (this.tall && k % 2000)) continue;
      g.font = `500 ${(this.tall ? 0.64 : 0.6) * u}px Fraunces, Georgia, serif`;
      g.fillText(number(k), X, 1.36 * u);
    }
    this.ruler = town.ink(c, this.ruler);
    this.wide = wide;
    this.said_ = null;
    this.fieldPaper();
  }
  /* ---------- what is printed on the table ---------- */
  /** end: what stands at the end of the groove; what: under it; days: the calendar has a name; wrong: the red block has one. */
  paper(key) {
    if (key === 'model') return this.model;
    if (this.said_ === key) return this.printed_;
    this.said_ = key;
    const { set, tall } = this,
      { line: [x, y, l] } = set, // prettier-ignore
      [kind, end, days, wrong, bare] = key.split('|'),
      at = this.paperAt,
      c = (this.canvas ??= sheet(tall ? 2048 : 3584, tall ? 2560 : 1792)),
      say = this.pen(at, c),
      s = tall ? 1.06 : 1;
    if (kind === 'turn') {
      say(tall ? 'dry' : 'most say dry', x - (tall ? 0.35 : 0.5), y - 0.18, 0.5 * s, 'right');
      say(tall ? 'rain' : 'most say rain', x + l + (tall ? 0.3 : 0.5), y - 0.18, 0.5 * s, 'left');
      say('at the start', x + l / 2, y - 0.95, 0.5 * s);
    } else if (!bare) {
      say('0', x - 0.55, y - 0.18, 0.56 * s, 'right');
      if (end) say(end, x + l + 0.5, y - 0.18, 0.56 * s, 'left');
      say('rounds of learning', x + l / 2, y - 1.02, 0.56 * s);
    }
    if (days) {
      const [a, z] = [set.days[0], set.days.at(-1)];
      if (tall) say('the last 14 days', (a[0] + z[0]) / 2, z[1] - 1.35, 0.56 * s);
      else (say('the last', (a[0] + z[0]) / 2, z[1] - 1.3, 0.52), say('14 days', (a[0] + z[0]) / 2, z[1] - 1.9, 0.52));
    }
    if (wrong) {
      const X = this.at_(0) - this.apart;
      (tall ? ['still wrong'] : ['still', 'wrong']).forEach((q, k) => say(q, tall ? X - 0.45 : X, set.y - 0.2 - 0.6 * k, tall ? 0.56 : 0.52, tall ? 'left' : 'center'));
    }
    return (this.printed_ = this.town.ink(c, this.printed_));
  }
  get paperAt() {
    return this.tall ? [-8, -19, 16, 20] : [-16, -12, 32, 16];
  }
  /** So far to the left of the ruler's start the red block stands. */
  get apart() {
    return this.tall ? 0 : 2.6;
  }
  fieldPaper() {
    const f = this.set.field,
      wide = f.cols * f.cell[0],
      at = (this.fieldAt = this.tall ? [FIELD - 4, -8, 17, 8] : [FIELD - 4, -7, 28, 7]),
      c = sheet(2048, Math.round((2048 * at[3]) / at[2])),
      say = this.pen(at, c),
      s = this.tall ? 1.1 : 1;
    say('160 other starts', FIELD + wide / 2, -1.5, 0.78 * s);
    say('wood: the rounds we promised', FIELD + wide / 2, -2.6, 0.6 * s, 'center', 400);
    say('blue: the rounds they needed', FIELD + wide / 2, -3.5, 0.6 * s, 'center', 400);
    this.printedField = this.town.ink(c, this.printedField);
  }

  /* ---------- the picture ---------- */
  camera(t) {
    const { shots, mode } = this;
    if (mode === 'open') return shots[0];
    let k = 0;
    while (k < this.moves.length - 1 && t >= this.moves[k + 1][0]) k++;
    const yours = mode === 'turn',
      e = yours ? glide(this.mine.come ?? 1, 0, 1) : this.part(t, k),
      [a, z] = yours ? [shots[11], shots[12]] : [shots[k], shots[k + 1]],
      cam = { lens: 24 };
    for (const n of ['far', 'yaw', 'pitch', 'blur', 'foot', 'roof']) cam[n] = n === 'far' ? a.far * (z.far / a.far) ** e : mix(a[n], z[n], e);
    for (const n of ['at', 'shift']) cam[n] = a[n].map((v, i) => mix(v, z[n][i], e));
    return cam;
  }
  /** All that differs from moment to moment: from the time alone, or from the hand. */
  now(t) {
    const { mode, mine, set } = this,
      p = (...a) => this.part(t, ...a);
    if (mode === 'open' || mode === 'try') return { h: (i) => this.h[i], marble: this.marble.x, run: this.first, k: this.round, flag: this.round, days: mode === 'try' ? 1 : 0, key: mode === 'open' ? 'model' : '|220|1', reel: 0 };
    if (mode === 'turn') {
      const { run, k } = mine;
      return { h: (i) => this.h[i], marble: this.marble.x, run, k, days: 1, days_: 1, stair: 1, red: 1, ruler: 1, thread: 1, word: 1, reel: 1, small: k, key: 'turn||1|1', flagAt: 0 };
    }
    const s = this.phase(t),
      still = !s.to,
      swap = (k, a, z) => 1 - Math.abs(this.plain(t, k, a, z) * 2 - 1), // the print fades, changes, and comes back
      near = this.plain(t, ONE, 0.1, 0.6) >= 0.5;
    return {
      s, h: (i) => this.says(i, t, s) + this.gone[i], marble: clamp(this.lay_(t, s) + this.off), run: s.run, k: s.k, moves: !still,
      days: this.plain(t, DAYS, 0, 1), days_: this.plain(t, DAYS, 0.7) > 0,
      line: TEN.map((_, j) => p(WIRES, 0.03 + 0.045 * j, 0.36 + 0.045 * j) - p(SHARE, 0.012 * j, 0.22 + 0.012 * j)),
      wires: p(WIRES, 0.8, 1) - p(SHARE, 0, 0.12),
      flagAt: p(WIRES, 0, 0.22) - p(SHARE, 0.1, 0.35),
      red: this.plain(t, SHARE, 0.38, 0.6), stair: this.plain(t, SHARE, 0.55, 1),
      ruler: p(PROMISE, 0, 0.24), hop: p(PROMISE, 0.2, 0.36), thread: p(PROMISE, 0.4, 0.86), word: this.plain(t, PROMISE, 0.84, 1), reel: p(PROMISE, 0.14, 0.4),
      faint: Math.max(swap(ONE, 0.1, 0.6), swap(PROMISE, 0.36, 0.6)), bare: this.plain(t, PROMISE, 0.36, 0.6),
      small: s.run === this.first && t > this.moves[RUN][0] ? s.k : 0,
      key: near ? `|${t < this.moves[OTHER][0] || this.plain(t, OTHER, 0.38) <= 0 ? 220 : this.plain(t, OTHER, 0.6) <= 0 || t > this.moves[SHARE][0] ? '' : this.second.took}|${this.plain(t, DAYS, 0.7) > 0 ? 1 : ''}|${this.plain(t, SHARE, 0.42) > 0 ? 1 : ''}|${this.plain(t, PROMISE, 0.36, 0.6) >= 0.5 ? 1 : ''}` : 'model',
    }; // prettier-ignore
  }
  scene(t) {
    const { set, town, mode, tall } = this;
    this.T = t = mode === 'open' ? 0 : Math.min(t, this.length);
    const cam = this.camera(t),
      there = mode === 'film' && t > mix(...this.moves[TEST], 0.45);
    if (there) return this.others(t, cam);
    const now = (this.shows = this.now(t)),
      { y } = set;
    let n = 0;
    const put = (x, y, z, turn, half, h, seed, print, colour, ink, wood, dip) => town.pieces.set([x, y, z, turn, half, h, seed, print, ...colour, ink, ...wood, dip], EACH * n++);
    // the 160
    for (let i = 0; i < N; i++) {
      const j = now.line ? TEN.indexOf(i) : -1,
        go = j < 0 ? 0 : now.line[j],
        [a, c, turn] = this.spots[i],
        [rx, step, ry] = set.row,
        p = clamp(now.h(i)),
        up = go > 0 && go < 1 ? 3.4 * Math.sin(Math.PI * go) ** 0.8 : 0;
      put(mix(a, rx + step * j, go), mix(c, ry, go), this.up[i] + up, turn, HALF, LOW + (HIGH - LOW) * p, rnd(i, 9), Math.round(100 * p), blue(p), 1, WOODS[Math.floor(rnd(i, 1) * WOODS.length)], DIP + 0.1 * rnd(i, 2));
    }
    // the 14 days, dealt one after the other
    if (now.days > 0)
      set.days.forEach(([a, c], k) => {
        const u = clamp((now.days - 0.045 * k) / 0.36);
        if (u <= 0) return;
        const e = dropped(u);
        put(a, c - (1 - glide(u, 0, 0.7)) * 5, 1.6 * (1 - e), 0.09 * (rnd(k, 41) - 0.5) + 0.5 * (1 - e), 0.52, 0.14, rnd(k, 43), 101 + k, linear('#fffdf6'), 1, WOODS[k % 6], 0.06);
      });
    // what is still wrong, and the stair of the promise
    const { run } = now,
      full = STAIR / this.first.gap,
      top = (v) => 0.02 + full * v;
    this.stair = [];
    if (now.red > 0) put(this.at_(0) - this.apart, y + 1.75, 0, 0.03, tall ? 0.46 : 0.52, top(this.wrong(run, now.k)) * pushed(now.red), 0.35, -1, RED, 0, RED, 9);
    if (now.stair > 0)
      for (let q = tall ? 1 : 0; q <= 26; q++) {
        const k = q * set.every;
        if (k > run.rounds) break;
        const u = clamp((now.stair - 0.03 * q) / 0.3);
        if (u <= 0) break;
        const h = top(run.gap * run.share ** k) * pushed(u);
        this.stair.push([k, h]);
        put(this.at_(k), y + 1.75, 0, 0.03 * (rnd(q, 51) - 0.5), set.half, h, rnd(q, 53), -1, WOODS[q % 6], 0, WOODS[q % 6], 0);
      }
    town.count = n;
    // the marble on the ruler: it is put there with it
    const strips = [],
      [x, gy, l] = set.line,
      ball = this.glass(),
      balls = [ball];
    ball.at[0] = x + now.marble * l;
    if (now.ruler > 0) {
      const off = -9 * (1 - now.ruler);
      strips.push({ at: [set.x0 + set.long / 2, y + off, 0, 0.004], size: [set.long + 2, this.wide, 0.1, 0.05], text: this.ruler, seed: 0.3 });
      const r = tall ? 0.42 : 0.38,
        X = this.at_(now.small),
        q = -(X - set.x0) / r;
      const there = { at: [X, y + off + 0.42, r + 0.02], r, roll: [Math.cos(q), 0, Math.sin(q), 0, 1, 0, -Math.sin(q), 0, Math.cos(q)] },
        u = now.hop ?? 1;
      if (mode === 'turn') balls.push(there);
      else Object.assign(ball, { at: [0, 1, 2].map((j) => mix(ball.at[j], [X, y + 0.42, r + 0.02][j], u) + (j === 2 ? 2.4 * Math.sin(Math.PI * u) : 0)), r: mix(ball.r, r, u), roll: u < 1 ? ball.roll : there.roll });
    }
    // the reel goes along the ruler and lays its thread
    const [rx, ry] = set.reel,
      end = this.at_(run.rounds),
      go = now.reel,
      th = now.thread ?? 0,
      ty = y + 1.02,
      from = [set.x0 + 0.2, ty],
      where = go < 1 ? [mix(rx, from[0], go), mix(ry, ty, go), 3.2 * Math.sin(Math.PI * go)] : [mix(from[0], end + 0.75, th), ty, 0],
      blocks = [];
    if (th > 0) {
      const X = go < 1 ? set.x0 : where[0] - 0.7,
        half = Math.max(0.02, (Math.min(X, end) - set.x0) / 2),
        { sizes, lift } = this.thread_;
      if (sizes[0] !== half) ((sizes[0] = half), this.thread_.scored());
      lift.set([set.x0 + half, ty, 0.01, 0]);
      blocks.push({ of: this.thread_, t: [0, 0, 0, 0] });
    }
    if (now.word > 0) {
      const u = dropped(now.word);
      this.word.say(['at most', `${number(run.rounds)} rounds`]);
      this.word.at(tall ? end + set.ends[0] : Math.min(end + set.ends[0], 14), set.ends[1], 4 * (1 - u), 0.06);
      blocks.push(this.word.block);
    }
    // the flag
    const [fx, fy, ft] = set.flag,
      a = now.flagAt ?? 0;
    const state = RainFilm.along(run, now.k);
    this.yes_ = now.moves ? this.yesAt(RainFilm.along(now.s.u < 0.5 ? run : now.s.to, now.s.u < 0.5 ? now.k : 0)) : mode === 'film' ? this.yesAt(state) : Array.from({ length: N }, (_, i) => now.h(i)).filter((v) => v > 0.5).length;
    this.flag.say([`${this.yes_} of ${N}`, 'say rain']);
    this.flag.at(mix(fx, set.stands[0], a), mix(fy, set.stands[1], a), 0, ft);
    blocks.push(this.flag.block);
    const wide = tall ? 6.5 : 13.5;
    town.box = [-wide - (tall ? 5 : 3), wide + (tall ? 1.5 : 4), now.ruler || now.stair ? y - 5 : now.days ? (tall ? -12 : -7) : tall ? -12 : -8, tall ? 24 : 16, HIGH + 1.6];
    if (cam.far < (tall ? 34 : 22)) town.box = tall ? [-7, 8, -6, 8, 5] : [-10, 17, -6, 9, 5];
    this.now_ = now;
    const print = this.paper(now.key);
    return {
      cam, blur: cam.blur, blocks, strips, print, printAt: now.key === 'model' ? set.paper : this.paperAt, line: [x, gy, l, set.line[3] * (1 - (now.bare ?? 0)) + 1e-4], faint: now.faint ?? 0, balls,
      meshes: [
        { shape: this.reel, at: [where[0], where[1], 0.4 - 7 * th, where[2]] },
        ...(go < 0.35 ? [{ shape: this.thread, at: [0, 0, 0, -0.9 * glide(go, 0, 0.3)] }] : []),
        ...(set.umbrella ? [{ shape: this.umbrella, at: set.umbrella }] : []),
        { shape: this.couple, at: set.couple },
        ...(now.wires > 0 ? [{ shape: this.frame_, at: [0, 0, 0, 5 * (1 - now.wires)] }] : []),
      ],
      away: tall ? [0, cam.at[1], 14 + 0.04 * cam.far, 25] : [1, mix(3.6, -1, now.ruler ?? 0), 20.5, 16.5],
      edge: tall ? [0.03, cam.foot, 0.03, cam.roof] : [0.04, cam.foot, 0.04, cam.roof],
    }; // prettier-ignore
  }
  /** The 160 other starts: each a block as high as its promise, and before it a blue one as high as what it needed. The highest stand behind. */
  others(t, cam) {
    const { town, starts, set, tall } = this,
      { cols, cell } = set.field,
      grow = this.plain(t, TEST, 0.5, 1),
      most = starts.at(-1).rounds,
      rows = N / cols;
    let n = 0;
    starts.forEach(({ rounds, took }, i) => {
      const h = 0.03 + (TALL * rounds) / most,
        half = 0.29,
        x = FIELD + ((i % cols) + 0.5) * cell[0] + 0.05 * (rnd(i, 61) - 0.5),
        y = (Math.floor(i / cols) + 0.72) * cell[1],
        turn = 0.08 * (rnd(i, 63) - 0.5),
        stands = (y, h, seed, wood, u) => town.pieces.set([x, y, 0, turn, half, h * Math.max(0.02, u), seed, -1, ...wood, 0, ...wood, 0], EACH * n++);
      stands(y, h, rnd(i, 64), WOODS[i % 6], goes(i, 0, 1, clamp(grow / 0.6)));
      if (grow > 0.55) stands(y - 2 * half - 0.02, 0.03 + (TALL * took) / most, rnd(i, 65), STAIN, goes(i, 0, 1, clamp((grow - 0.55) / 0.45)));
    });
    town.count = n;
    const wide = cols * cell[0],
      deep = rows * cell[1];
    town.box = [FIELD - 9, FIELD + wide + 9, -7, deep + 8, TALL + 1];
    this.now_ = {};
    return {
      cam, blur: cam.blur, blocks: [], strips: [], balls: [], meshes: [], print: this.printedField, printAt: this.fieldAt,
      away: [cam.at[0], cam.at[1], tall ? 15 : 21, tall ? 26 : 19], edge: tall ? [0.03, cam.foot, 0.03, cam.roof] : [0.04, cam.foot, 0.04, cam.roof],
    }; // prettier-ignore
  }

  /* ---------- the hand ---------- */
  /** The visitor gives the table back, or has it again. */
  enters(mode, was) {
    const { first } = this;
    if (mode === 'open' && was !== 'open') {
      Object.assign(this.marble, { x: 0, v: 0, to: null, held: null });
      this.v.fill(0);
      this.h.set(this.learned.chances(0));
    } else if (mode === 'film') {
      // what the hand has moved goes home while the film goes on
      const t = was === 'try' ? this.tries[0].at : 0;
      this.off = was === 'turn' ? 0 : this.marble.x - this.lay_(t);
      for (let i = 0; i < N; i++) this.gone[i] = was === 'turn' ? 0 : this.h[i] - this.says(i, t);
      this.marble.held = this.marble.to = null;
      this.v.fill(0);
      this.up.fill(0);
    } else if (mode === 'try') {
      Object.assign(this.marble, { x: EARLY / first.took, v: 0, to: null, held: null });
      this.stood = 0;
      this.pulled = false;
      this.v.fill(0);
      for (let i = 0; i < N; i++) this.h[i] = this.says(i, this.tries[0].at);
    } else if (mode === 'turn') {
      this.rest();
      this.mine.come = 0;
      Object.assign(this.marble, { x: this.place(START[0]), v: 0, to: null, held: null });
      this.v.fill(0);
      this.h.set(this.learned.chances(0));
    }
    this.was = mode;
  }
  /** Where the marble lies for a start with this middle, and back. */
  place(m) {
    return (m + 2.5) / 5;
  }
  start() {
    return [5 * this.marble.x - 2.5, START[1]];
  }
  step(dt) {
    const { mode, was, mine } = this;
    if (mode !== was) this.enters(mode, was);
    if (mode === 'open') return super.step(dt);
    if (mode === 'film') {
      this.over_ = -1;
      let moved = false;
      const less = Math.exp(-dt * 5);
      if (this.off) ((moved = true), (this.off = Math.abs(this.off) < 0.002 ? 0 : this.off * less));
      for (let i = 0; i < N; i++) if (this.gone[i]) ((moved = true), (this.gone[i] = Math.abs(this.gone[i]) < 0.002 ? 0 : this.gone[i] * less));
      return moved;
    }
    if (mode === 'try') {
      const moved = super.step(dt);
      if (this.marble.held !== null || this.marble.to !== null) ((this.stood = 0), (this.pulled = true));
      else if (!moved) this.stood += dt;
      return moved;
    }
    let moved = this.roll(dt);
    if (mine.come < 1) ((mine.come = Math.min(1, mine.come + dt / 1.7)), (moved = true));
    if (moved && (this.marble.held !== null || this.marble.to !== null)) {
      const s = this.start();
      if (!mine.at || Math.abs(mine.at[0] - s[0]) > 1e-4) Object.assign(mine, { phase: 'held', at: s, clock: 0, k: 0, run: this.ground.run(...s) });
    } else if (mine.phase === 'held' && !moved) {
      const at = this.start(); // where it has come to rest, exactly
      Object.assign(mine, { phase: 'rolls', clock: -0.9, at, run: this.ground.run(...at) }); // the promise is read before they start
    }
    if (mine.phase === 'rolls') {
      mine.clock += dt;
      mine.k = mine.run.took * glide(mine.clock, 0, 2);
      moved = true;
      if (mine.clock >= 2) mine.phase = 'there';
    }
    const to = RainFilm.along(mine.run, mine.k);
    if (settle(this.h, this.v, (i) => RainFilm.says(i, to), dt, 1.6)) moved = true;
    if (!moved) this.heard?.();
    return moved;
  }
  asks() {
    return this.pulled ? `After ${b(Math.round(this.round))} rounds, ${b(this.yes_ ?? this.yes())} say rain.<br>Is that long enough?` : 'Pull the marble. When would you<br>let them stop learning?';
  }
  done() {
    return this.stood > 2.2;
  }
  tell() {
    const { phase, run } = this.mine;
    if (phase === 'held' || (phase === 'rolls' && this.mine.clock < 0)) return `From this start, we promise:<br>at most ${b(number(run.rounds))} rounds.`;
    if (phase === 'rolls') return `Now they learn. Our promise:<br>at most ${b(number(run.rounds))} rounds.`;
    if (phase === 'there') return `They needed ${b(number(run.took))} rounds. Our careful promise,<br>made before the start, was ${b(number(run.rounds))}.`;
    return 'Choose another start with the marble,<br>and let go. The promise comes first.';
  }
  told() {
    return this.mode === 'open' ? super.told() : this.tell().replace('<br>', ' ').replace(/<\/?b>/g, '');
  }
  over(ray) {
    if (this.mode === 'turn') return ray && this.onLine(ray) ? 'grab' : '';
    return super.over(ray);
  }
  /** The buttons of those who do not pull: the learning there and back, and another start. */
  let() {
    if (this.mode === 'try') this.pulled = true;
    this.marble.to = +(this.marble.x < 0.99);
  }
  another() {
    this.marble.to = ((this.marble.to ?? this.marble.x) + 0.37) % 1;
  }
  label() {
    return this.mode === 'open' ? super.label() : null;
  }
  key(e) {
    if (this.mode === 'try') this.pulled = true;
    if (this.mode !== 'turn') return super.key(e);
    const by = { ArrowLeft: -0.1, ArrowRight: 0.1, Home: -1, End: 1 }[e.key];
    if (!by) return false;
    this.marble.to = clamp((this.marble.to ?? this.marble.x) + by);
    return true;
  }
}
