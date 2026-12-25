/* The opening of the deliveries: Boston as a town of 795 six-sided blocks, seen from the harbour. Each block is an area of the city with its own streets printed on
 * top; it is as high as the share of its stops that take long, as they were planned; and it is blue or red as the map alone calls it: quiet homes or busy city.
 * The marble goes from what one expects from the map alone (every area as high as the mean of its kind) to what was planned. A small van stands on one area and
 * can be put on any other; the paper beside it says how many stops take long there. Measured: kinds and shares (data/published.json), streets (data/streets.bin).
 * Drawn freely: the parcel and the van. */
import { clamp, floor, glide, mix } from './town-film.mjs';
import { SIDE, STREET } from './city.mjs';
import { EACH, linear, Opening, PieceTown, plate, rnd, SERIF, settle, sheet, tube, under, WOODS } from './town-pieces.mjs';

export const UNIT = 1 / 20, // one unit of the map on the table
  APART = 13.96, // from one area to the next, on the map
  HALF = 0.478 * APART * UNIT, // half of a block
  LOW = 0.1,
  HIGH = 3.3, // so high is an area where every stop takes long, over LOW
  START = 666, // here the van stands at first: a busy area near the harbour
  COLS = 32,
  CELL = 126, // of the sheet with the streets
  KINDS = ['#e1412b', '#4d7be6'].map(linear); // city, homes

/** What the map alone lets one expect: the mean share of long stops in each of the two kinds. */
export const means = ({ k, p }) => [0, 1].map((kind) => p.reduce((s, v, i) => s + (k[i] === kind ? v : 0), 0) / k.filter((v) => v === kind).length);

/** All streets, each area in its cell, as wide as they are drawn on the map. */
function streetsOf(lists) {
  const c = sheet(COLS * CELL, Math.ceil(lists.length / COLS) * CELL),
    g = c.getContext('2d'),
    u = CELL / (2 * 0.478 * APART); // pixels for one unit of the map: a cell is as wide as a block, and its points are a little higher
  g.lineCap = g.lineJoin = 'round';
  lists.forEach((list, i) => {
    g.save();
    g.beginPath();
    g.rect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL);
    g.clip();
    g.translate(((i % COLS) + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL);
    g.scale(0.86, 0.86);
    for (const { kind, at } of [...list].sort((a, b) => a.kind - b.kind)) {
      g.beginPath();
      for (let k = 0; k < at.length; k += 2) g.lineTo((at[k] / 255 - 0.5) * SIDE * u, (at[k + 1] / 255 - 0.5) * SIDE * u);
      g.strokeStyle = kind > 3 ? '#1f2f6e' : kind === 3 ? '#33458c' : '#5165ab';
      g.lineWidth = STREET[kind] * u * (kind > 2 ? 1.5 : 1.25) + 1.2;
      g.stroke();
    }
    g.restore();
  });
  return c;
}

/* ---------- things ---------- */
const MIX = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
/** A shape seen from the side, [[x, z], ...] counted against the clock, made w wide along y, with soft edges of e. Convex. */
export function slab(o, points, w, e, colour, gloss) {
  const n = points.length,
    normal = points.map((p, i) => ((q) => ((d) => [d[1] / Math.hypot(...d), -d[0] / Math.hypot(...d)])([q[0] - p[0], q[1] - p[1]]))(points[(i + 1) % n])),
    inner = points.map((p, i) => ((a, b) => ((k) => [p[0] - e * k * (a[0] + b[0]), p[1] - e * k * (a[1] + b[1])])(1 / (1 + a[0] * b[0] + a[1] * b[1])))(normal[(i + n - 1) % n], normal[i])),
    col = (i) => (typeof colour === 'function' ? colour(i) : colour);
  for (const s of [-1, 1]) plate(o, inner.map(([x, z]) => [x, s * w, z]), [0, s, 0], col(-1), gloss); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      [a, b] = normal[i];
    plate(o, [[points[i], -1], [points[j], -1], [points[j], 1], [points[i], 1]].map(([p, s]) => [p[0], s * (w - e), p[1]]), [a, 0, b], col(i), gloss); // prettier-ignore
    for (const s of [-1, 1]) plate(o, [[...points[i], w - e], [...points[j], w - e], [...inner[j], w], [...inner[i], w]].map(([x, z, y]) => [x, s * y, z]), [0.7 * a, 0.7 * s, 0.7 * b], col(-1), gloss); // prettier-ignore
  }
  return o;
}
/** The delivery van of the film, as a toy, 2 long; it looks along x. */
function van() {
  const o = [],
    white = [0.93, 0.93, 0.92],
    blue = linear('#1c3fae'),
    red = linear('#e1412b'),
    glass = [0.05, 0.09, 0.2],
    dark = [0.035, 0.04, 0.07],
    W = 0.42;
  // the box and the cab
  slab(o, [[-1, 0.2], [0.42, 0.2], [0.42, 1.04], [-0.96, 1.04], [-1, 1]], W, 0.05, (i) => (i === 2 ? white : blue), 0.6); // prettier-ignore
  slab(o, [[0.4, 0.2], [0.98, 0.2], [1, 0.26], [0.97, 0.5], [0.76, 0.56], [0.52, 0.94], [0.4, 0.96]], W - 0.012, 0.05, blue, 0.6); // prettier-ignore
  slab(o, [[-1.012, 0.17], [1.01, 0.17], [1.01, 0.3], [-1.012, 0.28]], W + 0.008, 0.02, white, 0.5); // prettier-ignore
  // windows
  const front = [[0.762, 0.585], [0.545, 0.918]], // prettier-ignore
    n = ((d) => [d[1], 0, d[0]].map((v) => v / Math.hypot(...d)))([front[0][0] - front[1][0], front[1][1] - front[0][1]]);
  plate(o, [[...front[0], -1], [...front[0], 1], [...front[1], 1], [...front[1], -1]].map(([x, z, s]) => [x + 0.012 * n[0], s * (W - 0.085), z + 0.012 * n[2]]), n, glass, 0.85); // prettier-ignore
  for (const s of [-1, 1]) {
    plate(o, [[0.45, 0.585], [0.695, 0.585], [0.52, 0.87], [0.45, 0.87]].map(([x, z]) => [x, s * (W - 0.008), z]), [0, s, 0], glass, 0.85); // prettier-ignore
    // a red stripe and a parcel painted on its side
    plate(o, [[-0.94, 0.42], [0.38, 0.42], [0.38, 0.5], [-0.94, 0.5]].map(([x, z]) => [x, s * (W + 0.002), z]), [0, s, 0], white, 0.5); // prettier-ignore
    const box = linear('#d3a062');
    plate(o, [[-0.46, 0.58], [-0.12, 0.58], [-0.12, 0.9], [-0.46, 0.9]].map(([x, z]) => [x, s * (W + 0.002), z]), [0, s, 0], box, 0.3); // prettier-ignore
    plate(o, [[-0.32, 0.58], [-0.26, 0.58], [-0.26, 0.9], [-0.32, 0.9]].map(([x, z]) => [x, s * (W + 0.004), z]), [0, s, 0], [0.9, 0.8, 0.6], 0.3); // prettier-ignore
    // wheels, lamps
    for (const x of [-0.62, 0.64]) {
      tube(o, [[x, s * (W - 0.13), 0.18, 0], [x, s * (W - 0.13), 0.18, 0.18], [x, s * (W + 0.015), 0.18, 0.18], [x, s * (W + 0.03), 0.18, 0.16], [x, s * (W + 0.03), 0.18, 0.09]], dark, 0.3, 24); // prettier-ignore
      tube(o, [[x, s * (W + 0.028), 0.18, 0.09], [x, s * (W + 0.045), 0.18, 0.07], [x, s * (W + 0.045), 0.18, 0]], [0.6, 0.63, 0.7], 0.8, 16); // prettier-ignore
    }
    tube(o, [[0.97, s * 0.29, 0.4, 0.06], [1.0, s * 0.29, 0.4, 0.055], [1.005, s * 0.29, 0.4, 0]], [1, 0.86, 0.5], 0.7, 14); // prettier-ignore
    plate(o, [[-1.004, 0.26, 0.34], [-1.004, 0.38, 0.34], [-1.004, 0.38, 0.48], [-1.004, 0.26, 0.48]].map(([x, y, z]) => [x, s * y, z]), [-1, 0, 0], red, 0.6); // prettier-ignore
  }
  return o;
}
/** So large that it is `size` long. */
const sized = (o, size) => (o.forEach((v, i) => i % 10 < 3 && (o[i] = (v * size) / 2)), o);
/** A parcel of brown board with paper tape, a label and a string, 3 x 2.2 x 1.5. */
function parcel() {
  const o = [],
    board = linear('#cf9c66'),
    tape = linear('#f0dcb4'),
    [w, d, h] = [1.55, 1.12, 1.45];
  slab(o, [[-w, 0], [w, 0], [w, h], [-w, h]], d, 0.045, board, 0.32); // prettier-ignore
  const e = 0.006,
    q = (p, n, c, g = 0.3) => plate(o, p, n, c, g);
  // the tape goes over the top and a little down both ends, over the slit between the flaps
  q([[-w, -0.2, h + e], [w, -0.2, h + e], [w, 0.2, h + e], [-w, 0.2, h + e]], [0, 0, 1], tape, 0.5); // prettier-ignore
  q([[-w, -0.006, h + 2 * e], [w, -0.006, h + 2 * e], [w, 0.006, h + 2 * e], [-w, 0.006, h + 2 * e]], [0, 0, 1], MIX(tape, board, 0.7)); // prettier-ignore
  for (const s of [-1, 1]) q([[s * (w + e), -0.2, h - 0.42], [s * (w + e), 0.2, h - 0.42], [s * (w + e), 0.2, h], [s * (w + e), -0.2, h]], [s, 0, 0], tape, 0.5); // prettier-ignore
  // the label with an address of lines
  const at = (x, y, z = 3) => [x, y, h + z * e];
  q([at(0.35, -0.95), at(1.32, -0.95), at(1.32, -0.32), at(0.35, -0.32)], [0, 0, 1], [0.97, 0.96, 0.93]); // prettier-ignore
  for (const [k, l] of [[0, 0.5], [1, 0.62], [2, 0.38]]) q([at(0.45, -0.5 - 0.13 * k, 4), at(0.45 + l, -0.5 - 0.13 * k, 4), at(0.45 + l, -0.46 - 0.13 * k, 4), at(0.45, -0.46 - 0.13 * k, 4)], [0, 0, 1], [0.05, 0.08, 0.25]); // prettier-ignore
  q([at(1.12, -0.56, 4), at(1.25, -0.56, 4), at(1.25, -0.38, 4), at(1.12, -0.38, 4)], [0, 0, 1], linear('#e1412b')); // prettier-ignore
  // the string
  const r = 0.028,
    s = [0.75, 0.62, 0.42],
    x = -0.7;
  tube(o, [[x, -d - r, 0, r], [x, -d - r, h, r], [x, -d + 0.03, h + r, r], [x, d - 0.03, h + r + 0.01, r], [x, d + r, h, r], [x, d + r, 0, r]], s, 0.2, 8); // prettier-ignore
  tube(o, [[-w - r, 0.52, 0, r], [-w - r, 0.52, h, r], [-w + 0.03, 0.52, h + r, r], [w - 0.03, 0.52, h + r + 0.01, r], [w + r, 0.52, h, r], [w + r, 0.52, 0, r]], s, 0.2, 8); // prettier-ignore
  const loop = (a, b) => tube(o, Array.from({ length: 17 }, (_, i) => ((u) => [x + a * 0.52 * Math.sin(Math.PI * u), 0.52 + b * 0.2 * Math.sin(2 * Math.PI * u) - 0.12 * Math.sin(Math.PI * u), h + 0.05 + 0.16 * Math.sin(Math.PI * u), r])(i / 16)), s, 0.2, 8); // prettier-ignore
  loop(1, 1);
  loop(-1, 1);
  tube(o, [[x, 0.52, h + 0.06, 0.05], [x + 0.2, 0.2, h + 0.07, r], [x + 0.3, 0.02, h + 0.04, r]], s, 0.2, 8); // prettier-ignore
  return o;
}
const pole = () => tube(tube([], [[0, 0, 0, 0.02], [0, 0, 2.62, 0.025]], [0.72, 0.42, 0.09], 0.9, 8), [[0, 0, 2.58, 0], [0, 0, 2.6, 0.06], [0, 0, 2.67, 0.08], [0, 0, 2.74, 0.05], [0, 0, 2.76, 0]], [0.72, 0.42, 0.09], 0.9, 12); // prettier-ignore

export class CityTown extends Opening {
  /** boston: { x, y, k: 0 city, 1 homes, p: share of long stops } of the areas; lists: their streets */
  constructor(boston, lists, beats) {
    super(1, true, beats);
    this.B = boston;
    this.lists = lists;
    this.n = boston.p.length;
    this.mean = means(boston);
    this.h = Float32Array.from(boston.p);
    this.v = new Float32Array(this.n);
    this.up = new Float32Array(this.n);
    this.on = START; // where the van stands
    this.van = { u: 1, from: null, x: 0, y: 0, z: 0, held: false };
    this.limits = { yaw: [-60, 60], pitch: [-16, 38], far: [0.42, 1.1] };
  }
  open(canvas) {
    const t = (this.town = new PieceTown(canvas, 6, this.n + 4));
    t.tops = { t: t.picture(streetsOf(this.lists)), grid: [COLS, Math.ceil(this.n / COLS), 0.86, 0], pale: 0.74 };
    this.shape = t.mesh(sized(van(), 1.15));
    this.parcel = t.mesh(parcel());
    this.pole = t.mesh(pole());
    this.flag = t.stand(3, 1.3, [0.62, 0.4], 0.04);
  }
  /** Where a point of the map lies on the table: the harbour is in front. On a tall picture the north is in front. */
  place(x, y) {
    const a = this.turn,
      [u, v] = [(x - 252.8) * UNIT, (337.4 - y) * UNIT];
    return [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)];
  }
  lay(w, h, tall) {
    // the table is as far away as the window needs; where it is small, the question stands lower
    const fit = () => {
        const { from } = this.set,
          k = tall ? 1 : Math.max(1, (1.58 * h) / w) * (w <= 1100 ? 1.12 : 1);
        this.set.cam = { ...from, far: k * from.far, shift: [0, from.shift[1] - (w <= 1100 && !tall ? 0.05 : 0)] };
      };
    if (this.tall === tall) return fit();
    this.tall = tall;
    this.turn = tall ? Math.PI : -Math.PI / 2;
    this.spots = this.B.x.map((x, i) => this.place(x, this.B.y[i]));
    this.set = tall
      ? {
          line: [-3.6, -20.4, 7.6, 0.24], parcel: null, kinds: [[-6.6, -26.2], [1.6, -26.2]], paper: [-10, -29, 20, 10],
          from: { at: [-0.6, -3, 0], far: 131, yaw: 7, pitch: 47, lens: 24, shift: [0, 0.03] }, away: [0, -3, 18, 28],
        }
      : {
          line: [-8.8, -12.6, 6.4, 0.2], parcel: [-15.3, -3.2, 0.4, 0], kinds: [[-8.4, -15.9], [-3.4, -15.9]], paper: [-18, -20, 36, 12],
          from: { at: [0.3, -3.2, 0], far: 58, yaw: 12, pitch: 40, lens: 24, shift: [0, -0.015] }, away: [0.6, -2, 24, 22],
        }; // prettier-ignore
    fit();
    const [x, y] = this.spots[this.on];
    Object.assign(this.van, { x, y, u: 1 });
    if (this.town) this.build();
  }
  build() {
    const { line: [x, y, l], paper: at } = this.set, // prettier-ignore
      c = sheet(this.tall ? 2048 : 3072, 1024),
      say = this.pen(at, c),
      s = this.tall ? 1.12 : 0.8;
    ['expected', 'from the map'].forEach((q, k) => say(q, this.tall ? x : x - 0.6, y - (this.tall ? 1.3 + 1.2 * k : 0.95 * k - 0.65), s, this.tall ? 'center' : 'right'));
    say('as planned', this.tall ? x + l : x + l + 0.6, this.tall ? y - 1.3 : y - 0.2, s, this.tall ? 'center' : 'left');
    say('The higher, the more stops take long.', x + l / 2, this.tall ? y - 4 : y - 1.35, 0.78 * s, 'center', 400);
    this.set.kinds.forEach(([a, b], k) => say(['busy city', 'quiet homes'][k], a + 0.62, b - 0.2, 0.8 * s, 'left', 400));
    if (this.tall) return void (this.printed = this.town.ink(c, this.printed));
    say('The map says:', this.set.kinds[0][0] - 0.7, this.set.kinds[0][1] - 0.2, 0.8 * s, 'right', 400);
    say('Boston', x - 6, y + 3.1, 1.7, 'left');
    this.printed = this.town.ink(c, this.printed);
  }
  /** Its handle for the keyboard. */
  entered(player) {
    document.getElementById('u-plan').onclick = () => (this.key({ key: 'm' }), player.wake(true));
  }
  tall_(i) {
    return LOW + HIGH * this.h[i];
  }
  /** Where the van is: { x, y, z, turn }. */
  stands() {
    const { van: v } = this,
      [x, y] = this.spots[this.on],
      z = this.tall_(this.on) + this.up[this.on];
    if (v.held) return { x: v.x, y: v.y, z: v.z };
    if (v.u >= 1) return { x, y, z };
    const u = v.u * v.u * (3 - 2 * v.u);
    return { x: mix(v.from[0], x, u), y: mix(v.from[1], y, u), z: mix(v.from[2], z, u ** 2) + (v.high ?? 0) * Math.sin(Math.PI * u) };
  }
  /** So high (0 to 1) area i goes. */
  aims(i) {
    return mix(this.mean[this.B.k[i]], this.B.p[i], this.marble.x);
  }
  scene() {
    const { set, town, B, mean } = this;
    town.count = this.n + 2;
    for (let i = 0; i < this.n; i++) {
      const [x, y] = this.spots[i],
        k = B.k[i];
      town.pieces.set([x, y, this.up[i], this.turn + 0.03 * (rnd(i, 7) - 0.5) + Math.PI / 2, HALF, this.tall_(i), rnd(i, 9), i, ...KINDS[k], 1, ...WOODS[Math.floor(rnd(i, 1) * WOODS.length)], 0.34 + 0.1 * rnd(i, 2)], EACH * i);
    }
    set.kinds.forEach(([x, y], k) => town.pieces.set([x, y, 0, 0.1, HALF, 0.34, 0.3 + 0.3 * k, -1, ...KINDS[k], 0, ...WOODS[k], 0.24], EACH * (this.n + k)));
    town.tops.grid[3] = Math.PI / 2;
    const o = (this.at_ = this.stands()),
      long = Math.round(100 * mix(mean[B.k[this.on]], B.p[this.on], this.marble.x)),
      a = this.tall ? 0.45 : 0.35;
    this.flag.say(this.marble.x > 0.5 ? [`planned: ${long}`, 'of 100 take long'] : [`expected: ${long}`, 'of 100 take long']);
    this.flag.at(o.x - 0.1 + 1.52 * Math.cos(0.32), o.y + 0.3 + 1.52 * Math.sin(0.32), o.z + 1.2, 0.32);
    const [w, d] = this.tall ? [13.5, 18] : [18, 13.5];
    town.box = [-w - 4, w + 3, this.tall ? -22 : -d - 1, d + 4, HIGH + 1.6];
    return {
      cam: set.cam, blur: 0.1,
      blocks: [this.flag.block], strips: [],
      print: this.printed, printAt: set.paper, line: set.line, balls: [this.glass(this.tall ? 0.74 : 0.5)],
      meshes: [{ shape: this.shape, at: [o.x, o.y, a, o.z] }, { shape: this.pole, at: [o.x - 0.12, o.y + 0.32, 0, o.z] }, ...(set.parcel ? [{ shape: this.parcel, at: set.parcel }] : [])],
      away: set.away, edge: this.tall ? [0.03, 0.12, 0.03, 0.16] : [0.04, 0.09, 0.04, 0.12],
    }; // prettier-ignore
  }
  /** Where everything is when the marble has come u of its way from the map alone to the plan: for the loop of the home page. */
  pose(u) {
    this.marble.x = glide(u, 0, 0.72);
    const { B, mean } = this;
    for (let i = 0; i < this.n; i++) this.h[i] = mix(mean[B.k[i]], B.p[i], glide(u, 0.1 + 0.3 * rnd(i, 11), 0.62 + 0.38 * rnd(i, 13)));
  }
  step(dt) {
    let moved = this.roll(dt);
    const { van: v } = this;
    if (settle(this.h, this.v, (i) => this.aims(i), dt)) moved = true;
    for (let i = 0; i < this.n; i++) {
      const lift = i === this.over_ ? 0.14 : 0;
      if (this.up[i] === lift) continue;
      this.up[i] = Math.abs(this.up[i] - lift) < 0.002 ? lift : mix(this.up[i], lift, 1 - Math.exp(-dt * 16));
      moved = true;
    }
    if (v.u < 1) ((v.u = Math.min(1, v.u + dt / v.long)), (moved = true));
    return moved;
  }
  /** What lies under the pointer: 'marble', 'van', or the number of an area. */
  under(ray) {
    if (this.onLine(ray)) return 'marble';
    const o = this.at_,
      g = floor(ray, o.z + 0.35),
      flag = floor(ray, o.z + 1.8);
    if (Math.hypot(g[0] - o.x, g[1] - o.y) < (this.tall ? 1.2 : 0.75) || (Math.abs(flag[0] - o.x - 1.35) < 1.5 && Math.abs(flag[1] - o.y - 0.8) < 0.9)) return 'van';
    const i = under(ray, this.spots, HALF, (j) => this.tall_(j));
    return i < 0 ? null : i;
  }
  over(ray) {
    const w = ray && this.at_ && this.under(ray);
    this.over_ = typeof w === 'number' ? w : -1;
    return typeof w === 'number' ? 'pointer' : w ? 'grab' : '';
  }
  take(ray) {
    const w = this.under(ray);
    if (typeof w !== 'string') return false;
    this.over_ = -1;
    this.holds = w;
    if (w === 'marble') this.drag(ray);
    else {
      const o = this.at_,
        g = floor(ray, o.z);
      this.grip = [o.x - g[0], o.y - g[1], o.z];
      this.went = 0;
    }
    return true;
  }
  pull(ray) {
    if (this.holds === 'marble') return this.drag(ray);
    const { van: v, grip } = this;
    if (++this.went < 2) return; // a click only
    const g = floor(ray, grip[2]);
    Object.assign(v, { held: true, x: g[0] + grip[0], y: g[1] + grip[1] });
    // it is carried over the roofs
    const near = this.spots.reduce((z, [x, y], i) => (Math.hypot(x - v.x, y - v.y) < 1.1 ? Math.max(z, this.tall_(i)) : z), 0);
    v.z = Math.max(near + 0.35, 1);
  }
  drop() {
    this.marble.held = null;
    if (this.holds === 'van' && this.van.held) this.go(this.nearest(this.van.x, this.van.y));
    this.holds = null;
  }
  press(ray) {
    const w = this.under(ray);
    if (typeof w !== 'number') return false;
    this.over_ = -1;
    this.go(w);
    return true;
  }
  nearest(x, y) {
    let best = 0,
      far = Infinity;
    this.spots.forEach(([a, b], i) => Math.hypot(a - x, b - y) < far && ((far = Math.hypot(a - x, b - y)), (best = i)));
    return best;
  }
  key(e) {
    const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.marble.to = +(e.key === 'ArrowRight');
    else if (e.key === 'm' || e.key === 'M') this.marble.to = 1 - Math.round(this.marble.to ?? this.marble.x);
    else if (by) {
      // the van goes from area to area, row by row, there and back, so that it comes to every one
      this.tour ??= this.spots
        .map(([x, y], i) => [Math.round(y / 1.2), x, i])
        .sort((a, b) => a[0] - b[0] || (a[0] % 2 ? b[1] - a[1] : a[1] - b[1]))
        .map((p) => p[2]);
      const n = this.tour.length;
      this.go(this.tour[(this.tour.indexOf(this.on) + by + n) % n]);
    } else return false;
    return true;
  }
  /** The same in words. */
  told() {
    const kind = this.B.k[this.on],
      m = Math.round(this.marble.x);
    return `${m ? 'As planned, ' : 'From the map alone, about '}${Math.round(100 * mix(this.mean[kind], this.B.p[this.on], m))} of 100 stops take long here. The map calls it ${kind ? 'quiet homes' : 'busy city'}.`;
  }
  /** The van goes to area i. */
  go(i) {
    if (i < 0 || (i === this.on && !this.van.held)) return;
    const { x, y, z } = this.stands();
    this.on = i;
    const far = Math.hypot(x - this.spots[i][0], y - this.spots[i][1]);
    Object.assign(this.van, { held: false, from: [x, y, z], u: 0, high: 0.5 + 0.12 * far, long: 0.4 + 0.03 * far });
  }
}
