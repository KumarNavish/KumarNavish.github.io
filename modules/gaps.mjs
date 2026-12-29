// How much of a large model must a small one see? The test on 12,000 new gaps.
import { board, axes, clamp, mix } from './kit.mjs';
let P, n; const CAP = Math.log(1 / .0623), logit = (x) => Math.log(x / (1 - x)), curve = (x) => 1 / (1 + Math.exp(-x)), said = (i, t) => curve(P[i * 2] / 100 + t * CAP);
const memo = {}, look = (t) => memo[Math.round(t * 200)] ??= (() => { let m = 0; for (let i = 0; i < n; i++) m += Math.abs(said(i, t) - P[i * 2 + 1] / 1000); return m / n * 100; })();
export const lines = (t) => 16 * .0623 * Math.exp(t * CAP);
export default {
  n: 0, cards: ['wordboard'], flat: ['wordboard'], tag: {}, follow: { t: 0 },
  load(points, sun) { P = points.words; n = P.length / 2; const d = new Float32Array(n * 4); for (let i = 0; i < n; i++) d.set([P[i * 2] / 100, 0, P[i * 2 + 1] / 1000, i + 1], i * 4); sun.heap('words', d); },
  start: () => ({ t: 1 }), end: () => ({ t: 0 }), play: () => [2.4, 3.6], hands: { 4: [{ k: 't', label: 'lines filled', min: 0, max: 1, step: .005, show: (t) => lines(t).toFixed(1), back: true }] }, aims: (c, h) => ({ t: h.t ?? 0 }), spread: () => ({ wordboard: [0, 0] }), group: () => '', lay() {}, face() {},
  boards: { wordboard: (L, x, y, turn) => { const t = L.s.x.t; board('wordboard', [0, 1], (a) => [a <= 0 ? 0 : a >= 1 ? 1 : curve(logit(a) + (1 - t) * CAP), 1], x, y, turn); return [{ name: 'words', axes: axes([0, 1], x, y), tol: [99, .1, 0, 1], sig: 1, shift: t * CAP, size: .17, fall: L.still ? 1 : clamp((L.t - .5) / 1.3), under: .14 }]; } },
  eq: (c, h) => [{ v: lines(h.t).toFixed(1), s: 'lines of 16 filled', k: 'y' }, '→', { v: look(h.t).toFixed(0), s: 'in 100 off, on average', k: look(h.t) > 6 ? 'r' : 'y' }], signs: { 4: 'paper of the others = length × height × lines ÷ 16' }, grips: () => [],
};
