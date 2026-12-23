// The mathematics behind the pictures of the published papers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hermite,
  Belief,
  normals,
  chance,
  spectrum,
  balanced,
  frustration,
  cyclesOf,
  turnOf,
  off,
  fitting,
  thinned,
  drawn,
  streets,
} from '../modules/published-maths.mjs';
import { inkAt, redAt } from '../modules/ink.mjs';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { read, root } from './files.mjs';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** A connected graph with random angles. */
const graph = (n) => {
  const l = [];
  for (let s = 0; s < n; s++) for (let t = s + 1; t < n; t++) if (t === s + 1 || rnd() < 0.6) l.push([s, t, 360 * rnd()]);
  return l;
};

test('averages over a normal are exact for powers', () => {
  const { x, w } = hermite(24),
    mean = (p) => x.reduce((s, v, i) => s + w[i] * v ** p, 0);
  [1, 0, 1, 0, 3, 0, 15].forEach((v, p) => near(mean(p), v, 1e-10));
});

test('the belief comes to rest where gradient and curvature say it is best', () => {
  const { iris } = JSON.parse(read('data/published.json')),
    n = iris.x.length;
  assert.equal(n, 100);
  const mu = [0, 1].map((j) => iris.x.reduce((s, r) => s + r[j], 0) / n),
    sd = [0, 1].map((j) => Math.sqrt(iris.x.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0) / n));
  const b = new Belief(
    iris.x.map((r) => [(r[0] - mu[0]) / sd[0], (r[1] - mu[1]) / sd[1], 1]),
    iris.y,
    1,
    [0, 0, 0],
    0.5,
  );
  for (let i = 0; i < 3000; i++) b.step(0.1);
  b.expect(true);
  for (const g of b.g) near(g, 0, 1e-8);
  const [a, c, d, e, f, g] = b.C,
    F = [
      [a, 0, 0],
      [c, d, 0],
      [e, f, g],
    ],
    H = [
      [b.H[0], b.H[1], b.H[3]],
      [b.H[1], b.H[2], b.H[4]],
      [b.H[3], b.H[4], b.H[5]],
    ];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      let s = 0;
      for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) s += F[p][i] * H[p][q] * F[q][j];
      near(s, i === j ? 1 : 0, 1e-7);
    }
  // and nothing near it is better
  const at = b.L;
  for (let k = 0; k < 60; k++) {
    const o = new Belief(
      b.X,
      b.y,
      1,
      b.m.map((v) => v + 0.1 * (rnd() - 0.5)),
      1,
    );
    o.C = b.C.map((v) => v * (1 + 0.1 * (rnd() - 0.5)));
    assert.ok(o.expect(true).L >= at);
  }
});

test('eigenvalues: a triangle by hand, sums for any graph', () => {
  spectrum(
    3,
    [
      [0, 1, 0],
      [1, 2, 0],
      [2, 0, 180],
    ],
    false,
  ).forEach((v, i) => near(v, [1, 1, 4][i], 1e-9));
  spectrum(
    3,
    [
      [0, 1, 90],
      [1, 2, 90],
      [2, 0, 180],
    ],
    false,
  ).forEach((v, i) => near(v, [0, 3, 3][i], 1e-9));
  for (let k = 0; k < 50; k++) {
    const l = graph(6);
    near(
      spectrum(6, l, false).reduce((a, b) => a + b, 0),
      2 * l.length,
      1e-8,
    );
    for (const v of spectrum(6, l, true)) assert.ok(v > -1e-9 && v < 2 + 1e-9);
  }
});

test('the smallest eigenvalue is 0 exactly for balanced graphs, and never above the number of vertices that must go', () => {
  for (let k = 0; k < 200; k++) {
    const n = 5;
    let l = graph(n);
    if (k % 2) {
      const at = Array.from({ length: n }, () => 360 * rnd());
      l = l.map(([s, t]) => [s, t, at[s] - at[t]]);
      assert.ok(balanced(n, l));
    }
    const least = spectrum(n, l, false)[0],
      [must, gone] = frustration(n, l);
    assert.equal(balanced(n, l), Math.abs(least) < 1e-9);
    assert.ok(least <= must + 1e-9);
    assert.ok(balanced(n, l, gone));
  }
});

test('the read values of the maps and words are complete', () => {
  const { boston, words } = JSON.parse(read('data/published.json'));
  assert.ok(boston.p.every((p) => p >= 0 && p <= 1) && ['x', 'y', 'k'].every((k) => boston[k].length === boston.p.length));
  assert.equal(words.length, 11);
});

/** The networks as the page has them. */
const source = read('modules/published.mjs'),
  linksIn = (name, end) =>
    [...source.slice(source.indexOf('class ' + name), source.indexOf(end)).matchAll(/\[(\d), (\d), (\d+), 0\.\d+\]/g)].map((m) =>
      m.slice(1, 4).map(Number),
    ),
  eight = linksIn('Cycles', '/* 4.'),
  seven = linksIn('Without', '/* ---------- 5.');

test('every simple cycle is found once: counted again over all subsets of links', () => {
  assert.equal(eight.length, 16);
  const count = (n, links) => {
    let all = 0;
    for (let m = 1; m < 1 << links.length; m++) {
      const d = Array(n).fill(0),
        up = [...Array(n).keys()],
        root = (v) => (up[v] === v ? v : (up[v] = root(up[v])));
      links.forEach(([s, t], k) => {
        if ((m >> k) & 1) {
          d[s]++;
          d[t]++;
          up[root(s)] = root(t);
        }
      });
      const on = d.map((_, v) => v).filter((v) => d[v]);
      if (on.every((v) => d[v] === 2) && new Set(on.map(root)).size === 1) all++;
    }
    return all;
  };
  const found = cyclesOf(8, eight);
  assert.equal(found.length, 160);
  assert.equal(count(8, eight), 160);
  assert.equal(found.filter((c) => off(turnOf(c, eight))).length, 117);
  for (let k = 0; k < 20; k++) {
    const l = graph(5);
    assert.equal(cyclesOf(5, l).length, count(5, l));
    assert.equal(
      cyclesOf(5, l).every((c) => !off(turnOf(c, l))),
      balanced(5, l),
    );
  }
});

test('Make them fit: all cycles fit, the eigenvalue is 0, and only the three wrong links have turned', () => {
  const goal = fitting(8, eight),
    now = eight.map(([s, t], k) => [s, t, goal[k]]);
  assert.ok(cyclesOf(8, now).every((c) => !off(turnOf(c, now))));
  near(spectrum(8, now, true)[0], 0);
  assert.equal(eight.filter((l, k) => l[2] !== goal[k]).length, 3);
  for (let k = 0; k < 20; k++) {
    const l = graph(6),
      g = fitting(6, l);
    assert.ok(
      balanced(
        6,
        l.map(([s, t], j) => [s, t, g[j]]),
      ),
    );
  }
});

test('128 ways: each against its cycles, and nothing below the bound fits', () => {
  const t = thinned(7, seven);
  assert.equal(t.ways.length, 128);
  assert.equal(new Set(t.ways.map((w) => w.gone)).size, 128);
  assert.equal(t.must, 3);
  assert.equal(t.ways.filter((w) => w.out < 3).length, 29);
  assert.equal(t.ways.filter((w) => w.fits).length, 53);
  assert.equal(frustration(7, seven)[0], 3);
  for (let k = 0; k < 40; k++) {
    const l = k ? graph(7) : seven,
      { least, must, ways } = thinned(7, l);
    near(least, spectrum(7, l)[0]);
    for (const w of ways) {
      const rest = l.filter(([s, u]) => !((w.gone >> s) & 1) && !((w.gone >> u) & 1));
      assert.equal(
        w.fits,
        cyclesOf(7, rest).every((c) => !off(turnOf(c, rest))),
      );
      assert.ok(w.fits ? w.out >= must : w.least > 1e-9);
    }
  }
});

test('the 160 draws agree with the exact chance, at the start and at the end', () => {
  const { iris } = JSON.parse(read('data/published.json')),
    n = 100,
    mu = [0, 1].map((j) => iris.x.reduce((s, r) => s + r[j], 0) / n),
    sd = [0, 1].map((j) => Math.sqrt(iris.x.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0) / n)),
    X = iris.x.map((r) => [(r[0] - mu[0]) / sd[0], (r[1] - mu[1]) / sd[1], 1]),
    best = new Belief(X, iris.y, 1, [0, 0, 0], 0.5),
    b = new Belief(X, iris.y, 1, [0, 0, 0], 1),
    phi = (z) => {
      let s = 0;
      for (let k = 0; k < 4000; k++) s += Math.exp(-((((k + 0.5) * z) / 4000) ** 2) / 2);
      return 0.5 + (s * z) / 4000 / Math.sqrt(2 * Math.PI);
    },
    agree = () => {
      const { m, C } = b;
      for (const x of X) {
        const s = Math.hypot(x[0] * C[0] + x[1] * C[1] + C[3], x[1] * C[2] + C[4], C[5]),
          p = phi((x[0] * m[0] + x[1] * m[1] + m[2]) / s);
        const share = (N) =>
          normals(N).filter((z) => {
            const w = [m[0] + C[0] * z[0], m[1] + C[1] * z[0] + C[2] * z[1], m[2] + C[3] * z[0] + C[4] * z[1] + C[5] * z[2]];
            return chance(w, x) > 0.5;
          }).length / N;
        // four standard errors
        assert.ok(Math.abs(share(160) - p) < 4 * Math.sqrt((p * (1 - p)) / 160) + 0.01, `${share(160)} ${p}`);
        assert.ok(Math.abs(share(4000) - p) < 4 * Math.sqrt((p * (1 - p)) / 4000) + 0.001);
      }
    };
  agree();
  for (let k = 0; k < 3000; k++) best.step(0.1);
  best.expect(true);
  let was = Infinity;
  for (let k = 0; k <= 4000; k++) {
    if (k % 100 === 0) {
      const gap = b.expect(true).L - best.L;
      assert.ok(gap < was && gap > -1e-9);
      was = gap;
    }
    b.step(0.002);
  }
  assert.ok(was < 1e-3);
  agree();
});

test('fading ink: every step is lighter than the one before, and never grey', () => {
  for (const at of [inkAt, redAt]) {
    let last = 766;
    for (let k = 0; k <= 255; k++) {
      const c = at(k / 255).match(/\d+/g).map(Number),
        sum = c[0] + c[1] + c[2];
      assert.ok(sum <= last);
      last = sum;
      if (k > 30) assert.ok(Math.max(...c) - Math.min(...c) >= 20, `${k} ${c}`);
    }
  }
  assert.deepEqual([inkAt(1), inkAt(2 / 3), inkAt(0)], ['rgb(20,24,43)', 'rgb(58,74,134)', 'rgb(255,255,255)']);
});

test('Boston: every piece has streets, lines go on in the next piece, and the sheet is a fixed draw', () => {
  const { boston } = JSON.parse(read('data/published.json')),
    all = streets(new Uint8Array(gunzipSync(readFileSync(new URL('data/streets.bin', root)))).buffer);
  assert.equal(all.length, boston.p.length);
  assert.ok(all.every((l) => l.length && l.every(({ kind, at }) => kind > 0 && kind < 6 && at.length > 3)));
  // the same street point seen from two neighbouring pieces lies at the same place of the map
  const at = (j, l) => Array.from({ length: l.at.length / 2 }, (_, i) => [
      boston.x[j] * 25.357 + (l.at[2 * i] / 255) * 450,
      boston.y[j] * 25.28 + (l.at[2 * i + 1] / 255) * 450,
    ]);
  let met = 0,
    seen = 0;
  for (let j = 0; j < 795; j += 9) {
    const k = boston.x.findIndex((x, i) => Math.abs(x - boston.x[j] - 14.3) < 0.6 && Math.abs(boston.y[i] - boston.y[j]) < 0.6);
    if (k < 0) continue;
    const here = all[j].flatMap((l) => at(j, l)),
      there = all[k].flatMap((l) => at(k, l)),
      left = boston.x[k] * 25.357;
    for (const [x, y] of here)
      if (x > left + 20 && x < boston.x[j] * 25.357 + 430) {
        seen++;
        if (there.some(([p, q]) => Math.hypot(p - x, q - y) < 6)) met++;
      }
  }
  assert.ok(seen > 500 && met / seen > 0.9, `${met} of ${seen}`);
  const d = drawn(795, 160, 7);
  assert.equal(new Set(d).size, 160);
  assert.equal(d.filter((j) => boston.p[j] > 0.5).length, 23);
  assert.equal(boston.p.filter((p) => p > 0.5).length, 123);
});
