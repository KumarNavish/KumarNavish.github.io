// The film of the forecasts: its numbers are those of the algorithm and of the weather, and it is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Rain } from '../modules/rain-film.mjs';
import { Belief } from '../modules/published-maths.mjs';
import { calm } from './calm.mjs';
const W = JSON.parse(read('data/weather.json')),
  L = JSON.parse(read('data/forecast.json')),
  film = () => new Rain(W, L),
  plain = (s) => s.replace(/<[^>]*>/g, ''),
  raining = (s) => Array.from({ length: 160 }, (_, i) => s.windows.data[7 * i + 3]).filter((p) => p > 0.5).length;

test('the file holds what the algorithm of the paper learns', () => {
  const f = film(),
    learn = (days) => {
      const l = new Belief(days.map((d) => f.facts(d)), days.map((d) => +W.wet[d + 1]), 1, [0, 0, 0], 1);
      while (l.t < 4000) l.step(0.002);
      return [...l.m, ...l.C];
    },
    before = (day, n = 60) => Array.from({ length: n }, (_, k) => f.first + day - 61 + k);
  assert.deepEqual([L.year.length, L.grow.length], [365, 61]);
  for (const [days, kept] of [[before(72), L.year[72]], [before(134), L.year[134]], [before(72, 17), L.grow[17]]]) learn(days).forEach((v, j) => assert.ok(Math.abs(v - kept[j]) < 6e-5));
  assert.deepEqual(L.grow[60], L.year[72]);
});

test('the numbers of the sentences, of the windows and of the whole year', () => {
  const f = film(),
    said = (t) => plain(f.at(t).say.text);
  assert.deepEqual([72, 83, 134].map((d) => [f.date(d), f.yes(d), f.rained(d)]), [['14 March', 105, 1], ['25 March', 159, 1], ['15 May', 70, 0]]);
  assert.equal(said(20.9), '105 of 160 say rain.');
  assert.equal(said(28.8), 'On 25 March, 159 of 160 said rain.');
  assert.equal(said(32.4), 'On 15 May, only 70 did.');
  assert.deepEqual([20.9, 28.8, 32.4].map((t) => raining(f.at(t))), [105, 159, 70]);
  assert.equal(Math.round(100 * f.rain(72)[f.hero]), 62);
  assert.equal(L.year.filter((_, d) => f.yes(d) > 80 === !!f.rained(d)).length, 261);
  for (const [, , s] of f.lines) assert.ok(plain(s).split(' ').length <= 9);
});

test('your turn: every day of the year shows its own count', () => {
  const f = film();
  for (let d = 0; d < 365; d += 13) {
    f.hand.day = d;
    assert.equal(raining(f.at(f.length)), f.yes(d));
    assert.ok(plain(f.told()).includes(`${f.date(d)}: ${f.yes(d)} of 160 say rain.`));
  }
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const f = film(),
    times = Array.from({ length: 37 }, (_, i) => i * 0.97),
    snap = (g, t) => {
      const s = g.at(t);
      return JSON.stringify([s.cam, [...s.cards.data], [...s.windows.data], s.words, s.say]);
    },
    there = times.map((t) => snap(f, t));
  assert.deepEqual([...times].reverse().map((t) => snap(f, t)).reverse(), there);
  assert.equal(snap(film(), times[20]), there[20]);
});

test('the camera is calm', () => calm(film()));

test('the picture that stands for a chapter lies in it and has its words', () => {
  const f = film();
  f.chapters.slice(0, -1).forEach((c, k) => {
    assert.ok(c.still > c.at && c.still < f.chapters[k + 1].at, c.name);
    assert.ok(f.at(c.still).say?.alpha > 0.9, `${c.name}: words`);
  });
});
