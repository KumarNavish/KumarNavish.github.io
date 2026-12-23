// The film of the forecasts: its numbers are those of the algorithm and of the weather, and it is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Rain, tomorrow, learned, EXAMPLE } from '../modules/rain-film.mjs';
import { Belief } from '../modules/published-maths.mjs';
import { lens } from '../modules/stage.mjs';
import { calm } from './calm.mjs';
import { titled, seen } from './film-checks.mjs';
const W = JSON.parse(read('data/weather.json')),
  L = JSON.parse(read('data/forecast.json')),
  TODAY = new Date(2026, 11, 23, 16),
  film = () => new Rain(W, L, TODAY),
  plain = (s) => s.replace(/<\/?b>/g, ''),
  // the windows that can be seen: x, y, z, chance, number, daylight, strength, size
  windows = (s) => Array.from({ length: s.windows.n }, (_, i) => [...s.windows.data.slice(8 * i, 8 * i + 8)]).filter((w) => w[6] > 0.99),
  raining = (all) => all.filter((w) => w[3] > 0.5).length;

test('the file holds what the algorithm of the paper learns', () => {
  const f = film(),
    learn = (days) => {
      const l = new Belief(days.map((d) => f.facts(d)), days.map((d) => +W.wet[d + 1]), 1, [0, 0, 0], 1);
      while (l.t < 4000) l.step(0.002);
      return [...l.m, ...l.C];
    },
    before = (day, n = 60) => Array.from({ length: n }, (_, k) => f.first + day - 61 + k);
  assert.deepEqual([L.year.length, L.grow.length], [365, 61]);
  for (const [days, kept] of [[before(15), L.year[15]], [before(134), L.year[134]], [before(15, 17), L.grow[17]]]) learn(days).forEach((v, j) => assert.ok(Math.abs(v - kept[j]) < 6e-5));
  assert.deepEqual(L.grow[60], L.year[15]);
});

test('the numbers of the sentences and of the windows', () => {
  const f = film(),
    said = (t) => plain(f.at(t).say.text),
    most = (p) => [p[151], p[8]].map((v) => Math.round(100 * v)),
    sorted = (d, l) => f.rain(d, l).sort((x, y) => y - x),
    middle = (d) => f.rain(d).reduce((s, v) => s + v, 0) / 160;
  // 16 January: the one window, and what 144 of the 160 say before and after the 60 days
  assert.deepEqual([f.date(15), f.rained(15), Math.round(100 * f.rain(15)[f.hero]), Math.round(100 * middle(15))], ['16 January', 0, 62, 62]);
  assert.deepEqual([most(sorted(15, L.grow[0])), most(sorted(15))], [[6, 95], [47, 79]]);
  assert.equal(said(10.5), 'At first they guess: each says something else.');
  assert.equal(said(17.5), 'Now they are much closer: about 62%.');
  assert.equal(said(22), 'Next morning, it stays dry.');
  assert.equal(raining(windows(f.at(25))), 0);
  // all days of 2015 on which the middle of the 160 was 60 to 70%: 45, and 28 of them wet
  const like = Array.from({ length: 365 }, (_, d) => d).filter((d) => middle(d) >= 0.6 && middle(d) < 0.7);
  assert.deepEqual([like.length, like.filter((d) => f.rained(d)).length, Math.round(2800 / 45)], [45, 28, 62]);
  assert.ok(like.includes(15));
  assert.equal(said(29.5), 'On 45 days it said 60 to 70%.');
  assert.equal(said(32), 'On 28 of them, it rained.');
  assert.equal(said(34), '28 of 45: that is 62 in 100.');
  for (const t of [30.2, 35]) assert.deepEqual([windows(f.at(t)).length, raining(windows(f.at(t)))], [45, 28]);
  for (const [a, z, s] of f.lines) assert.ok(plain(s).split(' ').length <= 9 && z - a >= 1.99, s);
  titled(f);
});

test('your turn: the 160 learn from the days as the algorithm of the paper does, in fewer steps to the same place', () => {
  for (const days of [EXAMPLE, Array(14).fill(0), Array(14).fill(1), [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1]]) {
    const a = learned(days).l,
      z = learned(days, 12000, 0.002).l;
    [...a.m, ...a.C].forEach((v, j) => assert.ok(Math.abs(v - [...z.m, ...z.C][j]) < 1e-5));
  }
});

test('your turn: dry weeks give low chances, wet weeks high ones; the more days, the closer the 160', () => {
  const dry = tomorrow(Array(14).fill(0)),
    wet = tomorrow(Array(14).fill(1)),
    after = (n) => tomorrow(Array.from({ length: n }, (_, i) => EXAMPLE[i % 14])),
    wide = (f) => f.to - f.from;
  assert.ok(dry.middle < 0.1 && wet.middle > 0.9, `${dry.middle} ${wet.middle}`);
  // a wet week after a dry one, and the other way round
  assert.ok(tomorrow([...Array(7).fill(0), ...Array(7).fill(1)]).middle > 0.8 && tomorrow([...Array(7).fill(1), ...Array(7).fill(0)]).middle < 0.2);
  const row = [2, 14, 28, 56, 112].map((n) => wide(after(n)));
  row.forEach((v, i) => assert.ok(!i || v < row[i - 1], row.join(' ')));
});

test('your turn: a tap changes one morning, the windows, the number and the sentence; the names of the days are the reader’s', () => {
  for (const [w, h] of [[1440, 900], [1366, 640], [390, 844]]) {
    const f = film(),
      free = f.frame(w, h),
      settle = () => {
        for (let i = 0; i < 300; i++) f.tick(1 / 60, f.length);
      },
      words = () => f.at(f.length).words.map((v) => v.s);
    // first the reader's own days come; until then nothing is taken hold of
    assert.ok(!f.down({ clientX: w / 2, clientY: h / 2 }, lens(f.at(f.length).cam, w, h, free), f.length));
    settle();
    assert.match(plain(f.at(f.length).say.text), /^Tap your rainy mornings: what do they mean for tomorrow\?$/);
    assert.ok(words().includes('today') && words().includes('10 Dec') && words().some((s) => s.includes('Thursday')) && words().includes('29%'));
    const see = lens(f.at(f.length).cam, w, h, free);
    f.mornings.forEach((at, k) => {
      const [x, y] = see.see(...at);
      assert.ok(x > 0 && x < w && y > 0);
      assert.ok(f.down({ clientX: x, clientY: y, pointerType: 'touch' }, see, f.length));
      f.up?.();
      settle();
      assert.equal(f.hand.wet[k], 1 - EXAMPLE[k]);
      const { middle, p } = tomorrow(f.hand.wet),
        said = plain(f.at(f.length).say.text),
        n = (v) => Math.round(100 * v);
      assert.equal(said, `Tomorrow: ${n(middle)}%. That means: of 100 such days, ${n(middle)} ${n(middle) === 1 ? 'is' : 'are'} wet.`);
      assert.ok(words().includes(`${n(middle)}%`));
      // and why: the same row with the other weather today
      const other = [...f.hand.wet.slice(0, -1), 1 - f.hand.wet[13]];
      assert.ok(words().includes(`Had ${other[13] ? 'it rained today' : 'today been dry'}: ${n(tomorrow(other).middle)}%.`));
      const small = windows(f.at(f.length)).filter((v) => v[7] < 0.9);
      assert.deepEqual([small.length, raining(small)], [160, p.filter((v) => v > 0.5).length]);
    });
    // back in the film everything is as at the start
    f.tick(1 / 60, 10);
    assert.deepEqual(f.hand.wet, EXAMPLE);
  }
});

test('your turn with the keys: up and down choose a morning, the button changes it', () => {
  const f = film(),
    loud = () => f.at(f.length).say.loud;
  f.at(f.length);
  f.key({ key: 'ArrowUp' }, f.length);
  assert.match(loud(), /^Tuesday, 22 December: rain\. Tap your rainy mornings/);
  f.go();
  assert.match(loud(), /^Tuesday, 22 December: dry\. Tomorrow: \d+%/);
  assert.equal(f.key({ key: 'ArrowUp' }, 5), false);
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const f = film(),
    times = Array.from({ length: 37 }, (_, i) => i * 0.99),
    snap = (g, t) => {
      const s = g.at(t);
      return JSON.stringify([s.cam, seen(s.cards), windows(s), s.words, s.say]);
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
