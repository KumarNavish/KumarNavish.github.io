/* The film of the note, as a pure function of time. A row of paper strips is all that a large chatbot can say next: every word has one strip, exactly as long
 * as its chance, and all together are always equally long. The chatbot picks a word as a stone falls on the row. Four words are kept; all the others together,
 * the rest, are one red strip with one number. What a careful setting makes of the rest depends on how many words share it, and that the number does not tell.
 * Two rows show the two ends of what is possible (the sharp bounds of maths.mjs). On the phone a blue zone shows what the small chatbot must guess then; a second
 * number, taken at careful, closes it. The 160 real sentences at the end are the same zones, side by side.
 * Setting: daring is where the note is taken. Careful multiplies every chance by itself (a = 2), and then all are shrunk to one row again. This is the same as
 * picking twice, and speaking only if both picks are the same word. */
import { mix } from './stage.mjs';
import { chance, freePart, glide, saying, shot } from './film.mjs';
import { settle, turnPart } from './turn.mjs';
import { coast, dice, dolly, drawn, G, pushed, reach, spring, stone } from './nature.mjs';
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
/** Ten other words that the first chatbot could have in mind: an example. */
const OTHERS = ['weekend', 'Saturday', 'Friday', 'evening', 'morning', 'night', 'Monday', 'Thursday', 'summer', 'year'];

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.4,
  after = (t, more = 0) => +(t + READ + more).toFixed(2),
  TYPED = 1.3, // the chatbot goes on writing its sentence
  WRITES = 2.4, // A chatbot writes one word after another.
  LAID = after(WRITES), // the strips are laid
  WORD = LAID + 1.68, // Every word gets a chance.
  PICK = after(WORD), // a stone falls on one, and this word is written
  NEAR = PICK + 1.09, // the camera goes to where the strips are thin as hairs
  MANY = NEAR + 1.58, // 150,000 words. ...
  BACK = after(MANY),
  PHONE = BACK + 0.65, // a phone comes
  SMALL = PHONE + 0.86, // Large chatbots do not fit on a phone.
  SWEEP = after(SMALL), // all but four are taken away,
  COVER = SWEEP + 0.42, // one red strip is laid down for them, and all is copied to the phone
  GETS = COVER + 1.3, // The note: four words, one number for the rest. The question.
  TWO = after(GETS), // a second chatbot, and the same note
  OPEN = TWO + 1.6, // both red strips are peeled off
  SAME = OPEN + 1.55, // These two leave the same note. But ...
  DIAL = after(SAME),
  MODES = DIAL + 0.88, // Every chatbot has a dial. ...
  TRY = after(MODES), // the visitor's hand,
  PULL = TRY + 0.05, // or the film's own: to careful
  PULLED = PULL + 1.1,
  WHICH = PULLED + 0.08, // Same note, but ...
  HOME = after(WHICH), // back to daring
  ZOOM = HOME + 0.42, // to the rest alone
  LIKE = ZOOM + 1.32, // Careful is like picking twice. ...
  FIRST = after(LIKE), // the first pick falls on a piece, and on a crumb
  AGAIN = FIRST + 0.74, // We picked a word. Now we pick again, 40 times.
  RAIN = after(AGAIN), // second picks fall
  CRUMB = RAIN + 1.79, // A crumb vanishes, because ...
  LEAVE = after(CRUMB), // to the phone of the small chatbot
  ZONE = LEAVE + 1.6, // the blue zone grows as far as the note allows
  GUESS = ZONE + 0.95, // The small chatbot misses ... So it must guess.
  NOTE = after(GUESS), // a second number is written on the note, and the zone closes on it
  SECOND = NOTE + 1.75, // So we note a second number.
  FIELD = after(SECOND), // the phone goes, the zone finds its place among those of the 160 sentences
  ZIP = FIELD + 2.45, // and with the second number all of them close
  CLOSED = ZIP + 1.7, // What must be guessed shrinks from 69 to 15 in 100.
  END = +(CLOSED + 1.82).toFixed(1);
export const T = { TYPED, WRITES, LAID, WORD, PICK, NEAR, MANY, BACK, PHONE, SMALL, SWEEP, COVER, GETS, TWO, OPEN, SAME, DIAL, MODES, TRY, PULL, PULLED, WHICH, HOME, ZOOM, LIKE, FIRST, AGAIN, RAIN, CRUMB, LEAVE, ZONE, GUESS, NOTE, SECOND, FIELD, ZIP, CLOSED, END };
/* The picks. A pick is a place on the row; the longer a strip, the more often it is hit. The first one lies on the fifth of the ten large pieces. The second ones,
 * 40 of them, are spread over the whole row by chance: the same places for both chatbots. */
export const PICKS = 40;
const HIT = 4,
  FALL = 420; // from so high
const throws = (() => {
  const roll = dice(142);
  return Array.from({ length: PICKS }, (_, i) => ({ s: (i + roll()) / PICKS, c: roll.between(-0.36, 0.36), at: roll.between(0, 1.08) }));
})();
/** How high a stone is that falls down since t. */
const falling = (t) => Math.max(0, FALL - (G / 3) * t * t);
const REAL = 1.2, // the setting of the 160
  BETWEEN = 1.5, // that of your turn, half way between daring and careful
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
    this.ends = [this.note.h, this.note.least]; // the two chatbots: as few words as the note allows, and all of them
    this.real = this.note.where(g.rest(CAREFUL)); // the chatbot itself
    // the 160, by how much one number and two leave open; from the smallest rest to the largest
    this.lines160 = gaps
      .map((g, i) => ({ own: i === first, true: g.rest(REAL), one: g.allows(REAL, false), two: g.allows(REAL, true) }))
      .sort((a, z) => a.true - z.true);
    this.mine160 = this.lines160.findIndex((o) => o.own);
    this.zones = [this.note.allows(CAREFUL), g.rest(CAREFUL)]; // the sentence of the film when careful: what one number leaves open, and the second number
    const mean = (k) => this.lines160.reduce((s, o) => s + o[k][1] - o[k][0], 0) / gaps.length;
    this.open = [mean('one'), mean('two')];
    this.length = END;
    this.asked = TWO;
    this.chapters = [
      { name: 'What it does', at: 0, still: BACK - 0.05 },
      { name: 'The problem', at: BACK, still: TWO - 0.05 },
      { name: 'Try it', at: TWO, still: HOME - 0.05 },
      { name: 'Why', at: HOME, still: LEAVE - 0.05 },
      { name: 'The idea', at: LEAVE, still: FIELD - 0.05 },
      { name: 'The test', at: FIELD, still: END - 0.35 },
      { name: 'Your turn', at: END },
    ];
    this.tries = [{ at: TRY, done: () => this.pulled > 0.7 }];
    this.lines = [
      [WRITES, LAID + 0.42, 'A chatbot writes one word after another.'],
      [WORD, PICK + 0.42, `Every word gets a chance to come next.<br>“week” comes ${b(hundred(p[0]))} times in 100.`],
      [MANY, BACK + 0.42, '150,000 words get a chance, most a tiny one.<br>Storing them all would be too much.'],
      [SMALL, SWEEP + 0.42, 'Large chatbots do not fit on a phone.<br>So a small one learns from a note.'],
      [GETS, TWO + 0.42, 'This note keeps four words, and one number<br>for the rest. Is that enough to learn from?'],
      [SAME, DIAL + 0.42, 'These two large chatbots leave the same note.<br>But one rest is ten pieces, one is crumbs.'],
      [MODES, TRY + 0.42, 'Every chatbot has a dial. Careful means:<br>the likeliest word gets even likelier.'],
      [WHICH, HOME + 0.42, `Same note, but now they speak differently:<br>the rest is ${b(61)} in 100, or almost nothing.`],
      [LIKE, FIRST + 0.42, 'Careful is like picking twice, and speaking<br>only if both picks are the same word.'],
      [AGAIN, RAIN + 0.42, 'We picked one word, and one crumb.<br>Now we pick again, 40 times.'],
      [CRUMB, LEAVE + 0.42, 'A crumb vanishes, because two picks<br>almost never hit the same one.'],
      [GUESS, NOTE + 0.42, `The small chatbot misses how many words share<br>the rest. So it must guess: 0 to ${b(hundred(this.zones[0][1]))}.`],
      [SECOND, FIELD + 0.42, `So we note a second number: the rest<br>when careful. Now it knows: ${b(hundred(this.zones[1]))}.`],
      [CLOSED, END, `In 160 real sentences, what must be guessed<br>shrinks from ${b(hundred(this.open[0]))} to ${b(hundred(this.open[1]))} in 100.`],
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
    const label = tall ? 38 : 48,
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
    // the sentence on its paper, over the first row (on a phone beside it), and the phone under the row (on a phone under the sentence)
    const top0 = -two / 2 - wide / 2,
      sh = tall ? 132 : clamp(0.19 * fh, 66, 104),
      size = tall ? 21 : Math.min(0.5 * sh, fw / 18),
      sw = tall ? 150 : 17.6 * size,
      room = fh - sh - wide - 60 - 26,
      ph = tall ? 216 : Math.min(room, 300),
      lying = !tall && ph < 190, // in a low window it lies on its side
      pw = tall ? 126 : (lying ? 2.35 : 0.6) * ph;
    this.lying = lying;
    this.card = tall ? { x: (two / 2 + 4) * k, y: (-long / 2 + sh / 2) * k, w: sw * k, h: sh * k, size: size * k } : { x: 0, y: (top0 - 28 - sh / 2) * k, w: sw * k, h: sh * k, size: size * k };
    this.phone = tall ? { x: (two / 2 - pw / 2 + 4) * k, y: (-long / 2 + sh + 44 + ph / 2) * k, w: pw * k, h: ph * k } : { x: (-pw / 2) * k, y: (top0 + wide + 32 + ph / 2) * k, w: pw * k, h: ph * k };
    const first = tall ? 0 : top0 - 28 - sh,
      seen = tall ? { ...pair } : { x: 0, y: ((first + top0 + wide + 32 + ph) / 2 + 13) * k, zoom: z, pitch: 0, yaw: 0, blur: 0 };
    // the rest of both rows, as large as it gets
    const near2 = tall ? 1 : Math.min(1.4, (fh - 26) / (2 * wide + 2 * label + 26));
    this.close = tall ? pair : { x: L / 2 - (fw * k) / near2 / 2, y: (-label / 2 + 8 + 13 / near2) * k, zoom: z * near2 };
    this.nearer = near2;
    // where the pieces become too thin to be told apart
    const thin = this.point(0, 0.5 * L),
      near = tall ? { x: thin[0] + 10 * k, y: thin[1] + 20 * k, zoom: z * 1.5, pitch: 26, yaw: 0, blur: 12 } : { x: thin[0] + 30, y: thin[1] + 37 * k, zoom: z * 3.2, pitch: 40, yaw: 0, blur: 26 };
    // the 160
    const lines = tall ? 2 : 1,
      n = this.gaps.length / lines,
      fall = tall ? (fh - 70 - 40) / 2 : fh - 96;
    this.field = { x: 0, y: pair.y + 2.1 * h * k, lines, n, step: (fw * k) / n, high: fall * k, gap: 40 * k, wide: fw * k };
    const F = this.field;
    F.tops = Array.from({ length: lines }, (_, r) => F.y + (r - lines / 2) * (F.high + F.gap) + F.gap / 2);
    const field = { x: 0, y: F.y + ((spare - (tall ? 38 : 0)) / 2) * k, zoom: z };
    // the phone of the small chatbot stands there first, as large as it can
    const S = Math.min(fh - 34, 620, (fw - 4) / 0.72) * k,
      W = 0.72 * S;
    this.large = { x: 0, y: field.y - (spare / 2) * k, w: W, h: S, gauge: { x: 0.155 * S, y: field.y - (spare / 2) * k + 0.44 * S, high: 0.58 * S, wid: 0.13 * S } };
    // first the sentence alone
    const alone = { ...seen, x: this.card.x, y: this.card.y, zoom: z * (tall ? 1.9 : 1.18) };
    this.shots = [[0, alone], [LAID, alone], [LAID + 1.2, seen], [NEAR, seen], [NEAR + 1.5, near], [BACK, near], [BACK + 1.3, seen], [TWO, seen], [TWO + 1.1, pair], [ZOOM, pair], [ZOOM + 1.3, this.close], [LEAVE, this.close], [LEAVE + 1.5, field]];
    // your turn
    const turn = (this.turn = turnPart(w, h)),
      [, , bw, bh] = turn.box,
      y0 = F.y + 1.4 * h * k;
    const Y = (this.mine = {});
    if (tall) {
      Y.long = bh - 28 - 34 - 64;
      Y.z = Y.long / L;
      const q = 1 / Y.z;
      Object.assign(Y, { k: q, rows: [-bw / 2 + 48, 62].map((v) => v * q), H: [84 * q, 190 * q], mid: y0, top: -Y.long / 2 - 28, bottom: Y.long / 2 + 34 + 64 });
      Y.dial = { x: 0, y: y0 + (Y.long / 2 + 34 + 36) * q, long: 170 * q };
      Y.type = [13 * q, 17 * q];
    } else {
      Y.long = bw;
      Y.z = bw / L;
      const q = 1 / Y.z,
        big = clamp(bh - 40 - 56 - 62 - 148, 76, 170),
        all = 40 + 56 + 62 + big + 148,
        from = -all / 2;
      Object.assign(Y, { k: q, H: [56 * q, big * q], rows: [y0 + (from + 40 + 28) * q, y0 + (from + 40 + 56 + 62 + big / 2) * q], mid: y0, top: from, bottom: all / 2 });
      Y.dial = { x: 0, y: y0 + (from + 40 + 56 + 62 + big + 92) * q, long: 720 };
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
  turned(t) {
    if (t < PULL) return this.hand.try.x;
    if (t < HOME) return Math.max(dolly((t - PULL) / (PULLED - PULL)), this.hand.try.x);
    return 1 - dolly((t - HOME) / 0.7);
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
    } else if (t < LEAVE + 1.5) {
      if (t < COVER) this.whole(strips, t);
      if (t >= COVER) this.pair(strips, t);
      if (t < TWO + 0.6) {
        this.sentence(strips, t);
        this.mobile(strips, t);
      }
      if (t > FIRST) this.picks(strips, t);
      if (t > LEAVE) this.small(strips, t);
    } else {
      this.small(strips, t);
      if (t > FIELD) this.all160(strips, t);
    }
    return {
      cam: shot(yours ? this.back : this.shots, yours ? Math.min(since, 99) : t),
      strips,
      say: yours ? { text: this.say(), alpha: word(since, THERE), key: `${this.touched} ${this.say()}`, loud: undefined } : trying === null ? saying(this.lines, t) : { text: this.asks(), alpha: word(idle, 0.1) || +this.moved, key: this.moved ? 'moved' : 'try' },
      more: this.tall && !yours ? { top: 64, soft: 26 } : null, // nothing comes under the names at the top
      live: yours && since < THERE + 0.3,
    };
  }
  /** The sentence, as the chatbot writes it. The last word comes from the strip that was picked. */
  sentence(out, t) {
    const { tall, k } = this,
      { x, y, w, h, size } = this.card,
      off = t > TWO ? drawn(tall ? [500 * k, 0] : [0, -420 * k], 0.42).at(t - TWO) : { x: 0, y: 0 },
      rows = tall ? [['She', 'called'], ['her', 'mother'], ['every', this.gap.w[0]]] : [['She', 'called', 'her', 'mother', 'every', this.gap.w[0]]],
      gap = 0.27 * size,
      wide = (row) => row.reduce((s, v) => s + this.wide(v) * size + gap, -gap),
      words = [];
    let n = 0,
      last;
    rows.forEach((row, i) => {
      let at = tall ? x - w / 2 + 0.75 * size : x - wide(row) / 2;
      const Y = y + ((i - (rows.length - 1) / 2) * 1.5 + 0.31) * size;
      for (const v of row) {
        last = { s: v, x: at + off.x, y: Y + off.y, size, alpha: n < 2 ? 1 : +(t > TYPED + 0.24 * (n - 2)) };
        words.push(last);
        at += this.wide(v) * size + gap;
        n++;
      }
    });
    words.pop();
    const line = { x: last.x, y: last.y + 0.2 * size, len: this.wide(last.s) * size, wid: 2.4 * k, colour: 'blue', thick: 0, shade: 0, alpha: 1 - word(t, PICK + 0.95) };
    // close to the strips the sentence would hang behind the page's header, so it is away then
    const here = 1 - clamp((t - NEAR) / 0.3) + clamp((t - BACK - 0.95) / 0.35);
    out.push({ s: [{ x: x - w / 2 + off.x, y: y + off.y, len: w, wid: h, alpha: here, shade: clamp(3 * here - 2) }, line], w: words.map((v) => ({ ...v, alpha: v.alpha * here })) });
    if (t < PICK) return;
    // the stone, and the word that it has hit
    const e = glide(t, PICK + 0.42, PICK + 1.15),
      len = this.all[0] * L,
      [sx, sy] = this.point(0, len / 2),
      from = tall ? sx - this.H * 0.42 : sx - (this.wide(last.s) * this.type) / 2,
      group = { s: [], w: [{ ...last, x: mix(from, last.x, e), y: mix(sy + 0.04 * this.type, last.y, e), z: 60 * Math.sin(Math.PI * e), size: mix(this.type, size, e), alpha: +(e > 0) * here, colour: 'blue' }] };
    if (t < NEAR + 1.45) {
      const [px, py] = this.point(0, len * (tall ? 0.7 : 0.5), tall ? 0 : 0.33 * this.H);
      group.s.push(this.stone(px, py, falling(t - PICK), 20 * k));
    }
    out.push(group);
  }
  /** A stone: one pick. */
  stone(x, y, z, d, colour = 'ink') {
    return { x: x - d / 2, y, z, len: d, wid: d, colour, ends: 1, thick: 0.22 * d, shade: clamp(1 - z / 160) };
  }
  /** The phone with the small chatbot in it. The note is copied to it from the strips. */
  mobile(out, t) {
    if (t < PHONE) return;
    const { k, tall, note } = this,
      { x, y, w, h } = this.phone,
      far = (tall ? 320 : 900) * k,
      go = once(`phone${(far * this.z).toFixed(1)}`, () => pushed({ to: [-far * this.z, 0] })).at(t - PHONE),
      X = x + far + go.x * k + (t > TWO ? drawn([1100 * k, 0], 0.45).at(t - TWO).x : 0),
      lying = this.lying,
      size = (lying ? 0.125 : 0.083) * h,
      rim = (lying ? 0.05 : 0.032) * h,
      list = [...this.gap.w.slice(0, K).map((s, i) => [s, hundred(note.p[i])]), ['the rest', hundred(note.m)]],
      words = [];
    let at = 0;
    list.forEach(([s, v], i) => {
      const len = i < K ? note.p[i] * L : L - at,
        [sx, sy] = this.point(0, at + (i < K ? len / 2 : 60)),
        e = glide(t, COVER + (i < K ? 0.1 + 0.09 * i : 0.72), COVER + (i < K ? 0.65 + 0.09 * i : 1.25)),
        Y = y + (lying ? 0.06 + 0.25 * Math.floor(i / 3) : 0.135 * i - 0.13) * h,
        [A, Z] = lying ? [X + (0.08 + 0.3 * (i % 3)) * w, X + (0.08 + 0.3 * (i % 3) + (i < K ? 0.235 : 0.29)) * w] : [X + 2.7 * rim, X + w - 2.7 * rim];
      at += len;
      if (e <= 0) return;
      for (const q of [0, 1]) words.push({ s: q ? v : s, x: mix(sx, q ? Z : A, e), y: mix(sy, Y, e), z: 5 + 40 * Math.sin(Math.PI * e), size: size * mix(1.3, 1, e), align: q, colour: i < K ? 'ink' : 'red' });
    });
    out.push({
      s: [{ x: X, y, len: w, wid: h, colour: 'ink', ends: 0.2, thick: 5 }, { x: X + rim, y, z: 5, len: w - 2 * rim, wid: h - 2 * rim, ends: 0.13, thick: 0, shade: 0 }],
      w: [{ s: 'small chatbot', x: X + w / 2, y: y - (lying ? 0.2 : 0.32) * h, size: 0.95 * size, align: 0.5, colour: 'blue', z: 5 }, ...words],
    });
  }
  /** All that a large chatbot can say next: 48 strips, each as long as its chance, and all others, thin as hairs. */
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
        start = LAID + (i < 4 ? 0.17 * i : 0.55 + 0.008 * (i - 4) + 0.05 * chance(i)),
        go = once(`push${(far * this.z).toFixed(1)}`, () => pushed({ to: [0, far * this.z] })),
        u = t - start,
        hit = !i && t > PICK + 0.36 && t < NEAR + 1.45, // the stone has hit it
        away = SWEEP + (i < 4 ? 99 : 0.16 * chance(i, 3) + 0.0018 * (all.length - i)),
        // the strips come from the visitor's side; the silk in one piece
        off = far - go.at(u).y * this.k + (t > away ? drawn([0, far * 1.2], 0.34).at(t - away).y : 0),
        turn = 0.05 * (chance(i, 5) - 0.5) * clamp(off / 200) + 0.006 * (chance(i, 2) - 0.5) * +(i < 9);
      if (u > 0 && off < far * 1.15) {
        const crack = Math.min(2.2, 0.1 * len);
        s.push(this.strip(0, at + crack / 2, len - crack, H, { off: off * side, turn, ...(rest ? { cut: len / (HIDDEN - 44) } : {}), ...(hit ? { colour: 'blue' } : {}) }));
        if (i < 16) w.push(...this.label(0, at, len, H, this.gap.w[i], { off: off * side, number: i < 7 ? hundred(p) : undefined, least: 0.4, ...(hit ? { colour: 'white' } : {}) }));
      }
      at += len;
    });
    out.push({ s, w });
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
      T = Notes.setting(this.turned(t)),
      far = (tall ? 300 : 620) * (tall ? k : 1);
    for (const r of [0, 1]) {
      if (r && t < TWO + 0.35) break;
      const o = note.at(T, this.ends[r]),
        s = [],
        w = [],
        come = (i) => (r ? far - once(`push${(far * this.z).toFixed(1)}`, () => pushed({ to: [0, far * this.z] })).at(t - TWO - 0.35 - 0.07 * i).y * k : 0) * (tall && r ? -1 : 1);
      let at = 0;
      o.four.forEach((p, i) => {
        const len = p * L,
          off = come(i);
        s.push(this.strip(r, at + 1, len - 2, H, { off, turn: 0.006 * (chance(i, 2 + r) - 0.5) }));
        w.push(...this.label(r, at, len, H, this.gap.w[i], { off, number: hundred(p) }));
        at += len;
      });
      const start = at,
        len = L - at;
      // what is under the red strip
      if (t > OPEN && t < LEAVE + 1.5) {
        const piece = o.piece * L,
          many = o.n * piece;
        s.push(this.strip(r, at, many, H, { colour: 'red', cut: piece }));
        const crack = Math.min(3, 0.085 * piece);
        if (o.last) s.push(this.strip(r, at + many + crack / 2, o.last * L - crack / 2, H, { colour: 'red' }));
        if (!r) for (let i = 0; i < o.n; i++) w.push(...this.label(r, at + i * piece, piece, H, OTHERS[i], { colour: 'white', type: Math.min(this.less * 0.86, (tall ? (0.8 * H) / this.widest : (0.84 * piece) / this.widest)), least: 0.4 }));
      }
      out.push({ s, w });
      this.cover(out, r, start, len, t, come(4));
      const who = ['One large chatbot', tall ? 'Another' : 'Another large chatbot'][r],
        many = ['ten big pieces', '150,000 crumbs'][r];
      if (t > TWO) {
        this.title(out, r, who, word(t, TWO + 1.05, SAME - 0.25));
        this.title(out, r, tall ? many : `${who}: the rest is ${many}`, word(t, SAME - 0.22, tall ? Infinity : ZOOM + 0.15));
        this.title(out, r, '', 0, `${tall ? '' : 'the rest: '}${hundred(o.red)} in 100`, word(t, OPEN + 1.2, ZOOM + 0.15));
      }
    }
    this.knob(out, t);
  }
  /** The red strip with its number: laid down from one end to the other, and peeled off again. */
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
    let o;
    if (t < OPEN + late) o = r ? { off } : lay(COVER);
    else if (t < OPEN + late + 1.15) {
      const u = (t - OPEN - late) / 1.1,
        c = u * u * (1.6 - 0.6 * u);
      o = { peel: c, off: 0 };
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
    text(hundred(note.m), 'the rest', tall ? len * 0.2 : 26 * k);
    out.push(g);
  }
  /** Picking twice. The first pick marks a piece above and a crumb below, at the same place; then second picks fall, at the same places in both rows. */
  picks(out, t) {
    const { k, H, tall, note, ends, nearer } = this,
      o = note.at(DARING, ends[0]),
      from = (1 - o.red) * L,
      piece = o.piece * L,
      mark = from + (HIT + 0.5) * piece,
      d = ((tall ? 11 : 17) * k) / nearer,
      down = t > FIRST + 0.36;
    for (const r of [0, 1]) {
      const s = [],
        w = [];
      if (down) {
        s.push(...(r ? [[6, 'white'], [3, 'blue']].map(([v, colour], i) => this.strip(1, mark - (v / 2) * k, v * k, H * 1.08, { z: 1 + 0.2 * i, off: 0.04 * H, colour, thick: 0, shade: 0 })) : [ this.strip(0, mark - piece / 2 + 1.5, piece - 3, H, { z: 0.6, colour: 'blue' })]));
        if (!r) w.push(...this.label(0, mark - piece / 2, piece, H, OTHERS[HIT], { colour: 'white', type: Math.min(this.less * 0.86, (tall ? 0.8 * H : 0.84 * piece) / this.widest), least: 0.4 }));
      }
      let met = 0;
      const marks = [];
      for (const q of throws) {
        const at = t - RAIN - q.at,
          hit = !r && Math.abs(q.s * L - mark) < piece / 2;
        met += +hit;
        if (at <= 0) continue;
        const [x, y] = this.point(r, q.s * L, q.c * H);
        marks.push(this.stone(x, y, 1 + falling(at), d, hit && at > 0.36 ? 'white' : 'ink'));
      }
      const [x, y] = this.point(r, mark, tall ? -0.3 * H : 0.3 * H),
        first = this.stone(x, y, 1.5 + falling(t - FIRST), 1.5 * d, 'white');
      out.push({ s, w }, { s: [first, ...marks] });
      const a = word(t, ZOOM + 1.1),
        [X, Y] = this.point(r, from, -H / 2),
        [Z, V] = this.point(r, L, tall ? 0 : -H / 2),
        size = (tall ? 15 * k : this.less * 0.98),
        over = 13 * k;
      out.push({ s: [], w: [
        { s: ['ten big pieces', '150,000 crumbs'][r], x: X, y: Y - over, size, alpha: tall ? 0 : a },
        { s: r ? 'none hits it again' : `${met} of ${PICKS} hit it again`, x: Z, y: tall ? V + 26 * k : V - over, size: tall ? 13 * k : size, align: tall ? 0.5 : 1, colour: 'blue', alpha: word(t, RAIN + 1.38) },
      ] });
    }
  }
  /** The line with the knob: daring at one end, careful at the other. */
  knob(out, t) {
    if (t < DIAL || t > ZOOM + 0.6) return;
    const { dial, k } = this,
      go = once(`dial${(900 * k).toFixed(2)}`, () => stone({ x: 900 * k, to: 0, stop: 3600 * k, force: 9000 * k })).at(t - DIAL),
      gone = drawn([1000 * k, 0], 0.45).at(t - ZOOM).x;
    if (gone < 990 * k) this.track(out, { ...dial, x: dial.x + go + gone }, this.turned(t), ['daring', 'careful'], this.less, k, 1);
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
  /** What must be guessed, as a zone on a scale from 0 to 100: from lo to hi, and the rest itself as a red mark, if it is known. g: where the scale stands. */
  zone(s, { x, y, high, wid }, [lo, hi], rest, more = {}) {
    const { k } = this,
      len = Math.max((hi - lo) * high, 0);
    if (len > 0.5 * k) s.push({ x, y: y - lo * high, spin: -Math.PI / 2, len, wid, colour: 'blue', thick: 1, ...more });
    if (rest !== undefined) s.push({ x, y: y - rest * high + 2 * k, z: 1.4, spin: -Math.PI / 2, len: 4 * k, wid: wid * 1.12, colour: 'red', thick: 0, shade: 0, ...more });
  }
  /** Where the scale of sentence i of the 160 stands. */
  scale160(i) {
    const F = this.field;
    return { x: -F.wide / 2 + ((i % F.n) + 0.5) * F.step, y: F.tops[Math.floor(i / F.n)] + F.high, high: F.high, wid: F.step * (this.tall ? 0.7 : 0.66) };
  }
  /** The phone of the small chatbot, large: the note, and beside it what must be guessed from it. Then the phone goes, and the zone takes its place among the 160. */
  small(out, t) {
    const { large: P, note, tall, k } = this,
      [[lo, hi], known] = this.zones,
      S = P.h,
      go = t > FIELD ? once(`gone${(900 * k).toFixed(2)}`, () => drawn([-1300 * k, 0], 0.5)).at(t - FIELD).x : 0,
      g = P.gauge,
      rim = 0.03 * S,
      size = 0.043 * S,
      left = P.x + go - P.w / 2 + 2.3 * rim,
      right = left + 0.33 * S,
      top = P.y - S / 2,
      list = [...this.gap.w.slice(0, K).map((s, i) => [s, hundred(note.p[i])]), ['the rest', hundred(note.m)]],
      w = [
        { s: 'small chatbot', x: P.x + go, y: top + 0.105 * S, size, align: 0.5, colour: 'blue', z: 5 },
        { s: 'She called her mother every …', x: P.x + go, y: top + 0.175 * S, size: 0.9 * size, align: 0.5, z: 5 },
        { s: 'the note', x: left, y: top + 0.285 * S, size: 0.85 * size, colour: 'blue', z: 5 },
        ...['the rest,', 'when careful'].map((s, i) => ({ s, x: g.x + go, y: top + (0.262 + 0.04 * i) * S, size: 0.85 * size, align: 0.5, colour: 'blue', z: 5 })),
      ],
      row = (i) => top + (0.375 + 0.08 * i) * S;
    list.forEach(([s, v], i) => [0, 1].forEach((q) => w.push({ s: q ? v : s, x: q ? right : left, y: row(i), size, align: q, colour: i < K ? 'ink' : 'red', z: 5 })));
    // the second number comes to the note
    if (t > NOTE) {
      const e = reach(t - NOTE, 0.6, 0.01),
        x = mix(-(this.free[2] / 2) * k - 0.4 * S, 0, e);
      w.push({ s: 'the rest,', x: left + x, y: row(5.35), size, colour: 'red', z: 6 }, { s: 'when careful', x: left + x, y: row(5.35) + 1.15 * size, size, colour: 'red', z: 6 }, { s: hundred(known), x: right + x, y: row(5.35) + 1.15 * size, size, align: 1, colour: 'red', z: 6 });
    }
    if (go > -1290 * k)
      out.push({
        s: [{ x: P.x + go - P.w / 2, y: P.y, len: P.w, wid: S, colour: 'ink', ends: 0.14, thick: 5 }, { x: P.x + go - P.w / 2 + rim, y: P.y, z: 5, len: P.w - 2 * rim, wid: S - 2 * rim, ends: 0.1, thick: 0, shade: 0 }, { x: g.x + go, y: g.y, z: 5.2, spin: -Math.PI / 2, len: g.high, wid: g.wid, colour: 'line', thick: 0, shade: 0 }],
        w,
      });
    // the zone: it opens, closes on the second number, and goes to its place
    const open = reach(t - ZONE, 0.75, 0.01),
      shut = reach(t - NOTE - 0.7, 0.75, 0.01),
      e = reach(t - FIELD - 0.25, 0.9, 0.01),
      to = this.scale160(this.mine160),
      o = this.lines160[this.mine160],
      at = Object.fromEntries(['x', 'y', 'high', 'wid'].map((q) => [q, mix(g[q], to[q], e)])),
      [a, z] = [mix(mix(lo, known, shut), o.one[0], e), mix(mix(mix(lo, hi, open), known, shut), o.one[1], e)],
      s = [],
      n = [];
    if (t < ZONE || t > FIELD + 1.2) return;
    this.zone(s, at, [a, z], shut > 0.98 ? mix(known, o.true, e) : undefined, { z: 6 });
    const X = g.x + g.wid / 2 + 0.022 * S,
      gone = 1 - word(t, FIELD);
    if (shut < 0.98) n.push({ s: hundred(z).replace('under 1', '0'), x: X, y: g.y - z * g.high + 0.35 * size, size: 1.3 * size, colour: 'blue', z: 6 }, { s: hundred(a).replace('under 1', '0'), x: X, y: g.y - a * g.high + 0.35 * size, size: 1.3 * size, colour: 'blue', z: 6, alpha: 1 - clamp(8 * shut) });
    else n.push({ s: hundred(known), x: X, y: g.y - known * g.high + 0.45 * size, size: 1.6 * size, colour: 'red', z: 6, alpha: gone });
    out.push({ s, w: n });
  }
  /** The 160 sentences: for each the zone that the note leaves open for the rest, and in red what the large chatbot really says. */
  all160(out, t) {
    const F = this.field,
      { k, tall } = this,
      s = [];
    let sum = 0;
    this.lines160.forEach((o, i) => {
      const u = reach(t - ZIP - (0.0062 * i + 0.06 * chance(i)), 0.6, 0.02),
        ends = [0, 1].map((q) => mix(o.one[q], o.two[q], u)),
        g = this.scale160(i),
        late = FIELD + 0.45 + 0.004 * Math.abs(i - this.mine160) + 0.1 * chance(i, 2),
        far = 1.3 * F.high,
        go = o.own ? 0 : far + once(`zone${far.toFixed(1)}`, () => pushed({ to: [0, -far * this.z] })).at(t - late).y * k;
      sum += (ends[1] - ends[0]) / this.gaps.length;
      if (o.own ? t > FIELD + 1.2 : t > late) this.zone(s, { ...g, y: g.y + go }, ends, o.true);
    });
    out.push({ s });
    const alpha = word(t, FIELD + 1.8),
      size = (tall ? 15 : 24) * k,
      y = F.tops[0] - (tall ? 30 : 20) * k,
      two = t > ZIP + 0.8;
    out.push({ s: [], w: [
      { s: tall ? 'with two numbers'.replace('two numbers', two ? 'two numbers' : 'one number') : `160 real sentences, a note with ${two ? 'two numbers' : 'one number'}`, x: -F.wide / 2, y, size, colour: 'ink', alpha },
      { s: `${tall ? '' : 'on average '}${hundred(sum)} in 100 to guess`, x: F.wide / 2, y, size: size * (tall ? 1.1 : 1.25), align: 1, colour: 'blue', alpha },
      { s: 'red: what the large chatbot says', x: tall ? -F.wide / 2 : F.wide / 2, y: tall ? y + 19 * k : F.tops[0] + F.high + 28 * k, size: (tall ? 12.5 : 20) * k, align: tall ? 0 : 1, colour: 'red', alpha },
      { s: tall ? 'dial near careful' : 'the dial a little below careful', x: tall ? F.wide / 2 : -F.wide / 2, y: tall ? y + 19 * k : F.tops[0] + F.high + 28 * k, size: (tall ? 12.5 : 20) * k, align: tall ? 1 : 0, colour: 'ink', alpha },
    ] });
  }

  /* ---------- the try ---------- */
  asks() {
    if (!this.moved) return 'Turn the blue dial to careful.<br>How large is the rest then?';
    const [a, z] = this.ends.map((s) => hundred(this.note.at(Notes.setting(this.hand.try.x), s).red));
    return `Now the rest is ${b(a)} in 100 ${this.tall ? 'on the left' : 'above'},<br>and ${b(z)} in 100 ${this.tall ? 'on the right' : 'below'}.`;
  }
  drop() {
    const { try: q } = this.hand;
    q.held = q.fly = null;
    q.to = q.x;
  }

  /* ---------- your turn ---------- */
  rest() {
    this.hand = { try: new Knob(0), many: new Knob(this.real), start: this.real, two: false, second: 0, on: null };
    this.touched = this.moved = false;
    this.pulled = 0;
  }
  get now() {
    const { many, two, second } = this.hand,
      T = BETWEEN,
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
        put = (v, name, x, y) =>
          tall
            ? w.push({ s: v, x, y, size: 26 * k, align: 0.5, colour: 'white' }, { s: name, x, y: y + 18 * k, size: 13 * k, align: 0.5, colour: 'white' })
            : w.push({ s: v, x, y: y + 9 * k, size: 28 * k, colour: 'white' }, { s: name, x: x + (this.wide(v) + 0.3) * 28 * k, y: y + 9 * k, size: 18 * k, colour: 'white' });
      put(hundred(note.m), tall ? 'when daring' : 'the rest, when daring', x, y);
      if (hand.two) put(exact(hand.second), 'when careful', x2, y2);
      // a blue slip on the note: there the second number is written, or taken away
      const size = tall ? 14 * k : (hand.two ? 17 : 20) * k,
        rows = hand.two ? (tall ? ['take it', 'away'] : ['take it away']) : tall ? ['Add', 'a second', 'number'] : ['Add a second number'],
        len = tall ? 74 * k : Math.max(...rows.map((s) => this.wide(s))) * size + 34 * k,
        wid = (tall ? 18 * rows.length + 18 : 38) * k,
        X = tall ? x - len / 2 : hand.two ? L / 2 - len - 10 * k : x2 - 14 * k,
        [, Yy] = this.point(0, at + (L - at) * (tall ? (hand.two ? 0.88 : 0.66) : 0), 0);
      this.press = { x: X + len / 2, y: Yy, len, wid };
      s.push({ x: X, y: Yy, z: 2, len, wid, colour: 'blue', ends: 0.24, thick: 1.8 });
      rows.forEach((v, i) => w.push({ s: v, x: X + len / 2, y: Yy + (i - (rows.length - 1) / 2) * 17 * k + 0.31 * size, z: 4, size, align: 0.5, colour: 'white' }));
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
    w.push({ s: tall ? 'A bit more careful' : 'The large chatbot, a bit more careful', x: left(1), y: top(1), size: two });
    const big = `the rest: ${hundred(now.red)} in 100`;
    w.push(tall ? { s: big, x: Y.rows[1], y: mid + (Y.long / 2 + 26) * k, size: 17 * k, align: 0.5, colour: 'red' } : { s: big, x: L / 2, y: top(1), size: 30 * k, align: 1, colour: 'red' });
    out.push({ s: [], w });
    // how far the end of the red strip could lie, and the note would be the same
    const [lo, hi] = now.allows,
      edge = (tall ? (v) => ({ x: Y.rows[1] - Y.H[1] / 2 - 9 * k, y: mid + (0.5 - v) * L, spin: Math.PI / 2 }) : (v) => ({ x: (0.5 - v) * L, y: Y.rows[1] + Y.H[1] / 2 + 11 * k }))(hi);
    const long = Math.max((hi - lo) * L, 3 * k),
      says = 'The red strip may start anywhere here.',
      here = hand.two ? 'Now only here.' : 'Red may start anywhere here.', // on a phone, along the line
      room = (this.wide(here) * 13 * k) / 2,
      half = (this.wide(says) * Y.less * 1.15) / 2;
    out.push({ s: [{ ...edge, len: long, wid: 5 * k, colour: 'blue', thick: 0, shade: 0, ends: 0 }], w: tall ? [{ s: here, x: edge.x - 9 * k, y: clamp(edge.y + long / 2, mid - L / 2 + room, mid + L / 2 - room), size: 13 * k, spin: -Math.PI / 2, align: 0.5, colour: 'blue' }] : [{ s: says, x: clamp(edge.x + long / 2, half - L / 2, L / 2 - half), y: edge.y + 25 * k, size: Y.less * 1.15, align: 0.5, colour: 'blue' }] });
    this.track(out, Y.dial, hand.many.x, tall ? ['10 words', '150,000'] : ['10 words share the red strip', '150,000 words share it'], tall ? Y.less : Y.less * 1.2, k, 1, hand.many.give, !tall);
  }
  say() {
    const { hand, touched } = this;
    if (!touched) return 'Pull the blue knob. The note stays the same,<br>but the red strip does not.';
    const range = this.now.allows.map(hundred).map((v) => b(v.replace('under 1', '0'))),
      [lo, hi] = range;
    if (hand.two && Math.abs(hand.many.give) > 0.004) return 'You pull, but the red strip hardly moves:<br>the second number holds it.';
    if (hand.two) return `Now ${lo === hi ? `exactly ${lo}` : `only ${lo} to ${hi}`} times in 100.<br>The second number holds the red strip.`;
    // which way it has gone since the hand took it
    const gone = hand.many.x - hand.start;
    if (Math.abs(gone) > 0.004) return `${gone > 0 ? 'More words share the red strip, so it shrinks' : 'Fewer words share the red strip, so it grows'}<br>to ${b(hundred(this.now.red))} in 100. The note is the same.`;
    return `With this note, the rest may be<br>${lo} to ${hi} in 100.`;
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
    h.start = h.many.to = h.many.x;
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
    const live = h.many.tick(dt);
    if (live && h.many.rests) this.told?.();
    return live;
  }
  /** What is under the hand. */
  on(e, lens, t) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      near = ({ x: a, y: c, long }, k) => Math.abs(y - c) < 30 * k && Math.abs(x - a) < long / 2 + 26 * k;
    if (t < END) return near(this.dial, this.k) ? 'try' : '';
    const { mine: Y, press } = this;
    if (near(Y.dial, Y.k)) return 'many';
    if (press && Math.abs(x - press.x) < press.len / 2 + 8 * Y.k && Math.abs(y - press.y) < press.wid / 2 + 8 * Y.k) return 'press';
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
    const d = on === 'try' ? this.dial : this.mine.dial;
    return (x - d.x) / d.long + 0.5;
  }
  down(e, lens, t) {
    if (!this.asking(t)) return false;
    const h = this.hand,
      on = this.on(e, lens, t);
    if (!on || on === 'press') return false;
    h.on = on;
    h.start = h.many.x;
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
    const { on, many, try: q } = this.hand;
    return on === 'try' ? q : many;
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
    const many = { ArrowUp: 0.1, ArrowDown: -0.1 }[e.key];
    if (!many) return false;
    this.touched = true;
    h.start = h.many.x;
    if (h.two) h.many.give = many / 4;
    else h.many.send(h.many.to + many);
    return true;
  }
  /** The card of the home sheet lands here: the sentence. */
  get door() {
    const { x, y, w } = this.card;
    return { x, y, w };
  }
}
