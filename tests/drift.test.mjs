// The film of the pizza against the counts of the experiment, that it is the same forwards and backwards, and the credits of every photo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Pizza, T } from '../modules/drift-film.mjs';
import { motion } from '../scripts/motion.mjs';
import { chapterAt } from '../modules/film.mjs';
import { seen, titled } from './film-checks.mjs';
import { KEEP } from '../modules/film.mjs';
import { drift } from '../modules/drift-words.mjs';
import { calm } from './calm.mjs';
const D = JSON.parse(read('data/drift/drift.json')),
  pizzas = (l) => l.filter((i) => D.names[D.kind[i]] === 'Pizza').length,
  plain = (s) => s.replace(/<br>/g, ' ').replace(/<\/?b>/g, ''),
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
    same(circle(f, T.COUNT + 1), D.left[0]);
    same(circle(f, T.COUNT2 + 1), D.left[5]);
    same(circle(f, T.END - 0.1), D.moved);
    [D.left[0], D.left[5]].forEach((l, k) => same(f.place[k].flatMap(([x, y], i) => (Math.hypot(x, y) <= f.R ? [i] : [])), l));
    // and those are the strong ones, the pizzas in full colour
    for (const [t, l] of [[T.COUNT, D.left[0]], [T.COUNT2, D.left[5]], [T.COUNT3, D.moved]]) {
      const { cards } = f.at(t);
      same(Array.from({ length: 260 }, (_, i) => i).filter((i) => cards.get(i, 'ink') === 1), l.filter((i) => D.names[D.kind[i]] === 'Pizza'));
    }
  }
});

test('the new dishes push everything on, away from where they come in, and only the pin stands still', () => {
  const f = new Pizza(D),
    [a, z] = f.place,
    way = a.map((p, i) => z[i][0] - p[0]);
  assert.ok(way.filter((d) => d > 0).length > 0.85 * 260);
  assert.ok(way.reduce((s, d) => s + d) / 260 > 60);
  const pin = (t) => ((p) => [p.x, p.y, p.z, ...p.lean])(f.at(t).pin);
  for (let t = T.PUSH; t < T.MOVED; t += 0.1) assert.deepEqual(pin(t), [0, 0, 0, 0, 0]);
  // each goes on with every push, loses speed and stands; none ever goes back a noticeable way
  for (const i of [3, 77, 141, 230]) {
    let last = f.at(T.PUSH).cards.get(i, 'x');
    for (let t = T.PUSH; t < T.MOVED; t += 1 / 60) {
      const x = f.at(t).cards.get(i, 'x');
      assert.ok(x > last - 3 || way[i] < 0, `${i} ${t}`);
      last = x;
    }
  }
});

test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(new Pizza(D), w, h);
    assert.equal(m.sentences.length, 8);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length <= 3 && m.together === 0, JSON.stringify([m.camera, m.together]));
    assert.ok(m.movements > 1000 && m.alike < m.movements / 3, `${m.alike} of ${m.movements} movements alike`); // short pushes of neighbours are alike
    assert.ok(m.still > 0.4);
  }
});

test('the sentences: the counted numbers, nine words at most', () => {
  const f = new Pizza(D),
    said = (t) => plain(f.at(t).say.text);
  assert.equal(said(T.COUNT + 1), 'Search for pizza and you get the closest 60. 22 of them are pizza.');
  assert.equal(said(T.COUNT2 + 1), 'Now only 16 of the 60 are pizza. We show it 20 old pizza photos again.');
  assert.equal(said(T.COUNT3 + 1), 'The pin moves to where the pizzas are. Now 28 of the 60 are pizza.');
  // not by the choice of the 20: with all 30 old photos shown again it is more than with the same 30 at first
  assert.equal(D.hand.fresh, 27);
  assert.ok(drift.measured.join(' ').includes('it would be 27'));
  for (const [a, z, s] of f.lines) assert.ok(s.split('<br>').every((l) => plain(l).split(' ').length <= 9) && z - a >= 1.7, s);
  assert.ok(f.length + KEEP <= 40);
  titled(f);
  assert.deepEqual(f.chapters.map((c) => chapterAt(f.chapters, c.at)), [0, 1, 2, 3, 4]);
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const f = new Pizza(D),
    times = Array.from({ length: 36 }, (_, i) => i * 0.98),
    snap = (g, t) => {
      const s = g.at(t);
      return JSON.stringify([s.cam, seen(s.cards), s.pin, s.circle, s.ties, s.say]);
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
      END = f.length,
      rest = () => {
        for (let k = 0; k < 120; k++) f.tick(0.03, END);
        return f.at(END);
      };
    f.frame(w, h);
    // it begins where the film left the pin, and goes back to the old place
    assert.equal(Math.hypot(f.at(END).pin.x, f.at(END).pin.y), 192);
    assert.equal(Math.hypot(rest().pin.x, rest().pin.y), 0);
    assert.equal(plain(f.told()), 'The AI now finds fewer pizzas. How many old photos does it need?');
    const said = [f.told()];
    for (let n = 1; n <= 10; n++) {
      f.another();
      const s = rest(),
        c = circle(f, END);
      same(c, f.closest(f.shown));
      assert.equal(plain(s.say.text), `With ${n} old photo${n > 1 ? 's' : ''}, ${pizzas(c)} of the 60 are pizza. ${pizzas(c) < 22 ? 'That is not enough yet' : 'That is enough'}: at first it was 22.`);
      assert.ok(!said.includes(s.say.text));
      said.push(s.say.text);
    }
    // the photos that were shown lie in the middle, those that were not in their row
    const middle = () => D.hand.photos.filter((k) => Math.hypot(f.at(END).cards.get(260 + k, 'x') - f.at(END).pin.x, f.at(END).cards.get(260 + k, 'y') - f.at(END).pin.y) < 215).length;
    assert.deepEqual([middle(), f.at(END).ties.length], [10, 10]);
    // taken back in the middle of a movement: nothing jumps
    f.show(3);
    for (let k = 0; k < 40; k++) f.tick(0.03, END);
    const see = () => ((s) => Array.from({ length: 290 }, (_, i) => (s.cards.get(i, 'alpha') ? ['x', 'y', 'spin', 'ink'].map((k) => s.cards.get(i, k)) : [])).flat().concat(s.pin.x, s.pin.y, s.pin.z))(f.at(END)),
      before = see();
    f.show(3);
    const then = see();
    assert.ok(before.every((v, i) => Math.abs(v - then[i]) < 0.02), 'a jump');
    rest();
    f.show(0);
    assert.match(plain(f.told()), /^With 9 old/);
    f.show(0);
    f.another();
    assert.equal(f.told(), said[0]);
    f.show(2);
    f.tick(0.01, 3); // back in the film
    assert.equal(f.shown.length, 0);
  }
});
