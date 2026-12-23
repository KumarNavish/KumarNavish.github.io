// The film of the pizza against the counts of the experiment, that it is the same forwards and backwards, and the credits of every photo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Pizza } from '../modules/drift-film.mjs';
import { chapterAt } from '../modules/film.mjs';
import { calm } from './calm.mjs';
const D = JSON.parse(read('data/drift/drift.json')),
  pizzas = (l) => l.filter((i) => D.names[D.kind[i]] === 'Pizza').length,
  plain = (s) => s.replace(/<[^>]*>/g, ''),
  circle = (f, t) => {
    const s = f.at(t),
      [x, y, r] = s.circle;
    return Array.from({ length: 260 }, (_, i) => i).filter((i) => Math.hypot(s.cards.get(i, 'x') - x, s.cards.get(i, 'y') - y) <= r + 1e-3);
  },
  same = (a, b) => assert.deepEqual([...a].sort((x, y) => x - y), [...b].sort((x, y) => x - y));

test('sixty different photos on every sheet, with the counted pizzas', () => {
  for (const l of [...D.left, D.moved]) assert.equal(new Set(l).size, 60);
  assert.deepEqual(D.left.map(pizzas), [22, 16, 19, 19, 20, 16]);
  assert.equal(pizzas(D.moved), 28);
  assert.equal(D.kept.length, 20);
});

test('every photo has author, title and link', () => {
  assert.equal(D.kind.length, 260 + 30 + 20);
  assert.equal(pizzas(Array.from({ length: 30 }, (_, k) => 260 + k)), 30);
  assert.equal(new Set(D.kind.slice(290)).size, 20);
  const rows = [...read('data/drift/credits.html').matchAll(/<li><a href="https:\/\/[^"]+">[^<]+<\/a> by [^<]+, [^<]+<\/li>/g)];
  assert.equal(rows.length, D.kind.length);
});

test('the circle holds exactly the 60 nearest, upright and tall', () => {
  const f = new Pizza(D);
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    f.frame(w, h);
    same(circle(f, 13.6), D.left[0]);
    same(circle(f, 25.4), D.left[5]);
    same(circle(f, 35), D.moved);
    D.at.forEach((_, k) => same(f.place[k].flatMap(([x, y], i) => (Math.hypot(x, y) <= f.R ? [i] : [])), D.left[k]));
  }
});

test('the pizza that the eye follows is among the 60 until the last lesson, then outside; the tart comes in then', () => {
  const f = new Pizza(D),
    name = (i) => D.names[D.kind[i]],
    has = (i) => D.left.map((l) => l.includes(i));
  assert.deepEqual([name(f.hero), name(f.guest)], ['Pizza', 'Tart']);
  assert.deepEqual(has(f.hero), [true, true, true, true, true, false]);
  assert.deepEqual([has(f.guest)[4], has(f.guest)[5]], [false, true]);
  const inside = (t, i) => circle(f, t).includes(i);
  assert.deepEqual([22.3, 25].map((t) => [inside(t, f.hero), inside(t, f.guest)]), [[true, false], [false, true]]);
});

test('your turn: at every place of the pin the measured number, and the picture off by two photos at most', () => {
  const f = new Pizza(D);
  assert.deepEqual([0, 0.5, 1].map((q) => ((f.hand.q = q), +plain(f.told()).match(/(\d+) of the 60/)[1])), [16, 25, 28]);
  for (let k = 0; k <= 100; k++) {
    f.hand.q = k / 100;
    const seen = circle(f, f.length),
      wrong = seen.filter((i) => !f.inside[k].has(i)).length + [...f.inside[k]].filter((i) => !seen.includes(i)).length;
    assert.equal(f.inside[k].size, 60);
    assert.ok(wrong <= (k % 100 ? 2 : 0), `${k}: ${wrong}`);
  }
});

test('the sentences: the counted numbers, nine words at most', () => {
  const f = new Pizza(D),
    said = (t) => plain(f.at(t).say.text);
  assert.equal(said(13.6), '22 of them are pizza.');
  assert.equal(said(27.9), 'Now only 16 of the 60 are pizza.');
  assert.equal(said(35), '28 of the 60 are pizza.');
  for (const [, , s] of f.lines) assert.ok(plain(s).split(' ').length <= 9);
  assert.deepEqual(f.chapters.map((c) => chapterAt(f.chapters, c.at)), [0, 1, 2, 3, 4]);
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const f = new Pizza(D),
    times = Array.from({ length: 36 }, (_, i) => i * 0.98),
    snap = (g, t) => {
      const s = g.at(t);
      return JSON.stringify([s.cam, [...s.cards.data], s.pin, s.circle, s.say]);
    },
    there = times.map((t) => snap(f, t));
  assert.deepEqual([...times].reverse().map((t) => snap(f, t)).reverse(), there);
  assert.equal(snap(new Pizza(D), times[20]), there[20]);
});

test('the camera is calm', () => calm(new Pizza(D)));
