/* How things move here: with weight, through air, and to rest by friction. A unit of the floor is a millimetre (a print is 88 wide), a second is a second.
 * Every movement is worked out once, from a seed, in small equal steps, and then only looked up: the same on every computer, forwards and backwards.
 * Each gives { T, at(t) }: how many seconds it lasts, as long as it lasts, and the pose at t seconds; before 0 as it begins, after T at rest.
 * README-stage.md, "How things move", shows one example of each. */

export const G = 9810, // gravity
  MU = 0.34, // paper on the table: it slows by MU * G, always the same, until it stands
  STOP = MU * G;
const AIR = 0.0024, // drag of a print of 300 grams a square metre that falls flat: it would not fall faster than two metres a second
  STEP = 1 / 2400,
  KEPT = 5; // every fifth step is kept
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, u) => a + (b - a) * u;

/** Numbers from 0 to 1, always the same ones for a seed; between(a, b) gives one from a to b. */
export function dice(seed) {
  let s = (Math.imul(seed + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
  const roll = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let v = Math.imul(s ^ (s >>> 15), 1 | s);
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
  roll.between = (a, b) => a + (b - a) * roll();
  roll.side = () => (roll() < 0.5 ? -1 : 1);
  return roll;
}

/* ---------- the shape of a print ---------- */
/** Where a point of a card lies along the line across its axis (q, from -half to half) when it is bent all over (bend) and curled up from one edge
 * (curl: the angle of
 * that edge; len: how much of the width curls, below 0 it is the edge on the other side): [across, up]. The same sum is in the shader of the cards. */
export function shape(q, half, bend = 0, curl = 0, len = 0.5) {
  const k = bend / half,
    th = k * q;
  let x = Math.abs(k) < 1e-5 ? q : Math.sin(th) / k,
    z = Math.abs(k) < 1e-5 ? 0 : (1 - Math.cos(th)) / k - ((1 - Math.cos(bend)) / k) * 0.33;
  if (curl) {
    const side = Math.sign(len),
      long = 2 * half * Math.abs(len),
      s = Math.max(0, side * q - half + long),
      a = (curl * s) / long;
    if (Math.abs(a) > 1e-5) {
      x += side * ((Math.sin(a) * s) / a - s);
      z += ((1 - Math.cos(a)) * s) / a;
    }
  }
  return [x, z];
}
/** Points of a card as it lies in the room: its corners and the middles between them, [x, y, z]. */
export function points({ x = 0, y = 0, z = 0, w = 88, h = 66, spin = 0, axis = 0, turn = 0, bend = 0, curl = 0, len = 0.5 }) {
  const c = Math.cos(axis),
    s = Math.sin(axis),
    C = Math.cos(spin),
    S = Math.sin(spin),
    ct = Math.cos(turn),
    st = Math.sin(turn),
    half = (Math.abs(c) * w + Math.abs(s) * h) / 2,
    out = [];
  for (const i of [-1, -0.5, 0, 0.5, 1])
    for (const j of [-1, 0, 1]) {
      const X = (i * w) / 2,
        Y = (j * h) / 2,
        q = X * c + Y * s,
        v = Y * c - X * s,
        [a, b] = shape(q, half, bend, curl, len),
        ox = ct * a + st * b,
        px = c * ox - s * v,
        py = s * ox + c * v;
      out.push([x + C * px - S * py, y + S * px + C * py, z - st * a + ct * b]);
    }
  return out;
}
const lowest = (o) => Math.min(...points({ ...o, z: 0 }).map((p) => p[2]));

/** Rows of numbers, one every KEPT steps, read in between on a straight line. */
function table(rows, dt) {
  const T = (rows.length - 1) * dt;
  return {
    T,
    row(t) {
      const k = clamp(t, 0, T) / dt,
        i = Math.min(rows.length - 2, Math.floor(k)),
        u = k - i,
        a = rows[i],
        b = rows[i + 1];
      return a.map((v, j) => mix(v, b[j], u));
    },
  };
}

/* ---------- a print is let go ---------- */
/** A stiff light plate: it falls, the air holds it much more across than along, so it slips to the side it leans to; one corner touches first; the air
 * under it cannot get away at once and lets it down; it slides, held by friction, and lies still.
 * z: how high the hand lets it go; v: how fast the hand moves it then [x, y, z]; lean: how it is held, [towards x, towards y]; whirl: its turning about
 * x, y and z; slows: how fast the hand was slowing down before. It comes to rest at 0, 0 (add the place to x and y), lying at the angle `rest`. */
export function letGo({ w = 88, h = 66, z = 24, v = [0, 0, 0], lean = [0, 0], whirl = [0, 0, 0], rest = 0, slows = 0 }) {
  const p = [0, 0, z],
    n0 = Math.sqrt(1 + (lean[0] ** 2 + lean[1] ** 2) / 4),
    q = [1 / n0, -lean[1] / 2 / n0, lean[0] / 2 / n0, 0], // no sine or cosine here: every computer adds up the same
    V = [...v],
    W = [...whirl],
    I = [12 / (h * h), 12 / (w * w), 12 / (w * w + h * h)], // one over its inertia, for a mass of one
    corners = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
    L = Math.sqrt(w * h),
    rows = [];
  let R,
    bend = 0,
    flex = 0,
    quiet = 0;
  const turnOf = () => {
      const [a, b, c, d] = q;
      R = [1 - 2 * (c * c + d * d), 2 * (b * c - a * d), 2 * (b * d + a * c), 2 * (b * c + a * d), 1 - 2 * (b * b + d * d), 2 * (c * d - a * b), 2 * (b * d - a * c), 2 * (c * d + a * b), 1 - 2 * (b * b + c * c)];
    },
    arm = ([a, b]) => [R[0] * a + R[1] * b, R[3] * a + R[4] * b, R[6] * a + R[7] * b],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    /** what a push does to its turning */
    spun = (m) => {
      const l = [0, 1, 2].map((k) => (R[k] * m[0] + R[3 + k] * m[1] + R[6 + k] * m[2]) * I[k]);
      return [0, 3, 6].map((k) => R[k] * l[0] + R[k + 1] * l[1] + R[k + 2] * l[2]);
    },
    speed = (r) => cross(W, r).map((c, k) => c + V[k]),
    give = (r, n) => 1 + dot(cross(spun(cross(r, n)), r), n), // how easily it gives way to a push there
    push = (r, n, j) => {
      const s = spun(cross(r, n));
      for (let k = 0; k < 3; k++) {
        V[k] += n[k] * j;
        W[k] += s[k] * j;
      }
    },
    up = [0, 0, 1];
  turnOf();
  for (let step = 0; step < 2400 && quiet < 24; step++) {
    if (step % KEPT === 0) rows.push([p[0], p[1], p[2], q[0], q[1], q[2], q[3], bend]);
    V[2] -= G * STEP;
    let press = 0;
    // the air, on each quarter of it
    const N = [R[2], R[5], R[8]];
    for (const c of corners) {
      const r = arm([c[0] / 2, c[1] / 2]),
        vn = dot(speed(r), N),
        high = Math.max(0.6, p[2] + r[2]),
        cushion = vn * N[2] < 0 ? 4 * AIR * (L / (4 * high)) ** 2 : 0,
        b = (Math.abs(vn) * (AIR + cushion) * STEP) / 4,
        j = (-vn * b) / (1 + b * give(r, N));
      push(r, N, j);
      press -= cushion ? Math.abs(j) : 0;
    }
    // the table
    let deep = 0,
      down = 0;
    const load = [0, 0, 0, 0],
      drag = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let turn = 0; turn < 4; turn++)
      corners.forEach((c, i) => {
        const r = arm(c),
          under = p[2] + r[2];
        if (under > 0.02) return;
        if (!turn) {
          deep = Math.min(deep, under);
          down++;
        }
        const was = load[i],
          vz = speed(r)[2],
          j = Math.max(0, was - vz / give(r, up));
        load[i] = j;
        push(r, up, j - was);
        press += j - was;
        // friction: against the way it slides, never more than its share of the load
        const s = speed(r),
          go = Math.sqrt(s[0] * s[0] + s[1] * s[1]);
        if (go < 1e-9) return;
        const e = [s[0] / go, s[1] / go, 0],
          k = go / give(r, e),
          a = drag[i][0] - e[0] * k,
          b = drag[i][1] - e[1] * k,
          size = Math.sqrt(a * a + b * b),
          most = Math.min(1, (MU * j) / (size || 1)),
          d = [a * most - drag[i][0], b * most - drag[i][1], 0],
          D = Math.sqrt(d[0] * d[0] + d[1] * d[1]);
        drag[i] = [a * most, b * most];
        if (D > 0) push(r, [d[0] / D, d[1] / D, 0], D);
      });
    for (let k = 0; k < 3; k++) p[k] += V[k] * STEP;
    p[2] -= deep;
    const [a, b, c, d] = q,
      [x, y, s] = W.map((o) => (o * STEP) / 2);
    q[0] -= x * b + y * c + s * d;
    q[1] += x * a + y * d - s * c;
    q[2] += y * a + s * b - x * d;
    q[3] += s * a + x * c - y * b;
    const size = Math.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 + q[3] ** 2);
    for (let k = 0; k < 4; k++) q[k] /= size;
    turnOf();
    // paper gives a little: where it is pushed it bends, and springs back
    flex += (press / STEP / G - (down ? 1 : 0)) * 5.5 * STEP * 60 - (bend * 105 * 105 + flex * 52) * STEP;
    bend = clamp(bend + flex * STEP, -0.22, 0.22);
    quiet = p[2] < 0.12 && N[2] > 0.99999 && Math.abs(bend) < 0.006 ? quiet + 1 : 0;
  }
  // it lies: from here on it only slides, straight on, and loses the same speed in every moment; its turning ends with it
  const [X, Y, , A, B, C, D] = rows.at(-1),
    go = Math.sqrt(V[0] * V[0] + V[1] * V[1]),
    a0 = 2 * Math.atan2(D, A);
  // from here on as the cards want it: turned on the floor, and tipped over a line in the card; the last lies at 0, flat
  const yaw = (o) => 2 * Math.atan2(o[6], o[3]),
    time = go / STOP,
    end = [X + (V[0] * time) / 2, Y + (V[1] * time) / 2],
    off = a0 + (W[2] * time) / 2,
    poses = rows.map((o) => [o[0] - end[0], o[1] - end[1], Math.max(0, o[2]), yaw(o) - off + rest, 2 * (o[4] * o[6] + o[3] * o[5]), 2 * (o[5] * o[6] - o[3] * o[4]), o[7]]),
    pose = ([x, y, up_, spin, nx, ny, b]) => {
      const tip = Math.sqrt(nx * nx + ny * ny);
      return { x, y, z: up_, spin, axis: tip > 1e-6 ? Math.atan2(ny, nx) - spin : 0, turn: Math.asin(Math.min(1, tip)), bend: b, curl: 0 };
    };
  for (const o of poses) o[2] = Math.max(o[2], -lowest({ ...pose(o), w, h }));
  const touch = poses.at(-1).slice(),
    slides = Math.max(time, 0.025);
  const all = table(poses, STEP * KEPT);
  return {
    T: all.T + slides,
    lies: all.T, // from now on it only slides
    v,
    /** Before it is let go the hand carries it, as fast as it lets it go. */
    at(t) {
      if (t >= all.T + slides) return { x: 0, y: 0, z: 0, spin: rest, axis: 0, turn: 0, bend: 0, curl: 0 };
      if (t > all.T) {
        const s = Math.max(0, time - (t - all.T)),
          left = (1 - (t - all.T) / slides) ** 2,
          by = (s * s) / (2 * (time || 1));
        return pose([-V[0] * by, -V[1] * by, touch[2] * left, rest - W[2] * by, touch[4] * left, touch[5] * left, touch[6] * left]);
      }
      const o = pose(all.row(t));
      if (t < 0) {
        const by = t - (slows * t * t) / 2 / (Math.hypot(v[0], v[1]) || 1);
        o.x += v[0] * by;
        o.y += v[1] * by;
        o.z += 1.5 * G * 0.01 * t * t * slows * 0.01; // it comes from a little higher
      }
      return o;
    },
    /** So long before the hand lets go it was still `far` away. */
    ahead: (far) => ((go) => (slows ? (Math.sqrt(go * go + 2 * slows * far) - go) / slows : far / go))(Math.hypot(v[0], v[1]) || 1e-6),
  };
}

/** The same movement, seen in a mirror or turned round by a few degrees: `by` turns its way, not the card. */
export function facing(take, by) {
  const c = Math.cos(by),
    s = Math.sin(by);
  return { ...take, at: (t) => ((o) => ({ ...o, x: c * o.x - s * o.y, y: s * o.x + c * o.y }))(take.at(t)) };
}

/* ---------- a print slides over the table ---------- */
/** Pushed with the speed v [x, y] and a little turning, it loses the same speed in every moment and stops dead, the turning with it. It starts at 0, 0;
 * `to`: instead of v, where it shall stop. */
export function slide({ v, to, turn = 0, spin = 0 }) {
  const way = to ?? [0, 1].map((k) => (v[k] * Math.hypot(...v)) / (2 * STOP)),
    far = Math.hypot(...way),
    T = Math.sqrt((2 * far) / STOP);
  return {
    T,
    v: way.map((d) => (far ? (d / far) * STOP * T : 0)),
    at(t) {
      const u = clamp(T ? t / T : 1),
        s = 1 - (1 - u) * (1 - u);
      return { x: way[0] * s, y: way[1] * s, z: 0, spin: spin + turn * s, axis: 0, turn: 0, bend: 0, curl: 0 };
    },
  };
}
/** What slides against a neighbour gives it a part of its speed and keeps the rest: [its own way on, the neighbour's]. at: the speed when they meet;
 * n: from its middle to the other's, one long. */
export function nudge(at, n, keep = 0.12) {
  const hit = at[0] * n[0] + at[1] * n[1];
  if (hit <= 0) return [slide({ v: at }), slide({ v: [0, 0] })];
  const j = (hit * (1 + keep)) / 2;
  return [slide({ v: [at[0] - j * n[0], at[1] - j * n[1]] }), slide({ v: [j * n[0], j * n[1]] })];
}

/* ---------- a print is turned over by a hand ---------- */
/** Fingers take one edge, it bends up first, then the whole print follows and stands on its other edge; a little past upright they let go, it falls by its own
 * weight and the air lets it down. to: 1 it is turned to the right, -1 to the left. seconds: how long the hand takes until it lets go.
 * from, rest: how crooked it lies before and after; back: its back is up at the start, and in the end its front. */
export function turnOver({ seed = 0, w = 88, h = 66, to = -1, seconds = 0.5, from = 0, rest = 0, back = false, shift = [0, 0] }) {
  const roll = dice(seed),
    slant = roll.between(0.05, 0.13) * roll.side(), // it is never taken exactly in the middle of its edge
    past = roll.between(1.72, 1.9), // where the fingers let go
    lead = roll.between(0.9, 1.15), // how much the held edge runs ahead of the rest
    len = roll.between(0.62, 0.8),
    hop = roll.between(1.5, 3),
    fall = (1.5 * G) / w,
    rows = [];
  let th = 0,
    om = 0,
    curl = 0,
    flex = 0,
    bend = 0,
    go = 0,
    let_ = null;
  for (let step = 0; step < 9600; step++) {
    const t = step * STEP,
      u = t / seconds;
    // the way of the fingers: they start gently, are fastest at the middle and still move when they let go
    const held = u < 1 ? past * u * u * (2.1 - 1.1 * u) : null;
    if (step % KEPT === 0) rows.push([th, curl, bend, held === null ? 1 : clamp(th / past)]);
    if (held !== null) {
      // the paper is the spring between the fingers and the rest of the print
      const pull = 900 * (held * 1.0 - th) - 34 * om - fall * Math.cos(th) * (th < 0.02 && om <= 0 ? 0 : 1);
      om += pull * STEP;
      th = Math.max(0, th + om * STEP);
      if (!th) om = 0;
      const want = lead * (held - th) + 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 2 * (1 - u);
      flex += ((want - curl) * 3600 - flex * 90) * STEP;
      curl += flex * STEP;
    } else {
      let_ ??= t;
      const gap = Math.max(0.004, Math.PI - th),
        air = 0.75 * AIR * w * om * Math.abs(om),
        cushion = Math.min(om > 0 ? (0.16 * om * om) / (gap * gap) : 0, om / STEP);
      om += (-fall * Math.cos(th) - air) * STEP;
      om -= Math.min(om, cushion * STEP);
      th = Math.min(Math.PI, th + om * STEP);
      flex += (-curl * 5200 - flex * 46) * STEP;
      curl += flex * STEP;
      // the air holds its free edge back while it is fast
      const lag = -0.011 * om;
      go += ((lag - bend) * 4200 - go * 60) * STEP;
      bend += go * STEP;
      if (Math.PI - th < 0.0012 && Math.abs(bend) < 0.004 && Math.abs(curl) < 0.004 && t - let_ > 0.1) break;
    }
  }
  rows.push([Math.PI, 0, 0, 1]);
  const all = table(rows, STEP * KEPT),
    half = (Math.cos(slant) * w + Math.abs(Math.sin(slant)) * h) / 2;
  return {
    T: all.T,
    let: let_,
    at(t) {
      const [a, c, b] = all.row(t),
        s = a / Math.PI,
        way = clamp((a - 0.35) / 1.5), // the hand sets it down where it lay
        slid = way * way * (3 - 2 * way),
        // over the left edge it turns against the axis, and the edge that is lifted is the right one
        o = { spin: back ? mix(from - 2 * slant, rest, s) : mix(from, rest - 2 * slant, s), axis: slant, turn: to * a + (back ? Math.PI : 0), bend: b * (a > 1 ? 1 : 0), curl: c, len: -to * len };
      if (t >= all.T) return { x: shift[0], y: shift[1], z: 0, spin: rest, axis: 0, turn: back ? 0 : Math.PI, bend: 0, curl: 0, len: -to * len };
      const side = to * half * (1 - Math.cos(a) - 2 * slid) * 0.5;
      o.x = side * Math.cos(o.spin + slant) + shift[0] * s;
      o.y = side * Math.sin(o.spin + slant) + shift[1] * s;
      o.z = -lowest({ ...o, x: 0, y: 0, w, h }) + (a > 0 && a < Math.PI ? hop * Math.sin(a) ** 2 : 0);
      return o;
    },
  };
}

/* ---------- what hangs, swings out ---------- */
/** From 0 to 1 and a little too far, less every time: a pin that was pushed in, a thread that tightens, a scale, a needle. swings: how often in a second;
 * loss: how much of a swing is lost (1: none is left). kick: with that speed it starts. */
export function swing({ swings = 2.4, loss = 0.22, kick = 0 }) {
  const w = 2 * Math.PI * swings,
    d = Math.min(0.999, loss),
    f = w * Math.sqrt(1 - d * d),
    T = 5.5 / (d * w); // less than a two-hundredth is left; it goes over the last tenth
  return {
    T,
    at(t) {
      if (t <= 0) return 0;
      if (t >= T) return 1;
      const left = clamp((T - t) / (0.1 * T));
      return 1 - Math.exp(-d * w * t) * (Math.cos(f * t) + ((d * w - kick) / f) * Math.sin(f * t)) * left;
    },
  };
}

/* ---------- the hand ---------- */
/** A hand moves something from 0 to 1 in T seconds: most of the way in one go, soon fast and slowing for longer, a little too far (`over`) or not far enough,
 * and then one small correction. */
export function reach(t, T = 0.9, over = 0.05) {
  const bell = (u) => ((v) => v * v * v * (10 - 15 * v + 6 * v * v))(clamp(u) ** 0.82),
    u = t / T;
  return (1 + over) * bell(u / 0.66) - over * bell((u - 0.62) / 0.38);
}
/** Let go with the speed v at x, it goes on and is slowed by friction (`stop`, in units a second a second). Between a and b it stops at the end.
 * near(x): the nearest place at which it may come to rest; the friction is made to fit. Returns { T, to, at(t) }. */
export function coast({ x, v, stop, a = -Infinity, b = Infinity, near = (q) => q }) {
  const free = x + (v * Math.abs(v)) / (2 * stop),
    to = near(clamp(free, a, b)),
    way = to - x;
  if (Math.abs(v) < 1e-9 || way * v <= 1e-12) return { T: 0, to, at: () => to, back: true };
  const wall = free < a || free > b,
    slow = wall ? stop : (v * v) / (2 * Math.abs(way)),
    T = (Math.abs(v) - Math.sqrt(Math.max(0, v * v - 2 * slow * Math.abs(way)))) / slow;
  return { T, to, at: (t) => (t >= T ? to : x + v * t - (Math.sign(v) * slow * t * t) / 2) };
}
/** One step of a spring that pulls [place, speed] to `to`, with one small overshoot. */
export function spring([x, v], to, dt, swings = 4, loss = 0.72) {
  const w = 2 * Math.PI * swings;
  for (let left = dt; left > 1e-9; left -= 1 / 480) {
    const d = Math.min(left, 1 / 480);
    v += ((to - x) * w * w - 2 * loss * w * v) * d;
    x += v * d;
  }
  return Math.abs(to - x) < 2e-4 && Math.abs(v) < 4e-3 ? [to, 0] : [x, v];
}

/* ---------- the camera: a heavy thing on wheels ---------- */
/** How far it has come, u from 0 to 1: it takes time to get going, is fastest before the middle, and its weight carries it into a long, late stop. */
export const dolly = (u) => ((v) => v * v * v * (17.2 - v * (36.6 - v * (27.6 - 7.2 * v))))(clamp(u));

/* ---------- a print develops and bleaches ---------- */
/** Its strength on the way from a to b in T seconds, and how uneven it is meanwhile (the card's `rough`): { ink, rough }. The bath takes a moment to
 * work, then the picture comes quickly, and the last of it slowly. */
export function develop(t, a, b, T = 1.4) {
  const u = clamp(t / T);
  if (u <= 0 || a === b) return { ink: u <= 0 ? a : b, rough: 0 };
  if (u >= 1) return { ink: b, rough: 0 };
  const s = 1 - Math.exp(-4.6 * u * u) * (1 - u * u * u);
  return { ink: mix(a, b, s), rough: Math.min(1, 7 * u) * (1 - u * u) };
}
/** The strength of one point of a print whose mean strength is exactly `ink`. light: how light the picture is there, mean: over all of it, 0 to 1;
 * u, v: where on the picture; own: a number that belongs to this print. The shader of the cards does the same sum.
 * It stays exact because everything that is added has the mean 0 over the picture and is never more than there is room for. */
export function inkAt(ink, rough, light, mean, u, v, own) {
  if (ink <= 0 || ink >= 1) return clamp(ink);
  const room = (ink ** -3 + (1 - ink) ** -3) ** (-1 / 3),
    dark = (mean - light) / Math.max(mean, 1 - mean, 0.001);
  return ink + rough * room * (SHADE * dark + (1 - SHADE) * spots(u, v, own));
}
const TAU = 2 * Math.PI;
export const SHADE = 0.68; // so much of the unevenness is the picture's own: its shadows come first
/** Soft spots, from -1 to 1. Each wave goes round whole over the picture along one side, whatever bends it along the other: so its mean is 0. */
export const spots = (u, v, own) =>
  (Math.cos(TAU * u + 2.1 * Math.sin(3.1 * v + own) + 1.7 * own) + Math.cos(TAU * v + 1.8 * Math.sin(4.3 * u + 2.3 * own) + 2.9 * own) + 0.6 * Math.cos(TAU * 2 * u - 5.2 * v + 1.3 * Math.sin(6.1 * v + own) + 4.1 * own)) / 2.6;

/* ---------- takes ---------- */
const kept = new Map(),
  once = (key, make) => kept.get(key) ?? (kept.set(key, make()), kept.get(key));
/** A print put down by a hand from two or three centimetres, take i of LAID: a small way on, one corner first. */
export const LAID = 18;
export const laid = (i) =>
  once('laid' + (i % LAID), () => {
    const roll = dice(700 + (i % LAID)),
      a = roll.between(0, 2 * Math.PI),
      lean = roll.between(0.1, 0.26);
    return letGo({ z: roll.between(26, 46), lean: [Math.cos(a) * lean, Math.sin(a) * lean], v: [roll.between(-170, 170), roll.between(-300, 60), roll.between(-150, 0)], whirl: [roll.between(-1.4, 1.4), roll.between(-1.4, 1.4), roll.between(-0.7, 0.7)], rest: roll.between(-0.024, 0.024) });
  });

const FASTER = 1.11,
  SPEEDS = 15;
/** A print thrown low over the table so that it comes to lie `way` [x, y] from the hand: it flies a little, touches down, slides and stands. Take i. */
export function dealt(way, i = 0) {
  const far = Math.hypot(...way),
    take = (j) =>
      once(`dealt${j}.${i % 3}`, () => {
        const roll = dice(300 + 3 * j + (i % 3));
        const t = letGo({
          z: roll.between(30, 55), v: [roll.between(-40, 40), -900 * FASTER ** j, roll.between(180, 620)], lean: [roll.between(-0.1, 0.1), roll.between(-0.09, 0.09)],
          whirl: [roll.between(-1, 1), roll.between(-1, 1), roll.between(-0.5, 0.5)],
        });
        return Object.assign(t, { far: Math.hypot(t.at(0).x, t.at(0).y), by: Math.atan2(-t.at(0).y, -t.at(0).x) });
      });
  let j = 0;
  while (j < SPEEDS - 1 && take(j).far < far) j++;
  if (j && far / take(j - 1).far < take(j).far / far) j--;
  const t = take(j),
    k = far / t.far, // no two prints have quite the same friction
    move = facing(t, Math.atan2(way[1], way[0]) - t.by);
  return { T: t.T, lies: t.lies, at: (s) => ((o) => ((o.x *= k), (o.y *= k), o))(move.at(s)) };
}
/** Many prints are laid out on the table: handful after handful, the far ones first, from one hand and the other in turn. Those of a handful leave it nearly
 * together, and as each has its own way to go, they come apart on it. places: [[x, y], ...]; hands: where they are, [[x, y], ...]; every: seconds from
 * one handful to the next; about `size` in each. Gives for every print { start, T, at(t) } with t in seconds since the first one, and the place added. */
export function layOut(places, { hands, every = 0.2, size = 12, seed = 1, start = 0 }) {
  const roll = dice(seed),
    left = new Set(places.keys()),
    out = [];
  for (let h = 0; left.size; h++) {
    const hand = hands[h % hands.length],
      own = [...left].filter((i) => hands.every((o) => Math.abs(places[i][0] - hand[0]) <= Math.abs(places[i][0] - o[0]) + 1e-6)),
      from = own.length ? own : [...left],
      // the farthest that is left, and those that lie beside it
      first = from.reduce((a, i) => (places[i][1] < places[a][1] - 1 || (Math.abs(places[i][1] - places[a][1]) <= 1 && roll() < 0.3) ? i : a)),
      near = (i) => Math.hypot(places[i][0] - places[first][0], 1.35 * (places[i][1] - places[first][1])),
      some = from.sort((a, b) => near(a) - near(b)).slice(0, Math.round(size * roll.between(0.75, 1.25))),
      at = start + h * every + roll.between(-0.03, 0.03),
      here = [hand[0] + roll.between(-60, 60), hand[1] + roll.between(-20, 40)];
    some.sort(() => roll() - 0.5).forEach((i, k) => {
      left.delete(i);
      const [x, y] = places[i],
        move = dealt([x - here[0], y - here[1]], Math.floor(roll() * 3)),
        go = at + roll.between(0, 0.07);
      // in the hand they lie on each other, and still do so for the first part of the way
      out[i] = { start: go, T: go + move.T, at: (t) => ((o) => ((o.z += 1.1 * (k + 1) * clamp(Math.hypot(o.x, o.y) / 160)), (o.x += x), (o.y += y), o))(move.at(t >= go + move.T ? move.T : t - go)) };
    });
  }
  return out;
}
/** A hand draws a print away over the table, faster and faster. way: [x, y]. */
export function drawn(way, seconds = 0.4, turn = 0) {
  return { T: seconds, at: (t) => ((s) => ({ x: way[0] * s, y: way[1] * s, z: 0, spin: turn * s, axis: 0, turn: 0, bend: 0, curl: 0 }))(clamp(t / seconds) ** 2) };
}

/* ---------- small flat pieces, pushed ---------- */
/** A hand pushes a flat piece over the table and lets it go on the way: it gets faster as long as it is pushed (`push` times as strongly as friction),
 * then loses the same speed in every moment and stops dead at `to` [x, y], turned by `turn`. spin: how it lies in the end. */
export function shove({ to, turn = 0, spin = 0, push = 4 }) {
  const far = Math.hypot(...to),
    top = Math.sqrt((2 * far * STOP * push) / (1 + push)), // its greatest speed
    a = top / (push * STOP || 1),
    T = a + top / STOP;
  return {
    T,
    at(t) {
      const u = clamp(t, 0, T),
        s = !far ? 1 : u < a ? (push * STOP * u * u) / 2 / far : 1 - (STOP * (T - u) ** 2) / 2 / far;
      return { x: to[0] * s, y: to[1] * s, spin: spin - turn * (1 - s), done: s };
    },
  };
}

/* ---------- the hands of a watch, set with its crown ---------- */
/** From 0 to `by`, notch after notch: at every notch a quick run, a tiny bit too far, a tick. every: the seconds from one notch to the next. */
export function crown(by, every = 0.075) {
  const n = Math.max(1, Math.ceil(Math.abs(by) - 1e-9)),
    W = 60,
    L = 0.6, // of its swing is lost: it goes a tenth of a notch too far
    F = W * Math.sqrt(1 - L * L),
    REST = 0.2,
    notch = (t) => (t <= 0 ? 0 : t >= REST ? 1 : 1 - Math.exp(-L * W * t) * (Math.cos(F * t) + ((L * W) / F) * Math.sin(F * t)) * clamp((REST - t) / 0.05));
  return {
    T: by ? (n - 1) * every + REST : 0,
    at(t) {
      let s = 0;
      for (let k = 0; k < n; k++) s += notch(t - k * every);
      return t >= (n - 1) * every + REST ? by : (by * s) / n + 0;
    },
  };
}

/* ---------- a pin, an arm, a thread ---------- */
/** What was hit trembles: 0 at first, as far as 1 at its first swing, less every time, and then still. */
export function tremble({ swings = 9, T = 0.55 } = {}) {
  const w = 2 * Math.PI * swings;
  return { T, at: (t) => (t <= 0 || t >= T ? 0 : Math.sin(w * t) * Math.exp((-4.2 * t) / T) * (1 - t / T) * 1.35) };
}
/** One arm is drawn over the table from the left to the right, faster and faster, and pushes all that lies there over the edge in one pile.
 * places: [[x, y], ...]; from, to: where the arm begins and ends; w: how wide a print is; T: how long it takes. Gives for every print { start, at(t) }. */
export function swept(places, { from, to, w = 88, T = 1, seed = 1 }) {
  const roll = dice(seed),
    // the arm does not lie straight: the hand runs ahead of the elbow
    high = Math.max(...places.map((p) => Math.abs(p[1]))) || 1,
    lag = ([, y]) => w * (0.9 * (y / high) + 0.5 * (y / high) ** 2),
    met = places.map((p) => p[0] - w / 2 + lag(p)), // the arm's place when it meets this one
    when = (x) => T * Math.sqrt(clamp((x - from) / (to - from))),
    order = [...places.keys()].sort((a, b) => met[a] - met[b]),
    rank = [];
  order.forEach((i, k) => (rank[i] = k));
  // what is met later pushes those before it along, and slips over or under them
  const behind = places.map((p, i) => order.slice(rank[i] + 1).filter((j) => Math.abs(places[j][1] - p[1]) < 0.4 * w).map((j) => met[j])),
    own = places.map(() => [roll.between(-1, 1), roll.between(-1, 1), roll()]);
  return places.map(([x, y], i) => ({
    start: when(met[i]),
    T,
    at(t) {
      const u = clamp(t / T),
        arm = from + (to - from) * u * u,
        go = arm - met[i];
      if (go <= 0) return { x, y, z: 0, spin: 0, axis: 0, turn: 0, bend: 0, curl: 0 };
      const some = 1 - 1 / (1 + go / (1.6 * w)),
        more = behind[i].reduce((s, m) => s + 0.17 * w * clamp((arm - m) / (0.5 * w)), 0);
      return { x: x + go + more, y: y + own[i][0] * 0.55 * w * some, z: (0.6 + 8 * own[i][2]) * clamp(go / (0.6 * w)), spin: own[i][1] * 0.7 * some, axis: 0, turn: 0, bend: 0, curl: 0 };
    },
  }));
}

/* ---------- a heavy thing is sent over the table ---------- */
/** Like a curling stone: a hand (or a thread) moves it faster and faster, `force`, lets go, and it is slowed by friction, `stop`, until it stands exactly at
 * `to`. It starts at x with the speed v: what the visitor lets go goes on as it was held; one that is already fast enough is only slowed. */
export function stone({ x = 0, v = 0, to, stop = 1000, force = 3600 }) {
  const side = Math.sign(to - x) || 1,
    far = Math.abs(to - x),
    v0 = v * side,
    free = v0 > 0 && (v0 * v0) / (2 * stop) >= far, // fast enough to get there: the friction is made to fit
    slow = free ? (v0 * v0) / (2 * far || 1) : stop,
    top = free ? v0 : Math.sqrt((far + (v0 * v0) / (2 * force)) / (0.5 / force + 0.5 / slow)),
    push = (top - v0) / force, // so long it is moved
    T = far || v ? push + top / slow : 0;
  return {
    T,
    let: push,
    at(t) {
      if (t >= T) return to;
      if (t <= 0) return x;
      return t < push ? x + side * (v0 * t + (force * t * t) / 2) : to - side * (slow * (T - t) ** 2) / 2;
    },
  };
}
/** One card is brought from `far` below the picture and put down: the hand comes quickly and low, slows, and lets it go close over the table. It comes to
 * rest at 0, 0 (add its place), nearly straight. Before t = 0 it is not seen yet. */
export function brought({ w = 88, h = 66, seed = 0, far = 500 }) {
  const { take, z, v } = once(`brought${w.toFixed(2)}.${h.toFixed(2)}.${seed}`, () => {
      const roll = dice(4000 + seed),
        z = roll.between(20, 30),
        v = [roll.between(-70, 70), roll.between(-420, -300), roll.between(-120, -60)],
        lean = [roll.between(-0.07, 0.07), roll.between(0.04, 0.1)],
        whirl = [roll.between(-0.5, 0.5), roll.between(-0.4, 0.4), roll.between(-0.4, 0.4)];
      return { z, v, take: letGo({ w, h, z, v, lean, whirl, slows: 5200, rest: roll.between(-0.022, 0.022) }) };
    }),
    lead = take.ahead(far),
    from = take.at(0);
  return {
    T: lead + take.T,
    at(t) {
      const s = Math.max(0, t) - lead,
        o = take.at(s);
      // the hand comes from a little higher, and is on its way down when it lets go
      if (s < 0) o.z = z + 40 * (1 - Math.exp((v[2] / v[1]) * (Math.hypot(o.x - from.x, o.y - from.y) / -40)));
      return o;
    },
  };
}

/** A hand pushes a print over the table to a place and lets go when it is fast enough; then friction alone stops it. It starts at 0, 0. push: how many times harder
 * the hand pushes than friction holds. */
export function pushed({ to, turn = 0, spin = 0, push = 5 }) {
  const far = Math.hypot(...to),
    top = Math.sqrt((2 * far) / (1 / (push * STOP) + 1 / STOP)), // as fast as it gets
    A = top / (push * STOP),
    T = A + top / STOP;
  return {
    T,
    let: A,
    at(t) {
      const u = clamp(t, 0, T),
        s = !far ? 1 : (u < A ? (push * STOP * u * u) / 2 : far - (STOP * (T - u) * (T - u)) / 2) / far;
      return { x: to[0] * s, y: to[1] * s, z: 0, spin: spin + turn * s, axis: 0, turn: 0, bend: 0, curl: 0 };
    },
  };
}
