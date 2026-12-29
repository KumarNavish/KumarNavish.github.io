// Everything that is printed: the pages of the book, the covers, the slip. White on black, because the shader only wants to know where ink is.
export const FACE = '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif';
const paper = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; return [c, x]; };
export const PAGE = { w: 21, h: 28, left: 1.1, top: 2.5, step: .25, col: 4.825, lines: 96, cols: 4, n: 384 };
export async function words() {
  const list = [], p = [], text = await (await fetch('data/words.txt')).text();
  for (const l of text.split('\n')) { const i = l.indexOf(' '); if (i > 0) { list.push(l.slice(0, i)); p.push(parseInt(l.slice(i + 1), 36) / 1e10); } }
  const chance = (i) => p[i], order = p.map((_, i) => i).sort((a, b) => p[b] - p[a]), rank = []; order.forEach((i, r) => rank[i] = r + 1);
  const find = (w) => { let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (list[m] < w) a = m + 1; else b = m; } const at = Math.min(a, list.length - 1); return { at, exact: list[at] === w }; };
  return { list, chance, rank, find };
}
export const lineAt = (i) => { const k = i % PAGE.n, c = Math.floor(k / PAGE.lines), r = k % PAGE.lines; return { x: PAGE.left + c * PAGE.col, y: PAGE.top + (r + .8) * PAGE.step, w: PAGE.col - .5, right: Math.floor(i / PAGE.n) % 2 === 1, page: Math.floor(i / PAGE.n) }; };
// one page, or a piece of it [x, y, w, h in centimetres], with k pixels in a centimetre
export function page(book, n, k, piece = [0, 0, PAGE.w, PAGE.h], bold = -1) {
  const [c, x] = paper(piece[2] * k, piece[3] * k), P = PAGE, right = n % 2 === 1; x.setTransform(k, 0, 0, k, -piece[0] * k, -piece[1] * k); x.textBaseline = 'alphabetic';
  const first = n * P.n, last = Math.min(first + P.n, book.list.length) - 1; const font = (b, s) => x.font = `${b ? 700 : 400} ${s}px ${FACE}`;
  if (last >= first) { font(1, .46); x.textAlign = right ? 'right' : 'left'; x.fillText(book.list[right ? last : first], right ? P.w - P.left : P.left, 1.55); }
  font(0, .25); x.textAlign = right ? 'left' : 'right'; x.fillText(String(n + 1), right ? P.left : P.w - P.left, 1.55); x.fillRect(P.left, 1.85, P.w - 2 * P.left, .024);
  x.globalAlpha = .5; for (let i = 1; i < 4; i++) x.fillRect(P.left + i * P.col - .255, P.top, .01, P.h - P.top - 1.4); x.globalAlpha = .95;
  for (let i = first; i <= last; i++) {
    const l = lineAt(i); if (l.x + l.w < piece[0] || l.x > piece[0] + piece[2] || l.y + .1 < piece[1] || l.y - .3 > piece[1] + piece[3]) continue;
    const b = i === bold || (i - first) % 96 % 6 === 0; font(b, .2); x.textAlign = 'left'; x.fillText(book.list[i], l.x, l.y); const a = l.x + x.measureText(book.list[i]).width + .07;
    font(i === bold, .2); x.textAlign = 'right'; const s = book.chance(i).toFixed(8).slice(1); x.fillText(s, l.x + l.w, l.y); const e = l.x + l.w - x.measureText(s).width - .06; x.globalAlpha = .7; for (let d = a; d < e; d += .07) x.fillRect(d, l.y - .02, .02, .02); x.globalAlpha = .95;
  }
  return c;
}
export function cover(word, w = 512, h = 684) {
  const [c, x] = paper(w, h), k = w / 21.4; let s = 7.9; x.textBaseline = 'alphabetic'; const set = () => { x.font = `700 ${s * k}px ${FACE}`; if ('letterSpacing' in x) x.letterSpacing = `${-.045 * s * k}px`; };
  set(); const t = x.measureText(word).width / k; if (t > 18.6) { s *= 18.6 / t; set(); } x.fillText(word, 1.25 * k, h - 2.1 * k); return c;
}
export function square(word, w = 512, h = 684) { const [c, x] = paper(w, h); let s = w * .3; x.font = `700 ${s}px ${FACE}`; const t = x.measureText(word).width; if (t > w * .84) s *= w * .84 / t; x.setTransform(1, 0, 0, h / w, 0, 0); x.font = `700 ${s}px ${FACE}`; x.fillText(word, w * .07, w * .91); return c; }
export function slip(cells, k = 80) {
  const [c, x] = paper(25.6 * k, 4.6 * k); x.setTransform(k, 0, 0, k, 0, 0); let at = 1.2;
  for (const [a, b] of cells) { x.font = `400 .98px ${FACE}`; const u = x.measureText(a).width; x.fillText(a, at, 1.95); x.font = `700 1.42px ${FACE}`; const v = x.measureText(b).width; x.fillText(b, at, 3.45); at += Math.max(u, v) + 1.35; }
  c.used = at - 1.35; return c;
}
