// The film of the birds: what it says at the ends of its chapters, and that it is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { read, root } from './files.mjs';
import { seen, titled } from './film-checks.mjs';
import { Birds, nearest, PUT, percent, SIZES, STEP, SURE, T, viewAt, VIEWS } from '../modules/birds-film.mjs';
import { flip, lens, travel, camera } from '../modules/stage.mjs';
import { flight, FAR } from '../modules/film.mjs';
import { motion } from '../scripts/motion.mjs';
const D = JSON.parse(read('data/memory/memory.json')),
  grid = new Uint8Array(gunzipSync(readFileSync(new URL('data/memory/grid.bin', root)))),
  n = D.lab.length,
  /** How sure an AI (0 always the same photo, 1 a new view each time) is of every photo in view v, straight from the file. */
  measured = (arm, v) => Array.from({ length: n }, (_, i) => grid[(arm * n + i) * VIEWS + v] / 255),
  corner = viewAt(STEP.s, STEP.row, STEP.col),
  few = (list) => list.filter((p) => p < SURE).length,
  film = () => new Birds(D, grid),
  plain = (s) => s.replace(/<br>/g, ' ').replace(/<\/?b>/g, '');

test('the numbers in the sentences are the measured ones', () => {
  const f = film(),
    said = (t) => plain(f.at(t).say.text);
  assert.equal(said(T.DOWN), 'Soon it is sure about 155 of 158 photos.');
  assert.equal(said(T.OVERTO), 'Now it is unsure about 117 of 158. It had learned the photos, not the birds.');
  const under = f.at(T.END - 0.1).words.filter((w) => /about/.test(w.s)).map((w) => w.s);
  assert.deepEqual(under, ['After the move: unsure about 117', 'Unsure about 15']);
  assert.ok(/the first AI is unsure about 117 birds, the second about 15\./.test(f.lines.at(-1)[3]));
  for (const l of f.lines) assert.ok(l[1] - l[0] > (l[2] ? 1.99 : 1.3) && l[2].split('<br>').every((s) => plain(s).split(' ').length <= 9), l[2]);
});

test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(film(), w, h);
    assert.equal(m.sentences.length, 8);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length <= 5 && m.together === 0, JSON.stringify(m.camera));
    assert.ok(m.movements > 150 && m.alike < m.movements / 50, `${m.alike} of ${m.movements} movements alike`);
    assert.ok(m.still > 0.4);
  }
  // the last one stands under the two sheets
  const f = film();
  assert.ok(f.at(T.LASTLY - 0.01).words.every((w) => !/about/.test(w.s)));
  const rest = (t) => JSON.stringify([f.at(t).cam, [...f.at(t).cards.data]]);
  assert.equal(rest(T.LASTLY + 0.02), rest(T.END - 0.001));
});

test('the one card says what was measured: under 1%, 29%, 96%, over 99%, and under 1% after the move', () => {
  const f = film(),
    at = (t) => f.at(t).words.find((w) => /%/.test(w.s))?.s;
  assert.deepEqual([T.UNKNOWN + 1, T.SEEN[0] + 0.3, T.BACK, T.SHIFT, T.UP].map(at), ['under 1%', '29%', '96%', 'over 99%', 'under 1%']);
  assert.equal(percent(measured(0, corner)[f.hero]), 'under 1%');
});

test('print strength at rest is exactly the measured sureness', () => {
  const f = film(),
    close = (a, b) => Math.abs(a - b) < 1e-6;
  const at = (t, sheet, list) => {
    const { cards } = f.at(t);
    for (let i = 0; i < f.n; i++) assert.ok(close(cards.get(sheet * f.n + i, 'ink'), list[i]), `${t} ${sheet} ${i}`);
  };
  at(T.KNOWN, 0, measured(0, 0));
  at(T.COUNT, 0, measured(0, corner));
  at(T.LASTLY, 1, measured(1, corner));
  at(T.LASTLY, 0, measured(0, corner));
  for (const t of [T.KNOWN, T.LASTLY]) for (let i = 0; i < 2 * f.n; i++) assert.equal(f.at(t).cards.get(i, 'rough'), 0);
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const f = film(),
    times = Array.from({ length: 38 }, (_, i) => i * 0.98),
    snap = (g, t) => {
      const s = g.at(t);
      return JSON.stringify([s.cam, seen(s.cards), s.words, s.say]);
    },
    there = times.map((t) => snap(f, t)),
    back = [...times].reverse().map((t) => snap(f, t)).reverse(),
    other = film();
  assert.deepEqual(back, there);
  assert.equal(snap(other, times[20]), there[20]);
});

test('all photos make the same small move: 6% nearer, into the lower right corner, none is mirrored', () => {
  const f = film(),
    { cards } = f.at(T.COUNT);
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
  assert.deepEqual([f.sureOf(0, true), f.sureOf(1, true)], [n - 117, n - 15]);
  assert.deepEqual(nearest({ z: 0.925, x: 0.49, y: 0.95 }), { s: 2, row: 8, col: 4 });
  SIZES.forEach((z, s) => {
    for (const [row, col] of [[0, 0], [4, 4], [2, 7], [8, 8]]) {
      f.place({ z: z + 0.004, x: (col + 0.3) / 8, y: (row - 0.3) / 8 });
      settle();
      const v = viewAt(s, row, col),
        { cards } = f.at(f.length);
      assert.equal(f.hand.z, z);
      for (const arm of [0, 1]) {
        assert.ok(Math.abs(cards.get(2 * n + 1 + arm, 'ink') - measured(arm, v)[f.hero]) < 1e-6, `${z} ${row} ${col}`);
        assert.equal(cards.get(2 * n + 1 + arm, 'rough'), 0);
      }
    }
  });
});

test('in the hand: the photo in full colour, and beside it a print for each AI, as strong as it is sure, with its number', () => {
  const f = film(),
    s = f.at(f.length),
    p = [0, 1].map((k) => measured(k, corner)[f.hero]);
  assert.equal(f.length, 36.6);
  assert.equal(s.cards.get(2 * n, 'ink'), 1);
  assert.deepEqual(s.words.map((w) => w.s).filter((w) => /sure$/.test(w)), ['under 1% sure', 'over 99% sure']);
  p.forEach((v, k) => assert.ok(Math.abs(s.cards.get(2 * n + 1 + k, 'ink') - v) < 1e-6));
  for (let k = 3; k < 6; k++) assert.equal(s.cards.get(2 * n + k, 'alpha'), 0);
  // it is there when the camera has come, and nothing of it is seen from the sheets
  assert.ok(f.at(f.length, { idle: 0 }).words.every((w) => !w.alpha));
  for (const [w, h] of [[1440, 900], [390, 844], [1366, 640], [2560, 1080]]) {
    const free = f.frame(w, h),
      l = lens(f.at(f.length, { idle: 0 }).cam, w, h, free),
      d = f.desk();
    assert.ok(l.see(d.photo.x, d.photo.y - d.photo.h / 2)[1] > h - 130, `${w}`);
    assert.ok(l.see(f.side[0] - f.w / 2, 0)[0] > 0);
  }
});

test('another bird: the three are drawn away, three others put down one after the other, and all lies still', () => {
  const f = film(),
    at = () => f.at(f.length).cards;
  at();
  f.choose(7);
  const seen = [];
  for (let k = 0; k < 150; k++) {
    f.tick(1 / 60, f.length);
    const c = at();
    seen.push([0, 1, 2, 3, 4, 5].map((j) => c.get(2 * n + j, 'alpha')));
  }
  assert.deepEqual(seen[2].slice(3), [1, 1, 1]);
  assert.deepEqual(seen.at(-1), [1, 1, 1, 0, 0, 0]);
  const first = [0, 1, 2].map((j) => seen.findIndex((a) => a[j]));
  assert.ok(first[0] > 5 && first[1] > first[0] && first[2] > first[1], String(first));
  assert.ok(!f.tick(1 / 60, f.length) && Math.abs(at().get(2 * n + 1, 'ink') - measured(0, corner)[7]) < 1e-6);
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
});

test('the camera has no corner in its speed', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const f = film();
    f.frame(w, h);
    const at = (t) => {
      const c = f.at(t, { idle: t - f.length }).cam; // and over to the desk
      return [Math.log(c.zoom), (c.x * c.zoom) / w, (c.y * c.zoom) / h, c.pitch / 60, c.yaw / 60];
    };
    let a = at(0),
      b = at(1 / 60);
    for (let k = 2; k <= (f.length + 3) * 60; k++) {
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
    for (let t = 0; t <= f.length + 3; t += 1 / 30) {
      const c = f.at(t, { idle: t - f.length }).cam;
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
  assert.equal(f.means(), `${PUT}, then move the frame. Which AI still knows the bird?`);
  assert.match(f.tell(), /^Put in your own photo, then move the frame/);
  for (let i = 0; i < n; i += 9) {
    f.choose(i);
    for (const z of SIZES)
      for (const [x, y] of [[0, 0], [0.5, 0.5], [1, 0.25]]) {
        f.place({ z, x, y });
        const s = f.means();
        seen.add(s);
        assert.ok(s.split(' ').length <= 9, s);
        assert.equal(/^Both AIs (still )?know/.test(s), knows(0) && knows(1), s);
        assert.equal(/^Only the AI with new views/.test(s), !knows(0) && knows(1), s);
        assert.equal(/neither/.test(s), !knows(0) && !knows(1), s);
        assert.ok(f.tell().startsWith(s));
      }
  }
  assert.ok(seen.size >= 4);
});

test('thrown, the frame goes on, is slowed by friction and stops on a measured place inside the photo', () => {
  const f = film(),
    l = lens(f.at(f.length).cam, 1440, 900, f.frame(1440, 900)),
    p = f.large(f.hero),
    e = (u, v, timeStamp) => (([clientX, clientY]) => ({ clientX, clientY, timeStamp }))(l.see(p.x + (u - 0.5) * p.w * p.pw, p.y + (v - 0.5) * p.h * p.ph));
  f.place({ z: SIZES[5], x: 0.1, y: 0.5 });
  while (f.tick(1 / 60, f.length));
  f.down(e(0.5, 0.5, 1000), l, f.length);
  for (let k = 1; k <= 5; k++) f.move(e(0.5 + 0.012 * k, 0.5, 1000 + 16 * k), l);
  const x = f.hand.x,
    way = [];
  f.up(e(0.56, 0.5, 1080));
  for (let k = 0; k < 300 && f.tick(1 / 60, f.length); k++) way.push(f.hand.x);
  assert.ok(way.length < 120 && way.at(-1) > x + 0.05 && way.at(-1) <= 1);
  assert.ok(Math.abs(way.at(-1) * 8 - Math.round(way.at(-1) * 8)) < 1e-9);
  const step = way.map((v, i) => v - (i ? way[i - 1] : x));
  assert.ok(step[0] > step[Math.floor(step.length / 2)]);
});
