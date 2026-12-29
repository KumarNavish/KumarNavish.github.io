// When does practice stop teaching? One network, 20 kinds of birds, 120 stored photos that are shown again and again.
import { YELLOW, RED, CREAM, PINK, INK, WHITE, paper, line, disc, poly, print, photo, board, BOARD, rnd, mix, clamp, part, ease } from './kit.mjs';
let D, G; export const FRAME = .55; const N = 120, A = [120, 120, 120, 120, 120, 120], U = (v) => 4 + 52 * v, STEP = (1 - FRAME) / 6, BIG = { x: 19.6, y: 35.2, w: 37.2, h: 27.9 }, SMALL = [[45.4, 31.4], [55, 31.4], [45.4, 24.5], [55, 24.5]];
export const course = (k, i) => { const a = Math.min(22, Math.floor(k)), f = k - a; return mix(D.course[a * 240 + i], D.course[(a + 1) * 240 + i], f) / 1000; }, rounds = (k) => { const a = Math.min(22, Math.floor(k)); return Math.round(mix(D.rounds[a], D.rounds[a + 1], k - a)); }, mean = (k, from) => { let s = 0; for (let i = 0; i < N; i++) s += course(k, from + i); return s / N; };
const at = (w) => D.rest[Math.round(w)], real = (w, i) => at(w)[0][i] / 1000, look = (w, i) => at(w)[1][i] / 1000, says = (w, i) => { const k = D.weights[Math.round(w)]; return (1 + k * look(w, i)) / (1 + k); }, avg = (f) => { let s = 0; for (let i = 0; i < N; i++) s += f(i); return s / N; };
export const cut = (h) => D.cuts[h.bird][Math.round(h.q) * 7 + Math.round(h.s)] / 1000, frame = (h) => { const l = Math.round(h.s) * STEP, t = Math.round(h.q) * STEP; return [l, 1 - t - FRAME, l + FRAME, 1 - t]; }, rest = (h) => { const w = D.weights[Math.round(h.w)]; return (1 + w * cut(h)) / (1 + w); };
const two = (v) => (v >= .995 ? '1' : v < .005 ? '0' : v.toFixed(2).slice(1)), W = ['0', '¼', '½', '1', '2', '4'], others = (h) => [0, 1, 2, 3, 4].filter((b) => b !== h.bird);
const dot = (v, i) => [BOARD[0] + BOARD[2] * v, BOARD[1] + BOARD[3] * i];
const gain = (h) => { const hi = G.filter(([g]) => g / 100 >= h.gap), lo = G.filter(([g]) => g / 100 < h.gap), m = (l) => l.length ? l.reduce((s, [, v]) => s + v / 10, 0) / l.length : null; return { hi, lo, a: m(hi), b: m(lo) }; }, spot = ([g, v]) => [BOARD[0] + g / 100 / 7 * BOARD[2], BOARD[1] + (v / 10 + 1) / 6.2 * BOARD[3]];
const START = { bird: 1, q: 2, s: 0, w: 3 }, sign = (v) => (v === null ? '–' : `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}`);
const R = {
  n: 2 * N + 3, path: { 4: (e) => ({ w: e < .5 ? 3 + 4 * e : 7 - 4 * e }) }, cards: ['howsure', 'storedname', 'othername', 'lineboard', 'gainboard'], flat: ['lineboard', 'gainboard', 'howsure'], tag: {}, follow: { rest: .5, f: .5, w: 1, wall: 0, gap: 2 },
  load(points, sun, birds) { D = birds; G = points.gain; },
  start: (c) => [{}, { k: 0 }, { ...START }, { w: 1 }, { w: 3 }, { gap: 0 }][c], end: (c) => [{}, { k: 23 }, { ...START, q: 3, s: 5 }, { w: 3 }, { w: 3 }, { gap: 2 }][c],
  play: (c) => [0, [1.2, 5.5, 1], [1.6, 3.4], [2.2, 1.6, 1], [2.6, 5.4, 1], [1.4, 2]][c],
  hands: [[], [{ k: 'k', label: 'rounds of practice', min: 0, max: 23, step: .01, show: (v) => rounds(v) }], [{ k: 'w', label: 'weight of the cut', min: 0, max: 5, show: (v) => W[Math.round(v)] }], [{ k: 'w', label: 'weight of the cut', min: 0, max: 5, show: (v) => W[Math.round(v)] }], [{ k: 'w', label: 'weight of the cut', min: 0, max: 5, show: (v) => W[Math.round(v)] }], [{ k: 'gap', label: 'learned by heart, at least', min: 0, max: 6, step: .1, show: (v) => v.toFixed(1) }]],
  aims: (c, h) => (c === 2 ? { rest: rest(h), f: cut(h), w: D.weights[Math.round(h.w)] } : c === 5 ? { gap: h.gap } : {}),
  spread: (c) => [{}, { howsure: [0, 22.3], storedname: [.6, 45.4], othername: [.6, 17.6] }, { howsure: [0, 3.2] }, { lineboard: [0, 0] }, { lineboard: [0, 0] }, { gainboard: [0, 0] }][c],
  group(i, c) { return c === 1 ? (i < N ? 'stored' : i < 2 * N ? 'other' : '') : c === 2 ? (i === 2 * N || i === 2 * N + 2 ? 'cut' : i === 2 * N + 1 ? 'whole' : '') : ''; },
  lay(c, h, i, put) {
    if (c === 0) { if (i < N) put(2.35 + (i % 12) * 5.03, 47.4 - Math.floor(i / 12) * 4.98, 4.85, 3.64, { turn: (rnd(i + 9) - .5) * .05 }); return; }
    if (c === 1) { if (i < 2 * N) { const o = i % N, a = course(h.k, i); put(U(a), (i < N ? 29.8 : 2) + (o / (N - 1)) * 13.6, 4.3, 3.22, { turn: (rnd(i) - .5) * .08, z: o * .012 }); } return; }
    if (c === 2) { const b = D.birds[h.bird]; if (i === b) put(BIG.x, BIG.y, BIG.w, BIG.h); else if (i === 2 * N) put(U(cut(h)), 14.4, 8.4, 6.3, { z: 1.2 }); else if (i === 2 * N + 1) put(U(1) - 1.2, 14.4, 8.4, 6.3, { z: .3 }); else if (i === 2 * N + 2) put(50.2, 42.4, 18, 13.5, { turn: .015 }); else { const k = others(h).findIndex((o) => D.birds[o] === i); if (k >= 0) put(...SMALL[k], 8.7, 6.5, { turn: (rnd(i) - .5) * .06 }); } return; }
    if (c === 3) { if (i < N) { const [x] = dot(says(h.w, i), 0); put(x, BOARD[1] + 1.5 + rnd(i * 3) * 4.5, 3.9, 2.92, { turn: (rnd(i) - .5) * .2, z: i * .008 }); } return; }
    if (c === 4) { if (i < N) { const [x, y] = dot(says(h.w, i), real(h.w, i)); put(x, y, 3.9, 2.92, { z: i * .008 }); } return; }
  },
  hold(from, c, i) { return c === 0 ? rnd(i) * .7 : c === 1 ? rnd(i) * .6 : c === 2 ? (i >= 2 * N ? .7 : D.birds.includes(i) ? .1 : rnd(i) * .3) : c === 3 ? rnd(i) * .6 : c === 4 ? rnd(i) * 1.1 : rnd(i) * .4; },
  under(L) { const s = L.s.x; if (s.s2 > .02) { const e = ease(s.s2), p = U(s.rest), one = U(1), f = U(s.f); // a scale: a weight of 1 at “sure”, the weight w where the cut stands, and the point on which both are in balance
      paper(RED, (p + one) / 2, 8.9, Math.max(.05, one - p) * e, 1.1, .12); disc(YELLOW, one, 8.9, 1.5 * e, .2); disc(YELLOW, f, 8.9, 1.5 * Math.sqrt(s.w) * e, .24); poly(INK, [[p, 8], [p + 1.9 * e, 4.4], [p - 1.9 * e, 4.4]], .3); line(INK, p, 8, p, 8 + 2.4 * e, .22, .32); } },
  face(L, i, x, y, w, h, turn, side, z, now) { const beat = L.c === 0 ? (now * .55 + rnd(i + 40) * 9) % 9 : 9, hop = beat < 1 ? Math.sin(beat * Math.PI) ** 2 * 1.6 : 0; if (i < 2 * N) photo(i < N ? 'kept' : 'others', i % N, x, y, w, h, z + hop, turn, side); else photo('kept', D.birds[L.h.bird ?? 1], x, y, w, h, z, turn, 0, i !== 2 * N + 1 && L.h.q !== undefined ? frame(L.h) : undefined); },
  over(L) { const s = L.s.x; if (L.c === 2 && L.f.p[D.birds[L.h.bird] * 8 + 2] > 30) { const b = D.birds[L.h.bird] * 8, p = L.f.p, k = p[b + 2] / BIG.w, fw = BIG.w * FRAME * k, fh = BIG.h * FRAME * k, m = L.frame ??= { s: L.h.s, q: L.h.q }; m.s += (Math.round(L.h.s) - m.s) * .22; m.q += (Math.round(L.h.q) - m.q) * .22; const cx = p[b] - BIG.w * k / 2 + (m.s * STEP + FRAME / 2) * BIG.w * k, cy = p[b + 1] + BIG.h * k / 2 - (m.q * STEP + FRAME / 2) * BIG.h * k; for (const [dx, dy, W, H] of [[0, fh / 2, fw + .7, .7], [0, -fh / 2, fw + .7, .7], [fw / 2, 0, .7, fh], [-fw / 2, 0, .7, fh]]) paper(YELLOW, cx + dx, cy + dy, W, H, 1.1); } else if (L.c !== 2) L.frame = null;
    if (s.s5 > .02) { const t = clamp(s.s5 * 1.3 - .3), x = BOARD[0] + s.gap / 7 * BOARD[2]; line(INK, x, BOARD[1] - .8, x, BOARD[1] + BOARD[3] * ease(t), .24, .3); G.forEach((q, i) => { const [a, b] = spot(q), e = ease(clamp(t * 1.8 - i / 22 * .8)); if (e > 0) disc(q[1] > 0 ? YELLOW : RED, a, mix(BOARD[1], b, e), (q[0] / 100 >= s.gap - .02 ? 1.05 : .62) * Math.min(1, e * 3), .3 + i * .01 + (q[0] / 100 >= s.gap - .02 ? .4 : 0)); }); } },
  boards: { lineboard: (L, x, y, turn) => { board('lineboard', [0, 1], null, x, y, turn, L.s.x.s4); } },
  eq(c, h) {
    if (c === 0) return [{ v: 20, s: 'kinds of birds' }, '×', { v: 6, s: 'photos of each' }, '=', { v: 120, s: 'stored photos' }];
    if (c === 1) { const a = mean(h.k, 0), b = mean(h.k, N); return [{ v: two(a), s: 'how sure, stored', k: 'y', g: 'stored' }, '−', { v: two(b), s: 'how sure, others', g: 'other' }, '=', { v: two(a - b), s: 'learned by heart', k: 'r' }]; }
    if (c === 2) { const w = W[Math.round(h.w)], f = cut(h); return ['(', { v: 1, s: 'its name', k: 'y', g: 'whole' }, '+', { v: w, s: 'weight' }, '×', { v: two(f), s: 'sure of cut', k: 'y', g: 'cut' }, ') ÷', { v: ['1', '1¼', '1½', '2', '3', '5'][Math.round(h.w)], s: 'both' }, '=', { v: two(rest(h)), s: 'stays sure', k: 'p' }]; }
    if (c === 3) { const p = avg((i) => says(h.w, i)); return [{ v: 1, s: 'sure before' }, '−', { v: two(p), s: 'after, on average', k: 'y' }, '=', { v: two(1 - p), s: 'left to learn', k: 'r' }]; }
    if (c === 4) { let m = 0; for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(says(h.w, i) - real(h.w, i))); return [{ v: m < .0005 ? '0' : '.001', s: 'largest miss', k: 'y' }, '', { v: D.still[Math.round(h.w)], s: 'of 120 still named', k: D.still[Math.round(h.w)] < 120 ? 'r' : '' }]; }
    const g = gain(h); return [{ v: sign(g.a), s: `${g.hi.length} tests right of the line`, k: 'y' }, '', { v: sign(g.b), s: `${g.lo.length} left of it`, k: g.b === null ? '' : 'p' }];
  },
  signs: ['a = how sure the network is of the right name', 'pull of a photo = 2 (1 − a)', 'a* = (1 + w·f) ÷ (1 + w), w the weight, f how sure of the cut', '1 − a* = w (1 − f) ÷ (1 + w)', 'a* = (1 + w·f) ÷ (1 + w)', 'points gained, of 100'],
  grips(c, h, set) {
    if (c === 2) return [{ x: BIG.x - BIG.w / 2, y: BIG.y - BIG.h / 2, w: BIG.w, h: BIG.h, name: 'Move the frame', move(x, y) { set({ s: Math.round(clamp((x - FRAME / 2) / STEP, 0, 6)), q: Math.round(clamp((1 - y - FRAME / 2) / STEP, 0, 6)) }); } }, ...others(h).map((b, k) => ({ x: SMALL[k][0] - 4.3, y: SMALL[k][1] - 3.2, w: 8.6, h: 6.4, name: `Another bird, ${k + 1}`, tap() { set({ bird: b }); } }))];
    if (c === 5) return [{ x: BOARD[0], y: BOARD[1], w: BOARD[2], h: BOARD[3], name: 'Move the line', move(x) { set({ gap: clamp(x * 7, 0, 6) }); } }]; return [];
  },
};
export default R;
