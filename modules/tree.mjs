// One binary tree over the words. Which words share a split, and whether it is cut across or down, is chosen once so that
// at the reference temperature every cell has nearly the shape of its word; afterwards only the positions of the cuts follow
// the masses. So the wall is continuous in the temperature and every area is exact.
import { suffix } from './maths.mjs';
export const WIDE = 1.2,
  TALL = 1 / 0.85;
const NEAR = 4600,
  BLOCK = 9; // the words that are fitted, and how many of them are arranged together
const SPAN = [
  [1, 1],
  [0.8, 0.2],
  [1.4, 0.5],
  [2, 0.5],
];
const MID = Math.log(WIDE / TALL) / 2,
  TOL = Math.log(WIDE * TALL) / 2;
/* The four saved words may stand in any order, so all 24 orders and all ways of cutting are tried. */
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
    out[n] = [x, y, w, h];
    return out;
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
  return out;
}
export const headCells = (t, S) => {
  const m = S[4],
    q = [0, 1, 2, 3].map((i) => S[i] - S[i + 1]);
  return lay(t.head, q, 0, 0, t.rootDown ? 1 : 1 - m, t.rootDown ? 1 - m : 1, []);
};
/** Cost of a word whose cell has log(aspect) la and whose own is lt: a little for any stretch, a lot beyond what is allowed. */
const cost = (la, lt) => {
  const x = Math.abs(la - lt - MID),
    o = x > TOL ? x - TOL : 0;
  return 0.12 * x * x + o * o + 0.35 * o;
};
/** refs: [[temperature, weight], ...]; the first is the reference. */
export function buildTree(
  wall,
  aspect,
  rootDown,
  K = 4,
  refs = [
    [1, 1],
    [1.6, 0.08],
  ],
) {
  const n = wall.V,
    N = Math.min(NEAR, n),
    P = refs.map(([T]) => suffix(wall.z, T, new Float64Array(n + 1))),
    W = refs.map((r) => r[1]),
    A = P[0],
    B = P[P.length - 1],
    two = P.length > 1;
  const L = new Int32Array(n).fill(-1),
    R = new Int32Array(n).fill(-1),
    down = new Uint8Array(n),
    ord = new Uint32Array(n);
  for (let i = 0; i < n; i++) ord[i] = i;
  let seed = 7;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  /* One block: a slicing arrangement of words i..j in a box, improved by small random changes. Nodes 0..m-1 are words. */
  const ca = new Int32Array(2 * BLOCK),
    cb = new Int32Array(2 * BLOCK),
    dn = new Uint8Array(2 * BLOCK),
    m0 = new Float64Array(2 * BLOCK),
    m1 = new Float64Array(2 * BLOCK),
    lt = new Float64Array(BLOCK),
    wt = new Float64Array(BLOCK);
  function block(i, j, a0, a1) {
    const m = j - i;
    if (m < 2) return;
    for (let k = 0; k < m; k++) {
      const r = i + k;
      m0[k] = A[r] - A[r + 1];
      m1[k] = B[r] - B[r + 1];
      lt[k] = Math.log(wall.aspect(r));
      wt[k] = Math.sqrt(m0[k]);
    }
    const sum = (x) => {
      const a = ca[x],
        b = cb[x];
      if (a >= m) sum(a);
      if (b >= m) sum(b);
      m0[x] = m0[a] + m0[b];
      m1[x] = m1[a] + m1[b];
    };
    const walk = (x, l0, l1) => {
      if (x < m) return wt[x] * (W[0] * cost(l0, lt[x]) + (two ? W[1] * cost(l1, lt[x]) : 0));
      const a = ca[x],
        b = cb[x],
        f = Math.log(m0[a] / m0[x]),
        g = Math.log(m0[b] / m0[x]),
        p = two ? Math.log(m1[a] / m1[x]) : 0,
        q = two ? Math.log(m1[b] / m1[x]) : 0;
      return dn[x] ? walk(a, l0 - f, l1 - p) + walk(b, l0 - g, l1 - q) : walk(a, l0 + f, l1 + p) + walk(b, l0 + g, l1 + q);
    };
    const root = 2 * m - 2,
      l0 = Math.log(a0),
      l1 = Math.log(a1);
    let bestC = Infinity,
      best = null;
    const tries = i < 60 ? 6 : i < 700 ? 3 : 2,
      steps = i < 60 ? 2600 : i < 700 ? 900 : 420;
    for (let u = 0; u < tries; u++) {
      // start: a balanced tree, cut by the shape of its box
      let next = m;
      const start = (p, q, a) => {
        if (q - p === 1) return p;
        const k = (p + q) >> 1,
          id = next++,
          d = a < 2.2 ? 1 : 0,
          f = (k - p) / (q - p);
        dn[id] = d;
        const c = start(p, k, d ? a / f : a * f),
          e = start(k, q, d ? a / (1 - f) : a * (1 - f));
        ca[id] = c;
        cb[id] = e;
        return id;
      };
      // the root is made first here, so number it from the top
      const top = start(0, m, a0 * (0.6 + 0.8 * rnd()));
      let rt = top;
      sum(rt);
      let cur = walk(rt, l0, l1),
        T = cur * 0.12 + 1e-9;
      const cool = Math.pow(0.004, 1 / steps);
      if (cur < bestC) {
        bestC = cur;
        best = [rt, ca.slice(), cb.slice(), dn.slice()];
      }
      for (let s = 0; s < steps; s++, T *= cool) {
        const r = rnd(),
          x = m + ((rnd() * (m - 1)) | 0);
        let undo;
        if (r < 0.3) {
          dn[x] ^= 1;
          undo = () => {
            dn[x] ^= 1;
          };
        } else if (r < 0.75) {
          // two words change places
          const p = (rnd() * m) | 0;
          let q = (rnd() * (m - 1)) | 0;
          if (q >= p) q++;
          const swap = () => {
            for (let y = m; y < 2 * m - 1; y++) {
              const a = ca[y],
                b = cb[y];
              ca[y] = a === p ? q : a === q ? p : a;
              cb[y] = b === p ? q : b === q ? p : b;
            }
          };
          swap();
          undo = swap;
        } else {
          // (a,(b,c)) becomes ((a,b),c) and its mirrors
          const right = rnd() < 0.5,
            y = right ? cb[x] : ca[x];
          if (y < m) continue;
          const a = ca[x],
            b = cb[x],
            c = ca[y],
            e = cb[y],
            dx = dn[x],
            dy = dn[y];
          if (right) {
            ca[y] = a;
            cb[y] = c;
            ca[x] = y;
            cb[x] = e;
          } else {
            ca[y] = e;
            cb[y] = b;
            ca[x] = c;
            cb[x] = y;
          }
          if (rnd() < 0.5) {
            dn[x] = dy;
            dn[y] = dx;
          }
          undo = () => {
            ca[x] = a;
            cb[x] = b;
            ca[y] = c;
            cb[y] = e;
            dn[x] = dx;
            dn[y] = dy;
          };
        }
        sum(rt);
        const c = walk(rt, l0, l1);
        if (c < cur || rnd() < Math.exp((cur - c) / T)) {
          cur = c;
          if (c < bestC) {
            bestC = c;
            best = [rt, ca.slice(), cb.slice(), dn.slice()];
          }
        } else undo();
      }
    }
    const [rt, a, b, d] = best,
      size = (x) => (x < m ? 1 : size(a[x]) + size(b[x]));
    const put = (x, p) => {
      if (x < m) {
        ord[p] = i + x;
        return -1;
      }
      const k = p + size(a[x]);
      down[k] = d[x];
      L[k] = put(a[x], p);
      R[k] = put(b[x], k);
      return k;
    };
    return put(rt, i);
  }
  /* Larger ranges of like size: halves, each cut across its longer side. */
  function grow(i, j, a0, a1) {
    const m = j - i;
    if (m < 2) return -1;
    if (j <= N && m <= BLOCK) return block(i, j, a0, a1);
    let k, d;
    if (m === 2) {
      k = i + 1;
      const p = (A[i] - A[k]) / (A[i] - A[j]),
        x = Math.log(wall.aspect(i)),
        y = Math.log(wall.aspect(k)),
        l = Math.log(a0);
      d = cost(l - Math.log(p), x) + cost(l - Math.log(1 - p), y) < cost(l + Math.log(p), x) + cost(l + Math.log(1 - p), y) ? 1 : 0;
    } else if (j <= N && m < 5 * BLOCK) {
      k = i + (m > 2 * BLOCK ? Math.round(m / 2 / BLOCK) * BLOCK : m >> 1);
    } else {
      let lo = i + 1,
        hi = j - 1;
      const t = (B[i] + B[j]) / 2;
      while (lo < hi) {
        const c = (lo + hi) >> 1;
        B[c] > t ? (lo = c + 1) : (hi = c);
      }
      k = lo;
    }
    const f0 = (A[i] - A[k]) / (A[i] - A[j]),
      f1 = (B[i] - B[k]) / (B[i] - B[j]);
    if (m > 2) {
      const g = (f0 + f1) / 2,
        aim = m > 4 * BLOCK ? 0.5 : 0.9,
        o = (x, q) => {
          x = Math.log(x * q) - aim;
          return x * x;
        },
        e = (q) =>
          W[0] * o(a0, q ? 1 / f0 : f0) * g +
          W[0] * o(a0, q ? 1 / (1 - f0) : 1 - f0) * (1 - g) +
          (two ? W[1] * (o(a1, q ? 1 / f1 : f1) * g + o(a1, q ? 1 / (1 - f1) : 1 - f1) * (1 - g)) : 0);
      d = e(1) < e(0) ? 1 : 0;
    }
    down[k] = d;
    if (d) {
      L[k] = grow(i, k, a0 / f0, a1 / f1);
      R[k] = grow(k, j, a0 / (1 - f0), a1 / (1 - f1));
    } else {
      L[k] = grow(i, k, a0 * f0, a1 * f1);
      R[k] = grow(k, j, a0 * (1 - f0), a1 * (1 - f1));
    }
    return k;
  }
  /* The whole: the ranks in some forty stretches, arranged (in order) so that every stretch keeps a good box at all temperatures. */
  function whole() {
    const B0 = [K];
    while (B0.at(-1) < n) {
      const a = B0.at(-1);
      let b = a < N ? Math.max(a + BLOCK, Math.round(a * 1.32)) : Math.round(a * 1.45);
      if (a < N && b > N * 0.85) b = N;
      if (b > n * 0.8) b = n;
      B0.push(b);
    }
    const m = B0.length - 1,
      V = 2 * m - 1,
      Ts = SPAN.map(([T]) => suffix(wall.z, T, new Float64Array(n + 1))),
      q = Ts.length,
      M = new Float64Array(V * q),
      lt = new Float64Array(m),
      wt = new Float64Array(m * q);
    for (let c = 0; c < m; c++) {
      const a = B0[c],
        b = B0[c + 1];
      lt[c] = b - a > 4 * BLOCK ? 0.5 : 0.75;
      for (let t = 0; t < q; t++) {
        M[c * q + t] = Math.log(Ts[t][a] - Ts[t][b]);
        wt[c * q + t] = SPAN[t][1] * Math.sqrt(Ts[t][a] - Ts[t][b]) * (a < N ? 1 : b === n ? 4 : 1.4);
      }
    }
    const ca = new Int32Array(V),
      cb = new Int32Array(V),
      dn = new Uint8Array(V),
      l = new Float64Array(V * q);
    let next = m;
    const start = (a, b, d) => {
        if (b - a === 1) return a;
        const x = next++,
          k = Math.min(b - 1, Math.max(a + 1, Math.round(a + (b - a) * (0.15 + 0.7 * rnd()))));
        dn[x] = d;
        ca[x] = start(a, k, 1 - d);
        cb[x] = start(k, b, 1 - d);
        return x;
      },
      root = start(0, m, aspect < 1.4 ? 1 : 0);
    const sum = (x) => {
      const a = ca[x],
        b = cb[x];
      if (a >= m) sum(a);
      if (b >= m) sum(b);
      for (let t = 0; t < q; t++) {
        const u = M[a * q + t],
          v = M[b * q + t],
          h = u > v ? u : v;
        M[x * q + t] = h + Math.log1p(Math.exp((u > v ? v : u) - h));
      }
    };
    const walk = (x) => {
      let s = 0;
      if (x < m) {
        for (let t = 0; t < q; t++) {
          const o = Math.abs(l[x * q + t] - lt[x]),
            e = o > 0.55 ? o - 0.55 : 0;
          s += wt[x * q + t] * (0.15 * o * o + e * e);
        }
        return s;
      }
      const a = ca[x],
        b = cb[x],
        g = dn[x] ? -1 : 1;
      for (let t = 0; t < q; t++) {
        const y = l[x * q + t],
          z = M[x * q + t];
        l[a * q + t] = y + g * (M[a * q + t] - z);
        l[b * q + t] = y + g * (M[b * q + t] - z);
      }
      return walk(a) + walk(b);
    };
    for (let t = 0; t < q; t++) {
      const r = Ts[t][K];
      l[root * q + t] = Math.log(rootDown ? aspect / r : aspect * r);
    }
    const steps = 9000;
    let bestC = Infinity,
      best;
    for (let u = 0; u < 7; u++) {
      next = m;
      start(0, m, u & 1);
      sum(root);
      let cur = walk(root),
        T = cur * 0.012;
      const cool = Math.pow(2e-3, 1 / steps);
      for (let s = 0; s < steps; s++, T *= cool) {
        const x = m + ((rnd() * (m - 1)) | 0);
        let undo;
        if (rnd() < 0.35) {
          dn[x] ^= 1;
          undo = () => {
            dn[x] ^= 1;
          };
        } else {
          const right = rnd() < 0.5,
            y = right ? cb[x] : ca[x];
          if (y < m) continue;
          const a = ca[x],
            b = cb[x],
            c = ca[y],
            e = cb[y],
            dx = dn[x],
            dy = dn[y];
          if (right) {
            ca[y] = a;
            cb[y] = c;
            ca[x] = y;
            cb[x] = e;
          } else {
            ca[y] = e;
            cb[y] = b;
            ca[x] = c;
            cb[x] = y;
          }
          if (rnd() < 0.5) {
            dn[x] = dy;
            dn[y] = dx;
          }
          undo = () => {
            ca[x] = a;
            cb[x] = b;
            ca[y] = c;
            cb[y] = e;
            dn[x] = dx;
            dn[y] = dy;
          };
        }
        sum(root);
        const c = walk(root);
        if (c < cur || rnd() < Math.exp((cur - c) / T)) {
          cur = c;
          if (c < bestC) {
            bestC = c;
            best = [ca.slice(), cb.slice(), dn.slice()];
          }
        } else undo();
      }
    }
    const [a, b, d] = best,
      first = (x) => (x < m ? x : first(a[x]));
    const put = (x, i, j, a0, a1) => {
      if (x < m) return grow(i, j, a0, a1);
      const k = B0[first(b[x])],
        f0 = (A[i] - A[k]) / (A[i] - A[j]),
        f1 = (B[i] - B[k]) / (B[i] - B[j]);
      down[k] = d[x];
      if (d[x]) {
        L[k] = put(a[x], i, k, a0 / f0, a1 / f1);
        R[k] = put(b[x], k, j, a0 / (1 - f0), a1 / (1 - f1));
      } else {
        L[k] = put(a[x], i, k, a0 * f0, a1 * f1);
        R[k] = put(b[x], k, j, a0 * (1 - f0), a1 * (1 - f1));
      }
      return k;
    };
    return put(root, K, n, sh(A), sh(B));
  }
  down[K] = rootDown ? 1 : 0;
  const sh = (p) => (rootDown ? aspect / p[K] : aspect * p[K]);
  R[K] = whole();
  /* Words of nearly the same size change places where both then fit better. */
  {
    const c0 = new Float64Array(N),
      c1 = new Float64Array(N),
      nat = new Float64Array(N);
    for (let i = 0; i < N; i++) nat[i] = Math.log(wall.aspect(i));
    P.forEach((p, q) => {
      const Q = p.slice();
      for (let i = N - 1; i >= K; i--) Q[i] = Q[i + 1] + (p[ord[i]] - p[ord[i] + 1]);
      const o = q ? c1 : c0;
      (function go(k, i, j, l) {
        if (i >= N) return;
        if (j - i === 1) {
          o[i] = l;
          return;
        }
        const f = Math.log((Q[i] - Q[k]) / (Q[i] - Q[j])),
          g = Math.log((Q[k] - Q[j]) / (Q[i] - Q[j]));
        if (down[k]) {
          go(L[k], i, k, l - f);
          go(R[k], k, j, l - g);
        } else {
          go(L[k], i, k, l + f);
          go(R[k], k, j, l + g);
        }
      })(R[K], K, n, Math.log(q ? sh(B) : sh(A)));
    });
    const at = new Uint32Array(N);
    for (let i = K; i < N; i++) at[ord[i]] = i;
    const full = (p, r) => W[0] * cost(c0[p], nat[r]) + (two ? W[1] * cost(c1[p], nat[r]) : 0);
    for (let pass = 0; pass < 8; pass++)
      for (let r = K + 2; r < N; r++)
        for (let u = 0; u < 5; u++) {
          const q = r + 1 + ((rnd() * Math.min(400, 4 + r * 0.12)) | 0);
          if (q >= N) continue;
          const x = at[r],
            y = at[q];
          if (A[r] - A[r + 1] > 1.25 * (A[q] - A[q + 1])) continue;
          if (full(x, q) + full(y, r) < full(x, r) + full(y, q)) {
            ord[x] = q;
            ord[y] = r;
            at[q] = x;
            at[r] = y;
          }
        }
  }
  let head,
    low = Infinity;
  const la = [0, 1, 2, 3].map((i) => Math.log(wall.aspect(i)));
  for (const s of SHAPES) {
    let c = 0;
    P.forEach((p, t) => {
      const h = 1 - p[K];
      lay(
        s,
        [0, 1, 2, 3].map((i) => p[i] - p[i + 1]),
        0,
        0,
        rootDown ? 1 : h,
        rootDown ? h : 1,
        [],
      ).forEach(([, , w, z], i) => (c += W[t] * (w * z) ** 0.6 * cost(Math.log((aspect * w) / z), la[i])));
    });
    if (c < low) {
      low = c;
      head = s;
    }
  }
  const inv = new Uint32Array(N);
  for (let i = 0; i < N; i++) inv[ord[i]] = i;
  return { root: K, L, R, down, n, head, rootDown, K, N, ord, inv, sums: new Float64Array(n + 1), of: null, at: 0 };
}
/** Suffix sums in the order of the tree. b.S holds them by rank at temperature T; only the fitted words stand in another order. */
export function sums(t, S, T) {
  if (t.of === S && t.at === T) return t.sums;
  const Q = t.sums,
    N = t.N;
  t.of = S;
  t.at = T;
  Q.set(S);
  for (let i = N - 1; i >= t.K; i--) Q[i] = Q[i + 1] + (S[t.ord[i]] - S[t.ord[i] + 1]);
  return Q;
}
const place = (t, r) => (r < t.N ? t.inv[r] : r);
/** Cell of rank r, in the unit square. Q = sums(...). */
export function cellOf(t, Q, r) {
  if (r < t.K) return headCells(t, Q)[r];
  r = place(t, r);
  let i = 0,
    j = t.n,
    k = t.root,
    x = 0,
    y = 0,
    w = 1,
    h = 1;
  while (k >= 0 && j - i > 1) {
    const f = (Q[i] - Q[k]) / (Q[i] - Q[j]);
    if (t.down[k]) {
      if (r < k) {
        h *= f;
      } else {
        y += h * f;
        h *= 1 - f;
      }
    } else if (r < k) w *= f;
    else {
      x += w * f;
      w *= 1 - f;
    }
    if (r < k) {
      j = k;
      k = t.L[k];
    } else {
      i = k;
      k = t.R[k];
    }
  }
  return [x, y, w, h];
}
/** Cells of the ranks K..m-1, four numbers each. */
export function firstCells(t, Q, m, out) {
  (function go(k, i, j, x, y, w, h) {
    if (j - i === 1) {
      const r = t.ord[i];
      if (r < m) {
        out[r * 4] = x;
        out[r * 4 + 1] = y;
        out[r * 4 + 2] = w;
        out[r * 4 + 3] = h;
      }
      return;
    }
    if (i >= t.N) return;
    const f = (Q[i] - Q[k]) / (Q[i] - Q[j]);
    if (t.down[k]) {
      go(t.L[k], i, k, x, y, w, h * f);
      go(t.R[k], k, j, x, y + h * f, w, h * (1 - f));
    } else {
      go(t.L[k], i, k, x, y, w * f, h);
      go(t.R[k], k, j, x + w * f, y, w * (1 - f), h);
    }
  })(t.R[t.K], t.K, t.n, t.rootDown ? 0 : 1 - Q[t.K], t.rootDown ? 1 - Q[t.K] : 0, t.rootDown ? 1 : Q[t.K], t.rootDown ? Q[t.K] : 1);
  return out;
}
export function rankAt(t, Q, u, v) {
  let i = 0,
    j = t.n,
    k = t.root;
  if ((t.rootDown ? v : u) < 1 - Q[t.K])
    return Math.max(
      0,
      headCells(t, Q).findIndex(([x, y, w, h]) => u >= x && u <= x + w && v >= y && v <= y + h),
    );
  while (k >= 0 && j - i > 1) {
    const f = (Q[i] - Q[k]) / (Q[i] - Q[j]);
    let first;
    if (t.down[k]) {
      first = v < f;
      v = first ? v / f : (v - f) / (1 - f);
    } else {
      first = u < f;
      u = first ? u / f : (u - f) / (1 - f);
    }
    if (first) {
      j = k;
      k = t.L[k];
    } else {
      i = k;
      k = t.R[k];
    }
  }
  return t.ord[i];
}
