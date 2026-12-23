/* The film of the 160 questions, as a pure function of time. Every answer on screen is one that an AI gave, or one that has to change.
 * A place of the sheet holds the word of the majority: white on dark if it is right, on red if it is wrong, on blue if
 * an answer was corrected, nothing if all three differ.
 * Shares ("94 in 100") are over all ways to take one of the 32 answers of every AI, or three of the 32 of one AI; the sheet shows one of them.
 * The answers of plan.old are answers that were given, put together from the 32 rounds in the way that needs the fewest changes. */
import { Cards, clamp, fill, flip, mix, picture } from './stage.mjs';
import { chance, freePart, glide, part, saying, shot } from './film.mjs';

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

/** A card goes: it gets smaller, never paler. */
const away = (o, u) => Object.assign(o, { w: o.w * (1 - u), h: o.h * (1 - u), alpha: u > 0.98 ? 0 : o.alpha });

/** How large a card is that goes at one place and comes at another: 1, 0 in the middle, 1. */
const swap = (u) => 1 - glide(u, 0, 0.5) + glide(u, 0.5, 1);

/* ---------- the times ---------- */
const DEAL = 5.0, // the three answers are laid down
  JOIN = 8.3, // they become one
  PULL = 10.9, // up over all questions
  DROP = 11.1,
  ALIKE = 13.9, // only the questions where all three said the same stay strong
  TWO = 16.3, // only those where two did
  ALL = 18.6,
  ASK = 18.7, // one of the three is asked, three times
  EVERY = 1.0,
  BLANK = 22.5, // where it did not say the same three times its card is empty
  REVEAL = 23.4, // right or wrong
  DIVE = 26.0, // down to the first question; all others go
  SPLIT = 27.0, // its three answers
  FIX = 29.4, // one of them is corrected
  MEET = 30.4, // the two right ones become the card
  BACK = 31.2, // up again, the others come
  EIGHT = 32.4, // one correction after the other
  NEXT = 0.17,
  MOVE = 34.6, // room for the visitor's cards
  END = 36.5;
export const T = { all: PULL, one: ALL, few: DIVE, end: END };
const SMALL = 0.48, // the size of one of three answers in its place, and where it lies
  SLOT = [[-0.26, -0.26], [0.26, -0.26], [0, 0.26]];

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
    // one card for each place, and three for the answers of one round
    this.cards = new Cards(N);
    this.answers = new Cards(3 * N);
    this.mine = new Cards(3);
    // no order in the questions: easy and hard ones lie everywhere
    this.rank = [...Array(N).keys()].sort((x, y) => chance(x, 7) - chance(y, 7));
    this.place = [];
    this.rank.forEach((q, k) => (this.place[q] = k));
    this.hand = {};
    this.rest();
    this.length = END;
    this.chapters = [
      { name: 'Ask three AIs', at: 0, still: 10.5 },
      { name: '160 questions', at: T.all, still: 15.6 },
      { name: 'One AI, three times', at: T.one, still: 25.5 },
      { name: 'Eight corrections', at: T.few, still: 34.2 },
      { name: 'Your turn', at: T.end },
    ];
    this.frame(1440, 900);
    const { three, one } = this.odds,
      in100 = (x) => `${b(x)}\u00a0in\u00a0100`;
    this.lines = [
      [2.6, 4.6, 'Take a second.'],
      [6.5, 8.5, 'Two of three say First.'],
      [8.8, 10.9, 'They agree. They are wrong.'],
      [11.2, 13.3, 'Ask the three 160 questions.'],
      [13.6, 16.0, `All three the same: ${in100(three[3].right)} right.`],
      [16.3, 18.6, `Only two the same: ${in100(three[2].right)} right.`],
      [18.9, 20.9, 'Now ask one of them three times.'],
      [21.2, 23.4, `${b(one[this.sure][3].share)}\u00a0of\u00a0100 times it repeats itself.`],
      [23.7, 26.0, `But only ${in100(one[this.sure][3].right)} are right.`],
      [26.5, 28.7, 'Back to the runner: two were wrong.'],
      [29.0, 31.4, 'Correct one, and the two right ones win.'],
      [31.9, 34.5, `Eight such corrections: ${in100(this.fixed)} right.`],
    ];
  }
  /** How many of 100 answers are right after the corrections, where at least two of three agree. */
  get fixed() {
    const v = [...Array(N).keys()].map((q) => verdict(...this.plan.now.subarray(3 * q, 3 * q + 3)));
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
  /** How far a card has stepped back, 0 to 1, while the film speaks of the others. */
  pale(q, t) {
    const during = (a, z) => glide(t, a, a + 0.7) * (1 - glide(t, z, z + 0.7)),
      n = this.same[q];
    if (t >= END) return this.back(n);
    return Math.max(n === 3 ? during(TWO + 0.3, ALL - 0.4) : during(ALIKE, n === 2 ? TWO - 0.3 : ALL - 0.4), n === 3 ? 0 : glide(t, END - 0.8, END - 0.1));
  }
  /** The same in the visitor's hand, for a place where n of three answers were the same. */
  back(n) {
    return 1 - glide(this.hand.on[n], 0, 1);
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
    for (let q = 0; q < N; q++) {
      const k = (this.place[q] - this.place[this.first] + cell + N) % N;
      this.x[q] = ((k % cols) + 0.5 - cols / 2) * CW;
      this.y[q] = (Math.floor(k / cols) + 0.5 - rows / 2) * CH;
    }
    // the three answers to the first question: side by side, on a tall picture two above one
    this.asked = tall ? [[0, 1.1], [-0.545, 0], [0.545, 0]] : [[1.09, 0], [-1.09, 0], [0, 0]];
    const free = (this.free = freePart(w, h)),
      x = this.x[this.first],
      y = this.y[this.first],
      ask = tall ? { x, y: y - 2, zoom: fill(free, 200, 256) } : { x, y: y - 36, zoom: fill(free, 330, 172) },
      read = tall ? { x, y: y - 74, zoom: fill(free, 190, 200) } : { x, y: y - 72, zoom: fill(free, 300, 130) },
      all = { zoom: fill(free, this.w, this.h), blur: 40 },
      low = (u, o) => ({ x: mix(-0.24, 0.24, u) * this.w, y: 0.1 * this.h, zoom: fill(free, tall ? 420 : 700, 330), pitch: 48, yaw: mix(16, -12, u), blur: 26, ...o });
    this.yours(free, all.zoom, cell);
    this.last = { zoom: all.zoom, blur: 0 };
    this.shots = [
      [0, { ...read, zoom: read.zoom * 0.9, pitch: 46, yaw: 13, blur: 90, focus: [x, y, 190] }], // the title: the words are still soft
      [2.8, { ...read, pitch: 40, yaw: 9, blur: 26, focus: [x, y, 0] }],
      [DEAL - 0.4, { ...read, zoom: read.zoom * 1.04, pitch: 36, yaw: 6, blur: 26 }],
      [DEAL + 1.4, { ...ask, pitch: 32, yaw: 3, blur: 26 }],
      [PULL, { ...ask, zoom: ask.zoom * 1.05, pitch: 26, yaw: -3, blur: 26 }],
      [PULL + 3.0, all],
      [ALL - 0.2, all],
      [ALL + 1.9, low(0)],
      [REVEAL - 0.4, low(1)],
      [REVEAL + 1.6, all],
      [DIVE - 0.1, all],
      [DIVE + 1.7, { ...ask, pitch: 30, yaw: 4, blur: 26 }],
      [BACK, { ...ask, zoom: ask.zoom * 1.05, pitch: 24, yaw: -3, blur: 26 }],
      [BACK + 1.9, all],
      [MOVE, all],
      [END - 0.05, this.last],
    ];
    return free;
  }
  /** The visitor's place, reckoned in pixels of the window: the three cards above, whom they asked beside them, and under it the sheet, as
   * wide as the window lets it be. zoom: pixels to a unit. */
  yours(free, zoom, cell) {
    const { tall } = this,
      [wide, high] = [free[2], free[3] - (tall ? 84 : 0)],
      X = (v) => (v - free[2] / 2) / zoom,
      Y = (v) => (v - free[3] / 2) / zoom,
      size = tall ? 17 : high < 450 ? 21 : 25,
      gap = tall ? 9 : 22,
      ch = tall ? ((wide - 2 * gap) / 3) * 0.75 : Math.min(0.45 * high, ((wide - 11.5 * size) / 3 - gap) * 0.75),
      cw = ch / 0.75,
      from = tall ? 0 : wide - 3 * cw - 2 * gap,
      top = tall ? 32 : 0,
      under = top + ch + size * (tall ? 1 : 0.95),
      over = under + size * (tall ? 1.75 : 1.65),
      sheet = over + 0.5 * size,
      deep = high - sheet - (tall ? 0 : 10),
      // the columns with which n places of 4 : 3 fill w x h best
      grid = (w, h) => {
        let best = [0];
        for (let c = 6; c <= 54; c++) {
          const s = Math.min(w / c, h / Math.ceil(N / c) / 0.75);
          if ((s * s * c) / w > best[0]) best = [(s * s * c) / w, c, s];
        }
        return best.slice(1);
      },
      [cols, step] = grid(wide, deep),
      // the three small sheets, one for each AI, beside each other or below
      [bw, bh] = tall ? [wide, deep / 3 - 1.3 * size] : [(wide - 2 * size) / 3, deep - 1.2 * size],
      [bc, bs] = grid(bw, bh),
      nth = (q) => (this.place[q] - this.place[this.first] + cell + N) % N,
      into = (x, y, c, s, q) => [X(x + ((nth(q) % c) + 0.5) * s), Y(y + (Math.floor(nth(q) / c) + 0.5) * 0.75 * s), s / zoom / CW];
    this.block = [0, 1, 2].map((j) => (tall ? [0, sheet + j * (bh + 1.3 * size) + size] : [j * (bw + size), sheet + 1.2 * size]));
    this.home = Array.from({ length: N }, (_, q) => into(0, sheet, cols, step, q));
    this.spot = (q, j) => into(...this.block[j], bc, bs, q);
    this.panel = {
      size: size / zoom,
      wide: cw / zoom,
      high: ch / zoom,
      left: X(0),
      whom: tall ? null : [X(0), Y(0.5 * ch - 1.1 * size)],
      ways: tall ? [[X(0), Y(size)], [X(6.2 * size), Y(size)]] : [[X(0), Y(0.5 * ch + 0.55 * size)], [X(0), Y(0.5 * ch + 2.1 * size)]],
      cards: [0, 1, 2].map((j) => [X(from + j * (cw + gap) + cw / 2), Y(top + ch / 2)]),
      under: Y(under),
      over: Y(over),
      blocks: this.block.map(([x, y]) => [X(x), Y(y - 0.35 * size)]),
    };
  }
  far(q) {
    return Math.hypot(this.x[q] - this.x[this.first], this.y[q] - this.y[this.first]);
  }

  /* ---------- what stands on the sheet ---------- */
  face(q, a) {
    return a < 0 ? -1 : (this.pictures?.said(q, a) ?? 0);
  }
  /** Card q at time t: the letter on it, whether its colour already says if that is right, and how far it has turned over. */
  look(q, t) {
    const { old, now } = this.plan,
      of = (k) => verdict(...k.subarray(3 * q, 3 * q + 3)),
      wave = (this.x[q] / this.w + 0.5) * 0.85 + 0.15 * chance(q), // while one AI is asked, a wave runs over the sheet
      ai = (k, open) => ({ v: this.said(q, this.sure, k), open }),
      steps = [
        [0, { v: this.round(q, 0), open: true }],
        ...[0, 1, 2].map((k) => [ASK + k * EVERY + wave, { ...ai(k, false), gone: k === 2 && this.own[3 * q + this.sure] < 3 }]),
        [REVEAL + 0.6 * wave, { ...ai(2, true), gone: this.own[3 * q + this.sure] < 3 }],
      ];
    if (this.moved(q, t) >= 0.5) return { v: this.round(q, 0), open: true, ...flip(0) };
    if (t > SPLIT) {
      // while the others were gone: a round before the corrections, and then one correction after the other
      const u = q === this.first ? 1 : part(t, this.fixes(q), this.fixes(q) + 0.8);
      return { v: of(u < 0.5 ? old : now), open: true, fixed: +(u >= 0.5 && this.turns.includes(q)), ...flip(this.turns.includes(q) ? u : 0, W, 2, 0.35) };
    }
    let k = steps.length - 1;
    while (k && t < steps[k][0]) k--;
    const u = part(t, steps[k][0], steps[k][0] + 0.85),
      face = k && u < 0.5 ? steps[k - 1][1] : steps[k][1];
    return { ...face, ...(k ? flip(u, W, 2, 0.14) : flip(0)) };
  }
  /** How far question q is on its way to its place in the visitor's sheet: it goes, and comes there. */
  moved(q, t) {
    const at = MOVE + 0.4 * (this.x[q] / this.w + 0.5) + 0.3 * chance(q, 4);
    return part(t, at, at + 1.1);
  }
  /** When question q gets its correction. */
  fixes(q) {
    const k = this.turns.indexOf(q);
    return k < 0 ? Infinity : EIGHT + NEXT * (k - 1);
  }
  /** When the three answers to question q become one. */
  joined(q) {
    return q === this.first ? JOIN : DROP + 1.0 + this.far(q) / 1000 + 0.25 * chance(q);
  }
  /** What is printed on a card of the sheet: a letter in the colour of right or wrong, or as far as it has stepped back only thin. */
  print(q, v, pale) {
    const thin = pale >= 0.5;
    return { front: thin && v === this.gold[q] ? (this.pictures?.thin(q) ?? 0) : this.face(q, v), ink: thin ? 0.17 * (2 * pale - 1) : 1 - 2 * pale };
  }
  at(t, { idle = 0 } = {}) {
    const { first, cards, answers, hand, plan } = this,
      yours = t >= END,
      m = yours ? hand.m : 0;
    for (let q = 0; q < N; q++) {
      const one = q === first,
        join = this.joined(q),
        now = this.look(q, t),
        pale = this.pale(q, t),
        u = part(t, join + 0.5, join + 1.3),
        [hx, hy, small] = this.home[q],
        move = this.moved(q, t),
        there = move >= 0.5,
        [x, y] = there ? [hx, hy] : [this.x[q], this.y[q]],
        size = there ? small : 1,
        o = { x, y, w: W * size, h: H * size, alpha: +(t >= join + 0.5 && !m), shade: 1, back: -1, z: now.z, turn: now.turn, bend: now.bend, spin: 0, ...this.print(q, now.v, pale), frame: 0 };
      if (now.fixed) o.front = this.pictures?.fixed(q) ?? 0;
      if (move > 0 && move < 1) away(o, 1 - swap(move));
      if (!now.open) o.front = this.pictures?.answer(q, now.v) ?? 0;
      if (now.gone) o.ink *= 1 - glide(t, BLANK, BLANK + 0.6);
      if (t < join + 1.3 && t >= join + 0.5) Object.assign(o, flip(u, W, 1, 0.12), { turn: flip(u, W, 1).turn + Math.PI });
      if (!one && t > DIVE && t < BACK + 2) {
        const r = 0.3 * chance(q, 5),
          back = BACK + this.far(q) / 1500 + r;
        away(o, glide(t, DIVE + r, DIVE + 0.8 + r) * (1 - glide(t, back, back + 0.7)));
      }
      // the first question comes back with its three answers
      const again = one && t >= SPLIT && t < MEET + 0.75;
      if (again || (yours && this.same[q] === 1 && hand.on[1] > 0)) o.alpha = 0; // its three answers lie there
      cards.set(q, o);
      if (yours) {
        this.three(q, m);
        continue;
      }
      // the three answers: first as they come, white; later in the colour of right and wrong
      for (let j = 0; j < 3; j++) {
        const k = 3 * q + j,
          s = { front: -1, back: -1, ink: 1, w: W, h: H, turn: 0, bend: 0, alpha: 0, shade: 1, spin: 0, frame: 0, x, y, z: 0.1 };
        if (again) {
          const fix = plan.old[k] !== plan.now[k],
            wrong = plan.now[k] !== this.gold[q],
            r = part(t, FIX, FIX + 0.85),
            out = glide(t, SPLIT, SPLIT + 0.9) * (wrong ? 1 : 1 - glide(t, MEET, MEET + 0.7)),
            [sx, sy] = this.asked[j];
          Object.assign(s, { x: x + sx * W * out, y: y + sy * H * out, front: this.face(q, plan.old[k]), alpha: 1 }, fix ? flip(r, W, 2, 0.1) : {});
          s.z += 0.2 * (fix ? 3 : wrong ? 2 : 1);
          if (fix && r >= 0.5) s.front = this.pictures?.fixed(q) ?? 0;
          if (wrong) away(s, glide(t, MEET - 0.1, MEET + 0.6));
        } else if (t < join + 1.3) {
          const lay = one ? DEAL + 0.62 * [2, 0, 1][j] : DROP + this.far(q) / 1000 + 0.25 * chance(q) + 0.12 * j,
            v = part(t, lay, lay + 0.6),
            a = this.draws[k * R],
            same = a === this.round(q, 0) || this.round(q, 0) < 0,
            wide = one ? 1 : SMALL,
            // the first question: two of three become one, the third stays until the camera leaves
            go = glide(t, one && !same ? PULL - 0.2 : join, one && !same ? PULL + 0.6 : join + 0.5),
            [sx, sy] = one ? this.asked[j] : SLOT[j];
          Object.assign(s, { w: W * mix(wide, 1, go), h: H * mix(wide, 1, go), x: x + sx * W * (1 - go), y: y + (sy * H + (one ? 50 * (1 - glide(v, 0, 1)) : 0)) * (1 - go) });
          s.z = (one ? 70 : 50) * (1 - glide(v, 0, 1)) + (same ? 0.4 + 0.1 * j : 0.1);
          s.spin = (1 - glide(v, 0, 1)) * (j - 1) * 0.25;
          s.alpha = clamp(v * 3) * +(t < join + 0.6 || (one && !same));
          s.front = this.pictures?.answer(q, a) ?? 0;
        }
        if (one && !again && this.draws[k * R] !== this.round(q, 0) && t < PULL + 0.6) {
          // the one that was right shows it while the majority turns red
          const a = this.draws[k * R],
            r = part(t, JOIN + 1.3, JOIN + 2.15),
            go = glide(t, PULL - 0.2, PULL + 0.6),
            v = part(t, DEAL + 0.62 * [2, 0, 1][j], DEAL + 0.62 * [2, 0, 1][j] + 0.6);
          Object.assign(s, { w: W, h: H, x: x + this.asked[j][0] * W * (1 - go), y: y + this.asked[j][1] * H * (1 - go) + 50 * (1 - glide(v, 0, 1)), alpha: clamp(v * 3), z: s.z });
          if (r > 0) Object.assign(s, flip(r, W, 2, 0.12), { front: r < 0.5 ? (this.pictures?.answer(q, a) ?? 0) : this.face(q, a) });
        }
        answers.set(k, s);
      }
    }
    // the visitor's own three answers; until one is touched they stir, one after the other
    const here = glide(t, END - 0.8, END - 0.15),
      beat = yours && !this.touched && !this.calm ? idle % 5 : 0;
    for (let j = 0; j < 3; j++) {
      const [x, y] = this.panel.cards[j],
        { wide, high } = this.panel,
        u = yours ? hand.f[j] : 1,
        o = { x, y, w: wide, h: high, back: -1, ink: 1, alpha: +(here > 0), shade: here, front: this.pictures?.word(u < 0.5 ? hand.from[j] : this.label(j)) ?? 0, ...flip(u, wide, 2, 0.1) };
      if (u === 1) o.z = 26 * Math.sin(Math.PI * part(beat, 1.2 + 0.4 * j, 2.1 + 0.4 * j)) ** 2 + (yours ? 10 * hand.lift[j] : 0);
      if (here < 1) away(o, 1 - here);
      this.mine.set(j, o);
    }
    return {
      cam: shot(this.shots, t),
      cards: [answers, cards, this.mine],
      words: this.words(t),
      say: yours ? { text: this.say(), alpha: 1, key: this.touched ? `${hand.ans} ${hand.mode}` : 'yours', loud: this.touched ? this.tell() : undefined } : saying(this.lines, t),
      live: beat > 1.1 && beat < 3,
      later: yours && !this.touched && !this.calm ? (beat <= 1.1 ? 1.15 - beat : 6.15 - beat) : 0,
    };
  }

  /* ---------- your turn ---------- */
  /** The visitor's hand before it has done anything: three AIs were asked and say the same. */
  rest() {
    Object.assign(this.hand, { ans: [0, 0, 0], from: ['same', 'same', 'same'], f: [1, 1, 1], lift: [0, 0, 0], over: -1, mode: 0, m: 0, on: { 1: 0, 2: 0, 3: 1 } });
  }
  /** How many of the visitor's three answers are the same. */
  get alike() {
    return 4 - new Set(this.hand.ans).size;
  }
  label(j) {
    const { ans } = this.hand;
    return ans.filter((a) => a === ans[j]).length > 1 ? 'same' : 'other';
  }
  /** The three answers to question q in the visitor's hand: under the card of three AIs, or on the way to the sheets of each AI (m: 0 to 1). */
  three(q, m) {
    const fan = this.same[q] === 1 ? this.hand.on[1] : 0,
      [hx, hy, s] = this.home[q];
    for (let j = 0; j < 3; j++) {
      const k = 3 * q + j,
        go = glide(m, 0.3 * chance(q, 2), 0.7 + 0.3 * chance(q, 2)),
        [bx, by, size] = this.spot(q, j),
        v = verdict(...this.draws.subarray(k * R, k * R + 3)),
        there = go >= 0.5,
        w = there ? size : s * mix(1, SMALL, fan),
        o = { x: there ? bx : hx + SLOT[j][0] * W * s * fan, y: there ? by : hy + SLOT[j][1] * H * s * fan, z: 0.2 + 0.2 * j, w: W * w, h: H * w, alpha: +(m > 0 || fan > 0), shade: 1, back: -1, frame: 0, spin: 0, turn: 0, bend: 0 };
      if (!there) Object.assign(o, fan ? this.print(q, this.said(q, j, 0), 0) : this.print(q, this.round(q, 0), this.back(this.same[q])));
      else {
        Object.assign(o, this.print(q, v, this.back(this.own[k])));
        if (v < 0) o.frame = this.hand.on[1]; // three times something else
      }
      if (go > 0 && go < 1) away(o, 1 - swap(go));
      this.answers.set(k, o);
    }
  }
  say() {
    const { three, one, any } = this.odds,
      n = this.alike;
    if (!this.touched) return 'Ask three AIs, in another window. Tap each one that says something else: how far can you trust them?';
    if (this.hand.mode) {
      if (n === 3) return `Repeating proves little: one of our AIs was then right only ${b(one[this.sure][3].right)} in 100 times. Ask two others.`;
      if (n === 2) return `It changes its mind: then only ${b(any[2].right)} in 100 answers were right. Look it up.`;
      return 'Three answers from one AI: it is guessing. Do not use it.';
    }
    if (n === 3) return `When three AIs agreed, ${b(three[3].right)} in 100 answers were right. Fine for a recipe. Check it for medicine.`;
    if (n === 2) return `When only two agreed, ${b(three[2].right)} in 100 were right. About one in ${b(Math.round(100 / (100 - three[2].right)))} is wrong: look it up.`;
    return 'At most one of them is right. Do not pick one: look it up.';
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (this.touched) this.rest();
      this.touched = false;
      return false;
    }
    let live = false;
    const go = (o, k, to, s) => {
      if (o[k] === to) return;
      o[k] = Math.abs(to - o[k]) <= dt / s ? to : o[k] + (dt / s) * Math.sign(to - o[k]);
      live = true;
    };
    for (let j = 0; j < 3; j++) {
      go(h.f, j, 1, 0.75);
      go(h.lift, j, +(h.over === j), 0.2);
    }
    for (const n of [1, 2, 3]) go(h.on, n, +(this.alike === n), 0.9);
    go(h, 'm', h.mode, 1.5);
    return live;
  }
  /** Card j says something else now, or the same as another one again. */
  turn(j) {
    const h = this.hand,
      was = [0, 1, 2].map((k) => this.label(k)),
      { ans } = h;
    ans[j] = was[j] === 'same' ? [0, 1, 2].find((a) => !ans.includes(a)) : ans[(j + 1) % 3];
    for (let k = 0; k < 3; k++)
      if (this.label(k) !== was[k]) {
        h.from[k] = was[k];
        h.f[k] = 0;
      }
    this.touched = true;
    this.told?.();
  }
  ask(mode) {
    this.hand.mode = mode;
    this.touched = true;
    this.told?.();
  }
  /** For the keyboard: all the same, two the same, all different, and again. */
  next() {
    if (this.alike === 3) this.turn(2);
    else if (this.alike === 2) this.turn([0, 1, 2].find((j) => this.label(j) === 'same'));
    else [1, 0].forEach((j) => this.turn(j));
  }
  on(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      { cards, wide, high, ways, size } = this.panel,
      card = cards.findIndex(([X, Y]) => Math.abs(x - X) < wide / 2 + 8 && y > Y - high / 2 - 8 && y < Y + high / 2 + 60);
    if (card >= 0) return { card };
    const way = ways.findIndex(([X, Y], k) => x > X - 12 && x < X + size * (k ? 9.4 : 4.7) && y > Y - size * 0.95 && y < Y + size * 0.4);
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
  words(t) {
    const out = [],
      { first, tall, D, hand } = this,
      ask = Math.max(1 - glide(t, PULL - 0.3, PULL + 0.9), glide(t, DIVE + 0.7, DIVE + 1.5) * (1 - glide(t, BACK - 0.1, BACK + 0.6)));
    if (ask > 0) {
      const l = this.broken(D.q[first][0], tall ? 24 : 23),
        size = tall ? 15.5 : 23;
      l.forEach((s, k) => out.push({ s, x: this.x[first], y: this.y[first] - (tall ? 56 : 54) - (l.length - 1 - k) * size * 1.22, size, align: 0.5, alpha: ask }));
    }
    const yours = glide(t, END - 0.6, END - 0.1);
    if (yours > 0) {
      const { ways, size, cards, under, over, whom, left, blocks } = this.panel,
        { mode, m, on } = hand,
        three = glide(m, 0.55, 1), // each AI has its own sheet
        say = (o) => o.alpha > 0.004 && out.push({ align: 0.5, size, ...o, alpha: o.alpha * yours });
      if (whom) say({ s: 'Whom did you ask?', x: whom[0], y: whom[1], align: 0, size: 0.8 * size, colour: 'ink2', alpha: 1 });
      ['Three AIs', 'One AI, three times'].forEach((w, k) => say({ s: w, x: ways[k][0], y: ways[k][1], align: 0, colour: mode === k ? 'ink' : 'blue', alpha: mode === k ? 1 : 0.7 }));
      cards.forEach(([x], j) => {
        say({ s: ['one AI', 'another AI', 'a third AI'][j], x, y: under, size: 0.8 * size, colour: 'ink2', alpha: 1 - glide(m, 0, 0.45) });
        say({ s: ['first time', 'again', 'and again'][j], x, y: under, size: 0.8 * size, colour: 'ink2', alpha: three });
      });
      for (const n of [1, 2, 3]) {
        const a = glide(on[n], 0.5, 1);
        say({ s: `In our 160 questions: ${n > 1 ? `${this.odds.three[n].right} in 100 right` : 'all three differ'}`, x: left, y: over, align: 0, alpha: a * (1 - glide(m, 0, 0.45)) });
        blocks.forEach(([x, y], j) => {
          const { right } = this.odds.one[j][n],
            of = this.own.filter((v, k) => v === n && k % 3 === j).length;
          say({ s: n > 1 ? `${right} in 100 right` : `three answers to ${of} questions`, x, y, size: size * 0.8, align: 0, alpha: a * three });
        });
      }
      say({ s: 'In our 160 questions, each AI three times:', x: left, y: over, align: 0, alpha: three });
    }
    return out;
  }
  /** The card of the home sheet lands here, and goes: nobody has answered yet. */
  get door() {
    return { x: this.x[this.first], y: this.y[this.first], w: W };
  }
}
