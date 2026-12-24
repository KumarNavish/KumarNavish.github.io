// The film of the map and the van: its numbers, its two example areas, its words, its camera, the try and the visitor's hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { Deliveries, T, shade } from '../modules/city-film.mjs';
import { area, outside, pieces } from '../modules/houses.mjs';
import { streets } from '../modules/published-maths.mjs';
import { lens } from '../modules/stage.mjs';
import { drive, road } from '../modules/van.mjs';
import { motion } from '../scripts/motion.mjs';
import { read, root } from './files.mjs';
import { pure, sentences, smooth, titled } from './film-checks.mjs';

const { boston } = JSON.parse(read('data/published.json')),
  lists = streets(new Uint8Array(gunzipSync(readFileSync(new URL('data/streets.bin', root)))).buffer),
  film = () => {
    const f = new Deliveries(boston);
    f.onstreets(lists);
    return f;
  },
  SIZES = [[1440, 900], [1366, 640], [390, 844]],
  plain = (s) => s.replace(/<br>/g, ' ').replace(/<.?b>/g, ''),
  said = (f, t, now) => plain(f.at(t, now).say.text),
  known = (s, i, k = 0) => s.pieces[k].data[8 * i + 4];

test('Boston: the sentences', () => {
  const f = film();
  sentences(f);
  titled(f, 48);
  assert.equal(said(f, T.SAID + 1), 'A delivery van has 100 parcels for today. Will the day be long enough?');
  assert.equal(said(f, T.KNOW + 1), 'Now we know 3 small areas of Boston. But 792 are left, too many to try.');
  assert.equal(said(f, T.CAUSE + 1), 'Streets like this often have long stops. And they are drawn on every map.');
  assert.equal(said(f, T.LAST + 1), 'So we can often expect slow areas before we drive, and plan fewer parcels there.');
  assert.ok(f.asked > T.FULL && f.asked < T.TRY);
  // the parcels: 100, and none is left on the street when the van goes
  assert.equal(f.at(T.SAID + 1).parcels.length, 100);
  assert.equal(f.at(T.WAY).parcels.length, 0);
  // the clocks of the two stops
  const clocks = (t) => f.at(t).words.filter((w) => /^\d+:\d\d$/.test(w.s) && w.alpha > 0.9).map((w) => [w.s, w.colour]);
  assert.deepEqual(clocks(T.SHORT), [['1:03', 'blue']]);
  assert.deepEqual(clocks(T.FULL), [['4:22', 'red']]);
  // the two stops lie in different areas, one of homes and one of the city
  assert.deepEqual([T.SHORT + 1, T.FULL + 1].map((t) => f.at(t).tiles.map((o) => boston.k[o.i])), [[1], [0]]);
  assert.deepEqual(clocks(T.OVER - 0.05), [['1:03', 'blue'], ['4:22', 'red']]);
  // the slow street, seen again, is the same
  assert.deepEqual(clocks(T.SIGNS + 1), [['4:22', 'red']]);
});

test('Boston: what is said about the map and the planned times is true', () => {
  const long = boston.p.map((p) => p > 0.3),
    share = (test, of) => boston.p.filter((_, i) => of(i) && test(i)).length / boston.p.filter((_, i) => of(i)).length,
    city = (i) => !boston.k[i];
  // more long stops: mostly in the areas that the map calls city, though they are the smaller part
  assert.equal(Math.round(100 * share(city, (i) => long[i])), 61);
  assert.equal(Math.round(100 * share((i) => !city(i), (i) => !long[i])), 73);
  assert.ok(share(city, () => true) < 0.42);
  const agree = boston.p.filter((_, i) => city(i) === long[i]).length;
  assert.equal(agree, 538);
  assert.ok(Math.abs(agree / 795 - 2 / 3) < 0.02);
  // what the computer explained: 55 in 100 of the area are filled
  assert.match(said(film(), T.REAL + 1), /^In areas it had never seen, the map explained more than half of the differences/);
  {
    const { fill } = film().at(T.REAL + 1).prints[0],
      points = Array.from({ length: 160000 }, (_, i) => [((i % 400) / 200 - 1) * 9, (Math.floor(i / 400) / 200 - 1) * 9]).filter(([x, y]) => outside(x, y) < 0);
    assert.ok(Math.abs(points.filter(([, y]) => y > fill).length / points.length - 0.55) < 0.01);
    assert.ok(film().at(T.REAL + 1).words.some((w) => w.s === '55 of 100'));
  }
  // the colours: blue below the middle, red above it, and always more red for more long stops
  for (let p = 0; p < 1; p += 0.01) assert.ok(shade(p + 0.01) >= shade(p) && (Math.abs(p - 0.3) < 0.005 || Math.sign(shade(p)) === Math.sign(p - 0.3)));
  const f = film(),
    [map, times] = [T.SORTED + 1, T.LEARN + 1].map((t) => { const s = f.at(t); return boston.p.map((_, i) => known(s, i)); });
  for (let i = 0; i < 795; i++) {
    assert.ok(Math.abs(map[i] - (boston.k[i] ? -0.62 : 0.62)) < 1e-6);
    assert.ok(Math.abs(times[i] - shade(boston.p[i])) < 1e-6);
  }
  // before the van tries, nothing is known
  assert.ok(Array.from({ length: 795 }, (_, i) => known(f.at(T.NEAR), i)).every((v) => v === 0));
});

test('Boston: the map is the largest thing: it fills the width of the picture, and no word leaves the window or lies on an example', () => {
  for (const [w, h] of SIZES) {
    const f = film(),
      free = f.frame(w, h),
      see = (t) => ((s) => [s, lens(s.cam, w, h, free)])(f.at(t)),
      wide = (l, off = [0, 0]) => ((x) => Math.max(...x) - Math.min(...x))(f.X.map((x, i) => l.see(x + off[0], f.Y[i] + off[1])[0]));
    const tall = w < h,
      whole = wide(see(T.SORTED + 0.5)[1]);
    assert.ok(whole > (h < 700 ? 0.5 : 0.85) * free[2], `${w} ${whole}`);
    // the city, and beside or under it the area that is filled
    assert.ok(wide(see(T.REAL + 1)[1]) > (tall ? 0.6 : h < 700 ? 0.3 : 0.5) * free[2], `${w} ${wide(see(T.REAL + 1)[1]) / free[2]}`);
    // the counts stand between the examples
    const some = f.at(T.OVER - 0.05).words;
    assert.equal(some.length, 9);
    for (const o of some) for (const [x, y] of f.tile) assert.ok(outside((o.x - x) / 34, (o.y - y) / 34) > (0.3 * o.s.length * o.size * (+o.s >= 0 ? 1 : 0)) / 34, o.s);
    for (const t of [T.UP - 0.05, T.SIGNS + 1, T.REAL + 1, T.OVER - 0.05]) {
      const [q, m] = see(t);
      for (const o of q.words.filter((o) => o.alpha > 0.5)) {
        const [x, y, unit] = m.see(o.x, o.y, o.z ?? 0),
          long = 0.52 * o.s.length * o.size * unit,
          left = x - (o.align ?? 0) * long;
        assert.ok(left > 0 && left + long < w && y > 60 && y < h - 150, `${w} ${t} ${o.s} ${left} ${long} ${y}`);
      }
    }
  }
});

test('Boston: the example areas: the counts are those of the things that stand there, none on a street, none in another', () => {
  const f = film();
  f.examples.forEach(({ bodies, count }, k) => {
    for (const sort of ['lot', 'house', 'flat']) assert.equal(bodies.filter((b) => b.sort === sort).length, count[sort]);
    const way = pieces(lists[k ? 676 : 399]);
    for (const b of bodies.filter((b) => b.sort !== 'car')) {
      assert.ok(outside(b.x, b.y) < 0);
      for (const [x, y, X, Y, half] of way) {
        const u = Math.max(0, Math.min(1, ((b.x - x) * (X - x) + (b.y - y) * (Y - y)) / ((X - x) ** 2 + (Y - y) ** 2 || 1)));
        assert.ok(Math.hypot(b.x - x - u * (X - x), b.y - y - u * (Y - y)) > half + b.d * 0.4, `${k} ${b.sort} ${b.x} ${b.y}`);
      }
      assert.ok(bodies.every((o) => o === b || o.sort === 'car' || Math.hypot(o.x - b.x, o.y - b.y) > (o.d + b.d) * 0.45));
    }
  });
  const [homes, city] = f.examples.map((e) => e.count);
  assert.deepEqual([boston.k[399], boston.k[676]], [1, 0]);
  assert.ok(homes.house > 2 * city.house && city.flat > 9 && homes.flat < 4 && city.wide > homes.wide);
  // the numbers on the table are these
  const words = f.at(T.OVER - 0.05).words.map((w) => w.s);
  for (const c of [homes, city]) for (const k of ['lot', 'flat']) assert.ok(words.includes(String(c[k])), String(c[k]));
  assert.deepEqual(f.at(T.SIGNS + 1).words.filter((w) => w.alpha > 0.9 && !/:/.test(w.s)).map((w) => w.s), [`${city.lot} parking places`, `${city.flat} tall houses`]);
  assert.equal(city.lot, 3);
  // the example that is slow turns red and the other blue, as the map says of their kinds
  assert.deepEqual(f.at(T.OVER - 0.05).tiles.map((o) => [o.i, Math.sign(o.known)]), [[399, -1], [676, 1]]);
  assert.deepEqual(film().examples[0].count, homes, 'the same every time');
});

test('Boston: one thing at a time, eight moves of the camera, and rest after every sentence', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(film(), w, h);
    assert.equal(m.sentences.length, 10);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length === 8 && m.together === 0, JSON.stringify(m.camera));
    assert.ok(m.still > 0.35, String(m.still));
  }
});

test('Boston: the van brakes before a corner and before it stands, follows the streets and never jumps', () => {
  const w = road([[0, 0], [6, 0], [6, 6]]),
    d = drive(w, 0, w.long, { go: 8, brake: 10, side: 13, top: 9 });
  let last = d.at(0),
    slow = Infinity,
    fast = 0;
  for (let t = 0.004; t <= d.T; t += 0.004) {
    const o = d.at(t);
    assert.ok(o.s >= last.s && o.v - last.v < 8 * 0.0045 + 1e-3 && last.v - o.v < 10 * 0.0045 + 1e-3, `${t}`);
    if (Math.abs(o.s - w.long / 2) < 0.3) slow = Math.min(slow, o.v);
    else fast = Math.max(fast, o.v);
    last = o;
  }
  assert.ok(slow < 0.75 * fast, `${slow} ${fast}`);
  assert.equal(d.at(d.T).v, 0);
  const f = film();
  // among homes until the camera leaves, and then in the city
  for (const [k, a, z] of [[0, 0, T.COME], [1, T.ON + 0.01, T.OUT]]) {
    const way = pieces(lists[[399, 676][k]]).filter((p) => p[5] > 1),
      [X, Y] = f.tile[k];
    let was = null;
    for (let t = a; t < z; t += 1 / 60) {
      const v = f.at(t).vans.find((o) => outside((o.x - X) / 34, (o.y - Y) / 34) < 4),
        [x, y] = [(v.x - X) / 34, (v.y - Y) / 34],
        far = Math.min(...way.map(([a, b, c, e]) => {
          const u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)));
          return Math.hypot(x - a - u * (c - a), y - b - u * (e - b));
        }));
      assert.ok(far < 0.35, `${t} ${far}`);
      if (was) assert.ok(Math.hypot(x - was[0], y - was[1]) < 0.35 && Math.abs(Math.atan2(Math.sin(v.way - was[2]), Math.cos(v.way - was[2]))) < 0.5, `${t}`);
      was = [x, y, v.way];
    }
  }
});

test('Boston: the same moment is the same picture, forwards, backwards and in another film; the camera has no corner', () => {
  pure(film, (s) => [s.cam, s.pieces.map((p) => [...p.data]), s.tiles, s.bodies, s.vans, s.drivers, s.parcels, s.prints, s.over, s.words, s.say]);
  for (const size of [[1440, 900], [390, 844], [1024, 700]]) smooth(film(), size);
});

/** A window seen straight from above, one unit a pixel. */
const LENS = { touch: (x, y) => [x, y, 0] },
  at = (x, y) => ({ clientX: x, clientY: y, pointerType: 'mouse' });
test('Boston, the try: the visitor puts the van into areas, and learns one at a time', () => {
  for (const size of SIZES) {
    const f = film(),
      now = { trying: 0 },
      t = f.tries[0].at,
      run = (s) => {
        for (let k = 0; k < s * 60; k++) f.tick(1 / 60, t);
      };
    f.frame(...size);
    assert.equal(said(f, t, now), 'This is Boston. Put the van into an area, to learn how long stops take there.');
    [[100, 'van'], [500, 'area'], [676, 'area']].forEach(([r, how], k) => {
      const v = f.at(t, now).vans[0],
        to = at(f.X[r], f.Y[r]);
      assert.ok(f.down(how === 'van' ? at(v.x, v.y) : to, LENS));
      f.move(to, LENS);
      f.up();
      run(1);
      const s = f.at(t, now);
      assert.equal(plain(s.say.text), `Here ${Math.round(100 * boston.p[r])} of 100 stops are long. ${794 - k} areas are left.`);
      assert.ok(Math.abs(known(s, r) - shade(boston.p[r])) < 1e-6);
      assert.equal(!!f.tries[0].done(), false);
    });
    run(1.4);
    assert.ok(f.tries[0].done());
    // the film's own hand tries three others; what the visitor found out stays
    f.drop(0);
    assert.equal(said(f, T.KNOW + 1), 'Now we know 6 small areas of Boston. But 789 are left, too many to try.');
    assert.equal(Array.from({ length: 795 }, (_, i) => known(f.at(T.KNOW + 1), i)).filter(Boolean).length, 6);
    // and before the try nothing was known
    f.at(T.NEAR);
    assert.equal(said(f, T.KNOW + 1), 'Now we know 3 small areas of Boston. But 792 are left, too many to try.');
  }
});

test('Boston, your turn: every area says its kind, and by the planned times its share of long stops', () => {
  const f = film(),
    END = f.length,
    run = () => {
      for (let k = 0; k < 200 && f.tick(1 / 60, END); k++);
      return f.at(END);
    };
  f.frame(1440, 900);
  assert.equal(said(f, END), 'Tap an area of Boston. Is a stop there quick or slow?');
  // 100 typical stops
  const rows = f.at(END).words.map((w) => w.s);
  assert.ok(rows.includes('100 stops among homes: 2h 38') && rows.includes('100 stops in the busy city: 4h 05'));
  assert.ok(Math.abs(100 * 95 - (2 * 60 + 38) * 60) <= 30 && Math.abs(100 * 147 - (4 * 60 + 5) * 60) <= 30);
  const bars = f.at(END).over,
    wide = (l) => l.at(-1)[0] + l.at(-1)[3] - l[0][0] + l[0][3];
  assert.equal(bars.length, 200);
  assert.ok(Math.abs(wide(bars.slice(100)) / wide(bars.slice(0, 100)) - 147 / 95) < 0.005);
  for (const r of [0, 100, 399, 700, 794]) {
    f.show(0);
    f.tap(at(f.X[r], f.Y[r]), LENS, END);
    let s = run();
    const [wide, small] = f.signs[r],
      map = `The map says ${boston.k[r] ? 'quiet homes' : 'busy city'}: ${wide} wide road${wide === 1 ? '' : 's'}, ${small} small.`,
      both = `${map} Planned times: ${Math.round(100 * boston.p[r])} of 100 stops here are long.`;
    assert.equal(plain(s.say.text), both);
    f.hand.time = 0;
    assert.equal(plain(f.at(END).say.text).trim(), map, 'first the map alone');
    f.hand.time = 9;
    assert.deepEqual(s.prints.map((p) => [p.i, p.z]), [[r, 0]]);
    const [, v] = f.views;
    f.tap(at(v.x + 5, v.y), LENS, END);
    s = run();
    assert.equal(plain(s.say.text), both);
    assert.ok(Math.abs(s.prints[0].known - shade(boston.p[r])) < 1e-6 && Math.abs(known(s, 5) - shade(boston.p[5])) < 1e-6);
  }
  assert.equal(new Set(f.order).size, 795);
});
