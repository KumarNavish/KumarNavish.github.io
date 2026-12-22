// The mathematics behind the pictures of the published papers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hermite, Belief, spectrum, balanced, frustration } from '../modules/published-maths.mjs';
import { read } from './files.mjs';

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
