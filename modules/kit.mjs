// What all works are made of: printed cards, plain papers, photos, punched dots, and the board on which an equation meets its measurements.
import { flat, shape, mesh, ease } from './shape.mjs'; import CARDS, { card, FIELD as BOARD } from './prints.mjs'; import { cover } from './print.mjs';
export { ease }; export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (x, a, b) => clamp((x - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t, rnd = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };
export const YELLOW = [1.0, .851, .369], RED = [.914, .439, .353], CREAM = [.992, .985, .945], WHITE = [.985, .985, .975], INK = [.105, .095, .09], PINK = [.984, .839, .784], RULE = [.56, .71, .9];
const sizes = {}, made = {}; let sun, X = 0, Y = 0;
export const kit = { sun(s) { sun = s; }, at(x, y) { X = x; Y = y; }, made, get x() { return X; }, get y() { return Y; } };
const tint = (c) => { const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const k = p[i] / 255 * .95, s = (i / 4 % c.width) / c.width * 21.4, e = Math.max(0, 1 - Math.abs(s - .5) / .06) * .12 + (s < .5 ? .05 : 0); for (let j = 0; j < 3; j++) p[i + j] = 255 * mix([1, .812, .12][j] * (1 - e), INK[j], k); p[i + 3] = 255; } x.putImageData(d, 0, 0); return c; };
export const ready = (name) => { if (made[name]) return; made[name] = 1; if (name.startsWith('book ')) { sun.card(name, tint(cover(name.slice(5), 428, 572))); return; } const [w, h, k, paint, ground] = CARDS[name]; sun.card(name, card(w, h, k, paint, ground)); sizes[name] = [w, h]; };
export const size = (name) => sizes[name] ?? CARDS[name];
export const names = () => Object.keys(CARDS);
// a printed card, by its middle
export const print = (name, x, y, w, h, z = .08, turn = 0, curl = .16) => { ready(name); mesh.print(name); flat(X + x - w / 2, Y + y - h / 2, w, h, z, 10, [.05, rnd(w + h), 0], turn, [0, 0, 1, 1], curl); };
export const paper = (c, x, y, w, h, z = .08, turn = 0) => { mesh.print(''); flat(X + x - w / 2, Y + y - h / 2, w, h, z, 11, c, turn); };
export const poly = (c, pts, z = .12) => { mesh.print(''); shape(pts.map(([x, y]) => [X + x, Y + y]), z, 11, c); };
export const line = (c, x0, y0, x1, y1, wide = .3, z = .14) => { const l = Math.hypot(x1 - x0, y1 - y0); if (l < 1e-3) return; const a = -(y1 - y0) / l * wide / 2, b = (x1 - x0) / l * wide / 2; poly(c, [[x0 + a, y0 + b], [x0 - a, y0 - b], [x1 - a, y1 - b], [x1 + a, y1 + b]], z); };
export const arrow = (c, x0, y0, x1, y1, wide = .5, z = .2, head = 3.2) => { const l = Math.hypot(x1 - x0, y1 - y0); if (l < .05) return; const u = (x1 - x0) / l, v = (y1 - y0) / l, k = Math.min(head, l * .6), bx = x1 - u * k, by = y1 - v * k; line(c, x0, y0, bx, by, wide, z); poly(c, [[x1, y1], [bx - v * k * .42, by + u * k * .42], [bx + v * k * .42, by - u * k * .42]], z); };
export const disc = (c, x, y, r, z = .3, n = 24) => poly(c, Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 6.2832), y + r * Math.sin(i / n * 6.2832)]), z);
// a photo by its middle; side 1 is its white back; cut is the part of the picture that is shown (left, bottom, right, top)
export const photo = (sheet, i, x, y, w, h, z = .1, turn = 0, side = 0, cut) => {
  const f = Math.abs(Math.cos(side * Math.PI)), W = w * Math.max(.04, f), b = Math.min(w, h) * .045; paper(WHITE, x, y, W, h, z, turn); if (side >= .5 || !made[sheet]) return; const [l, d, r, t] = cut ?? [0, 0, 1, 1], c = i % 15, q = 7 - Math.floor(i / 15);
  mesh.print(sheet); flat(X + x - W / 2 + b * f, Y + y - h / 2 + b, W - 2 * b * f, h - 2 * b, z + .02, 10, [.02, .3, .25], turn, [(c + l) / 15, (q + d) / 8, (c + r) / 15, (q + t) / 8]);
};
export const novel = (text, x, y, w, h, t) => { const n = `book ${text}`; ready(n); mesh.print(''); flat(X + x, Y + y, w, h, t, 11, YELLOW); mesh.print(n); flat(X + x, Y + y, w, h, t + .02, 10, [.085, rnd(x), 0], 0, [0, 0, 1, 1], .12); };
export const sheet = (x, y, w, h, l, m, fill, t = 1) => { const at = (c, a, b, p, q, z) => paper(c, a + p / 2, b + q / 2, p, q, z); at(CREAM, x, y, w, h, .05); for (let i = 0; i <= 16; i++) at(RULE, x, y + h - m - i * l - .04, w, .08, .06); for (let i = 0; i < 16; i++) { const e = part(t * 16, i, i + 1), k = fill(i); if (e > 0 && k > 0) at(YELLOW, x + m, y + h - m - (i + 1) * l, (w - 2 * m) * e, l * k, .1); } };
// the board: to the right what is said before, upwards what is measured. lim: the smallest and the largest number on it
export { BOARD };
export const board = (card, lim, shade, x = 30, y = 25, turn = 0, diag = 1) => { print(card, x, y, 60, 50, .06, turn, 0); if (shade) { const [ox, oy, sx, sy] = BOARD, at = (a, b) => [x - 30 + ox + sx * a, y - 25 + oy + sy * b]; for (let i = 0; i < 40; i++) { const [a, b] = [i / 40, (i + 1) / 40], [p, q, r, s] = [...shade(a), ...shade(b)]; if (q - p > 1e-4 || s - r > 1e-4) poly(PINK, [at(a, p), at(b, r), at(b, s), at(a, q)], .1); } } if (diag > .01) line(INK, x - 30 + BOARD[0], y - 25 + BOARD[1], x - 30 + BOARD[0] + BOARD[2] * diag, y - 25 + BOARD[1] + BOARD[3] * diag, .26, .13); };
export const axes = ([a, b], x = 30, y = 25) => { const [ox, oy, sx, sy] = BOARD, u = sx / (b - a), v = sy / (b - a); return [X + x - 30 + ox - a * u, Y + y - 25 + oy - a * v, u, v]; };
// a card whose words change: it is printed again only when they do
const last = {}; export const retext = (name, key, w, h, k, paint, ground) => { if (last[name] === key) return; last[name] = key; sizes[name] = [w, h]; made[name] = 1; sun.card(name, card(w, h, k, paint, ground)); };
