// Sets one gap as a small page: the four kept words above, all others below in lines, largest first, then what is too fine to set.
// Which words share a line is chosen once, so that every cell has nearly the shape of its word; afterwards only the
// borders follow the shares. So every area is exact at every temperature.
export const WIDE = 1.2,
  TALL = 1 / 0.85;
const MID = Math.log(WIDE / TALL) / 2,
  TOL = Math.log(WIDE * TALL) / 2;
/** Cost of a word whose cell has log(aspect) la and whose own is lt: a little for any stretch, a lot beyond what is allowed. */
const cost = (la, lt) => {
  const x = Math.abs(la - lt - MID),
    o = x > TOL ? x - TOL : 0;
  return 0.12 * x * x + o * o + 0.35 * o;
};
/* The four kept words may stand in any order, so all 24 orders and all ways of cutting are tried. */
const SHAPES = [];
{
  const cut = (l) =>
    l.length === 1
      ? [l[0]]
      : l.slice(1).flatMap((_, k) =>
          cut(l.slice(0, k + 1)).flatMap((a) =>
            cut(l.slice(k + 1)).flatMap((b) => [
              [a, b, 0],
              [a, b, 1],
            ]),
          ),
        );
  const perm = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perm([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])));
  for (const o of perm([0, 1, 2, 3])) SHAPES.push(...cut(o));
}
const mass = (n, q) => (typeof n === 'number' ? q[n] : mass(n[0], q) + mass(n[1], q));
function lay(n, q, x, y, w, h, out) {
  if (typeof n === 'number') {
    out[4 * n] = x;
    out[4 * n + 1] = y;
    out[4 * n + 2] = w;
    out[4 * n + 3] = h;
    return;
  }
  const a = mass(n[0], q),
    f = a / (a + mass(n[1], q));
  if (n[2]) {
    lay(n[0], q, x, y, w, h * f, out);
    lay(n[1], q, x, y + h * f, w, h * (1 - f), out);
  } else {
    lay(n[0], q, x, y, w * f, h, out);
    lay(n[1], q, x + w * f, y, w * (1 - f), h, out);
  }
}
/** p: the shares of the words, the four kept ones first, and last the share of all that is too fine; aspects: width by height of each word. */
export function plan(p, aspects) {
  const la = aspects.map(Math.log),
    n = aspects.length,
    c = new Float64Array(16);
  let head,
    low = Infinity;
  const h = p[0] + p[1] + p[2] + p[3];
  for (const s of SHAPES) {
    lay(s, p, 0, 0, 1, h, c);
    let v = 0;
    for (let i = 0; i < 4 && v < low; i++) v += p[i] ** 0.6 * cost(Math.log(c[4 * i + 2] / c[4 * i + 3]), la[i]);
    if (v < low) {
      low = v;
      head = s;
    }
  }
  // lines: the best place for every break
  const best = new Float64Array(n + 1).fill(Infinity),
    from = new Int32Array(n + 1);
  best[4] = 0;
  for (let j = 5; j <= n; j++) {
    let m = 0;
    for (let i = j - 1; i >= 4; i--) {
      m += p[i];
      let v = best[i];
      for (let k = i; k < j && v < best[j]; k++) v += Math.sqrt(p[k]) * cost(Math.log(p[k] / m / m), la[k]);
      if (v < best[j]) {
        best[j] = v;
        from[j] = i;
      }
    }
  }
  const ends = [];
  for (let j = n; j > 4; j = from[j]) ends.unshift(j);
  return { head, ends };
}
/** The cells x, y, w, h in the unit square, for the same shares or others; the last cell is all that is too fine. */
export function cells({ head, ends }, p, out) {
  let y = p[0] + p[1] + p[2] + p[3],
    i = 4;
  lay(head, p, 0, 0, 1, y, out);
  for (const j of ends) {
    let m = 0,
      x = 0;
    for (let k = i; k < j; k++) m += p[k];
    for (; i < j; i++) {
      out[4 * i] = x;
      out[4 * i + 1] = y;
      x += out[4 * i + 2] = p[i] / m;
      out[4 * i + 3] = m;
    }
    y += m;
  }
  out[4 * i] = 0;
  out[4 * i + 1] = y;
  out[4 * i + 2] = 1;
  out[4 * i + 3] = p[i];
  return out;
}
/** Only the four words, in a block of a given size. */
export function block(head, p, w, h, out) {
  const four = p[0] + p[1] + p[2] + p[3];
  lay(head, [0, 1, 2, 3].map((k) => p[k] / four), 0, 0, w, h, out);
  return out;
}
