/* The town of words. A sentence without its end lies on the table. Every word that a chatbot could say next is one block, and the amount of wood in it is its
 * chance. So all blocks together are always the same amount of wood. A marble in the paper makes the chatbot careful: the wood goes into few blocks.
 * Measured: the 48 likeliest words, and what the four likeliest and all the others are worth together at every setting. For the 151,888 words after them only
 * their sum is known: their scores lie on a smooth curve that gives this sum at both ends of the line (tail). */
import { Gap, V } from './gap.mjs';
import { K } from './maths.mjs';
import { guess } from './guess.mjs';
import { Town, TownFilm, clamp, floor, mix } from './town-film.mjs';

export const NAMED = 48,
  DARING = 2,
  CAREFUL = 1,
  WOOD = 27, // all blocks together, in cubes one letter high
  ROUNDED = 3000; // so many have round edges
/** What one can pull from the pile of sentences. */
export const PILE = ['She called her mother every', 'I left my keys on the', 'The printer is out of', 'My back hurts when I', 'She was late because of the', 'I have an appointment at the'];

/* ---------- the numbers ---------- */
/** The curve of the scores after the 48th word: z48 - a l - b l², l = log(rank/48), with the right sum at daring and at careful. */
export function tail(gap) {
  const M = 300,
    L = Math.log((V + 0.5) / (NAMED + 0.5)),
    part = Array.from({ length: M }, (_, k) => {
      const [p, q] = [k, k + 1].map((x) => (NAMED + 0.5) * Math.exp((L * x) / M));
      return [Math.log(Math.sqrt(p * q) / NAMED), q - p];
    }),
    top = gap.z[NAMED - 1],
    sum = (a, b, T) => Math.log(part.reduce((s, [l, w]) => s + w * Math.exp((top - a * l - b * l * l) / T), 0)),
    [free, strict] = [DARING, CAREFUL].map((T) => {
      const p = gap.shares(T);
      return Math.log(p[NAMED] / p[0]);
    }),
    root = (f, lo, hi) => {
      for (let i = 0; i < 48; i++) f((lo + hi) / 2) > 0 ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
      return lo;
    },
    slope = (b) => root((a) => sum(a, b, DARING) - free, -6, 12),
    bend = root((b) => strict - sum(slope(b), b, CAREFUL), -0.6, 1);
  return { top, a: slope(bend), b: bend };
}
/** The scores of all words of a sentence, falling. */
export function scores(gap) {
  const { top, a, b } = tail(gap),
    z = new Float32Array(V);
  for (let i = 0; i < V; i++) {
    const l = Math.log((i + 1) / NAMED);
    z[i] = i < NAMED ? gap.z[i] : top - a * l - b * l * l;
  }
  return z;
}
/** What the first word is worth at T. */
export const first = (gap, T) => gap.shares(T)[0];

/* ---------- the town ---------- */
const rnd = (i, k = 0) => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
const soft = (t) => ((t = clamp(t)), t * t * t * (t * (6 * t - 15) + 10)),
  linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
/** The streets of the named words: how many, width and depth of a block, y. */
const STREETS = [
  [4, 1.55, 0.92, 2.15],
  [6, 1.24, 0.76, 4.05],
  [9, 0.98, 0.6, 5.35],
  [12, 0.8, 0.5, 6.4],
  [17, 0.68, 0.43, 7.28],
];
const BLUE = [8, 17, 23, 29, 40], // these still have ink on them
  RED = [12, 32];
const WOODS = ['#e9c795', '#e2b981', '#d9a869', '#efd3a6', '#cf9a5f', '#e6c08c'].map(linear),
  STONE = ['#dfe6fb', '#cfd9f7', '#eef2ff', '#bccaf2'].map(linear);
/** Where every block stands. x: the middle of the town. The place and the ground of a block come from its rank alone: with another sentence only the
 * words and the heights change. */
export function plan(x, z) {
  const at = new Float32Array(4 * V),
    size = new Float32Array(4 * V),
    look = new Float32Array(4 * V);
  let i = 0;
  const put = (px, py, w, d, turn, c, mat) => {
    const o = 4 * i;
    at.set([px, py, turn, rnd(i, 9)], o);
    size.set([w / 2, d / 2, z[i], z[i]], o);
    look.set([...c, mat], o);
    i++;
  };
  STREETS.forEach(([n, w, d, y], s) => {
    const gap = w * (s ? 0.2 : 0.27) + 0.05,
      all = n * w + (n - 1) * gap;
    // the high ones of a street do not stand before each other
    const order = Array.from({ length: n }, (_, k) => (s === 0 ? k : (k * (n % 5 ? 5 : 7) + 2 * s) % n));
    for (const k of order) {
      const c = WOODS[Math.floor(rnd(i, 1) * WOODS.length)],
        ink = BLUE.includes(i) ? 2 : RED.includes(i) ? 3 : 1;
      put(x - all / 2 + w / 2 + k * (w + gap) + (rnd(i, 4) - 0.5) * 0.12, y + (rnd(i, 5) - 0.5) * 0.24, w, d, (rnd(i, 6) - 0.5) * 0.085, c, ink);
    }
  });
  let y = STREETS.at(-1)[3] + 0.5;
  while (i < V) {
    // little cubes at daring, as large as their own chance; one street for each size
    const side = Math.max(0.021, Math.cbrt(WOOD * Math.exp(z[i] / DARING) * this_(z))),
      pitch = side * (1.75 + 0.5 * clamp((i - 48) / 1500)),
      wide = 14.5 + 1.5 * (y - 7),
      n = Math.min(V - i, Math.floor(wide / pitch)),
      stone = clamp(Math.log(i / 60) / Math.log(60));
    y += pitch / 2;
    for (let k = 0; k < n; k++) {
      const s = side * mix(0.88, 1.12, rnd(i, 1)),
        pale = 0.75 * clamp(Math.log(i / 3000) / 3),
        c = rnd(i, 2) < stone ? STONE[Math.floor(rnd(i, 3) * 4)].map((v) => mix(v, 0.97, pale)) : WOODS[Math.floor(rnd(i, 3) * 6)],
        ragged = (rnd(i, 7) - 0.5) * (rnd(i, 8) < 0.12 ? 2.4 : 0.7);
      put(x + (k + 0.5 - n / 2) * pitch + (rnd(i, 4) - 0.5) * pitch * 0.7 + (Math.abs(k / n - 0.5) > 0.44 ? ragged : 0), y + (rnd(i, 5) - 0.5) * pitch * 0.75, s, s, rnd(i, 6) * 1.57 * stone + (rnd(i, 6) - 0.5) * 0.25, c, 0.4);
    }
    y += pitch / 2;
  }
  return { at, size, look, near: ROUNDED, fine: 400, end: y };
}
let worth = 0.115;
const this_ = () => worth;

/* ---------- ink ---------- */
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }),
  SERIF = 'Fraunces, FrauncesLike, Georgia, serif';
function pen(c) {
  const g = c.getContext('2d', { willReadFrequently: false });
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.textBaseline = 'alphabetic';
  return g;
}
/** The words of two sentences, 48 each, in cells twice as wide as high. */
function wordSheet(c, a, b) {
  const g = pen(c),
    W = c.width / 8,
    H = c.height / 12;
  g.textAlign = 'center';
  [a, b].forEach((gap, s) =>
    gap.w.forEach((w, i) => {
      if (!/[\p{L}\p{N}]/u.test(w)) return; // a comma or a line break: that block stays blank
      const size = 0.62 * H;
      g.font = `600 ${size}px ${SERIF}`;
      const k = Math.min(1, (0.95 * W) / g.measureText(w).width);
      g.font = `600 ${size * k}px ${SERIF}`;
      g.fillText(w, ((i % 8) + 0.5) * W, (Math.floor(i / 8) + 6 * s + 0.5) * H + 0.24 * size * k);
    }),
  );
}
/** Words of our own for the first blocks of a sheet. */
function ownSheet(words) {
  const c = sheet(1024, 768),
    g = pen(c);
  g.textAlign = 'center';
  words.forEach((w, i) => {
    g.font = `600 40px ${SERIF}`;
    const k = Math.min(1, 122 / g.measureText(w).width);
    g.font = `600 ${40 * k}px ${SERIF}`;
    for (const s of [0, 6]) g.fillText(w, ((i % 8) + 0.5) * 128, (Math.floor(i / 8) + s + 0.5) * 64 + 9.5 * k);
  });
  return c;
}
const LETTER = 0.8, // the size of the letters on a strip
  WIDE = 1.34; // a strip
function strip(town, s) {
  const probe = sheet(8, 8).getContext('2d');
  probe.font = `400 100px ${SERIF}`;
  const length = (probe.measureText(s).width / 100) * LETTER + 1.1,
    c = sheet(2048, Math.round((2048 * WIDE) / length)),
    g = pen(c),
    u = 2048 / length;
  g.font = `400 ${LETTER * u}px ${SERIF}`;
  g.fillText(s, 0.55 * u, c.height / 2 + 0.29 * LETTER * u);
  return { s, length, text: town.ink(c), seed: rnd(s.length, s.charCodeAt(1)) };
}

/** The roller that inks the blocks: a rubber roll, a bent steel wire, a turned handle. x along the handle, the roll at 0. */
function roller() {
  const o = [],
    /** A round thing along a line of points [x, y, z, radius]. */
    tube = (path, colour, gloss, n = 28) => {
      const rings = path.map((p, i) => {
        const a = path[Math.max(0, i - 1)],
          b = path[Math.min(path.length - 1, i + 1)],
          d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          l = Math.hypot(...d) || 1,
          t = d.map((v) => v / l),
          h = Math.hypot(t[0], t[1]) || 1,
          s = [t[1] / h, -t[0] / h, 0],
          u = [s[1] * t[2], -s[0] * t[2], s[0] * t[1] - s[1] * t[0]],
          slope = (b[3] - a[3]) / l;
        return Array.from({ length: n + 1 }, (_, k) => {
          const w = (k / n) * 2 * Math.PI,
            q = s.map((v, j) => v * Math.cos(w) + u[j] * Math.sin(w)),
            m = q.map((v, j) => v - slope * t[j]),
            r = Math.hypot(...m);
          return [...q.map((v, j) => p[j] + v * p[3]), ...m.map((v) => v / r), ...colour, gloss];
        });
      });
      for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) o.push(...rings[i + a][k + b].map((v, j) => (j < 3 ? 0.86 * v : v))); // prettier-ignore
    },
    R = 0.52,
    W = 1.25,
    steel = [0.55, 0.58, 0.64];
  tube([[0, -W, R, 0.12], [0, -W, R, R - 0.05], [0, -W + 0.02, R, R - 0.015], [0, -W + 0.06, R, R], [0, W - 0.06, R, R], [0, W - 0.02, R, R - 0.015], [0, W, R, R - 0.05], [0, W, R, 0.12]], [0.022, 0.05, 0.25], 0.6, 48); // prettier-ignore
  tube([[0, -W - 0.2, R, 0.075], [0, W + 0.02, R, 0.075]], steel, 1, 14);
  // the wire: from the end of the axle round the corner to the handle
  const wire = [[0, -W - 0.18, R]];
  for (const [x, y, z] of [[0.02, -W - 0.2, R], [0.25, -W - 0.2, R + 0.03], [0.7, -W - 0.12, R + 0.1], [1.05, -W + 0.12, R + 0.16], [1.25, -0.55, R + 0.2], [1.36, -0.2, R + 0.22], [1.6, -0.03, R + 0.23], [1.9, 0, R + 0.22], [2.4, 0, R + 0.19]]) wire.push([x, y, z]); // prettier-ignore
  tube(wire.map((p) => [...p, 0.075]), steel, 1, 14);
  const at = (x) => 0.71 - (x - 2.3) * 0.055;
  tube([[2.2, 0.1], [2.21, 0.2], [2.55, 0.22], [2.6, 0.24]].map(([x, r]) => [x, 0, at(x), r]), [0.75, 0.56, 0.24], 0.95, 28);
  tube([[2.6, 0.26], [2.7, 0.33], [2.95, 0.36], [3.3, 0.31], [3.8, 0.31], [4.6, 0.4], [5.4, 0.45], [6, 0.42], [6.4, 0.31], [6.6, 0.12], [6.62, 0]].map(([x, r]) => [x, 0, at(x), r]), [0.52, 0.105, 0.05], 0.34, 36); // prettier-ignore
  return o;
}

/* ---------- the two towns with the same note ---------- */
/** An example: four words, and what the rest is made of. */
export const PAIR = { four: [0.3, 0.1, 0.1, 0.1], few: Array(4).fill(0.1), many: 1e5, rest: 0.4 };
const TEA = ['tea', 'coffee', 'milk', 'cocoa', 'soup', 'juice', 'punch', 'broth'],
  TEAWOOD = 12;
/** What all chances of a town come to at setting T, before they are made one again: chances at daring, and `n` more of size `p`. */
const whole = (list, T, n = 0, p = 1) => list.reduce((s, v) => s + v ** (DARING / T), n * p ** (DARING / T));
/** The share of the rest in the two towns at T: [few, many]. */
export function rests(T) {
  const { four, few, many, rest } = PAIR,
    f = whole(four, T);
  return [whole(few, T), whole([], T, many, rest / many)].map((r) => r / (r + f));
}
/** Their blocks, each town in the middle of its own place; `deep`: where the rest begins. */
function pair() {
  const four = [0, 1, 2, 3].map((k) => [(k - 1.5) * 1.95, 2.15 + (rnd(k, 5) - 0.5) * 0.2]),
    make = (n, put) => {
      const o = { at: new Float32Array(4 * n), size: new Float32Array(4 * n), look: new Float32Array(4 * n) };
      for (let i = 0; i < n; i++) {
        const [x, y, w, d, p, c, mat, turn] = i < 4 ? [...four[i], 1.55, 0.92, PAIR.four[i], WOODS[[1, 3, 0, 2][i]], 1, (rnd(i, 6) - 0.5) * 0.09] : put(i - 4);
        o.at.set([x, y, turn, rnd(i, 9)], 4 * i);
        o.size.set([w / 2, d / 2, DARING * Math.log(p), DARING * Math.log(p)], 4 * i);
        o.look.set([...c, mat], 4 * i);
      }
      return o;
    },
    few = make(8, (k) => [(k - 1.5) * 1.95 + 0.8 + 0.25 * (rnd(k, 11) - 0.5), 5.1 + 0.3 * rnd(k, 12), 1.55, 0.92, 0.1, PALEWOOD, 1, (rnd(k, 13) - 0.5) * 0.12]),
    side = Math.cbrt((TEAWOOD * PAIR.rest) / PAIR.many),
    pitch = side * 1.2;
  let row = 0,
    from = 0,
    y = 4.3;
  const wide = () => Math.floor((8.2 + 0.3 * (y - 4)) / pitch);
  let n = wide();
  const many = make(4 + PAIR.many, (k) => {
    if (k - from >= n) ((from = k), row++, (y += pitch), (n = Math.min(wide(), PAIR.many - k)));
    const ragged = (rnd(k, 7) - 0.5) * 2.6 * Math.abs((2 * (k - from)) / n - 1) ** 9;
    return [0.7 + (k - from + 0.5 - n / 2) * pitch + (rnd(k, 4) - 0.5) * pitch * 0.8 + ragged, y + (rnd(k, 5) - 0.5) * pitch * 0.8, side, side, PAIR.rest / PAIR.many, STONE[Math.floor(rnd(k, 3) * 4)], 0, rnd(k, 6) * 1.57];
  });
  return { few, many };
}
const PALEWOOD = linear('#cfdcfb');

/* ---------- the words ---------- */
const N = { ALL: 0, COST: 1, NOTE: 2, TWO: 3, OPEN: 4, STRICT: 5, GUESS: 6, DRAW: 7, SECOND: 8, NEW: 9 };
export const beats = [
  { part: 'The words', go: 1.3, say: 'A chatbot gives 150,000 words a chance<br>to come next. More wood, more chance.' },
  { say: 'A small chatbot should learn this.<br>Keeping every block costs too much.' },
  { part: 'The note', go: 2.9, say: 'So one keeps a note: the four highest,<br>and one number for all the rest.' },
  { part: 'Two chatbots', go: 3, say: 'Two other chatbots. Both give this note:<br>30, 10, 10, 10, and 40 for the rest.' },
  { go: 1.9, say: 'In one, the rest is four more words.<br>In the other, it is 100,000.', also: 'A careful chatbot says<br>the likely words more often.' },
  { part: 'Careful', go: 2.1, say: 'Now both become careful. The four extra words<br>keep 25 in 100, the 100,000 almost nothing.' },
  { say: 'Same note, two chatbots. We can say<br>exactly how far they can differ.' },
  { part: 'Two draws', go: 2.5, say: 'Draw twice from each rest. Of four words,<br>often the same. Of 100,000, almost never.' },
  { go: 1.2, say: 'That is the second number. With it,<br>the rest is known at both settings.' },
  { part: 'New', go: 3.8, say: 'New: most of it can be guessed.<br>A tiny formula says 14. It is 17.' },
];
const hundred = (x) => (x > 0 && x < 0.005 ? 'nearly 0' : String(Math.round(100 * x)));

/* ---------- the whole thing ---------- */
const SMALL = 0.52, // the strips on the pile
  TAG = 0.54, // and the notes
  FAR = 38; // so far to the right the two towns stand
/** A little ball falls from high up and comes to rest at z: s seconds after it was let go. */
function falls(s, z) {
  const G = 26;
  let v = 0,
    h = 5.5;
  if (s <= 0) return null;
  const first = Math.sqrt((2 * h) / G);
  if (s < first) return z + h - (G * s * s) / 2;
  s -= first;
  v = G * first * 0.32;
  for (let k = 0; k < 4; k++, v *= 0.3) {
    const T = (2 * v) / G;
    if (s < T) return z + v * s - (G * s * s) / 2;
    s -= T;
  }
  return z;
}
export class WordTown extends TownFilm {
  /** gaps: the 160 sentences. */
  constructor(gaps) {
    super(beats);
    this.gaps = PILE.map((s) => gaps.find((g) => g.s === s));
    this.guesses = this.gaps.map((g) => guess(gaps, g));
    this.z = this.gaps.map(scores);
    this.now = 0; // which sentence
    this.turnover = 1; // how far the next one has come
    worth = first(this.gaps[0], DARING);
    this.marble = { x: 0, v: 0, held: null, turn: 0, slow: 0 };
    this.pick = null; // the word that ends the sentence
    this.off = Array.from({ length: NAMED }, () => 0); // how far each word is on its way to the end of the sentence
    this.up = new Float32Array(ROUNDED);
    this.on = -1;
    this.two = 0; // is the second number laid on the note?
    this.laid = 0; // how far it has come
  }
  open(canvas) {
    this.build(new Town(canvas));
  }
  build(town) {
    this.town = town;
    this.strips = this.gaps.map((g) => strip(this.town, g.s));
    this.atlas = sheet(4096, 3072);
    wordSheet(this.atlas, this.gaps[0], this.gaps[0]);
    this.words = this.town.ink(this.atlas);
    this.roller = this.town.mesh(roller());
    this.own = this.town.ink(ownSheet([...TEA, 'the rest']));
    const at = (s) => strip(this.town, s);
    this.notes = this.gaps.map((g, k) => {
      const p = g.shares(DARING);
      return { four: g.w.slice(0, K).map((w, i) => `${w} ${hundred(p[i])}`).join('   '), rest: `the rest ${hundred(g.rest(DARING))}`, second: `careful: ${hundred(g.rest(CAREFUL))}   guess: ${hundred(this.guesses[k])}` };
    });
    this.tags = {};
    this.tagOf = (s) => (this.tags[s] ??= at(s));
    const { few, many } = pair();
    this.few = this.town.blocks({ ...few, near: 8 });
    this.many = this.town.blocks({ ...many, near: 4 });
    const box = (h) => this.town.blocks({ at: new Float32Array([0, 0, 0.02, 0.4]), size: new Float32Array([...h, 0, 1]), look: new Float32Array([...PALEWOOD, 1]), near: 1 });
    this.box = box([2.9, 0.9]);
    this.boxes = [box([2.3, 0.9]), box([2.3, 0.9])];
    this.label_ = this.town.ink(ownSheet(['the rest']));
  }
  lay(w, h, tall) {
    this.narrow = tall ? 1 : Math.max(1, (1.6 * h) / w); // in a window that is less wide everything stands a little further away
    if (this.tall === tall && this.set) return;
    this.tall = tall;
    // where things lie
    this.set = tall
      ? { town: 0.15, open: [5.1, 0], line: [-2.5, -4.1, 3.8, 0.17], pile: [-5.0, -1.95], rest: [2.4, 6.4], note: [-4.6, -1.15], under: [-4.6, -2], second: [-2, -2.02], cam: { at: [0.1, 4.4, 0], far: 64, yaw: -8, pitch: 46, lens: 24, shift: [0, -0.09] }, wide_: { far: 67, shift: [0, 0.13] }, near: { at: [0.3, 2.6, 0], far: 62, shift: [0, 0.14] }, blur: 0.1, wide: 16, deep: 20, towns: [[0, -1], [0, 11]], pair: { at: [0, 8, 0], far: 80, pitch: 48, shift: [0, 0.2] }, pairline: [-2, -5.2, 4, 0.17] }
      : { town: 3.1, open: [0.2, 0], line: [3.0, -2.2, 4.8, 0.17], pile: [-10.4, 2.35], rest: [10.5, 2.5], note: [0.5, 0.2], second: [8.6, -0.85], roller: [10.4, 1.3, 0.86], put: [15, 6.6, 0.95], cam: { at: [0.9, 5.1, 0], far: 40, yaw: -13, pitch: 36, lens: 24, shift: [0, -0.12] }, wide_: { far: 43, shift: [0, 0.12] }, near: { at: [5.7, 3.2, 0], far: 40, yaw: -9, shift: [0, 0.03] }, blur: 0.14, wide: 19.5, deep: 23, towns: [[-6.6, 0], [6.6, 0]], pair: { at: [0, 4.6, 0], far: 43, yaw: -4, pitch: 37, shift: [0, 0.18] }, pairline: [-2.4, -2.6, 4.8, 0.17] }; // prettier-ignore
    this.plan = plan(this.set.town, this.z[this.now]);
    this.blocks = this.town.blocks({ ...this.plan, cast: 30000 });
    this.print();
  }
  /** What is printed on the table: the two ends of the line, and what a block is. */
  print() {
    const one = ([x, y, l], more, old) => {
      const w = 11.6,
        h = w / 4,
        at = [x + l / 2 - w / 2, y - h * 0.62, w, h],
        c = sheet(2048, 512),
        g = pen(c),
        u = 2048 / w,
        X = (v) => (v - at[0]) * u,
        Y = (v) => (at[1] + h - v) * u;
      g.font = `500 ${0.6 * u}px ${SERIF}`;
      g.textAlign = 'right';
      g.fillText('daring', X(x - 0.72), Y(y - 0.17));
      g.textAlign = 'left';
      g.fillText('careful', X(x + l + 0.72), Y(y - 0.17));
      g.textAlign = 'center';
      g.font = `500 ${(this.tall ? 0.46 : 0.36) * u}px ${SERIF}`;
      if (more) g.fillText(more, X(x + l / 2), Y(y - 1.12));
      return { ink: this.town.ink(c, old), at };
    };
    this.prints = [one(this.set.line, 'More wood, more chance.', this.prints?.[0].ink), one(this.set.pairline, '', this.prints?.[1].ink)];
    this.prints[1].at[0] += FAR;
  }

  /* ---------- what one can do ---------- */
  get gap() {
    return this.gaps[this.now];
  }
  /** The setting for a place of the marble, 0 to 1. */
  setting(x) {
    return mix(DARING, CAREFUL, x);
  }
  next(to = (this.now + 1) % this.gaps.length) {
    if (this.turnover < 1) return;
    this.before = this.now;
    this.pick = null;
    wordSheet(this.atlas, this.gaps[this.now], this.gaps[to]);
    this.town.ink(this.atlas, this.words);
    const { sizes } = this.blocks;
    for (let i = 0; i < V; i++) {
      sizes[4 * i + 2] = this.z[this.now][i];
      sizes[4 * i + 3] = this.z[to][i];
    }
    this.blocks.scored();
    this.now = to;
    this.turnover = 0;
  }
  choose(i) {
    this.pick = this.pick === i ? null : i;
  }
  heightOf(i) {
    const { sizes } = this.blocks,
      { t } = this.main;
    return Math.max(0.0022, (mix(t[1] * Math.exp(sizes[4 * i + 2] * t[0]), t[2] * Math.exp(sizes[4 * i + 3] * t[0]), t[3]) * WOOD) / (4 * sizes[4 * i] * sizes[4 * i + 1]));
  }
  /** What lies on a ray: { ball }, { word }, { pile }, { second }, or nothing. */
  under(ray) {
    const { eye, d } = ray,
      { set, last } = this,
      b = last.balls[0].at,
      g = floor(ray, b[2]);
    if (Math.hypot(g[0] - b[0], g[1] - b[1]) < (this.tall ? 1 : 0.75)) return { ball: true };
    let best = 1e9,
      word = -1;
    const { at } = this.plan,
      { sizes, lift } = this.blocks,
      count = this.mode === 'open' ? ROUNDED : K;
    for (let i = 0; i < count; i++) {
      const o = 4 * i,
        c = Math.cos(at[o + 2]),
        s = Math.sin(at[o + 2]),
        x = eye[0] - at[o] - lift[o],
        y = eye[1] - at[o + 1] - lift[o + 1],
        e = [c * x + s * y, -s * x + c * y, eye[2] - lift[o + 2]],
        q = [c * d[0] + s * d[1], -s * d[0] + c * d[1], d[2]],
        lo = [-sizes[o], -sizes[o + 1], -this.up[i]],
        hi = [sizes[o], sizes[o + 1], this.heightOf(i)];
      let a = 0,
        z = 1e9;
      for (let k = 0; k < 3; k++) {
        const u = (lo[k] - e[k]) / q[k],
          v = (hi[k] - e[k]) / q[k];
        a = Math.max(a, Math.min(u, v));
        z = Math.min(z, Math.max(u, v));
      }
      if (a < z && a < best) ((best = a), (word = i));
    }
    if (word >= 0) return { word };
    const p = floor(ray, 0.1),
      on = (s) => s && Math.abs(p[0] - s.at[0]) < s.size[0] / 2 + 0.2 && Math.abs(p[1] - s.at[1]) < s.size[1] / 2 + 0.2;
    if (this.mode === 'turn' && on(last.second)) return { second: true };
    if (Math.abs(p[0] - set.pile[0] - 2.8) < 3.2 && Math.abs(p[1] - set.pile[1]) < 0.7) return { pile: true };
    return {};
  }
  over(ray) {
    const w = ray ? this.under(ray) : {};
    this.on = w.word ?? -1;
    return w.ball ? 'grab' : w.pile || w.second || (w.word ?? 99) < NAMED ? 'pointer' : '';
  }
  take(ray) {
    if (!this.under(ray).ball) return false;
    this.pull(ray);
    return true;
  }
  /** Where the hand is on the line, 0 to 1. */
  pull(ray) {
    this.marble.goal = undefined;
    this.marble.held = clamp((floor(ray, this.last.balls[0].at[2])[0] - this.set.line[0]) / this.set.line[2]);
  }
  drop() {
    this.marble.held = null;
  }
  press(ray) {
    const w = this.under(ray);
    if (w.word < NAMED) this.choose(w.word);
    else if (w.second) this.two = 1 - this.two;
    else if (w.pile) this.next();
    else return false;
    return true;
  }
  key({ key: k }) {
    if (k >= '1' && k <= '9') this.choose(+k - 1);
    else if (k === 'n') this.next();
    else if (k === 'ArrowLeft' || k === 'ArrowRight') Object.assign(this.marble, { v: 0, goal: clamp(Math.round(10 * (this.marble.goal ?? this.marble.x)) / 10 + (k === 'ArrowRight' ? 0.1 : -0.1)) });
    else if (k === 's' && this.mode === 'turn') this.two = 1 - this.two;
    else return false;
    return true;
  }
  tell() {
    const { gap } = this,
      x = this.marble.x,
      T = this.setting(x),
      [lo, hi] = gap.allows(T, !!this.two).map(hundred),
      real = hundred(gap.rest(T));
    if (this.two && x > 0.99) return `The second number says it: ${real} in 100.<br>Nothing is left to guess.`;
    if (this.two && x > 0.03) return `With both numbers it must lie<br>between ${lo} and ${hi} in 100.`;
    if (x > 0.03) return `This note allows ${lo} to ${hi} in 100.<br>${x > 0.5 ? 'Now lay the second number on it.' : 'Pull on.'}`;
    return `At daring, the note knows the rest: ${real} in 100.<br>Pull the marble. What does it know then?`;
  }

  /* ---------- time ---------- */
  step(dt) {
    const m = this.marble,
      l = this.set.line[2],
      film = this.mode === 'film';
    let moved = false;
    const was = m.x;
    if (film) {
      // the film begins with everything at home
      m.held = null;
      m.goal = undefined;
      m.v = 0;
      m.x = m.x < 0.002 ? 0 : m.x * Math.exp(-dt * 5);
      this.pick = null;
      this.two = 0;
      this.on = -1;
      if (this.now) this.next(0);
    } else if (m.held !== null) {
      // glass has weight: it comes after the finger
      m.v += (m.held - m.x) * 420 * dt - m.v * 34 * dt;
      m.x += m.v * dt;
      moved = true;
    } else if (m.goal !== undefined) {
      // sent there by a key
      const go = m.goal - m.x;
      if (Math.abs(go) < 0.001) ((m.x = m.goal), (m.goal = undefined));
      else m.x += go * (1 - Math.exp(-dt * 11));
    } else if (Math.abs(m.v) > 0.004) {
      m.x += m.v * dt;
      m.v *= Math.exp(-2.6 * dt);
    } else m.v = 0;
    if (m.x < 0 || m.x > 1) {
      m.x = clamp(m.x);
      m.v = Math.abs(m.v) > 0.25 && m.held === null ? -0.28 * m.v : 0;
    }
    if (Math.abs(m.x - was) > 1e-5) ((moved = true), (m.turn += ((m.x - was) * l) / 0.42));
    if (film && m.x === 0) m.turn = 0;
    // the slower blocks come a little later
    const late = m.x - m.slow;
    if (Math.abs(late) > 0.0004) ((m.slow += late * (1 - Math.exp(-dt * 7))), (moved = true));
    else m.slow = m.x;
    const go = (from, to, long) => {
      if (from !== to) moved = true;
      return from < to ? Math.min(to, from + dt / long) : Math.max(to, from - dt / long);
    };
    this.turnover = go(this.turnover, 1, 1.5);
    this.laid = go(this.laid, this.two, 0.7);
    for (let i = 0; i < NAMED; i++) this.off[i] = go(this.off[i], +(this.pick === i), 0.95);
    for (let i = 0; i < ROUNDED; i++) {
      const to = i === this.on ? 0.13 : 0;
      if (Math.abs(this.up[i] - to) > 0.002) ((this.up[i] += (to - this.up[i]) * (1 - Math.exp(-dt * 16))), (moved = true));
      else if (this.up[i] !== to) ((this.up[i] = to), (moved = true));
    }
    return moved;
  }
  /** Where the camera stands after movement k. */
  stand(k) {
    const { set } = this,
      far = { ...set.pair, at: [set.pair.at[0] + FAR, set.pair.at[1], 0] },
      way = k < 0 ? {} : k < N.NOTE ? set.wide_ : k < N.TWO || k >= N.NEW ? set.near : far;
    return { ...set.cam, ...way };
  }
  camera(t) {
    let k = this.moves.findIndex(([, z]) => t < z);
    if (k < 0) k = this.moves.length - 1;
    const u = this.part(t, k, k === N.NEW ? 0 : 0, k === N.NEW ? 0.62 : 1),
      a = this.stand(k - 1),
      b = this.stand(k),
      o = {};
    for (const n of ['far', 'yaw', 'pitch', 'lens']) o[n] = mix(a[n], b[n], u);
    o.far *= this.narrow;
    o.at = a.at.map((v, i) => mix(v, b.at[i], u));
    o.shift = a.shift.map((v, i) => mix(v, b.shift[i], u));
    return o;
  }
  /** Lays strip s with its left end at `left`; k: its size. */
  put(s, left, y, turn, z, curl, k, bare = 0) {
    return { at: [left + (k * s.length) / 2, y, turn, z], size: [k * s.length, k * WIDE, curl, 0.05 + curl * 0.3], text: s.text, seed: s.seed, bare };
  }
  scene(t) {
    const cam = this.camera(t),
      { set } = this,
      x = cam.at[0],
      balls = [],
      blocks = [],
      strips = [],
      meshes = [],
      panes = [],
      o = { balls, blocks, strips, meshes, panes },
      there = x > FAR / 2,
      film = this.part(t, 0); // the words of the film stand below: there it is white
    if (x < FAR - 4) this.first(t, o);
    if (x > 4) this.second(t, o);
    const tall = this.tall,
      going = Math.sin(Math.PI * clamp(x / FAR)); // on the way from one to the other
    this.town.box = [x - 16, x + 16, -7, tall && there ? 32 : 27, 9];
    this.last = {
      ...o,
      cam,
      print: this.prints[+there].ink,
      printAt: this.prints[+there].at,
      line: there ? [set.pairline[0] + FAR, ...set.pairline.slice(1)] : set.line,
      ink: [0.012, 0.026, 0.13],
      away: [x + 0.7, there && tall ? 9 : 5, set.wide - 5 * going, set.deep],
      crowd: o.crowd ?? [0, 0, 0, 0],
      blur: set.blur,
      edge: tall ? [0.03, mix(0.05, 0.3, film), 0.03, mix(0.26, 0.24, film)] : [0.05, mix(0.05, 0.27, film), 0.05, mix(0.21, 0.24, film)],
    };
    return this.last;
  }
  /** The town of the sentence. */
  first(t, o) {
    const { set, plan: p, marble: m } = this,
      e = soft(this.turnover),
      b = this.now,
      a = this.turnover < 1 ? this.before : b,
      T = this.setting(m.x),
      slow = this.setting(m.slow),
      [ox, oy] = set.open,
      r = 0.42,
      at = (T) => [1 / T, first(this.gaps[a], T), first(this.gaps[b], T), a === b ? +(this.before !== undefined) : e],
      rest = (T) => mix(this.gaps[a].rest(T), this.gaps[b].rest(T), a === b ? 1 : e);
    // a chosen word flies to the end of the sentence
    const { lift } = this.blocks;
    for (let i = 0; i < ROUNDED; i++) {
      const q = 4 * i,
        f = i < NAMED ? soft(this.off[i]) : 0,
        w = p.size[q];
      lift[q] = f * (ox + 0.28 + w - p.at[q]);
      lift[q + 1] = f * (oy - p.at[q + 1]);
      lift[q + 2] = this.up[i] + (f ? 3.6 * Math.sin(Math.PI * f) : 0);
    }
    // the sweep: all but four flow together into one block
    const flows = this.plain(t, N.NOTE, 0, 0.74),
      swap = a === b ? +(this.before !== undefined) : soft((this.turnover - 0.3) / 0.4);
    this.main = { of: this.blocks, t: at(T), late: at(slow), wood: WOOD, swap, words: this.words, pour: [...set.rest, flows, K], only: flows === 1 ? K : 0 };
    o.blocks.push(this.main);
    const grown = this.part(t, N.NOTE, 0.12, 0.78),
      [hw, hd] = [2.9, 0.9],
      high = (share) => (share * WOOD) / (4 * hw * hd);
    if (grown) {
      const h = high(rest(T));
      this.box.sizes[2] = this.box.sizes[3] = 1;
      o.blocks.push({ of: this.box, t: [0, 0, 0, 1], wood: 1, grow: h * grown, shift: [...set.rest, 0], words: this.label_ });
      if (this.mode === 'turn') {
        const [lo, hi] = this.gap.allows(T, false),
          [lo2, hi2] = this.gap.allows(T, true),
          u = soft(this.laid),
          [z0, z1] = [mix(lo, lo2, u), mix(hi, hi2, u)].map(high);
        o.panes.push({ at: [...set.rest, Math.max(0.01, z0 - 0.015), 0.02], half: [hw + 0.16, hd + 0.16, Math.max(0.03, z1 - z0 + 0.03) / 2] });
      }
    }
    // the sentences: the pile, and the one that is told
    const n = this.gaps.length,
      { strips } = this,
      [qx, qy] = set.pile,
      down = this.tall ? 1 : 0;
    const away = down * this.part(t, N.NOTE, 0.3, 0.7);
    for (let k = Math.min(n - 1, 4); k > 0; k--) o.strips.push(this.put(strips[(b + k) % n], qx + [0, 0.3, -0.25, 0.15][k - 1] - 14 * away, qy + [0, 0.13, -0.1, 0.22][k - 1], [0.05, -0.035, 0.12, 0.01][k - 1], 0.012 + 0.07 * (4 - k), 0.16, SMALL));
    o.strips.push(this.put(strips[b], mix(qx, ox - strips[b].length, e), mix(qy, oy, e), mix(0.05, -0.012, e) - 0.1 * Math.sin(Math.PI * e), 0.012 + 0.3 * (1 - e) + 1.1 * Math.sin(Math.PI * e), 0.13, mix(SMALL, 1, e)));
    if (this.turnover < 1) o.strips.push(this.put(strips[a], ox - strips[a].length - 26 * e * e, oy - 1.2 * e, -0.012 - 0.1 * e, 0.012 + 0.25 * Math.sin(Math.PI * Math.min(1, 2 * e)), 0.13, 1));
    // the note: it is laid down from the visitor's side
    const comes = this.part(t, N.NOTE, 0.6, 0.9),
      then = this.part(t, N.NOTE, 0.74, 1),
      hop = 0.7 * Math.sin(Math.PI * e),
      note = this.notes[e > 0.5 ? b : a],
      [nx, ny] = set.note;
    let end = 0;
    if (comes) {
      const four = this.tagOf(note.four),
        tag = this.tagOf(note.rest);
      end = nx + TAG * four.length + 0.2;
      o.strips.push(this.put(four, nx, ny - 12 * (1 - comes), 0.012 - 0.2 * (1 - comes), 0.012 + 1.2 * Math.sin(Math.PI * comes) + hop, 0.1, TAG));
      if (then) o.strips.push(this.put(tag, set.under?.[0] ?? end, (set.under?.[1] ?? ny + 0.04) - 12 * (1 - then), -0.03 + 0.2 * (1 - then), 0.014 + 1.2 * Math.sin(Math.PI * then) + hop, 0.1, TAG));
    }
    // the second number: blank paper, until the roller has gone over it
    const ready = this.part(t, N.NEW, 0, 0.01) || (t >= this.length ? 1 : 0),
      rolls = this.part(t, N.NEW, 0.6, 0.92);
    if (ready) {
      const s = this.tagOf(note.second),
        u = soft(this.laid),
        [sx, sy] = set.second,
        long = TAG * s.length;
      this.wet = long;
      const at = this.put(s, mix(sx, set.under ? sx - 0.12 : end, u), mix(sy, set.under ? sy - 0.05 : ny - 0.62, u), mix(-0.05, 0.02, u), 0.012 + 0.8 * Math.sin(Math.PI * u) + hop, 0.08, TAG, 1 - clamp(rolls * 1.35 - 0.15));
      o.strips.push(at);
      o.second = at;
    }
    if (set.roller) {
      // it makes room for the rest; later it goes over the paper from the right to the left, and back
      const [a, b] = [set.roller, set.put],
        aside = this.part(t, N.NOTE, 0, 0.3),
        [sx, sy] = set.second,
        u = clamp(rolls * 1.35 - 0.15),
        on = this.part(t, N.NEW, 0.44, 0.66) * (1 - this.part(t, N.NEW, 0.97, 1)),
        lies = a.map((v, i) => mix(v, b[i], aside));
      o.meshes.push({ shape: this.roller, at: [mix(lies[0], sx + (this.wet ?? 3) * (1 - u), on), mix(lies[1], sy, on), mix(lies[2], 0, on), 0] });
    }
    // the marble
    const q = -m.turn,
      tilt = 0.5,
      [lx, ly, ll] = set.line;
    o.balls.push({ at: [lx + m.x * ll, ly, r - 0.07], r, roll: [Math.cos(q), 0, Math.sin(q), Math.sin(q) * Math.sin(tilt), Math.cos(tilt), -Math.cos(q) * Math.sin(tilt), -Math.sin(q) * Math.cos(tilt), Math.sin(tilt), Math.cos(q) * Math.cos(tilt)] });
    o.crowd = [set.town, 7.8, 0.62 * clamp((this.gap.shares(T)[NAMED] / this.gap.shares(DARING)[NAMED]) ** 0.7) * (1 - this.part(t, N.NOTE, 0, 0.45)), 0];
  }
  /** The two towns with the same note. */
  second(t, o) {
    const { set } = this,
      careful = (t) => this.part(t, N.STRICT, 0.04, 0.72) * (1 - this.part(t, N.DRAW, 0, 0.42)),
      d = careful(t),
      T = this.setting(d),
      slow = this.setting(careful(t - 0.22)),
      { four, few, many, rest } = PAIR,
      opens = this.plain(t, N.OPEN),
      sum = [(T) => whole([...four, ...few], T), (T) => whole(four, T, many, rest / many)],
      at = (k, T) => [1 / T, 1 / sum[k](T), 1 / sum[k](T), 0],
      home = set.towns.map(([x, y]) => [x + FAR, y, 0]),
      put = (0.4 * TEAWOOD) / (4 * 2.3 * 0.9);
    [this.few, this.many].forEach((of, k) => {
      o.blocks.push({ of, t: at(k, T), late: at(k, slow), wood: TEAWOOD, words: this.own, shift: home[k], pour: [0.7, 5, 1 - opens, K], only: opens ? 0 : K });
      const left = 1 - this.part(t, N.OPEN, 0.05, 0.62);
      if (left) o.blocks.push({ of: this.boxes[k], t: [0, 0, 0, 1], grow: put * left, shift: [home[k][0] + 0.7, home[k][1] + 5, 0], words: this.label_ });
      const [x, y] = home[k],
        note = this.tagOf('tea 30   coffee 10   milk 10   cocoa 10'),
        tag = this.tagOf('the rest 40'),
        all = TAG * (note.length + tag.length) + 0.2,
        l = x - all / 2;
      o.strips.push(this.put(note, l, y + 0.5, [0.012, -0.015][k], 0.012, 0.1, TAG));
      o.strips.push(this.put(tag, l + TAG * note.length + 0.2, y + 0.52, [-0.03, 0.02][k], 0.012, 0.1, TAG));
      // what the rest becomes lies beside it, and is laid on the note then
      const lies = this.part(t, N.STRICT, 0.7 + 0.06 * k, 0.94 + 0.06 * k),
        goes = this.part(t, N.SECOND, 0.1 * k, 0.85 + 0.15 * k),
        s = this.tagOf(`careful: ${['25', '0.0013'][k]}`);
      if (lies) o.strips.push(this.put(s, mix(l + all - TAG * s.length - 2.2, l + all - TAG * s.length + 0.15, goes), mix(y - 0.85, y - 0.2, goes) - 14 * (1 - lies), [0.06, -0.05][k] * (1 - goes), 0.02 + 1.3 * Math.sin(Math.PI * lies) + Math.sin(Math.PI * goes), 0.1, TAG));
    });
    const [lx, ly, ll] = set.pairline,
      r = 0.42;
    o.balls.push({ at: [lx + FAR + d * ll, ly, r - 0.07], r, roll: [Math.cos((d * ll) / r), 0, -Math.sin((d * ll) / r), 0, 1, 0, Math.sin((d * ll) / r), 0, Math.cos((d * ll) / r)] });
    // two draws from each rest: on the left both fall on one word, on the right on two grains far from each other
    const [a, z] = this.moves[N.DRAW],
      s = t - mix(a, z, 0.3),
      top = (0.1 * TEAWOOD) / (1.55 * 0.92),
      { at: p } = this.few,
      w = 4 * 6,
      left = [p[w] + home[0][0], p[w + 1] + home[0][1]];
    [[left[0] - 0.36, left[1] - 0.05, top, 0], [home[1][0] - 0.9, home[1][1] + 7.3, 0.03, 0.12], [left[0] + 0.3, left[1] + 0.08, top, 0.42], [home[1][0] + 3, home[1][1] + 9.6, 0.03, 0.55]].forEach(([x, y, h, later]) => {
      const f = falls(s - later, h + 0.3);
      if (f !== null) o.balls.push({ at: [x, y, f], r: 0.3, glass: [0.8, -0.5, -0.7] });
    });
  }
  /** The word under the pointer, and its chance. */
  label() {
    const i = this.on;
    if (i < 0 || this.mode === 'film') return null;
    const T = this.setting(this.marble.x),
      p = i < NAMED ? this.gap.shares(T)[i] : first(this.gap, T) * Math.exp(this.z[this.now][i] / T),
      n = 1 / p,
      round = 10 ** Math.floor(Math.log10(n)),
      many = p >= 0.0095 ? `${Math.round(100 * p)} in 100` : n < 1e9 ? `1 in ${(Math.round(n / round) * round).toLocaleString('en')}` : 'almost never',
      o = 4 * i,
      { at } = this.plan,
      { lift } = this.blocks;
    return { at: [at[o] + lift[o], at[o + 1] + lift[o + 1], this.heightOf(i) + lift[o + 2]], html: `<b>${i < NAMED ? this.gap.w[i].replace(/</g, '&lt;') : 'a rarer word'}</b> ${many}` };
  }
}
