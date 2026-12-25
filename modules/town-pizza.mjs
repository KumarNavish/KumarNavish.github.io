/* The town of food photos. Each photo that the app searches is one block, and photos of one dish stand together. The red pin is the place that the app remembers
 * for pizza; a brass ring round it holds the 60 photos that are nearest to it. An update moves every block, and the pin stays.
 * Then a second place on the same table: a thread between two places, and two pins on it that are pulled apart as the kept photos are practised.
 * Measured: who stands in the ring, before and after the update at each of the three places of the ring (data/drift, one small program); how far all other
 * photos and the five kept pizzas moved, seen in one plane (ways); the places of the two pins on the thread and the 15 and 35 of 100 (TRUST, TEST).
 * Laid out for the eye: where in or outside the ring a photo stands (scripts/pizza-table.mjs), how high a block is, and the second place around its thread. */
import { clamp, floor, mix, Town, TownFilm } from './town-film.mjs';

/* ---------- what was measured ---------- */
/** For each of the four amounts of practice (old photos shown again in each step): the best place on the thread and that of the usual rule, in 100 parts of the
 * way from where all other photos went to where the kept ones went. */
export const TRUST = [
  { shown: 0, best: 77, usual: 78 },
  { shown: 4, best: 57, usual: 95 },
  { shown: 16, best: 18, usual: 97 },
  { shown: 64, best: 15, usual: 97 },
];
/** Right answers in 100, 100 dishes learned in 50 steps. */
export const TEST = { alone: 14.7, own: 35 };

/* ---------- where things stand, in the town ---------- */
export const R = 5; // the ring
const UNIT = R / 7.78, // one measured unit of a way
  LEAN = (-17 * Math.PI) / 180; // so all others go to the right and a little to the front
/** A measured way [along the way of all others, across it] on the table; the pin stands at 0, 0. */
export const spot = ([u, v]) => [UNIT * (u * Math.cos(LEAN) - v * Math.sin(LEAN)), UNIT * (u * Math.sin(LEAN) + v * Math.cos(LEAN))];
/** How wide block i is: the nearer it ever was to the pin, the larger. */
export const side = (i, pizza) => {
  const s = i < 90 ? 0.94 : 0.42 + 0.52 * Math.exp(-(i - 90) / 260);
  return pizza ? Math.max(s, 0.82) : s;
};
/** How far to trust five kept photos in the small program: photos / (photos + 2). */
export const FIVE = 5 / 7;

const rnd = (i, k = 0) => {
    const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return s - Math.floor(s);
  },
  soft = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  hyp = Math.hypot,
  linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const RED = linear('#d2402c'),
  CREAM = ['#fbf7ee', '#f6f0e4', '#fffdf8', '#f3ecdf'].map(linear),
  BLUEISH = linear('#4a66cf'),
  STEEL = [0.55, 0.58, 0.64],
  BRASS = [0.72, 0.42, 0.09];


/* ---------- a block on its way ---------- */
/** Where block i is when the update has come u of its way (0 to 1): [part of its way, height]. It is pushed up, carried, set down and settles; each has its own
 * moment, those that stand together almost the same, and a few come late. */
export function carried(u, i, x, y) {
  const late = 0.42 * clamp((x + 20) / 44) + 0.13 * rnd(i, 1) + (rnd(i, 2) < 0.035 ? 0.09 : 0),
    v = clamp((u * 1.0001 - late) / 0.36);
  if (v <= 0 || v >= 1) return [+(v >= 1), 0];
  const go = soft((v - 0.1) / 0.74),
    up = soft(v / 0.2) * (1 - clamp((v - 0.62) / 0.26) ** 2),
    after = v > 0.88 ? 0.05 * Math.sin(((v - 0.88) / 0.12) * Math.PI) : 0;
  return [go, up * (0.35 + 0.8 * rnd(i, 3)) + after];
}

/* ---------- shapes ---------- */
/** A round thing along a line of points [x, y, z, radius]: corners for town.mesh. */
function tube(o, path, colour, gloss, n = 20) {
  const rings = path.map((p, i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)],
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = hyp(...d) || 1,
      t = d.map((v) => v / l),
      flat = hyp(t[0], t[1]),
      s = flat > 0.02 ? [t[1] / flat, -t[0] / flat, 0] : [1, 0, 0],
      u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]],
      slope = (b[3] - a[3]) / l;
    return Array.from({ length: n + 1 }, (_, k) => {
      const w = (k / n) * 2 * Math.PI,
        q = s.map((v, j) => v * Math.cos(w) + u[j] * Math.sin(w)),
        m = q.map((v, j) => v - slope * t[j]),
        r = hyp(...m);
      return [...q.map((v, j) => p[j] + v * p[3]), ...m.map((v) => v / r), ...colour, gloss];
    });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) o.push(...rings[i + a][k + b]); // prettier-ignore
  return o;
}
const hoop = (r, thick, n = 120) => tube([], Array.from({ length: n + 1 }, (_, k) => ((a) => [r * Math.cos(a), r * Math.sin(a), 0, thick])((k / n) * 2 * Math.PI)), BRASS, 0.85, 10);
const HIGH = 3.1, // a pin
  HEAD = 0.56;
/** A pin with a round lacquered head. */
const pin = (colour, high = HIGH, head = HEAD) =>
  tube(tube([], [[0, 0, 0, 0.012], [0, 0, 0.25, 0.05], [0, 0, high, 0.05]], STEEL, 0.95, 10), Array.from({ length: 17 }, (_, k) => ((a) => [0, 0, high + head * (0.85 - Math.cos(a)), head * Math.sin(a)])((k / 16) * Math.PI)), colour, 0.8, 28); // prettier-ignore
const peg = () => tube([], [[0, 0, 0, 0.13], [0, 0, 0.75, 0.13], [0, 0, 0.8, 0.2], [0, 0, 0.95, 0.2], [0, 0, 1, 0.14], [0, 0, 1.01, 0]], BRASS, 0.9, 16); // prettier-ignore
/** A pizza wheel, lying there: a steel disc, a brass axle, a turned red handle. x along the handle. */
function wheel() {
  const o = [];
  tube(o, [[0, 0, 0.1, 0], [0, 0, 0.1, 0.5], [0, 0, 0.13, 1.18], [0, 0, 0.15, 1.45], [0, 0, 0.17, 1.18], [0, 0, 0.21, 0.5], [0, 0, 0.21, 0]], [0.4, 0.45, 0.56], 0.85, 64); // prettier-ignore
  tube(o, [[0, 0, 0.2, 0.26], [0, 0, 0.36, 0.26], [0, 0, 0.4, 0.2], [0, 0, 0.4, 0]], BRASS, 0.85, 20); // prettier-ignore
  tube(o, [[-0.12, 0, 0.34, 0.09], [0.6, 0, 0.36, 0.1], [1.5, 0, 0.42, 0.11], [2.2, 0, 0.42, 0.11]], STEEL, 0.95, 14); // prettier-ignore
  tube(o, [[1.9, 0, 0.42, 0.14], [1.92, 0, 0.42, 0.24], [2.3, 0, 0.42, 0.26], [2.36, 0, 0.42, 0.2]], BRASS, 0.85, 24); // prettier-ignore
  tube(o, [[2.34, 0, 0.42, 0.27], [2.5, 0, 0.42, 0.35], [2.8, 0, 0.42, 0.37], [3.2, 0, 0.42, 0.31], [3.8, 0, 0.42, 0.33], [4.6, 0, 0.42, 0.4], [5.1, 0, 0.42, 0.4], [5.45, 0, 0.42, 0.29], [5.55, 0, 0.42, 0.1], [5.56, 0, 0.42, 0]], [0.55, 0.075, 0.035], 0.34, 32); // prettier-ignore
  return o;
}
/** A mesh whose corners change. */
function moving(town, corners) {
  const { gl } = town,
    shape = town.mesh(new Array(corners * 10).fill(0)),
    b = gl.createBuffer(),
    data = new Float32Array(corners * 10);
  gl.bindVertexArray(shape.v);
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  [3, 3, 4].forEach((n, i) => gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, [0, 12, 24][i]));
  return {
    shape,
    set(list) {
      data.fill(0);
      data.set(list.slice(0, data.length));
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    },
  };
}
const LINKS = 22,
  NEEDLE = 1.1, // so high the kept photos stand over the town
  /** A thread from a to b that hangs a little. */
  strung = (a, b, sag, thick, colour) =>
    tube([], Array.from({ length: LINKS + 1 }, (_, k) => ((u) => [...[0, 1, 2].map((j) => mix(a[j], b[j], u) - (j === 2 ? 4 * u * (1 - u) * sag : 0)), thick])(k / LINKS)), colour, 0.36, 7); // prettier-ignore

/* ---------- print ---------- */
const SERIF = 'Fraunces, FrauncesLike, Georgia, serif',
  sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
/** Small cards that stand, all twice as wide as high; the texture has 4 x 4 square cells. */
const CARDS = [
  ['pizza', RED],
  ...['22', '16', '26'].map((n) => [n + ' of 60|are pizza']),
  ['best place', BLUEISH],
  ['what programs|do now', RED],
  ['your pin'],
  ['other pizzas'],
  ['where the kept|pizzas went'],
  ['where all other|photos went'],
  ...[TEST.alone, TEST.own].map((n) => [Math.round(n) + ' of 100|are right']),
  ['never|practised', BLUEISH],
];
const CARD = (s) => CARDS.findIndex(([t]) => t.startsWith(s));
function cards() {
  const c = sheet(2048, 2048),
    g = c.getContext('2d');
  g.fillStyle = '#fffdf7';
  g.fillRect(0, 0, 2048, 2048);
  CARDS.forEach(([s, colour], k) => {
    g.save();
    g.translate(((k % 4) + 0.5) * 512, (Math.floor(k / 4) + 0.5) * 512);
    g.scale(0.5, 1); // twice as wide on the card
    g.fillStyle = colour ? `rgb(${colour.map((v) => Math.round(255 * v ** (1 / 2.2) * 0.86))})` : '#1b2a63';
    g.textAlign = 'center';
    const parts = s.split('|');
    let size = parts.length > 1 ? 200 : 300;
    g.font = `500 ${size}px ${SERIF}`;
    size *= Math.min(1, 900 / Math.max(...parts.map((p) => g.measureText(p).width)));
    g.font = `500 ${size}px ${SERIF}`;
    parts.forEach((p, i) => g.fillText(p, 0, (i - (parts.length - 1) / 2) * size * 1.02 + 0.3 * size));
    g.restore();
  });
  return c;
}

/* ---------- the film ---------- */
/** One movement and one sentence at a time. */
export const beats = [
  { go: 1.2, part: 'What it does', say: 'You type pizza. The app looks around<br>the place it remembers for pizza.' },
  { go: 1, say: '<b>22</b> of the 60 nearest are pizza.<br>By luck, it would be two or three.' },
  { go: 3.1, part: 'The problem', say: 'An update taught it 20 new dishes.<br>Every photo moved, but the pin stayed.' },
  { go: 1, say: 'Now the pin finds only <b>16</b>.' },
  { go: 2.1, part: 'Two guides', say: 'Two guides: how all other photos moved,<br>and how five kept pizzas moved.', also: 'The new place for the pin<br>lies between these two.' },
  { go: 2.2, say: 'The pin goes between them and finds <b>26</b>.<br>How far to trust the kept photos?' },
  { go: 2.4, part: 'What we found', say: 'Red is what programs do now.<br>Blue is the best place.' },
  { go: 4, say: 'With practice, the two go apart: the program<br>knows the kept photos by heart.' },
  { go: 2.1, part: 'The idea', say: 'So keep one photo in ten apart.<br>Never practised, it shows how far to trust.' },
  { go: 2.2, part: 'The test', say: 'Test with 100 dishes. If no place is moved,<br><b>15</b> of 100 are right. This way, <b>35</b>.' },
];
const [LOOK, COUNT, UPDATE, LESS, GUIDES, BETWEEN, THREAD, APART, KEEP_ONE, PROOF] = Array(10).keys();
const BENCH = -26, // the second place on the table: its thread lies along this y
  STOPS = 3; // the marble goes from 0 to 3
/** Something practised p (0 to 3, also between the four): the two places in 100 parts of the thread. */
export function trust(p) {
  const k = Math.min(STOPS - 1, Math.floor(p)),
    u = soft(p - k);
  return { best: mix(TRUST[k].best, TRUST[k + 1].best, u), usual: mix(TRUST[k].usual, TRUST[k + 1].usual, u) };
}
/** It falls and springs up once, a little. u: 0 to 1. */
const fallen = (u, from) => {
  u = clamp(u);
  return u < 0.7 ? from * (1 - (u / 0.7) ** 2) : 0.09 * Math.sin(((u - 0.7) / 0.3) * Math.PI);
};
const hop = (u) => Math.sin(Math.PI * clamp(u));

export class PizzaTown extends TownFilm {
  /** D: drift.json; pics: { near, far, kept }: the pictures. */
  constructor(D, pics) {
    super(beats);
    Object.assign(this, { D, pics });
    this.n = D.kind.length;
    this.pizza = D.kind.map((k) => D.names[k] === 'Pizza');
    this.inside = Object.fromEntries(Object.entries(D.found).map(([k, l]) => [k, new Map(l.filter((i) => this.pizza[i]).map((i, n) => [i, n]))]));
    this.others = spot(D.ways.others);
    this.photos = D.ways.photos.map(spot);
    this.aim = [0, 1].map((k) => this.photos.reduce((s, p) => s + p[k], 0) / this.photos.length);
    this.five = this.others.map((v, k) => mix(v, this.aim[k], FIVE));
    this.high = D.kind.map((_, i) => (this.pizza[i] ? 0.5 + 0.06 * rnd(i, 5) : 0.17 + 0.12 * rnd(i, 5)));
    this.half = D.kind.map((_, i) => side(i, this.pizza[i]) / 2);
    // where there is no room for two side by side, one lies on the other
    this.rest = D.table.map((t) => {
      const z = new Float32Array(this.n);
      for (let i = 0; i < this.n; i++)
        for (let j = 0; j < i; j++)
          if (Math.max(Math.abs(t[2 * i] - t[2 * j]), Math.abs(t[2 * i + 1] - t[2 * j + 1])) / 100 < this.half[i] + this.half[j] - 0.06) z[i] = Math.max(z[i], z[j] + this.high[j] + 0.004);
      return z;
    });
    this.limits = { yaw: [-50, 34], pitch: [-16, 34], far: [0.45, 1.12] };
    // the hand: how far the update has come by it, the marble, what is under the pointer
    this.U = 0;
    this.marble = { x: 0, v: 0, held: null };
    this.hover = -1;
    this.up = new Float32Array(this.n);
    // in "Your turn": how often practised, the visitor's pin at each of the four, and what has been shown
    this.yours = { x: 1 / STOPS, v: 0, held: null, pin: 50, guess: [50, 50, 50, 50], told: [false, false, false, false], shown: 0, in: 0, grip: null };
  }

  /* ---------- once ---------- */
  open(canvas) {
    this.build(new Town(canvas));
  }
  build(town) {
    this.town = town;
    const { D } = this,
      large = [...Array(330).keys(), ...D.near],
      is = new Set(large),
      small = [...Array(this.n).keys()].filter((i) => !is.has(i));
    this.seat = [large.filter((i) => !this.pizza[i]), large.filter((i) => this.pizza[i]), small];
    this.sheets = [town.photos(this.pics.near), town.photos(this.pics.far)];
    const NEAR = [20, Math.ceil((large.length + 20) / 20)],
      tile = (w, h, colour, photo, k) => ({ w, h, colour, photo, turn: (rnd(k, 6) - 0.5) * 0.11 }),
      pale = (k) => CREAM[Math.floor(rnd(k, 7) * 4)];
    this.groups = this.seat.map((l, g) => this.stand(l.map((i, j) => tile(2 * this.half[i], this.high[i], g === 1 ? RED : pale(i), g > 1 ? j : large.indexOf(i), i)), this.sheets[+(g > 1)], g > 1 ? [32, Math.ceil(l.length / 32)] : NEAR)); // prettier-ignore
    // the 20 new dishes; the kept pizzas on their needles; and on the second place: the crowd, ten kept ones, other pizzas
    this.fresh = this.stand(Array.from({ length: 20 }, (_, k) => tile(0.62, 0.3, BLUEISH, large.length + k, k + 50)), this.sheets[0], NEAR);
    const kept = town.photos(this.pics.kept);
    this.five_ = this.stand(Array.from({ length: 5 }, (_, k) => tile(1.15, 0.14, RED, k, k + 80)), kept, [6, 3]);
    this.crowd = this.stand([...Array(90).keys()].filter((i) => !this.pizza[i]).filter((_, k) => k % 5 === 1).slice(0, 10).map((i, k) => tile(0.94, 0.24 + 0.1 * rnd(k, 5), pale(k), i, k + 100)), this.sheets[0], NEAR); // prettier-ignore
    this.ten = this.stand(Array.from({ length: 10 }, (_, k) => tile(0.94, 0.5 + 0.05 * rnd(k, 5), k === 9 ? BLUEISH : RED, k, k + 130)), kept, [6, 3]);
    this.free = this.stand(Array.from({ length: 7 }, (_, k) => tile(0.94, 0.5 + 0.05 * rnd(k, 8), RED, 10 + k, k + 160)), kept, [6, 3]);
    // the test: a hundred answers; so many are right in the end, and which ones is an example
    const order = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => rnd(a, 21) - rnd(b, 21)),
      dish = [...Array(330).keys()].filter((i) => !this.pizza[i]);
    this.answers = this.stand(order.map((n, i) => ({ ...tile(0.92, n < TEST.alone ? 0.95 : 0.1, n < TEST.own ? BLUEISH : pale(i), dish[(i * 7) % dish.length], i + 200), then: n < Math.round(TEST.own) ? 0.95 : 0.1 })), this.sheets[0], NEAR); // prettier-ignore
    this.answers.of.lift.forEach((_, j, l) => j % 4 === 0 && ((l[j] = ((j / 4) % 10) * 1.1 - 4.95), (l[j + 1] = BENCH + 0.6 + (4.5 - Math.floor(j / 40)) * 1.1)));
    const flag = { w: 1.5, d: 0.035, h: 0.72 },
      card = { w: 2.5, d: 0.05, h: 1.25 };
    this.papers = this.stand(
      [
        [flag, 'pizza'],
        [card, '22'],
        [{ ...flag, w: 1.9 }, 'best'],
        [{ ...flag, w: 2.2, h: 1.05 }, 'what programs'],
        [{ ...flag, w: 1.9 }, 'your'],
        [{ ...card, w: 3, h: 1.35 }, 'where all'],
        [{ ...card, w: 3, h: 1.35 }, 'where the kept'],
        [{ ...card, w: 2.7, h: 0.95 }, 'other'],
        [card, Math.round(TEST.alone) + ' of 100'],
        [{ ...flag, w: 1.7 }, 'never'],
      ].map(([p, s]) => ({ ...p, colour: CREAM[2], kind: 5, photo: CARD(s) })),
      town.photos(cards()),
      [4, 4],
    );
    this.ring = town.mesh(hoop(R, 0.075));
    this.pins = { red: town.mesh(pin(RED)), blue: town.mesh(pin(BLUEISH, 2.1, 0.42)), usual: town.mesh(pin(RED, 2.1, 0.42)), white: town.mesh(pin([0.86, 0.87, 0.9], 2.1, 0.42)) };
    this.post = town.mesh(tube([], [[0, 0, 0, 0.045], [0, 0, NEEDLE + 0.02, 0.045]], STEEL, 0.95, 8)); // prettier-ignore
    this.peg = town.mesh(peg());
    this.wheel = town.mesh(wheel());
    this.threads = [LINKS, LINKS, LINKS, 5 * LINKS, LINKS].map((n) => moving(town, n * 7 * 6));
  }
  /** Blocks, all of them loose: [{ w, d, h, then: its other height, turn, colour, kind, photo }]; what town.frame needs to draw them. */
  stand(l, photos, grid) {
    const at = new Float32Array(4 * l.length),
      size = new Float32Array(4 * l.length),
      look = new Float32Array(4 * l.length);
    l.forEach((b, j) => {
      at.set([0, 0, b.turn ?? 0, rnd(j, 9)], 4 * j);
      size.set([b.w / 2, (b.d ?? b.w) / 2, b.h, b.then ?? b.h], 4 * j);
      look.set([...b.colour, b.kind ?? 4], 4 * j);
    });
    const of = this.town.blocks({ at, size, look, near: l.length, fine: l.length < 700 ? l.length : 0 });
    l.forEach((b, j) => (of.lift[4 * j + 3] = b.photo));
    return { of, t: [0, 0, 0, 0], photos, grid };
  }

  /* ---------- for each size of the window ---------- */
  lay(w, h, tall) {
    this.tall = tall;
    this.below = w <= 1100; // the question stands lower, over the town
    const cam = (x, y, far, yaw, pitch, up = 0.12, wide = 21, deep = 17.5, blur = 0.13) => ({ at: [x, y, 0], far, yaw, pitch, lens: 24, shift: [0, up], away: [x, y + 0.5, wide, deep], blur }),
      bench = (x, y, ...o) => cam(x, BENCH + y, ...o);
    this.set = tall
      ? {
          pin: [0.2, 7.2], line: [-2, -2.6, 4, 0.17], count: [-2.8, 0.1], wheel: null, half: 2.6, dial: [-2.6, BENCH - 4.7, 5.2, 0.15],
          open: cam(0.2, 5.6, 62, -6, 48, 0.02, 13, 19), pin_: cam(0.2, 6.6, 58, -6, 46, 0.14, 14, 14), all: cam(0.4, 6, 66, -8, 48, 0.14, 15, 19),
          guides: { ...cam(2, 8, 55, 4, 48, 0.14), away: [2, 11.4, 12, 7.6] }, bench: bench(0, 0.6, 62, -4, 40, 0.14, 11, 11), proof: bench(0, 0.4, 68, -6, 48, 0.14, 13, 13), turn: bench(0, 0.2, 62, -4, 40, 0.16, 11, 11),
        }
      : {
          pin: [0.9, 6.6], line: [-1.6, -2.7, 5, 0.17], count: [-7.4, -0.9], wheel: [9.4, -1.2], half: 5.6, dial: [-3.6, BENCH - 3.7, 7.2, 0.17],
          open: cam(0.9, 4.9, 44, -11, 41, 0.03), pin_: cam(-0.4, 5.2, 34, -8, 40, 0.16), all: cam(0.9, 5.4, 45, -13, 42, 0.12),
          guides: { ...cam(2.2, 7.6, 32, 4, 45, 0.12), away: [2.2, 11.2, 17, 7.4] }, bench: bench(0, 0.4, 33, -5, 33, 0.12, 15, 13), proof: bench(0.2, 0.6, 35, -9, 42, 0.17, 15, 13), turn: bench(0, 0, 31.5, -5, 33, h < 700 ? 0.16 : 0.1, 15, 13),
        }; // prettier-ignore
    this.set.less = this.blend(this.set.all, this.set.pin_, 0.45);
    this.cams = ['pin_', 'pin_', 'all', 'less', 'guides', 'guides', 'bench', 'bench', 'bench', 'proof'].map((k) => this.set[k]);
    this.prints = [this.print(this.prints?.[0], this.set.line, [['before the', 'update'], ['after the', 'update']]), this.print(this.prints?.[1], this.set.dial, ['never', 'a little', 'often', 'all the time'], 'how often the kept photos are practised')];
  }
  /** What is printed round a line on the table: its two ends beside it, or a word for each stop under it and what it is. */
  print(old, [x, y, l], words, title) {
    const w = this.tall ? 9 : 17,
      h = w / 4,
      at = [x + l / 2 - w / 2, y - h * (this.tall ? 0.9 : 0.62), w, h],
      c = sheet(2048, 512),
      g = c.getContext('2d'),
      u = 2048 / w,
      put = (s, a, b, side) => ((g.textAlign = side), g.fillText(s, (a - at[0]) * u, (at[1] + h - b) * u));
    g.fillStyle = '#000';
    g.fillRect(0, 0, 2048, 512);
    g.fillStyle = '#fff';
    const size = this.tall ? 0.52 : 0.6;
    g.font = `500 ${(title ? 0.8 : 1) * size * u}px ${SERIF}`;
    if (title) {
      words.forEach((s, k) => {
        const a = x + (k / STOPS) * l;
        g.beginPath();
        g.arc((a - at[0]) * u, (at[1] + h - y + 0.42) * u, 0.045 * u, 0, 7);
        g.fill();
        put(s, a, y - 1.02, 'center');
      });
      put(title, x + l / 2, y - 1.72, 'center');
    } else if (this.tall) words.forEach((pair, k) => pair.forEach((s, n) => put(s, x + k * l + (k ? 1.4 : -1.4), y - 0.95 - 0.55 * n, k ? 'right' : 'left')));
    else words.forEach((pair, k) => put(pair.join(' '), x + k * l + (k ? 0.72 : -0.72), y - 0.17, k ? 'left' : 'right'));
    return { ink: this.town.ink(c, old?.ink), at };
  }

  /* ---------- the hand ---------- */
  /** A marble in its groove that runs from 0 to 1, with so many resting places: it follows the finger, and rolls to the nearest place when it is let go. */
  roll(m, dt, stops) {
    const was = m.x;
    if (m.held !== null) {
      m.goal = undefined;
      m.v += (m.held - m.x) * 420 * dt - m.v * 34 * dt;
      m.x += m.v * dt;
    } else {
      const to = m.goal ?? Math.round(clamp(m.x + 0.1 * m.v) * (stops - 1)) / (stops - 1);
      if (Math.abs(to - m.x) < 0.002 && Math.abs(m.v) < 0.03) ((m.x = to), (m.v = 0), (m.goal = undefined));
      else {
        m.v += (to - m.x) * 46 * dt - m.v * 10 * dt;
        m.x += m.v * dt;
      }
    }
    if (m.x < 0 || m.x > 1) ((m.x = clamp(m.x)), (m.v *= -0.25));
    return m.x !== was;
  }
  step(dt) {
    const { marble: m, yours: me, up } = this;
    let moved = false;
    if (this.mode === 'open') {
      moved = this.roll(m, dt, 2);
      // the town is heavy: it needs its time, however quick the marble is
      const go = m.x - this.U;
      if (go) ((this.U += Math.sign(go) * Math.min(Math.abs(go), dt / 2.6)), (moved = true));
    } else if (this.U || m.x) {
      m.held = null;
      m.v = 0;
      this.U = Math.max(0, this.U - dt / 0.8);
      m.x = Math.max(0, m.x - dt / 0.8);
      moved = true;
    }
    for (let i = 0; i < this.n; i++) {
      const to = i === this.hover ? 0.16 : 0;
      if (up[i] === to) continue;
      up[i] = Math.abs(up[i] - to) < 0.003 ? to : mix(up[i], to, 1 - Math.exp(-dt * 16));
      moved = true;
    }
    if (this.mode === 'turn') {
      if (me.in < 1) ((me.in = Math.min(1, me.in + dt / 2)), (moved = true));
      if (this.roll(me, dt, STOPS + 1)) moved = true;
      const k = Math.round(me.x * STOPS),
        rests = me.held === null && Math.abs(me.x * STOPS - k) < 0.02;
      // at another place of the marble the visitor's pin stands where it was put there
      if (me.grip !== 'pin' && Math.abs(me.pin - me.guess[k]) > 0.01) ((me.pin = Math.abs(me.pin - me.guess[k]) < 0.1 ? me.guess[k] : mix(me.pin, me.guess[k], 1 - Math.exp(-dt * 9))), (moved = true));
      const to = +(me.told[k] && rests && me.grip !== 'pin');
      if (me.shown !== to) ((me.shown = clamp(me.shown + Math.sign(to - me.shown) * (dt / 0.9))), (moved = true));
    } else if (me.in) {
      Object.assign(me, { in: 0, x: 1 / STOPS, v: 0, held: null, grip: null, shown: 0, pin: 50, guess: [50, 50, 50, 50], told: [false, false, false, false] });
    }
    return moved;
  }
  /** The visitor's place on the thread, 0 to 100, has been let go: now the best one is shown. */
  guess(k, v) {
    const me = this.yours;
    me.guess[k] = v;
    me.told[k] = true;
  }
  get at_() {
    return Math.round(this.yours.x * STOPS);
  }
  tell() {
    const me = this.yours,
      k = this.at_,
      often = ['never practised', 'practised a little', 'practised often', 'practised all the time'][k];
    if (!me.told[k]) return `The kept photos were ${often}.<br>Where should the pin stand? Pull it.`;
    return `The best place was <b>${TRUST[k].best}</b>, yours is <b>${Math.round(me.guess[k])}</b>.<br>Programs now say <b>${TRUST[k].usual}</b>. Now move the marble.`;
  }
  /** What lies under the pointer: 'marble', 'pin', or the number of a photo. */
  under(ray) {
    const yours = this.mode === 'turn',
      [x, y, l] = yours ? this.set.dial : this.set.line,
      m = yours ? this.yours : this.marble,
      g = floor(ray, 0.35);
    if (hyp(g[0] - x - m.x * l, g[1] - y) < 0.8) return 'marble';
    if (yours) {
      const { eye, d } = ray,
        t = (BENCH - eye[1]) / d[1],
        z = eye[2] + d[2] * t;
      return Math.abs(eye[0] + d[0] * t - this.on(this.yours.pin)) < (z > 1.6 ? 0.7 : 0.45) && z > -0.3 && z < 3.2 ? 'pin' : null;
    }
    if (this.U > 0 && this.U < 1) return null;
    const { table } = this.D,
      [px, py] = this.set.pin,
      tab = table[this.U > 0.5 ? 1 : 0];
    let best = null,
      top = -1;
    for (const h of [0.53, 0.24]) {
      const [a, b] = floor(ray, h);
      for (let i = 0; i < this.n; i++)
        if (this.pizza[i] === h > 0.4 && Math.abs(a - px - tab[2 * i] / 100) < this.half[i] && Math.abs(b - py - tab[2 * i + 1] / 100) < this.half[i] && this.high[i] > top) ((best = i), (top = this.high[i]));
      if (best !== null) return best;
    }
    return null;
  }
  over(ray) {
    const w = ray && this.under(ray);
    this.hover = typeof w === 'number' ? w : -1;
    return typeof w === 'string' ? 'grab' : '';
  }
  label() {
    const i = this.hover;
    if (i < 0 || this.mode !== 'open') return null;
    const tab = this.D.table[this.U > 0.5 ? 1 : 0],
      { pin } = this.set,
      name = this.D.names[this.D.kind[i]],
      ring = this.D.found[this.U > 0.5 ? 'stay' : 'before'].includes(i);
    return { at: [pin[0] + tab[2 * i] / 100, pin[1] + tab[2 * i + 1] / 100, this.high[i] + 0.2], html: `<b>${name}</b>${ring ? ' one of the 60 nearest' : ''}` };
  }
  take(ray) {
    const w = this.under(ray),
      me = this.yours;
    if (typeof w !== 'string') return false;
    this.hover = -1;
    me.grip = w;
    this.pull(ray);
    return true;
  }
  pull(ray) {
    const yours = this.mode === 'turn',
      me = this.yours;
    if (me.grip === 'marble') {
      const [x, , l] = yours ? this.set.dial : this.set.line;
      (yours ? me : this.marble).held = clamp((floor(ray, 0.35)[0] - x) / l);
    } else if (me.grip === 'pin') {
      const { eye, d } = ray;
      me.pin = clamp(50 + (50 * (eye[0] + (d[0] * (BENCH - eye[1])) / d[1])) / this.set.half, 0, 100);
    }
  }
  drop() {
    const me = this.yours;
    if (me.grip === 'pin') this.guess(this.at_, me.pin);
    me.grip = null;
    me.held = this.marble.held = null;
  }
  /** A click on the groove sends the marble there. */
  press(ray) {
    const yours = this.mode === 'turn',
      [x, y, l] = yours ? this.set.dial : this.set.line,
      g = floor(ray, 0);
    if (Math.abs(g[1] - y) > 1.4 || g[0] < x - 4 || g[0] > x + l + 4) return false;
    this.set_((g[0] - x) / l);
    return true;
  }
  /** Sends the marble to the resting place nearest to v, 0 to 1. */
  set_(v) {
    const m = this.mode === 'turn' ? this.yours : this.marble,
      n = this.mode === 'turn' ? STOPS : 1;
    v = Math.round(clamp(v) * n) / n;
    // it is given a push, and rolls
    m.x += Math.sign(v - m.x) * 1e-3;
    return (m.goal = v);
  }
  /** Where the marble goes, for the page's own handle: 1 to 99, so that the handle can always go further. */
  get goes() {
    const m = this.mode === 'turn' ? this.yours : this.marble;
    return Math.round(1 + 98 * (m.goal ?? m.x));
  }
  /** One place further, or back. */
  move(by) {
    const m = this.mode === 'turn' ? this.yours : this.marble,
      n = this.mode === 'turn' ? STOPS : 1;
    return this.set_((m.goal ?? m.x) + by / n);
  }
  key(e) {
    const me = this.yours,
      by = { ArrowLeft: -2, ArrowRight: 2 }[e.key],
      often = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (this.mode !== 'turn') return by ? (this.move(Math.sign(by)), true) : false;
    if (often) return (this.move(often), true);
    if (e.key === 'Enter' && !e.target.closest?.('button,a')) this.guess(this.at_, me.pin);
    else if (by && !e.target.matches?.('input')) me.pin = me.guess[this.at_] = clamp(me.pin + by, 0, 100);
    else return false;
    return true;
  }

  /* ---------- the picture ---------- */
  /** All blocks, when the update has come u of its way; raised(i): how much one is raised. */
  place(u, raised) {
    const { table } = this.D,
      { pin } = this.set;
    this.seat.forEach((l, g) => {
      const { lift } = this.groups[g].of;
      l.forEach((i, j) => {
        const a = 2 * i,
          x = table[0][a] / 100,
          y = table[0][a + 1] / 100,
          [go, high] = u > 0 && u < 1 ? carried(u, i, x, y) : [u, 0];
        lift[4 * j] = pin[0] + mix(x, table[1][a] / 100, go);
        lift[4 * j + 1] = pin[1] + mix(y, table[1][a + 1] / 100, go);
        lift[4 * j + 2] = high + this.up[i] + mix(this.rest[0][i], this.rest[1][i], go) + (raised && this.pizza[i] ? raised(i) : 0);
      });
    });
  }
  /** Card k stands at x, y, z (its foot); photo: what is on it. */
  paper(k, x, y, z, turn, photo) {
    const { of } = this.papers;
    of.lift.set([x, y, z], 4 * k);
    if (photo !== undefined) of.lift[4 * k + 3] = photo;
    of.at[4 * k + 2] = turn;
  }
  /** The place of so many parts of 100 on the thread. */
  on(v) {
    return this.set.half * (v / 50 - 1);
  }
  camera(t) {
    const { set, cams } = this;
    if (this.mode === 'open') return set.open;
    let from = set.open,
      k = this.moves.findIndex(([, b]) => t < b);
    if (this.mode === 'turn') return this.blend(set.proof, set.turn, soft(this.yours.in));
    if (k < 0) return cams.at(-1);
    if (k) from = cams[k - 1];
    return this.blend(from, cams[k], this.part(t, k, 0, [UPDATE, THREAD].includes(k) ? 0.7 : 0.86));
  }
  blend(a, b, u) {
    const m = (x, y) => (Array.isArray(x) ? x.map((v, i) => mix(v, y[i], u)) : mix(x, y, u));
    return a === b || u <= 0 ? a : u >= 1 ? b : Object.fromEntries(Object.keys(a).map((k) => [k, m(a[k], b[k])]));
  }
  scene(t) {
    const film = this.mode !== 'open',
      yours = this.mode === 'turn',
      cam = this.camera(t),
      p = (k, a, b) => (film ? this.part(t, k, a, b) : 0),
      line = (k, a, b) => (film ? this.plain(t, k, a, b) : 0),
      { set } = this,
      far = cam.at[1] < -12, // the second place
      out = { cam, blocks: [], balls: [], strips: [], meshes: [], away: cam.away, blur: cam.blur, edge: this.tall ? [0.03, 0.05, 0.03, film ? 0.2 : 0.3] : [0.05, 0.05, 0.05, this.below && !film ? 0.34 : 0.17] };
    for (let k = 0; k < 10; k++) this.paper(k, 0, 0, -6, 0);
    if (cam.at[1] > -22) this.first(t, out, p, line);
    if (cam.at[1] < -6) this.second(t, out, p, line, yours);
    const dial = this.prints[+far],
      at = far ? set.dial : set.line,
      x = far ? this.practised / STOPS : this.rolled,
      r = 0.42,
      q = -(x * at[2]) / r,
      tilt = 0.5,
      hidden = far ? this.sunk * 1.4 : 1.4 * p(LOOK, 0, 0.7);
    Object.assign(out, { print: dial.ink, printAt: dial.at, faint: clamp(hidden * 1.2), line: hidden > 0.8 ? undefined : [at[0], at[1], at[2], at[3] * (1 - hidden / 0.8)] });
    if (hidden < 1) out.balls.push({ at: [at[0] + x * at[2], at[1], r - 0.07 - hidden], r, roll: [Math.cos(q), 0, Math.sin(q), Math.sin(q) * Math.sin(tilt), Math.cos(tilt), -Math.cos(q) * Math.sin(tilt), -Math.sin(q) * Math.cos(tilt), Math.sin(tilt), Math.cos(q) * Math.cos(tilt)] });
    out.blocks.push(this.papers);
    this.papers.of.placed();
    const [ax, ay, aw, ad] = cam.away;
    this.town.box = [ax - aw, ax + aw, ay - ad, ay + 0.9 * ad, 4.4];
    return (this.now = out);
  }
  /** The town. */
  first(t, out, p, line) {
    const { set, D } = this,
      [px, py] = set.pin,
      u = Math.max(this.U, line(UPDATE, 0.24, 1)),
      go = p(BETWEEN, 0.02, 0.34),
      along = FIVE * p(BETWEEN, 0.4, 0.8),
      [ox, oy] = this.others,
      L = [ox, oy],
      K = this.aim,
      way = [mix(go * L[0], K[0], along), mix(go * L[1], K[1], along)],
      x = px + way[0],
      y = py + way[1],
      lifted = go > 0 && go < 1 ? 1.1 * hop(go) ** 0.7 : 0,
      // the pizzas in the ring are raised, one after another, while they are counted
      told = [line(COUNT, 0, 1) * (1 - p(UPDATE, 0, 0.12)), line(LESS, 0, 1) * (1 - p(GUIDES, 0, 0.3)), line(BETWEEN, 0.74, 1) * (1 - p(THREAD, 0, 0.3))],
      sets = [this.inside.before, this.inside.stay, this.inside.five],
      counted = (i) => {
        let z = 0;
        sets.forEach((s, k) => told[k] > 0 && s.has(i) && (z += 0.34 * soft(told[k] * 2.4 - (1.4 * s.get(i)) / s.size)));
        return z;
      };
    this.rolled = this.mode === 'open' ? this.marble.x : Math.max(this.marble.x, p(UPDATE, 0.16, 0.8));
    this.place(u, counted);
    // while one looks for the pizzas, all others are pale
    const paler = Math.min(0.62, 0.62 * line(COUNT, 0, 0.5) * (1 - p(UPDATE, 0.06, 0.24)) + 0.62 * p(LESS, 0, 0.6) + 0.1 * p(GUIDES, 0, 0.4));
    out.blocks.push(...this.groups.map((g, k) => ({ ...g, paler: k === 1 ? 0.75 * p(GUIDES, 0, 0.3) * (1 - p(BETWEEN, 0.6, 0.86)) : paler })));
    // the 20 new dishes fall down in front
    if (this.mode === 'film') {
      const f = this.fresh.of.lift,
        n = this.tall ? 7 : 20;
      for (let k = 0; k < 20; k++) {
        const v = line(UPDATE, 0.02 + 0.0105 * k, 0.12 + 0.0105 * k);
        f.set([px + (this.tall ? -1 : -6.4) + (k % n) * 0.72 + 0.05 * rnd(k, 11), py - 6.75 - 0.78 * Math.floor(k / n) + 0.1 * rnd(k, 12), v > 0 ? fallen(v, 6) : -3], 4 * k);
      }
      if (t > this.moves[UPDATE][0]) out.blocks.push(this.fresh);
    }
    // the count: its card is turned
    const flips = [clamp((u - 0.4) / 0.25), line(BETWEEN, 0.74, 0.94)],
      n = flips[0] < 0.5 ? 0 : flips[1] < 0.5 ? 1 : 2,
      f = flips[1] > 0 ? flips[1] : flips[0];
    this.paper(0, x + 0.8, y - 0.03, 1.72 + lifted, 0.06);
    this.paper(1, ...set.count, 0.12 * hop(f), -0.12 + Math.PI * (soft(f) > 0.5 ? soft(f) - 1 : soft(f)), CARD(['22', '16', '26'][n]));
    out.meshes.push({ shape: this.pins.red, at: [x, y, 0, lifted] }, { shape: this.ring, at: [x, y, 0, 0.66 + 0.5 * lifted + 0.1 * hop((told[0] || told[1] || told[2]) * 1.0)] });
    if (set.wheel) out.meshes.push({ shape: this.wheel, at: [...set.wheel, 0.62, 0] });
    // the two guides: a brass peg where all others went, five kept photos on needles, and a thread between
    if (this.mode === 'film' && t > this.moves[GUIDES][0] && t < this.moves[THREAD][1]) {
      const a = p(GUIDES, 0, 0.42),
        { lift } = this.five_.of;
      if (a > 0) {
        out.meshes.push({ shape: this.peg, at: [px + L[0], py + L[1], 0, mix(5, 0.1, a)] });
        // from the old place: the way of all others, blue, and of each kept photo, red
        const w = p(GUIDES, 0.2, 0.5);
        if (w > 0) {
          this.threads[4].set(strung([px, py, 0.95], [px + L[0] * w, py + L[1] * w, 0.95], 0.02, 0.045, BLUEISH));
          out.meshes.push({ shape: this.threads[4].shape, at: [0, 0, 0, 0] });
        }
        this.paper(5, px + L[0] + 1.75, py + L[1] - 0.2, mix(5, 0.72, a), 0.1);
      }
      const ways = [];
      this.photos.forEach(([qx, qy], k) => {
        const down = line(GUIDES, 0.04 + 0.05 * k, 0.24 + 0.05 * k),
          v = p(GUIDES, 0.34 + 0.03 * k, 0.72 + 0.03 * k),
          z = down > 0 ? fallen(down, 7) + 0.3 * hop(v) : -5,
          X = px + v * qx + (1 - v) * [0.9, -0.9, 0.5, -0.6, 0][k],
          Y = py + v * qy + (1 - v) * [0.4, 0.5, -0.8, -0.7, 1.1][k];
        lift.set([X, Y, z + NEEDLE], 4 * k);
        if (down > 0) out.meshes.push({ shape: this.post, at: [X, Y, 0, z] });
        if (v > 0) ways.push(...strung([px, py, 0.95], [X, Y, NEEDLE - 0.12 + z], 0.04, 0.03, RED));
      });
      if (ways.length) {
        this.threads[3].set(ways);
        out.meshes.push({ shape: this.threads[3].shape, at: [0, 0, 0, 0] });
      }
      out.blocks.push(this.five_);
      const c = p(GUIDES, 0.55, 0.85);
      if (c > 0) this.paper(6, px + K[0] + 2.9, py + K[1] + 0.5, mix(5, 0.8, c), 0.1);
      const s = p(BETWEEN, 0, 0.34);
      if (s > 0) {
        out.meshes.push({ shape: this.peg, at: [px + K[0], py + K[1], 0, mix(3, 0.1, p(GUIDES, 0.62, 0.8))] });
        this.threads[0].set(strung([px + L[0], py + L[1], 0.95], [px + mix(L[0], K[0], s), py + mix(L[1], K[1], s), 0.95], 0.03, 0.06, [0.8, 0.62, 0.3]));
        out.meshes.push({ shape: this.threads[0].shape, at: [0, 0, 0, 0] });
      }
    }
  }
  /** The thread by itself. */
  second(t, out, p, line, yours) {
    const { half } = this.set,
      y = BENCH,
      me = this.yours,
      q = yours ? me.x * STOPS : [0, 1, 2].reduce((s, k) => s + p(APART, 0.03 + 0.32 * k, 0.29 + 0.32 * k), 0),
      into = p(PROOF, 0, 0.24) * (yours ? 1 - soft(me.in * 1.6) : 1),
      proof = p(PROOF, 0.2, 0.46) * (yours ? 1 - soft(me.in * 1.8) : 1),
      grow = 1 - into,
      down = -5 * into,
      { best, usual } = trust(q),
      apart = p(KEEP_ONE, 0.08, 0.72) * (yours ? 0 : 1),
      ends = half + 0.75,
      shown = yours ? soft(me.shown) : 1, // the answer
      low = (v) => -5 * (1 - v) + down,
      row = 2;
    this.practised = q;
    this.sunk = into;
    if (grow > 0.01) {
      // ten each: at the left end all others, at the right the kept ones; they jump while they are practised
      const jump = yours ? Math.min(1, Math.abs(me.v) * 3) : hop((q % 1) || 0) ** 0.5;
      for (const [g, s] of [[this.crowd, -1], [this.ten, 1]]) for (let k = 0; k < 10; k++) {
        const a = s * (ends + 0.35 + (k % row) * 1.05) + 0.1 * (rnd(k, 31) - 0.5),
          b = y + (Math.floor(k / row) - 2) * 1.05 + 0.1 * (rnd(k, 32) - 0.5),
          z = s > 0 ? 0.42 * jump * Math.max(0, Math.sin(q * 26 + k * 2.1)) : 0;
        g.of.lift.set([a, b, z], 4 * k);
      } // prettier-ignore
      const X = this.on(best),
        Y = y + 4;
      if (apart > 0) {
        const o = 4 * 9,
          l = this.ten.of.lift;
        l.set([mix(l[o], X + 1.65, apart), mix(l[o + 1], Y - 0.55, apart), 1.6 * hop(apart)], o);
      }
      for (let k = 0; k < 7; k++) {
        // every one follows a little later than the one before
        const own = this.on(trust(clamp(q - 0.05 * k * hop(q % 1), 0, STOPS)).best);
        this.free.of.lift.set([own + [0, -1.05, 0.5, -0.55, 1.05, -0.05, 1.1][k] + 0.06 * rnd(k, 33) - 0.25, Y + [0, 0.05, 1.04, 1.02, 0.08, -1.02, -1][k] * (k > 4 ? 0 : 1) + (k > 4 ? 2.05 : 0), 0.2 * hop((q % 1) * 1.2 - 0.03 * k)], 4 * k);
      }
      out.blocks.push({ ...this.crowd, grow }, { ...this.ten, grow });
      if (shown > 0) out.blocks.push({ ...this.free, grow: grow * shown });
      const from = [-half, y, 0.95 + down],
        to = [half, y, 0.95 + down];
      this.threads[1].set(strung(from, to, 0.05, 0.055, [0.8, 0.62, 0.3]));
      out.meshes.push({ shape: this.threads[1].shape, at: [0, 0, 0, 0] }, { shape: this.peg, at: [-half, y, 0, down] }, { shape: this.peg, at: [half, y, 0, down] });
      out.meshes.push({ shape: this.pins.blue, at: [X, y - 0.45, 0, low(shown)] }, { shape: this.pins.usual, at: [this.on(usual), y + 0.45, 0, low(shown)] });
      this.paper(2, X - 0.8, y - 0.48, 1.25 + low(shown), 0.02);
      this.paper(3, this.on(usual) + 1.35, y + 0.42, 1.25 + low(shown), 0.02);
      // from the best place it is not far to where the others are
      if (shown > 0.9) {
        this.threads[2].set(strung([X, y - 0.3, 0.12 + down], [X, y + 3.4, 0.12 + down], 0, 0.035, BLUEISH));
        out.meshes.push({ shape: this.threads[2].shape, at: [0, 0, 0, 0] });
      }
      if (yours) {
        out.meshes.push({ shape: this.pins.white, at: [this.on(me.pin), y, 0, down + (me.grip === 'pin' ? 0.25 : 0)] });
        this.paper(4, this.on(me.pin) + 1, y - 0.03, 0.08 + down + (me.grip === 'pin' ? 0.25 : 0), 0.02);
      }
      const e = ends + (this.tall ? 0.4 : 0.9);
      this.paper(5, -e, y - 3.3, down * 0.4, -0.06);
      this.paper(6, e, y - 3.3, down * 0.4, 0.06);
      this.paper(7, X + (best > 50 ? -3.1 : 3.1) * (this.tall ? 0.85 : 1), Y + 0.5, low(shown) * 0.4, 0);
      if (apart > 0.9) this.paper(9, X + 1.65, Y - 1.1, mix(-1, 0, (apart - 0.9) * 10) + down * 0.4, 0.04);
    }
    if (proof > 0.002) {
      const v = p(PROOF, 0.56, 1),
        f = soft((v - 0.3) / 0.4);
      out.blocks.push({ ...this.answers, t: [0, 0, 0, clamp(v * 1.15)], late: [0, 0, 0, clamp(v * 1.5 - 0.5)], grow: proof });
      this.paper(8, this.tall ? -2.8 : -7.6, y - (this.tall ? 6.6 : 3.4), -2 * (1 - proof) + 0.1 * hop(f), -0.12 + Math.PI * (f > 0.5 ? f - 1 : f), CARD(Math.round(f > 0.5 ? TEST.own : TEST.alone) + ' of 100'));
    }
  }
}
