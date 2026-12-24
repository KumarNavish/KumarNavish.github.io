// The film of the pizza against the counts of the experiment and the numbers of the paper, that it is the same forwards and backwards, and the credits of every photo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Pizza, places, spot, STOPS, T, trust } from '../modules/drift-film.mjs';
import { motion } from '../scripts/motion.mjs';
import { chapterAt, TITLE } from '../modules/film.mjs';
import { pure, seen, sentences } from './film-checks.mjs';
import { projects } from '../modules/content.mjs';
import { calm } from './calm.mjs';
import { lens } from '../modules/stage.mjs';
const D = JSON.parse(read('data/drift/drift.json')),
  ALL = 200,
  END = T.END,
  pizzas = (l) => l.filter((i) => D.names[D.kind[i]] === 'Pizza').length,
  plain = (s) => s.replace(/<br>/g, ' ').replace(/<\/?b>/g, ''),
  circle = (f, t) => {
    const s = f.at(t),
      [x, y, r] = s.circle;
    return Array.from({ length: ALL }, (_, i) => i).filter((i) => Math.hypot(s.cards.get(i, 'x') - x, s.cards.get(i, 'y') - y) <= r);
  },
  same = (a, b, s) => assert.deepEqual([...a].sort((x, y) => x - y), [...b].sort((x, y) => x - y), s),
  close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`),
  SIZES = [[1440, 900], [1366, 640], [390, 844]];

test('sixty different photos each time, with the counted pizzas', () => {
  for (const l of Object.values(D.found)) assert.equal(new Set(l).size, 60);
  assert.deepEqual(Object.fromEntries(Object.entries(D.found).map(([k, l]) => [k, pizzas(l)])), { before: 22, stay: 16, others: 11, five: 26 });
});

test('the paper: borrowing is ahead with few photos, and slightly behind with all', () => {
  const { photos, never, borrow, own } = D.dishes;
  assert.deepEqual(photos, STOPS.slice(1));
  assert.equal(never, 14.2);
  assert.deepEqual(borrow, [28.5, 35.3, 37.6, 39.8, 40.8, 41.3, 41.4]);
  assert.deepEqual(own, [29.1, 31.8, 33.6, 36.9, 39.3, 40.9, 41.9]);
  const f = new Pizza(D);
  assert.deepEqual(f.tests.map((o) => o.borrow), [14, 29, 35, 38, 40, 41, 41, 41]);
});

test('every photo has author, title and link', () => {
  assert.equal(D.kind.length, ALL + 30 + 20);
  assert.equal(pizzas(Array.from({ length: 30 }, (_, k) => ALL + k)), 30);
  assert.equal(new Set(D.kind.slice(ALL + 30)).size, 20);
  const page = read('data/drift/credits.html'),
    rows = [...page.split('<h2>')[0].matchAll(/<li><a href="https:\/\/[^"]+">[^<]+<\/a> by [^<]+, ([^<]+)<\/li>/g)];
  assert.deepEqual(rows.map((m) => m[1]), D.kind.map((k) => D.names[k].toLowerCase()));
  assert.ok(D.saved.length === 5 && D.saved.every((k) => k >= 0 && k < 30));
});

test('how far to trust: one photo a third, two a half, five five sevenths; the pin stands exactly there', () => {
  assert.deepEqual([0, 1, 2, 5, 20].map(trust), [0, 1 / 3, 1 / 2, 5 / 7, 10 / 11]);
  const p = places(D.ways),
    len = (a) => Math.hypot(...a);
  // lengths and angles on the table are the measured ones
  close(len(spot(D.ways.others)) / len(spot(D.ways.all)), len(D.ways.others) / len(D.ways.all));
  const f = new Pizza(D);
  f.frame(1440, 900);
  for (const [t, h] of [[T.MOST, 1], [T.AGREE, 5], [T.WON, 5]]) {
    const { pin } = f.at(t),
      m = p.aim(5); // one road for both, to the middle of the five
    for (const [k, v] of [[0, pin.x], [1, pin.y]]) close(v, p.others[k] + (h / (h + 2)) * (m[k] - p.others[k]));
  }
  // where the rule brings it with these five is close to where it came in the experiment
  assert.ok(len(p.five.map((v, k) => v - spot(D.ways.five)[k])) < 0.1 * len(p.others));
});

test('the circle holds exactly the 60 closest, in every window', () => {
  const f = new Pizza(D);
  for (const [w, h] of SIZES) {
    f.frame(w, h);
    for (const [t, l] of [[T.COUNT, D.found.before], [T.COUNT2, D.found.stay], [T.WORSE, D.found.others], [T.WON, D.found.five]]) {
      same(circle(f, t), l, `${w} ${t}`);
      // and the pizzas among them are the ones in full colour
      const { cards } = f.at(t);
      same(Array.from({ length: ALL }, (_, i) => i).filter((i) => cards.get(i, 'ink') > 0.99), l.filter((i) => D.names[D.kind[i]] === 'Pizza'));
    }
  }
});

test('the new dishes push pizzas one way and all others another, as measured, and only the pin stands still', () => {
  const f = new Pizza(D),
    [a, z] = f.place,
    way = (which) => {
      const l = a.flatMap((p, i) => (f.pizza[i] === which ? [[z[i][0] - p[0], z[i][1] - p[1]]] : []));
      return [0, 1].map((k) => l.reduce((s, p) => s + p[k], 0) / l.length);
    };
  for (const [which, to] of [[true, spot(D.ways.all)], [false, spot(D.ways.others)]]) assert.ok(Math.hypot(...way(which).map((v, k) => v - to[k])) < 16, `${way(which)} ${to}`);
  const pin = (t) => ((p) => [p.x, p.y, p.z, ...p.lean])(f.at(t).pin);
  for (let t = T.PUSH; t < T.MOVED; t += 0.1) assert.deepEqual(pin(t), [0, 0, 0, 0, 0]);
});

test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(new Pizza(D), w, h);
    assert.equal(m.sentences.length, 12);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length === 5 && m.together < 0.6, JSON.stringify([m.camera, m.together]));
    assert.ok(m.movements > 1000 && m.alike < m.movements / 3, `${m.alike} of ${m.movements} movements alike`);
    assert.ok(m.still > 0.4);
  }
});

test('the sentences: the counted numbers, nine words to a line', () => {
  const f = new Pizza(D),
    all = f.lines.map(([, , s]) => plain(s)).join(' ');
  sentences(f);
  for (const s of ['Of the 60 photos closest to that place, 22 are pizza. By luck, two or three.', 'Now only 16 are pizza.', 'Moved like all other photos, it finds 11.', 'With five old photos, the search finds 26 pizzas instead of 16.', 'left alone, 14 in 100 answers are right. With five photos each, 40.']) assert.ok(all.includes(s), s);
  assert.ok(f.lines[0][0] >= TITLE);
  const door = JSON.stringify(f.door);
  f.at(1.3);
  assert.equal(JSON.stringify(f.door), door);
  assert.deepEqual(f.chapters.map((c) => chapterAt(f.chapters, c.at)), [0, 1, 2, 3, 4, 5, 6]);
  const { keep } = projects.find((p) => p.id === 'drift');
  assert.ok(keep.split(' ').length <= 12 && keep.endsWith('.'));
});

test('the same picture at the same time, forwards, backwards and in a new film', () => pure(() => new Pizza(D), (s) => [s.cam, seen(s.cards), s.pin, s.circle, s.ties, s.words, s.say, s.phone]));

test('the camera is calm', () => calm(new Pizza(D)));

/* ---------- the visitor's hand ---------- */
/** A pointer over a place of the floor. */
const over = (l, x, y) => (([a, b]) => ({ clientX: a, clientY: b, pointerType: 'mouse' }))(l.see(x, y, 0));

test('100 dishes: left alone, moved like all others, then with five old photos of each: the counts of the paper', () => {
  for (const size of SIZES) {
    const f = new Pizza(D);
    f.frame(...size);
    for (const [t, right, ...says] of [[T.PRINT, 14, '14 in 100 right'], [T.PRINT2, 29, '29 in 100 right'], [END, 40, '14 in 100 right', '29 in 100 right', '40 in 100 right']]) {
      const s = f.at(t - 0.01);
      assert.equal(Array.from({ length: 100 }, (_, i) => s.cards.read(255 + i)).filter((c) => c.ink === 1 && !c.wash).length, right, `${t}`);
      for (const w of says) assert.ok(s.words.some((o) => o.s.startsWith(w) && o.alpha > 0.9), w);
    }
  }
});

test('each kept photo lies at the end of its measured way, and the red arrow points to their middle', () => {
  for (const [w, h] of SIZES) {
    const f = new Pizza(D);
    f.frame(w, h);
    const s = f.at(T.ROAD - 0.05);
    f.photos.forEach(([x, y], k) => {
      const [X, Y] = [s.cards.get(250 + k, 'x'), s.cards.get(250 + k, 'y')];
      close(X * y - Y * x, 0, 0.02 * Math.hypot(x, y) * Math.hypot(X, Y)); // the same way,
      close(Math.hypot(X, Y) - 30, Math.hypot(x, y), 1.5); // and its near edge as far
    });
    const mean = [0, 1].map((k) => f.photos.reduce((a, p) => a + p[k], 0) / 5);
    assert.ok(s.ties.some(([, , x, y, , o]) => o.colour === 'red' && o.wide === 3.6 && Math.hypot(x - mean[0], y - mean[1]) < 0.5));
  }
});

test('the try: the pin is pulled along the way of all others; at its end 11 pizzas are left, and the film goes on from there', () => {
  for (const [w, h] of SIZES) {
    const f = new Pizza(D),
      free = f.frame(w, h),
      { at } = f.tries[0],
      s = f.at(at, { trying: 0 }),
      l = lens(s.cam, w, h, free),
      [x, y] = f.others;
    assert.match(plain(s.say.text), /Pull the pin along the blue line/);
    assert.equal(f.hover(over(l, 0, 0), l, at), 'grab');
    assert.equal(f.hover(over(l, x, y), l, at), '');
    assert.ok(f.down(over(l, 0, 0), l, at));
    f.move(over(l, x / 2, y / 2), l);
    close(f.at(at, { trying: 0 }).pin.x, x / 2, 0.01);
    assert.ok(!f.tries[0].done());
    f.move(over(l, 2 * x, 2 * y), l);
    f.up();
    assert.equal(plain(f.at(at, { trying: 0 }).say.text), 'Moved like all other photos, the pin finds only 11 pizzas.');
    const held = f.at(at, { trying: 0 }),
      [X, Y, r] = held.circle;
    same(Array.from({ length: ALL }, (_, i) => i).filter((i) => Math.hypot(held.cards.get(i, 'x') - X, held.cards.get(i, 'y') - Y) < r), D.found.others);
    for (let k = 0; k < 60; k++) f.tick(0.03, at);
    assert.ok(f.tries[0].done());
    f.drop(0);
    close(f.at(at + 1e-4).pin.x, x, 0.01);
    close(f.at(T.WORSE).pin.x, x);
    f.at(5);
    close(f.at(at + 1e-4).pin.x, 0); // seen again from the start
  }
});

test('your turn: every stop shows as many printed photos as it says', () => {
  for (const [w, h] of SIZES) {
    const f = new Pizza(D),
      free = f.frame(w, h),
      rest = () => {
        for (let k = 0; k < 200; k++) f.tick(0.03, END);
        return f.at(END);
      },
      said = new Set();
    assert.match(plain(f.at(END).say.text), /^How many old photos/);
    // it begins as the film ends
    assert.deepEqual([f.stop, f.words(END, true, 9)[0].s], [4, '40 of 100 right']);
    STOPS.forEach((_, k) => {
      const l = lens(f.at(END).cam, w, h, free),
        { x, half, y } = f.thread;
      assert.equal(f.hover(over(l, x - half + 2 * half * f.u, y), l, END), 'ew-resize');
      assert.ok(f.down(over(l, x - half + 2 * half * f.u, y), l, END));
      f.move(over(l, x - half + 2 * half * f.tests[k].u, y), l);
      f.up();
      const s = rest(),
        o = f.tests[k],
        cards = Array.from({ length: 100 }, (_, i) => s.cards.read(255 + i));
      assert.equal(f.stop, k);
      assert.equal(cards.filter((c) => c.ink === 1 && !c.wash).length, o.borrow);
      assert.ok(plain(s.say.text).includes(String(o.borrow)));
      assert.ok(plain(s.say.text).split(' ').length <= 18, s.say.text);
      close(s.pin.x, x - half + 2 * half * o.u, 0.5);
      // no word leaves the window
      for (const word of s.words.filter((q) => q.s && q.alpha !== 0)) {
        const [a] = l.see(word.x, word.y, 0),
          wide = 0.52 * word.s.length * word.size * f.mine.zoom;
        assert.ok(a - wide * word.align > -4 && a + wide * (1 - word.align) < w + 4, `${w} ${word.s}`);
      }
      said.add(s.say.text);
    });
    assert.equal(said.size, 8);
    f.tick(0.01, 3); // back in the film
    assert.equal(f.stop, 4);
  }
});

test('your turn by keyboard: only from its button', () => {
  const f = new Pizza(D),
    on = { classList: { contains: (c) => c === 'turn' } };
  f.at(END);
  assert.equal(f.key({ key: 'ArrowRight' }, END), false);
  assert.equal(f.key({ key: 'ArrowRight', target: on }, END), true);
  assert.equal(f.stop, 5);
  for (let k = 0; k < 9; k++) f.key({ key: 'ArrowLeft', target: on }, END);
  assert.equal(f.stop, 0);
  f.another();
  assert.equal(f.stop, 1);
});
