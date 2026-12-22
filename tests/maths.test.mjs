// The word wall: shares, the saved record, and what the record still allows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { K, decode, ranked, record, shareBounds, oneBounds, twoBounds, suffix } from '../modules/maths.mjs';
import { buildTree, sums, cellOf, rankAt } from '../modules/tree.mjs';
import { single, pair, sentences } from '../modules/content.mjs';
import { unpacked, text } from './files.mjs';

const wall = (id) => decode(unpacked(`distillation/${id}.bin`));
const shares = (w, T) => suffix(w.z, T, new Float64Array(w.V + 1));
const saved = (w) => {
  const S = shares(w, 2);
  return record(
    [0, 1, 2, 3].map((i) => S[i] - S[i + 1]),
    S[K],
    shares(w, 1)[K],
  );
};

test('every sentence has its scores, in falling order, and one string for each entry', () => {
  const words = JSON.parse(text(unpacked('distillation/words.bin')));
  assert.deepEqual([...new Set([...single, ...pair])].sort(), Object.keys(sentences).sort());
  for (const id of Object.keys(sentences)) {
    const w = wall(id);
    assert.equal(w.V, words.length);
    assert.ok(w.z.every((v, i) => !i || v <= w.z[i - 1]));
    assert.equal(new Set(w.ids).size, w.V);
    assert.ok(Math.abs(shares(w, 1)[0] - 1) < 1e-12);
  }
  assert.ok(unpacked('distillation/whole.bin').byteLength * 8 >= words.length);
});

test('the small first file is the first wall', () => {
  const f = unpacked('distillation/first.bin'),
    n = new DataView(f).getUint32(0, true),
    head = JSON.parse(text(f.slice(4, 4 + n)));
  assert.deepEqual(ranked(head.values, head.counts).z, wall(single[0]).z);
  assert.equal(f.byteLength - 4 - n, wall(single[0]).V);
});

test('the true share lies inside what the record allows, and a second number never widens it', () => {
  for (const id of Object.keys(sentences)) {
    const w = wall(id),
      r = saved(w);
    for (let T = 0.6; T <= 2.0001; T += 0.05) {
      const m = shares(w, T)[K],
        one = shareBounds(r, w.V - K, T, false),
        two = shareBounds(r, w.V - K, T, true);
      for (const [lo, hi] of [one, two]) assert.ok(lo <= m + 1e-9 && m <= hi + 1e-9, `${id} at ${T}: ${lo} ${m} ${hi}`);
      assert.ok(two[0] >= one[0] - 1e-9 && two[1] <= one[1] + 1e-9);
    }
    const at = (T, two) => shareBounds(r, w.V - K, T, two);
    assert.ok(at(2, false)[1] - at(2, false)[0] < 1e-9 && at(1, true)[1] - at(1, true)[0] < 1e-9);
  }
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

test('the pair has nearly the same record and very different walls', () => {
  const [a, b] = pair.map(wall),
    [r, s] = [saved(a), saved(b)];
  assert.ok(Math.max(...r.p.map((p, i) => Math.abs(p - s.p[i])), Math.abs(r.m2 - s.m2)) < 0.002);
  assert.ok(r.m1 - s.m1 > 0.1);
});

test('every word gets an area equal to its share', () => {
  const V = 3000,
    z = Float64Array.from({ length: V }, (_, i) => -Math.log(i + 1) * 1.2),
    tree = buildTree({ V, z, aspect: (i) => 1.5 + (i % 5) }, 1.4, true, K);
  for (const T of [0.8, 1, 1.7]) {
    const S = suffix(z, T, new Float64Array(V + 1)),
      Q = sums(tree, S, T);
    for (const i of [0, 1, 3, 4, 17, 400, 2999]) {
      const [x, y, w, h] = cellOf(tree, i < K ? S : Q, i),
        share = S[i] - S[i + 1];
      assert.ok(Math.abs(w * h - share) < 1e-9 + 1e-6 * share);
      assert.equal(rankAt(tree, Q, x + w / 2, y + h / 2), i);
    }
  }
});
