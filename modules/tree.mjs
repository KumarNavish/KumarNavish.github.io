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

/* ---------- the same as a page that grows from its corner ----------
 * The four kept words fill a block in the upper left corner; all others lie around it in rows below and columns to the right,
 * the smaller the further out, and along the two outer edges what is too fine to set. When the shares change, only borders move:
 * every area is exact at every moment. */
/** p: shares, the four kept ones first, the last one for all that is too fine; aspects of the words; all the shares for which the page must look right. */
export function around(ps, aspects) {
  const n = aspects.length,
    p = ps[0],
    four = p[0] + p[1] + p[2] + p[3],
    { head } = plan([...p.slice(0, 4)].map((v) => v / four).concat(0), aspects.slice(0, 4)),
    out = new Float64Array(4 * (n + 2));
  let best,
    low = Infinity;
  for (const first of [0, 1])
    for (const wish of [0.5, 0.7, 0.85, 1, 1.2, 1.5, 2]) {
      // from the block outwards: as many words into each row or column as suit them
      const rows = [];
      let a = Math.sqrt(four),
        b = a,
        i = 4,
        down = first;
      while (i < n) {
        const long = down ? a : b;
        let k = 0,
          sum = 0,
          pick = 1,
          least = Infinity;
        for (; i + k < n && k < 24; ) {
          sum += p[i + k++];
          const thick = sum / long;
          let v = 0;
          for (let j = i; j < i + k; j++) v += Math.abs(Math.log((down ? p[j] / thick / thick : (thick * thick) / p[j]) / aspects[j] / (down ? wish : 1 / wish)));
          if (v / k < least) {
            least = v / k;
            pick = k;
          }
        }
        sum = 0;
        for (let j = i; j < i + pick; j++) sum += p[j];
        down ? (b += sum / a) : (a += sum / b);
        rows.push([down, i, (i += pick)]);
        down = 1 - down;
      }
      let v = 0;
      for (const q of ps) {
        spread({ head, rows }, q, out);
        for (let j = 4; j < n; j++) v += Math.sqrt(q[j]) * Math.max(0, Math.abs(Math.log(out[4 * j + 2] / out[4 * j + 3] / aspects[j])) - 0.1);
        v += 0.5 * Math.abs(Math.log(out[4 * n + 6] / out[4 * n + 7]));
      }
      if (v < low) {
        low = v;
        best = { head, rows };
      }
    }
  return best;
}
/** The cells x, y, w, h of the words in the unit square; then the square inside the finest ones, and the block of the four words. */
export function spread({ head, rows }, p, out) {
  const n = p.length - 1;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += p[i];
  let a = Math.sqrt(sum),
    b = a;
  out.set([0, 0, a, a], 4 * n);
  for (let k = rows.length - 1; k >= 0; k--) {
    const [down, i, j] = rows[k];
    let s = 0,
      at = 0;
    for (let m = i; m < j; m++) s += p[m];
    const thick = s / (down ? a : b);
    down ? (b -= thick) : (a -= thick);
    for (let m = i; m < j; m++) {
      const long = p[m] / thick;
      down ? out.set([at, b, long, thick], 4 * m) : out.set([a, at, thick, long], 4 * m);
      at += long;
    }
  }
  out.set([0, 0, a, b], 4 * n + 4);
  const four = p[0] + p[1] + p[2] + p[3];
  lay(head, p.subarray(0, 4).map((v) => v / four), 0, 0, a, b, out);
  return out;
}
/** Only the four words, in a block of a given size. */
export function block(head, p, w, h, out) {
  const four = p[0] + p[1] + p[2] + p[3];
  lay(head, [0, 1, 2, 3].map((k) => p[k] / four), 0, 0, w, h, out);
  return out;
}
