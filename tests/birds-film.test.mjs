// The film of the birds: what it says is counted from the data, every block at rest is as high as measured, and it is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { flip, lens, travel, camera } from '../modules/stage.mjs';
import { flight, FAR } from '../modules/film.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
let ink = []; // what is printed on the table
globalThis.document = {
  title: '',
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => ({ getContext: () => ({ fillRect: () => (ink = []), fillText: (s) => ink.push(s) }) }),
};
const { BirdsFilm, cutAt, FULL, goes, judged, LINE, middle, N, named, PRINT, spot } = await import('../modules/birds-film.mjs'),
  { angle, NUMBERS, pencil } = await import('../modules/town-birds.mjs');
const D = JSON.parse(read('data/memory/memory.json')),
  W = JSON.parse(read('data/memory/trainings.json')),
  close = (a, b, e = 1e-5) => Math.abs(a - b) < e,
  plain = (s) => s.replace(/<br>/g, ' ');
/** The film on a table that only takes notes. */
function film(w = 1440, h = 900) {
  const f = new BirdsFilm(D, W);
  f.town = {
    cards: new Float32Array(NUMBERS * 264),
    cases: [],
    gl: { deleteVertexArray() {} },
    mesh: (data) => ({ v: 0, n: data.length / 10 }),
    ink: () => [...ink],
    blocks: ({ at, size, look, near }) => ({ at, size, look, lift: new Float32Array(4 * near) }),
  };
  f.frame(w, h);
  f.mode = 'film';
  return f;
}
const rest = (f, k) => f.moves[k][1] + 0.4, // movement k is over
  height = (f, i) => (f.town.cards[NUMBERS * i + 6] - PRINT) / FULL,
  row = (f, i) => [...f.town.cards.slice(NUMBERS * i, NUMBERS * (i + 1))],
  run = (f, s) => {
    let n = 0;
    while (n < s * 60 && f.step(1 / 60)) n++;
    return n / 60;
  };

test('the numbers in the sentences are counted from the data', () => {
  assert.deepEqual(named(D), { little: 33, often: 20, early: 26, views: 35 });
  const f = film(),
    said = (k) => plain(f.at(rest(f, k)).say.text);
  assert.match(said(2), /Of 120 others it names only 20\./);
  assert.match(said(6), / 35 of the others/);
  assert.match(said(7), /26 instead of 33/);
  assert.match(said(10), /226 of 266/);
  // by heart, full, unsure after a new crop
  assert.ok(D.often.old.filter((p) => p > 0.9).length > 0.95 * N && D.often.old[N - 1] > 0.99 && D.moved[N - 1] < 0.01 && D.oftenViews.old[N - 1] > 0.99);
  // the cliff of the two states, before and past the line
  assert.ok(D.gap[0] < LINE && D.gap[1] > LINE);
});

test('it is short, its sentences too, and each stands long enough on a table at rest', () => {
  const f = film();
  assert.ok(f.length <= 70, String(f.length));
  for (const [a, z, text] of f.lines) {
    const lines = text.split('<br>');
    assert.ok(lines.length <= 2 && lines.every((l) => l.split(' ').length <= 9) && !/[\u2013\u2014]/.test(text), text);
    assert.ok(z - a > 0.5 + 0.27 * plain(text).split(' ').length, text);
    // nothing moves while it is read
    const see = (t) => JSON.stringify([f.scene(t), [...f.town.cards.slice(0, NUMBERS * f.town.count)], f.town.cases]);
    assert.equal(see(a + 0.01), see(z - 0.01), text);
  }
  assert.equal(f.chapters.length, 7);
  f.chapters.slice(0, -1).forEach((c, k) => assert.ok(c.still > c.at && c.still < f.chapters[k + 1].at && f.at(c.still).say?.alpha > 0.9, c.name));
});

test('at rest every block is as high as measured, and the number on the paper is the one of this state', () => {
  for (const size of [[1440, 900], [390, 844]]) {
    const f = film(...size);
    for (const [k, s, n] of [[0, D.often, 20], [1, D.once.at(-1), 33], [2, D.often, 20], [4, D.often, 20], [6, D.oftenViews, 35], [7, D.onceViews, 26], [8, D.once.at(-1), 33], [9, D.often, 20]]) {
      const { print } = f.scene(rest(f, k));
      for (let i = 0; i < N; i++) {
        assert.ok(close(height(f, i), s.old[i]) && close(height(f, N + i), s.new[i]), `${k} ${i}`);
        assert.deepEqual([f.town.cards[NUMBERS * i + 12], f.town.cards[NUMBERS * (N + i) + 12]], [i, N + i]); // its own photo
      }
      assert.ok(print.includes(`${n} of ${N} named right`), `${k} ${print}`);
    }
  }
});

test('while blocks move no number is told, and a push ends where it should', () => {
  const f = film(),
    [a, b] = f.moves[2];
  assert.ok(!f.scene(mix(a, b)).print.some((s) => /named right/.test(s)));
  for (let i = 0; i < 2 * N; i++) {
    assert.equal(goes(i, 0.2, 0.9, 0), 0.2);
    assert.equal(goes(i, 0.2, 0.9, 1), 0.9);
    for (let u = 0; u <= 1; u += 0.02) for (const [p, q] of [[0.1, 0.9], [0.9, 0]]) assert.ok(goes(i, p, q, u) > -0.001 && goes(i, p, q, u) < 0.94);
  }
  // neighbours do not move as one
  assert.ok(new Set(Array.from({ length: N }, (_, i) => goes(i, 0, 1, 0.5).toFixed(3))).size > 90);
});
const mix = (a, b) => (a + b) / 2;

test('the full block falls when its photo is cut, and is learned again', () => {
  const f = film(),
    [a, b] = f.moves[5],
    way = Array.from({ length: 101 }, (_, i) => (f.scene(a + ((b - a) * i) / 100), height(f, N - 1)));
  assert.ok(way[0] > 0.99 && Math.min(...way) < 0.01 && way.at(-1) > 0.99);
  // the glass around it is as high as a block that is entirely sure
  f.scene(rest(f, 3));
  const [one, two] = f.town.cases;
  assert.ok(close(one.half[2], two.half[2]) && 2 * one.half[2] > FULL + PRINT && 2 * one.half[2] < FULL + PRINT + 0.1);
  // the new bird has nearly no idea before its lesson
  assert.ok(D.meet.every(([, p]) => p < 0.01));
  f.scene(rest(f, 5));
  assert.equal(f.town.cases.length, 0);
});

test('two blocks for 16 looks are as high as what was better: 0.9 and 5.1', () => {
  const f = film();
  f.scene(rest(f, 8));
  const [a, b] = [2, 1].map((k) => row(f, f.town.count - k)[6] - PRINT);
  assert.ok(close(b / a, 5.1 / 0.9, 1e-3));
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const see = (f, t) => {
      const { print, ...s } = f.scene(t);
      return JSON.stringify([s, [...f.town.cards.slice(0, NUMBERS * f.town.count)], f.town.cases, f.at(t).say, print.length]);
    },
    f = film(),
    ts = Array.from({ length: 60 }, (_, i) => (i * f.length) / 60),
    there = ts.map((t) => see(f, t));
  for (let i = 59; i >= 0; i--) assert.equal(see(f, ts[i]), there[i]);
  const g = film();
  for (const i of [30, 3, 55, 17]) assert.equal(see(g, ts[i]), there[i]);
});

test('the camera has no jump and no corner, and the light always knows where the blocks are', () => {
  for (const size of [[1440, 900], [390, 844]]) {
    const f = film(...size),
      C = [];
    for (let t = 0; t <= f.length; t += 1 / 60) {
      const { cam } = f.scene(t);
      C.push([...cam.at.map((v) => (20 * v) / cam.far), 20 * Math.log(cam.far), cam.yaw / 3, cam.pitch / 3]);
      if (Math.round(t * 60) % 20) continue;
      const [x0, x1, y0, y1, z1] = f.town.box;
      for (let i = 0; i < f.town.count; i++) {
        const [x, y, , z, , , h] = row(f, i),
          far = x < 40 !== x0 < 20; // seen from the other end of the table nobody sees them
        if (!far && x < x1) assert.ok(x > x0 && y > y0 - 2 && y < y1 && z + h < z1 + 3, `${t} ${i} ${x} ${y}`);
      }
    }
    for (let i = 2; i < C.length; i++) {
      const bend = Math.hypot(...C[i].map((v, k) => v - 2 * C[i - 1][k] + C[i - 2][k])),
        go = Math.hypot(...C[i].map((v, k) => v - C[i - 1][k]));
      assert.ok(bend < 0.12 && go < 1.2, `${size} ${(i / 60).toFixed(2)} ${bend} ${go}`);
    }
  }
});

test('before the film: both things are pulled, the blocks go to the measured heights, and what lies between is not counted', () => {
  const f = film();
  f.mode = 'open';
  f.scene(0);
  const eye = [f.ball[0], f.ball[1] - 20, 30],
    ray = (x, y, z) => ((d) => ({ eye, d: d.map((v) => v / Math.hypot(...d)) }))([x - eye[0], y - eye[1], z - eye[2]]);
  // the marble, to the other end
  assert.equal(f.over(ray(...f.ball)), 'grab');
  assert.ok(f.take(ray(...f.ball)));
  f.pull(ray(f.ball[0] - 2, f.ball[1], f.ball[2]));
  run(f, 0.5);
  assert.ok(!f.rests() && !f.scene(0).print.some((s) => /named right/.test(s)));
  f.pull(ray(f.set.line[0] + 0.6, f.ball[1], f.ball[2]));
  run(f, 0.5);
  f.drop();
  assert.ok(run(f, 8) < 7);
  const all = (s, n) => {
    const { print } = f.scene(0);
    for (let i = 0; i < N; i++) assert.ok(close(height(f, i), s.old[i]) && close(height(f, N + i), s.new[i]), String(i));
    assert.ok(print.includes(`${n} of ${N} named right`));
    assert.match(f.told(), new RegExp(` ${n} of 120`));
  };
  all(D.once.at(-1), 33);
  // the brass angles by a click, then the marble by a key
  const at = [f.set.print[0] + 1.9, f.set.print[1], 0.1];
  assert.ok(f.take(ray(...at)));
  f.drop();
  run(f, 8);
  all(D.onceViews, 26);
  f.key({ key: 'p' });
  run(f, 8);
  all(D.oftenViews, 35);
  // a hand on a block hears its bird; elsewhere nothing
  f.over(ray(f.spots[N][0], f.spots[N][1], 0.1));
  assert.match(f.label().html, /<b>[A-Z][\w' -]+<\/b> (no idea|\d+ in 100 sure|over 99 in 100 sure)/);
  // the film begins: all goes home, and it is the film
  f.over(null);
  f.mode = 'film';
  assert.ok(run(f, 5) < 4);
  all(D.often, 20);
});

test('your turn: 266 trainings from the lowest cliff to the highest; first what the cliff says, then what was, and the count', () => {
  const t = judged(W),
    helped = (past) => t.filter((o) => o.gap > LINE === past && o.gain >= 0).length,
    far = t.filter((o) => o.gap > LINE).length;
  assert.deepEqual([t.length, far, helped(true), 266 - far - helped(false)], [266, 201, 177, 49]);
  assert.equal(t.filter((o) => o.right).length, 226);
  assert.equal(t.filter((o) => o.gain >= 0).length, 193); // always changing the photo: 73 in 100
  for (const size of [[1440, 900], [390, 844]]) {
    const f = film(...size);
    f.mode = 'turn';
    f.step(0.02);
    assert.match(f.tell(), /^Roll the marble/);
    const { size: high, look } = f.group;
    t.forEach((o, i) => assert.ok(close(high[4 * i + 3], o.gap * 0.56) && look[4 * i + 3] === (o.right ? 1 : 3)));
    let right = 0;
    for (const [i, o] of t.entries()) {
      right += o.right;
      if (i % 9 && i !== 265) continue;
      f.visit(i);
      f.step(0.02);
      assert.equal(f.chosen(), i);
      const says = o.gap > LINE ? 'High cliff: crop the photo differently.' : 'Low cliff: leave the photo.';
      if (i) assert.equal(plain(f.tell()), `${says} Was it right?`);
      run(f, 6);
      assert.equal(plain(f.tell()), `${says} ${o.right ? 'Right' : 'Wrong'}: new crops ${o.gain >= 0 ? 'helped' : 'harmed'}, by ${Math.abs(o.gain).toFixed(1)} in 100.`);
      assert.equal(f.label().html, `<b>${right} of ${i + 1}</b> right so far`);
      // the step between the two large blocks is the cliff
      f.scene(f.length);
      const [a, b] = [2, 1].map((k) => row(f, f.town.count - k)[6]);
      assert.ok(close((a - b) / 0.56, Math.min(o.gap, (3.35 - PRINT) / 0.56), 0.01), `${i} ${(a - b) / 0.56} ${o.gap}`);
    }
    assert.equal(right, 226);
    f.key({ key: 'ArrowLeft' });
    f.step(0.02);
    assert.equal(f.chosen(), 264);
  }
});

test('no two photos stand on each other, and every photo keeps its proportions', () => {
  for (const cols of [6, 10]) {
    const all = Array.from({ length: 2 * N }, (_, i) => spot(i, cols));
    all.forEach(([x, y], i) => all.slice(0, i).forEach(([a, b]) => assert.ok(Math.abs(a - x) > 1.02 || Math.abs(b - y) > 0.8)));
  }
  for (const r of [0.66, 1, 1.5, 1.78]) {
    const [x, y, w, h] = middle(r);
    assert.ok(close((r * w) / h, 0.9 / 0.68) && x >= 0 && y >= 0 && x + w <= 1.0001 && y + h <= 1.0001);
  }
  for (let x = 0; x <= 3; x += 0.1) assert.ok(cutAt(x).every((v) => v > -0.01 && v < 1.01) && cutAt(x)[2] - cutAt(x)[0] > 0.5);
  for (const m of [angle(1, [2, 1]), angle(-1, [2, 1]), pencil()]) assert.ok(m.length % 30 === 0 && m.every(Number.isFinite));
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
