/* Where in Boston does a delivery take longest? A van on its way through one piece of the city; the 100 stops of that piece; all 795 pieces
 * with their streets; the same pieces in order, from the fewest to the most long stops; and in the end the city under the visitor's hand.
 * A pure function of time. The numbers of the pieces are read off a figure; the drive and the places of the stops are only an example. */
import { clamp, fill, mix } from './stage.mjs';
import { chance, freePart, glide, part, saying, settled, shot } from './film.mjs';
import { Pieces, SIDE } from './city.mjs';

const b = (s) => `<b>${s}</b>`,
  RED = [0.812, 0.208, 0.09],
  BLUE = [0.247, 0.357, 0.753],
  INK = [0.078, 0.094, 0.169],
  HERO = 676,
  // where the van drives in this piece, along its streets; 0 to 255 is 450 metres
  ROUTE = [[26, 157], [56, 136], [87, 112], [126, 86], [133, 97], [144, 111], [207, 182], [174, 212], [158, 193], [141, 172], [131, 172], [105, 198], [83, 172], [56, 136], [87, 112]],
  STOPS = [78, 184], // places of the first two stops on the way
  VAN = 0.95,
  RING = 0.8, // two and a half minutes, as a circle
  QUICK = [3.7, 4.6],
  LONG = [6.5, 9.1],
  RISE = 9.3, // the camera goes up
  HUNDRED = 10.4, // all 100 stops
  SINK = 13.3, // they become the colour of the piece
  PULL = 13.6,
  DUSK = 14.5, // the colour runs through the city
  SORT = 19.8,
  ENDS = [24.4, 26.5, 29.0, 31.0], // at the one end, and at the other
  BACK = 31.6,
  END = 36.5;
/** So many seconds as hours and minutes, for a round of 100 stops. */
const round = (s) => `${Math.floor(s / 3600)}h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}`;
const PLACES = [['Brighton', 78, 160, 0.5], ['Charlestown', 372, 24, 1], ['East Boston', 470, 24, 0.5], ['South Boston', 455, 222, 0.5], ['Dorchester', 392, 340, 0.5], ['Hyde Park', 190, 640, 0.5], ['West Roxbury', 62, 560, 0.5]];

export class Deliveries {
  /** boston: { x, y, k: 0 city streets, 1 residential ones, p: share of long stops } of the pieces */
  constructor(boston) {
    this.B = boston;
    this.n = boston.p.length;
    // the order of the sheet: the fewest long stops first
    this.order = [...boston.p.keys()].sort((i, j) => boston.p[i] - boston.p[j] || boston.y[i] - boston.y[j] || boston.x[i] - boston.x[j]);
    this.rank = [];
    this.order.forEach((j, r) => (this.rank[j] = r));
    this.hero = this.rank[HERO];
    this.pieces = new Pieces(this.n);
    this.X = this.order.map((j) => boston.x[j] - 252.8);
    this.Y = this.order.map((j) => boston.y[j] - 337.4);
    this.p = this.order.map((j) => boston.p[j]);
    this.long = Math.round(100 * this.p[this.hero]);
    this.hand = { pick: this.hero, up: new Map([[this.hero, 1]]) };
    this.path();
    this.length = END;
    this.chapters = [
      { name: 'One van', at: 0, still: 13.0 },
      { name: '795 pieces', at: PULL - 0.1, still: 19.2 },
      { name: 'In order', at: SORT - 0.2, still: 30.8 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [2.4, 4.3, 'A van brings parcels in Boston.'],
      [4.4, 6.5, 'This stop is quick.'],
      [7.0, 9.7, 'This one takes longer than 2½ minutes.'],
      [10.6, 13.3, `Longer than 2½ minutes: ${b(this.long)} of 100 stops here.`],
      [14.9, 17.0, `Boston, in ${b(this.n)} pieces.`],
      [17.1, 19.6, 'The redder, the more stops are long.'],
      [20.3, 23.1, 'In order: from few long stops to many.'],
      [24.3, 26.7, 'Few long stops: mostly residential streets.'],
      [28.7, 31.2, 'Many long stops: mostly big city streets.'],
      [31.6, 33.9, `Residential streets: ${b(95)} seconds a stop. City: ${b(147)}.`],
      [34.1, 36.5, `100 stops, residential: ${b(round(9500))}. City: ${b(round(14700))}.`],
    ];
    this.frame(1440, 900);
  }
  /** The drive as a smooth line, and the places of 100 stops along the streets of the piece. */
  path() {
    const at = ([x, y]) => [this.X[this.hero] + (x / 255 - 0.5) * SIDE, this.Y[this.hero] + (y / 255 - 0.5) * SIDE],
      P = ROUTE.map(at),
      s = [0];
    for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const raw = (d) => {
      const i = Math.max(1, s.findIndex((v) => v >= d)),
        u = clamp((d - s[i - 1]) / (s[i] - s[i - 1]));
      return [mix(P[i - 1][0], P[i][0], u), mix(P[i - 1][1], P[i][1], u)];
    };
    // corners are taken in a curve
    this.drive = (d) => {
      let x = 0,
        y = 0;
      for (let k = -4; k <= 4; k++) {
        const [a, c] = raw(clamp(d + k * 0.1, 0, s.at(-1)));
        x += a / 9;
        y += c / 9;
      }
      return [x, y];
    };
    this.way = s.at(-1);
    this.unit = SIDE / 255;
  }
  /** lists: the streets of the pieces as in the file; 100 places on those of the first piece, for its 100 stops. */
  onstreets(lists) {
    const all = [];
    for (const { kind, at } of lists[HERO])
      if (kind > 1)
        for (let i = 2; i < at.length; i += 2) {
          const [x, y, X, Y] = [at[i - 2], at[i - 1], at[i], at[i + 1]].map((v) => (v / 255 - 0.5) * SIDE),
            l = Math.hypot(X - x, Y - y);
          for (let d = 0.12; d < l; d += 0.24) {
            const q = [mix(x, X, d / l) - ((Y - y) / l) * 0.2 * (all.length % 2 ? 1 : -1), mix(y, Y, d / l) + ((X - x) / l) * 0.2 * (all.length % 2 ? 1 : -1)],
              [a, c] = [Math.abs(q[0]), Math.abs(q[1]) / 0.953];
            if (Math.max(a, a * 0.5 + c * 0.866) < 6.6) all.push(q);
          }
        }
    // spread them: each new one is the farthest from those before
    const out = [all[7]],
      far = all.map((q) => Math.hypot(q[0] - out[0][0], q[1] - out[0][1]));
    while (out.length < 100) {
      const k = far.reduce((m, v, i) => (v > far[m] ? i : m), 0);
      out.push(all[k]);
      all.forEach((q, i) => (far[i] = Math.min(far[i], Math.hypot(q[0] - all[k][0], q[1] - all[k][1]))));
    }
    const mixed = out.map((_, i) => i).sort((i, j) => chance(i, 3) - chance(j, 3));
    this.stops = out.map(([x, y], i) => ({ x: x + this.X[this.hero], y: y + this.Y[this.hero], long: mixed[i] < this.long }));
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      n = this.n;
    // the sheet: a honeycomb; from left to right, on a tall picture from the top down
    const DX = 16.2,
      DY = 13.6,
      cols = tall ? 20 : 35,
      rows = Math.ceil(n / cols);
    this.sx = new Float64Array(n);
    this.sy = new Float64Array(n);
    const W = (cols + 0.5) * DX,
      H = rows * DY;
    this.sheet = { w: W + 4, h: H + 4, x: tall ? 0 : 262 + 150 + W / 2, y: tall ? 346 + 110 + H / 2 : 0 };
    for (let r = 0; r < n; r++) {
      const c = tall ? r % cols : Math.floor(r / rows),
        q = tall ? Math.floor(r / cols) : r % rows;
      this.sx[r] = this.sheet.x + (c - (cols - 1) / 2 + (q % 2 ? 0.25 : -0.25)) * DX;
      this.sy[r] = this.sheet.y + (q - (rows - 1) / 2) * DY;
    }
    // in the end the city, and beside it one piece, large
    const size = tall ? 17 : 34,
      pw = 14.32 * size,
      ph = 16.54 * 0.953 * size,
      W2 = tall ? 524 : 524 + 70 + pw,
      H2 = tall ? 692 + 20 + ph : 692;
    this.print = { size, x: tall ? 0 : 262 + 70 + pw / 2, y: tall ? 346 + 20 + ph / 2 : 0 };
    const [hx, hy] = [this.X[this.hero], this.Y[this.hero]],
      [ax, ay] = this.drive(2),
      [bx, by] = this.drive(STOPS[0] * this.unit),
      [cx, cy] = this.drive(STOPS[1] * this.unit),
      close = (x, y, w, h, o) => ({ x, y, zoom: tall ? fill(free, w * 0.52, h) : fill(free, w, h), ...o, blur: (o.blur ?? 46) * (tall ? 0.6 : 1) }),
      { sheet } = this,
      end = (left, o) => {
        const c = tall ? 5.2 : 6.4;
        return tall
          ? { x: 0, y: sheet.y + (left ? -1 : 1) * (sheet.h / 2 - 0.5 * c * DY * 1.6), zoom: free[2] / (6.2 * DX), ...o }
          : { x: sheet.x + (left ? -1 : 1) * (sheet.w / 2 - 0.5 * c * DX * 1.0), y: 0, zoom: free[2] / (c * DX), ...o };
      };
    this.shots = [
      [0, close(ax + 1.2, ay - 0.2, 12.5, 6.1, { pitch: 50, yaw: -34, blur: 40 })],
      [QUICK[0] + 0.3, close(bx + 0.5, by, 7.4, 3.6, { pitch: 54, yaw: -14 })],
      [QUICK[1] - 0.2, close(bx + 0.6, by, 7.4, 3.6, { pitch: 53, yaw: -11 })],
      [LONG[0] + 0.3, close(cx, cy, 7.6, 3.7, { pitch: 48, yaw: 6 })],
      [RISE - 0.3, close(cx, cy, 7.0, 3.4, { pitch: 45, yaw: 11 })],
      [HUNDRED + 1.2, { x: hx, y: hy, zoom: fill(free, 17.5, 16.8), pitch: 14, yaw: 3, blur: 26 }],
      [PULL, { x: hx, y: hy, zoom: fill(free, 17, 16.4), pitch: 10, yaw: 2, blur: 26 }],
      [DUSK + 3.0, tall ? { zoom: fill(free, 540, 700), pitch: 12, yaw: 6, blur: 6 } : { zoom: fill(free, 850, 470), x: 6, y: 6, pitch: 40, yaw: 64, blur: 7 }],
      [SORT - 0.2, tall ? { zoom: fill(free, 535, 695), pitch: 10, yaw: 4, blur: 6 } : { zoom: fill(free, 830, 460), x: 6, y: 6, pitch: 38, yaw: 57, blur: 7 }],
      [SORT + 3.4, { x: sheet.x, y: sheet.y, zoom: fill(free, sheet.w, sheet.h), pitch: 6 }],
      [ENDS[0], end(1, { pitch: 26, yaw: -5, blur: 16 })],
      [ENDS[1], end(1, { pitch: 26, yaw: -3, blur: 16 })],
      [(ENDS[1] + ENDS[2]) / 2, { x: sheet.x, y: sheet.y, zoom: fill(free, sheet.w * 0.62, sheet.h * 0.62), pitch: 16, blur: 8 }],
      [ENDS[2], end(0, { pitch: 26, yaw: 3, blur: 16 })],
      [ENDS[3], end(0, { pitch: 26, yaw: 5, blur: 16 })],
      [END - 1.1, settled(free, tall, W2, H2, { x: tall ? 0 : (W2 - 524) / 2, y: tall ? (H2 - 692) / 2 : 0 })],
    ];
    return free;
  }
  /** How far along its way the van is. */
  gone(t) {
    const [a, c] = STOPS.map((v) => v * this.unit);
    return mix(2.2, a, glide(t, -1.4, QUICK[0])) + (c - a) * glide(t, QUICK[1], LONG[0]) + (this.way - c - 1) * glide(t, LONG[1], HUNDRED + 3.6);
  }
  /** When a piece goes from the sheet, to be in the city again: in a wave from the left edge. */
  leaves(r) {
    return BACK + 1.0 + 1.3 * clamp(((this.tall ? this.sy[r] - this.sheet.y : this.sx[r] - this.sheet.x) / (this.tall ? this.sheet.h : this.sheet.w)) + 0.5);
  }
  at(t) {
    const { pieces, n, hero, X, Y, p, hand, tall } = this,
      yours = t >= END,
      cam = shot(this.shots, t),
      marks = [],
      words = [],
      gap = mix(-0.3, 0.5, glide(t, DUSK + 1.2, DUSK + 3)), // first they overlap a little: one map
      back = t >= BACK;
    for (let r = 0; r < n; r++) {
      const far = Math.hypot(X[r] - X[hero], Y[r] - Y[hero]),
        tint = r === hero ? glide(t, SINK, SINK + 1.1) : glide(t, DUSK + far / 210 + 0.3 * chance(r), DUSK + far / 210 + 0.3 * chance(r) + 0.9);
      let x = X[r],
        y = Y[r],
        z = 0,
        turn = 0,
        alpha = 1;
      if (t > SORT) {
        // into order they fly; back in the city, each is there again when it has gone from the sheet
        const at = SORT + 1.75 * (r / n) + 0.3 * chance(r),
          home = back ? part(t, this.leaves(r), this.leaves(r) + 1.3) : 0,
          u = home > 0.5 ? 0 : glide(t, at, at + 1.7),
          lift = 4 * u * (1 - u);
        alpha = home > 0.5 ? glide(home, 0.5, 1) : 1 - glide(home, 0, 0.5);
        x = mix(X[r], this.sx[r], u);
        y = mix(Y[r], this.sy[r], u) - 26 * lift * (chance(r, 1) - 0.5);
        z = lift * (34 + 40 * chance(r, 2));
        turn = 0.5 * Math.sin(2 * Math.PI * u) * (0.4 + chance(r, 1));
      }
      if (yours) z = 13 * (hand.up.get(r) ?? 0);
      pieces.set(r, x, y, z, 1, p[r] * tint, alpha, turn, gap);
    }
    /* the drive */
    const d = this.gone(t),
      [vx, vy] = this.drive(d),
      [wx, wy] = this.drive(d + 0.12),
      [qx, qy] = this.drive(d - 0.12),
      fade = 1 - glide(t, PULL - 0.6, PULL + 0.6);
    let van = null;
    if (fade > 0) {
      van = { x: vx, y: vy, z: 0, way: Math.atan2(wy - qy, wx - qx), size: VAN, alpha: fade };
      // the circle is two and a half minutes; the disc in it is the time that the van has stood there
      [[QUICK, 0.42, STOPS[0]], [LONG, 1.75, STOPS[1]]].forEach(([[a, z], much, at], i) => {
        const [x, y] = this.drive(at * this.unit),
          on = glide(t, a - 0.1, a + 0.3) * (1 - glide(t, HUNDRED - 0.6, HUNDRED + 0.2)),
          u = part(t, a, z - 0.1) * much,
          left = glide(t, z, z + 0.8);
        if (on <= 0) return;
        marks.push([x, y, 0.004, RING * u * mix(1, i ? 0.55 : 0.8, left), u > 1 ? RED : BLUE, on * (u > 1 ? 0.92 : 0.5)]);
        marks.push([x, y, 0.006, -RING, INK, on * (1 - left)]);
      });
    }
    /* the hundred stops */
    if (this.stops && t > HUNDRED && t < SINK + 1.4)
      this.stops.forEach((s, i) => {
        const a = HUNDRED + 1.9 * (i / 100),
          r = 0.17 * glide(t, a, a + 0.3) * (1 - glide(t, SINK + 0.4 * chance(i), SINK + 0.4 * chance(i) + 0.8));
        if (r > 0.002) marks.push([s.x, s.y, 0.01, r * (s.long ? 1.15 : 0.85), s.long ? RED : BLUE, 1]);
      });
    /* the large piece */
    const take = glide(t, BACK + 0.3, END - 0.2);
    let print = null;
    if (take > 0) {
      const { x, y, size } = this.print,
        i = yours ? hand.pick : hero;
      print = { i, x: mix(yours ? X[i] : this.sx[i], x, take), y: mix(yours ? Y[i] : this.sy[i], y, take), z: 1 + 60 * 4 * take * (1 - take), size: mix(1, size, take) };
    }
    const names = glide(t, END - 0.6, END);
    if (names > 0) for (const [s, x, y, align] of PLACES) words.push({ s, x: x - 252.8, y: y - 337.4, size: (tall ? 11.5 : 15) / cam.zoom, align, alpha: names, colour: 'ink' });
    const say = yours ? { text: this.tell(), alpha: 1, key: 'yours' + (this.touched ? hand.pick : '') } : saying(this.lines, t);
    return { cam, pieces, marks, van, print, words, say, layer: this.layer, white: { bottom: tall ? 142 : 128, soft: mix(tall ? 90 : 120, 36, glide(t, RISE, HUNDRED + 1)) } };
  }

  /* ---------- your turn ---------- */
  /** The card of the home sheet, a piece of the city, turns into the one where the van is. */
  get door() {
    return { x: this.X[this.hero], y: this.Y[this.hero], w: SIDE, fade: [0.6, 0.86] };
  }
  tell() {
    const r = this.hand.pick;
    const n = b(Math.round(100 * this.p[r]));
    if (!this.touched) return `Tap the map: where would your round be quick? Here, ${n} of 100 stops are long.`;
    // against the other pieces: more than half of them have more long stops, or fewer
    const than = (more) => this.p.filter((p) => (more ? p > this.p[r] : p < this.p[r])).length > this.n / 2,
      means = than(true) ? 'Quick: most of Boston has more.' : than(false) ? 'Slow: most of Boston has fewer.' : 'In the middle for Boston.';
    return `${this.B.k[this.order[r]] ? 'Residential' : 'City'}: ${n} of 100 stops are long. ${means}`;
  }
  tick(dt, t) {
    const { hand } = this;
    if (t < END) {
      hand.pick = this.hero;
      hand.up = new Map([[this.hero, 1]]);
      this.touched = false;
      return false;
    }
    let live = false;
    for (const [r, v] of hand.up) {
      const to = +(r === hand.pick),
        w = Math.abs(to - v) < 0.004 ? to : v + (to - v) * (1 - Math.exp(-dt * 11));
      if (w !== v) live = true;
      w ? hand.up.set(r, w) : hand.up.delete(r);
    }
    return live;
  }
  /** The piece of the city under a point of the screen, or -1. */
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    let best = -1,
      far = 10;
    for (let r = 0; r < this.n; r++) {
      const d = Math.hypot(x - this.X[r], y - this.Y[r]);
      if (d < far) [far, best] = [d, r];
    }
    return best;
  }
  choose(r) {
    const { hand } = this;
    if (r < 0 || r === hand.pick) return;
    hand.pick = r;
    if (!hand.up.has(r)) hand.up.set(r, 0.01);
    this.touched = true;
  }
  hover(e, lens, t) {
    if (t < END) return '';
    const r = this.find(e, lens);
    if (e.pointerType === 'mouse') this.choose(r);
    return r < 0 ? '' : 'pointer';
  }
  down(e, lens, t) {
    if (t < END) return false;
    const r = this.find(e, lens);
    this.choose(r);
    return r >= 0;
  }
  move(e, lens) {
    this.choose(this.find(e, lens));
  }
  key(e, t) {
    if (t < END) return false;
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d) this.choose(clamp(this.hand.pick + d, 0, this.n - 1));
    return !!d;
  }
}
