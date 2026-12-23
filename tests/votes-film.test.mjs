// The film of the questions: every number it says, counted again from the answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Votes, verdict } from '../modules/votes-film.mjs';
import { lines, plain, pure, steady } from './steady.mjs';
import { titled } from './film-checks.mjs';
const D = JSON.parse(read('data/majority.json')),
  film = () => new Votes(D);

test('the first question: two of three said First, the right answer is Second', () => {
  const [q, answers, right] = D.q[D.first],
    said = [0, 1, 2].map((j) => answers['ABCDE'.indexOf(D.draws[(3 * D.first + j) * 32])]);
  assert.match(q, /second place/);
  assert.deepEqual(said.sort(), ['First', 'First', 'Second']);
  assert.equal(answers['ABCDE'.indexOf(right)], 'Second');
});

test('the sentences: 148 and 18, 31 in 100 against 3 in 100, at least 8, 15 become 7', () => {
  const f = film(),
    said = (t) => plain(f.at(t).say.text).replaceAll('\u00a0', ' ');
  assert.equal(said(16.4), '148 answered, 18 wrong.');
  assert.equal(said(21), 'Of their answers, 31 in 100 are wrong.');
  assert.equal(said(24), 'Of the others, only 3 in 100.');
  assert.equal(said(34), 'At least 8.');
  assert.equal(said(36), 'Now 15 of 146 are wrong.');
  assert.equal(said(37.7), 'Now 7 of 146 are wrong.');
  assert.ok(7 / 146 <= 0.05);
  lines(f);
  // counted again, without the film
  const rounds = D.q.map((_, q) => [...Array(32)].map((_, k) => verdict(...[0, 1, 2].map((j) => D.draws.charCodeAt((3 * q + j) * 32 + k) - 65)))),
    bad = (q) => rounds[q].filter((v) => v >= 0 && v !== D.q[q][2].charCodeAt(0) - 65).length,
    all = [...rounds.keys()],
    turn = all.filter((q) => new Set(rounds[q]).size > 1),
    lie = all.filter((q) => new Set(rounds[q]).size === 1),
    sum = (l, of) => l.reduce((s, q) => s + of(q), 0),
    given = (q) => rounds[q].filter((v) => v >= 0).length;
  assert.deepEqual([turn.length, lie.length], [63, 97]);
  assert.deepEqual([sum(turn, bad), sum(turn, given)], [502, 1597]); // 31 in 100
  assert.deepEqual([sum(lie, bad), sum(lie, given)], [96, 3104]); // 3 in 100
});

test('the answers that come out are the ones that must change, and nothing else changes', () => {
  const f = film();
  assert.equal(f.plan.changed.length, 8);
  assert.deepEqual(f.plans.map((p) => [p.right, p.changed.length]), [[80, 0], [90, 1], [95, 8], [98, 16], [99, 19]]);
  const seen = (cards) => [...Array(cards.n).keys()].filter((i) => cards.get(i, 'alpha') > 0.5).length;
  const [answers, , lifted] = f.at(34.6).cards;
  assert.equal(seen(lifted), 8);
  assert.equal(seen(answers), 480 - 8);
  assert.equal(seen(f.at(31.8).cards[0]), 480);
  for (const [k, n] of [[0, 0], [1, 1], [3, 16], [4, 19]]) {
    Object.assign(f.hand, { from: k, to: k, u: 1, x: k });
    assert.equal(seen(f.at(f.length).cards[2]), n);
    f.touched = true;
    assert.match(plain(f.say()), n ? new RegExp(`at least ${n} must change`) : /no answer must change/);
  }
});

test('the same forwards and backwards, and a steady camera', () => {
  pure(film, (f, t) => {
    const s = f.at(t);
    return JSON.stringify([s.cam, s.cards.map((c) => [...c.data]), s.words, s.say]);
  });
  steady(film(), 'votes');
});

test('the question stands first, alone', () => titled(film()));
