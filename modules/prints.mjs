// The printed cards of the four works. Every card is drawn once, in centimetres, the first time it is needed.
import { FACE } from './print.mjs';
export const INK = '#1b1816', RED = '#e2452f', GOLD = '#ffcf1f', CREAM = '#fdfbf1', RULE = '#8fb6e6';
const lines = (x, s, width) => { const out = []; let l = ''; for (const w of s.split(' ')) { const t = l ? `${l} ${w}` : w; if (width && l && x.measureText(t).width > width) { out.push(l); l = w; } else l = t; } out.push(l); return out; };
export function write(x, s, at, y, size, { bold = true, align = 'left', color = INK, width = 0, lead = 1.08 } = {}) {
  x.font = `${bold ? 700 : 400} ${size}px ${FACE}`; if ('letterSpacing' in x) x.letterSpacing = `${(bold ? -.04 : -.012) * size}px`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'alphabetic';
  const all = lines(x, String(s), width); all.forEach((l, i) => x.fillText(l, at, y + i * size * lead)); return all.length;
}
export function card(w, h, k, paint, ground = CREAM) { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.scale(k, k); x.fillStyle = ground; x.fillRect(0, 0, w, h); paint(x, w, h); return c; }
const word = (s, size, ground, color = INK) => [12.6, 14, 24, (x, w, h) => write(x, s, 1, h - 1.5, size, { color }), ground];
const note = (w, h, big, small, ground = CREAM, size = 4.2) => [w, h, 22, (x) => { const n = write(x, big, 1.2, size * 1.12, size, { width: w - 2.4 }); if (small) write(x, small, 1.25, size * 1.12 + (n - 1) * size * 1.08 + 2.5, 1.9, { bold: false, width: w - 2.4, lead: 1.25 }); }, ground];

export const DOSE = [[0, .751, 1.14], [4, .750, 1.13], [16, .751, 1.13], [64, .717, 1.19], [236, .646, 1.30], [403, .591, 1.39], [833, .482, 1.65]];   // times practised, best trust, length of the stored arrow

// the paper on which an equation meets its measurements: ticks along the lower and the left edge, words only where they are needed
export const FIELD = [5.2, 6.6, 52, 37.4];
const field = (x0, x1, y0, y1, xs, ys, right, up, more) => [60, 50, 26, (x) => { const [ox, oy, sx, sy] = FIELD, X = (v) => ox + (v - x0) / (x1 - x0) * sx, Y = (v) => 50 - oy - (v - y0) / (y1 - y0) * sy; more?.(x, X, Y);
  x.fillStyle = INK; x.fillRect(ox - .1, Y(y1), .2, sy + .1); x.fillRect(ox, Y(y0) - .1, sx, .2); for (const v of xs) { x.fillRect(X(v) - .06, Y(y0), .12, .7); write(x, v < 0 ? `−${-v}` : v, X(v), Y(y0) + 2.75, 1.9, { align: 'center' }); } for (const v of ys) { x.fillRect(ox - .7, Y(v) - .06, .7, .12); write(x, v < 0 ? `−${-v}` : v, ox - 1.1, Y(v) + .65, 1.9, { align: 'right' }); }
  write(x, up, 1.3, 4.1, 2.7); write(x, right, 58.2, 48.9, 2.7, { align: 'right' }); }];

const cards = {
  // words
  long: [28, 4.6, 30, (x) => write(x, '182 squirrels long', 1, 3.35, 3.1)], length: note(60, 11, '4 words + 1 length', '', CREAM, 6.6),
  sum: [60, 24, 22, (x) => { write(x, '182 ÷ 16 = 11.4', 1.6, 9, 6.4); write(x, 'The equation says .38, the book .37.', 1.7, 18, 3.15, { bold: false }); }],
  wordboard: field(0, 1, 0, 1, [0, .5, 1], [.5, 1], 'the equation says', 'found in the book'),
  // vote
  question: [60, 17, 22, (x) => { write(x, 'Is 221 a prime number?', 1.6, 11.4, 5.25); }],
  no: word('no', 7.6, GOLD), yes: word('yes', 6.5, RED, CREAM),
  answer: [60, 9.5, 22, (x) => write(x, 'The panel says no.', 1.6, 6.9, 5.6)], answer1: [60, 9.5, 22, (x) => write(x, 'The panel says yes.', 1.6, 6.9, 5.6)], answer2: [60, 9.5, 22, (x) => write(x, 'No answer goes out.', 1.6, 6.9, 5.6)],
  check1: [60, 5.8, 24, (x) => write(x, '400 right votes: enough for 133 answers', 1, 4.1, 3.05)], check2: [60, 5.8, 24, (x) => write(x, '400 wrong votes: two for every question', 1, 4.1, 3.05)],
  voteboard: field(0, 3, 0, 3, [0, 1, 2, 3], [1, 2, 3], 'the estimate says', 'corrections really needed, per question', (x, X, Y) => write(x, 'too high', X(2.93), Y(.12), 3.4, { align: 'right', color: '#c93a26' })),
  mended: [60, 6.6, 22, () => {}], need: [60, 6.6, 22, (x) => write(x, 'Needed: at least 119', 1.4, 4.9, 4.4)], paid: [60, 6.6, 22, () => {}], verdict: [60, 7.6, 22, (x) => write(x, 'The promise cannot be kept.', 1.4, 5.45, 4.25), GOLD], verdict2: [60, 7.6, 22, (x) => write(x, 'The promise may be kept.', 1.4, 5.45, 4.25), CREAM],
  // practice
  howsure: [60, 6, 30, (x) => { x.fillStyle = INK; for (let i = 0; i <= 50; i++) x.fillRect(4 + 52 * i / 50 - .04, 0, .08, i % 25 ? i % 5 ? .8 : 1.3 : 2); for (const [v, t] of [[0, '0'], [1, '1']]) write(x, t, 4 + 52 * v, 4.7, 2.5, { align: 'center' }); write(x, 'how sure', 8.4, 4.6, 2.2, { bold: false }); }, '#f3c878'],
  storedname: [21, 4.2, 26, (x) => write(x, 'stored photos', .8, 3.05, 2.8), GOLD], othername: [19.4, 4.2, 26, (x) => write(x, 'other photos', .8, 3.05, 2.8)],
  lineboard: field(0, 1, 0, 1, [0, .5, 1], [.5, 1], 'the equation says', 'measured: how sure'),
  gainboard: field(0, 7, -1, 5.2, [0, 1, 2, 3, 4, 5, 6, 7], [-1, 0, 1, 2, 3, 4, 5], 'learned by heart', 'points gained', (x, X, Y) => { x.fillStyle = RULE; x.fillRect(X(0), Y(0) - .06, 52, .12); }),
  // trust
  A: [3.6, 4.4, 40, (x) => write(x, 'A', 1.8, 3.4, 3.5, { align: 'center' })], B: [3.6, 4.4, 40, (x) => write(x, 'B', 1.8, 3.4, 3.5, { align: 'center' }), GOLD],
  squares: [60, 50, 24, (x) => { x.fillStyle = '#c3d9f2'; for (let i = 0; i <= 60; i += 2) x.fillRect(i, 0, .06, 50); for (let i = 0; i <= 50; i += 2) x.fillRect(0, i, 60, .06); }],
  trustboard: field(-.25, 1, -.25, 1, [0, .5, 1], [0, .5, 1], 'trust, calculated', 'best trust, measured'),
  formula: [60, 22.5, 22, (x) => { write(x, 'trust =', 1.6, 6.6, 5); write(x, 'usual trust ÷ (1 + times practised ÷ 50)', 1.6, 13.4, 5, { width: 56 }); }], result: [60, 20.5, 22, (x) => { [['60.06', 'points with the usual trust'], ['61.22', 'with the count'], ['61.25', 'with the spread measured on all old data']].forEach(([a, b], i) => { write(x, a, 1.6, 5.9 + i * 6.3, 5.4); write(x, b, 19, 5.3 + i * 6.3, 2.1, { bold: false }); }); }, GOLD],
};
export default cards;
