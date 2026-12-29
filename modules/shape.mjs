// The things on the table, as triangles: x to the right, y up the page, z towards you, all in centimetres.
export const BOOK = { w: 21.4, h: 28.6, t: 3.6, page: 20.2, tall: 28, dx: 23.6, dy: 30.8 };
const F = 12; let buf = new Float32Array(F * 60000), n = 0, top = 0, runs = [], print = '';
const close = () => { const from = runs.length ? runs[runs.length - 1][2] : 0; if (n > from) runs.push([print, from, n]); };
export const mesh = { start() { n = 0; top = 0; runs = []; print = ''; }, end() { close(); return { data: buf.subarray(0, n * F), top, runs }; }, print(name) { if (name !== print) { close(); print = name; } }, count: () => n, lift(from, z) { for (let i = from; i < n; i++) buf[i * F + 2] += z; top += z; }, ground(x, y, w, h) { flat(x, y, w, h, 0, 0); } };
function v(x, y, z, a, b, c, s, t, k, d, e, f) { if (n * F >= buf.length) { const old = buf; buf = new Float32Array(old.length * 2); buf.set(old); } const o = n++ * F; buf[o] = x; buf[o + 1] = y; buf[o + 2] = z; buf[o + 3] = a; buf[o + 4] = b; buf[o + 5] = c; buf[o + 6] = s; buf[o + 7] = t; buf[o + 8] = k; buf[o + 9] = d; buf[o + 10] = e; buf[o + 11] = f; if (z > top) top = z; }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
// a sheet that is curved along x only: pts [x, z, u]; the side that looks up is the one that is drawn
export function strip(pts, y0, y1, kind, ex = [-1, 0, 0], o = [0, 0, 0], under) {
  const N = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let x = -(b[1] - a[1]), z = b[0] - a[0]; if (z < 0) { x = -x; z = -z; } const l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
  for (let i = 0; i + 1 < pts.length; i++) {
    let a = pts[i], b = pts[i + 1], p = N[i], q = N[i + 1], k = kind, e = ex, u = a[2], w = b[2]; if (under && b[0] < a[0]) { k = under[0]; e = under[1]; u = 1 - u; w = 1 - w; }
    const V = (P, M, uu, y, t) => v(P[0] + o[0], y + o[1], P[1] + o[2], M[0], 0, M[1], uu, t, k, ...e);
    V(a, p, u, y0, 0); V(b, q, w, y0, 0); V(a, p, u, y1, 1); V(a, p, u, y1, 1); V(b, q, w, y0, 0); V(b, q, w, y1, 1);
  }
}
export function flat(x, y, w, h, z, kind, ex = [-1, 0, 0], turn = 0, uv = [0, 0, 1, 1], curl = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), cx = x + w / 2, cy = y + h / 2, m = curl ? 14 : 1, H = (i, j) => curl ? curl * (Math.max(0, 2 * i / m - 1) ** 2.4 * .8 + Math.max(0, 1 - 2 * i / m) ** 2.4 * .45) * (.55 + .45 * j / m) : 0;
  const P = (i, j) => { const X = (i / m - .5) * w, Y = (j / m - .5) * h; return [cx + X * c - Y * s, cy + X * s + Y * c, z + H(i, j), uv[0] + (uv[2] - uv[0]) * i / m, uv[1] + (uv[3] - uv[1]) * j / m, -(H(i + 1, j) - H(i - 1 < 0 ? 0 : i - 1, j)) / (2 * w / m)]; };
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1); for (const q of [a, b, d, d, b, e]) { const l = Math.hypot(q[5], 1); v(q[0], q[1], q[2], q[5] / l, 0, 1 / l, q[3], q[4], kind, ...ex); } }
}
// flat shapes that are not rectangles: a list of corners, turned around the first
export function shape(pts, z, kind, ex) { for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) v(p[0], p[1], z, 0, 0, 1, 0, 0, kind, ...ex); }
const wall = (a, b, z0, z1, nx, ny, kind, ex) => { const q = [[a[0], a[1], z0, 0, 0], [b[0], b[1], z0, 0, 1], [a[0], a[1], z1, 1, 0], [b[0], b[1], z1, 1, 1]]; for (const i of [0, 1, 2, 2, 1, 3]) v(q[i][0], q[i][1], q[i][2], nx, ny, 0, q[i][3], q[i][4], kind, ...ex); };
const hill = (T, u) => .10 + T * (1 - Math.exp(-(((u * 20.2) / (.55 + .55 * T)) ** 1.25))) + .05 * T * Math.sin(Math.min(1, u) * 3.1);
// o: how far the cover is open, f: where the book lies open (0 to 1), flights: pages in the air, each 0 (right) to 1 (left)
export function book({ x, y, z, o, f, flights = [], loose, word }) {
  const B = BOOK, ang = Math.PI * ease(o), TL = o > .98 ? f * B.t : 0, TR = B.t - TL, y0 = y + .3, y1 = y0 + B.tall, at = [x, 0, z];
  const half = (side, T, kind, ex) => {
    if (T < .03) return; const p = [], m = 72; for (let i = 0; i <= m; i++) { const u = (i / m) ** 1.5; p.push([side * u * B.page, hill(T, u), side > 0 ? u : 1 - u]); } const e = p[m], fan = .95 * Math.min(1, T / 2.6);
    const P = side > 0 ? p : [...p].reverse(); strip(P, y0, y1, kind, ex, at); const s = [[e[0], e[1], 0], [e[0] + side * fan * .45, e[1] * .6, .5], [e[0] + side * fan, .06, 1]]; strip(side > 0 ? s : s.reverse(), y0, y1, 3, [0, 0, 0], at);
    for (let i = 0; i < m; i++) for (const [yy, ny] of [[y0, -1], [y1, 1]]) wall([x + p[i][0], yy], [x + p[i + 1][0], yy], z, z + p[i][1], 0, ny, 3, [0, 0, 0]);
  };
  // the back cover, then the pages, then the front cover on its way round
  flat(x, y, B.w, B.h, z + .04, 1, [-1, 1, 0]); if (o < .02) { flat(x, y, B.w, B.h, z + B.t, 8, [word, .5, 0], 0, [0, 0, 1, 1], .12); wall([x + B.w - .1, y0], [x + B.w - .1, y1], z, z + B.t, 1, 0, 3, [0, 0, 0]); wall([x + .1, y0], [x + B.w - .1, y0], z, z + B.t - .04, 0, -1, 3, [0, 0, 0]); wall([x + .1, y1], [x + B.w - .1, y1], z, z + B.t - .04, 0, 1, 3, [0, 0, 0]); wall([x, y], [x, y + B.h], z, z + B.t, -1, 0, 1, [-1, 0, 0]); return; }
  half(1, TR, loose ? 4 : 2, [1, 0, 0]); if (TL) half(-1, TL, loose ? 4 : 2, [0, 0, 0]);
  { const p = [], c = Math.cos(ang), s = Math.sin(ang), h = B.t * (1 - ease(o)) + .05; for (let i = 0; i <= 12; i++) { const d = i / 12 * B.w, b = Math.sin(ang) * .9 * Math.sin(i / 12 * 2.6); p.push([d * c - b * s, h + d * s + b * c, i / 12]); } strip(p, y, y + B.h, 8, [word, .5, 0], at, [1, [-1, 2, 0]]); }
  for (const [a, last] of flights) {
    if (a <= .001 || a >= .999) continue; const m = 26, p = []; let X = 0, Z = 0, ph = 0; const phase = (s) => Math.PI * ease(clamp(a * 1.42 - .42 * (1 - s) ** 1.1)); const lift = Math.sin(a * Math.PI);
    for (let i = 0; i <= m; i++) { const s = i / m; if (i) { ph = phase(s - .5 / m) + .35 * lift * Math.sin(s * 5 + a * 4) * s; X += Math.cos(ph) * B.page / m; Z += Math.sin(ph) * B.page / m; } const g = ease(a); p.push([X, Z * (1 - .0 * g) + (hill(TR, s) * (1 - g) + hill(TL, s) * g) + .05, s]); }
    for (const q of p) q[1] = Math.max(.1, q[1]); strip(p, y0, y1, last ? 2 : 4, [1, 0, 0], at, [last ? 2 : 4, [0, 0, 0]]);
  }
}
// a felt pen lying at x, y, its tip there, pointing to the left
export function felt(x, y, z, turn) {
  const c = Math.cos(turn), s = Math.sin(turn), prof = [[0, .05], [.25, .24], [.8, .24], [.8, .5], [2.2, .66], [2.3, .74], [2.35, .78], [10.6, .78], [10.9, .7], [11, .62]], col = [[1, .85, .36], [1, .85, .36], [.1, .1, .11], [.1, .1, .11], [.1, .1, .11], [1, .83, .34], [1, .83, .34], [1, .83, .34], [1, .83, .34]];
  for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < 14; j++) { const q = (P, t) => { const a = t / 14 * Math.PI, X = P[0], Y = Math.cos(a) * P[1], Z = Math.sin(a) * P[1] + .78; return [x + X * c - Y * s, y + X * s + Y * c, z + Z, -Math.cos(a) * s, Math.cos(a) * c, Math.sin(a)]; }, a = q(prof[i], j), b = q(prof[i + 1], j), d = q(prof[i], j + 1), e = q(prof[i + 1], j + 1); for (const p of [a, b, d, d, b, e]) v(...p, 0, 0, 7, ...col[i]); }
}
