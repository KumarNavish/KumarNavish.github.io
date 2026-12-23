/* The mathematics of the five published papers, without anything of the page. */
/* ---------- square-root variational Newton: Algorithm 1 and Theorem 2 of the paper, for a crowd of forecasters that learn from days with and without rain ---------- */
/** The weight of the prior; and it is there when so much of the height is left. */
export const BETA = 0.5,
  THERE = 0.01;
// Averages over a standard normal: a sum over evenly spaced places. For such smooth functions it is right to more than four digits up to a spread of 8.
const PLACES = Array.from({ length: 53 }, (_, k) => (k - 26) / 4),
  NORMAL = { x: PLACES, w: PLACES.map((z) => (0.25 * Math.exp((-z * z) / 2)) / Math.sqrt(2 * Math.PI)) },
  sig = (t) => 1 / (1 + Math.exp(-t)),
  softplus = (t) => (t > 0 ? t + Math.log1p(Math.exp(-t)) : Math.log1p(Math.exp(t)));
/** So many days, `wet` of them with rain. Every forecaster is one number x and gives rain the chance 1 / (1 + e^-x); a crowd of them is a Gaussian with
 * the middle m and the spread c (the paper's m and C, here one number each). L(m, c) = E[loss] + BETA E[x^2] / 2 - log c is what learning makes small.
 * In (m, c) it is convex, in (m, c^2) it is not. */
export class Ground {
  constructor(days, wet) {
    Object.assign(this, { days, wet, M: BETA + days / 4 }); // the curvature of the loss lies between BETA and M
    let [m, c] = [0, 0.5];
    for (let k = 0; k < 4000; k++) [m, c] = this.step(m, c, 0.05);
    Object.assign(this, { m, c, least: this.at(m, c).L });
  }
  /** Its height, the expected slope g and curvature H of the loss, and how steep it is along m and along c. */
  at(m, c) {
    const { days, wet } = this;
    let L = 0,
      g = 0,
      H = 0;
    for (let k = 0; k < NORMAL.x.length; k++) {
      const x = m + c * NORMAL.x[k],
        e = sig(x);
      L += NORMAL.w[k] * softplus(x);
      g += NORMAL.w[k] * e;
      H += NORMAL.w[k] * e * (1 - e);
    }
    L = days * L - wet * m + (BETA / 2) * (m * m + c * c) - Math.log(c);
    g = days * g - wet + BETA * m;
    H = days * H + BETA;
    return { L, g, H, along: g, back: c * H - 1 / c };
  }
  /** One round of the paper's Algorithm 1: C <- C - rho C tril[C'HC - I], m <- m - rho C C' g; tril halves the diagonal. */
  step(m, c, rho) {
    const { days, wet } = this;
    let g = 0,
      H = 0;
    for (let k = 0; k < NORMAL.x.length; k++) {
      const e = sig(m + c * NORMAL.x[k]);
      g += NORMAL.w[k] * e;
      H += NORMAL.w[k] * e * (1 - e);
    }
    return [m - rho * c * c * (days * g - wet + BETA * m), c - (rho * c * (c * c * (days * H + BETA) - 1)) / 2];
  }
  /** What Theorem 2 promises before the start at m, c. The spread stays between c, 1 / sqrt(M) and 1 / sqrt(BETA) (low and high are its squares), and the step
   * is rho2 of the paper's Appendix C.5. After t rounds at most share^t of the first gap in height is left: so it is there after `rounds` at most. */
  promise(m, c) {
    const { M } = this,
      low = Math.min(c * c, 1 / M),
      high = Math.max(c * c, 1 / BETA),
      rho = (Math.sqrt(2 / 5) * low) / (M * high * high),
      eta = Math.min(low * rho - (M * rho * rho * high * high) / 2, Math.sqrt(5 / 2) * rho * low - (5 * rho * rho * high * high * M) / 4),
      share = 1 - 2 * eta * BETA,
      gap = this.at(m, c).L - this.least;
    return { rho, share, gap, rounds: gap <= THERE ? 0 : Math.ceil(Math.log(THERE / gap) / Math.log(share)) };
  }
  /** The real run from m, c until it is there: { ...promise, m, c: one number for every round, took }. */
  run(m, c) {
    const p = this.promise(m, c),
      ms = [m],
      cs = [c];
    while (this.at(m, c).L - this.least > THERE) {
      [m, c] = this.step(m, c, p.rho);
      ms.push(m);
      cs.push(c);
    }
    return { ...p, m: ms, c: cs, took: ms.length - 1 };
  }
}
/** The number below which the share p of a standard normal lies. */
export function quantile(p) {
  const under = (z) => {
    let s = 0;
    for (let k = 0; k < 200; k++) s += Math.exp(-((((k + 0.5) * z) / 200) ** 2) / 2);
    return 0.5 + (s * z) / 200 / Math.sqrt(2 * Math.PI);
  };
  let a = -6,
    b = 6;
  while (b - a > 1e-10) under((a + b) / 2) < p ? (a = (a + b) / 2) : (b = (a + b) / 2);
  return (a + b) / 2;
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
