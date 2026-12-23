/* A van that drives like one: it gets going, brakes before a corner and before a stop, stands dead still, and its body leans a little against all of
 * that and swings back. Worked out once in small equal steps, then only looked up. No browser needed. */
import { clamp, mix } from './stage.mjs';

/** A way along points [[x, y], ...], its corners taken in curves of radius r. Gives { long, at(s): [x, y], bend(s): how sharply it turns there }. */
export function road(points, r = 0.5) {
  const out = [points[0]],
    STEP = 0.02;
  for (let i = 1; i < points.length - 1; i++) {
    const [p, a, q] = points.slice(i - 1, i + 2),
      l = Math.hypot(a[0] - p[0], a[1] - p[1]),
      m = Math.hypot(q[0] - a[0], q[1] - a[1]),
      u = [(a[0] - p[0]) / l, (a[1] - p[1]) / l],
      v = [(q[0] - a[0]) / m, (q[1] - a[1]) / m],
      by = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]),
      cut = Math.min(Math.max(r, 0.6) * Math.tan(Math.abs(by) / 2) + 0.25, 0.48 * l, 0.48 * m), // so long before the corner the curve begins
      from = [a[0] - u[0] * cut, a[1] - u[1] * cut],
      to = [a[0] + v[0] * cut, a[1] + v[1] * cut];
    for (let k = 0; k <= 16; k++) {
      const w = k / 16;
      out.push([0, 1].map((d) => (1 - w) ** 2 * from[d] + 2 * w * (1 - w) * a[d] + w * w * to[d]));
    }
  }
  out.push(points.at(-1));
  const s = [0];
  for (let i = 1; i < out.length; i++) s.push(s[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  const long = s.at(-1);
  let k = 1;
  const at = (d) => {
    d = clamp(d, 0, long);
    if (s[k - 1] > d) k = 1;
    while (k < s.length - 1 && s[k] < d) k++;
    const u = clamp((d - s[k - 1]) / (s[k] - s[k - 1] || 1));
    return [mix(out[k - 1][0], out[k][0], u), mix(out[k - 1][1], out[k][1], u)];
  };
  return {
    long,
    at,
    bend(d) {
      const h = 0.12,
        [a, b, c] = [-h, 0, h].map((q) => at(clamp(d, h + STEP, long - h - STEP) + q)),
        x = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      return Math.atan2(Math.sin(x), Math.cos(x)) / h;
    },
  };
}

/** The van goes along a road from `from` to `to`, standing at both. go: how fast it gets faster, brake: how strongly it brakes, top: its greatest speed,
 * side: how much a curve may push it outwards. Gives { T, at(t): { s, v, a } }. */
export function drive(way, from, to, { go = 7, brake = 9, top = 9, side = 9 } = {}) {
  const N = Math.max(2, Math.ceil((to - from) / 0.01)),
    d = (to - from) / N,
    v = Array.from({ length: N + 1 }, (_, i) => Math.min(top, Math.sqrt(side / Math.max(1e-6, Math.abs(way.bend(from + i * d)))))),
    t = [0];
  v[0] = v[N] = 0;
  for (let i = 1; i <= N; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * go * d));
  for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * brake * d));
  for (let i = 1; i <= N; i++) t.push(t[i - 1] + (2 * d) / (v[i] + v[i - 1]));
  let k = 1;
  return {
    T: t[N],
    at(q) {
      if (q <= 0) return { s: from, v: 0, a: 0 };
      if (q >= t[N]) return { s: to, v: 0, a: 0 };
      if (t[k - 1] > q) k = 1;
      while (t[k] < q) k++;
      const T = t[k] - t[k - 1],
        a = (v[k] - v[k - 1]) / T,
        u = q - t[k - 1];
      return { s: from + (k - 1) * d + v[k - 1] * u + (a * u * u) / 2, v: v[k - 1] + a * u, a };
    },
  };
}

/** The whole trip: legs [[start, drive], ...] in time. size: how long the van is, from axle to axle; soft: how far it leans.
 * at(t): { x, y, way, roll, nose }: roll: to the outside of a curve, nose: down when it brakes; both in radians. */
export function trip(way, legs, { size = 0.65, soft = 0.0065 } = {}) {
  const DT = 1 / 240,
    end = legs.at(-1)[0] + legs.at(-1)[1].T + 1.2,
    now = (t) => {
      const l = legs.findLast(([a]) => t >= a) ?? legs[0];
      return l[1].at(t - l[0]);
    },
    rows = [];
  let lean = [0, 0],
    go = [0, 0];
  const w = 2 * Math.PI * 2.2;
  for (let t = 0; t <= end; t += DT) {
    rows.push(lean);
    const { s, v, a } = now(t),
      want = [v ? soft * v * v * way.bend(s) : 0, -soft * a].map((q) => 0.08 * Math.tanh(q / 0.08));
    go = go.map((g, i) => g + ((want[i] - lean[i]) * w * w - 2 * 0.46 * w * g) * DT);
    lean = lean.map((x, i) => x + go[i] * DT);
  }
  return {
    at(t) {
      const { s, v } = now(t),
        // each axle is on the road: the body cuts a corner a little, as long cars do
        [x, y] = way.at(s + size / 2),
        [X, Y] = way.at(s - size / 2),
        k = clamp(t, 0, end - DT) / DT,
        i = Math.min(rows.length - 2, Math.floor(k)),
        [roll, nose] = t >= end - DT ? [0, 0] : rows[i].map((q, j) => mix(q, rows[i + 1][j], k - i));
      return { x: (x + X) / 2, y: (y + Y) / 2, way: Math.atan2(y - Y, x - X), roll, nose, s, v };
    },
  };
}
