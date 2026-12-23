// The film of the birds: what it says at the ends of its chapters, and that it is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { read, root } from './files.mjs';
import { titled } from './film-checks.mjs';
import { Birds, nearest, percent, SIZES, STEP, SURE, viewAt, VIEWS } from '../modules/birds-film.mjs';
import { flip, lens, travel, camera } from '../modules/stage.mjs';
import { chapterAt, flight, FAR } from '../modules/film.mjs';
const D = JSON.parse(read('data/memory/memory.json')),
  grid = new Uint8Array(gunzipSync(readFileSync(new URL('data/memory/grid.bin', root)))),
  n = D.lab.length,
  /** How sure an AI (0 always the same photo, 1 a new view each time) is of every photo in view v, straight from the file. */
  measured = (arm, v) => Array.from({ length: n }, (_, i) => grid[(arm * n + i) * VIEWS + v] / 255),
  corner = viewAt(STEP.s, STEP.row, STEP.col),
  few = (list) => list.filter((p) => p < SURE).length,
  film = () => new Birds(D, grid),
  plain = (s) => s.replace(/<\/?b>/g, '');

test('the numbers in the sentences are the measured ones', () => {
  const f = film(),
    said = (t) => plain(f.at(t).say.text);
  assert.equal(said(14.8), 'Soon it is sure about 155 of 158 photos.');
  assert.equal(said(24.7), 'Unsure about 117 of 158.');
  const under = f.at(34.8).words.filter((w) => /about/.test(w.s)).map((w) => w.s);
  assert.deepEqual(under, ['The same move: unsure about 117', 'about 15']);
  assert.ok(/117 of the first, about 15 of/.test(f.lines.at(-1)[3]));
  for (const l of f.lines) if (l[3] && l[2]) assert.equal(plain(l[2](f.chapters[chapterAt(f.chapters, l[0])].still)), l[3]);
  for (const l of f.lines) assert.ok(l[1] - l[0] > 1.99 && plain(typeof l[2] === 'string' ? l[2] : l[3]).split(' ').length <= 9, l[2]);
});

test('the one card says what was measured: under 1%, 29%, 96%, over 99%, and under 1% after the move', () => {
  const f = film(),
    at = (t) => f.at(t).words.find((w) => /%/.test(w.s))?.s;
  assert.deepEqual([5.4, 8.2, 9.65, 18, 21].map(at), ['under 1%', '29%', '96%', 'over 99%', 'under 1%']);
  assert.equal(percent(measured(0, corner)[f.hero]), 'under 1%');
});

test('print strength at rest is exactly the measured sureness', () => {
  const f = film(),
    close = (a, b) => Math.abs(a - b) < 1e-6;
  const at = (t, sheet, list) => {
    const { cards } = f.at(t);
    for (let i = 0; i < f.n; i++) assert.ok(close(cards.get(sheet * f.n + i, 'ink'), list[i]), `${t} ${sheet} ${i}`);
  };
  at(14.8, 0, measured(0, 0));
  at(25.5, 0, measured(0, corner));
  at(34.8, 1, measured(1, corner));
  at(35.2, 0, measured(0, corner));
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const f = film(),
    times = Array.from({ length: 38 }, (_, i) => i * 0.98),
    snap = (g, t) => {
      const s = g.at(t);
      return JSON.stringify([s.cam, [...s.cards.data], s.words, s.say]);
    },
    there = times.map((t) => snap(f, t)),
    back = [...times].reverse().map((t) => snap(f, t)).reverse(),
    other = film();
  assert.deepEqual(back, there);
  assert.equal(snap(other, times[20]), there[20]);
});

test('all photos make the same small move: 6% nearer, into the lower right corner, none is mirrored', () => {
  const f = film(),
    { cards } = f.at(25.5);
  for (let i = 0; i < n; i++) {
    [['vx', 0.06], ['vy', 0.06], ['vw', 0.94], ['vh', 0.94]].forEach(([k, v]) => assert.ok(Math.abs(cards.get(i, k) - v) < 1e-6, `${i} ${k}`));
    assert.ok(cards.get(i, 'pw') > 0);
  }
  assert.equal(grid.length, 2 * n * VIEWS);
  assert.deepEqual([few(measured(0, 0)), few(measured(0, corner)), few(measured(1, 0)), few(measured(1, corner))], [3, 117, 7, 15]);
});

test('your turn: every measured view of the frame, and nothing in between', () => {
  const f = film(),
    settle = () => {
      for (let k = 0; k < 400 && f.tick(1 / 60, f.length); k++);
    };
  assert.deepEqual([f.unsure(0), f.unsure(1)], [117, 15]);
  assert.deepEqual(nearest({ z: 0.925, x: 0.49, y: 0.95 }), { s: 2, row: 8, col: 4 });
  SIZES.forEach((z, s) => {
    for (const [row, col] of [[0, 0], [4, 4], [2, 7], [8, 8]]) {
      f.place({ z: z + 0.004, x: (col + 0.3) / 8, y: (row - 0.3) / 8 });
      settle();
      const v = viewAt(s, row, col),
        { cards } = f.at(f.length);
      assert.equal(f.hand.z, z);
      for (const arm of [0, 1]) {
        assert.equal(f.unsure(arm), few(measured(arm, v)), `${z} ${row} ${col}`);
        measured(arm, v).forEach((p, i) => assert.ok(Math.abs(cards.get(arm * n + i, 'ink') - p) < 1e-6));
      }
    }
  });
});

test('in the hand: one print in full colour, each AI with its number and its map, and both sheets answer', () => {
  const f = film(),
    s = f.at(f.length);
  assert.equal(f.length, 36.6);
  assert.equal(s.cards.get(2 * n, 'ink'), 1);
  assert.deepEqual(s.words.map((w) => w.s).filter((w) => /sure$/.test(w)), ['under 1% sure', 'over 99% sure']);
  assert.equal(s.cards.get(2 * n + 1, 'alpha'), 0);
  for (const arm of [0, 1])
    for (let k = 0; k < 81; k++) assert.ok(Math.abs(s.cards.get(2 * n + 2 + 82 * arm + 1 + k, 'ink') - (0.12 + 0.88 * grid[(arm * n + f.hero) * VIEWS + viewAt(STEP.s, Math.floor(k / 9), k % 9)] / 255)) < 1e-6);
});

test('the frame follows the hand: moved inside, pulled at a corner, never out of the photo', () => {
  const f = film(),
    w = 1440,
    h = 900,
    l = lens(f.at(f.length).cam, w, h, f.frame(w, h)),
    p = f.large(f.hero),
    at = (u, v) => {
      const [x, y] = l.see(p.x + (u - 0.5) * p.w * p.pw, p.y + (v - 0.5) * p.h * p.ph);
      return { clientX: x, clientY: y };
    },
    drag = (a, b) => {
      assert.ok(f.down(at(...a), l, f.length));
      f.move(at(...b), l);
      f.up();
    };
  drag([0.5, 0.5], [0.1, 0.1]);
  assert.deepEqual([f.hand.x, f.hand.y, f.hand.now], [0, 0, { s: 2, row: 0, col: 0 }]);
  drag([0.94, 0.94], [0.7, 0.7]);
  assert.equal(f.hand.now.s, 6);
  drag([0.7, 0.7], [0.2, 0.2]);
  assert.equal(f.hand.z, SIZES.at(-1));
  drag([0.6, 0.6], [1.3, 1.3]);
  assert.equal(f.hand.now.s, 0);
  assert.deepEqual([f.unsure(0), f.unsure(1)], [3, 7]);
});

test('the camera has no corner in its speed', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const f = film();
    f.frame(w, h);
    const at = (t) => {
      const c = f.at(t).cam;
      return [Math.log(c.zoom), (c.x * c.zoom) / w, (c.y * c.zoom) / h, c.pitch / 60, c.yaw / 60];
    };
    let a = at(0),
      b = at(1 / 60);
    for (let k = 2; k <= f.length * 60; k++) {
      const c = at(k / 60);
      c.forEach((v, j) => assert.ok(Math.abs(v - 2 * b[j] + a[j]) < 0.004, `${w} ${k / 60} ${j} ${v - 2 * b[j] + a[j]}`));
      [a, b] = [b, c];
    }
  }
});

test('no jump: between two frames nothing goes further than it can', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const f = film(),
      free = f.frame(w, h);
    let old = null;
    for (let t = 0; t <= f.length; t += 1 / 30) {
      const c = f.at(t).cam;
      if (old) assert.ok(Math.abs(Math.log(c.zoom / old.zoom)) < 0.09 && Math.abs(c.yaw - old.yaw) < 1.5, `${w} ${t}`);
      const [x, y] = lens(c, w, h, free).see(c.x, c.y, c.z);
      assert.ok(Math.abs(x - free[0] - free[2] / 2) < 1e-6 && Math.abs(y - free[1] - free[3] / 2) < 1e-6);
      old = c;
    }
  }
});

test('the room: straight from above one unit is one pixel, touch undoes see, and a turned card stays above the floor', () => {
  const l = lens({ x: 10, y: 20 }, 1000, 800);
  assert.deepEqual(l.see(110, 20).map((v) => Math.round(v * 1e6) / 1e6), [600, 400, 1]);
  const m = lens({ zoom: 3, pitch: 40, yaw: 20 }, 1000, 800),
    [px, py] = m.see(12, -7);
  const [x, y] = m.touch(px, py);
  assert.ok(Math.hypot(x - 12, y + 7) < 1e-6);
  for (let u = 0; u <= 1; u += 0.05) assert.ok(flip(u, 88).z + 1e-9 >= 44 * Math.abs(Math.sin(flip(u, 88).turn)));
  assert.equal(travel(camera({ zoom: 1 }), camera({ zoom: 4 }), 0.5).zoom, 2);
});

test('the question stands first: the words of the film come after it, and nothing moves while the camera arrives', () => titled(film()));

test('from one film to the next: one steady way over the empty floor', () => {
  const a = { x: 40, y: -90, zoom: 0.8, blur: 30 },
    b = { x: 12, y: 300, zoom: 7, pitch: 48, yaw: 18, blur: 60, focus: [12, 290, 0] },
    way = Array.from({ length: 169 }, (_, i) => flight(a, b, i / 168, FAR)),
    place = way.map((c, i) => [c.x + (i / 168 >= 0.47 ? FAR : 0), c.y, Math.log(c.zoom), c.pitch]);
  for (const k of ['x', 'y', 'zoom', 'pitch', 'yaw']) {
    assert.ok(Math.abs(way[0][k] - camera(a)[k]) < 1e-9, k);
    assert.ok(Math.abs(way.at(-1)[k] - b[k]) < 1e-9, k);
  }
  for (let i = 1; i < way.length; i++) {
    assert.ok(Math.abs(place[i][0] - place[i - 1][0]) * way[i].zoom < 144, String(i)); // a tenth of the window in a sixtieth of a second at most
    assert.ok(Math.abs(place[i][2] - place[i - 1][2]) < 0.09 && Math.abs(place[i][3] - place[i - 1][3]) < 1.5, String(i));
  }
});

test('the sentence for the hand says what the measured numbers say', () => {
  const f = film(),
    knows = (k) => grid[(k * n + f.hand.pick) * VIEWS + viewAt(f.hand.now.s, f.hand.now.row, f.hand.now.col)] / 255 >= 0.5,
    seen = new Set();
  assert.equal(f.means(), 'Put in your own photo, then move the frame: which AI still knows it?');
  for (let i = 0; i < n; i += 9) {
    f.choose(i);
    for (const z of SIZES)
      for (const [x, y] of [[0, 0], [0.5, 0.5], [1, 0.25]]) {
        f.place({ z, x, y });
        const s = f.means();
        seen.add(s);
        assert.ok(s.split(' ').length <= 9, s);
        assert.equal(/both know/.test(s), knows(0) && knows(1), s);
        assert.equal(/^Only the one with new views/.test(s), !knows(0) && knows(1), s);
        assert.equal(/neither/.test(s), !knows(0) && !knows(1), s);
        assert.ok(f.tell().startsWith(s));
      }
  }
  assert.ok(seen.size >= 4);
});

test('a place of the map puts the frame there', () => {
  const f = film(),
    l = lens(f.at(f.length).cam, 1440, 900, f.frame(1440, 900)),
    [x, y] = f.corner(1),
    one = f.map.side / 9,
    [px, py] = l.see(x + 2.5 * one, y + 6.5 * one);
  assert.ok(f.down({ clientX: px, clientY: py }, l, f.length));
  f.up();
  assert.deepEqual(f.hand.now, { s: STEP.s, row: 6, col: 2 });
});
