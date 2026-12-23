// The sentences: shares, the saved file, what the file still allows, and the counts on the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { K, decode, ranked, oneBounds, twoBounds, suffix } from '../modules/maths.mjs';
import { Gap, V } from '../modules/gap.mjs';
import { plan, cells } from '../modules/tree.mjs';
import { read, unpacked } from './files.mjs';

const gaps = JSON.parse(read('data/distillation.json')).map((d) => new Gap(d)),
  temperatures = Array.from({ length: 29 }, (_, i) => 0.6 + i * 0.05),
  full = ['homework'].map((id) => decode(unpacked(id + '.bin'))),
  shares = (w, T) => suffix(w.z, T, new Float64Array(w.V + 1));

test('160 sentences, 48 words in falling order and 29 measured shares', () => {
  assert.equal(gaps.length, 160);
  assert.equal(new Set(gaps.map((g) => g.s)).size, 160);
  for (const g of gaps) {
    assert.ok(g.s.length > 3 && g.w.length === 48 && g.z.length === 48 && g.m.length === 29 && g.z[0] === 0);
    assert.ok(g.z.every((v, i) => !i || v <= g.z[i - 1]));
    assert.ok(g.m.every((v, i) => v >= 0 && v < 1 && (!i || v >= g.m[i - 1])));
  }
});

test('the second sentence of the pair agrees with the complete scores of the model', () => {
  full.forEach((w, k) => {
    assert.equal(w.V, V);
    assert.ok(w.z.every((v, i) => !i || v <= w.z[i - 1]));
    assert.equal(new Set(w.ids).size, w.V);
    const values = [...new Set(w.z)],
      n = new Map();
    for (const v of w.z) n.set(v, (n.get(v) ?? 0) + 1);
    assert.deepEqual(ranked(values, values.map((v) => n.get(v))).z, w.z);
    for (const T of temperatures) {
      const S = shares(w, T),
        p = gaps[1].shares(T);
      assert.ok(Math.abs(S[K] - gaps[1].rest(T)) < 1e-3, `${k} at ${T}: ${S[K]} ${gaps[1].rest(T)}`);
      for (let i = 0; i < 48; i++) assert.ok(Math.abs(S[i] - S[i + 1] - p[i]) < 1e-3);
    }
  });
});

test('the true share lies inside what every file allows, and a second number never widens it', () => {
  for (const [i, g] of gaps.entries()) {
    for (const T of temperatures) {
      const m = g.rest(T),
        one = g.allows(T, false),
        two = g.allows(T, true);
      for (const [lo, hi] of [one, two]) assert.ok(lo <= m + 1e-5 && m <= hi + 1e-5, `${i} at ${T}: ${lo} ${m} ${hi}`);
      assert.ok(two[0] >= one[0] - 1e-9 && two[1] <= one[1] + 1e-9);
    }
    assert.ok(g.width(2, false) < 1e-9 && g.width(1, true) < 1e-9 && g.width(2, true) < 1e-9);
  }
});

test('in how many sentences the small AI still knows how sure to be, as the page counts them', () => {
  const known = (T, two) => gaps.filter((g) => g.width(T, two) <= 0.1).length;
  assert.deepEqual(
    [2, 1.4, 1.2, 1].map((T) => [known(T, false), known(T, true)]),
    [
      [160, 160],
      [2, 26],
      [1, 28],
      [3, 160],
    ],
  );
});

test('no list of small numbers with the same sums passes the bounds, and the ends are reached', () => {
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const d = 12,
    h = 0.1,
    sum = (x, a) => Math.log(x.reduce((s, v) => s + v ** a, 0));
  for (let k = 0; k < 4000; k++) {
    const e = 0.2 + 5 * rnd(),
      x = Array.from({ length: d }, () => h * rnd() ** e);
    for (const a of [1.2, 1.5, 1.8, 2.5, 3.2]) {
      const v = sum(x, a);
      for (const [lo, hi] of [oneBounds(sum(x, 1), Math.log(h), d, a), twoBounds(sum(x, 1), sum(x, 2), Math.log(h), d, a)])
        assert.ok(lo <= v + 1e-9 && v <= hi + 1e-9);
    }
  }
  const flat = Array(d).fill(0.03),
    full = [...Array(5).fill(h), ...Array(d - 5).fill(0)];
  for (const x of [flat, full]) assert.ok(oneBounds(sum(x, 1), Math.log(h), d, 1.6).some((v) => Math.abs(v - sum(x, 1.6)) < 1e-9));
});

test('the pair has nearly the same file and different truths', () => {
  const [a, b] = gaps.map((g) => g.file);
  assert.ok(Math.max(...a.p.map((p, i) => Math.abs(p - b.p[i])), Math.abs(a.m2 - b.m2)) < 0.0055);
  assert.ok(a.m1 - b.m1 > 0.4);
});

test('every word gets an area equal to its share, and nothing overlaps or is left over', () => {
  for (const g of gaps) {
    const L = plan(
      g.shares(1),
      g.w.map((w) => 0.3 + 0.55 * w.length),
    );
    for (const T of [0.8, 1, 2]) {
      const p = g.shares(T),
        c = cells(L, p, new Float64Array(4 * 49));
      let sum = 0;
      for (let i = 0; i < 49; i++) {
        const [x, y, w, h] = c.subarray(4 * i, 4 * i + 4);
        assert.ok(Math.abs(w * h - p[i]) < 1e-9);
        assert.ok(x > -1e-9 && y > -1e-9 && x + w < 1 + 1e-5 && y + h < 1 + 1e-5);
        sum += w * h;
      }
      assert.ok(Math.abs(sum - 1) < 1e-5);
    }
  }
});
