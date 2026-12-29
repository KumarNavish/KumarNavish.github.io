// When can a panel of language models be trusted? 200 questions, K models, an answer needs h equal votes.
import { YELLOW, RED, CREAM, PINK, INK, paper, print, board, axes, rnd, mix, clamp, part, ease, retext, size } from './kit.mjs'; import { write } from './prints.mjs';
export const PANELS = [[4, 3], [5, 4], [7, 5]], Q = 200, MOST = 1400;
export function count({ right = 50, out = 70, wrong = 5, panel = 0 } = {}) { // the whole theory: a wrong vote needs a place
  const [K, h] = PANELS[panel], bad = Math.round((100 - right) / 100 * K * Q), answers = Math.round(out / 100 * Q), no = Math.floor(wrong / 100 * answers + 1e-9), yes = answers - no, none = Q - answers, places = (K - h) * yes + K * no + (h - 1) * none;
  return { K, h, all: K * Q, bad, good: K * Q - bad, yes, no, none, places, over: Math.max(0, bad - places) };
}
const keep = {}, seats = (c) => keep[`${c.K} ${c.yes} ${c.no}`] ??= (() => { const good = [], bad = []; for (let q = 0; q < Q; q++) { const w = q < c.yes ? c.K - c.h : q < c.yes + c.no ? c.K : c.h - 1; for (let j = 0; j < c.K; j++) (j >= c.K - w ? bad : good).push([q, j]); } return { good, bad }; })();
const cell = (q) => [.95 + Math.floor(q / 20) * 5.9, 48.2 - (q % 20) * 1.98], wide = (K) => 5.1 / K, seat = ([q, j], K) => { const [x, y] = cell(q), w = wide(K); return [x + (j + .5) * w, y, w - .1, 1.5]; };
const WORD = ['no', 'no', 'yes', 'no'], ID = [0, 1, 400, 2], big = (i) => ID.indexOf(i);   // the four votes on the first sheet
let dots; const SAID = ['independent', 'one correlation', 'Gaussian', 'places', 'places and pairs'], COLUMN = [4, 5, 6, 2, 3], HIGH = [450, 808, 958, 0, 0], MID = [3, 4, 5, 1, 2];
const say = (h) => { const no = h.b.filter((x) => !x).length; return no >= 3 ? 0 : no <= 1 ? 1 : 2; };
const V = {
  n: MOST, cards: ['question', 'answer', 'answer1', 'answer2', 'check1', 'check2', 'voteboard', 'mended', 'need', 'paid', 'verdict', 'verdict2'], flat: ['voteboard'], tag: { need: 'need', paid: 'paid' },
  load(points, sun) { dots = points.vote; const n = dots.length / 6; this.data = new Float32Array(n * 4); this.fill = (name, a, b) => { for (let i = 0; i < n; i++) { const k = i * 6, d = this.data, o = i * 4; d[o] = dots[k + MID[a]] / 1000; d[o + 1] = dots[k + MID[b]] / 1000; d[o + 2] = dots[k] / 1000; d[o + 3] = i + 1; } sun.heap(name, this.data); }; this.fill('vote', 4, 4); this.fill('vote live', 2, 2); },
  start: (c) => [{ b: [0, 0, 1, 0] }, {}, { right: 50, out: 70, wrong: 5, panel: 0, fix: 0 }, { right: 50, out: 70, wrong: 5, panel: 0, fix: 0 }, { way: 2 }, { paid: 0 }][c], end: (c) => [{ b: [0, 0, 1, 0] }, {}, { right: 50, out: 70, wrong: 5, panel: 0, fix: 0 }, { right: 50, out: 70, wrong: 5, panel: 0, fix: 1 }, { way: 4 }, { paid: 100 }][c],
  play: (c) => [0, 0, 0, [1.1, 2.6], [2.6, 7, 1], [1, 1.8]][c],
  hands: [[], [], [], [{ k: 'panel', label: 'must agree', options: PANELS.map(([K, h]) => `${h} of ${K}`) }, { k: 'right', label: 'each model is right', min: 30, max: 90, unit: ' %' }, { k: 'out', label: 'questions answered', min: 50, max: 100, unit: ' %' }, { k: 'wrong', label: 'wrong answers allowed', min: 0, max: 20, unit: ' %' }], [{ k: 'way', label: 'estimate', options: SAID, tall: true }], [{ k: 'paid', label: 'corrections paid for', min: 0, max: 200 }]],
  touched(c, h) { if (c === 3) h.fix = 0; }, later: (c, h, t) => c === 3 && !h.fix && t > .55 && (h.fix = 1), after: (i) => rnd(i) * .9,
  spread: (c, h) => { const v = c === 0 ? say(h) : 0; return [{ question: [0, 33], [['answer', 'answer1', 'answer2'][v]]: [0, 0] }, { check1: [0, 43.4], check2: [0, 18.6] }, {}, h.fix === 1 ? { mended: [0, .3] } : {}, { voteboard: [0, 0] }, { need: [0, 43], paid: [0, 25.2], [h.paid >= 119 ? 'verdict2' : 'verdict']: [0, 1.4, { rest: -.012 }] }][c]; },
  group(i, c) { return c === 1 ? (i < 400 ? 'right' : 'wrong') : c === 2 || c === 3 ? this.of?.(i) : c === 5 ? (i < 400 ? 'paid' : 'need') : c === 0 && big(i) >= 0 ? (WORD[big(i)] === 'no' ? 'no' : '') : ''; },
  set(c, h) { if (c !== 2 && c !== 3) return; const t = count(h); this.now = { t, s: seats(t) }; this.of = (i) => i >= t.all || i < t.good ? '' : i - t.good < t.places ? 'places' : 'over'; },
  lay(c, h, i, put) {
    const red = i >= 400;
    if (c === 0) { const k = big(i); if (k >= 0) put(k * 15.8 + 6.3, 21.6, 12.6, 14, { turn: [.02, -.03, .035, -.015][k], side: (h.b[k] ? 1 : 0) }); return; }
    if (c === 1) { if (i >= 800) return; const j = i % 400; if (!red) { const g = Math.floor(j / 3); if (j < 399) put(1.05 + (g % 20) * 3 + (j % 3) * .84, 41.8 - Math.floor(g / 20) * 2.45, .74, 1.8); else put(1.05 + 13 * 3, 41.8 - 6 * 2.45, .74, 1.8); } else { const g = j >> 1; put(1.05 + (g % 25) * 2.4 + (j % 2) * .86, 16.9 - Math.floor(g / 25) * 2.12, .76, 1.75, { side: 1 }); } return; }
    if (c === 2 || c === 3) { const { t, s } = this.now; if (i >= t.all) return; if (i < t.good) { put(...seat(s.good[i] ?? s.bad[s.bad.length - 1 - (i - s.good.length)], t.K)); return; }
      const j = i - t.good; if (j < t.places) { put(...seat(s.bad[j], t.K), { side: 1 }); return; } const o = j - t.places; if (h.fix > o / t.over) { put(...seat(s.good[t.good + o], t.K)); return; }
      const rows = Math.ceil(t.over / 40), gap = rows > 1 ? Math.min(2.1, 4.9 / (rows - 1)) : 0; put(1.55 + (o % 40) * 1.46, 6.3 - Math.floor(o / 40) * gap, 1.18, 1.55, { side: 1, z: Math.floor(o / 40) * .05, turn: (rnd(i) - .5) * .12 }); return; }
    if (c === 5) { const o = i - 681, a = (k) => [1.3 + (k % 40) * 1.47, Math.floor(k / 40)]; if (o >= 0 && o < 119) { const [x, r] = a(o); put(x, 41 - r * 2.3, 1.25, 1.75, { side: 1 }); } else if (i < Math.round(h.paid)) { const [x, r] = a(i); put(x, 23.2 - r * 2.3, 1.25, 1.75); } }
  },
  hold(from, c, i) { return c === 1 ? rnd(i) * .5 + (i >= 400 ? .35 : 0) : c === 2 ? (i < 400 ? i / 400 * .8 : .5 + (i - 400) / 400 * 1.1) : c === 5 ? rnd(i) * .5 : from === 1 && c === 0 ? 0 : rnd(i) * .3; },
  under(L) { const a = clamp((L.s.x.s2 + L.s.x.s3) * 1.2 - .1); if (a <= 0 || !this.now && L.c !== 2 && L.c !== 3) return; const t = L.grid = L.c === 2 || L.c === 3 ? count(L.h) : L.grid ?? count(); for (let q = 0; q < Q; q++) { const [x, y] = cell(q), w = q < t.yes ? t.K - t.h : q < t.yes + t.no ? t.K : t.h - 1, b = w * wide(t.K); paper(CREAM, x + 2.55, y, 5.2 * a, 1.72 * a, .05); if (w) paper(PINK, x + 5.1 - b / 2, y, b * a, 1.6 * a, .07); } },
  face(L, i, x, y, w, h, turn, side, z) { const k = L.c === 0 || w > 3 ? big(i) : -1, red = side >= .5, f = Math.max(.05, Math.abs(Math.cos(side * Math.PI))), up = z + Math.sin(Math.min(1, side) * Math.PI) * w * .4; if (k >= 0 && w > 2.4) print(red ? 'yes' : 'no', x, y, w * f, h, up, turn, .16); else paper(red ? RED : YELLOW, x, y, w * f, h, up, turn); },
  way(L, w) { w = Math.round(w); if (L.way === w) return; this.fill('vote live', L.way ?? w, w); L.way = w; L.from = L.t; },
  boards: { mended(L, x, y, turn, z) { const n = `mended${L.still ? '' : ' now'}`, t = count(L.h), v = `${t.over} of ${t.all.toLocaleString('en')} votes corrected`; retext(n, v, 60, 6.6, 22, (c) => write(c, v, 1.4, 4.75, 4)); print(n, x, y, 60, 6.6, z, turn); }, paid(L, x, y, turn, z) { const n = `paid${L.still ? '' : ' now'}`, v = Math.round(L.h.paid ?? 100); retext(n, v, 60, 6.6, 22, (c) => write(c, `Paid for: ${v}`, 1.4, 4.9, 4.4)); print(n, x, y, 60, 6.6, z, turn); }, voteboard(L, x, y, turn) { board('voteboard', [0, 3], (a) => [0, a], x, y, turn); if (L.c === 4 && !L.still) V.way(L, L.h.way); const fall = L.still ? 1 : L.c === 4 ? clamp((L.t - .55) / 1.2) : 1; return [{ name: L.still ? 'vote' : 'vote live', axes: axes([0, 3], x, y), tol: [1e-3, 99, 0, 3], turn: L.still ? 1 : clamp((L.t - (L.from ?? 0)) / 1), size: .3, fall, under: .15 }]; } },
  eq(c, h) {
    if (c === 0) { const v = say(h), no = h.b.filter((x) => !x).length, m = Math.max(no, 4 - no); return [{ v: m, s: `say “${no >= 2 ? 'no' : 'yes'}”`, k: no >= 2 ? 'y' : 'r', g: 'no' }, v === 2 ? '<' : '≥', { v: 3, s: 'must agree' }, '→', { v: ['no', 'yes', '–'][v], s: v === 2 ? 'no answer' : 'goes out' }]; }
    if (c === 1) return [{ v: 3, s: 'right votes', k: 'y', g: 'right' }, '+', { v: 2, s: 'wrong votes', k: 'r', g: 'wrong' }, '=', { v: 5, s: 'from 4 models' }];
    if (c === 2 || c === 3) { const t = count(h); return [{ v: t.bad, s: 'wrong votes', k: 'r' }, '−', { v: t.places, s: 'places', k: 'p', g: 'places' }, t.bad > t.places ? '=' : '≤ 0', ...(t.bad > t.places ? [{ v: t.over, s: 'to be corrected', k: c === 3 ? 'y' : 'r', g: 'over' }] : [{ v: 0, s: 'to be corrected' }])]; }
    if (c === 4) { const n = HIGH[Math.round(h.way)]; return [{ v: n, s: 'above the truth', k: n ? 'r' : 'y' }, 'of', { v: '3,520', s: 'checks' }]; }
    return [{ v: 119, s: 'needed', k: 'r', g: 'need' }, h.paid >= 119 ? '≤' : '>', { v: Math.round(h.paid), s: 'paid for', k: 'y', g: 'paid' }];
  },
  signs: ['h of K votes must agree', 'h + 2 > K, when h of K votes must agree', 'places = (K − h) · right + K · wrong + (h − 1) · unanswered', 'corrections ≥ wrong votes − places', 'corrections ≥ wrong votes − places', ''],
  grips: (c, h, set) => c ? [] : ID.map((_, k) => ({ x: k * 15.8, y: 14.6, w: 12.6, h: 14, name: `Turn vote ${k + 1}`, tap() { const b = [...h.b]; b[k] = b[k] ? 0 : 1; set({ b }); } })),
};

export default V;
