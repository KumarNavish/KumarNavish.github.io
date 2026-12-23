/* Two very small AIs that learn the visitor's photo beside 16 birds, on the visitor's own computer. Nothing is sent anywhere.
 * Both are the same network: 16 x 16 points in colour, 64 units, one answer for each of the 17 photos. Both begin with the same weights
 * and look 500 times at every photo. The first always gets the whole photo, the second a new part of it at every look.
 * What it sees is what differs from point to point: every point less the mean of its neighbours, all of it brought to one strength.
 * The start is fixed by the photo, so the same photo gives the same answers.
 * This file is also the program of the worker in which it runs; where no worker is allowed it runs here, a few milliseconds at a time. */
export const SIZES = [1, 0.97, 0.94, 0.9, 0.85, 0.8, 0.7, 0.6], // the frames of the film: the whole photo, and seven sizes at 9 x 9 places each
  SIDE = 9,
  VIEWS = 1 + (SIZES.length - 1) * SIDE * SIDE;
/** Number of the view of size s in this row and column. */
export const viewAt = (s, row, col) => (s ? 1 + SIDE * SIDE * (s - 1) + SIDE * row + col : 0);
/** Its place in the photo: left, top and size, in parts of it. */
export const viewBox = (v) => {
  if (!v) return [0, 0, 1];
  const k = v - 1,
    z = SIZES[1 + Math.floor(k / (SIDE * SIDE))],
    q = k % (SIDE * SIDE);
  return [((q % SIDE) / (SIDE - 1)) * (1 - z), (Math.floor(q / SIDE) / (SIDE - 1)) * (1 - z), z];
};
export const PIX = 128, // the photos come in this size, in red, green and blue
  LOOKS = 500,
  TOLD = [0, 4, 8, 12, 16, 20, 25, 32, 40, 55, 75, 100, 150, 250, LOOKS]; // after so many looks it tells how far it is: most is learned early
const N = 16, // points along a side of what the network sees
  D = N * N * 3,
  H = 64,
  RATE = 0.003,
  SOFT = 0.03, // it is told to be 97% sure, not 100%
  SMALLEST = 0.55, // the parts that the second one gets are from this size on
  FAINT = 6, // a photo that differs less than this from point to point (of 255) stays faint
  STEP = 2; // the size of the frame for which it tells the map while it learns

/** Numbers from 0 to 1 that are always the same for one seed. */
export const dice = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** A seed that belongs to these pixels. */
export const seedOf = (pixels) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < pixels.length; i++) h = Math.imul(h ^ pixels[i], 0x01000193);
  return h >>> 0;
};

/* ---------- what the network sees ---------- */
const ROW = (PIX + 1) * 3;
/** Sums over everything above and to the left of a point: the mean of any part is then four numbers away. */
function sums(rgb, at) {
  const s = new Float64Array((PIX + 1) * ROW);
  for (let y = 0; y < PIX; y++)
    for (let x = 0; x < PIX; x++)
      for (let c = 0; c < 3; c++) {
        const o = (y + 1) * ROW + (x + 1) * 3 + c;
        s[o] = rgb[at + (y * PIX + x) * 3 + c] + s[o - 3] + s[o - ROW] - s[o - ROW - 3];
      }
  return s;
}
const corner = new Float64Array((N + 1) * (N + 1) * 3),
  cell = new Float64Array(D);
/** The part [x, y, z] of a photo, written to out from `at` on. */
function look(s, [x, y, z], out, at) {
  const wide = (N + 1) * 3,
    area = ((z * PIX) / N) ** 2;
  for (let j = 0, o = 0; j <= N; j++) {
    const Y = Math.min(PIX, (y + (z * j) / N) * PIX),
      y0 = Math.min(PIX - 1, Math.floor(Y)),
      v = Y - y0;
    for (let i = 0; i <= N; i++) {
      const X = Math.min(PIX, (x + (z * i) / N) * PIX),
        x0 = Math.min(PIX - 1, Math.floor(X)),
        u = X - x0;
      for (let c = 0; c < 3; c++, o++) {
        const a = y0 * ROW + x0 * 3 + c;
        corner[o] = (s[a] * (1 - u) + s[a + 3] * u) * (1 - v) + (s[a + ROW] * (1 - u) + s[a + ROW + 3] * u) * v;
      }
    }
  }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N * 3; i++) {
      const a = j * wide + i;
      cell[j * N * 3 + i] = (corner[a + wide + 3] - corner[a + wide] - corner[a + 3] + corner[a]) / area;
    }
  let all = 0;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const j0 = Math.max(0, j - 1),
        j1 = Math.min(N - 1, j + 1),
        i0 = Math.max(0, i - 1),
        i1 = Math.min(N - 1, i + 1),
        n = (j1 - j0 + 1) * (i1 - i0 + 1);
      for (let c = 0; c < 3; c++) {
        let m = 0;
        for (let q = j0; q <= j1; q++) for (let p = i0; p <= i1; p++) m += cell[(q * N + p) * 3 + c];
        const o = (j * N + i) * 3 + c,
          d = cell[o] - m / n;
        out[at + o] = d;
        all += d * d;
      }
    }
  const k = 1 / Math.sqrt(all / D + FAINT * FAINT);
  for (let o = 0; o < D; o++) out[at + o] *= k;
}

/* ---------- the network ---------- */
class Net {
  constructor(K, seed) {
    const roll = dice(seed),
      bell = () => Math.sqrt(-2 * Math.log(1 - roll())) * Math.cos(2 * Math.PI * roll());
    this.K = K;
    this.W = Float32Array.from({ length: H * D }, () => bell() / Math.sqrt(D));
    this.b = new Float32Array(H);
    this.V = new Float32Array(K * H);
    this.c = new Float32Array(K);
    this.parts = [this.W, this.b, this.V, this.c].map((w) => ({ w, g: new Float32Array(w.length), m: new Float32Array(w.length), v: new Float32Array(w.length) }));
    this.h = new Float32Array(32 * H);
    this.p = new Float32Array(32 * K);
    this.t = 0;
  }
  /** How sure it is of every photo, for `count` views (at most 32) that lie one after the other in X. */
  sure(X, count) {
    const { K, W, b, V, c, h, p } = this;
    for (let e = 0; e < count; e++) {
      const o = e * D;
      for (let k = 0, w = 0; k < H; k++) {
        let r = b[k],
          g = 0,
          l = 0;
        for (let q = o; q < o + D; q += 3, w += 3) {
          r += W[w] * X[q];
          g += W[w + 1] * X[q + 1];
          l += W[w + 2] * X[q + 2];
        }
        h[e * H + k] = Math.max(0, r + g + l);
      }
      let top = -Infinity,
        all = 0;
      for (let k = 0; k < K; k++) {
        let s = c[k];
        for (let j = 0; j < H; j++) s += V[k * H + j] * h[e * H + j];
        p[e * K + k] = s;
        top = Math.max(top, s);
      }
      for (let k = 0; k < K; k++) all += p[e * K + k] = Math.exp(p[e * K + k] - top);
      for (let k = 0; k < K; k++) p[e * K + k] /= all;
    }
    return p;
  }
  /** One look at every photo: view k is one of photo k. */
  learn(X, rate) {
    const { K, V, h, p, parts } = this,
      [gW, gb, gV, gc] = parts.map((a) => a.g.fill(0)),
      off = new Float32Array(K);
    this.sure(X, K);
    for (let e = 0; e < K; e++) {
      for (let k = 0; k < K; k++) {
        const d = (off[k] = (p[e * K + k] - (k === e ? 1 - SOFT : SOFT / (K - 1))) / K);
        gc[k] += d;
        for (let j = 0; j < H; j++) gV[k * H + j] += d * h[e * H + j];
      }
      for (let j = 0; j < H; j++) {
        if (h[e * H + j] <= 0) continue;
        let s = 0;
        for (let k = 0; k < K; k++) s += off[k] * V[k * H + j];
        gb[j] += s;
        for (let q = e * D, w = j * D; q < e * D + D; q++, w++) gW[w] += s * X[q];
      }
    }
    // Adam (Kingma and Ba, 2015)
    this.t++;
    const f = (rate * Math.sqrt(1 - 0.999 ** this.t)) / (1 - 0.9 ** this.t);
    for (const { w, g, m, v } of parts)
      for (let i = 0; i < w.length; i++) {
        m[i] += 0.1 * (g[i] - m[i]);
        v[i] += 0.001 * (g[i] * g[i] - v[i]);
        w[i] -= (f * m[i]) / (Math.sqrt(v[i]) + 1e-8);
      }
  }
}

/** One of the two learns K photos, the visitor's first. After every small piece of work it stops for a moment (yield): with nothing, or with
 * { looks, map: how sure it is of the visitor's photo at 9 x 9 places, sure: how sure of each photo in the view it had, views: those views },
 * and at the end with { grid: how sure of every photo in every view, in 255 parts }. */
export function* lesson(rgb, arm, seed) {
  const K = rgb.length / (PIX * PIX * 3),
    all = Array.from({ length: K }, (_, k) => sums(rgb, k * PIX * PIX * 3)),
    net = new Net(K, seed),
    roll = dice(seed + 1),
    X = new Float32Array(Math.max(K, 32) * D);
  let views = all.map(() => [0, 0, 1]);
  all.forEach((s, k) => look(s, views[k], X, k * D));
  for (let n = 0; ; n++) {
    if (arm) {
      views = views.map(() => {
        const z = SMALLEST + (1 - SMALLEST) * roll();
        return [roll() * (1 - z), roll() * (1 - z), z];
      });
      views.forEach((v, k) => look(all[k], v, X, k * D));
    }
    if (TOLD.includes(n)) {
      const p = net.sure(X, K),
        sure = Float32Array.from({ length: K }, (_, k) => p[k * K + k]),
        map = new Float32Array(SIDE * SIDE),
        Y = new Float32Array(27 * D);
      for (let from = 0; from < map.length; from += 27) {
        yield;
        for (let q = 0; q < 27; q++) look(all[0], viewBox(viewAt(STEP, 0, 0) + from + q), Y, q * D);
        const p = net.sure(Y, 27);
        for (let q = 0; q < 27; q++) map[from + q] = p[q * K];
      }
      yield { looks: n, map, sure, views: Float32Array.from(views.flat()) };
    }
    if (n === LOOKS) break;
    net.learn(X, n < 0.7 * LOOKS ? RATE : 0.3 * RATE);
    yield;
  }
  const grid = new Uint8Array(K * VIEWS);
  for (let k = 0; k < K; k++)
    for (let v = 0; v < VIEWS; v += 32) {
      const count = Math.min(32, VIEWS - v);
      for (let q = 0; q < count; q++) look(all[k], viewBox(v + q), X, q * D);
      const p = net.sure(X, count);
      for (let q = 0; q < count; q++) grid[k * VIEWS + v + q] = Math.round(255 * p[q * K + k]);
      yield;
    }
  yield { grid };
}

/** Lets both learn; tell(arm, what lesson() says). Gives back how to stop it. */
export function teach(rgb, seed, tell, alone = false) {
  const stops = [0, 1].map((arm) => {
    let worker,
      timer,
      over = false;
    const here = () => {
        // no worker: a few milliseconds at a time, so that the picture goes on
        worker?.terminate();
        worker = null;
        clearTimeout(timer);
        if (over) return;
        const work = lesson(rgb, arm, seed),
          go = () => {
            const end = performance.now() + 2.5; // two of them take turns, and the last piece of work may be longer
            let now;
            do {
              now = work.next();
              if (now.value) tell(arm, now.value);
            } while (!now.done && performance.now() < end);
            if (!now.done && !over) timer = setTimeout(go);
          };
        go();
      },
      stop = () => {
        over = true;
        clearTimeout(timer);
        worker?.terminate();
      };
    if (alone || typeof Worker === 'undefined') timer = setTimeout(here);
    else
      try {
        worker = new Worker(new URL('./learn.mjs', import.meta.url), { type: 'module' });
        worker.onerror = (e) => {
          e.preventDefault();
          here();
        };
        worker.onmessage = ({ data }) => {
          clearTimeout(timer);
          if (data === 'here') return worker.postMessage({ rgb, arm, seed });
          tell(arm, data);
          if (data.grid) worker.terminate();
        };
        timer = setTimeout(here, 2500); // it never came
      } catch {
        here();
      }
    return stop;
  });
  return () => stops.forEach((stop) => stop());
}
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  onmessage = ({ data: { rgb, arm, seed } }) => {
    for (const now of lesson(rgb, arm, seed)) if (now) postMessage(now);
  };
  postMessage('here');
}
