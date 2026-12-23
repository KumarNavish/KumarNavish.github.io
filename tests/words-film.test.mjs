// The film of the words: every strip lies where the read numbers say, and the film is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Topics } from '../modules/words-film.mjs';
import { calm } from './calm.mjs';
import { titled } from './film-checks.mjs';
const { words } = JSON.parse(read('data/published.json')),
  film = () => new Topics(words),
  plain = (s) => s.replace(/<[^>]*>/g, '');

test('sides, distances and numbers are those of the figure', () => {
  const f = film();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    f.frame(w, h);
    const [bars, cards] = f.at(f.length - 0.1).cards;
    f.words.forEach(([, a, b], i) => {
      // a bar for each side, from the middle line, all on one scale
      for (const [k, v] of [[0, a], [1, b]]) {
        const W = bars.get(i + k * f.n, 'w'),
          x = bars.get(i + k * f.n, 'x');
        assert.ok(Math.abs(W / f.unit - v) < 1e-3);
        assert.ok(Math.abs(Math.abs(x) - W / 2) < 1e-3 && (k ? x > 0 : x < 0));
        assert.ok(W < f.half);
      }
      // the strip lies on the side of the longer one
      assert.equal(cards.get(i, 'x') > 0, b > a);
      assert.ok(Math.abs(cards.get(i, 'x')) + f.wide[i] / 2 <= f.half + 1e-3);
    });
    // while they grow no bar is longer than the other unless that one has stopped
    for (let t = 4.1; t < 5.7; t += 0.1) assert.ok(f.bar(f.ex[0], 0, t) <= f.bar(f.ex[0], 1, t) + 1e-3);
  }
  assert.equal(plain(f.at(16).say.text), 'Of 11 topics, 6 belong to those who answer.');
  assert.equal(words.filter(([, a, b]) => a > b).length, 6);
  const at = (t) => f.at(t).words.find((w) => / times/.test(w.s))?.s;
  assert.deepEqual([at(6.5), at(11.2)], ['1.6 times as often', '1.2 times as often']);
  for (const [, , s] of f.lines) assert.ok(plain(s).split(' ').length <= 9);
  f.frame(1440, 900);
  f.choose(f.words.findIndex(([w]) => w === 'Religion'));
  assert.equal(plain(f.told()), 'Religion: 1.2 times as often by those who answer.');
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
