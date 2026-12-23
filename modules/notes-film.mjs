/* The film of the note, as a pure function of time. A row of paper strips is all that a large AI can say next: every word has one strip, exactly as long
 * as its chance, and all together are always equally long. Four words are kept; all the others together are one red strip with one number.
 * What a careful setting makes of the red strip depends on how many words share it, and that the number does not tell. Two rows show the two ends
 * of what is possible (the sharp bounds of maths.mjs); a second number, taken at careful, tells them apart.
 * Setting: daring is where the note is taken, careful is where every chance is multiplied by itself (a = 2), and then all are shrunk to one row again. */
import { mix } from './stage.mjs';
import { chance, freePart, glide, saying, shot } from './film.mjs';
import { settle, turnPart } from './turn.mjs';
import { coast, dolly, drawn, pushed, reach, spring, stone } from './nature.mjs';
import { K, shareBounds } from './maths.mjs';
import { V } from './gap.mjs';

export const L = 1200, // the length of a row, in units of the floor: all chances together
  HIDDEN = V - K, // so many words are not on the note
  DARING = 2,
  CAREFUL = 1;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  b = (n) => `<b>${n}</b>`;
/** A share as the page says it: so many in 100. */
export const hundred = (x) => (x > 0 && x < 0.005 ? 'under 1' : String(Math.round(100 * x)));
/** The same as it is written on a note: very little is written out. */
export const exact = (x) => (x >= 0.005 ? hundred(x) : (100 * x).toFixed(2));

/* ---------- what the note leaves open ---------- */
/** A note: four chances p and what is left for all other words together, m, both at daring. */
export class Note {
  constructor(p, m) {
    Object.assign(this, { p, m, h: Math.min(...p), least: m / HIDDEN });
  }
  /** The others share m in equal pieces of this size (between `least` and h, the size of the fourth word), and one smaller piece that is left.
   * At setting T: { four, red: all others together, piece, last: the smaller piece, n: how many equal ones }. */
  at(T, size) {
    const a = DARING / T,
      r = this.m / size,
      n = Math.floor(r + 1e-7),
      left = Math.max(0, r - n) < 1e-7 ? 0 : r - n,
      four = this.p.map((v) => v ** a),
      piece = size ** a,
      last = left ? (left * size) ** a : 0,
      red = n * piece + last,
      sum = four.reduce((s, v) => s + v, red);
    return { four: four.map((v) => v / sum), red: red / sum, piece: piece / sum, last: last / sum, n, words: n + (left ? 1 : 0) };
  }
  /** What a second number still leaves open. The others share m, and the sum of their squares is q, as the second number says: either in equal pieces (w = 0),
   * or in fewer and larger ones, and the rest in hairs. w: how much is hairs, from none to as much as there can be (1: the large ones are as large as
   * the fourth word). At daring and at careful it is all the same. */
  mixed(T, second, w) {
    const q = (second / (1 - second)) * this.p.reduce((s, v) => s + v * v, 0),
      solve = (big) => {
        // the size at which pieces that are `big` together have the right squares
        let a = this.least,
          z = this.h;
        for (let k = 0; k < 60; k++) {
          const s = (a + z) / 2;
          squares(big, s) > q ? (z = s) : (a = s);
        }
        return a;
      },
      count = (big, s) => {
        const r = big / s,
          n = Math.floor(r + 1e-7);
        return [n, Math.max(0, r - n)];
      },
      squares = (big, s) => {
        const [n, f] = count(big, s),
          hairs = HIDDEN - n - +(f > 0);
        return s * s * (n + f * f) + (hairs > 0 ? (this.m - big) ** 2 / hairs : 0);
      };
    let least = 0,
      most = this.m;
    for (let k = 0; k < 50; k++) {
      const big = (least + most) / 2;
      squares(big, this.h) < q ? (least = big) : (most = big);
    }
    const big = mix(this.m, most, w),
      size = solve(big),
      [n, f] = count(big, size),
      a = DARING / T,
      hairs = HIDDEN - n - +(f > 1e-6),
      thin = (this.m - big) / hairs,
      four = this.p.map((v) => v ** a),
      rest = hairs * thin ** a,
      last = f > 1e-6 ? (f * size) ** a : 0,
      red = n * size ** a + last + rest,
      sum = four.reduce((s, v) => s + v, red);
    return { four: four.map((v) => v / sum), red: red / sum, piece: size ** a / sum, last: last / sum, n, words: n + +(last > 0) + (thin ? hairs : 0), hairs: rest / sum, hair: thin ** a / sum };
  }
  /** All that fits the note at T. second: what the red strip was at careful, if that is on the note too. */
  allows(T, second) {
    return shareBounds({ p: this.p, m2: this.m, m1: second, h: this.h }, HIDDEN, T, second !== undefined);
  }
  /** v from 0 (as few words as the note allows) to 1 (all of them): the size of a piece. */
  size(v) {
    return this.h * (this.least / this.h) ** v;
  }
  /** Among how many words the rest is shared, as the two numbers of the note say: the square of the sum by the sum of the squares. */
  among(second) {
    return this.m ** 2 / ((second / (1 - second)) * this.p.reduce((s, v) => s + v * v, 0));
  }
  /** The place v at which the red strip is `red` at careful. */
  where(red) {
    let a = 0,
      z = 1;
    for (let k = 0; k < 50; k++) this.at(CAREFUL, this.size((a + z) / 2)).red > red ? (a = (a + z) / 2) : (z = (a + z) / 2);
    return (a + z) / 2;
  }
}
/** Ten other words that the first AI could have in mind: an example. */
const OTHERS = ['weekend', 'Saturday', 'Friday', 'evening', 'morning', 'night', 'Monday', 'Thursday', 'summer', 'year'];

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.42,
  after = (t, more = 0) => +(t + READ + more).toFixed(2),
  LAID = 1.35, // the strips are laid,
  WORD = LAID + 2.1, // A large AI gives every next word a chance.
  NEAR = after(WORD), // the camera goes to where they are thin as hairs
  MANY = NEAR + 1.75, // There are 150,000 words. ...
  BACK = after(MANY),
  SWEEP = BACK + 1.5, // all but four are taken away,
  COVER = SWEEP + 0.55, // one red strip is laid down for them
  GETS = COVER + 1.3, // A small AI learns from a note: ...
  TWO = after(GETS), // a second note
  SAME = TWO + 1.15, // Two different large AIs can leave the same note.
  OPEN = after(SAME), // both red strips are peeled off
  SHARED = OPEN + 1.75, // For one, ten more words share the red. ...
  DIAL = after(SHARED),
  TRY = DIAL + 1, // the visitor's hand,
  PULL = TRY + 0.05, // or the film's own: to careful
  PULLED = PULL + 1.6,
  WHICH = PULLED + 0.1, // The note was the same. ...
  HOME = after(WHICH, 0.3), // back to daring
  TIMES = HOME + 1.15, // Careful means: every chance is multiplied by itself.
  SQUARE = after(TIMES), // every strip becomes as high as it is long
  LASTS = SQUARE + 1.95, // A large piece lasts. ...
  STRIPS = after(LASTS, 0.2), // they are strips again,
  LID = STRIPS + 1.1, // and under their covers, with a second number
  SECOND = LID + 1.65, // A second number ... tells how many ...
  FIELD = after(SECOND, 0.2), // the camera goes to the 160
  OPENS = FIELD + 1.8, // 160 real sentences. ...
  ZIP = after(OPENS, 0.1),
  CLOSED = ZIP + 2.4, // With a second number ...
  END = +(CLOSED + 2.1).toFixed(1);
export const T = { LAID, WORD, NEAR, MANY, BACK, SWEEP, COVER, GETS, TWO, SAME, OPEN, SHARED, DIAL, TRY, PULL, PULLED, WHICH, HOME, TIMES, SQUARE, LASTS, STRIPS, LID, SECOND, FIELD, OPENS, ZIP, CLOSED, END };
const REAL = 1.2, // the setting of the 160
  THERE = 2.1; // your turn: the camera is there
/** Words come and go in a fifth of a second. */
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));
const kept = new Map(),
  once = (key, make) => kept.get(key) ?? (kept.set(key, make()), kept.get(key));

/* ---------- what a hand can pull along a line ---------- */
const GIVE = 0.035; // so far it gives when it is held fast
/** From 0 to 1. It has weight: let go, it goes on and is slowed by friction; sent, it is pushed there. */
class Knob {
  constructor(x) {
    Object.assign(this, { x, to: x, v: 0, held: null, fly: null, give: 0, pull: 0 });
  }
  get rests() {
    return !this.held && !this.fly && this.x === this.to && this.give === 0;
  }
  take(u, ms) {
    this.held = { off: Math.abs(u - this.x) < 0.12 ? this.x - u : 0, way: [[ms, this.x]] };
    this.fly = null;
    this.drag(u, ms);
  }
  drag(u, ms) {
    this.x = this.to = clamp(u + this.held.off);
    this.held.way.push([ms, this.x]);
  }
  drop(ms) {
    const { way } = this.held,
      old = way.find(([t]) => ms - t < 100),
      s = old ? (ms - old[0]) / 1000 : 0,
      v = s > 0.012 ? (this.x - old[1]) / s : 0;
    this.held = null;
    if (Math.abs(v) < 0.1) return;
    const go = coast({ x: this.x, v, stop: 4, a: 0, b: 1 });
    this.to = go.to;
    this.fly = { t: 0, T: go.T, at: go.at };
  }
  send(to) {
    const move = stone({ x: this.x, to: (this.to = clamp(to)), stop: 3.2, force: 11 });
    this.fly = move.T ? { t: 0, T: move.T, at: move.at } : null;
  }
  /** It is held fast: the hand moves it only as far as paper gives. */
  strain(u) {
    this.pull = u - this.held.from;
    this.give = GIVE * Math.tanh(this.pull / 0.12);
  }
  tick(dt) {
    if (this.held) return false;
    if (this.fly) {
      this.fly.t += dt;
      this.x = clamp(this.fly.at(this.fly.t));
      if (this.fly.t >= this.fly.T) {
        this.fly = null;
        this.x = this.to;
      }
      return true;
    }
    if (this.give) {
      [this.give, this.v] = spring([this.give, this.v], 0, dt, 5, 0.7);
      return true;
    }
    return false;
  }
}

export class Notes {
  /** gaps: the 160 sentences (Gap); first: the one of the film */
  constructor(gaps, first) {
    const g = (this.gap = gaps[first]),
      p = [...g.shares(DARING)];
    Object.assign(this, { gaps, first });
    this.all = p; // 48 words and what is left
    this.note = new Note(p.slice(0, K), g.rest(DARING));
    this.ends = [this.note.h, this.note.least]; // the two AIs: as few words as the note allows, and all of them
    this.real = this.note.where(g.rest(CAREFUL)); // the AI itself
    // the 160, by what is true, and what one number and two leave open
    this.lines160 = gaps
      .map((g) => ({ true: g.rest(REAL), one: g.allows(REAL, false), two: g.allows(REAL, true) }))
      .sort((a, z) => a.true - z.true);
    const mean = (k) => this.lines160.reduce((s, o) => s + o[k][1] - o[k][0], 0) / gaps.length;
    this.open = [mean('one'), mean('two')];
    this.length = END;
    this.chapters = [
      { name: 'A note', at: 0, still: TWO - 0.05 },
      { name: 'Two large AIs', at: TWO, still: HOME - 0.05 },
      { name: 'Why', at: HOME, still: STRIPS - 0.05 },
      { name: 'Two numbers', at: STRIPS, still: FIELD - 0.05 },
      { name: '160 sentences', at: FIELD, still: END - 0.35 },
      { name: 'Your turn', at: END },
    ];
    this.tries = [{ at: TRY, done: () => this.pulled > 0.7 }];
    this.lines = [
      [WORD, NEAR + 0.6, 'A large AI gives every next word a chance.'],
      [MANY, BACK + 0.6, 'There are 150,000 words.<br>Nobody can store them all.'],
      [GETS, TWO + 0.6, 'The AI on your phone learns from a note:<br>four words, one number for all others.'],
      [SAME, OPEN + 0.5, 'Two large AIs can leave the same note.'],
      [SHARED, DIAL + 0.6, 'In one, ten more words share the red strip.<br>In the other, 150,000.'],
      [WHICH, HOME + 0.6, 'The note was the same.<br>The small AI cannot know which is right.'],
      [TIMES, SQUARE + 0.6, 'Careful means: every chance times itself.'],
      [LASTS, STRIPS + 0.6, 'Ten large pieces stay large.<br>150,000 hairs are almost nothing.'],
      [SECOND, FIELD + 0.6, 'A second number, taken at careful,<br>tells how many words share the red strip.'],
      [OPENS, ZIP + 0.6, '160 real sentences. Red shows<br>what one number leaves open.'],
      [CLOSED, END, `A second number shrinks the doubt<br>from ${b(hundred(this.open[0]))} to ${b(hundred(this.open[1]))} in 100.`],
    ];
    this.shift = 0;
    this.rest();
    this.frame(1440, 900);
  }

  /* ---------- the place ---------- */
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      [, , fw] = free,
      spare = tall ? 38 : 0, // on a phone a sentence may take four lines
      fh = free[3] - spare;
    // everything in pixels first; a row is as long as the window allows. On a phone the rows stand upright, side by side
    const label = tall ? 30 : 48,
      foot = tall ? 40 : 0,
      dial = tall ? 62 : 88,
      long = tall ? Math.min(fh - label - foot - dial, 520) : fw,
      z = (this.z = long / L), // pixels to a unit
      k = (this.k = 1 / z), // and units to a pixel
      wide = tall ? Math.min(128, fw * 0.36) : clamp((fh - 2 * label - dial - 34) / 2, 70, 150),
      two = tall ? wide + 46 : wide + label + 26;
    this.H = wide * k;
    this.rows = [-two / 2, two / 2].map((v) => v * k);
    this.type = (tall ? 17 : fh < 500 ? 22 : 27) * k;
    this.less = (tall ? 15 : fh < 500 ? 18 : 21) * k;
    // the middle of the pair with its labels and the dial
    const top = tall ? -long / 2 - label : -two / 2 - wide / 2 - label,
      bottom = tall ? long / 2 + foot + dial : two / 2 + wide / 2 + dial,
      pair = { x: 0, y: ((top + bottom + spare) / 2) * k, zoom: z };
    this.dial = tall ? { x: 0, y: (long / 2 + foot + 34) * k, long: 190 * k } : { x: 0, y: (two / 2 + wide / 2 + 56) * k, long: 440 * k };
    // the sentence on its card, over the first row (on a phone beside it)
    const ch = tall ? 112 : clamp(fh - wide - 110, 130, 216),
      cw = (ch * 4) / 3;
    this.card = tall ? { x: (two / 2) * k, y: (-long / 2 + ch / 2) * k, w: cw * k, h: ch * k } : { x: (-long / 2 + cw / 2) * k, y: this.rows[0] - (wide / 2 + 44 + ch / 2) * k, w: cw * k, h: ch * k };
    const seen = tall ? { ...pair } : { x: 0, y: (this.card.y - this.card.h / 2 + this.rows[0] + this.H / 2) / 2, zoom: z * 0.93, pitch: 15, yaw: 0, blur: 0 };
    // where the pieces become too thin to be told apart
    const thin = this.point(0, 0.5 * L),
      near = tall ? { x: thin[0] + 10 * k, y: thin[1] - 30 * k, zoom: z * 2.2, pitch: 26, yaw: 0, blur: 12 } : { x: thin[0] + 30, y: thin[1] - 10, zoom: z * 2.5, pitch: 40, yaw: -9, blur: 26 };
    // the 160
    const lines = tall ? 2 : 1,
      n = this.gaps.length / lines,
      fall = tall ? (fh - 30 - 40) / 2 : fh - 76;
    this.field = { x: 0, y: pair.y + 1.25 * h * k, lines, n, step: (fw * k) / n, high: fall * k, gap: 40 * k, wide: fw * k };
    const F = this.field;
    F.tops = Array.from({ length: lines }, (_, r) => F.y + (r - lines / 2) * (F.high + F.gap) + F.gap / 2);
    const field = { x: 0, y: F.y + (spare / 2) * k, zoom: z };
    this.shots = [[0, seen], [NEAR, seen], [NEAR + 1.7, near], [BACK, near], [BACK + 1.5, pair], [FIELD, pair], [FIELD + 1.75, field]];
    // your turn
    const turn = (this.turn = turnPart(w, h)),
      [, , bw, bh] = turn.box,
      y0 = F.y + 1.4 * h * k;
    const Y = (this.mine = {});
    if (tall) {
      Y.long = bh - 28 - 34 - 118;
      Y.z = Y.long / L;
      const q = 1 / Y.z;
      Object.assign(Y, { k: q, rows: [-bw / 2 + 48, 62].map((v) => v * q), H: [84 * q, 190 * q], mid: y0, top: -Y.long / 2 - 28, bottom: Y.long / 2 + 34 + 118 });
      const track = (k) => ({ x: 0, y: y0 + (Y.long / 2 + 34 + 30 + 54 * k) * q, long: 170 * q });
      Y.dials = [track(0), track(1)];
      Y.type = [13 * q, 17 * q];
    } else {
      Y.long = bw;
      Y.z = bw / L;
      const q = 1 / Y.z,
        big = clamp(bh - 40 - 50 - 62 - 110, 90, 170),
        all = 40 + 50 + 62 + big + 110,
        from = -all / 2;
      Object.assign(Y, { k: q, H: [50 * q, big * q], rows: [y0 + (from + 40 + 25) * q, y0 + (from + 40 + 50 + 62 + big / 2) * q], mid: y0, top: from, bottom: all / 2 });
      const y = y0 + (from + 40 + 50 + 62 + big + 56) * q;
      Y.dials = [{ x: -330, y, long: 540 }, { x: 330, y, long: 540 }];
      Y.type = [19 * q, 27 * q];
    }
    Y.two = turn.two * Y.k;
    Y.less = turn.less * Y.k;
    const last = settle(turn, free, tall ? bw * Y.k : L, (Y.bottom - Y.top) * Y.k, { x: 0, y: y0 + ((Y.top + Y.bottom) / 2) * Y.k });
    last.zoom = Y.z;
    this.last = settle({ box: turn.box }, free, turn.box[2] * Y.k, turn.box[3] * Y.k, { x: 0, y: y0 + ((Y.top + Y.bottom) / 2) * Y.k });
    this.back = [[0, field], [0.5, field], [THERE, this.last]];
    return free;
  }
  /** The place on the floor of a point of row r: s along it (0 to L), c across it from its middle (over 0: towards the hand). */
  point(r, s, c = 0) {
    return this.tall ? [this.rows[r] - c, s - L / 2 + this.shift] : [s - L / 2, this.rows[r] + c];
  }
  /** A strip that lies in row r from s on. high: how wide it is; it stands on the lower edge of the row (on a phone: on the left one). */
  strip(r, s, len, high, o = {}) {
    const { off = 0, side = 0, turn = 0, ...more } = o,
      c = this.H / 2 - high / 2 + off,
      [x, y] = this.point(r, s + side, c);
    return { x, y, spin: (this.tall ? Math.PI / 2 : 0) + turn, len: Math.max(0, len), wid: high, ...more };
  }
  wide(s) {
    return this.measure?.(s) ?? 0.5 * s.length;
  }
  /** How wide the widest of the other words is, for its size. */
  get widest() {
    return Math.max(...OTHERS.map((s) => this.wide(s)));
  }
  /** A word on a strip, and under it (on a phone beside it) its chance. */
  label(r, s, len, high, text, { off = 0, number, colour = 'ink', alpha = 1, side = 0, type = this.type, least = 0.45 } = {}) {
    const [x, y] = this.point(r, s + side + len / 2, this.H / 2 - high / 2 + off),
      room = this.tall ? [high * 0.84, len * 0.74] : [len * 0.86, high * 0.62],
      both = this.tall && number !== undefined,
      size = Math.min(type, room[1], (both ? 0.7 : 1) * (room[0] / this.wide(text))),
      seen = alpha * clamp((size / type - least) / 0.04) * (this.tall ? clamp((high / this.H - 0.75) / 0.15) : 1); // on a phone a square has no room for words
    if (seen <= 0) return [];
    if (number === undefined) return [{ s: text, x, y: y + 0.31 * size, size, align: 0.5, colour, alpha: seen }];
    const small = Math.min(this.less, size * 0.9);
    return this.tall
      ? [{ s: text, x: x - high * 0.42, y: y + 0.31 * size, size, colour, alpha: seen }, { s: number, x: x + high * 0.42, y: y + 0.31 * size, size: small, align: 1, colour, alpha: seen }]
      : [{ s: text, x, y: y + 0.04 * size, size, align: 0.5, colour, alpha: seen }, { s: number, x, y: y + 0.1 * size + 1.05 * small, size: small, align: 0.5, colour, alpha: seen * clamp((high / this.H - 0.75) / 0.15) }];
  }

  /* ---------- the setting ---------- */
  /** Where the dial stands, 0 daring to 1 careful. */
  asked(t) {
    if (t < PULL) return this.hand.try.x;
    if (t < HOME) return Math.max(dolly((t - PULL) / (PULLED - PULL)), this.hand.try.x);
    return 1 - dolly((t - HOME) / 1.05);
  }
  static setting(u) {
    return mix(DARING, CAREFUL, u);
  }

  /* ---------- the picture ---------- */
  at(t, { idle = 0, calm = false, trying = null } = {}) {
    const yours = t >= END,
      since = (this.since = yours ? (calm ? Infinity : idle) : -1),
      strips = [];
    if (yours) {
      if (since < THERE) this.all160(strips, END);
      this.instrument(strips);
    } else if (t < FIELD + 1.75) {
      if (t < NEAR + 1.7) this.sentence(strips);
      if (t < COVER) this.whole(strips, t);
      if (t >= COVER) this.pair(strips, t);
      if (t > FIELD) this.all160(strips, t);
    } else this.all160(strips, t);
    return {
      cam: shot(yours ? this.back : this.shots, yours ? Math.min(since, 99) : t),
      strips,
      say: yours ? { text: this.say(), alpha: word(since, THERE), key: `${this.touched} ${this.say()}`, loud: undefined } : trying === null ? saying(this.lines, t) : { text: this.asks(), alpha: word(idle, 0.1) || +this.moved, key: this.moved ? 'moved' : 'try' },
      more: this.tall && !yours ? { top: 64, soft: 26 } : null, // nothing comes under the names at the top
      live: yours && since < THERE + 0.3,
    };
  }
  /** The sentence without its last word, on a card. */
  sentence(out) {
    const { x, y, w, h } = this.card,
      size = Math.min(0.19 * h, w / 6.4),
      rows = ['She called', 'her mother', 'every …'];
    out.push({ s: [{ x: x - w / 2, y, len: w, wid: h }], w: rows.map((s, i) => ({ s, x: x - w / 2 + 0.6 * size, y: y + (i - 0.68) * 1.24 * size, size })) });
  }
  /** All that a large AI can say next: 48 strips, each as long as its chance, and all others, thin as hairs. */
  whole(out, t) {
    const { all, tall, H } = this,
      s = [],
      w = [],
      side = tall ? 1 : 1,
      far = (tall ? 260 : 620) * (tall ? this.k : 1);
    let at = 0;
    all.forEach((p, i) => {
      const len = p * L,
        rest = i === all.length - 1,
        // laid down one after the other, the small ones by the handful
        start = LAID + (i < 4 ? 0.17 * i : 0.6 + 0.018 * (i - 4) + 0.05 * chance(i)),
        go = once(`push${(far * this.z).toFixed(1)}`, () => pushed({ to: [0, far * this.z] })),
        u = t - start,
        away = SWEEP + (i < 4 ? 99 : 0.16 * chance(i, 3) + 0.0018 * (all.length - i)),
        // the strips come from the visitor's side; the silk in one piece
        off = far - go.at(u).y * this.k + (t > away ? drawn([0, far * 1.2], 0.34).at(t - away).y : 0),
        turn = 0.05 * (chance(i, 5) - 0.5) * clamp(off / 200) + 0.006 * (chance(i, 2) - 0.5) * +(i < 9);
      if (u > 0 && off < far * 1.15) {
        const crack = Math.min(2.2, 0.1 * len);
        s.push(this.strip(0, at + crack / 2, len - crack, H, { off: off * side, turn, ...(rest ? { cut: len / (HIDDEN - 44) } : {}) }));
        if (i < 16) w.push(...this.label(0, at, len, H, this.gap.w[i], { off: off * side, number: i < 7 ? hundred(p) : undefined, least: 0.4 }));
      }
      at += len;
    });
    out.push({ s, w });
    if (t > BACK) this.title(out, 0, 'She called her mother every …', word(t, BACK + 0.9));
  }
  /** What stands over a row: who it is, and at its end in red what the others are worth now. */
  title(out, r, text, alpha, number, strong = 1, big = this.tall ? 19 : 32) {
    const { k, tall } = this,
      gap = 15 * k,
      [x, y] = this.point(r, 0, tall ? this.H / 2 : -this.H / 2),
      [ex, ey] = this.point(r, L, tall ? 0 : -this.H / 2),
      size = tall ? 16 * k : this.less * 1.08;
    out.push({ s: [], w: [
      ...(text ? [{ s: text, x, y: y - gap, size, alpha }] : []),
      ...(number ? [{ s: number, x: ex, y: tall ? ey + 30 * k : ey - gap, size: big * k, align: tall ? 0.5 : 1, colour: 'red', alpha: strong }] : []),
    ] });
  }
  /** Both rows. */
  pair(out, t) {
    const { note, H, k, tall } = this,
      T = Notes.setting(this.asked(t)),
      sq = glide(t, SQUARE + 0.35, SQUARE + 1.65) * (1 - glide(t, STRIPS, STRIPS + 1)), // so far every strip is as high as it is long
      high = (len) => mix(H, len, sq),
      far = (tall ? 300 : 620) * (tall ? k : 1);
    for (const r of [0, 1]) {
      if (r && t < TWO) break;
      const o = note.at(T, this.ends[r]),
        s = [],
        w = [],
        come = (i) => (r ? far - once(`push${(far * this.z).toFixed(1)}`, () => pushed({ to: [0, far * this.z] })).at(t - TWO - 0.09 * i).y * k : 0) * (tall && r ? -1 : 1);
      let at = 0;
      o.four.forEach((p, i) => {
        const len = p * L,
          off = come(i);
        s.push(this.strip(r, at + 1, len - 2, high(len), { off, turn: 0.006 * (chance(i, 2 + r) - 0.5) }));
        w.push(...this.label(r, at, len, high(len), this.gap.w[i], { off, number: hundred(p) }));
        at += len;
      });
      const start = at,
        len = L - at;
      // what is under the red strip
      if (t > OPEN && t < LID + 0.35 * r + 1.15) {
        const piece = o.piece * L,
          many = o.n * piece,
          wid = r ? Math.max(high(piece), 1.1 * k) : high(piece);
        s.push(this.strip(r, at, many, wid, { colour: 'red', cut: piece, thick: r && sq > 0.9 ? 0 : 1.8 }));
        const crack = Math.min(3, 0.085 * piece);
        if (o.last) s.push(this.strip(r, at + many + crack / 2, o.last * L - crack / 2, high(o.last * L), { colour: 'red' }));
        if (!r) for (let i = 0; i < o.n; i++) w.push(...this.label(r, at + i * piece, piece, high(piece), OTHERS[i], { colour: 'white', type: Math.min(this.less * 0.86, (tall ? (0.8 * H) / this.widest : (0.84 * piece) / this.widest)), least: 0.4 }));
      }
      out.push({ s, w });
      this.cover(out, r, start, len, t, come(4));
      const now = `${hundred(o.red)} in 100`;
      this.title(out, r, t < TWO + 0.25 ? 'She called her mother every …' : r ? (tall ? 'Another AI' : 'Another large AI') : tall ? 'One large AI' : 'One large AI', t < TWO + 0.25 ? word(t, 0, TWO + 0.2) : word(t, TWO + 0.5) * (note.p[0] * L > H + 6 * k ? 1 - clamp(6 * sq) : 1), now, word(t, OPEN + 1.2, SQUARE + 0.2));
      // the two numbers say among how many words the rest is shared
      if (t > LID) this.title(out, r, '', 0, tall ? ['10 words', '150,000 words'][r] : ['shared by about 10 words', 'shared by about 150,000 words'][r], word(t, LID + 1.4), tall ? 17 : 27);
      this.times(out, r, start, o, t);
    }
    this.knob(out, t);
  }
  /** The red strip with its number: laid down from one end to the other, peeled off again, and laid once more with the second number. */
  cover(out, r, s, len, t, off) {
    const { H, k, tall, note } = this,
      late = 0.35 * r,
      way = H * 1.4 + 400 * (tall ? k * 0.6 : 1),
      lay = (a) => {
        const u = t - a;
        if (u < 0) return null;
        const c = dolly((u - 0.3) / 0.85);
        return { off: way * (1 - reach(u, 0.5, 0)) * (tall && r ? -1 : 1), touch: mix(0.04, 1, c) * len, up: 0.42 * (1 - c * c), round: 420 };
      };
    let o,
      two = false;
    if (t < OPEN + late) o = r ? { off } : lay(COVER);
    else if (t < OPEN + late + 1.15) {
      const u = (t - OPEN - late) / 1.1,
        c = u * u * (1.6 - 0.6 * u);
      o = { peel: c, off: 0 };
    } else if (t > LID + late) {
      o = lay(LID + late);
      two = true;
    }
    if (!o) return;
    const g = { s: [], w: [] };
    if (o.peel !== undefined) {
      // it is lifted at the first word and rolls over to the other end, and off the table
      const c = o.peel,
        [x, y] = this.point(r, s + len + 900 * c ** 4, 0);
      g.s.push({ x, y, spin: tall ? -Math.PI / 2 : Math.PI, len, wid: H, colour: 'red', touch: len * (1 - c) - 1, up: Math.min(2.5, 6 * c), round: 46 * (tall ? 1.4 : 1) });
    } else g.s.push(this.strip(r, s + 1, len - 1, H, { off: o.off, touch: o.touch, up: o.up, round: o.round, colour: 'red' }));
    const shown = o.peel !== undefined ? clamp(1 - o.peel * 14) : o.touch === undefined ? 1 : clamp((o.touch / len - 0.42) / 0.05),
      text = (v, name, at, n) => {
        const size = (tall ? 30 : 46) * k,
          [x, y] = this.point(r, s + at, o.off ?? 0);
        const small = (tall ? 15 : 21) * k;
        if (tall) g.w.push({ s: v, x, y: y + 0.3 * size, size, align: 0.5, colour: 'white', alpha: shown }, { s: name, x, y: y + 0.3 * size + 1.3 * small, size: small, align: 0.5, colour: 'white', alpha: shown });
        else g.w.push({ s: v, x, y: y + 0.31 * size, size, colour: 'white', alpha: shown }, { s: name, x: x + (this.wide(v) + 0.22) * size, y: y + 0.31 * size, size: small, colour: 'white', alpha: shown });
      };
    if (two) {
      text(hundred(note.m), 'at daring', tall ? len * 0.2 : 26 * k);
      text(exact(note.at(CAREFUL, this.ends[r]).red), 'at careful', tall ? len * 0.46 : 26 * k + len * 0.34);
    } else text(hundred(note.m), 'all other words', tall ? len * 0.2 : 26 * k);
    out.push(g);
  }
  /** Chance times itself, on the thing it is said of. */
  times(out, r, s, o, t) {
    const { k, H, tall } = this,
      alpha = word(t, SQUARE + 1.7, STRIPS + 0.2);
    if (!alpha) return;
    const a = [this.note.h.toFixed(3), '0.000004'][r],
      z = ['0.004', '0.00000000002'][r],
      piece = o.piece * L,
      c = H / 2 - (r ? 0 : piece) - 16 * k,
      [x, y] = this.point(r, s + 4, c);
    out.push({ s: [], w: tall ? [{ s: `${a} × ${a}`, x, y: y + 26 * k, size: 12.5 * k, colour: 'red', alpha }, { s: `= ${z}`, x, y: y + 46 * k, size: 12.5 * k, colour: 'red', alpha }] : [{ s: `${a} × ${a} = ${z}`, x, y, size: 27 * k, colour: 'red', alpha }] });
  }
  /** The line with the knob: daring at one end, careful at the other. */
  knob(out, t) {
    if (t < DIAL || t > FIELD + 1.7) return;
    const { dial, k } = this,
      go = once(`dial${(900 * k).toFixed(2)}`, () => stone({ x: 900 * k, to: 0, stop: 2600 * k, force: 7000 * k })).at(t - DIAL),
      gone = drawn([1000 * k, 0], 0.45).at(t - SQUARE).x;
    if (gone < 990 * k) this.track(out, { ...dial, x: dial.x + go + gone }, this.asked(t), ['daring', 'careful'], this.less, k, 1);
  }
  track(out, { x, y, long }, u, [a, z], size, k, alpha, give = 0, below = false) {
    const D = (this.tall ? 34 : 36) * k,
      from = x - long / 2;
    out.push({
      s: [{ x: from, y, len: long, wid: 2.4 * k, colour: 'line', thick: 0, shade: 0, alpha }, { x: from + (u + give) * long - D / 2, y, len: D, wid: D, colour: 'blue', ends: 1, thick: 5 * k, alpha }],
      w: below
        ? [{ s: a, x: from, y: y + 44 * k, size, colour: 'ink', alpha }, { s: z, x: from + long, y: y + 44 * k, size, align: 1, colour: 'ink', alpha }]
        : [{ s: a, x: from - 28 * k, y: y + 0.3 * size, size, align: 1, alpha }, { s: z, x: from + long + 28 * k, y: y + 0.3 * size, size, alpha }],
    });
  }
  /** The 160 sentences: each red line is what the note leaves open, from the least to the most, the dark mark is what is true. */
  all160(out, t) {
    const F = this.field,
      { k, tall } = this,
      s = [],
      marks = [];
    this.lines160.forEach((o, i) => {
      const row = Math.floor(i / F.n),
        x = -F.wide / 2 + ((i % F.n) + 0.5) * F.step,
        y = F.tops[row] + F.high,
        u = reach(t - ZIP - (0.0105 * i + 0.06 * chance(i)), 0.62, 0.03),
        lo = mix(o.one[0], o.two[0], u),
        hi = mix(o.one[1], o.two[1], u),
        wid = F.step * (tall ? 0.66 : 0.62);
      s.push({ x, y: y - lo * F.high, spin: -Math.PI / 2 + 0.004 * (chance(i, 4) - 0.5), len: (hi - lo) * F.high, wid, colour: 'red', thick: 1 });
      const m = Math.max(2.2 * k, 2);
      marks.push({ x: x - F.step * 0.42, y: y - o.true * F.high, len: F.step * 0.84, wid: m, colour: 'ink', thick: 0, shade: 0 });
    });
    out.push({ s }, { s: marks });
    const size = this.less;
    out.push({ s: [], w: [
      { s: 'Each line is one sentence. Dark is what is true.', x: -F.wide / 2, y: F.tops[0] - 14 * k, size, alpha: 1 },
    ] });
  }

  /* ---------- the try ---------- */
  asks() {
    if (!this.moved) return 'Now make both AIs more careful.<br>Pull the blue knob to the right.';
    const [a, z] = this.ends.map((s) => hundred(this.note.at(Notes.setting(this.hand.try.x), s).red));
    return `Other words: ${b(a)} in 100 in one AI,<br>and ${b(z)} in the other.`;
  }
  drop() {
    const { try: q } = this.hand;
    q.held = q.fly = null;
    q.to = q.x;
  }

  /* ---------- your turn ---------- */
  rest() {
    this.hand = { try: new Knob(0), many: new Knob(this.real), set: new Knob(0.5), two: false, second: 0, on: null };
    this.touched = this.moved = false;
    this.pulled = 0;
  }
  get now() {
    const { many, set, two, second } = this.hand,
      T = Notes.setting(set.x),
      size = this.note.size(many.x),
      o = two && many.give ? this.note.mixed(T, second, Math.min(1, Math.abs(many.give) / (0.9 * GIVE))) : this.note.at(T, size);
    return { T, ...o, allows: this.note.allows(T, two ? second : undefined) };
  }
  instrument(out) {
    const { mine: Y, note, tall, hand } = this,
      { k } = Y,
      now = this.now,
      ink = word(this.since, THERE);
    const was = [this.rows, this.H, this.k, this.type, this.less];
    // the note, always the same, and what comes now
    const draw = (r, o, words) => {
      Object.assign(this, { rows: tall ? Y.rows : Y.rows, H: Y.H[r], k, type: Y.type[r], less: r ? Y.less * 1.3 : Y.type[0] * 0.95 });
      const s = [],
        w = [];
      let at = 0;
      o.four.forEach((p, i) => {
        const len = p * L;
        s.push(this.strip(r, at + 1, len - 2, this.H, {}));
        w.push(...this.label(r, at, len, this.H, r ? this.gap.w[i] : tall ? this.gap.w[i] : `${this.gap.w[i]} ${hundred(p)}`, { number: r ? hundred(p) : undefined }));
        at += len;
      });
      words(s, w, at);
      out.push({ s, w });
    };
    const mid = Y.mid;
    this.shift = tall ? mid : 0;
    draw(0, note.at(DARING, note.h), (s, w, at) => {
      s.push(this.strip(0, at + 1, L - at - 1, this.H, { colour: 'red' }));
      const [x, y] = this.point(0, at + (tall ? (L - at) * 0.22 : 20 * k), 0),
        [x2, y2] = this.point(0, at + (L - at) * (tall ? 0.62 : 0.5), 0),
        second = exact(hand.second),
        put = (v, name, x, y) =>
          tall
            ? w.push({ s: v, x, y, size: 26 * k, align: 0.5, colour: 'white' }, { s: name, x, y: y + 18 * k, size: 13 * k, align: 0.5, colour: 'white' })
            : w.push({ s: v, x, y: y + 9 * k, size: 28 * k, colour: 'white' }, { s: name, x: x + (this.wide(v) + 0.3) * 28 * k, y: y + 9 * k, size: 18 * k, colour: 'white' });
      put(hundred(note.m), tall ? 'at daring' : 'all other words, at daring', x, y);
      if (hand.two) put(second, 'at careful', x2, y2);
    });
    draw(1, now, (s, w, at) => {
      const piece = now.piece * L;
      s.push(this.strip(1, at, now.n * piece, this.H, { colour: 'red', cut: piece }));
      const crack = Math.min(3, 0.085 * piece);
      if (now.last * L > crack) s.push(this.strip(1, at + now.n * piece + crack / 2, now.last * L - crack / 2, this.H, { colour: 'red' }));
      const done = at + now.n * piece + now.last * L;
      if (now.hairs * L > crack) s.push(this.strip(1, done + crack / 2, L - done - crack / 2, this.H, { colour: 'red', cut: now.hair * L }));
    });
    [this.rows, this.H, this.k, this.type, this.less] = was;
    this.shift = 0;
    // the words around them
    const two = Y.two,
      w = [],
      top = (r) => (tall ? mid - (Y.long / 2 + 12) * k : Y.rows[r] - Y.H[r] / 2 - 14 * k),
      left = (r) => (tall ? Y.rows[r] - Y.H[r] / 2 : -L / 2);
    w.push({ s: tall ? 'The note' : 'The note', x: left(0), y: top(0), size: two });
    w.push({ s: tall ? 'The large AI' : 'The large AI, as set below', x: left(1), y: top(1), size: two });
    const big = `${hundred(now.red)} in 100`;
    w.push(tall ? { s: big, x: Y.rows[1], y: mid + (Y.long / 2 + 28) * k, size: 22 * k, align: 0.5, colour: 'red' } : { s: big, x: L / 2, y: top(1), size: 32 * k, align: 1, colour: 'red' });
    const act = hand.two ? (tall ? 'Take it off' : 'Take the second number away') : tall ? 'Add a number' : 'Add a second number';
    this.press = tall ? { s: act, x: Y.rows[0], y: mid + (Y.long / 2 + 26) * k, size: Y.less * 1.08, align: 0.5 } : { s: act, x: L / 2, y: top(0), size: two, align: 1 };
    w.push({ ...this.press, colour: 'blue' });
    out.push({ s: [], w: w.map((o) => ({ ...o, alpha: 1 })) });
    // how far the end of the red strip could lie, and the note would be the same
    const [lo, hi] = now.allows,
      edge = (tall ? (v) => ({ x: Y.rows[1] - Y.H[1] / 2 - 9 * k, y: mid + (0.5 - v) * L, spin: Math.PI / 2 }) : (v) => ({ x: (0.5 - v) * L, y: Y.rows[1] + Y.H[1] / 2 + 11 * k }))(hi);
    if (this.touched) out.push({ s: [{ ...edge, len: Math.max((hi - lo) * L, 3 * k), wid: 4 * k, colour: 'blue', thick: 0, shade: 0, ends: 0 }] });
    this.track(out, Y.dials[0], hand.many.x, tall ? ['few', 'many'] : ['10 words share the red strip', '150,000 words'], tall ? Y.two * 0.94 : Y.less * 1.2, k, 1, hand.many.give, !tall);
    this.track(out, Y.dials[1], hand.set.x, ['daring', 'careful'], tall ? Y.two * 0.94 : Y.less * 1.2, k, 1, 0, !tall);
  }
  say() {
    const { hand, touched } = this;
    if (!touched) return 'Change how many words share the red strip.<br>Does the note change?';
    const { T, red, allows } = this.now,
      [lo, hi] = allows.map(hundred).map((v) => v.replace('under 1', '0')),
      one = (n) => (n === '1' ? 'time' : 'times');
    if (hand.two) {
      const [was, is] = [this.note.allows(T), allows].map(([a, z]) => hundred(z - a));
      if (is === '0' || is === 'under 1') return `Two numbers fit only one red strip here:<br>other words come ${b(hundred(red))} ${one(hundred(red))} in 100.`;
      return `The second number holds the red strip.<br>${b(is)} in 100 ${is === '1' ? 'stays' : 'stay'} open, before it was ${b(was)}.`;
    }
    if (hi === lo) return `Here the note was taken, so it is right:<br>other words come ${b(lo)} times in 100.`;
    return `The note still fits at ${b(hundred(red))} in 100.<br>It fits all along the blue line, ${b(lo)} to ${b(hi)}.`;
  }
  tell() {
    const { red, words } = this.now;
    return `${this.say().replace(/<br>/g, ' ').replace(/<\/?b>/g, '')} ${words} words share the red strip, now ${hundred(red)} in 100.`;
  }
  /** The second number is written on the note, as the red strip is now at careful; or taken away. */
  other() {
    const h = this.hand;
    this.touched = true;
    h.two = !h.two;
    h.many.to = h.many.x;
    h.many.fly = null;
    if (h.two) h.second = this.note.at(CAREFUL, this.note.size(h.many.x)).red;
    this.told?.();
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (this.touched) this.rest();
      if (t < TRY - 0.01 || t > HOME) {
        if (this.moved) this.rest();
        return false;
      }
      const live = h.try.tick(dt);
      this.pulled = h.try.x > 0.985 && h.try.rests ? this.pulled + dt : 0;
      return live || this.moved;
    }
    const live = [h.many.tick(dt), h.set.tick(dt)].some(Boolean);
    if (live && h.many.rests && h.set.rests) this.told?.();
    return live;
  }
  /** What is under the hand. */
  on(e, lens, t) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      near = ({ x: a, y: c, long }, k) => Math.abs(y - c) < 30 * k && Math.abs(x - a) < long / 2 + 26 * k;
    if (t < END) return near(this.dial, this.k) ? 'try' : '';
    const { mine: Y, press } = this;
    if (near(Y.dials[0], Y.k)) return 'many';
    if (near(Y.dials[1], Y.k)) return 'set';
    if (press) {
      const wide = this.wide(press.s) * press.size,
        from = press.x - press.align * wide;
      if (x > from - 12 * Y.k && x < from + wide + 12 * Y.k && y > press.y - press.size * 1.3 && y < press.y + press.size * 0.7) return 'press';
    }
    // the red strip itself can be pulled, too
    const from = this.now.four.reduce((a, v) => a + v, 0) * L - L / 2,
      [along, across] = this.tall ? [y - Y.mid, x] : [x, y];
    if (along > from && along < L / 2 && Math.abs(across - Y.rows[1]) < Y.H[1] / 2) return 'red';
    return '';
  }
  /** t is TRY while the film waits for the hand. */
  asking(t) {
    return t >= END || Math.abs(t - TRY) < 1e-3;
  }
  hover(e, lens, t) {
    if (!this.asking(t)) return '';
    const on = this.on(e, lens, t);
    return on === 'press' ? 'pointer' : on === 'red' ? 'grab' : on ? 'ew-resize' : '';
  }
  value(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      { on } = this.hand;
    if (on === 'red') return ((this.tall ? y : x) - this.hand.from) / -(this.tall ? 0.9 : 0.6) / L + this.hand.was;
    const d = on === 'try' ? this.dial : this.mine.dials[on === 'many' ? 0 : 1];
    return (x - d.x) / d.long + 0.5;
  }
  down(e, lens, t) {
    if (!this.asking(t)) return false;
    const h = this.hand,
      on = this.on(e, lens, t);
    if (!on || on === 'press') return false;
    h.on = on;
    if (on === 'red') {
      const [x, y] = lens.touch(e.clientX, e.clientY);
      h.from = this.tall ? y : x;
      h.was = h.many.x;
    }
    const q = this.knobbed;
    if (on === 'try') this.moved = true;
    else this.touched = true;
    if (h.two && q === h.many) {
      q.held = { from: this.value(e, lens) };
      return true;
    }
    q.take(this.value(e, lens), e.timeStamp);
    return true;
  }
  get knobbed() {
    const { on, many, set, try: q } = this.hand;
    return on === 'try' ? q : on === 'set' ? set : many;
  }
  move(e, lens) {
    const q = this.knobbed;
    if (q.held.way) q.drag(this.value(e, lens), e.timeStamp);
    else q.strain(this.value(e, lens));
  }
  up(e) {
    const q = this.knobbed;
    if (q.held?.way) q.drop(e?.timeStamp ?? q.held.way.at(-1)[0]);
    else q.held = null;
    if (q.rests) this.told?.();
  }
  tap(e, lens, t) {
    if (t < END) return false;
    if (this.on(e, lens, t) === 'press') this.other();
    return true;
  }
  key(e, t) {
    const h = this.hand;
    if (t < END) {
      const d = { ArrowUp: 0.25, ArrowDown: -0.25 }[e.key];
      if (!d || !this.asking(t)) return false;
      this.moved = true;
      h.try.send(h.try.to + d);
      return true;
    }
    const many = { ArrowUp: 0.1, ArrowDown: -0.1 }[e.key],
      set = { c: 0.2, d: -0.2 }[e.key];
    if (!many && !set) return false;
    this.touched = true;
    if (set) h.set.send(h.set.to + set);
    else if (h.two) h.many.give = many / 4;
    else h.many.send(h.many.to + many);
    return true;
  }
  /** The card of the home sheet lands here: the sentence. */
  get door() {
    const { x, y, w } = this.card;
    return { x, y, w };
  }
}
