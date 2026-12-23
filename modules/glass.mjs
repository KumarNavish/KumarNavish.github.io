/* Rain on glass, worked out once and then looked up. A unit is a millimetre, a second is a second; y goes down the pane.
 * A drop is held by the glass along its rim (as its width) and pulled by its weight (as its volume): so small ones sit and large ones run. The rim holds
 * better in one place than in another, so a drop that runs slows down, stands, goes on, and turns aside. What it leaves behind breaks into beads; what
 * it meets it takes along, and gets faster. Only sums, products and roots are used: every computer gets the same rain. */
import { dice } from './nature.mjs';

export const PANE_W = 79.6, // the glass inside the frame
  PANE_H = 57.6;
const HX = PANE_W / 2,
  HY = PANE_H / 2,
  DT = 1 / 120,
  KEEP = 2, // every second step is kept
  PULL = 2300, // how fast a drop that nothing holds gets faster down the pane
  DRAG = 0.1; // the seconds in which its own stickiness catches up with that
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
function cbrt(v) {
  let r = v > 1 ? v / 2 : (v + 2) / 3;
  for (let k = 0; k < 40; k++) {
    const n = (2 * r + v / (r * r)) / 3;
    if (Math.abs(n - r) < 1e-9) break;
    r = n;
  }
  return r;
}
/** How well the glass holds at a place, about 0.6 to 1.4: spots of a few millimetres. */
function holds(seed) {
  const at = (i, j) => {
    let v = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 974634777)) | 0;
    v = Math.imul(v ^ (v >>> 13), 1274126177);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  };
  const one = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  return (x, y) => 0.6 + 0.55 * one(x / 4.5, y / 6) + 0.25 * one(x / 1.7 + 40, y / 2.1);
}

/** The numbers of one kept moment of a drop: place, half its width, how it is drawn out (as much as the length, along twice the angle), how thin its upper end is. */
export const KEYS = 6;
const drop = (x, y, r, seed, look) => ({
  x, y, r, V: r * r * r, seed, look, // look: until then it may touch others though it does not run
  vx: 0, vy: 0, p: 0, q: 0, dp: 0, dq: 0, flat: -0.45, df: 62, thin: 0,
  runs: false, ran: false, awake: true, dead: false, wait: 0, bead: 0, of: null, free: 0, from: 0, to: 0, times: null, keys: null,
});
/** One pane while it rains and dries. size: how large the drops are that fall [least, most]; many: how many in a second; hold: the half width from which on
 * a drop runs, where the glass holds as usual. */
export class Pane {
  constructor(seed, { size = [0.3, 1.5], many = 60, hold = 1.75 } = {}) {
    Object.assign(this, { roll: dice(seed), holds: holds(seed), size, many, hold, t: 0, step_: 0, all: [], now: [] });
    this.tidy();
  }
  /** Another pane that goes on from here by itself. */
  branch(seed) {
    const p = Object.assign(Object.create(Pane.prototype), this, { roll: dice(seed), t: 0, step_: 0, all: [] });
    p.now = this.now.filter((d) => !d.dead).map((d) => Object.assign(drop(d.x, d.y, d.r, d.seed, 0), { p: d.p, q: d.q, flat: d.flat, df: 0, thin: d.thin, ran: d.ran, awake: false }));
    p.tidy();
    for (const d of p.now) p.enter(d);
    return p;
  }
  /** Where they are, in rows of numbers: for looking through them quickly. */
  tidy() {
    this.now = this.now.filter((d) => !d.dead);
    this.xs = new Float64Array(this.now.length + 256);
    this.ys = new Float64Array(this.now.length + 256);
    this.rs = new Float64Array(this.now.length + 256);
    this.now.forEach((d, i) => {
      d.i = i;
      this.lie_(d);
    });
  }
  lie_(d) {
    if (d.i >= this.xs.length) return this.tidy();
    this.xs[d.i] = d.dead ? 1e9 : d.x;
    this.ys[d.i] = d.y;
    this.rs[d.i] = d.r;
  }
  enter(d) {
    d.from = this.t;
    d.to = Infinity;
    d.times = [];
    d.keys = [];
    this.keep(d);
    this.all.push(d);
  }
  keep(d, t = this.t) {
    d.times.push(t);
    d.keys.push(d.x, d.y, d.r * (1 + d.flat), d.p, d.q, d.thin);
  }
  /** a drop hits the glass, spreads, and draws together again */
  lands(x, y, r, o) {
    const d = Object.assign(drop(x, y, r, this.roll(), this.t + 0.2), o);
    d.i = this.now.length;
    this.now.push(d);
    this.lie_(d);
    this.enter(d);
    return d;
  }
  gone(d) {
    d.to = this.t;
    d.dead = true;
    this.lie_(d);
  }
  /** b goes into a */
  join(a, b) {
    this.wake(a);
    const V = a.V + b.V,
      dx = b.x - a.x,
      dy = b.y - a.y,
      dd = dx * dx + dy * dy || 1e-9,
      far = Math.sqrt(dd),
      k = b.V / V,
      r = cbrt(V),
      long = Math.min(0.55, Math.max(0, (far + a.r + b.r) / (2 * r) - 1) * 1.1) * Math.min(1, 6 * k + 0.1);
    a.x += dx * k;
    a.y += dy * k;
    a.vx = a.vx * (1 - k) + b.vx * k;
    a.vy = a.vy * (1 - k) + b.vy * k;
    a.p += (long * (dx * dx - dy * dy)) / dd;
    a.q += (long * 2 * dx * dy) / dd;
    a.V = V;
    a.r = r;
    a.runs ||= b.runs;
    a.look = this.t + 0.1;
    this.lie_(a);
    this.gone(b);
  }
  wake(d) {
    if (d.awake) return;
    d.awake = true;
    this.keep(d); // until now it lay still
  }
  /** One step. rain: how much of it falls (0 to 1); firm: how much better than usual the glass holds; dry: how fast drops dry up. */
  step(rain, firm = 1, dry = 0) {
    const { roll, now } = this;
    this.t = ++this.step_ * DT;
    // new drops
    if (rain > 0 && roll() < rain * this.many * DT) {
      const u = roll(),
        [a, b] = this.size;
      this.lands(roll.between(-HX, HX), roll.between(-HY - 1, HY), a + (b - a) * u * u * (0.35 + 0.65 * u));
    }
    for (let i = 0, n = now.length; i < n; i++) {
      const d = now[i];
      if (d.dead || (!d.awake && !dry && d.r < 0.5 * this.hold)) continue;
      if (dry) {
        const s = d.r * d.r - dry * (0.7 + 0.6 * d.seed) * DT;
        if (s < 0.012) {
          this.wake(d);
          d.r = 0;
          this.keep(d);
          this.gone(d);
          continue;
        }
        this.wake(d);
        d.r = Math.sqrt(s);
        d.V = d.r * s;
        this.rs[d.i] = d.r;
      }
      const large = d.runs || d.r > 0.5 * this.hold,
        h = large ? this.hold * this.holds(d.x, d.y) * firm : 9;
      if (large && !d.runs) {
        // it has stood for a moment: the rim creeps, and gives a little
        if (d.wait > 0) d.wait -= DT;
        const need = h * (d.ran && d.wait <= 0 ? 0.93 : 1.04);
        if (d.r > need && d.y < HY + 6) {
          d.runs = true;
          this.wake(d);
        }
      }
      if (d.runs) {
        const w = 0.86 * h,
          a = PULL * (1 - (w * w) / (d.r * d.r)) - d.vy / DRAG,
          side = this.holds(d.x - 0.8 * d.r, d.y + 0.7 * d.r) - this.holds(d.x + 0.8 * d.r, d.y + 0.7 * d.r);
        d.vy += a * DT;
        d.vx += (side * 5.5 * d.vy - d.vx * 9) * DT;
        if (d.vy < 1.5 && a < 0) {
          d.vy = d.vx = 0;
          d.runs = false;
          d.ran = true;
          d.wait = roll.between(0.12, 0.9);
        }
        d.vy = Math.max(0, d.vy);
        const go = Math.sqrt(d.vx * d.vx + d.vy * d.vy) * DT;
        d.x += d.vx * DT;
        d.y += d.vy * DT;
        // what it leaves behind: drawn out first, then a bead
        d.bead -= go;
        if (d.bead <= 0 && d.vy > 12 && d.r > 0.7) {
          const b = d.r * (0.13 + 0.24 * roll() * roll()),
            next = d.r * roll.between(0.7, 2.4);
          d.bead = next;
          this.lands(d.x + roll.between(-0.12, 0.12) * d.r, d.y - d.r * 1.55, b, { flat: 0, df: 0, p: -0.85, ran: true, of: d, free: this.t + 0.22 });
          d.V = Math.max(0.05, d.V - b * b * b - 0.011 * d.r * d.r * next);
          d.r = cbrt(d.V);
        }
        if (d.y > HY + 2 * d.r + 2) {
          this.keep(d);
          this.gone(d);
          continue;
        }
      }
      // whom it touches
      if (d.runs || this.t < d.look) {
        const { xs, ys, rs } = this;
        this.lie_(d);
        for (let k = 0, all = now.length; k < all; k++) {
          const near = 0.94 * (rs[k] + d.r),
            dx = xs[k] - d.x,
            dy = ys[k] - d.y;
          if (dx > near || dx < -near || dy > near + 1 || dy < -near - 1 || k === d.i) continue;
          const o = now[k];
          if ((o.of === d && this.t < o.free) || (d.of === o && this.t < d.free)) continue;
          if (dx * dx + (dy * dy) / (1 + 0.5 * d.thin) < near * near) {
            if (d.V >= o.V) this.join(d, o);
            else {
              this.join(o, d);
              break;
            }
          }
        }
      }
      if (d.dead || !d.awake) continue;
      // its skin draws it round again, and swings a little
      const fast = clamp(d.vy / 260),
        to = -(0.42 * fast + 0.05 * clamp(d.r / 2)),
        W = 58,
        L = 2 * 0.42 * W,
        spring = (v, dv, goal, w = W, l = L) => dv + ((goal - v) * w * w - dv * l) * DT;
      d.dp = spring(d.p, d.dp, to, d.of ? 20 : W, d.of ? 40 : L);
      d.dq = spring(d.q, d.dq, 0);
      d.df = spring(d.flat, d.df, 0, 75, 62);
      d.p = clamp(d.p + d.dp * DT, -0.85, 0.7);
      d.q = clamp(d.q + d.dq * DT, -0.7, 0.7);
      d.flat += d.df * DT;
      d.thin += (Math.max(clamp(d.vy / 130), d.ran && d.r > 1 ? 0.22 : 0) - d.thin) * Math.min(1, 14 * DT);
      if (this.step_ % KEEP === 0) this.keep(d);
      if (!d.runs && !dry && Math.abs(d.p - to) + Math.abs(d.q) + Math.abs(d.flat) < 0.006 && Math.abs(d.dp) + Math.abs(d.dq) + Math.abs(d.df) < 0.2 && d.thin < 0.235 + (d.ran && d.r > 1 ? 0 : -0.225)) {
        this.keep(d);
        d.awake = false;
      }
    }
    if (this.step_ % 12 === 0) this.tidy();
  }
  /** It rains for `rain` seconds, and all is still after `long`. */
  shower(long, rain, much = 1) {
    const from = this.step_,
      n = Math.round(long / DT);
    for (let k = 0; k < n; k++) {
      const s = k * DT,
        left = clamp((s - rain) / (long - rain - 0.25));
      this.step(s < rain ? much : 0, 1 + 1.6 * left * left);
    }
    this.lie();
    return (this.step_ - from) * DT;
  }
  /** The rain has stopped: the large ones run off one after the other. */
  drain(long) {
    const n = Math.round(long / DT);
    for (let k = 0; k < n; k++) {
      const u = k / n;
      this.step(0, u < 0.62 ? 1 - 0.75 * u : 0.54 + 4 * (u - 0.62) * (u > 0.7 ? 2 : 1));
    }
    this.lie();
  }
  /** What is left dries up, the small ones first. */
  dries(long) {
    const n = Math.round(long / DT),
      most = Math.max(0.1, ...this.now.filter((d) => !d.dead).map((d) => d.r));
    for (let k = 0; k < n; k++) this.step(0, 3, ((most * most) / 0.7 / long) * 2.6 * (k / n));
    for (const d of this.now) if (!d.dead) this.gone(d);
  }
  lie() {
    for (const d of this.now)
      if (!d.dead && d.awake) {
        Object.assign(d, { vx: 0, vy: 0, dp: 0, dq: 0, df: 0, q: 0, flat: 0, runs: false, awake: false });
        this.keep(d);
      }
  }
  /** The finished story of this pane, for looking up. */
  told() {
    const drops = this.all.filter((d) => d.to > d.from).map((d) => ({ from: d.from, to: d.to, seed: d.seed, times: Float32Array.from(d.times), keys: Float32Array.from(d.keys) }));
    return { T: this.t, drops };
  }
}
/** Which drops are on the pane at time t: writes KEYS + 1 numbers for each (the last is its own number) into out from `at` on, and returns how many there are. */
export function dropsAt({ drops }, t, out, at = 0) {
  let n = 0;
  for (const d of drops) {
    if (t < d.from || t >= d.to) continue;
    const { times, keys } = d;
    let a = 0,
      b = times.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (times[m] <= t) a = m;
      else b = m;
    }
    const z = times[b],
      u = b === a || z <= times[a] ? 1 : clamp((t - times[a]) / (z - times[a])),
      o = at + n * (KEYS + 1);
    for (let k = 0; k < KEYS; k++) out[o + k] = keys[a * KEYS + k] * (1 - u) + keys[b * KEYS + k] * u;
    if (out[o + 2] <= 0.02) continue;
    out[o + KEYS] = d.seed;
    n++;
  }
  return n;
}

/* ---------- a take: how one pane gets wet in three showers, and how it clears after each of them ---------- */
/** { wet: { T, drops, R: [0, end of the 1st, 2nd, 3rd shower] }, clear: [null, for each shower { T, drops, H: when the large ones have run off }] } */
export function take(seed, { shower = 1.05, drain = 1.0, dry = 1.15, ...o } = {}) {
  const p = new Pane(seed, o),
    R = [0],
    clear = [null];
  for (let k = 1; k < 4; k++) {
    p.shower(shower, 0.62 * shower);
    R.push(p.t);
    const c = p.branch(seed * 31 + k);
    c.drain(drain);
    const H = c.t;
    c.dries(dry);
    clear.push({ ...c.told(), H });
  }
  return { wet: { ...p.told(), R }, clear };
}
/** The way of a pane from where it is to a new weather. at: { on: 0 for the rain or 1 to 3 for the clearing after that shower, u: time in it }; level: 0 dry, 1 to 3
 * how wet. Gives pieces [{ on, a, b }], each from time a to b of its story; they are played one after the other. */
export function way(take, at, level) {
  const { R } = take.wet,
    { on, u } = at,
    dry = { on: 0, a: 0, b: R[level] };
  if (on) {
    const { H, T } = take.clear[on];
    if (u >= T - 1e-6) return level ? [dry] : [];
    if (level && level < on + 0.5) return [];
    return [{ on, a: u, b: T }, ...(level ? [dry] : [])];
  }
  const k = R.findIndex((r) => Math.abs(r - u) < 1e-6);
  if (k === level) return [];
  if (k < level) return [{ on: 0, a: u, b: R[level] }];
  return [{ on: k, a: 0, b: level ? take.clear[k].H : take.clear[k].T }];
}
export const storyOf = (take, on) => (on ? take.clear[on] : take.wet);
