/* The mathematics of the five published papers, without anything of the page. */
/* ---------- square-root variational Newton, Algorithm 1: Bayesian logistic regression, Gaussian belief N(m, C C') over (a, b, offset) ---------- */
// Nodes and weights for averages over a standard normal, from the Hermite recurrence (Newton's method).
export function hermite(n) {
  const x = [],
    w = [],
    m = (n + 1) >> 1;
  let z = 0;
  for (let i = 0; i < m; i++) {
    z =
      i === 0
        ? Math.sqrt(2 * n + 1) - 1.85575 * (2 * n + 1) ** (-1 / 6)
        : i === 1
          ? z - (1.14 * n ** 0.426) / z
          : i === 2
            ? 1.86 * z - 0.86 * x[0]
            : i === 3
              ? 1.91 * z - 0.91 * x[1]
              : 2 * z - x[i - 2];
    let d = 1;
    for (let k = 0; k < 60; k++) {
      let a = Math.PI ** -0.25,
        b = 0;
      for (let j = 0; j < n; j++) {
        const c = b;
        b = a;
        a = z * Math.sqrt(2 / (j + 1)) * b - Math.sqrt(j / (j + 1)) * c;
      }
      d = Math.sqrt(2 * n) * b;
      const s = a / d;
      z -= s;
      if (Math.abs(s) < 1e-15) break;
    }
    x[i] = z;
    x[n - 1 - i] = -z;
    w[i] = w[n - 1 - i] = 2 / (d * d);
  }
  return { x: x.map((v) => v * Math.SQRT2), w: w.map((v) => v / Math.sqrt(Math.PI)) };
}
const GH = hermite(24),
  sig = (t) => 1 / (1 + Math.exp(-t)),
  softplus = (t) => (t > 0 ? t + Math.log1p(Math.exp(-t)) : Math.log1p(Math.exp(t)));
/** X: rows [x1,x2,1]; y: 0 or 1; beta: weight of the prior. C is lower triangular, stored [c00,c10,c11,c20,c21,c22]. */
export class Belief {
  constructor(X, y, beta, m, c0) {
    Object.assign(this, { X, y, beta, m: [...m], C: [c0, 0, c0, 0, 0, c0], t: 0 });
    this.g = [0, 0, 0];
    this.H = [0, 0, 0, 0, 0, 0];
  }
  /** Expected gradient and Hessian of the loss under the belief, and the expected loss itself. */
  expect(full) {
    const { X, y, m, C, beta } = this,
      g = [beta * m[0], beta * m[1], beta * m[2]],
      H = [beta, 0, beta, 0, 0, beta];
    let L = 0;
    for (let i = 0; i < X.length; i++) {
      const [a, b, c] = X[i],
        mu = a * m[0] + b * m[1] + c * m[2],
        u = a * C[0] + b * C[1] + c * C[3],
        v = b * C[2] + c * C[4],
        w = c * C[5],
        s = Math.sqrt(u * u + v * v + w * w);
      let p = 0,
        q = 0,
        l = 0;
      for (let k = 0; k < GH.x.length; k++) {
        const z = mu + s * GH.x[k],
          e = sig(z);
        p += GH.w[k] * e;
        q += GH.w[k] * e * (1 - e);
        if (full) l += GH.w[k] * (softplus(z) - y[i] * z);
      }
      p -= y[i];
      g[0] += p * a;
      g[1] += p * b;
      g[2] += p * c;
      H[0] += q * a * a;
      H[1] += q * b * a;
      H[2] += q * b * b;
      H[3] += q * c * a;
      H[4] += q * c * b;
      H[5] += q * c * c;
      L += l;
    }
    this.g = g;
    this.H = H;
    if (full)
      this.L = L + (beta / 2) * (m[0] ** 2 + m[1] ** 2 + m[2] ** 2 + C.reduce((s, v) => s + v * v, 0)) - Math.log(C[0] * C[2] * C[5]);
    return this;
  }
  /** One step: C <- C - rho C tril[C'HC - I], m <- m - rho C C' g. tril halves the diagonal. */
  step(rho) {
    this.expect();
    const { m, C, g, H } = this,
      F = [
        [C[0], 0, 0],
        [C[1], C[2], 0],
        [C[3], C[4], C[5]],
      ],
      S = [
        [H[0], H[1], H[3]],
        [H[1], H[2], H[4]],
        [H[3], H[4], H[5]],
      ],
      K = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j <= i; j++) {
        let s = 0;
        for (let a = i; a < 3; a++) for (let b = j; b < 3; b++) s += F[a][i] * S[a][b] * F[b][j];
        K[i][j] = i === j ? (s - 1) / 2 : s;
      }
    const f = [0, 1, 2].map((j) => F[0][j] * g[0] + F[1][j] * g[1] + F[2][j] * g[2]),
      N = [];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j <= i; j++) {
        let s = 0;
        for (let k = j; k <= i; k++) s += F[i][k] * K[k][j];
        N.push(F[i][j] - rho * s);
      }
    for (let i = 0; i < 3; i++) m[i] -= rho * (F[i][0] * f[0] + F[i][1] * f[1] + F[i][2] * f[2]);
    this.C = N;
    this.t++;
    return this;
  }
}
/* ---------- gain graphs ---------- */
/** Eigenvalues of a Hermitian matrix A + iB, rising: Jacobi on the real symmetric [[A,-B],[B,A]], where each comes twice. */
export function eigen(A, B) {
  const n = A.length,
    N = 2 * n,
    M = [];
  for (let i = 0; i < N; i++) {
    M.push(new Float64Array(N));
    for (let j = 0; j < N; j++) {
      const a = i % n,
        b = j % n;
      M[i][j] = i < n === j < n ? A[a][b] : i < n ? -B[a][b] : B[a][b];
    }
  }
  for (let k = 0; k < 60; k++) {
    let o = 0;
    for (let p = 0; p < N; p++) for (let q = p + 1; q < N; q++) o += M[p][q] ** 2;
    if (o < 1e-26) break;
    for (let p = 0; p < N; p++)
      for (let q = p + 1; q < N; q++) {
        const h = M[p][q];
        if (Math.abs(h) < 1e-18) continue;
        const th = (M[q][q] - M[p][p]) / (2 * h),
          t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1)),
          c = 1 / Math.sqrt(t * t + 1),
          s = t * c;
        for (let r = 0; r < N; r++) {
          const a = M[r][p],
            b = M[r][q];
          M[r][p] = c * a - s * b;
          M[r][q] = s * a + c * b;
        }
        for (let r = 0; r < N; r++) {
          const a = M[p][r],
            b = M[q][r];
          M[p][r] = c * a - s * b;
          M[q][r] = s * a + c * b;
        }
      }
  }
  return M.map((r, i) => r[i])
    .sort((a, b) => a - b)
    .filter((_, i) => i % 2 === 0);
}
/** links: [from, to, angle in degrees]. The gain from->to is exp(i angle), back it is the inverse. normal: divide by the roots of the degrees. */
export function laplacian(n, links, normal) {
  const A = Array.from({ length: n }, () => Array(n).fill(0)),
    B = A.map((r) => [...r]),
    d = Array(n).fill(0);
  for (const [s, t] of links) {
    d[s]++;
    d[t]++;
  }
  for (let i = 0; i < n; i++) A[i][i] = normal ? +(d[i] > 0) : d[i];
  for (const [s, t, a] of links) {
    const r = (a * Math.PI) / 180,
      k = normal ? 1 / Math.sqrt(d[s] * d[t]) : 1;
    A[s][t] -= k * Math.cos(r);
    A[t][s] -= k * Math.cos(r);
    B[s][t] -= k * Math.sin(r);
    B[t][s] += k * Math.sin(r);
  }
  return [A, B];
}
export const spectrum = (n, links, normal) => eigen(...laplacian(n, links, normal));
/** Balanced: walking round any cycle, the angles add up to full turns. Spread one value per vertex along the links and look for a clash. */
export function balanced(n, links, gone = 0) {
  const at = Array(n).fill(null);
  for (let r = 0; r < n; r++) {
    if (at[r] !== null || (gone >> r) & 1) continue;
    at[r] = 0;
    const q = [r];
    while (q.length) {
      const v = q.pop();
      for (const [s, t, a] of links) {
        if ((gone >> s) & 1 || (gone >> t) & 1) continue;
        let u, x;
        if (s === v) {
          u = t;
          x = at[v] - a;
        } else if (t === v) {
          u = s;
          x = at[v] + a;
        } else continue;
        if (at[u] === null) {
          at[u] = x;
          q.push(u);
        } else {
          const e = ((((at[u] - x) % 360) + 540) % 360) - 180;
          if (Math.abs(e) > 1e-6) return false;
        }
      }
    }
  }
  return true;
}
/** The frustration number: the fewest vertices whose removal leaves a balanced graph. Tried in order of size. Returns [number, which (bits)]. */
export function frustration(n, links) {
  let best = [n, 0];
  for (let g = 0; g < 1 << n; g++) {
    let k = 0;
    for (let b = g; b; b &= b - 1) k++;
    if (k < best[0] && balanced(n, links, g)) best = [k, g];
  }
  return best;
}
/* ---------- the sheets ---------- */
/** n fixed draws of three independent standard normals (Box-Muller over a small generator). */
export function normals(n, seed = 20) {
  const u = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646,
    z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  return Array.from({ length: n }, () => [z(), z(), z()]);
}
/** The chance of the second kind that a classifier (a, b, offset) gives a flower. */
export const chance = ([a, b, c], [x, y]) => sig(a * x + b * y + c);
/** Every simple cycle once, the shortest first; each starts at its smallest vertex. */
export function cyclesOf(n, links) {
  const near = Array.from({ length: n }, () => []),
    out = [];
  for (const [s, t] of links) {
    near[s].push(t);
    near[t].push(s);
  }
  for (let r = 0; r < n; r++) {
    const path = [r];
    const go = (v, on) => {
      for (const u of near[v]) {
        if (u === r && path.length > 2 && path[1] < v) out.push([...path]);
        if (u > r && !((on >> u) & 1)) {
          path.push(u);
          go(u, on | (1 << u));
          path.pop();
        }
      }
    };
    go(r, 1 << r);
  }
  return out.sort((a, b) => a.length - b.length);
}
/** The sum of the angles around a cycle; against the direction of a link its angle counts as minus. */
export const turnOf = (cycle, links) =>
  cycle.reduce((sum, v, k) => {
    const w = cycle[(k + 1) % cycle.length];
    for (const [s, t, a] of links) {
      if (s === v && t === w) return sum + a;
      if (s === w && t === v) return sum - a;
    }
  }, 0);
/** How many degrees a sum is away from full turns: 0 to 180. */
export const off = (sum) => {
  const r = Math.abs((((sum % 360) + 540) % 360) - 180);
  return r < 1e-4 ? 0 : r;
};
/** New angles for which every cycle fits, with as few links changed as the search finds: give each vertex a value along a tree, and each link the difference. */
export function fitting(n, links) {
  let best = null,
    seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 300; r++) {
    const at = Array(n).fill(null),
      order = links.map((l) => [rnd(), l]).sort((a, b) => a[0] - b[0]);
    at[0] = 0;
    for (let v = 1; v < n; v++)
      for (const [, [s, t, a]] of order)
        if ((at[s] === null) !== (at[t] === null)) {
          at[s] === null ? (at[s] = at[t] + a) : (at[t] = at[s] - a);
          break;
        }
    const goal = links.map(([s, t]) => (((at[s] - at[t]) % 360) + 360) % 360),
      moved = links.filter((l, k) => off(l[2] - goal[k])).length;
    if (!best || moved < best.moved) best = { moved, goal };
  }
  return best.goal;
}
/**
 * All ways to take vertices out, the fewest first. least: the smallest eigenvalue of the whole. must: the number of vertices
 * that must go at least, because the smallest eigenvalue is never larger than the frustration number.
 * Each way: gone (bits), out (how many), fits, and least: the smallest eigenvalue of what remains, of its worst connected part.
 */
export function thinned(n, links) {
  const least = Math.max(0, spectrum(n, links)[0]),
    ways = [];
  for (let gone = 0; gone < 1 << n; gone++) {
    let out = 0;
    for (let b = gone; b; b &= b - 1) out++;
    const fits = balanced(n, links, gone);
    ways.push({ gone, out, fits, least: fits ? 0 : worst(n, links, gone) });
  }
  ways.sort((a, b) => a.out - b.out || a.gone - b.gone);
  return { least, must: Math.ceil(least - 1e-9), ways };
}
function worst(n, links, gone) {
  let left = (1 << n) - 1 - gone,
    most = 0;
  while (left) {
    let part = left & -left;
    for (let was = 0; was !== part; ) {
      was = part;
      for (const [s, t] of links) if ((left >> s) & 1 && (left >> t) & 1 && ((part >> s) | (part >> t)) & 1) part |= (1 << s) | (1 << t);
    }
    left &= ~part;
    const name = [];
    for (let v = 0; v < n; v++) if ((part >> v) & 1) name[v] = Object.keys(name).length;
    const own = links.filter(([s]) => (part >> s) & 1).filter(([, t]) => (part >> t) & 1);
    if (own.length)
      most = Math.max(
        most,
        spectrum(
          Object.keys(name).length,
          own.map(([s, t, a]) => [name[s], name[t], a]),
        )[0],
      );
  }
  return most;
}

/** k of the numbers below n, drawn without return with a fixed seed. */
export function drawn(n, k, seed) {
  const l = [...Array(n).keys()];
  for (let i = 0; i < k; i++) {
    seed = (seed * 16807) % 2147483647;
    const j = i + (seed % (n - i));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l.slice(0, k);
}
/**
 * The streets of all pieces, out of data/streets.bin. A piece is a list of lines closed by a 0; a line is its kind (1 lane, 2 residential,
 * 3 tertiary, 4 secondary, 5 main road), the number of its points, and two bytes for each: 0 to 255 is 450 metres, from the west and from the north.
 */
export function streets(buffer) {
  const b = new Uint8Array(buffer),
    all = [];
  let one = [];
  for (let i = 0; i < b.length; ) {
    const kind = b[i++];
    if (!kind) {
      all.push(one);
      one = [];
      continue;
    }
    const n = b[i++];
    one.push({ kind, at: b.subarray(i, i + 2 * n) });
    i += 2 * n;
  }
  return all;
}
