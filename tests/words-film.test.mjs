// The film of the words: every strip lies where the read numbers say, and the film is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Topics } from '../modules/words-film.mjs';
import { calm } from './calm.mjs';
import { titled } from './film-checks.mjs';
const { words } = JSON.parse(read('data/published.json')),
  film = () => new Topics(words),
  plain = (s) => s.replace(/<\/?b>/g, '');

/** All eight words pushed, and everything come to rest. */
const placed = (w, h) => {
  const f = film();
  f.frame(w, h);
  f.words.forEach((_, i) => !f.has(i) && f.push(i, i % 2 ? 90 : -90)); // wherever they are pushed
  for (let k = 0; k < 400; k++) f.tick(0.03, f.length);
  return f;
};

test('sides, distances and numbers are those of the figure, wherever the visitor pushed the words', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const f = placed(w, h),
      { cards: [bars, cards], words: said, say } = f.at(f.length);
    f.words.forEach(([, a, b], i) => {
      // a bar for each side, from the middle line, all on one scale
      for (const [k, v] of [[0, a], [1, b]]) {
        const W = bars.get(i + k * f.n, 'w'),
          x = bars.get(i + k * f.n, 'x');
        assert.ok(Math.abs(W / f.unit - v) < 1e-3);
        assert.ok(Math.abs(Math.abs(x) - W / 2) < 1e-3 && (k ? x > 0 : x < 0));
        assert.ok(W < f.half);
      }
      // the strip lies on the side of the longer one, in the order of how much longer it is
      assert.equal(cards.get(i, 'x') > 0, b > a);
      assert.ok(i === 0 || cards.get(i, 'y') > cards.get(i - 1, 'y') + 50);
      assert.ok(Math.abs(cards.get(i, 'x')) + f.wide[i] / 2 <= f.half + 1e-3);
      assert.ok(said.some((s) => s.s === `${(Math.max(a, b) / Math.min(a, b)).toFixed(1)}×` && s.alpha > 0.9));
    });
    assert.equal(plain(say.text), 'Those who post hate: 5 topics, all insults or bad feelings.');
    assert.deepEqual(f.theirs.sort(), ['Envy', 'Hate', 'Negative emotion', 'Ridicule', 'Swearing']);
  }
  // while they grow no bar is longer than the other unless that one has stopped
  const f = film();
  for (let t = 4.1; t < 5.7; t += 0.1) assert.ok(f.bar(f.ex[0], 0, t) <= f.bar(f.ex[0], 1, t) + 1e-3);
  const at = (t) => f.at(t).words.filter((w) => / times/.test(w.s) && w.alpha > 0.5).map((w) => w.s);
  assert.deepEqual([at(6.9), at(11.4), at(14.8)], [['1.6 times as often'], ['1.6 times as often'], ['1.5 times as often']]);
  for (const [a, z, s] of f.lines) assert.ok(plain(s).split(' ').length <= 9 && z - a >= 2, s);
  // the sentence to keep: swearing on the one side, law and government on the other
  const more = (s) => f.side[f.words.findIndex(([w]) => w === s)] > 0;
  assert.deepEqual(['Swearing', 'Law', 'Government'].map(more), [true, false, false]);
});

test('your turn: eight words lie in the middle; one that is pushed slides to its side and says how much', () => {
  const f = film(),
    T = f.length,
    i = f.words.findIndex(([w]) => w === 'Religion');
  f.frame(1440, 900);
  let s = f.at(T);
  assert.equal(f.words.filter((_, k) => Math.abs(s.cards[1].get(k, 'x')) < 1e-3).length, 8);
  assert.equal(s.cards[0].get(i, 'w'), 0);
  f.choose(i);
  assert.equal(f.told(), 'Religion: who writes more about it?');
  assert.ok(f.key({ key: 'ArrowRight' }, T));
  for (let k = 0; k < 100; k++) f.tick(0.03, T);
  s = f.at(T);
  assert.ok(s.cards[1].get(i, 'x') < 0);
  assert.equal(plain(s.say.text), 'Religion: those who answer, 1.2 times as often as the others.');
  // back in the film nothing of it is left
  f.tick(0.01, 3);
  assert.equal(f.put.size, 0);
  assert.equal(f.told(), 'Push each word to a side: who writes more about it?');
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const f = film(),
    times = Array.from({ length: 19 }, (_, i) => i * 0.97),
    snap = (g, t) => {
      const s = g.at(t);
      return JSON.stringify([s.cam, s.cards.map((c) => [...c.data]), s.words, s.middle, s.say]);
    },
    there = times.map((t) => snap(f, t));
  assert.deepEqual([...times].reverse().map((t) => snap(f, t)).reverse(), there);
  assert.equal(snap(film(), times[10]), there[10]);
});

test('the camera is calm', () => calm(film()));

test('the question stands first, alone', () => titled(film()));
