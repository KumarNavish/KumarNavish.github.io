/* The opening of the weather: 160 versions of one weather program, each a wooden block dipped in paint, as high and as blue as the chance of rain that it gives. Its
 * forecast is printed on top, as on a phone. The marble lets them learn, round by round. Worked out by the paper's own method for the 14 days, not drawn: every height,
 * the 220 rounds and the promise of 4,817 (published-maths.mjs; the same start as in the film, town-rain-film.mjs). Drawn freely: which version stands where, the paper
 * umbrella with the couple who marry tomorrow, and the reel: on it is the rest of the thread, of which one piece as long as the groove stands for 220 rounds. */
import { clamp, glide, mix } from './town-film.mjs';
import { chance as luck } from './film.mjs';
import { Ground, quantile } from './published-maths.mjs';
import { START, wetDays, WEEKS } from './rain-days.mjs';
import { EACH, linear, number, Opening, PieceTown, plate, rnd, SERIF, settle, sheet, tube, under, WOODS } from './town-pieces.mjs';

export const N = 160,
  HIGH = 3, // so high is a block that is sure of rain
  HALF = 0.49,
  LOW = 0.12, // one that is sure of no rain is still there
  DIP = 0.42; // so deep it was in the paint
const NEAR = 158, // the place in front beside the last one
  CELL = 1.1,
  sure = (x) => 1 / (1 + Math.exp(-x)),
  /** From white over pale to deep blue. */
  BLUES = [[0, '#fffefa'], [0.25, '#e6effe'], [0.5, '#a9c6fb'], [0.75, '#3f70e0'], [1, '#1737a8']].map(([p, c]) => [p, linear(c)]),
  between = (p) => {
    const k = Math.min(BLUES.length - 2, Math.floor(p * 4)),
      u = p * 4 - k;
    return BLUES[k][1].map((v, i) => mix(v, BLUES[k + 1][1][i], u));
  };
export { between as blue };

/** What the 160 say after every round, from the start to the end of learning: { rounds, took, chances(k): 160 numbers, yes(k): how many say rain }. */
export function learning(weather) {
  const days = wetDays(weather),
    ground = new Ground(WEEKS, days.filter(Boolean).length),
    run = ground.run(...START),
    z = Array.from({ length: N }, (_, i) => quantile((i + 0.5) / N)),
    chances = (k) => {
      const a = Math.min(run.took, Math.floor(k)),
        b = Math.min(run.took, a + 1),
        [m, c] = [mix(run.m[a], run.m[b], k - a), mix(run.c[a], run.c[b], k - a)];
      return z.map((v) => sure(m + c * v));
    };
  return { ground, rounds: run.rounds, took: run.took, chances, yes: (k) => chances(k).filter((p) => p > 0.5).length };
}

/* ---------- the forecasts on top ---------- */
const COLS = 11,
  ROWS = 11,
  PX = 176;
/** The 101 forecasts, 0% to 100%, each in its cell: a sun, a sun behind a cloud, a cloud with some drops or with many; and behind them the 14 days of April,
 * as leaves of a calendar: dry or wet. */
function forecasts(days) {
  const c = sheet(COLS * PX, ROWS * PX),
    g = c.getContext('2d');
  g.textAlign = 'center';
  g.lineCap = 'round';
  for (let k = 0; k <= 100 + days.length; k++) {
    const day = k - 101,
      dark = day < 0 && k > 62,
      ink = dark ? '#ffffff' : '#1b2a63',
      cloud = dark ? '#ffffff' : k > 50 ? '#f7faff' : '#c3d3f6';
    g.save();
    g.translate((k % COLS) * PX, Math.floor(k / COLS) * PX);
    g.scale(PX / 100, PX / 100);
    g.fillStyle = ink;
    g.font = `600 ${k === 100 ? 34 : 39}px ${SERIF}`;
    if (day < 0) g.fillText(k + '%', 51, 87);
    else {
      g.font = `600 36px ${SERIF}`;
      g.fillText(13 + day, 50, 88);
    }
    const sun = (x, y, r) => {
      g.fillStyle = g.strokeStyle = '#f2a71b';
      g.lineWidth = r * 0.26;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.2;
        g.beginPath();
        g.moveTo(x + 1.42 * r * Math.cos(a), y + 1.42 * r * Math.sin(a));
        g.lineTo(x + 1.85 * r * Math.cos(a), y + 1.85 * r * Math.sin(a));
        g.stroke();
      }
    };
    const puff = (x, y, s) => {
      g.fillStyle = cloud;
      g.beginPath();
      for (const [a, b, r] of [[-13, 3, 8], [-3, -3, 12], [11, 2, 9]]) (g.moveTo(x + s * (a + r), y + s * b), g.arc(x + s * a, y + s * b, s * r, 0, 7));
      g.rect(x - 13 * s, y, 24 * s, 11 * s);
      g.fill();
    };
    if (day >= 0 && days[day]) {
      puff(50, 26, 1.15);
      g.strokeStyle = '#2347b8';
      g.lineWidth = 4;
      for (const x of [33, 44, 55, 66]) {
        g.beginPath();
        g.moveTo(x + 2, 44);
        g.lineTo(x - 2, 54);
        g.stroke();
      }
    } else if (day >= 0) sun(50, 32, 13);
    else if (k <= 25) sun(50, 31, 12);
    else if (k <= 50) (sun(62, 25, 9.5), puff(46, 34, 1.05));
    else {
      puff(50, 24, 1.05);
      g.strokeStyle = dark ? '#cfe0ff' : '#2347b8';
      g.lineWidth = 3.6;
      for (const x of k <= 75 ? [42, 56] : [34, 44, 54, 64]) {
        g.beginPath();
        g.moveTo(x + 2, 42);
        g.lineTo(x - 1.5, 50);
        g.stroke();
      }
    }
    g.restore();
  }
  return c;
}

/* ---------- the things beside them ---------- */
/** The two who marry tomorrow, as wooden peg dolls: his hat, her veil. */
function couple() {
  const o = [],
    skin = linear('#f6d3a2'),
    navy = linear('#24367f'),
    cream = linear('#fffdf6'),
    ball = (x, z, r, colour, gloss, from = 0, to = Math.PI) => tube(o, Array.from({ length: 15 }, (_, k) => ((a) => [x, 0, z - r * Math.cos(a), Math.max(0, r * Math.sin(a))])(mix(from, to, k / 14))), colour, gloss, 28); // prettier-ignore
  // he
  const h = -0.47;
  tube(o, [[h, 0, 0, 0], [h, 0, 0, 0.36], [h, 0, 0.04, 0.39], [h, 0, 0.5, 0.36], [h, 0, 0.95, 0.27], [h, 0, 1.08, 0.13], [h, 0, 1.1, 0]], navy, 0.55, 32); // prettier-ignore
  ball(h, 1.36, 0.31, skin, 0.5);
  tube(o, [[h, 0, 1.5, 0], [h, 0, 1.5, 0.45], [h, 0, 1.55, 0.45], [h, 0, 1.55, 0.29], [h, 0, 1.98, 0.31], [h, 0, 2.0, 0.28], [h, 0, 2.0, 0]], linear('#1b2350'), 0.5, 32); // prettier-ignore
  tube(o, [[h, 0, 1.56, 0.297], [h, 0, 1.66, 0.303]], linear('#e8b23c'), 0.6, 32); // prettier-ignore
  // his shirt and tie, on the side that is seen
  plate(o, [[h - 0.1, -0.368, 0.5], [h + 0.1, -0.368, 0.5], [h + 0.13, -0.27, 1.0], [h - 0.13, -0.27, 1.0]], [0, -0.98, 0.2], cream, 0.45); // prettier-ignore
  plate(o, [[h - 0.09, -0.305, 0.9], [h + 0.09, -0.305, 1.0], [h + 0.09, -0.305, 0.88], [h - 0.09, -0.305, 1.0]], [0, -1, 0], linear('#cf3524'), 0.5); // prettier-ignore
  // she
  const s = 0.47;
  tube(o, [[s, 0, 0, 0], [s, 0, 0, 0.56], [s, 0, 0.05, 0.58], [s, 0, 0.35, 0.46], [s, 0, 0.68, 0.29], [s, 0, 0.78, 0.25], [s, 0, 0.98, 0.25], [s, 0, 1.06, 0.13], [s, 0, 1.08, 0]], cream, 0.5, 32); // prettier-ignore
  tube(o, [[s, 0, 0.7, 0.29], [s, 0, 0.78, 0.268]], linear('#9db8f2'), 0.6, 32); // prettier-ignore
  ball(s, 1.34, 0.3, skin, 0.5);
  ball(s, 1.39, 0.335, linear('#7a3f1d'), 0.5, 1.75, Math.PI);
  ball(s, 1.74, 0.13, linear('#7a3f1d'), 0.5);
  for (const x of [h, s]) for (const e of [-0.1, 0.1]) tube(o, [[x + e, -0.292, 1.4, 0], [x + e, -0.296, 1.4, 0.034], [x + e, -0.32, 1.4, 0.02], [x + e, -0.322, 1.4, 0]], [0.02, 0.025, 0.06], 0.7, 10); // prettier-ignore
  // flowers in her hands
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.05 * Math.sqrt(i);
    tube(o, [[s + r * Math.cos(a), -0.33, 0.62 + r * Math.sin(a), 0], [s + r * Math.cos(a), -0.36, 0.62 + r * Math.sin(a), 0.055], [s + r * Math.cos(a), -0.41, 0.62 + r * Math.sin(a), 0.04], [s + r * Math.cos(a), -0.42, 0.62 + r * Math.sin(a), 0]], i % 3 ? linear('#cf3524') : linear('#f3b9ae'), 0.45, 10); // prettier-ignore
  }
  return o;
}
const RED = [0.66, 0.045, 0.035],
  WHITE = [0.93, 0.9, 0.84];
/** A paper umbrella, as in a glass of lemonade. It lies on its rim and on the end of its stick, which points along x; its top looks along -x and up. */
function umbrella() {
  const o = [],
    R = 1.95,
    H = 0.82,
    L = 3.5,
    a = Math.atan2(R, L - H), // so much the stick rises towards the top
    set = ([x, y, z]) => [-(x * Math.cos(a) - z * Math.sin(a)), y, x * Math.sin(a) + z * Math.cos(a)], // x along the stick, from its end
    way = (p, q, r) => {
      const [u, v] = [q, r].map((s) => s.map((t, i) => t - p[i])),
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(...n);
      return n.map((t) => t / l);
    },
    FOLDS = 48,
    // the colours in rings: white in the middle, red, a white ring, red, and a white rim
    rings = [[0.05, RED], [0.3, WHITE], [0.36, RED], [0.72, WHITE], [0.8, RED], [0.93, WHITE], [1]],
    point = (r, k, off) => {
      const w = (k / FOLDS) * 2 * Math.PI,
        fold = (k % 2 ? 0.055 : -0.055) * r ** 0.7,
        bow = H * (1 - r) + 0.16 * Math.sin(Math.PI * r); // it is bent a little
      return set([L - H + bow + fold - off, R * r * Math.cos(w), R * r * Math.sin(w)]);
    };
  for (const off of [0, 0.03])
    rings.slice(0, -1).forEach(([r, colour], j) => {
      const s = rings[j + 1][0];
      for (let k = 0; k < FOLDS; k++) {
        const [p, q, t, u] = [point(r, k, off), point(s, k, off), point(s, k + 1, off), point(r, k + 1, off)];
        let n = way(p, q, t);
        const out = set([1, 0, 0]);
        if ((n[0] * out[0] + n[2] * out[2] > 0) === off > 0) n = n.map((v) => -v);
        plate(o, [p, q, t, u], n, off ? colour.map((v) => v * 0.8) : colour, 0.36);
      }
    });
  const line = (l) => l.map(([x, r]) => [...set([x, 0, 0]), r]);
  tube(o, line([[0, 0], [0.01, 0.03], [0.35, 0.062], [L + 0.12, 0.062], [L + 0.3, 0.035], [L + 0.31, 0]]), WOODS[0], 0.3, 12); // prettier-ignore
  tube(o, line([[L - 0.02, 0], [L - 0.02, 0.17], [L + 0.05, 0.19], [L + 0.11, 0.14], [L + 0.11, 0]]), linear('#1c3fae'), 0.5, 20); // prettier-ignore
  tube(o, line([[L - H - 0.42, 0], [L - H - 0.42, 0.13], [L - H - 0.1, 0.13], [L - H - 0.1, 0]]), WHITE, 0.4, 16); // prettier-ignore
  return o;
}
/** A wooden reel with blue thread that stands on the table. */
function reel() {
  const o = [],
    wood = linear('#e4ba80'),
    thread = [0.05, 0.13, 0.55];
  tube(o, [[0, 0, 0, 0], [0, 0, 0.0, 0.8], [0, 0, 0.06, 0.88], [0, 0, 0.2, 0.88], [0, 0, 0.42, 0.62]], wood, 0.3, 48); // prettier-ignore
  const turns = 22;
  tube(o, Array.from({ length: turns * 6 + 1 }, (_, i) => [0, 0, 0.36 + (1.42 * i) / (turns * 6), 0.72 + 0.026 * Math.abs(Math.sin((i / 6) * Math.PI)) + 0.05 * Math.sin((i / (turns * 6)) * Math.PI)]), thread, 0.42, 48); // prettier-ignore
  tube(o, [[0, 0, 1.72, 0.62], [0, 0, 1.94, 0.88], [0, 0, 2.08, 0.88], [0, 0, 2.14, 0.8], [0, 0, 2.14, 0.2], [0, 0, 2.0, 0.17]], wood, 0.3, 48); // prettier-ignore
  tube(o, [[0, 0, 2.02, 0.2], [0, 0, 2.02, 0]], [0.12, 0.07, 0.03], 0.1, 24); // prettier-ignore
  return o;
}
/** A thread on the table through these points. */
export function lying(points, r = 0.035) {
  const path = [],
    n = points.length;
  for (let i = 0; i + 1 < n; i++)
    for (let k = 0; k < 14; k++) {
      const u = k / 14,
        [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(n - 1, i + 2)]];
      path.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3)).concat(r));
    }
  path.push([...points.at(-1), r]);
  return tube([], path, [0.05, 0.13, 0.55], 0.4, 8);
}

export class RainTown extends Opening {
  constructor(weather, beats) {
    super(0, false, beats);
    this.days = wetDays(weather);
    this.learned = learning(weather);
    this.h = Float32Array.from(this.learned.chances(0));
    this.v = new Float32Array(N);
    this.up = new Float32Array(N);
    this.limits = { yaw: [-46, 40], pitch: [-18, 34], far: [0.5, 1.12] };
    // who stands where: no order, as in the film
    this.seat = [];
    Array.from({ length: N }, (_, i) => i).sort((i, j) => luck(i, 7) - luck(j, 7)).forEach((i, k) => (this.seat[i] = k));
    // one that says 90% stands in front, beside the couple
    this.hero = this.learned.chances(0).findIndex((p) => Math.round(100 * p) === 90);
    this.seat[this.seat.indexOf(NEAR)] = this.seat[this.hero];
    this.seat[this.hero] = NEAR;
  }
  get round() {
    return this.marble.x * this.learned.took;
  }
  open(canvas) {
    const t = (this.town = new PieceTown(canvas, 4, this.most ?? N));
    t.tops = { t: t.picture(forecasts(this.days)), grid: [COLS, ROWS, 1.0, 0] };
    this.couple = t.mesh(couple());
    this.umbrella = t.mesh(umbrella());
    this.reel = t.mesh(reel());
    this.flag = t.stand(3.7, 1.75, [0.74, 0.5]);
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
    const cols = tall ? 10 : 16,
      rows = N / cols;
    this.spots = this.seat.map((k, i) => [((k % cols) + 0.5 - cols / 2) * CELL + 0.05 * (rnd(i, 3) - 0.5), (rows - Math.floor(k / cols) - 0.5) * CELL + 0.05 * (rnd(i, 5) - 0.5), 0.07 * (rnd(i, 7) - 0.5)]);
    this.set = tall
      ? {
          line: [-3.9, -3.5, 7.2, 0.2], flag: [-3, -1.05, 0.1], reel: [3.7, -7.2], umbrella: null, couple: [4, -1.35, 0.1, 0], paper: [-8, -12, 16, 12],
          from: { at: [0.1, 4.2, 0], far: 81, yaw: 9, pitch: 45, lens: 24, shift: [0, 0.02] }, away: [0, 5, 14, 24],
        }
      : {
          line: [-3.2, -2.9, 6.6, 0.17], flag: [-6.6, -1.7, 0.12], reel: [6.7, -2.6], umbrella: [13.9, 1.2, 0.12, 0], couple: [10.9, -0.7, 0.12, 0], paper: [-12, -8, 24, 8],
          from: { at: [1.5, 3.2, 0], far: 42, yaw: 13, pitch: 38, lens: 24, shift: [0, -0.04] }, away: [0.9, 4, 21, 17],
        }; // prettier-ignore
    fit();
    this.printed = null;
    if (this.town) this.build();
  }
  build() {
    const { line: [x, y, l], reel: [rx, ry] } = this.set, // prettier-ignore
      at = this.set.paper,
      wide = this.tall ? 2048 : 3072,
      c = sheet(wide, Math.round((wide * at[3]) / at[2])),
      say = this.pen(at, c),
      s = this.tall ? 1.06 : 1;
    say('0', x - 0.55, y - 0.18, 0.56 * s, 'right');
    say(String(this.learned.took), x + l + (this.tall ? 0.1 : 0.5), this.tall ? y + 0.55 : y - 0.18, 0.56 * s, 'left');
    say('rounds of learning', x + l / 2, y - 1.02, 0.56 * s);
    const [px, py, side] = this.tall ? [rx - 1.5, ry + 0.3, 'right'] : [rx + 0.6, ry - 1.62, 'center'];
    say('Promised before the start:', px, py, 0.44 * s, side, 400);
    say(`at most ${number(this.learned.rounds)} rounds`, px, py - 0.62, 0.5 * s, side);
    this.printed = this.town.ink(c, this.ink_);
    this.ink_ = this.printed;
    // the thread comes out of the groove and goes to the reel
    const ends = x + l + 0.12;
    this.thread = this.town.mesh(lying(this.tall ? [[ends, y, 0.04], [ends + 0.5, y - 0.4, 0.035], [ends + 0.75, y - 1.6, 0.035], [rx + 1.25, ry + 0.2, 0.035], [rx + 0.75, ry - 0.8, 0.2], [rx + 0.1, ry - 0.76, 0.62]] : [[ends, y, 0.04], [ends + 0.45, y + 0.34, 0.035], [ends + 1.2, y + 0.5, 0.035], [rx - 1.3, ry - 0.95, 0.035], [rx - 0.35, ry - 1.02, 0.25], [rx + 0.1, ry - 0.76, 0.62]])); // prettier-ignore
  }
  /** Its handle for the keyboard: to the end of learning, or back. */
  entered(player) {
    document.getElementById('n-learn').onclick = () => ((this.marble.to = +(this.marble.x < 0.99)), player.wake(true));
  }
  scene() {
    const { set, town } = this,
      { cam } = set;
    for (let i = 0; i < N; i++) {
      const [x, y, turn] = this.spots[i],
        p = clamp(this.h[i]);
      town.pieces.set([x, y, this.up[i], turn, HALF, LOW + (HIGH - LOW) * p, rnd(i, 9), Math.round(100 * p), ...between(p), 1, ...WOODS[Math.floor(rnd(i, 1) * WOODS.length)], DIP + 0.1 * rnd(i, 2)], EACH * i);
    }
    const wide = (this.tall ? 5 : 8) * CELL,
      deep = (this.tall ? 16 : 10) * CELL,
      [fx, fy, ft] = set.flag;
    town.box = [-wide - 5, wide + (this.tall ? 3 : 7), this.tall ? -10 : -6, deep + 5, HIGH + 0.9];
    this.flag.say([`${this.yes()} of ${N}`, 'say rain']);
    this.flag.at(fx, fy, 0, ft);
    return {
      cam, blur: this.tall ? 0.08 : 0.12,
      blocks: [this.flag.block], strips: [],
      print: this.printed, printAt: set.paper, line: set.line, balls: [this.glass()],
      meshes: [{ shape: this.reel, at: [...set.reel, 0.4, 0] }, { shape: this.thread, at: [0, 0, 0, 0] }, ...(set.umbrella ? [{ shape: this.umbrella, at: set.umbrella }] : []), ...(set.couple ? [{ shape: this.couple, at: set.couple }] : [])],
      away: set.away, edge: this.tall ? [0.03, 0.12, 0.03, 0.16] : [0.04, 0.1, 0.04, 0.12],
    }; // prettier-ignore
  }
  /** How many say rain at the round where the marble is. */
  yes() {
    return this.learned.yes(this.round);
  }
  /** Where everything is when the marble has come u of its way: for the loop of the home page. */
  pose(u) {
    this.marble.x = glide(u, 0, 0.8);
    for (let i = 0; i < N; i++) this.h[i] = this.learned.chances(this.learned.took * glide(u, 0.06 + 0.14 * rnd(i, 11), 0.86 + 0.14 * rnd(i, 13)))[i];
  }
  step(dt) {
    let moved = this.roll(dt);
    const to = this.learned.chances(this.round);
    if (settle(this.h, this.v, (i) => to[i], dt)) moved = true;
    for (let i = 0; i < N; i++) {
      const lift = i === this.over_ ? 0.16 : 0;
      if (this.up[i] === lift) continue;
      this.up[i] = Math.abs(this.up[i] - lift) < 0.002 ? lift : mix(this.up[i], lift, 1 - Math.exp(-dt * 16));
      moved = true;
    }
    return moved;
  }
  over(ray) {
    this.over_ = -1;
    if (!ray) return '';
    if (this.onLine(ray)) return 'grab';
    this.over_ = under(ray, this.spots, HALF, (i) => LOW + (HIGH - LOW) * this.h[i]);
    return '';
  }
  take(ray) {
    if (!this.onLine(ray)) return false;
    this.over_ = -1;
    this.drag(ray);
    return true;
  }
  pull(ray) {
    this.drag(ray);
  }
  drop() {
    this.marble.held = null;
  }
  key(e) {
    const by = { ArrowLeft: -10, ArrowRight: 10, PageDown: -50, PageUp: 50, Home: -1e3, End: 1e3 }[e.key];
    if (!by) return false;
    this.marble.to = clamp((this.marble.to ?? this.marble.x) + by / this.learned.took);
    return true;
  }
  label() {
    const i = this.over_;
    if (i < 0) return null;
    const p = this.h[i];
    return { at: [this.spots[i][0], this.spots[i][1], LOW + (HIGH - LOW) * p + 0.3], html: `<b>${Math.round(100 * p)}%</b> This version says ${p > 0.5 ? 'rain' : 'dry'}` };
  }
  /** The same in words. */
  told() {
    return `After ${Math.round(this.round)} rounds of learning, ${this.yes()} of ${N} versions say rain.`;
  }
}
