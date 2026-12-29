// How far can stored examples be trusted? Two arrows always lie in one plane, so the picture is drawn to scale.
import { YELLOW, RED, CREAM, PINK, INK, WHITE, paper, line, arrow, disc, poly, print, board, BOARD, rnd, mix, clamp, ease } from './kit.mjs'; import { DOSE } from './prints.mjs';
const N = 75, SKY = [.50, .70, .94], TILT = 35 * Math.PI / 180, X0 = 5.5; let T;
export const dose = (k) => { const i = Math.min(5, Math.floor(k)), f = k - i, [n, a, r] = [0, 1, 2].map((j) => mix(DOSE[i][j], DOSE[i + 1][j], f)); return { n: f < .001 ? DOSE[i][0] : Math.round(n), a, r, cos: a * r }; };
const low = (c) => (c === 2 ? 13 : 17), map = (k, R, y) => { const O = [X0, y], d = dose(k), th = Math.acos(d.cos), dir = [Math.cos(TILT - th), Math.sin(TILT - th)], A = [O[0] + R * Math.cos(TILT), O[1] + R * Math.sin(TILT)], P = (a) => [O[0] + dir[0] * a * d.r * R, O[1] + dir[1] * a * d.r * R]; return { d, dir, A, B: P(1), P, O }; };
const wide = (c) => (c === 2 ? 24 : 31), blob = (i, [x, y], r) => { const a = rnd(i + 20) * 6.2832, d = Math.sqrt(-Math.log(1 - .92 * rnd(i + 520))) * r; return [x + Math.cos(a) * d, y + Math.sin(a) * d * .85]; };
const law = (i, w) => mix(T[i][2], T[i][1], w) / 1000, off = (i, w) => Math.abs(law(i, w) - T[i][0] / 1000), miss = (w) => T.reduce((s, _, i) => s + off(i, w), 0) / T.length, LIM = [-.25, 1], on = (v) => (v - LIM[0]) / (LIM[1] - LIM[0]);
const err = (h) => { const d = dose(h.k); return h.a * h.a * d.r * d.r - 2 * h.a * d.r * d.cos + 1; }, two = (v) => (v < 1 ? v.toFixed(2).slice(1) : v.toFixed(2)), rule = (h) => .97 / (1 + h.n / 50);
const Z = {
  n: N, cards: ['squares', 'trustboard', 'formula', 'result'], flat: ['squares', 'trustboard'], tag: {}, follow: { k: 0, a: .75, go: 0, R: 31, y: 17, share: 1 },
  load(points) { T = points.trust; },
  start: (c) => [{ go: 0, k: 0 }, { k: 0, go: 1 }, { k: 6, a: 1 }, { k: 0 }, { w: 0 }, { n: 0 }][c], end: (c) => [{ go: 1, k: 0 }, { k: 6, go: 1 }, { k: 6, a: .482 }, { k: 6 }, { w: 1 }, { n: 378 }][c],
  play: (c) => [[.7, 2.2], [1, 3.4], [1.2, 3], [1.2, 3.8], [2.4, 1.6], [1.2, 2.4]][c],
  hands: [[], [{ k: 'k', label: 'times practised', min: 0, max: 6, step: .01, show: (v) => dose(v).n }], [{ k: 'a', label: 'trust', min: 0, max: 1.1, step: .002, show: (v) => v.toFixed(2) }], [{ k: 'k', label: 'times practised', min: 0, max: 6, step: .01, show: (v) => dose(v).n }], [{ k: 'w', label: 'what sets the trust', options: ['the usual rule', 'the shadow'] }], [{ k: 'n', label: 'times practised', min: 0, max: 1500, step: 1 }]],
  aims: (c, h) => ({ k: h.k ?? 6, R: wide(c), y: low(c), ...(c === 0 ? { go: h.go } : { go: 1 }), ...(c === 2 ? { a: h.a } : c === 3 ? { a: dose(h.k).a } : {}), ...(c === 5 ? { share: rule(h) } : {}) }),
  spread: (c) => (c < 4 ? { squares: [0, 0] } : c === 4 ? { trustboard: [0, 0] } : { formula: [0, 26.5], result: [0, 1, { rest: -.01 }] }),
  group: (i, c) => (c < 4 ? (i >= 70 ? 'kept' : 'cloud') : ''),
  lay(c, h, i, put) {
    if (c < 4) { const m = map(h.k ?? 0, wide(c), low(c)), O = m.O, t = c === 0 ? h.go : 1, r = wide(c) / 31, to = i >= 70 ? m.B : m.A, p = [mix(O[0], to[0], t), mix(O[1], to[1], t)]; if (i >= 70) { const [x, y] = blob(i * 3, p, 2.3 * r); put(x, y, 1.75, 1.75, { z: .9 }); } else { const [x, y] = blob(i, p, 5.2 * r); put(x, y, 1.5, 1.5, { z: i * .004 }); } return; }
    if (c === 4 && i < T.length) put(BOARD[0] + BOARD[2] * on(law(i, h.w)), BOARD[1] + BOARD[3] * on(T[i][0] / 1000) * 1, 1.9, 1.9, { z: .2 + i * .01, side: off(i, h.w) > .15 ? 1 : 0 });
  },
  hold: (from, c, i) => (c === 4 ? rnd(i) * .8 : rnd(i) * .35),
  under(L) { if (L.c > 3 && L.s.x.s4 + L.s.x.s5 > .9) return; },
  face(L, i, x, y, w, h, turn, side, z) { disc(L.c >= 4 && w > 1.3 ? (side > .5 ? RED : YELLOW) : i >= 70 ? YELLOW : SKY, x, y, w / 2, z, 16); },
  over(L) {
    const s = L.s.x, v = clamp(s.s0 + s.s1 + s.s2 + s.s3), sq = L.f.p[(N) * 8 + 1]; if (v > .3 && L.c < 4) { const m = map(s.k, s.R, s.y), O = m.O, t = clamp(s.go), z = .7;
      if (s.s2 + s.s3 > .02) { const e = ease(clamp(s.s2 + s.s3)), P = m.P(s.a), q = [m.A[0] - P[0], m.A[1] - P[1]], l = Math.hypot(...q), n = [q[1] * e, -q[0] * e]; poly(RED, [P, m.A, [m.A[0] + n[0], m.A[1] + n[1]], [P[0] + n[0], P[1] + n[1]]], .22); // the squared error is a real square
        const f = m.P(m.d.a), g = 3.4, near = Math.abs(s.a - m.d.a) < .012; line(INK, ...P, ...m.A, .34, z + .1); if (near) { const u = m.dir, w = [-u[1], u[0]]; poly(YELLOW, [f, [f[0] - u[0] * g, f[1] - u[1] * g], [f[0] - u[0] * g + w[0] * g, f[1] - u[1] * g + w[1] * g], [f[0] + w[0] * g, f[1] + w[1] * g]], .4); } disc(near ? YELLOW : RED, ...P, 1.25, z + .5); disc(INK, ...P, .42, z + .56); }
      arrow(INK, ...O, mix(O[0], m.A[0], t), mix(O[1], m.A[1], t), .5, z); arrow([.95, .73, .22], ...O, mix(O[0], m.B[0], t), mix(O[1], m.B[1], t), .8, z - .05); { const g = clamp(t * 3 - 1.6), at = (p, a, b, n) => print(n, mix(O[0], p[0], .5) + a, mix(O[1], p[1], .5) + b, 3.6 * g, 4.4 * g, z + .4, .03, 0); if (g > .02) { at(m.A, -3, 3.4, 'A'); at(m.B, 0, -4.2, 'B'); } } disc(INK, ...O, .9, z + .1); }
    if (s.s5 > .02) { const e = ease(s.s5); paper(CREAM, 30, 24.3, 60 * e, 3, .12); paper(YELLOW, 60 * s.share * e / 2, 24.3, Math.max(.05, 60 * s.share * e), 3, .2); }
  },
  boards: { trustboard: (L, x, y, turn) => { board('trustboard', LIM, null, x, y, turn); } },
  eq(c, h) {
    if (c === 0) return [{ v: 'A', s: 'where all of them moved', g: 'cloud' }, '≈', { v: 'B', s: 'where five stored ones moved', k: 'y', g: 'kept' }];
    if (c === 1) { const d = dose(h.k); return [{ v: `${d.r.toFixed(2)}×`, s: 'as far as the rest', k: 'y', g: 'kept' }, 'after', { v: d.n, s: 'practices' }]; }
    if (c === 2) { const e = err(h), best = Math.abs(h.a - dose(h.k).a) < .012; return [{ v: two(h.a), s: 'trust', k: best ? 'y' : '' }, '→', { v: two(e), s: best ? 'the smallest error' : 'squared error', k: 'r' }]; }
    if (c === 3) { const d = dose(h.k); return [{ v: two(d.cos), s: 'shadow of A' }, '÷', { v: two(d.r), s: 'length of B', k: 'y', g: 'kept' }, '=', { v: two(d.a), s: 'best trust', k: 'y' }]; }
    if (c === 4) return [{ v: two(miss(h.w)), s: 'average miss', k: h.w > .5 ? 'y' : 'r' }, '', { v: T.filter((_, i) => off(i, h.w) > .15).length, s: 'of 23 far off', k: h.w > .5 ? '' : 'r' }];
    return [{ v: '.97', s: 'usual trust' }, '÷', { v: (1 + h.n / 50).toFixed(1), s: '1 + times ÷ 50' }, '=', { v: two(rule(h)), s: 'trust', k: 'y' }];
  },
  signs: ['', 'guess = trust · B', 'squared error = |A − trust · B|²', 'best trust = (A · B) ÷ (B · B), with A as the unit of length', 'best trust = (A · B) ÷ (B · B)', ''],
  grips(c, h, set) { if (c !== 2) return []; const m = map(h.k, wide(2), low(2)), O = m.O, x0 = Math.min(O[0], m.B[0]), x1 = Math.max(O[0], m.P(1.1)[0]); return [{ x: x0, y: Math.min(m.B[1], O[1]) - 5, w: x1 - x0, h: 14, name: 'Move the point', move(x) { set({ a: clamp(x * 1.1, 0, 1.1) }); } }]; },
};
export default Z;
