// The town of words: every height is its chance, the two towns with one note are what the words say of them, and the film is a pure function of time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Gap, V } from '../modules/gap.mjs';
import { K, sigmoid } from '../modules/maths.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { title: '', querySelector: () => null };
const { CAREFUL, DARING, NAMED, PAIR, PILE, WOOD, WordTown, beats, plan, rests, scores } = await import('../modules/town-words.mjs'),
  { guess, learn, ways } = await import('../modules/guess.mjs'),
  { KEEP } = await import('../modules/film.mjs'),
  { ray, ROUND } = await import('../modules/town.mjs');

const gaps = JSON.parse(read('data/distillation.json')).map((d) => new Gap(d)),
  of = (s) => gaps.find((g) => g.s === s),
  near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);

test('all blocks together are the wood there is, at daring and at careful, and the first 48 are measured at every setting', () => {
  for (const s of PILE) {
    const g = of(s),
      z = scores(g);
    for (const T of [DARING, CAREFUL]) {
      const p = g.shares(T)[0];
      let sum = 0;
      for (let i = V - 1; i >= 0; i--) sum += Math.exp(z[i] / T);
      near(sum * p, 1, 4e-3);
    }
    for (const T of [1, 1.3, 1.7, 2]) {
      const p = [...g.shares(T)];
      for (let i = 0; i < K; i++) near(p[0] * Math.exp(z[i] / T), p[i], 1e-6);
    }
    for (let i = 1; i < V; i++) assert.ok(z[i] <= z[i - 1] + 1e-6, `${s} ${i}`);
  }
});

test('every word has one block, and no two of the first ones stand in each other', () => {
  const { at, size } = plan(3.1, scores(of(PILE[0])));
  assert.equal(at.length, 4 * V);
  for (let i = 0; i < NAMED; i++)
    for (let j = 0; j < i; j++) {
      const [a, b] = [4 * i, 4 * j];
      assert.ok(Math.abs(at[a] - at[b]) > size[a] + size[b] - 0.02 || Math.abs(at[a + 1] - at[b + 1]) > size[a + 1] + size[b + 1] - 0.02, `${i} ${j}`);
    }
  assert.ok(WOOD > 0);
});

test('two towns, one note: 40 for the rest at daring; 25 and 0.0013 at careful; two draws are alike 1 in 4 and 1 in 100,000', () => {
  const { four, few, many, rest } = PAIR,
    sum = (l) => l.reduce((a, b) => a + b, 0),
    squares = (l) => sum(l.map((v) => v * v));
  near(sum(four) + rest, 1);
  near(sum(few), rest);
  rests(DARING).forEach((r) => near(r, 0.4));
  const [a, b] = rests(CAREFUL);
  near(a, 0.25);
  assert.equal((100 * b).toFixed(4), '0.0013');
  // how often two draws are the same word, and the four words, give the rest at careful
  const alike = [squares(few) / rest ** 2, 1 / many];
  near(alike[0], 1 / 4);
  alike.forEach((q, k) => near((q * rest ** 2) / (q * rest ** 2 + squares(four)), [a, b][k]));
});

test('what the note leaves open: at both its settings nothing with two numbers; the true rest lies always inside', () => {
  let one = 0,
    two = 0;
  for (const g of gaps)
    for (let T = 1; T < 2.001; T += 0.05) {
      const r = g.rest(T);
      for (const second of [false, true]) {
        const [lo, hi] = g.allows(T, second);
        assert.ok(r > lo - 1e-3 && r < hi + 1e-3, `${g.s} ${T}`);
      }
      one = Math.max(one, g.width(T, false));
      two = Math.max(two, g.width(T, true));
    }
  for (const g of gaps) for (const T of [1, 2]) near(g.width(T, true), 0, 1e-9);
  assert.deepEqual([one, two].map((v) => Math.round(100 * v)), [94, 31]);
});

test('the formula has 13 numbers, learns from 32 other sentences, and guesses well: 14 where 17 is true', () => {
  const g = of(PILE[0]),
    logit = (x) => Math.log(x / (1 - x));
  assert.equal(ways(g).length, 13);
  assert.equal(learn(gaps.slice(0, 32)).length, 13);
  assert.deepEqual([guess(gaps, g), g.rest(CAREFUL)].map((v) => Math.round(100 * v)), [14, 17]);
  assert.ok(beats.at(-1).say.includes('says 14. It is 17.'));
  const y = gaps.map((x) => logit(x.rest(1))),
    mean = y.reduce((a, b) => a + b, 0) / y.length,
    left = gaps.reduce((s, x, i) => s + (logit(guess(gaps, x)) - y[i]) ** 2, 0) / y.reduce((s, v) => s + (v - mean) ** 2, 0);
  assert.ok(1 - left > 0.9, String(1 - left));
  assert.ok(sigmoid(0) === 0.5);
});

/** The film without a window: what is drawn is only noted. */
function film(w = 1440, h = 900) {
  const f = new WordTown(gaps),
    group = (o) => ({ at: o.at, sizes: o.size, lift: new Float32Array(4 * (o.near ?? 0)) });
  f.town = { blocks: group, box: [] };
  f.set = null;
  f.print = () => (f.prints = [0, 1].map((k) => ({ ink: k, at: [0, 0, 1, 1] })));
  f.strips = PILE.map((s) => ({ s, length: s.length / 2, text: s, seed: 0 }));
  f.notes = PILE.map((s) => ({ four: 'four ' + s, rest: 'rest ' + s, second: 'second ' + s }));
  f.tagOf = (s) => ({ s, length: s.length * 0.4, text: s, seed: 0 });
  f.box = group({ at: [0, 0], size: [2.9, 0.9, 0, 1], near: 1 });
  f.boxes = [f.box, f.box];
  f.few = { at: Float32Array.from({ length: 32 }, (_, i) => i % 5) };
  f.many = { at: [] };
  f.frame(w, h);
  f.mode = 'film';
  return f;
}
const seen = (s) => JSON.stringify([s.cam, s.balls, s.strips, s.meshes, s.panes, s.blocks.map(({ t, late, pour, grow, shift }) => [t, late, pour, grow, shift]), s.away, s.edge]);

test('the film: short sentences with time to read, in all at most 70 seconds and the sentence to keep, the same at the same time', () => {
  const f = film();
  for (const { say } of beats) {
    const l = say.split('<br>');
    assert.ok(l.length <= 2 && l.every((x) => x.split(' ').length <= 9), say);
    assert.ok(!/[\u2013\u2014]/.test(say) && !/\bAI\b/.test(say), say);
  }
  assert.ok(f.length <= 70.5 && f.length + KEEP < 75, String(f.length));
  const ts = Array.from({ length: 60 }, (_, i) => (i * f.length) / 60),
    there = ts.map((t) => seen(f.scene(t)));
  for (let i = 59; i >= 0; i--) assert.equal(seen(f.scene(ts[i])), there[i], String(ts[i]));
  // nothing moves while a sentence stands
  for (const [a, z] of f.lines) assert.equal(seen(f.scene(a + 0.07)), seen(f.scene(z - 0.01)), String(a));
});

test('the camera is heavy: no jump and no corner', () => {
  for (const size of [[1440, 900], [390, 844]]) {
    const f = film(...size),
      dt = 1 / 60,
      c = [];
    for (let t = 0; t < f.length; t += dt) c.push(f.camera(t));
    for (let i = 2; i < c.length; i++)
      for (const of of [(q) => q.at[0], (q) => q.at[1], (q) => q.far, (q) => q.yaw * 0.5]) {
        const bend = of(c[i]) - 2 * of(c[i - 1]) + of(c[i - 2]);
        assert.ok(Math.abs(bend) < 0.012, `${(i * dt).toFixed(2)} ${bend}`);
      }
  }
});

test('one round of light is white on the open paper', () => {
  assert.equal(ROUND, 6);
  for (let i = 0; i < 60; i++) {
    const { d, k } = ray(i);
    near(Math.hypot(...d), 1);
    assert.ok(k === 2 ? d[2] < 0 : d[2] > 0);
  }
});
