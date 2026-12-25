/* The film of the birds, on the table of town.mjs: a contact sheet of photos, whose photos stand up. Each one is a block with its print on top, as high as the program
 * is sure of the right name; a flat print: it has no idea. Left the 120 photos that it keeps and practises, right 120 other photos of the same birds, each in the same
 * place, that it never practised. All heights at rest are measured (data/memory, see memory.mjs), in four states: little or much practice, the same photo each time or
 * a new crop. In between the blocks are only pushed. Far to the right stand 266 other trainings, each a block as high as its own cliff. */
import { clamp, glide, mix, TownFilm } from './town-film.mjs';
import { angle, linear, pencil, PhotoTown, rnd, NUMBERS } from './town-birds.mjs';

export const N = 120,
  LINE = 1.18, // a higher cliff than this says: a new crop
  FULL = 2.5, // how high a block is that it is entirely sure of; a print is one wide
  PRINT = 0.045; // it lies there also when the program has no idea
const CELL = [1.09, 0.87],
  BLOCK = [0.99, 0.77],
  EDGE = 0.045, // the white border of a print
  RATIO = (BLOCK[0] - 2 * EDGE) / (BLOCK[1] - 2 * EDGE),
  STREET = 0.95,
  WOODS = ['#ecca96', '#e4ba80', '#dcab6b', '#f1d8ae', '#d3a062', '#e8c692'].map(linear),
  BALL = 0.42,
  HERO = N - 1, // a tree swallow; it lies large in front, too
  FIELD = 46, // here the other trainings begin
  STEP = 0.56, // so high is a cliff of 1 in them
  LOOKS = [0.9, 5.1], // after 16 looks: by so many more photos in 100 the same photo is better when learning is slow, and the new crop when it is fast
  BETTER = 0.52; // so high is one of them

/* ---------- the numbers ---------- */
/** The four states, and a moment after a new crop: how sure it is of the 120 + 120 photos. */
export const states = (D) => {
  const both = (s) => Float32Array.from([...s.old, ...s.new]),
    out = { little: both(D.once.at(-1)), often: both(D.often), early: both(D.onceViews), views: both(D.oftenViews) };
  out.moved = Float32Array.from([...D.moved, ...D.often.new]);
  return out;
};
const right = (s) => s.right.split('1').length - 1;
/** How many of the 120 photos on the right it names right. */
export const named = (D) => ({ little: right(D.once.at(-1)), often: right(D.often), early: right(D.onceViews), views: right(D.oftenViews) });
/** The state for much or little practice, and new crops or the same photo. */
export const which = (much, cut) => (much ? (cut ? 'views' : 'often') : cut ? 'early' : 'little');
/** The other trainings, the lowest cliff first: [{ gap, gain, right }]. gain: how many more photos in 100 were right with new crops, below 0: fewer.
 * The cliff was right if new crops helped above LINE, and did not below it. */
export const judged = ({ gap, gain }) => gap.map((g, i) => ({ gap: g, gain: gain[i], right: g > LINE === gain[i] >= 0 })).sort((a, b) => a.gap - b.gap);

/* ---------- places ---------- */
/** Where block i stands (0 to 119 left, then right), in quarters of so many columns: x, y, turn. */
export function spot(i, cols) {
  const rows = N / cols,
    k = i % N,
    side = i < N ? -1 : 1,
    x = side * (STREET / 2 + (cols * CELL[0]) / 2) + ((k % cols) + 0.5 - cols / 2) * CELL[0];
  return [x + (rnd(i, 3) - 0.5) * 0.05, (rows - Math.floor(k / cols) - 0.5) * CELL[1] + (rnd(i, 5) - 0.5) * 0.05, (rnd(i, 7) - 0.5) * 0.05];
}
/** The piece of a photo that fills a print: its middle. shape: width by height; from: the piece of which it is taken. */
export const middle = (shape, [x, y, w, h] = [0, 0, 1, 1], ratio = RATIO) => {
  const r = (shape * w) / h,
    a = Math.min(1, ratio / r) * w,
    b = Math.min(1, r / ratio) * h;
  return [x + (w - a) / 2, y + (h - b) / 2, a, b];
};
/** Between the brass angles, as parts of the photo in front: left, top, right, bottom. The first is all of it, then new crops. */
const CUTS = [
  [-0.008, -0.008, 1.008, 1.008],
  [0.31, 0.2, 0.9, 0.81],
  [0.13, 0.3, 0.72, 0.91],
  [0.36, 0.08, 0.95, 0.69],
];
export const cutAt = (x) => {
  const k = Math.min(CUTS.length - 2, Math.floor(x));
  return CUTS[k].map((v, i) => mix(v, CUTS[k + 1][i], x - k));
};

/* ---------- how wood moves ---------- */
/** Pushed up from below: it comes slowly, goes a hair too far and settles. */
const pushed = (u) => glide(u, 0, 0.74) + 0.035 * Math.sin(Math.PI * clamp((u - 0.5) / 0.5)) ** 2,
  /** Let go, it falls, and springs once. */
  dropped = (u) => (u < 0.56 ? (u / 0.56) ** 2 : 1 - 0.075 * Math.sin((Math.PI * clamp((u - 0.56) / 0.36))));
/** From height a to b, when u of the time has gone. No two start together, and some come later than their neighbours. */
export function goes(i, a, b, u) {
  const late = rnd(i, 13) < 0.1 ? 0.3 : 0,
    from = 0.26 * rnd(i, 11) + late,
    v = clamp((u - from) / (1 - 0.28 - late));
  return v <= 0 ? a : v >= 1 ? b : a + (b - a) * (b > a ? pushed(v) : dropped(v));
}

/* ---------- ink ---------- */
const SERIF = 'Fraunces, Georgia, serif',
  sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/* ---------- the film ---------- */
const SAID = [
  { go: 2, part: 'The app', say: 'This app names birds.<br>High block: it is sure.' },
  { go: 1.95, say: 'It learns new birds, and practises<br>a few old photos, here on the left.' },
  { go: 2.2, part: 'The cliff', say: 'After much practice it knows these by heart.<br>Of 120 others it names only 20.', also: 'This step between the two is the cliff.' },
  { go: 1.8, part: 'Why', say: 'A program learns from its mistakes.<br>This block is full: almost nothing left to learn.' },
  { go: 1.4, say: 'So almost only new birds change it now.<br>Little holds the old ones.' },
  { go: 2.3, part: 'A new crop', say: 'Crop the photo differently each time:<br>it is unsure again, and learns again.' },
  { go: 1.95, say: 'Now it names 35 of the others.' },
  { go: 2, part: 'When', say: 'After little practice, new crops harm:<br>26 instead of 33.' },
  { go: 1.5, say: 'After the same 16 looks, new crops<br>harmed slow learning and helped fast learning.' },
  { go: 2, say: 'The cliff tells. Low: leave the photo.<br>High: crop it differently.' },
  { go: 2.3, part: 'The test', say: 'In 226 of 266 trainings<br>the cliff was right.' },
];
/** What the blocks do: from which state to which, in which movement. */
const PUSHES = [
  [1, 0, 1, 'often', 'little'],
  [2, 0.1, 1, 'little', 'often'],
  [6, 0, 0.36, 'often', 'moved'],
  [6, 0.3, 1, 'moved', 'views'],
  [7, 0.12, 1, 'views', 'early'],
  [8, 0, 1, 'early', 'little'],
  [9, 0.36, 1, 'little', 'often'],
];

export class BirdsFilm extends TownFilm {
  /** D: memory.json; trainings: trainings.json */
  constructor(D, trainings) {
    super(SAID);
    this.D = D;
    this.states = states(D);
    this.named = named(D);
    this.tests = judged(trainings);
    this.shapes = [...D.old.map((i) => D.shape[i]), ...D.fresh.shape];
    this.crops = D.crops[0].map(([x, y, w, h]) => [x / 128, y / 128, w / 128, h / 128]);
    this.marble = { x: 1, v: 0, held: null }; // little or much practice
    this.frame_ = { x: 0, v: 0, held: null }; // the same photo or a new crop
    this.test = { x: 0, v: 0, held: null }; // which of the 266 trainings
    this.pick = -1;
    this.since = 0; // so long the marble has lain at this one
    this.over_ = -1;
    this.h = Float32Array.from(this.states.often);
    this.v = new Float32Array(2 * N);
    this.up = new Float32Array(2 * N);
    this.limits = { yaw: [-40, 40], pitch: [-16, 32], far: [0.5, 1.15] };
  }
  /** What the table needs of pictures. photos: the 240 small ones; big: the one in front and the four new birds, 512 x 512. */
  give(photos, big) {
    this.pictures = { photos, big };
    return this;
  }
  open(canvas) {
    const t = (this.town = new PhotoTown(canvas, 2 * N + 24)),
      { photos, big } = this.pictures;
    t.small = t.album(128, photos.length);
    photos.forEach((p, i) => t.small.put(i, p));
    t.small.ready();
    t.large = t.album(512, big.length);
    big.forEach((p, i) => t.large.put(i, p));
    t.large.ready();
    this.pencil = t.mesh(pencil());
  }
  lay(w, h, tall) {
    this.size = [w, h];
    if (this.tall === tall) return;
    this.tall = tall;
    const cols = tall ? 6 : 10;
    this.spots = Array.from({ length: 2 * N }, (_, i) => spot(i, cols));
    const wide = cols * CELL[0] + STREET / 2, // of a quarter, from the middle of the street
      deep = (N / cols) * CELL[1],
      s = 3.1;
    this.set = {
      wide, deep,
      line: tall ? [-1.9, -3.5, 3.8, 0.17] : [-8.6, -3.7, 4, 0.17],
      print: tall ? [0.55, -6.3] : [6, -3.75],
      big: [s, s / this.shapes[HERO]],
      pencil: [wide + 1.8, 0.2, 1.2, 0],
      met: [0.12, tall ? -1.75 : -1.5, 0.06], // here a new bird is put beside the full block
      looks: tall ? [[-2.05, -11.4], [2.05, -11.4]] : [[-3.1, -10], [3.1, -10]],
      field: tall ? { cols: 14, cell: [0.5, 0.5], line: -1.7, two: [FIELD + 3.5, -8.6] } : { cols: 19, cell: [0.8, 0.58], line: -1.5, two: [FIELD + 19.2, 1.2] },
      paper: tall ? [-8, -15, 16, 16] : [-16, -14, 32, 16],
    }; // prettier-ignore
    const f = this.set.field;
    f.rows = this.tests.length / f.cols;
    f.wide = f.cols * f.cell[0];
    this.shots = this.cameras();
    if (this.town) this.build();
  }
  /** Where the camera stands: before the film, and after each movement. */
  cameras() {
    const { tall, set } = this,
      f = set.field,
      whole = tall ? { at: [0.1, 4.9, 0], far: 89, yaw: 8, pitch: 46, shift: [0, -0.05], blur: 0.1 } : { at: [0.7, 3.1, 0], far: 48, yaw: 14, pitch: 39, shift: [0, -0.09], blur: 0.13 },
      film = { ...whole, shift: [0, tall ? 0.03 : 0.13] },
      t = (a, b) => (tall ? b : a),
      near = { at: [t(-0.2, -0.3), -0.45, 1.05], far: t(17.5, 25), yaw: 17, pitch: 31, shift: [0, t(0.13, 0.12)], blur: 0.1, foot: 0.4, roof: t(0.22, 0.3) };
    return [
      whole,
      { at: [t(-1.4, -0.9), 1.7, 1.1], far: t(23, 34), yaw: 25, pitch: 37, shift: [0, 0.06], blur: 0.12, foot: t(0.36, 0.46), roof: t(0.22, 0.3) },
      { ...film, at: [t(1.6, 0.1), t(4, 6), 0], far: t(54, 96) },
      { ...film, yaw: t(21, 12), pitch: t(36, 42), far: t(51, 96) },
      near,
      near,
      { at: [t(2.4, 0.3), t(-1.2, -3), 0.4], far: t(29.5, 40), yaw: 12, pitch: 40, shift: [0, t(0.16, 0.08)], blur: 0.1, roof: t(0.22, 0.3) },
      { ...film, yaw: 17, far: t(52, 96) },
      { ...film, yaw: 12, far: t(52, 96) },
      { at: [t(0, -0.2), t(-9.4, -11), 0.4], far: t(27, 45), yaw: 6, pitch: 34, shift: [0, t(0.17, 0.08)], blur: 0.08, roof: t(0.24, 0.3) },
      { at: [t(0.6, 0.2), t(0.7, 4), 0.9], far: t(36, 62), yaw: t(31, 20), pitch: t(24, 30), shift: [0, t(0.17, 0.1)], blur: 0.12, foot: t(0.42, 0.4), roof: t(0.24, 0.3) },
      { at: [tall ? FIELD + f.wide / 2 : FIELD + 10.4, t(2.6, 0.7), 0], far: t(43.5, 70), yaw: t(-11, -6), pitch: t(37, 44), shift: [0, t(0.1, 0.13)], blur: 0.12 },
    ].map((c, k) => ({ lens: 24, roof: k ? t(0.12, 0.3) : 0.16, foot: k ? (tall ? 0.34 : 0.36) : 0.17, ...c }));
  }
  /** What needs the table itself. */
  build() {
    const { town, set } = this,
      { field: f, big } = set,
      n = this.tests.length;
    this.angles?.forEach((m) => town.gl.deleteVertexArray(m.v));
    this.angles = [1, -1].map((side) => town.mesh(angle(side, big.map((v) => 0.62 * v))));
    const at = new Float32Array(4 * n),
      size = new Float32Array(4 * n),
      look = new Float32Array(4 * n);
    this.places = this.tests.map((t, i) => {
      const x = FIELD + (Math.floor(i / f.rows) + 0.5) * f.cell[0],
        y = ((i % f.rows) + 0.5) * f.cell[1];
      at.set([x + (rnd(i, 21) - 0.5) * 0.05, y + (rnd(i, 22) - 0.5) * 0.05, (rnd(i, 23) - 0.5) * 0.09, rnd(i, 24)], 4 * i);
      size.set([0.41 * f.cell[0], 0.41 * f.cell[1], 0.012, t.gap * STEP], 4 * i);
      look.set([...WOODS[Math.floor(rnd(i, 25) * WOODS.length)], t.right ? 1 : 3], 4 * i);
      return [x, y];
    });
    this.group = town.blocks({ at, size, look, near: n });
    this.inked = null;
    this.fieldPaper();
  }
  /* ---------- what is printed on the table ---------- */
  pen(at, c) {
    const g = c.getContext('2d'),
      u = c.width / at[2];
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#fff';
    return (text, x, y, size, align = 'center', weight = 500) => {
      g.font = `${weight} ${size * u}px ${SERIF}`;
      g.textAlign = align;
      g.fillText(text, (x - at[0]) * u, (at[1] + at[3] - y) * u);
    };
  }
  /** n: how many of the others it names right, or null while that is not known; tests: also what stands under the two blocks of 16 looks; near: without the
   * words of the brass angles. */
  paper(n, tests, near) {
    if (this.inked === [n, tests, near].join() && this.printed) return;
    const { set, tall } = this,
      { line, wide, print, big, looks } = set,
      at = set.paper,
      say = this.pen(at, (this.canvas ??= sheet(...(tall ? [3072, 3072] : [4096, 2048])))),
      s = tall ? 1.05 : 1,
      half = STREET / 2 + (wide - STREET / 2) / 2;
    say('kept and practised', -half, -0.95, 0.62 * s);
    say('The higher, the surer it is.', -half, -1.62, 0.46 * s, 'center', 400);
    say('never practised', half, -0.95, 0.62 * s);
    if (n !== null) say(`${n} of ${N} named right`, half, -1.62, 0.46 * s, 'center', 400);
    const [x, y, l] = line,
      [px, py] = print,
      b = big[0] / 2 + 0.65;
    say('practised', x + l / 2, y + 0.72, 0.46 * s, 'center', 400);
    say('a little', x - 0.6, y - 0.16, 0.56 * s, 'right');
    say('much', x + l + 0.62, y - 0.16, 0.56 * s, 'left');
    // while the camera is near the full block, nothing is written under the sentence
    if (!near) {
      say('each time', px - b, py + 0.62, 0.46 * s, 'right', 400);
      say('the same photo', px - b, py - 0.16, 0.56 * s, 'right');
      say('a new crop', px + b, py - 0.16, 0.56 * s, 'left');
    }
    if (tests) [['slow learning', 'same photo', LOOKS[0]], ['fast learning', 'new crop', LOOKS[1]]].forEach(([a, c, v], k) => {
      const [X, Y] = looks[k];
      say(a, X, Y - 1.75, tall ? 0.46 : 0.56);
      say(tall ? c : `${c}: ${v} in 100 better`, X, Y - 2.4, 0.42, 'center', 400);
      if (tall) say(`${v} in 100 better`, X, Y - 2.95, 0.42, 'center', 400);
    });
    this.printed = this.town.ink(this.canvas, this.printed);
    this.inked = [n, tests, near].join();
  }
  fieldPaper() {
    const { field: f } = this.set,
      at = (this.fieldAt = this.tall ? [FIELD - 4.5, -12, 16, 16] : [FIELD - 2, -6, 32, 16]),
      c = sheet(...(this.tall ? [2048, 2048] : [4096, 2048])),
      say = this.pen(at, c),
      g = c.getContext('2d'),
      u = c.width / at[2],
      edge = this.tests.findIndex((t) => t.gap > LINE) / f.rows, // the columns before it are low cliffs
      x = FIELD + edge * f.cell[0],
      s = this.tall ? 0.92 : 1;
    g.fillRect((x - 0.02 - at[0]) * u, (at[1] + at[3] - f.line + 0.42) * u, 0.04 * u, 0.9 * u);
    say('low cliff:', x - 0.35, f.line - 0.95, 0.5 * s, 'right');
    say('leave it', x - 0.35, f.line - 1.55, 0.5 * s, 'right');
    say('high cliff:', x + 0.35, f.line - 0.95, 0.5 * s, 'left');
    say('crop it differently', x + 0.35, f.line - 1.55, 0.5 * s, 'left');
    const [tx, ty] = f.two;
    say('known', tx - 1.05, ty - 1.5, 0.52, 'center', 400);
    say('new', tx + 1.05, ty - 1.5, 0.52, 'center', 400);
    this.printedField = this.town.ink(c, this.printedField);
  }

  /* ---------- the picture ---------- */
  /** How sure it is of block i at time t of the film: from one measured state to the next. */
  sure(i, t) {
    let h = this.states.often[i];
    for (const [k, a, b, from, to] of PUSHES) {
      const u = this.plain(t, k, a, b);
      if (u <= 0) break;
      h = goes(i, this.states[from][i], this.states[to][i], u);
    }
    if (i !== HERO) return h;
    // this one is cut before all the others: it falls, and is learned again
    const a = this.plain(t, 5, 0.42, 0.64),
      b = this.plain(t, 5, 0.7, 1);
    if (t < this.moves[6][0]) return a <= 0 ? h : b <= 0 ? mix(h, this.states.moved[i], dropped(a)) : mix(this.states.moved[i], this.states.views[i], pushed(b));
    return Math.max(h, t < this.moves[7][0] ? this.states.views[i] : 0);
  }
  /** Which state lies there at time t, or null while the blocks move. */
  state(t) {
    let s = 'often';
    for (const [k, a, b, , to] of PUSHES) {
      if (this.plain(t, k, a, b) <= 0) break;
      s = this.plain(t, k, a, b) < 1 || to === 'moved' ? null : to;
    }
    return s;
  }
  /** Where the marble and the brass angles are at time t. */
  pulls(t) {
    const p = (...a) => this.part(t, ...a);
    return { much: 1 - p(1, 0.05, 0.5) + p(2, 0, 0.42) - p(7, 0, 0.4) + p(9, 0.28, 0.6), cut: p(5, 0.24, 0.5) + p(5, 0.66, 0.86) + p(6, 0, 0.24) - 3 * p(8, 0.3, 0.9) };
  }
  /** One block or print: its number in the list, and what it is. */
  put(k, { x, y, turn = 0, z = 0, w = BLOCK[0], d = BLOCK[1], h, lean = 0, wood = WOODS[0], seed = 0, photo, border = EDGE, piece }) {
    this.town.cards.set([x, y, turn, z, w, d, h, lean, ...wood, seed, photo, border, 0, 0, ...piece], NUMBERS * k);
  }
  /** The camera at the time t of the film. */
  camera(t) {
    const { shots } = this;
    let k = 0;
    while (k < this.moves.length - 1 && t >= this.moves[k + 1][0]) k++;
    const e = this.part(t, k),
      [a, b] = [shots[k], shots[k + 1]],
      cam = { lens: 24 };
    for (const n of ['far', 'yaw', 'pitch', 'blur', 'foot', 'roof']) cam[n] = n === 'far' ? a.far * (b.far / a.far) ** e : mix(a[n], b[n], e);
    for (const n of ['at', 'shift']) cam[n] = a[n].map((v, i) => mix(v, b[n][i], e));
    return cam;
  }
  scene(t) {
    const { set, town, mode } = this,
      open = mode === 'open',
      still = this.length;
    t = open ? 0 : Math.min(t, still);
    const cam = this.camera(t);
    const there = t > mix(...this.moves[10], 0.45), // the other trainings
      looks = this.part(t, 8, 0.35, 0.95) - this.part(t, 9, 0, 0.3),
      { much, cut } = this.pulls(t),
      x = clamp(much + this.marble.x - 1), // what the hand has moved comes home while the film begins
      c = clamp(cut + this.frame_.x, 0, 3);
    // the photos
    for (let i = 0; i < 2 * N; i++) {
      const [px, py, turn] = this.spots[i],
        h = this.sure(i, t) + this.h[i] - this.states.often[i];
      let piece = middle(this.shapes[i]);
      if (i < N) {
        const all = i === HERO ? clamp(c) : clamp(goes(i, 0, 1, clamp(this.part(t, 6, 0, 0.3) - this.part(t, 8, 0.1, 0.6) + this.frame_.x)));
        if (all > 0) {
          const [l, u, r, d] = cutAt(Math.max(1, c)),
            to = middle(this.shapes[i], i === HERO ? [l, u, r - l, d - u] : this.crops[i]);
          piece = piece.map((v, j) => mix(v, to[j], all));
        }
      }
      this.put(i, { x: px, y: py, turn, z: this.up[i], h: PRINT + FULL * Math.max(0, h), wood: WOODS[Math.floor(rnd(i, 1) * WOODS.length)], seed: rnd(i, 9), photo: i, piece });
    }
    let n = 2 * N;
    const all = [0, 0, 1, 1],
      [px, py] = set.print,
      [bw, bh] = set.big,
      tilt = 0.035,
      on = (u, v) => [px + Math.cos(tilt) * (u - 0.5) * bw - Math.sin(tilt) * (0.5 - v) * bh, py + Math.sin(tilt) * (u - 0.5) * bw + Math.cos(tilt) * (0.5 - v) * bh];
    this.put(n++, { x: px, y: py, turn: tilt, w: bw, d: bh, h: 0.02, photo: 1000, border: 0.09, piece: all, seed: 0.4 });
    const [l, u, r, d] = cutAt(c),
      brass = [on(r, d), on(l, u)];
    this.brass = brass;
    // four new birds are dealt beside the sheet; one of them stands beside the full block
    this.D.meet.forEach(([id], j) => {
      const go = this.part(t, 1, 0.2 + 0.13 * j, 0.6 + 0.13 * j) - this.part(t, 8, 0, 0.5);
      if (go <= 0 || (j === 3 && t >= this.moves[3][0])) return;
      const [X, Y] = this.tall ? [(j - 1.5) * 1.4, set.deep + 0.9] : [set.wide + 1.15, 3.2 + 1.25 * j],
        far = 1 - go;
      this.put(n++, { x: X + 9 * far * (this.tall ? 0 : 1) + 0.08 * rnd(j, 31), y: Y + (this.tall ? 5 * far : 0.4 * far), turn: 0.09 * (rnd(j, 32) - 0.5) + 0.5 * far, z: 0.35 * Math.sin(Math.PI * go) ** 2, w: 1.12, d: 0.87, h: PRINT, photo: 1001 + j, piece: middle(this.D.shape[id]), seed: 0.1 * j });
    });
    town.cases = [];
    const met = this.part(t, 3, 0.3, 0.8) - this.part(t, 5, 0, 0.3);
    if (met > 0) {
      const [X, Y, turn] = set.met,
        up = this.D.meet[3][1] + 0.9 * [0, 1, 2].reduce((s, j) => s + pushed(this.plain(t, 4, 0.06 + 0.3 * j, 0.36 + 0.3 * j)) / 3, 0),
        fall = this.plain(t, 3, 0.3, 0.62),
        z = t < this.moves[4][0] ? 5 * (1 - dropped(fall)) : 0,
        lies = 8 * (1 - this.part(t, 3, 0.2, 0.42)) + 8 * this.part(t, 5, 0, 0.3); // it comes from the front
      this.put(n++, { x: X, y: Y - lies, turn, z, h: PRINT + FULL * up, wood: WOODS[3], seed: 0.77, photo: 1004, piece: middle(this.D.shape[this.D.meet[3][0]]) });
      const [hx, hy, ht] = this.spots[HERO],
        clear = this.part(t, 3, 0.7, 0.95) - this.part(t, 5, 0, 0.18),
        high = (FULL + PRINT + 0.05) / 2;
      if (clear > 0) town.cases = [[hx, hy, ht], [X, Y, turn]].map(([x1, y1, r1]) => ({ at: [x1, y1, 0.002, r1], half: [BLOCK[0] / 2 + 0.035, BLOCK[1] / 2 + 0.035, high, 0], clear })); // prettier-ignore
    }
    if (looks > 0)
      set.looks.forEach(([X, Y], j) =>
        this.put(n++, { x: X, y: Y, turn: j ? -0.03 : 0.04, w: 2.6, d: 2, h: PRINT + BETTER * LOOKS[j] * pushed(clamp(this.plain(t, 8, 0.45 + 0.1 * j, 0.95 + 0.05 * j))), border: 0.08, wood: WOODS[j], seed: 0.3 + 0.2 * j, photo: 1000, piece: middle(this.shapes[HERO], j ? [0.31, 0.2, 0.59, 0.61] : all, 2.44 / 1.84) }),
      );
    const f = set.field,
      grow = mode === 'turn' ? 1 : this.plain(t, 10, 0.42, 1);
    // the training that was chosen: two blocks, whose step is its cliff
    const chosen = this.chosen();
    if (there) {
      const [X, Y] = f.two,
        one = this.stand ?? 0.5,
        top = 3.35;
      this.put(n++, { x: X - 1.05, y: Y, turn: 0.02, w: 2, d: 1.6, h: top * soft_(grow), wood: WOODS[0], seed: 0.2, photo: 1000, border: 0.07, piece: middle(this.shapes[HERO], all, 1.86 / 1.46) });
      this.put(n++, { x: X + 1.05, y: Y, turn: -0.015, w: 2, d: 1.6, h: Math.max(PRINT, top - one * STEP) * soft_(grow), wood: WOODS[2], seed: 0.6, photo: N + HERO, border: 0.07, piece: middle(this.shapes[N + HERO], all, 1.86 / 1.46) });
    }
    town.count = n;
    for (let i = 0; i < this.tests.length; i++) this.group.lift[4 * i + 2] = i === chosen && mode === 'turn' ? 0.35 : 0;
    // the marble: much or little practice, then which training
    const line = there ? [FIELD, f.line, f.wide, 0.17] : set.line,
      go = there ? this.test.x : x,
      way = (go - (there ? 0 : 1)) * line[2],
      q = -way / BALL,
      lean = 0.5,
      roll = [Math.cos(q), 0, Math.sin(q), Math.sin(q) * Math.sin(lean), Math.cos(lean), -Math.cos(q) * Math.sin(lean), -Math.sin(q) * Math.cos(lean), Math.sin(lean), Math.cos(q) * Math.cos(lean)];
    this.ball = [line[0] + go * line[2], line[1], BALL - 0.07];
    // the light has to know where things stand
    town.box = there ? [FIELD - 5, FIELD + (this.tall ? 12 : 26), this.tall ? -12 : -6, 14, 4.4] : [-set.wide - 6, set.wide + 4.5, looks > 0 ? -14 : -8, set.deep + 6, FULL + 0.9];
    const s = open ? (this.rests() ? which(this.marble.x > 0.5, this.frame_.x > 0.5) : null) : this.state(t);
    if (!there) this.paper(s && this.named[s], t > this.moves[8][0] + 0.2 && t < this.moves[9][1], t > this.moves[3][0] + 1 && t < this.moves[5][0] + 0.3);
    return {
      cam, blur: cam.blur,
      blocks: there ? [{ of: this.group, t: [0, 0, 0, soft_(grow)], late: [0, 0, 0, soft_(grow - 0.25)] }] : [],
      print: there ? this.printedField : this.printed, printAt: there ? this.fieldAt : set.paper, line,
      balls: [{ at: this.ball, r: BALL, roll }],
      strips: [],
      meshes: there ? [] : [...this.angles.map((shape, j) => ({ shape, at: [...brass[j], tilt + (j ? -1 : 1) * 0.012 * clamp(c), 0.022 + (j ? 0.101 * clamp(4 * c) : 0)] })), ...(this.tall ? [] : [{ shape: this.pencil, at: set.pencil }])],
      away: [cam.at[0], cam.at[1], this.tall ? 14 + 0.05 * cam.far : 21, this.tall ? 21 : 17],
      edge: this.tall ? [0.03, cam.foot, 0.03, cam.roof] : [0.05, cam.foot, 0.05, cam.roof],
    }; // prettier-ignore
  }

  /* ---------- the hand ---------- */
  rests() {
    return [this.marble, this.frame_].every((m) => m.held === null && (m.x === 0 || m.x === 1));
  }
  /** Which training the marble lies at. */
  chosen() {
    return Math.min(this.tests.length - 1, Math.floor(this.test.x * this.tests.length));
  }
  /** How many of the trainings from the lowest cliff to this one the cliff told right. */
  soFar(i = this.chosen()) {
    return this.tests.slice(0, i + 1).filter((t) => t.right).length;
  }
  step(dt) {
    let moved = false;
    const open = this.mode === 'open';
    if (!open) (this.marble.held = null), (this.frame_.held = null);
    [this.marble, this.frame_].forEach((m, j) => {
      const was = m.x,
        home = j ? 0 : 1;
      if (m.held !== null) {
        // glass and brass have weight: they come after the finger
        m.v += (m.held - m.x) * 420 * dt - m.v * 34 * dt;
        m.x = clamp(m.x + m.v * dt);
      } else if (open ? m.x !== 0 && m.x !== 1 : m.x !== home) {
        // let go, it goes on to the end that is nearer: only there something was measured. When the film begins, all goes home
        const to = open ? (m.to ?? +(m.x + 0.12 * m.v > 0.5)) : home;
        m.v += (to - m.x) * 70 * dt - m.v * 13 * dt;
        m.x = clamp(m.x + m.v * dt);
        if (Math.abs(m.x - to) < 0.004 && Math.abs(m.v) < 0.05) Object.assign(m, { x: to, v: 0, to: null });
      } else m.v = 0;
      if (m.x !== was || m.held !== null) moved = true;
    });
    const { states: S } = this,
      { x: a } = this.marble,
      { x: b } = this.frame_;
    for (let i = 0; i < 2 * N; i++) {
      const to = open ? mix(mix(S.little[i], S.often[i], a), mix(S.early[i], S.views[i], a), b) : S.often[i],
        go = to - this.h[i];
      if (Math.abs(go) < 6e-4 && Math.abs(this.v[i]) < 6e-3) {
        if (go) (this.h[i] = to), (this.v[i] = 0);
      } else {
        // pushed up it goes a little too far, let go it falls; some come later than their neighbours
        const w = (open ? 1 : 1.6) * (9 + 7 * rnd(i, 11) ** 0.6 - 5 * +(rnd(i, 13) < 0.09));
        this.v[i] += (go * w * w - this.v[i] * 1.24 * w) * dt;
        this.h[i] += this.v[i] * dt;
        if (open && this.h[i] < 0) (this.h[i] = 0), (this.v[i] *= -0.22);
        moved = true;
      }
      const lift = open && i === this.over_ ? 0.12 : 0;
      if (this.up[i] !== lift) {
        this.up[i] = Math.abs(this.up[i] - lift) < 0.002 ? lift : this.up[i] + (lift - this.up[i]) * (1 - Math.exp(-dt * 16));
        moved = true;
      }
    }
    if (this.mode === 'turn') {
      const m = this.test,
        was = m.x;
      if (m.held !== null) {
        m.v += (m.held - m.x) * 420 * dt - m.v * 34 * dt;
        m.x = clamp(m.x + m.v * dt);
      } else if (Math.abs(m.v) > 0.004) {
        m.x = clamp(m.x + m.v * dt);
        m.v *= Math.exp(-3.4 * dt);
      } else m.v = 0;
      if (m.x !== was || m.held !== null) moved = true;
      const i = this.chosen(),
        to = this.tests[i].gap;
      this.stand ??= to;
      if (Math.abs(to - this.stand) > 0.002) (this.stand += (to - this.stand) * (1 - Math.exp(-dt * 11))), (moved = true);
      else this.stand = to;
      if (i !== this.pick && this.pick >= 0) (this.since = 0), (this.touched = true);
      this.pick = i;
      if (this.touched && this.since < 1.2) (this.since += dt), (moved = true); // first what the cliff says, then what was
    } else if (this.test.x || this.touched) Object.assign(this, { test: { x: 0, v: 0, held: null }, touched: false, pick: -1, stand: this.tests[0].gap });
    if (!moved) this.heard?.();
    return moved;
  }
  tell() {
    if (!this.touched) return 'Roll the marble past 266 trainings,<br>from the lowest cliff to the highest.';
    const t = this.tests[this.chosen()],
      says = t.gap > LINE ? 'High cliff: crop the photo differently.' : 'Low cliff: leave the photo.';
    if (this.since < 1.2) return `${says}<br>Was it right?`;
    const by = Math.abs(t.gain).toFixed(1);
    return `${says}<br>${t.right ? 'Right' : 'Wrong'}: new crops ${t.gain >= 0 ? 'helped' : 'harmed'}, by ${by} in 100.`;
  }
  /** The block under the pointer, or -1. */
  under({ eye, d }) {
    let best = 1e9,
      found = -1;
    this.spots.forEach(([x, y], i) => {
      let a = 0,
        z = 1e9;
      const lo = [x - BLOCK[0] / 2, y - BLOCK[1] / 2, 0],
        hi = [x + BLOCK[0] / 2, y + BLOCK[1] / 2, PRINT + FULL * this.h[i]];
      for (let k = 0; k < 3; k++) {
        const u = (lo[k] - eye[k]) / d[k],
          v = (hi[k] - eye[k]) / d[k];
        a = Math.max(a, Math.min(u, v));
        z = Math.min(z, Math.max(u, v));
      }
      if (a < z && a < best) (best = a), (found = i);
    });
    return found;
  }
  /** What the pointer is at: 'marble', 'brass', 'field' or nothing. */
  thing(ray) {
    const g = onto(ray, this.ball[2]),
      far = Math.hypot(g[0] - this.ball[0], g[1] - this.ball[1]);
    if (far < BALL * 1.8) return 'marble';
    if (this.mode === 'turn') {
      const { field: f } = this.set;
      return g[0] > FIELD - 0.6 && g[0] < FIELD + f.wide + 0.6 && Math.abs(g[1] - f.line) < 0.8 ? 'field' : null;
    }
    const [x, y] = this.set.print,
      [w, h] = this.set.big,
      p = onto(ray, 0.05);
    return Math.abs(p[0] - x) < w / 2 + 0.4 && Math.abs(p[1] - y) < h / 2 + 0.4 ? 'brass' : null;
  }
  over(ray) {
    this.over_ = -1;
    if (!ray) return '';
    if (this.thing(ray)) return 'grab';
    if (this.mode === 'open') this.over_ = this.under(ray);
    return '';
  }
  take(ray) {
    const what = this.thing(ray);
    if (!what) return false;
    this.holds = what;
    this.over_ = -1;
    this.went = 0;
    if (what === 'brass') {
      this.grip = [onto(ray, 0.1), this.frame_.x];
      this.frame_.held = this.frame_.x;
      this.frame_.to = null;
    } else if (this.mode === 'open') this.marble.to = null;
    this.pull(ray);
    this.went = 0;
    return true;
  }
  pull(ray) {
    this.went++;
    if (this.holds === 'brass') {
      const [from, x] = this.grip,
        p = onto(ray, 0.1),
        // either angle is pulled towards the middle of the print; which one, says the side where it was taken
        [w, h] = this.set.big,
        side = from[0] + from[1] * 0.4 < this.set.print[0] + this.set.print[1] * 0.4 ? 1 : -1;
      this.frame_.held = clamp(x + (side * ((p[0] - from[0]) / (0.3 * w) - (p[1] - from[1]) / (0.3 * h))) / 1.6);
    } else {
      const m = this.mode === 'turn' ? this.test : this.marble,
        [x, , l] = this.mode === 'turn' ? [FIELD, 0, this.set.field.wide] : this.set.line;
      m.held = clamp((onto(ray, this.ball[2])[0] - x) / l);
      if (this.mode === 'turn') this.touched = true;
    }
  }
  drop() {
    for (const m of [this.marble, this.frame_, this.test]) m.held = null;
    // a click on the brass is enough
    if (this.holds === 'brass' && this.went < 3) this.swap(this.frame_);
    this.holds = null;
  }
  /** To the other end. */
  swap(m, to = 1 - Math.round(m.x)) {
    m.to = to;
    m.x = clamp(m.x + (m.to ? 0.001 : -0.001), 0.001, 0.999);
  }
  press(ray) {
    if (this.mode !== 'open') return false;
    // the printed words can be pressed, too
    const [x, y] = onto(ray),
      [lx, ly, ll] = this.set.line;
    if (Math.abs(y - ly) > 0.9 || x < lx - 2.6 || x > lx + ll + 2.4) return false;
    if (x > lx + ll / 2 !== this.marble.x > 0.5) this.swap(this.marble);
    return true;
  }
  key(e) {
    if (this.mode === 'open') {
      const m = { p: this.marble, c: this.frame_ }[e.key.toLowerCase()],
        to = { ArrowLeft: [this.marble, 0], ArrowRight: [this.marble, 1], ArrowDown: [this.frame_, 0], ArrowUp: [this.frame_, 1] }[e.key];
      if (m) this.swap(m);
      else if (to && Math.round(to[0].to ?? to[0].x) !== to[1]) this.swap(...to);
      return !!m || !!to;
    }
    const by = { ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10 }[e.key];
    if (!by) return false;
    this.visit(clamp(this.chosen() + by, 0, this.tests.length - 1));
    return true;
  }
  /** The marble goes to training i. */
  visit(i) {
    this.touched = true;
    Object.assign(this.test, { v: 0, x: (i + 0.5) / this.tests.length });
  }
  /** The paper beside a thing. */
  label() {
    if (this.mode === 'turn') {
      const i = this.chosen(),
        [x, y] = this.places[i];
      return { at: [x, y, this.tests[i].gap * STEP + 0.4], html: `<b>${this.soFar(i)} of ${i + 1}</b> right so far` };
    }
    const i = this.over_;
    if (this.mode !== 'open' || i < 0 || !this.rests()) return null;
    const p = this.states[which(this.marble.x > 0.5, this.frame_.x > 0.5)][i],
      { D } = this;
    return { at: [this.spots[i][0], this.spots[i][1], PRINT + FULL * this.h[i] + 0.12], html: `<b>${D.names[D.lab[D.old[i % N]]]}</b> ${p < 0.01 ? 'no idea' : p > 0.995 ? 'over 99 in 100 sure' : `${Math.round(100 * p)} in 100 sure`}` };
  }
  /** The same in words, for those who do not see it. */
  told() {
    const s = which(this.marble.x > 0.5, this.frame_.x > 0.5);
    return `${this.marble.x > 0.5 ? 'Much' : 'Little'} practice, ${this.frame_.x > 0.5 ? 'a new crop' : 'the same photo'} each time: ${this.named[s]} of ${N} other photos named right.`;
  }
}
const soft_ = (u) => glide(u, 0, 1),
  onto = ({ eye, d }, z = 0) => [0, 1].map((i) => eye[i] + (d[i] * (z - eye[2])) / d[2]);
