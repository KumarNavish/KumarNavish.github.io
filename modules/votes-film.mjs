/* The film of the 160 questions, as a pure function of time. Every answer on screen is one that an AI gave, or one that has to change.
 * A card of the sheet holds the word of the majority: white on dark if it is right, on red if it is wrong, nothing if all three differ; a blue card
 * is a correction. Shares ("94 in 100") are over all ways to take one of the 32 answers of every AI, or three of the 32 of one AI; the sheet shows
 * one of them. The answers of plan.old are answers that were given, put together from the 32 rounds in the way that needs the fewest changes.
 * How things move: nature.mjs. In the end the camera goes over to a desk: the visitor's three cards, and the 160 questions once more, small. */
import { Cards, fill, lens, mix, picture } from './stage.mjs';
import { chance, freePart, part, saying, shot } from './film.mjs';
import { dealt, develop, drawn, facing, laid, layOut, letGo, slide, spring, swept, turnOver } from './nature.mjs';
import { turnPart } from './turn.mjs';

const CW = 96, // a place of the sheet, in units of the floor
  CH = 72,
  W = 88, // a card on it
  H = 66,
  N = 160,
  R = 32;
const b = (n) => `<b>${n}</b>`;
/** The answer that at least two of three give, or -1. */
export const verdict = (a, b_, c) => (a === b_ || a === c ? a : b_ === c ? b_ : -1);
const letters = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) - 65);

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.4,
  after = (t, long = READ) => +(t + long).toFixed(2);
const DEAL = 2.8, // the three answers are slid in
  AGREE = DEAL + 1.5, // Two of three AIs say First.
  OVER = after(AGREE), // a hand turns them over: red, red, and the right one dark
  WRONG = OVER + 1.85, // Both are wrong.
  GATHER = after(WRONG, READ + 0.2), // the two that agree are pushed together, the third is taken away
  UP = GATHER + 0.5, // the camera goes back
  LAY = UP + 1.4, // the other 159 are laid
  INK = LAY + 2.05, // the answers come where all three said the same
  ALIKE = INK + 0.95, // When all three agree, ...
  PAIRS = after(ALIKE, 1.75), // those bleach, and those come where only two did
  TWO = PAIRS + 1.15, // When only two agree, ...
  ONE = after(TWO, 1.95), // Now we ask one AI three times.
  LAY2 = after(ONE), // its answers are laid over the others
  INK2 = LAY2 + 2.05,
  ITSELF = INK2 + 0.95, // It says the same; but only ... are right.
  SWEEP = after(ITSELF, 2.05), // one arm sweeps them all away
  DOWN = SWEEP + 1.1, // the camera goes down to the first question
  SPREAD = DOWN + 1.38, // its three answers are spread out again
  FIX = SPREAD + 1.3, // a blue card is put down on one that was wrong
  WIN = FIX + 0.35, // Fix one answer, and the vote is right.
  CLEAR = after(WIN, 1.62),
  BACK = CLEAR + 0.5, // up again
  EIGHT = BACK + 1.4, // all answers come, and one correction after the other is put down
  NEXT = 0.155,
  LAST = EIGHT + 1.88, // After eight such fixes, ...
  END = +after(LAST, 1.91).toFixed(1);
export const T = { DEAL, AGREE, OVER, WRONG, GATHER, UP, LAY, INK, ALIKE, PAIRS, TWO, ONE, LAY2, INK2, ITSELF, SWEEP, DOWN, SPREAD, FIX, WIN, CLEAR, BACK, EIGHT, LAST, END };
const RISE = 0.9, // in the end the sentence to keep goes up first, then the camera goes over to the desk
  THERE = 3.2,
  SMALL = 0.48, // the size of one of three answers on a white card of the desk, and where it lies
  SLOT = [[-0.26, -0.26], [0.26, -0.26], [0, 0.26]],
  THIN = 0.17; // so much is left of an answer that does not count just now
const word = (t, a, z = Infinity) => Math.max(0, Math.min(1, (t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));
const FLAT = { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, len: 0.5, spin: 0, alpha: 1, ink: 1, rough: 0, frame: 0, shade: 1, back: -1, front: -1, w: W, h: H };
/** From one print to another in the same paper: { front, ink, by }. A dark print is never seen half pale and grey: it comes and goes as a blue one, `by`,
 * that has the same word; where the two are equally light (DARK, BLUE) one goes over into the other. */
const DARK = 0.82,
  BLUE = 0.95;
function soak(t, from, to, long = 0.85) {
  if (t <= 0) return { ...from, rough: 0 };
  if (t >= long) return { ...to, rough: 0 };
  if (to.by && !from.by) {
    const u = 0.7 * long;
    return t < u ? { front: to.by, ...develop(t, from.ink, BLUE, 1.25 * u) } : { ...to, ...develop(t - u, DARK, to.ink, long - u) };
  }
  if (from.by && !to.by) {
    const u = 0.22 * long;
    return t < u ? { ...from, ...develop(t, from.ink, Math.min(from.ink, DARK), 1.3 * u) } : { front: from.by, ...develop(t - u, BLUE, to.ink, long - u) };
  }
  return { ...(to.ink ? to : from), ...develop(t, from.ink, to.ink, long) };
}

/** Of a print what a card takes. */
const inks = ({ front, ink, rough = 0 }) => ({ front, ink, rough });

/** When all that is laid lies, to a third of a pixel: the last breath of a spring is not waited for. */
function resting(lay) {
  return Math.max(...lay.map((l) => {
    const end = l.at(l.start + l.T);
    let t = l.T;
    while (t > 0.05 && ((p) => Math.hypot(p.x - end.x, p.y - end.y, p.z - end.z) < 0.3)(l.at(l.start + t - 0.05))) t -= 0.05;
    return l.start + t;
  }));
}

/** How often AIs that are asked three times agree, and how often they are then right. said: for each of the three answers the chance of
 * every letter, [3][5]; right: the letter. Gives [share, share that is right] for 1, 2 and 3 of the same. */
function agree(said, right, out) {
  said[0].forEach((a, i) =>
    said[1].forEach((b_, j) =>
      said[2].forEach((c, k) => {
        const p = a * b_ * c,
          n = 4 - new Set([i, j, k]).size;
        out[n][0] += p;
        if (n > 1 && verdict(i, j, k) === right) out[n][1] += p;
      }),
    ),
  );
}

export class Votes {
  /** D: majority.json */
  constructor(D) {
    this.D = D;
    this.n = N;
    this.draws = letters(D.draws);
    this.gold = Uint8Array.from(D.q, (q) => q[2].charCodeAt(0) - 65);
    this.first = D.first;
    // the wish: 95 of 100 right, with an answer to at least 90 of 100 questions
    const p = D.plans.find((p) => p.c === 90 && p.a === 5),
      [old, now] = [letters(p.old), letters(p.new)];
    this.plan = { old, now, D: p.D, changed: [...old.keys()].filter((k) => old[k] !== now[k]) };
    this.odds = this.reckon();
    this.sure = [0, 1, 2].reduce((a, j) => (this.odds.one[j][3].share > this.odds.one[a][3].share ? j : a), 0);
    // how many of three answers were the same: of the three AIs in the first round, and of each AI in its first three
    const same = (a) => 4 - new Set(a).size;
    this.same = Array.from({ length: N }, (_, q) => same([0, 1, 2].map((j) => this.said(q, j, 0))));
    this.own = Array.from({ length: 3 * N }, (_, k) => same([0, 1, 2].map((r) => this.draws[k * R + r])));
    // which of the questions with a correction comes when: the first one is corrected before all others
    this.turns = this.plan.changed.map((k) => Math.floor(k / 3)).sort((a, z) => (z === D.first) - (a === D.first) || a - z);
    // the sheet of the three AIs; over it that of the one; the three answers to the first question and the question itself; the corrections
    this.cards = new Cards(N);
    this.tops = new Cards(N);
    this.answers = new Cards(4);
    this.blues = new Cards(this.turns.length);
    // on the desk: the sheet, the sheets of each AI or three answers on a white card, and the visitor's own cards
    this.desk = new Cards(N);
    this.trio = new Cards(3 * N);
    this.mine = new Cards(3);
    // no order in the questions: easy and hard ones lie everywhere
    this.rank = [...Array(N).keys()].sort((x, y) => chance(x, 7) - chance(y, 7));
    this.place = [];
    this.rank.forEach((q, k) => (this.place[q] = k));
    // how the three answers are turned over, and how crooked they lie before and after
    this.lies = [[0.045, 0.02], [-0.036, -0.015], [0.018, 0.03]];
    this.over = [2, 9, 5].map((seed, j) => turnOver({ seed, to: j ? -1 : 1, seconds: 0.44, from: this.lies[j][0], rest: this.lies[j][1] }));
    this.puts = [
      letGo({ z: 26, v: [30, -430, -100], lean: [0.06, 0.07], whirl: [0.4, -0.3, 0.2], slows: 5200 }),
      letGo({ z: 30, v: [-50, -400, -80], lean: [-0.09, 0.05], whirl: [-0.5, 0.4, -0.3], slows: 5200 }),
      letGo({ z: 23, v: [60, -460, -110], lean: [0.03, 0.1], whirl: [0.5, 0.2, 0.3], slows: 5200 }),
    ];
    this.hand = {};
    this.length = END;
    this.chapters = [
      { name: 'Ask three AIs', at: 0, still: GATHER - 0.05 },
      { name: '160 questions', at: GATHER, still: PAIRS - 0.05 },
      { name: 'One AI, three times', at: ONE, still: SWEEP - 0.05 },
      { name: 'Eight fixes', at: SWEEP, still: END - 0.05 },
      { name: 'Your turn', at: END },
    ];
    this.frame(1440, 900);
    const { three, one } = this.odds,
      in100 = (x) => `${b(x)}\u00a0in\u00a0100`;
    this.lines = [
      [AGREE, OVER + 0.5, 'Two of three AIs say First.'],
      [WRONG, GATHER + 0.5, 'Both are wrong. The answer is second.'],
      [ALIKE, PAIRS + 0.4, `We ask 160 questions. When all three agree,<br>${in100(three[3].right)} answers are right.`],
      [TWO, ONE - 0.02, `When only two agree, ${in100(three[2].right)} are right.`],
      [ONE, LAY2 + 0.5, 'Now we ask one AI three times.'],
      [ITSELF, SWEEP + 0.3, `It says the same ${in100(one[this.sure][3].share)} times.<br>But only ${in100(one[this.sure][3].right)} are right.`],
      [WIN, CLEAR + 0.4, 'Back to three AIs. Fix one wrong answer,<br>and the vote is right.'],
      [LAST, END, `Eight such fixes raise the right answers<br>from ${b(this.share(this.plan.old))} to ${in100(this.share(this.plan.now))}.`],
    ];
  }
  /** How many of 100 answers are right where at least two of three agree: before the corrections (this.plan.old) or after them (this.plan.now). */
  share(of) {
    const v = [...Array(N).keys()].map((q) => verdict(...of.subarray(3 * q, 3 * q + 3)));
    return Math.round((100 * v.filter((a, q) => a === this.gold[q]).length) / v.filter((a) => a >= 0).length);
  }
  /** Letter of AI j to question q in round k. */
  said(q, j, k) {
    return this.draws[(3 * q + j) * R + k];
  }
  /** What the majority said about question q in round k. */
  round(q, k) {
    return verdict(...[0, 1, 2].map((j) => this.said(q, j, k)));
  }
  /** Three AIs asked once: { 3: all the same, 2: two the same, 1: all different }, and one AI asked three times, for each of the three
   * (and `any`: over all of them). share: in how many of 100 questions; right: how many of 100 of these are right. */
  reckon() {
    const empty = () => ({ 1: [0, 0], 2: [0, 0], 3: [0, 0] }),
      three = empty(),
      one = [0, 1, 2].map(empty),
      any = empty(),
      C = { 2: (m) => (m * (m - 1)) / 2, 3: (m) => (m * (m - 1) * (m - 2)) / 6 },
      all = C[3](R);
    for (let q = 0; q < N; q++) {
      const counts = [0, 1, 2].map((j) => [0, 1, 2, 3, 4].map((a) => this.draws.subarray((3 * q + j) * R, (3 * q + j + 1) * R).filter((v) => v === a).length));
      agree(counts.map((c) => c.map((m) => m / R)), this.gold[q], three);
      counts.forEach((c, j) => {
        let left = 1;
        c.forEach((m, a) => {
          for (const [n, p] of [[3, C[3](m) / all], [2, (C[2](m) * (R - m)) / all]]) {
            for (const o of [one[j], any]) {
              o[n][0] += p;
              if (a === this.gold[q]) o[n][1] += p;
            }
            left -= p;
          }
        });
        one[j][1][0] += left;
        any[1][0] += left;
      });
    }
    const say = (o, of) => Object.fromEntries(Object.entries(o).map(([n, [p, r]]) => [n, { share: Math.round((100 * p) / of), right: Math.round((100 * r) / p) || 0 }]));
    return { three: say(three, N), one: one.map((o) => say(o, N)), any: say(any, 3 * N) };
  }
  /** What is printed on a card of the sheet: the answer v to question q, right or wrong; if it does not count just now only thin. */
  print(q, v, strong) {
    if (v < 0) return { front: 0, ink: 0 };
    const blue = this.pictures?.thin(q) ?? 1;
    if (v !== this.gold[q]) return { front: this.face(q, v), ink: strong ? 1 : THIN };
    return strong ? { front: this.face(q, v), ink: 1, by: blue } : { front: blue, ink: THIN };
  }

  /* ---------- the place ---------- */
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      cols = tall ? 10 : 16,
      rows = N / cols,
      cell = tall ? 6 * cols + 4 : 4 * cols + 7;
    this.w = cols * CW - 8;
    this.h = rows * CH - 8;
    this.x = new Float64Array(N);
    this.y = new Float64Array(N);
    this.spin = new Float64Array(N);
    for (let q = 0; q < N; q++) {
      const k = (this.place[q] - this.place[this.first] + cell + N) % N,
        by = +(q !== this.first);
      // laid by hand: not one lies exactly in its row
      this.x[q] = ((k % cols) + 0.5 - cols / 2) * CW + by * 3 * (chance(q, 3) - 0.5);
      this.y[q] = (Math.floor(k / cols) + 0.5 - rows / 2) * CH + by * 2.6 * (chance(q, 5) - 0.5);
      this.spin[q] = by * 0.036 * (chance(q, 7) - 0.5);
    }
    // the three answers to the first question: side by side, on a tall picture two above one
    this.asked = (tall ? [[0, 1.1], [-0.545, 0], [0.545, 0]] : [[1.09, 0], [-1.09, 0], [0, 0]]).map(([x, y]) => [x * W, y * H]);
    // the question on paper, when the camera comes back
    this.sheet = this.question(tall).sheet;
    const free = (this.free = freePart(w, h)),
      x = this.x[this.first],
      y = this.y[this.first],
      ask = tall ? { x, y: y - 2, zoom: fill(free, 200, 256) } : { x, y: y - 34, zoom: fill(free, 330, 196) },
      all = { zoom: fill(free, this.w, this.h + (tall ? 0 : 20)), y: tall ? 0 : 10, blur: 0 };
    this.yours(w, h, all.zoom, cell);
    this.last = all;
    const near = { ...ask, pitch: 36, yaw: 6, blur: 26, focus: [x, y, 0] },
      again = { ...ask, pitch: 30, yaw: -5, blur: 26, focus: [x, y, 0] };
    this.shots = [[0, near], [UP, near], [UP + 1.38, all], [DOWN, all], [DOWN + 1.38, again], [BACK, again], [BACK + 1.38, all]];
    // the desk lies further down on the table, where it is not seen from the sheet
    this.off = [0, h / all.zoom + 90];
    this.look_ = [[0, all], [RISE, all], [THERE, { ...all, x: this.off[0], y: this.off[1] }]];
    this.lay(w, h, near, all);
    if (this.touched) this.finish();
    else this.rest();
    return free;
  }
  /** What a hand brings and takes: from where the table is not seen. */
  lay(w, h, near, all) {
    const { first } = this,
      under = (h - this.free[1] - this.free[3] / 2) / all.zoom + all.y, // here the picture ends
      wide = Math.min(this.w * 0.3, (0.4 * w) / all.zoom),
      hands = [[wide, under + 60], [-wide, under + 60]],
      others = [...Array(N).keys()].filter((q) => q !== first),
      l = lens(near, w, h, this.free),
      side = (px, py) => l.touch(px, py).slice(0, 2);
    this.laid = [];
    layOut(others.map((q) => [this.x[q], this.y[q]]), { hands, every: 0.115, size: 14, seed: 15 }).forEach((m, k) => (this.laid[others[k]] = m));
    this.laid2 = layOut([...Array(N).keys()].map((q) => [this.x[q] + 1.6 * (chance(q, 13) - 0.5), this.y[q] + 1.6 * (chance(q, 14) - 0.5)]), { hands: [...hands].reverse(), every: 0.115, size: 14, seed: 22 });
    // the arm goes on until the last card of its pile has left the window
    const half = w / 2 / all.zoom;
    this.arm = swept([...Array(N).keys()].map((q) => [this.x[q], this.y[q]]), { from: -this.w / 2 - 95, to: half + 330, T: 1.1, seed: 4 });
    this.under = under;
    // the three answers are thrown from three sides
    const from = [side(w + 60, this.free[1] + 0.6 * this.free[3]), side(-60, this.free[1] + 0.55 * this.free[3]), side(w * 0.45, h + 40)],
      [x, y] = [this.x[first], this.y[first]];
    this.deals = this.asked.map(([dx, dy], j) => dealt([x + dx - from[j][0], y + dy - from[j][1]], j));
    this.edges = from;
  }
  /** The visitor's place, reckoned in pixels of the window: the three cards above, whom they asked beside them, and under it the sheet, as
   * wide as the window lets it be. zoom: pixels to a unit. */
  yours(w, h, zoom, cell) {
    const { free } = this;
    this.W = w;
    this.edge = (h - 100 - free[1] - free[3] / 2) / zoom; // the visitor's edge of the desk
    const { tall } = this,
      { box, two, less } = turnPart(w, h),
      [, , wide, high] = box,
      X = (v) => (box[0] + v - free[0] - free[2] / 2) / zoom,
      gap = tall ? 9 : 22,
      head = tall ? 1.9 * two : 0,
      air = tall ? 26 : 36, // between the cards and the sheet
      most = ((tall ? wide : wide - 11 * two) - 2 * gap) / 3 / (4 / 3), // so high can the cards be, side by side
      // the columns with which all places of 4 : 3 fill the width and are not higher than h
      grid = (w, h) => {
        let best = [0];
        for (let c = 6; c <= 54; c++) {
          const rows = Math.ceil(N / c),
            s = w / c;
          if (rows * s * 0.75 <= h && (s * s) / rows / c > best[0]) best = [(s * s) / rows / c, c, s, rows * s * 0.75];
        }
        return best.slice(1);
      },
      [cols, step, deep] = grid(wide, high - head - air - Math.min(most, 0.44 * high)),
      ch = Math.min(most, high - head - air - deep),
      cw = ch / 0.75,
      from = tall ? 0 : wide - 3 * cw - 2 * gap,
      rest = (high - head - ch - air - deep) / 2, // what is left over lies above and below
      Y = (v) => (box[1] + rest + v - free[1] - free[3] / 2) / zoom,
      sheet = head + ch + air,
      // the three small sheets, one for each AI, beside each other or below
      name = less * 1.75,
      [bw, bh] = tall ? [wide, (deep + rest) / 3 - name - 6] : [(wide - 2 * two) / 3, deep + rest - name],
      [bc, bs] = grid(bw, bh),
      nth = (q) => (this.place[q] - this.place[this.first] + cell + N) % N,
      into = (x, y, c, s, q) => [X(x + ((nth(q) % c) + 0.5) * s), Y(y + (Math.floor(nth(q) / c) + 0.5) * 0.75 * s), s / zoom / CW];
    this.block = [0, 1, 2].map((j) => (tall ? [0, sheet + j * (bh + name + 6) + name] : [j * (bw + two), sheet + name]));
    this.home = Array.from({ length: N }, (_, q) => into(0, sheet, cols, step, q));
    this.spot = (q, j) => into(...this.block[j], bc, bs, q);
    this.panel = {
      size: two / zoom,
      less: less / zoom,
      wide: cw / zoom,
      high: ch / zoom,
      ways: tall ? [[X(0), Y(0.8 * two)], [X(6.4 * two), Y(0.8 * two)]] : [[X(0), Y(0.5 * ch - 0.55 * two)], [X(0), Y(0.5 * ch + 1.25 * two)]],
      cards: [0, 1, 2].map((j) => [X(from + j * (cw + gap) + cw / 2), Y(head + ch / 2)]),
      blocks: this.block.map(([x, y]) => [X(x), Y(y - 0.6 * less)]),
    };
  }
  /* ---------- what stands on the sheet ---------- */
  face(q, a) {
    return this.pictures?.said(q, a) ?? 0;
  }
  /** What the majority said in the round before the corrections. */
  before(q) {
    return verdict(...this.plan.old.subarray(3 * q, 3 * q + 3));
  }
  /** The print of card q of the first sheet at time t. */
  look(q, t) {
    const v = this.round(q, 0),
      n = this.same[q],
      late = 0.25 * chance(q, 6);
    // while it is covered: a round before the corrections; its answers wait, and come when the camera is back
    if (t > INK2) return soak(t - EIGHT - late, this.print(q, this.before(q), false), this.print(q, this.before(q), true), 0.8);
    const blank = q === this.first ? this.print(q, v, true) : { front: 0, ink: 0 },
      three = this.print(q, v, n === 3);
    return t < PAIRS ? soak(t - INK - late, blank, three, 0.68) : soak(t - PAIRS - late, three, this.print(q, v, n === 2), 0.9);
  }
  /** The three answers to the first question, the paper with the question, and the corrections. */
  runner(t) {
    const { first, answers, blues, plan } = this,
      [x, y] = [this.x[first], this.y[first]],
      put = (j, o) => answers.set(j, o ? { ...FLAT, ...o, x: x + o.x, y: y + o.y, z: 0.5 + 0.12 * j + (o.z ?? 0) } : { alpha: 0 }),
      begin = [0.85, 0, 0.4], // which comes first
      mine = plan.changed.find((k) => Math.floor(k / 3) === first) % 3;
    for (let j = 0; j < 3; j++) {
      const a = this.said(first, j, 0),
        wins = a === this.round(first, 0),
        plain = this.pictures?.answer(first, a) ?? 0,
        told = this.face(first, a),
        [dx, dy] = this.asked[j],
        [was, lies] = this.lies[j];
      if (t < DEAL + begin[j]) put(j, null);
      else if (t < GATHER) {
        const d = this.deals[j].at(t - DEAL - begin[j]),
          at = OVER + [1.1, 0, 0.5][j],
          o = this.over[j].at(t - at);
        put(j, t < at ? { ...d, x: d.x + dx, y: d.y + dy, spin: d.spin + was, front: plain } : { ...o, x: o.x + dx, y: o.y + dy, front: plain, back: told });
      } else if (t < SPREAD) {
        // the two that agree become one card of the sheet
        const go = wins ? slide({ to: [-dx, -dy] }).at(t - GATHER - (j === 1 ? 0.12 : 0)) : drawn([this.tall ? 60 : 330, this.tall ? 260 : 40], 0.42, 0.2).at(t - GATHER);
        put(j, t > UP && !wins ? null : { x: dx + go.x, y: dy + go.y, spin: mix(lies, wins ? 0.008 * j : lies + go.spin, wins && dx ? go.x / -dx : 1), front: told, alpha: +(t < LAY2 + 2 || t > SWEEP) });
      } else {
        const old = plan.old[3 * first + j],
          right = old === this.gold[first],
          out = right ? null : slide({ to: [dx, dy] }).at(t - SPREAD - 0.1 * j),
          come = right ? this.deals[j].at(t - SPREAD - 0.55) : null,
          gone = t - CLEAR,
          stays = right || j === mine,
          o = right ? (t > SPREAD + 0.55 ? { x: dx + come.x, y: dy + come.y, z: come.z, turn: come.turn, axis: come.axis, bend: come.bend, spin: come.spin + 0.03 } : null) : { x: out.x, y: out.y, spin: mix(0.008 * j, [0, -0.03, 0.02][j], Math.min(1, (t - SPREAD) / 0.3)) };
        if (o && gone > 0) {
          // the wrong one is taken away, the two right ones are pushed together
          const g = stays ? slide({ to: [-dx, -dy] }).at(gone - 0.1) : drawn([-(this.tall ? 220 : 330), 60], 0.42, -0.2).at(gone);
          o.x += g.x;
          o.y += g.y;
          o.spin += stays ? 0 : g.spin;
        }
        put(j, o && (stays || gone < 0.42) ? { ...o, front: this.face(first, old) } : null);
      }
    }
    // the question on its paper
    const { sheet: s } = this,
      far = this.tall ? 260 : 420,
      come = slide({ to: [-far, 0], turn: -0.03 }).at(t - SPREAD - 0.05),
      gone = t - CLEAR,
      go = gone > 0 ? drawn([far, -30], 0.44, 0.12).at(gone) : { x: 0, y: 0, spin: 0 };
    answers.set(3, t > SPREAD + 0.05 && gone < 0.44 ? { ...FLAT, x: x + s.x + far + come.x + go.x, y: y + s.y + come.y + go.y, z: 0.45, w: s.w, h: s.h, spin: come.spin + 0.014 + go.spin, front: this.pictures?.question?.(this.tall) ?? 0 } : { alpha: 0 });
    // each correction is a blue card that is put down on the wrong one
    this.turns.forEach((q, k) => {
      const take = k ? facing(this.puts[k % 3], 0.5 * (chance(k, 9) - 0.5)) : this.puts[0],
        at = this.fixes(q),
        long = k ? take.ahead(this.under + 60 - this.y[q]) : take.ahead(260);
      if (t < at - long) return blues.set(k, { alpha: 0 });
      const o = take.at(t - at),
        [dx, dy] = k ? [0, 0] : this.asked[mine],
        go = k ? { x: 0, y: 0 } : slide({ to: [-dx, -dy] }).at(t - CLEAR - 0.1);
      blues.set(k, { ...FLAT, ...o, x: this.x[q] + o.x + dx + go.x, y: this.y[q] + o.y + dy + go.y, z: 1 + o.z, spin: o.spin + 0.05 * (chance(k, 4) - 0.5), front: this.pictures?.fixed(q) ?? 0 });
    });
  }
  /** When question q gets its correction. */
  fixes(q) {
    const k = this.turns.indexOf(q);
    return k < 0 ? Infinity : k ? EIGHT + 0.6 + NEXT * (k - 1) + 0.05 * chance(k, 2) : FIX;
  }
  at(t, { idle = Infinity, calm = false } = {}) {
    const { first, cards, tops } = this,
      yours = t >= END;
    if (yours && calm) this.finish();
    const since = (this.since = yours ? (calm ? Infinity : idle) : -1);
    for (let q = 0; q < N; q++) {
      const lies = q === first ? { x: this.x[q], y: this.y[q] } : t > LAY + this.laid[q].start ? this.laid[q].at(t - LAY) : null;
      // the first question lies there as the answers that agree, on each other
      cards.set(q, lies && (q !== first || (t >= UP && t < SPREAD)) ? { ...FLAT, ...lies, z: q === first ? 0.9 : lies.z, spin: this.spin[q] + (lies.spin ?? 0), own: 1.7 * q, ...inks(this.look(q, t)) } : { alpha: 0 });
      // the answers of the one AI: white where it did not say the same three times
      const own = this.laid2[q],
        up = t > LAY2 + own.start && t < DOWN - 0.01;
      if (!up) {
        tops.set(q, { alpha: 0 });
        continue;
      }
      const o = own.at(t - LAY2),
        arm = this.arm[q],
        print = this.print(q, this.own[3 * q + this.sure] === 3 ? this.said(q, this.sure, 0) : -1, true);
      if (t > SWEEP + arm.start) {
        const g = arm.at(t - SWEEP);
        Object.assign(o, { x: o.x + g.x - this.x[q], y: o.y + g.y - this.y[q], z: g.z, spin: o.spin + g.spin });
      }
      tops.set(q, { ...FLAT, ...o, z: 1.1 + o.z, spin: this.spin[q] + o.spin, own: 1.7 * q + 5, ...inks(soak(t - INK2 - 0.25 * chance(q, 6), { front: 0, ink: 0 }, print, 0.68)) });
    }
    this.runner(t);
    if (yours) this.table();
    return {
      cam: shot(yours ? this.look_ : this.shots, yours ? since : t),
      cards: [cards, tops, this.answers, this.blues, ...(yours ? [this.desk, this.trio, this.mine] : [])],
      words: this.words(t),
      white: this.white(yours ? part(Math.min(since, 9), 0, 0.5) : 0),
      say: yours ? { text: this.say(), alpha: this.ready, key: this.ready ? (this.touched ? `${this.hand.ans} ${this.hand.mode}` : 'yours') : 'wait', loud: this.touched ? this.tell() : undefined } : saying(this.lines, t),
      live: yours && (since < THERE + 0.3 || this.hand.time < this.stay),
    };
  }

  /** White under the scene for the words, and over it, so that no card lies under the name of the page. u: 0 in the film, 1 in the visitor's turn. */
  white(u) {
    const [a, z] = this.tall ? [142, 218] : [178, 160];
    return { top: 42, bottom: mix(a, z, u), soft: mix(this.tall ? 34 : 22, 12, u) };
  }

  /* ---------- your turn ---------- */
  /** The visitor's hand before it has done anything: three AIs were asked and say the same. */
  rest() {
    const ans = [0, 0, 0];
    Object.assign(this.hand, { ans, lift: ans.map(() => [0, 0]), over: -1, mode: 0, time: 9, clock: 0, from: 0, swap: null, fan: null, turns: ans.map(() => [{ from: 'same', to: 'same', at: -9 }]) });
    this.touched = false;
    this.inks = this.wants();
  }
  /** How many of the visitor's three answers are the same. */
  get alike() {
    return 4 - new Set(this.hand.ans).size;
  }
  label(j) {
    const { ans } = this.hand;
    return ans.filter((a) => a === ans[j]).length > 1 ? 'same' : 'other';
  }
  /** What the small cards should show: the 160 of three AIs, or three times 160. */
  wants() {
    const n = this.alike;
    return this.hand.mode ? this.own.map((m, k) => this.print(Math.floor(k / 3), verdict(...this.draws.subarray(k * R, k * R + 3)), m === n)) : this.same.map((m, q) => this.print(q, this.round(q, 0), m === n));
  }
  /** When what happens, in seconds since the last change: the small cards answer, and all is said. */
  get when() {
    const { swap } = this.hand,
      ink = swap ? 0.8 + swap.T : Math.max(0.6, ...this.hand.turns.map((l) => l.at(-1).at + this.flip().T - this.hand.from));
    return { ink, said: ink + (this.alike === 1 && !this.hand.mode ? 1.55 : 1.05) };
  }
  get stay() {
    return this.when.said + 0.25;
  }
  /** How far the words are there: all has come to rest. */
  get ready() {
    return Math.min(word(this.since ?? Infinity, THERE), word(this.hand.time, this.when.said));
  }
  /** How a large card is turned over. */
  flip(j = 0) {
    const { wide, high } = this.panel,
      key = `${wide.toFixed(1)} ${j}`;
    this.flips ??= new Map();
    if (!this.flips.has(key)) this.flips.set(key, turnOver({ seed: 31 + 3 * j, w: wide, h: high, to: j === 2 ? 1 : -1, seconds: 0.5, from: 0.006 * (j - 1), rest: 0.006 * (j - 1) }));
    return this.flips.get(key);
  }
  /** The small cards as they lie: [x, y, size] of each, for three AIs or for one. */
  small(mode) {
    return mode ? Array.from({ length: 3 * N }, (_, k) => this.spot(Math.floor(k / 3), k % 3)) : this.home;
  }
  /** What small card k of `mode` prints just now. */
  shows(k) {
    return soak(this.hand.time - this.when.ink - 0.2 * chance(k, 6), this.inks[k], this.goal[k], 0.7);
  }
  get goal() {
    const key = `${this.hand.ans} ${this.hand.mode}`;
    if (this.goal_?.key !== key || this.goal_.pictures !== this.pictures) this.goal_ = { key, pictures: this.pictures, all: this.wants() };
    return this.goal_.all;
  }
  /** The desk: the visitor's cards, and the small ones. */
  table() {
    const { hand, desk, trio, mine, panel } = this,
      [ox, oy] = this.off,
      { mode, time, swap, fan } = hand,
      moving = swap && time < 0.8 + swap.T;
    for (let j = 0; j < 3; j++) {
      const [x, y] = panel.cards[j],
        flip = this.flip(j),
        turn = hand.turns[j].findLast((q) => q.at <= hand.clock) ?? hand.turns[j][0],
        u = hand.clock - turn.at,
        o = u < flip.T ? flip.at(u) : { x: 0, y: 0, z: 0, spin: 0.006 * (j - 1), curl: 0.24 * hand.lift[j][0], len: 0.5 },
        pic = (w) => this.pictures?.word(w) ?? 0;
      mine.set(j, { ...FLAT, ...o, x: ox + x + o.x, y: oy + y + o.y, w: panel.wide, h: panel.high, front: pic(u < flip.T ? turn.from : turn.to), back: pic(turn.to) });
    }
    // the small ones: those that lie, or those that one arm sweeps away while the others are laid
    for (const [pile, m] of [[desk, 0], [trio, 1]]) {
      const all = this.small(m);
      for (let k = 0; k < pile.n; k++) {
        const own = m === mode,
          [x, y, s] = all[k] ?? [],
          q = m ? Math.floor(k / 3) : k;
        let o = null;
        if (own) {
          o = { x, y, z: 0, spin: 0.02 * (chance(k, 7) - 0.5) };
          if (moving) {
            const l = swap.lay[k],
              v = time - 0.8;
            o = v > l.start ? ((p) => ({ ...p, z: p.z * s, bend: 0, spin: p.spin + o.spin }))(l.at(v)) : null;
          }
          if (o) Object.assign(o, inks(this.shows(k)), { frame: m && this.own[k] === 1 && this.alike === 1 ? part(time, this.when.ink, this.when.ink + 0.3) : 0 });
        } else if (moving && time < 0.92 && swap.old[k]) {
          const old = swap.old[k];
          o = { ...old, ...((g) => ({ x: g.x, y: g.y, z: Math.max(old.z, g.z * s), spin: old.spin + g.spin }))(old.arm.at(time)) };
        }
        pile.set(k, o ? { ...FLAT, own: 1.7 * q, ...o, x: ox + o.x, y: oy + o.y, w: W * s, h: H * s } : { alpha: 0 });
      }
    }
    // where all three differ, three small cards are laid on the white one, or drawn off again
    if (fan && !mode)
      for (let q = 0; q < N; q++) {
        if (this.same[q] !== 1) continue;
        const [x, y, s] = this.home[q],
          size = s * SMALL;
        for (let j = 0; j < 3; j++) {
          const k = 3 * q + j,
            tx = x + SLOT[j][0] * W * s,
            ty = y + SLOT[j][1] * H * s,
            v = hand.clock - fan.on - 0.32 * chance(q, 2) - 0.09 * j,
            off = hand.clock - fan.off - 0.12 * chance(q, 4);
          if (v < 0 || off > 0.4) continue;
          const o = dealt([(tx - 0.3 * tx) / size, (ty - this.edge) / size], j + q).at(v),
            g = off > 0 ? drawn([0, this.edge - ty], 0.4, 0.3 * (chance(k) - 0.5)).at(off) : { x: 0, y: 0, spin: 0 };
          trio.set(k, { ...FLAT, ...o, x: ox + tx + o.x * size + g.x, y: oy + ty + o.y * size + g.y, z: 0.6 + 0.1 * j + o.z * size, spin: o.spin + 0.05 * (chance(k, 3) - 0.5) + g.spin, w: W * size, h: H * size, ...inks(this.print(q, this.said(q, j, 0), true)) });
        }
      }
  }
  say() {
    const { three, one, any } = this.odds,
      n = this.alike;
    if (!this.touched) return 'Ask three AIs your own question in another window. Tap each one that disagrees with the others.';
    if (this.hand.mode) {
      if (n === 3) return `An AI can repeat its own mistake. In our test, one was right only ${b(one[this.sure][3].right)} in 100 times. Ask two others.`;
      if (n === 2) return `It changed its answer. In our test, only ${b(any[2].right)} in 100 such answers were right. Look it up.`;
      return 'It gave three different answers. Look it up somewhere else.';
    }
    if (n === 3) return `When three AIs agreed, ${b(three[3].right)} in 100 answers were right. Good enough for a recipe, but not for medicine.`;
    if (n === 2) return `When only two agreed, ${b(three[2].right)} in 100 answers were right. About one in ${b(Math.round(100 / (100 - three[2].right)))} was wrong, so look it up.`;
    return 'At most one of them is right, so look it up.';
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (this.touched) this.rest();
      return false;
    }
    let live = h.time < this.stay;
    h.time += dt;
    h.clock += dt;
    h.lift.forEach((o, j) => {
      const to = +(h.over === j && h.clock > h.turns[j].at(-1).at + this.flip(j).T);
      if (o[0] === to && !o[1]) return;
      [o[0], o[1]] = spring(o, to, dt, 3.2, 0.75);
      live = true;
    });
    return live;
  }
  /** Everything that is on its way is there. */
  finish() {
    this.hand.time += 9;
    this.hand.clock += 9;
    this.hand.swap = null;
  }
  /** Something is changed: what the small cards show just now is where they go on from. */
  change(doing) {
    const h = this.hand,
      was = [0, 1, 2].map((j) => this.label(j)),
      n = this.alike,
      { mode } = h,
      now = this.goal.map((_, k) => ((o) => ({ front: o.front, ink: o.ink, by: o.by }))(this.shows(k))),
      busy = h.swap && h.time < 0.8 + h.swap.T;
    // what lies there now, if an arm has to sweep it away
    this.table();
    doing();
    let late = 0;
    for (let j = 0; j < 3; j++)
      if (this.label(j) !== was[j]) {
        const last = h.turns[j].at(-1);
        h.turns[j] = [last, { from: last.to, to: this.label(j), at: Math.max(h.clock + (j === h.tapped ? 0 : 0.2 + 0.16 * late++), last.at + this.flip(j).T + 0.02) }];
      }
    if (h.mode !== mode) {
      const pile = mode ? this.trio : this.desk,
        s = this.small(mode)[0][2],
        there = Array.from({ length: pile.n }, (_, k) => pile.read(k)),
        ids = there.flatMap((o, k) => (o.alpha ? [k] : [])),
        at = ids.map((k) => [there[k].x - this.off[0], there[k].y - this.off[1]]),
        half = this.W / 2 / this.last.zoom,
        arm = swept(at.length ? at : [[0, 0]], { from: -half - 20, to: half + 4 * W * s, w: W * s, T: 0.9, seed: 7 }),
        old = [];
      ids.forEach((k, i) => (old[k] = { ...there[k], x: at[i][0], y: at[i][1], arm: arm[i] }));
      const next = this.small(h.mode),
        lay = layOut(next.map(([x, y]) => [x, y]), { hands: [0.24, -0.24].map((u) => [(u * this.W) / this.last.zoom, this.edge + 30]), every: h.mode ? 0.1 : 0.11, size: h.mode ? 34 : 14, seed: 9 });
      h.swap = { old, lay, T: resting(lay) };
      this.inks = next.map(() => ({ front: 0, ink: 0 }));
      h.fan = null;
    } else {
      this.inks = now;
      if (!busy) h.swap = null;
    }
    h.from = h.clock;
    if (!busy || h.mode !== mode) h.time = 0;
    // three answers on a white card
    const on = !h.mode && this.alike === 1;
    if (on && (n !== 1 || h.mode !== mode)) h.fan = { on: h.clock + this.when.ink + 0.25, off: Infinity };
    else if (!on && h.fan && h.fan.off === Infinity) h.fan.off = h.clock;
    this.touched = true;
    this.told?.();
  }
  /** Card j says something else now, or the same as another one again. */
  turn(j) {
    this.change(() => {
      const { ans } = this.hand;
      this.hand.tapped = j;
      ans[j] = this.label(j) === 'same' ? [0, 1, 2].find((a) => !ans.includes(a)) : ans[(j + 1) % 3];
    });
  }
  ask(mode) {
    this.change(() => {
      this.hand.tapped = -1;
      this.hand.mode = mode;
    });
  }
  /** For the keyboard: all the same, two the same, all different, and again. */
  next() {
    if (this.alike === 3) this.turn(2);
    else if (this.alike === 2) this.turn([0, 1, 2].find((j) => this.label(j) === 'same'));
    else [1, 0].forEach((j) => this.turn(j));
  }
  /** What lies under the pointer. */
  on(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY).map((v, k) => v - (this.off[k] ?? 0)),
      { cards, wide, high, ways, size } = this.panel,
      card = cards.findIndex(([X, Y]) => Math.abs(x - X) < wide / 2 + 8 && y > Y - high / 2 - 8 && y < Y + high / 2 + 8);
    if (card >= 0) return { card };
    const way = ways.findIndex(([X, Y], k) => x > X - size * 0.5 && x < X + size * (k ? 9 : 4.8) && y > Y - size * 1.25 && y < Y + size * 0.55);
    if (way >= 0) return { way };
    return {};
  }
  hover(e, lens, t) {
    if (t < END) return '';
    const on = this.on(e, lens);
    this.hand.over = on.card ?? -1;
    return on.card === undefined && on.way === undefined ? '' : 'pointer';
  }
  tap(e, lens, t) {
    if (t < END) return false;
    const { card, way } = this.on(e, lens);
    if (card !== undefined) this.turn(card);
    else if (way !== undefined) this.ask(way);
    return true;
  }
  key(e, t) {
    if (t < END) return false;
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return false;
    this.ask(+(e.key === 'ArrowDown'));
    return true;
  }
  tell() {
    return `${this.hand.mode ? 'One AI, asked three times' : 'Three AIs'}: ${['', 'all different', 'two the same', 'all the same'][this.alike]}. ${this.say().replace(/<\/?b>/g, '')}`;
  }

  /* ---------- words on the floor ---------- */
  broken(s, most) {
    return s.split(/(?<=[.?!]) /).flatMap((part) => {
      const out = [''];
      for (const w of part.split(' ')) (out.at(-1) + w).length > most && out.at(-1) ? out.push(w) : (out[out.length - 1] += (out.at(-1) && ' ') + w);
      return out;
    });
  }
  /** The question on its paper: where that lies over the answers, how large it is, the lines and the size of the letters. */
  question(tall) {
    return { sheet: tall ? { x: 0, y: -73, w: 194, h: 72 } : { x: 0, y: -84, w: 282, h: 92 }, lines: this.broken(this.D.q[this.first][0], tall ? 24 : 23), size: tall ? 15.5 : 22 };
  }
  words(t) {
    const out = [],
      { first, tall, D, hand } = this,
      ask = 1 - part(t, UP, UP + 0.25);
    if (ask > 0) {
      const l = this.broken(D.q[first][0], tall ? 24 : 23),
        size = tall ? 15.5 : 23;
      l.forEach((s, k) => out.push({ s, x: this.x[first], y: this.y[first] - (tall ? 56 : 54) - (l.length - 1 - k) * size * 1.22, size, align: 0.5, alpha: ask }));
    }
    if (t < END) return out;
    const { ways, size, less, blocks } = this.panel,
      { mode } = hand,
      [ox, oy] = this.off,
      n = this.alike;
    ['Three AIs', 'One AI three times'].forEach((s, k) => out.push({ s, x: ox + ways[k][0], y: oy + ways[k][1], size, align: 0, colour: mode === k ? 'ink' : 'blue', alpha: 1 }));
    // over the sheet of each AI: which it is, and how often it was right then
    if (mode && this.ready > 0) blocks.forEach(([x, y], j) => out.push({ s: ['One AI', 'Another', 'A third'][j] + (n > 1 ? `: ${this.odds.one[j][n].right} in 100 right` : ''), x: ox + x, y: oy + y, size: less, align: 0, colour: 'ink2', alpha: this.ready }));
    return out;
  }
  /** The card of the home sheet lands here, and goes: nobody has answered yet. */
  get door() {
    return { x: this.x[this.first], y: this.y[this.first], w: W };
  }
}
