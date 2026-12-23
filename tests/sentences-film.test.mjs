// The film of the sentences: what is still, what moves and between which bounds, and that every area is its share.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Gap } from '../modules/gap.mjs';
import { Sentences, STILL } from '../modules/sentences-film.mjs';
import { around, spread, plan } from '../modules/tree.mjs';
import { lines, plain, pure, steady } from './steady.mjs';
import { titled } from './film-checks.mjs';

const gaps = JSON.parse(read('data/distillation.json')).map((d) => new Gap(d)),
  first = gaps.findIndex((g) => g.s === 'Who ate the last piece of'),
  film = () => new Sentences(gaps, first);

test('the sentences of the film say what is counted: 3 of 160 still with one number, all with two', () => {
  const f = film(),
    said = (t) => plain(f.at(t).say.text);
  assert.equal(said(30.8), 'Only 3 of 160 pages stand still.');
  assert.equal(said(35.4), 'One more number: 160 stand still.');
  assert.equal(gaps.filter((g) => g.width(1, false) <= STILL).length, 3);
  assert.equal(gaps.filter((g) => g.width(1, true) <= STILL).length, 160);
  assert.deepEqual(gaps[first].w.slice(0, 4), ['pizza', 'cake', 'pie', 'chocolate']);
  lines(f);
});

test('the red field is the measured share, and later never outside what the saved numbers allow', () => {
  const f = film(),
    page = (t, i) => f.at(t).pages.find((p) => p.i === i);
  assert.equal(page(8.2, first).m, gaps[first].rest(1));
  for (const i of [0, 40, 90]) assert.equal(page(17.5, i).m, gaps[i].rest(2));
  const reached = gaps.map(() => [1, 0]);
  for (let t = 23.3; t < 37.3; t += 0.1)
    for (const { i, m, T } of f.at(t).pages) {
      const [lo, hi] = gaps[i].allows(T, false);
      assert.ok(m >= lo - 1e-9 && m <= hi + 1e-9, `${i} at ${t}`);
      if (t > 25.5 && t < 32.7) reached[i] = [Math.min(reached[i][0], m), Math.max(reached[i][1], m)];
    }
  // it goes from one end to the other
  reached.forEach(([a, b], i) => {
    const [lo, hi] = gaps[i].allows(1, false);
    assert.ok(a - lo < 0.02 && hi - b < 0.02, `${i}: ${a} ${b}`);
  });
  for (const { i, m } of f.at(35.6).pages) assert.ok(Math.abs(m - gaps[i].rest(1)) < 1e-9);
});

test('your turn: every setting between strict and free, with one number and with two', () => {
  const f = film();
  for (const [T, two, n] of [[1, false, 3], [1.2, false, 1], [1.4, false, 2], [2, false, 160], [1, true, 160], [1.2, true, 28], [1.4, true, 26], [2, true, 160]]) {
    Object.assign(f.hand, { T, to: T, two: +two, second: two });
    assert.equal(f.known(f.length), n, `${T} ${two}`);
    assert.match(f.tell(), new RegExp(`${n} of 160 pages`));
  }
});

test('on a page that grows from its corner every area is exact', () => {
  const out = new Float64Array(200);
  for (const g of gaps) {
    const a = g.w.map((w) => 0.3 + 0.55 * w.length),
      lie = around([Float64Array.from(g.shares(2))], a);
    lie.head = plan(Float64Array.from(g.shares(1)), a).head;
    for (const T of [1.3, 1.7, 2]) {
      const p = g.shares(T),
        c = spread(lie, p, out);
      for (let k = 0; k < 48; k++) assert.ok(Math.abs(c[4 * k + 2] * c[4 * k + 3] - p[k]) < 1e-9);
      assert.ok(Math.abs(c[4 * 48 + 2] ** 2 - (1 - p[48])) < 1e-9);
    }
  }
});

test('the same forwards and backwards, and a steady camera', () => {
  pure(film, (f, t) => {
    const s = f.at(t);
    return JSON.stringify([s.cam, s.pages, [...s.cards.data], s.words, s.say]);
  });
  steady(film(), 'sentences');
});

test('the question stands first, alone', () => titled(film()));
