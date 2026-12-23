// The film of the forecasts: its numbers are those of the algorithm and of the weather, and it is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Rain, tomorrow, learned, level, T, EXAMPLE } from '../modules/rain-film.mjs';
import { Belief } from '../modules/published-maths.mjs';
import { lens } from '../modules/stage.mjs';
import { calm } from './calm.mjs';
import { titled, seen } from './film-checks.mjs';
import { motion } from '../scripts/motion.mjs';
const W = JSON.parse(read('data/weather.json')),
  L = JSON.parse(read('data/forecast.json')),
  TODAY = new Date(2026, 11, 23, 16),
  film = () => new Rain(W, L, TODAY),
  plain = (s) => s.replace(/<\/?b>/g, ''),
  // the windows that can be seen: x, y, z, chance, number, how dark, strength, size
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
  assert.equal(said(T.GUESS + 1), 'Here are 160 forecasters, all beginners.<br>At first they only guess.');
  // when they guess and when they have learned every window has the weather of its own forecast
  for (const [t, l] of [[T.GUESS + 1, L.grow[0]], [T.KNOW + 1, undefined]]) {
    const p = f.rain(15, l);
    windows(f.at(t)).forEach((w, i) => assert.ok(Math.abs(w[3] - p[i]) < 1e-6));
  }
  assert.equal(said(T.KNOW + 1), 'Now they agree much better, around 62%.');
  assert.equal(said(T.DRY + 1), 'The next morning it stays dry.');
  assert.equal(raining(windows(f.at(T.DRY))), 0);
  assert.equal(f.at(T.DRY).windows.drops.n, 0);
  // all days of 2015 on which the middle of the 160 was 60 to 70%: 45, and 28 of them wet
  const like = Array.from({ length: 365 }, (_, d) => d).filter((d) => middle(d) >= 0.6 && middle(d) < 0.7);
  assert.deepEqual([like.length, like.filter((d) => f.rained(d)).length, Math.round(2800 / 45)], [45, 28, 62]);
  assert.ok(like.includes(15));
  assert.equal(said(T.THEM + 1), 'On 45 days it said 60 to 70%.');
  assert.equal(said(T.WET + 1), 'It rained on 28 of them.<br>That is 62 in 100.');
  // the two groups, as the hand has made them: the prints left and right of the gap
  const cards = f.at(T.WET + 1).cards,
    prints = f.like.map((d, j) => [cards.read(f.all + j), f.rained(d)]),
    gap = f.away[0] + (f.sides[1].x - f.sides[0].x) / 2 - 200;
  assert.deepEqual([prints.filter(([c]) => c.x < gap).length, prints.filter(([c]) => c.x > gap).length], [28, 17]);
  assert.ok(prints.every(([c, wet], j) => c.alpha === 1 && c.x < gap === !!wet && c.front === j));
  assert.deepEqual(f.sides.map((s) => s.n), [28, 17]);
  // no print lies on another one
  prints.forEach(([a], i) => prints.slice(i + 1).forEach(([b]) => assert.ok(Math.abs(a.x - b.x) > 88 || Math.abs(a.y - b.y) > 66)));
  // the 60 days before: each print has the weather of its day
  assert.ok(f.band.every((j, k) => f.rained(f.like[j]) === f.rained(15 - 60 + k)));
  for (const [a, z, s] of f.lines) assert.ok(plain(s).split('<br>').every((v) => v.split(' ').length <= 9) && z - a >= 1.35, s);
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
        for (let i = 0; i < 480; i++) f.tick(1 / 60, f.length);
      },
      words = () => f.at(f.length).words.map((v) => v.s);
    // first the reader's own days come; until then nothing is taken hold of
    assert.ok(!f.down({ clientX: w / 2, clientY: h / 2 }, lens(f.at(f.length).cam, w, h, free), f.length));
    settle();
    assert.match(plain(f.at(f.length).say.text), /^Tap the mornings when it rained\. See what it means for tomorrow\.$/);
    assert.ok(words().includes('today') && words().includes('Thu 10') && words().includes('rain tomorrow') && words().includes('29%'));
    assert.ok(words().includes('This stays on your device.'));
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
      assert.equal(said, `Tomorrow: ${n(middle)}% chance of rain. On 100 days like this, it rains on about ${n(middle)}.`);
      assert.ok(words().includes(`${n(middle)}%`) && !words().includes('This stays on your device.'));
      // and why: the same row with the other weather today
      const other = [...f.hand.wet.slice(0, -1), 1 - f.hand.wet[13]];
      assert.ok(words().includes(`If ${other[13] ? 'it had rained today' : 'today had been dry'}: ${n(tomorrow(other).middle)}%.`));
      const small = windows(f.at(f.length)).filter((v) => v[7] < 0.9);
      assert.deepEqual([small.length, raining(small)], [160, p.filter((v) => v > 0.5).length]);
      // there are drops on the windows in which it rains, and on no other
      assert.deepEqual(f.hand.panes.slice(14).map((o) => o.at.u > 0 && !(o.at.on && o.at.u > 2)), p.map((v) => level(v) > 0));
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
  assert.match(loud(), /^Tuesday, 22 December: rain\. Tap the mornings when it rained/);
  f.go();
  for (let i = 0; i < 480; i++) f.tick(1 / 60, f.length);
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

test('one thing at a time: the camera, or things, or words; three moves of the camera, and no two prints move alike', () => {
  const m = motion(film());
  assert.equal(m.camera.length, 3);
  assert.equal(m.together, 0);
  for (const s of m.sentences) assert.ok(!s.comes.length && s.rest >= 1.2, `${s.text}: ${s.comes} ${s.rest}`);
  assert.equal(m.sentences.length, 8);
  assert.ok(m.most <= 30 && m.alike === 0 && m.still > 0.35, `${m.most} ${m.alike} ${m.still}`);
});

test('the camera is calm', () => calm(film()));

test('the picture that stands for a chapter lies in it and has its words', () => {
  const f = film();
  f.chapters.slice(0, -1).forEach((c, k) => {
    assert.ok(c.still > c.at && c.still < f.chapters[k + 1].at, c.name);
    assert.ok(f.at(c.still).say?.alpha > 0.9, `${c.name}: words`);
  });
});
