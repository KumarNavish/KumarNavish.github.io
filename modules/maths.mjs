// The mathematics of the word wall: shares at a temperature, the saved record, and what that record still allows. Sums are kept as logarithms.
export const K = 4;
const EPS = 1e-323,
  lae = (a, b) => {
    if (a === -Infinity) return b;
    if (b === -Infinity) return a;
    const m = Math.max(a, b);
    return m + Math.log1p(Math.exp(Math.min(a, b) - m));
  };
export const sigmoid = (x) => (x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x)));
export function capPowsum(lm, lh, d, a) {
  const r = lm - lh;
  if (r < 0) return a * lm;
  const ratio = Math.min(Math.exp(Math.min(r, Math.log(d) + 1e-12)), d),
    b = Math.floor(ratio);
  if (b <= 0) return a * lm;
  if (b >= d) return Math.log(d) + a * lh;
  const rem = Math.max(ratio - b, 0);
  return lae(Math.log(b) + a * lh, rem > 0 ? a * (lh + Math.log(Math.max(rem, EPS))) : -Infinity);
}
export function oneBounds(lm, lh, d, a) {
  if (a === 1) return [lm, lm];
  const u = (1 - a) * Math.log(d) + a * lm,
    c = capPowsum(lm, lh, d, a);
  return [Math.min(u, c), Math.max(u, c)];
}
export function twoBounds(lm1, lm2, lh, d, a) {
  if (a === 1) return [lm1, lm1];
  if (a === 2) return [lm2, lm2];
  const holder = (2 - a) * lm1 + (a - 1) * lm2,
    ld = Math.log(d);
  const s1 = Math.min(Math.exp(Math.min(lm1 - lh, ld)), d),
    max = Math.max(s1, 0),
    min = (s1 * s1) / d;
  let s2 = s1 > 0 ? Math.exp(Math.min(lm2 - 2 * lh, Math.log(Math.max(max, EPS)))) : 0;
  s2 = Math.min(Math.max(s2, min), max);
  const nx = Math.max(s1 - s2, 0),
    dx = Math.max(d - s1, 0);
  let x;
  if (dx <= 1e-14 * d) x = ld + a * lh;
  else if (nx <= 1e-14 * Math.max(s1, 1e-300)) x = Math.log(Math.max(s1, EPS)) + a * lh;
  else {
    const gap = Math.max(dx - nx, EPS),
      xs = Math.min(Math.max(nx / dx, 0), 1),
      cs = Math.max(d * s2 - s1 * s1, 0);
    x =
      lae(
        xs > 0 ? 2 * Math.log(dx) - Math.log(gap) + a * Math.log(Math.max(xs, EPS)) : -Infinity,
        cs > 0 ? Math.log(Math.max(cs, EPS)) - Math.log(gap) : -Infinity,
      ) +
      a * lh;
  }
  return [Math.min(x, holder), Math.max(x, holder)];
}
/** The saved record: four shares and the rest share at temperature 2 (and, if asked, the rest share at temperature 1). */
export const record = (p, m2, m1) => ({ p, m2, m1, h: Math.min(...p) });
export function shareBounds(rec, d, T, two) {
  const a = 2 / T,
    S = Math.log(rec.p.reduce((s, p) => s + p ** a, 0)),
    lh = Math.log(rec.h),
    lm = Math.log(rec.m2);
  const S2 = rec.p.reduce((s, p) => s + p * p, 0);
  const [l, u] = two ? twoBounds(lm, Math.log((S2 * rec.m1) / (1 - rec.m1)), lh, d, a) : oneBounds(lm, lh, d, a);
  return [sigmoid(l - S), sigmoid(u - S)];
}
/** Suffix sums of p_T over the ranks: S[i] = share of ranks i and beyond. Small shares are added first, so they keep their digits. */
export function suffix(z, T, out) {
  let s = 0;
  const n = z.length,
    z0 = z[0];
  let last = NaN,
    e = 0;
  out[n] = 0;
  for (let i = n - 1; i >= 0; i--) {
    const v = z[i];
    if (v !== last) {
      last = v;
      e = Math.exp((v - z0) / T);
    }
    s += e;
    out[i] = s;
  }
  const k = 1 / s;
  for (let i = 0; i <= n; i++) out[i] *= k;
  return out;
}
export function decode(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, false) !== 0x57574231) throw Error('not a file of scores');
  const V = dv.getUint32(4, true),
    N = dv.getUint32(8, true),
    vals = new Float32Array(buf.slice(12, 12 + 4 * N)),
    code = new Uint16Array(buf.slice(12 + 4 * N, 12 + 4 * N + 2 * V));
  const at = new Uint32Array(N + 1);
  for (let i = 0; i < V; i++) at[code[i] + 1]++;
  for (let i = 0; i < N; i++) at[i + 1] += at[i];
  const ids = new Uint32Array(V),
    z = new Float64Array(V),
    rank = new Uint32Array(V);
  for (let i = 0; i < V; i++) {
    const r = at[code[i]]++;
    ids[r] = i;
    z[r] = vals[code[i]];
    rank[i] = r;
  }
  return { V, ids, z, rank };
}

/** The same from the distinct scores, falling, and how often each occurs. Which entry has which rank is not known then. */
export function ranked(values, counts) {
  const V = counts.reduce((a, b) => a + b, 0),
    z = new Float64Array(V);
  let i = 0;
  values.forEach((v, k) => {
    z.fill(v, i, i + counts[k]);
    i += counts[k];
  });
  return { V, z };
}
