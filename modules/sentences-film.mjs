/* The film of the 160 sentences, as a pure function of time. The area of every word is its chance, exactly, wherever the dial stands.
 * T is where the dial stands: 1 is the AI as it comes, below it careful, above it daring. A small AI is given the four likeliest words and one
 * number for all the others, as they are at daring. From that it knows the four at every T, but how much the others are worth only between
 * two bounds (gap.mjs): what is sure is red, what is possible pale. The second number is taken in the middle of the dial (1): there both pages are
 * the same again.
 * All of it lies on a table: the page, slips of paper that a hand draws, lays out and takes away, and a dial with weight. How things move: nature.mjs. */
import { Cards, clamp, fill, mix } from './stage.mjs';
import { chance, freePart, saying, shot } from './film.mjs';
import { settle, turnPart } from './turn.mjs';
import { brought, coast, drawn, layOut, spring, stone, turnOver } from './nature.mjs';

const CELL = 108, // a place of the sheet, in units of the floor
  S = 100, // a page on it
  BORDER = 0.03, // and its white border
  U = 0.2; // one unit of the visitor's place: so small that the dots of the floor are seen there
export const DRAWS = 20,
  CAREFUL = 0.6, // the ends of the visitor's dial
  DARING = 1.5;
const b = (n) => `<b>${n}</b>`;
export const percent = (x) => (x >= 0.0095 ? Math.round(100 * x) : 'under 1') + '%';
/** Numbers between 0 and 1 by chance, always the same ones for the same start. */
export const dice = (seed) => () => {
  let t = (seed = (seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.42,
  after = (t, more = 0) => +(t + READ + more).toFixed(2),
  HEAVY = { stop: 2.5, force: 10 }, // the dial: how friction slows it, and how a hand pushes it; in its own units a second a second
  AWAY = 0.36, // so long the hand takes to draw something away
  RISE = 2.1, // the words develop on the page
  EVERY = RISE + 1.85, // A big AI gives every word a chance.
  DRAW = [after(EVERY)], // a slip is drawn out from under the page
  AGAIN = DRAW[0] + 1.05; // it is taken away, and another one drawn
DRAW[1] = AGAIN + 0.3;
const DRAWN = DRAW[1] + 0.62, // Then it draws one word by chance.
  DESK = after(DRAWN), // the camera makes room
  RAIL = DESK + 1.7, // the dial is pushed in
  DOWN = RAIL + 0.95, // to careful
  LAY = [DOWN + 0.6], // twenty draws
  CARE = LAY[0] + 1.25, // When careful, ...
  UP = after(CARE), // they are taken away, the dial goes to daring
  LAY2 = UP + 1.2,
  DARE = LAY2 + 1.12, // When daring, ...
  KID = after(DARE), // the draws go, the empty page of the small AI is put down
  LEARNS = KID + 0.96, // Now a small AI learns from the big one.
  SEND = after(LEARNS), // four words develop on it,
  NUMBER = SEND + 0.88, // a slip with a number goes over, and so much soaks in
  GETS = NUMBER + 1.45, // It gets four words, one number for the rest.
  STRICT = after(GETS), // the slip goes, the dial goes back to the middle
  UNSURE = STRICT + 1.05, // It cannot know the rest.
  SECOND = after(UNSURE), // the second number
  SAME = SECOND + 1.28, // With one more number, both pages look the same.
  WIDE = after(SAME), // all pages
  ALL = WIDE + 1.51, // are laid out, and develop
  LAST = ALL + 3.37, // The same works for all 160 sentences.
  END = +(LAST + 2).toFixed(1);
LAY[1] = LAY2;
export const T = { EVERY, DRAW, DRAWN, DESK, RAIL, DOWN, LAY, CARE, UP, DARE, KID, LEARNS, SEND, NUMBER, GETS, STRICT, UNSURE, SECOND, SAME, WIDE, ALL, LAST, END };
const RISES = 0.9, // in the end the sentence to keep goes up first, then the camera goes over to the desk
  THERE = 3.1;
/** Words come and go in a fifth of a second. */
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));
/** How far something has come that begins at a and needs so long. */
const goes = (t, a, long) => clamp((t - a) / long);
const TO = [[DOWN, 1, CAREFUL], [UP + 0.4, CAREFUL, DARING], [STRICT + 0.2, DARING, 1]].map(([at, x, to]) => ({ at, x, move: stone({ ...HEAVY, x, to }) })); // the ways of the dial
const kept = new Map(),
  once = (key, make) => kept.get(key) ?? (kept.set(key, make()), kept.get(key));
export const FACE = 236 / 128; // the pictures of the slips: how wide, for their height
const PLATE = [114 * U, 62 * U]; // a slip with a number
export const ELSE = 'something else'; // stands on a slip, in red, for a word that is not in the list

export class Sentences {
  /** gaps: the sentences (Gap); first: the one of the film */
  constructor(gaps, first) {
    Object.assign(this, { gaps, first, n: gaps.length });
    this.cards = new Cards(this.n + 3); // the 160; the page of the big AI, that of the small one, and one that is just drawn away
    this.under = new Cards(4); // two slips under the page, and two with a number
    this.slips = new Cards(2 * DRAWS); // twenty, and twenty that are just drawn away
    this.knob = new Cards(1);
    const sure = gaps.reduce((a, g, i) => (g.shares(CAREFUL)[0] > gaps[a].shares(CAREFUL)[0] ? i : a), 0);
    // the visitor's sentences: the second one is the one of which the AI is surest, the others come in no order
    this.order = [...Array(this.n).keys()].sort((i, j) => (j === first) - (i === first) || (j === sure) - (i === sure) || chance(i, 7) - chance(j, 7));
    this.length = END;
    this.chapters = [
      { name: 'What comes next?', at: 0, still: DESK - 0.05 },
      { name: 'Careful or daring', at: DESK, still: KID - 0.05 },
      { name: 'A small AI', at: KID, still: STRICT - 0.05 },
      { name: 'Both the same', at: STRICT, still: WIDE - 0.05 },
      { name: 'Your turn', at: END },
    ];
    this.rest();
    const roll = dice(3);
    this.luckyOnes = DRAW.map(() => this.pick(first, 1, roll()));
    // the twenty draws of the film: the same twenty numbers by chance at both ends of the dial
    this.stages = [CAREFUL, DARING].map((T) => this.hand.chance.map((u) => this.pick(first, T, u)));
    const [one, two, three] = gaps[first].w;
    this.lines = [
      [EVERY, DRAW[0] + 0.62, 'A big AI gives every word a chance.'],
      [DRAWN, DESK + 0.6, 'Then it draws one word by chance.<br>Next time it may draw another.'],
      [CARE, UP + 0.6, `When careful, it mostly says ${one}, ${two} or ${three}.`],
      [DARE, KID + 0.6, 'When daring, it can say almost anything.'],
      [LEARNS, SEND + 0.7, 'Now a small AI learns from the big one.'],
      [GETS, STRICT + 0.7, 'It gets four words with their chances,<br>and one number for all other words.'],
      [UNSURE, SECOND + 0.7, 'At another setting, it cannot know<br>how likely the other words are.'],
      [SAME, WIDE + 0.7, 'With one more number, both pages look the same.'],
      [LAST, END, `The same works for all ${b(this.n)} sentences.`],
    ];
    this.frame(1440, 900);
  }
  /** Which word is drawn if chance says u (0 to 1): its place in the list, or -1 for one that is not in it. */
  pick(i, T, u) {
    const g = this.gaps[i],
      p = g.shares(T);
    for (let k = 0; k < g.w.length; k++) if ((u -= p[k]) < 0) return /[\p{L}\p{N}]/u.test(g.w[k]) ? k : -1;
    return -1;
  }

  /* ---------- the place ---------- */
  /** Where the pages lie and how the shots are framed in a window of this size. */
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      cols = tall ? 10 : 18,
      rows = Math.ceil(this.n / cols),
      cell = tall ? 6 * cols + 4 : 4 * cols + 8,
      free = (this.free = freePart(w, h));
    this.w = cols * CELL - 8;
    this.h = rows * CELL - 8;
    this.x = new Float64Array(this.n);
    this.y = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const k = (i - this.first + cell + this.n) % this.n;
      this.x[i] = ((k % cols) + 0.5 - cols / 2) * CELL + 2.4 * (chance(i, 3) - 0.5);
      this.y[i] = (Math.floor(k / cols) + 0.5 - rows / 2) * CELL + 2.4 * (chance(i, 5) - 0.5);
    }
    // the desk, left of the sheet and so far that the one is not seen from the other: the page of the big AI, the dial and twenty slips; for a time
    // the page of the small AI lies where the slips are
    const W = (tall ? 1000 : 1884) * U,
      H = (tall ? 1310 : 790) * U,
      turn = turnPart(w, h),
      sheet = { zoom: fill(free, this.w, this.h) },
      near = fill(free, W, H),
      left = -W - Math.max(120, w / 2 / sheet.zoom - this.w / 2 + 40, w / 2 / near - W / 2 + 40) - this.w / 2,
      top = -H / 2,
      X = (v) => left + v * U,
      Y = (v) => top + v * U,
      size = (tall ? 410 : 560) * U,
      head = tall ? 320 : 140;
    this.big = { x: left + size / 2, y: Y(head) + size / 2, size, spin: 0.006 };
    this.kid = { x: X(tall ? 795 : 1277), y: this.big.y, size };
    this.desk = tall
      ? { left, top, W, H, head: 140 * U, size: 60, room: 990, dial: [X(70), X(930), Y(196)], slip: [238 * U, 96 * U, 16 * U, 4, left, Y(768)], say: [[X(470), Y(480)], [X(470), Y(600)]], names: Y(800) }
      : { left, top, W, H, head: head * U, size: 49, room: 685, dial: [X(730), X(1824), Y(30)], slip: [236 * U, 128 * U, 16 * U, 5, X(640), Y(head)], say: [[left, Y(768)], [X(640), Y(768)]], names: Y(768) };
    // a slip is drawn out from under the page, to the right, where the sentence goes on
    this.slot = tall ? { from: X(270), x: X(560), y: Y(400) } : { from: X(420), x: X(712), y: Y(214) };
    const ask = tall ? { x: X(410), y: Y(430), zoom: fill(free, 830 * U, 760 * U) } : { x: X(415), y: Y(385), zoom: fill(free, 900 * U, 710 * U) },
      desk = { x: left + W / 2, y: 0, zoom: near };
    this.last = settle(turn, free, W, H, { x: left + W / 2, blur: 0 });
    this.type = turn.two / this.last.zoom;
    const a = { ...ask, pitch: tall ? 16 : 26, yaw: tall ? 0 : -4, blur: tall ? 0 : 14 };
    this.shots = [[0, a], [DESK, a], [DESK + 1.5, desk], [WIDE, desk], [WIDE + 1.5, sheet]];
    this.back = [[0, sheet], [RISES, sheet], [THERE, this.last]];
    const edge = (zoom) => (h - free[1] - free[3] / 2) / zoom; // from the middle to where the picture ends below
    this.low = [this.shots[0][1].y + edge(ask.zoom), edge(near), edge(this.last.zoom)].map((v) => v + 15);
    this.off = left + W / 2 + w / 2 / near - this.desk.dial[0] + 20; // so far on the right the dial is not seen
    this.rail = stone({ x: this.off, to: 0, stop: 1500, force: 5000 });
    // the sheets are laid out from the edge of the table where the visitor sits, the twenty slips too
    const wide = Math.min(this.w * 0.3, (0.4 * w) / sheet.zoom),
      foot = edge(sheet.zoom) + 90;
    this.laid = layOut([...this.x.keys()].map((i) => [this.x[i], this.y[i]]), { hands: [[wide, foot], [-wide, foot]], every: 0.15, size: 27, seed: 6, start: 0.03 });
    this.places = Array.from({ length: DRAWS }, (_, j) => {
      const [sw, sh, gap, n, sx, sy] = this.desk.slip;
      return [sx + sw / 2 + (j % n) * (sw + gap) + 0.9 * (chance(j, 3) - 0.5), sy + sh / 2 + Math.floor(j / n) * (sh + gap) + 0.9 * (chance(j, 5) - 0.5)];
    });
    this.deals = [];
    this.rest();
    return free;
  }
  /** The twenty are laid out: so many movements, always other ones; k: which time it is. */
  deal(k, low = this.low[1]) {
    const { slip } = this.desk,
      x = slip[4] + (slip[3] / 2) * (slip[0] + slip[2]);
    return (this.deals[k] ??= layOut(this.places, { hands: [[x + 45, low + 20], [x - 30, low + 20]], every: 0.19, size: 7, seed: 20 + k, start: 0.02 }));
  }
  /** Slip j as it lies: not quite straight. */
  crook(j) {
    return 0.05 * (chance(j, 9) - 0.5);
  }
  /** Where the dial stands at time t. */
  asked(t) {
    if (t >= END) return this.hand.T;
    const way = TO.findLast((o) => t >= o.at);
    return way ? way.move.at(t - way.at) : 1;
  }
  /** What the small AI can know of the red share of page i: from, to. It is sure again when the second number has come. */
  bounds(i, t) {
    const g = this.gaps[i],
      T = Math.max(1, this.asked(t)),
      u = 1 - (1 - goes(t, SECOND + 0.6, 0.55)) ** 2,
      real = g.rest(T);
    return g.guess(T, DARING).map((v) => mix(v, real, u));
  }
  /** What is printed on a card, a word or a number: its picture. */
  face(s) {
    return this.pictures?.(s) ?? -1;
  }
  named(k, i) {
    return k < 0 ? ELSE : this.gaps[i].w[k];
  }
  at(t, { idle = 0, calm = false } = {}) {
    const { first, cards, big, kid, n } = this,
      yours = t >= END,
      since = (this.since = yours ? (calm ? Infinity : idle) : -1),
      T = this.asked(t),
      pages = [],
      sheet = (id, o) => {
        cards.set(id, { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, w: o.size, h: o.size, alpha: 1, shade: 1, front: -1, back: -1, ...o, size: undefined, i: undefined });
      },
      page = (o) => pages.push({ T, alpha: 1, z: 0, ...o, w: o.size * (1 - 2 * BORDER) });
    // the page of the big AI: always all of it
    const main = { ...big, i: first },
      { hand } = this;
    if (yours) {
      const h = hand.page,
        u = hand.time - h.at;
      main.i = hand.i;
      if (u < h.T) main.x += h.move(u);
      const gone = h.old && u < AWAY ? drawn([-this.desk.W * 0.6, 14], AWAY, -0.05).at(Math.max(0, u)) : null;
      this.lies(n + 2, gone && { ...big, x: big.x + gone.x, y: big.y + gone.y, spin: big.spin + gone.spin });
      if (gone) page({ ...big, x: big.x + gone.x, y: big.y + gone.y, spin: big.spin + gone.spin, i: h.old.i, whole: true, T: h.old.T });
    } else {
      this.lies(n + 2, null);
      if (t < DRAW[0]) {
        main.four = [0, 1, 2, 3].map((k) => goes(t, RISE + 0.16 * k, 0.75));
        main.rest = goes(t, RISE + 0.55, 1.2);
      }
    }
    sheet(n, { x: main.x, y: main.y, spin: main.spin, size: big.size });
    page({ ...main, whole: true });
    // the page of the small AI
    if (!yours && t > KID + 0.3 && t < ALL) {
      const m = brought({ w: kid.size, h: kid.size, seed: 7, far: this.low[1] - kid.y + kid.size / 2 }).at(t - KID - 0.3);
      sheet(n + 1, { ...m, x: kid.x + m.x, y: kid.y + m.y, size: kid.size });
      if (t > SEND) {
        const [lo, hi] = this.bounds(first, t);
        page({ ...kid, i: first, spin: m.spin, m: hi, least: lo, four: [0, 1, 2, 3].map((k) => goes(t, SEND + 0.14 * k, 0.7)), rest: goes(t, NUMBER + 0.6, 0.78) });
      }
    } else this.lies(n + 1, null);
    // all 160: laid out empty; when a sheet lies there it develops
    for (let i = 0; i < n; i++) {
      const e = this.laid[i];
      if (t < ALL + e.start || (yours && since > THERE)) {
        cards.set(i, { alpha: 0 });
        continue;
      }
      const o = e.at(t - ALL),
        dry = t - ALL - e.start - e.T,
        spin = o.spin + 0.024 * (chance(i, 7) - 0.5);
      cards.set(i, { ...o, spin, w: S, h: S, alpha: 1, shade: 1, front: -1, back: -1 });
      const come = 0.02 + 0.1 * chance(i, 2);
      if (dry > come) page({ i, x: o.x, y: o.y, spin, size: S, T: 1, m: this.gaps[i].rest(1), four: [0, 1, 2, 3].map((k) => goes(dry, come + 0.03 * k, 0.45)), rest: goes(dry, come + 0.06, 0.48) });
    }
    this.table(t);
    const cam = shot(yours ? this.back : this.shots, yours ? since : t);
    this.dealt?.();
    return {
      cam,
      cards: [this.under, cards, this.slips, this.knob],
      pages,
      words: this.words(t),
      floor: yours ? 1 - goes(since, RISES + 0.6, 1.2) : 1, // its dots are large here: in the end those of the page are seen, as everywhere
      say: yours ? { text: this.say(), alpha: this.ready, key: this.touched ? `${hand.i} ${hand.to} ${hand.roll}` : 'yours', loud: this.touched ? this.tell() : undefined } : saying(this.lines, t),
      live: yours && since < THERE + 0.3,
    };
  }
  /** A page that lies on the table, or is not there. */
  lies(id, o) {
    this.cards.set(id, o ? { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, x: o.x, y: o.y, spin: o.spin, w: o.size, h: o.size, alpha: 1, shade: 1, front: -1, back: -1 } : { alpha: 0 });
  }
  /** The slips and the dial. */
  table(t) {
    const { first, slips, slot, hand, big } = this,
      [w, h] = this.desk.slip,
      yours = t >= END,
      flat = { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, w, h, ink: 1, shade: 1, back: -1 },
      aspect = w / h / FACE,
      fit = aspect > 1 ? { pw: 1 / aspect, ph: 1 } : { pw: 1, ph: aspect }, // a picture keeps its proportions
      put = (all, id, o, k, i) => all.set(id, o ? { ...flat, ...fit, ...o, front: this.face(this.named(k, i)), alpha: 1 } : { alpha: 0 });
    // one is drawn out from under the page; taken away, towards the visitor, before the next
    DRAW.forEach((at, k) => {
      const off = k ? DESK + 1.52 : AGAIN,
        x = stone({ x: slot.from, to: slot.x, stop: 700, force: 2600 }).at(t - at),
        go = t > off ? drawn([12 - 30 * k, this.low[k] + h - slot.y], AWAY, 0.12 - 0.2 * k).at(t - off) : { x: 0, y: 0, spin: 0 };
      put(this.under, k, t >= at && t < off + AWAY ? { x: x + go.x, y: slot.y + 1.4 * k + go.y, spin: (k ? -0.03 : 0.022) * goes(x, slot.from, slot.x - slot.from) + go.spin } : null, this.luckyOnes[k], first);
    });
    for (let j = 0; j < DRAWS; j++) {
      let now = null,
        k = 0,
        i = first,
        old = null;
      if (yours) {
        const e = hand.slips[j],
          u = hand.time - e.at;
        i = hand.i;
        k = e.k;
        if (e.how === 'lay') now = u < e.move.start ? null : e.move.at(Math.min(u, e.move.start + e.move.T));
        else now = { x: this.places[j][0], y: this.places[j][1] };
        if (now) now.spin = (now.spin ?? 0) + this.crook(j);
        if (e.how === 'turn' && u >= 0 && u < e.move.T) {
          const m = e.move.at(u);
          Object.assign(now, m, { x: now.x + m.x, y: now.y + m.y });
          slips.set(j, { ...flat, ...now, alpha: 1, ...fit, front: this.face(this.named(e.was, i)), back: this.face(this.named(k, i)) });
          this.other_(j, null);
          continue;
        }
        if (e.how === 'turn' && u < 0) k = e.was;
        if (e.how === 'lay' && e.gone) old = this.swept(j, hand.time - e.gone.at, this.low[2]) && [this.swept(j, hand.time - e.gone.at, this.low[2]), e.gone.k, e.gone.i];
      } else {
        const up = +(t >= LAY2),
          m = this.deal(up)[j],
          u = t - LAY[up],
          off = [UP, KID][up];
        k = this.stages[up][j];
        if (u >= m.start && t < off + 0.5) {
          now = m.at(u);
          now.spin += this.crook(j);
          if (t > off) now = this.swept(j, t - off, this.low[1], now);
        }
      }
      put(slips, j, now, k, i);
      this.other_(j, old, put);
    }
    // the numbers that the small AI gets, on slips, drawn out from under the big page and, in a bow, around the name of the small one
    [[NUMBER, STRICT, DARING, 0], [SECOND, Infinity, 1, 1]].forEach(([at, off, T, k]) => {
      if (t < at || t > off + AWAY || t > ALL) return this.under.set(2 + k, { alpha: 0 });
      const [x0, y0] = [big.x + big.size / 2 - 62 * U, big.y + big.size / 2 - 40 * U],
        [x1, y1] = this.known,
        u = stone({ to: 1, stop: 700 / (x1 - x0), force: 2600 / (x1 - x0) }).at(t - at),
        go = t > off ? drawn([14, this.low[1] + 20 - y1], AWAY, 0.1).at(t - off) : { x: 0, y: 0, spin: 0 };
      this.under.set(2 + k, { ...flat, w: PLATE[0], h: PLATE[1], pw: 1, ph: 1, x: mix(x0, x1, u * (2 - u)) + go.x, y: mix(y0, y1, u) + 600 * U * u * (1 - u) + go.y, spin: (k ? 0.02 : -0.016) * u + go.spin, front: this.face(percent(this.gaps[first].rest(T))), alpha: 1 });
    });
    const s = 88 * U;
    this.knob.set(0, { x: this.dialAt(t), y: this.desk.dial[2], z: 5 * U, w: s, h: s, alpha: +(t >= RAIL), shade: 1, front: -1, back: -1, frame: 1, vx: 0.03, vy: 0.03, vw: 0.94, vh: 0.94 });
  }
  other_(j, old, put) {
    if (old) put(this.slips, DRAWS + j, ...old);
    else this.slips.set(DRAWS + j, { alpha: 0 });
  }
  /** Slip j on its way off the table, u seconds after a hand has begun to sweep them away; each row a little later. */
  swept(j, u, low, from) {
    const [x, y] = from ? [from.x, from.y] : this.places[j],
      late = 0.035 * (3 - Math.floor(j / this.desk.slip[3])) + 0.05 * chance(j, 6);
    if (u >= late + AWAY) return null;
    const go = u > late ? drawn([26 * (chance(j, 2) - 0.5), low + 20 - y + 14 * chance(j, 4)], AWAY, 0.5 * (chance(j, 8) - 0.5)).at(u - late) : { x: 0, y: 0, spin: 0 };
    return { x: x + go.x, y: y + go.y, spin: this.crook(j) + go.spin };
  }
  /** How far the dial with its line still is from its place. */
  get railed() {
    return (t) => (t < RAIL + this.rail.T ? this.rail.at(t - RAIL) : 0);
  }
  /** Where the dial stands on the floor. */
  dialAt(t = END) {
    const [a, z] = this.desk.dial;
    return mix(a, z, (this.asked(t) - CAREFUL) / (DARING - CAREFUL)) + this.railed(t);
  }
  /** Where the number of the small AI lies: in the line under its page. */
  get known() {
    const { kid, desk } = this,
      type = 46 * U;
    return [kid.x - kid.size / 2 + this.wide('small AI: ') * type + PLATE[0] / 2, desk.names - 0.32 * type];
  }

  /* ---------- your turn ---------- */
  rest() {
    const was = this.hand;
    this.hand = { i: this.first, T: 1, to: 1, at: 1, roll: 5, time: 0, until: -1, held: null, v: 0, fly: null, page: { at: -1, T: 0 } };
    this.luck();
    this.hand.now = this.hand.chance.map((u) => this.pick(this.first, 1, u));
    this.hand.slips = this.hand.now.map((k) => ({ how: 'lies', at: 0, k }));
    this.touched = false;
    return was;
  }
  /** Twenty new numbers by chance. The dial does not change them: only what they mean. */
  luck() {
    const roll = dice(this.hand.roll);
    this.hand.chance = Array.from({ length: DRAWS }, roll);
  }
  /** How far the words are there: all has come to rest. */
  get ready() {
    const h = this.hand;
    return h.held || h.at !== h.to ? 0 : Math.min(word(this.since, THERE), word(h.time, h.until));
  }
  /** The dial has come to rest at another place: a hand turns over each slip on which another word is drawn now. */
  turned() {
    const h = this.hand;
    let at = h.time;
    h.chance.forEach((u, j) => {
      const k = this.pick(h.i, h.to, u),
        was = h.now[j];
      if (k === was) return;
      at += 0.04 + 0.05 * chance(j, h.roll);
      const [w, height] = this.desk.slip,
        spin = this.crook(j),
        move = once(`${j}.${w.toFixed(1)}.${height.toFixed(1)}`, () => turnOver({ seed: 60 + j, w, h: height, to: j % 3 ? -1 : 1, seconds: 0.34 + 0.05 * chance(j), from: spin, rest: spin }));
      h.now[j] = k;
      h.slips[j] = { how: 'turn', at, was, k, move };
      h.until = Math.max(h.until, at + move.T);
    });
    if (!this.told) return;
    this.told();
  }
  /** Twenty others are laid out, as soon as those that lie there are taken away. */
  lay() {
    const h = this.hand,
      moves = this.deal(2 + (h.roll % 7), this.low[2]),
      at = h.time + AWAY - 0.02,
      i = h.page.old && h.page.at === h.time ? h.page.old.i : h.i,
      was = h.slips.map((e) => e.k);
    h.now = h.chance.map((u) => this.pick(h.i, h.to, u));
    h.slips = h.now.map((k, j) => ({ how: 'lay', at, k, move: moves[j], gone: { at: h.time, k: was[j], i } }));
    h.until = at + Math.max(...moves.map((m) => m.start + m.T));
  }
  /** What is on the slips: how many different words, how many that are not among the 48, and the most frequent one. */
  tally() {
    const n = new Map();
    for (const k of this.hand.now) {
      const w = k < 0 ? '' : this.gaps[this.hand.i].w[k].toLowerCase();
      n.set(w, (n.get(w) ?? 0) + 1);
    }
    const rare = n.get('') ?? 0;
    n.delete('');
    const [top, most] = [...n].sort((a, z) => z[1] - a[1])[0] ?? ['', 0];
    return { words: n.size, rare, top, most };
  }
  say() {
    if (!this.touched) return `Move the slider. Can you get the same word all ${DRAWS} times?`;
    const { words, rare, top, most } = this.tally(),
      { to } = this.hand,
      many = `${b(words)} different word${words === 1 ? '' : 's'}`;
    if (most === DRAWS) return `It says “${top}” all ${b(DRAWS)} times. Use careful when the answer should stay the same.`;
    if (to < 0.85) return `${2 * most < DRAWS * 1.2 ? 'Even when careful, it is not sure. It' : 'When careful, it'} says “${top}” ${b(most)} of ${DRAWS} times. Try another sentence.`;
    if (most >= 0.8 * DRAWS) return `${to > 1.2 ? 'Even when daring, it' : 'It'} says “${top}” ${b(most)} of ${DRAWS} times. It is very sure of this word.`;
    if (to > 1.2) return `When daring, it says ${many}${rare ? ` and ${b(rare)} time${rare === 1 ? '' : 's'} something rare` : ''}. Good for ideas, risky for facts.`;
    return `${DRAWS} draws give ${many}. Ask an AI again, and its answer may change.`;
  }
  tell() {
    const g = this.gaps[this.hand.i];
    return `${this.say().replace(/<\/?b>/g, '')} ${g.s} … ${this.hand.now.map((k) => (k < 0 ? 'something else' : g.w[k])).join(', ')}.`;
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (this.touched) this.rest();
      return false;
    }
    let live = h.time < h.until + 0.25;
    h.time += dt;
    if (h.held) return live;
    if (h.fly) {
      // let go, the dial keeps its speed and is stopped by friction
      h.fly.t += dt;
      h.T = h.fly.at(h.fly.t);
      if (h.fly.t >= h.fly.T) h.fly = null;
      live = true;
    } else if (h.T !== h.to) {
      [h.T, h.v] = spring([h.T, h.v], h.to, dt, 5, 0.85);
      live = true;
    }
    if (!h.fly && h.T === h.to && h.at !== h.to) {
      h.at = h.to;
      this.turned();
      live = true;
    }
    return live;
  }
  /** The dial is sent to T. */
  set(T) {
    const h = this.hand,
      to = near(T);
    this.touched = true;
    h.to = to;
    h.v = 0;
    const move = stone({ ...HEAVY, x: h.T, to });
    h.fly = move.T ? { t: 0, T: move.T, at: move.at } : null;
    h.until = h.time + move.T + 0.05;
  }
  /** Another twenty. */
  again() {
    this.hand.roll++;
    this.luck();
    this.touched = true;
    this.lay();
    this.told?.();
  }
  /** Another sentence: the next one, in no order. Its page is pushed in from the left when the old one is gone. */
  other() {
    const h = this.hand,
      far = -this.desk.W * 0.6,
      move = stone({ x: far, to: 0, stop: 1100, force: 4000 });
    h.page = { at: h.time, old: { i: h.i, T: h.T }, T: AWAY + move.T, move: (u) => (u < AWAY - 0.05 ? far * 2 : move.at(u - AWAY + 0.05)) };
    h.i = this.order[(this.order.indexOf(h.i) + 1) % this.n];
    this.again();
    h.until = Math.max(h.until, h.time + h.page.T);
  }
  on(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      { dial, slip, say, left, top, head, W, H } = this.desk;
    if (x > dial[0] - 60 * U && x < dial[1] + 60 * U && Math.abs(y - dial[2]) < 60 * U) return 'dial';
    const [w, h, gap, cols, sx, sy] = slip;
    const text = ([a, b], wide) => Math.abs(y - b + 0.35 * this.type) < 0.9 * this.type && x > a - 10 * U && x < a + wide * this.type;
    if (text(say[0], 8.4)) return 'other';
    if (text(say[1], 5.8)) return 'again';
    if (x > sx && x < sx + cols * (w + gap) && y > sy && y < sy + (DRAWS / cols) * (h + gap)) return 'again';
    if (x > left && x < left + (this.tall ? W : this.big.size) && y > top - 40 * U && y < top + head) return 'other'; // the sentence itself
    return '';
  }
  hover(e, lens, t) {
    if (t < END) return '';
    const on = this.on(e, lens);
    return on === 'dial' ? 'ew-resize' : on ? 'pointer' : '';
  }
  down(e, lens, t) {
    if (t < END || this.on(e, lens) !== 'dial') return false;
    const h = this.hand,
      x = this.dialOf(e, lens);
    // taken beside the handle, the dial comes to the finger; else it stays where it is held
    const off = Math.abs(x - h.T) < 0.07 ? h.T - x : 0;
    Object.assign(h, { held: { off, way: [] }, fly: null, v: 0 });
    this.touched = true;
    this.move(e, lens);
    return true;
  }
  dialOf(e, lens) {
    const [a, z] = this.desk.dial;
    return mix(CAREFUL, DARING, (lens.touch(e.clientX, e.clientY)[0] - a) / (z - a));
  }
  move(e, lens) {
    const h = this.hand;
    h.T = clamp(this.dialOf(e, lens) + h.held.off, CAREFUL, DARING);
    h.to = near(h.T);
    h.held.way.push([e.timeStamp, h.T]);
  }
  up(e) {
    const h = this.hand,
      { way } = h.held,
      end = e?.timeStamp ?? way.at(-1)[0],
      old = way.find(([t]) => end - t < 100),
      s = old ? (end - old[0]) / 1000 : 0,
      v = s > 0.012 ? (h.T - old[1]) / s : 0;
    h.held = null;
    if (Math.abs(v) > 0.05) {
      const go = coast({ x: h.T, v, stop: HEAVY.stop, a: CAREFUL, b: DARING, near });
      h.to = go.to;
      if (!go.back) h.fly = { t: 0, T: go.T, at: go.at };
    }
    h.until = h.time + (h.fly?.T ?? 0.1);
  }
  tap(e, lens, t) {
    if (t < END) return false;
    const on = this.on(e, lens);
    if (on === 'again') this.again();
    if (on === 'other') this.other();
    return true;
  }
  key(e, t) {
    if (t < END) return false;
    const d = { ArrowDown: -0.1, ArrowUp: 0.1 }[e.key];
    if (d) this.set(this.hand.to + d);
    return !!d;
  }

  /* ---------- words on the floor ---------- */
  /** How wide a word is at size 1: measured by the page, or else about so much. */
  wide(s) {
    return this.measure?.(s) ?? 0.48 * s.length;
  }
  /** The sentence above its page, in as many lines as it needs there. */
  above(g) {
    const { room, size } = this.desk,
      out = [''];
    for (const w of (g.s + '\u00a0…').split(' ')) {
      const longer = (out.at(-1) && out.at(-1) + ' ') + w;
      if (out.at(-1) && this.wide(longer) * size > room) out.push(w);
      else out[out.length - 1] = longer;
    }
    return out;
  }
  words(t) {
    const out = [],
      { big, kid, first, gaps, hand, desk } = this,
      { size } = big,
      yours = t >= END,
      put = (o) => o.alpha > 0.004 && out.push({ align: 0, ...o }),
      type = yours ? this.type : 46 * U,
      above = yours ? Math.min(desk.size * U, (4 / 3) * this.type) : desk.size * U, // the sentence is as large as that under the picture
      fresh = yours && hand.page.old ? word(hand.time, hand.page.at + hand.page.T) : 1;
    // the sentence stands over its page
    this.above(gaps[yours ? hand.i : first]).forEach((s, k, l) => put({ s, x: desk.left, y: desk.top + desk.head - 30 * U - (l.length - 1 - k) * 1.12 * above, size: above, alpha: fresh }));
    if (t >= RAIL) {
      const off = this.railed(t),
        [from, to, high] = desk.dial.map((v, k) => (k < 2 ? v + off : v)),
        knob = this.dialAt(t),
        line = (x0, x1) => {
          const n = Math.round((x1 - x0) / (0.7 * 26 * U));
          for (let k = 0; k <= n; k++) put({ s: '—', x: mix(x0, x1 - 26 * U, n ? k / n : 0), y: high + 8 * U, size: 26 * U, alpha: 1 });
        };
      if (knob - 54 * U > from) line(from - 10 * U, knob - 54 * U);
      if (knob + 54 * U < to) line(knob + 54 * U, to + 10 * U);
      put({ s: 'careful', x: from - 44 * U, y: high + 45 * U + 0.8 * type, size: type, colour: 'ink2', alpha: 1 });
      put({ s: 'daring', x: to + 44 * U, y: high + 45 * U + 0.8 * type, size: type, align: 1, colour: 'ink2', alpha: 1 });
    }
    if (yours) ['Another sentence', 'Draw again'].forEach((s, k) => put({ s, x: desk.say[k][0], y: desk.say[k][1], size: this.type, colour: 'blue', alpha: word(this.since, THERE) }));
    if (t > KID && t < WIDE + 0.3) {
      // whose page it is, and how much of it is red
      const g = gaps[first],
        say = (s, x, alpha) => put({ s, x, y: desk.names, size: type, alpha }),
        [a, z] = [big, kid].map((p) => p.x - size / 2),
        after_ = this.known[0] + PLATE[0] / 2 + 0.24 * type;
      say(`big AI: ${percent(g.rest(DARING))} red`, a, word(t, LEARNS, STRICT + 0.2));
      say(`big AI: ${percent(g.rest(1))} red`, a, word(t, UNSURE - 0.2));
      say('small AI', z, word(t, LEARNS));
      say(':', z + this.wide('small AI') * type, word(t, NUMBER + 0.6));
      say('red', after_, word(t, NUMBER + 0.6));
      say('?', this.known[0] - 0.22 * type, word(t, UNSURE - 0.2, SECOND + 0.6));
    }
    return out;
  }
  /** The card of the home sheet lands here: the page is still empty. */
  get door() {
    return { x: this.big.x, y: this.big.y, w: this.big.size };
  }
}
const near = (T) => Math.round(clamp(T, CAREFUL, DARING) * 50) / 50;
