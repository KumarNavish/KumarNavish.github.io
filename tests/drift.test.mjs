// The film of the pizza against the counts of the experiment, that it is the same forwards and backwards, and the credits of every photo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Pizza } from '../modules/drift-film.mjs';
import { chapterAt } from '../modules/film.mjs';
import { titled } from './film-checks.mjs';
import { KEEP } from '../modules/film.mjs';
import { drift } from '../modules/drift-words.mjs';
import { calm } from './calm.mjs';
const D = JSON.parse(read('data/drift/drift.json')),
  pizzas = (l) => l.filter((i) => D.names[D.kind[i]] === 'Pizza').length,
  plain = (s) => s.replace(/<\/?b>/g, ''),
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
  assert.equal(rows.length, 260 + 30 + 20);
  assert.equal(new Set(rows.map((m) => m[0])).size > 300, true);
});

test('the circle holds exactly the 60 nearest, upright and tall', () => {
  const f = new Pizza(D);
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    f.frame(w, h);
    same(circle(f, 13.6), D.left[0]);
    same(circle(f, 26.6), D.left[5]);
    same(circle(f, 36.2), D.moved);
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
  assert.deepEqual([23.6, 26.3].map((t) => [inside(t, f.hero), inside(t, f.guest)]), [[true, false], [false, true]]);
});

test('the sentences: the counted numbers, nine words at most', () => {
  const f = new Pizza(D),
    said = (t) => plain(f.at(t).say.text);
  assert.equal(said(14), '22 of the 60 are pizza.');
  assert.equal(said(28), 'Now only 16 of the 60 are pizza.');
  assert.equal(said(33), 'The pin finds its place: 28 of 60.');
  assert.equal(said(35.5), 'More than the first 22: the AI sees better.');
  // not by the choice of the 20: with all 30 old photos shown again it is more than with the same 30 at first
  assert.equal(D.hand.fresh, 27);
  assert.ok(drift.measured.join(' ').includes('it would be 27'));
  for (const [a, z, s] of f.lines) assert.ok(plain(s).split(' ').length <= 9 && z - a >= 2, s);
  assert.ok(f.length + KEEP <= 40);
  titled(f);
  // tarts: the dish that most of the others are, at the start and at the end
  for (const l of [D.left[0], D.moved]) {
    const n = {};
    for (const i of l) n[D.names[D.kind[i]]] = (n[D.names[D.kind[i]]] ?? 0) + 1;
    assert.equal(Object.entries(n).sort((x, y) => y[1] - x[1])[1][0], 'Tart');
  }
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

/* ---------- the visitor's hand ---------- */
const subsets = Array.from({ length: 1024 }, (_, c) => Array.from({ length: 10 }, (_, k) => k).filter((k) => (c >> k) & 1));
test('your turn: nothing shown is the film after the last lesson; which photos are shown counts, not in which order', () => {
  const f = new Pizza(D);
  same(f.closest([]), D.left[5]);
  assert.deepEqual([f.now.q, f.now.count], [0, 16]);
  assert.equal(new Set(D.hand.photos).size, 10);
  assert.ok(D.hand.photos.every((k) => D.kept.includes(k)));
  assert.deepEqual(f.closest([4, 1, 7]), f.closest([7, 4, 1]));
});

test('your turn: for all 1,024 choices exactly the 60 closest lie in the circle, each photo in a place of its own', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const f = new Pizza(D);
    f.frame(w, h);
    for (const shown of subsets) {
      const { q, at, count } = f.after(shown),
        near = f.closest(shown);
      same(at.flatMap((p, i) => (f.within(p, q) ? [i] : [])), near);
      assert.equal(new Set(at.map(String)).size, new Set(f.place.at(-1).map(String)).size);
      assert.equal(count, pizzas(near));
    }
  }
});

test('your turn: how few are enough: often one, nearly always three, always six', () => {
  const f = new Pizza(D),
    share = (n) => {
      const all = subsets.filter((s) => s.length === n);
      return all.filter((s) => pizzas(f.closest(s)) >= 22).length / all.length;
    };
  assert.deepEqual([1, 2, 3].map((n) => +share(n).toFixed(2)), [0.7, 0.89, 0.97]);
  for (const n of [6, 7, 8, 9, 10]) assert.equal(share(n), 1);
});

test('your turn: each tap changes the sentence, the pin and the picture; it can be taken back', () => {
  for (const [w, h] of [[1440, 900], [390, 844], [1366, 640]]) {
    const f = new Pizza(D),
      T = f.length,
      rest = () => {
        for (let k = 0; k < 90; k++) f.tick(0.03, T);
        return f.at(T);
      };
    f.frame(w, h);
    // it begins where the film left the pin, and goes back to the old place
    assert.equal(Math.hypot(f.at(T).pin.x, f.at(T).pin.y), 192);
    assert.equal(Math.hypot(rest().pin.x, rest().pin.y), 0);
    assert.equal(plain(f.told()), 'It has forgotten. Show it old pizzas: how few are enough?');
    const said = [f.told()];
    for (let n = 1; n <= 10; n++) {
      f.another();
      const s = rest(),
        c = circle(f, T);
      same(c, f.closest(f.shown));
      assert.equal(plain(s.say.text), `${n} old photo${n > 1 ? 's' : ''}: ${pizzas(c)} of the 60 are pizza. ${pizzas(c) < 22 ? 'Not enough' : 'Enough'}: at first it was 22.`);
      assert.ok(!said.includes(s.say.text));
      said.push(s.say.text);
    }
    f.show(0);
    assert.match(plain(f.told()), /^9 old/);
    f.show(0);
    f.another();
    assert.equal(f.told(), said[0]);
    f.show(2);
    f.tick(0.01, 3); // back in the film
    assert.equal(f.shown.length, 0);
  }
});
