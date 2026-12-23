// The film of Boston: its numbers, its words, its camera, and the visitor's hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { Deliveries, T } from '../modules/city-film.mjs';
import { streets } from '../modules/published-maths.mjs';
import { KEEP } from '../modules/film.mjs';
import { road, drive } from '../modules/van.mjs';
import { motion } from '../scripts/motion.mjs';
import { read, root } from './files.mjs';
import { smooth, sentences, titled, pure } from './film-checks.mjs';

const { boston } = JSON.parse(read('data/published.json')),
  lists = streets(new Uint8Array(gunzipSync(readFileSync(new URL('data/streets.bin', root)))).buffer),
  film = () => {
    const f = new Deliveries(boston);
    f.onstreets(lists);
    return f;
  };

test('Boston: the sentences, with the numbers of the pieces', () => {
  const f = film();
  sentences(f);
  titled(f);
  assert.deepEqual([f.n, f.long, f.stops.length, f.stops.filter((s) => s.long).length], [795, 59, 100, 59]);
  const said = (t) => f.at(t).say.text.replace(/<br>/g, ' ').replace(/<.?b>/g, '');
  // 59 red counters lie there when the sentence is read
  const dots = f.at(T.COVER).marks.filter((m) => m[6] === 0);
  assert.deepEqual([dots.length, dots.filter((m) => m[4][0] > 0.8).length], [100, 59]);
  assert.equal(said(T.COVER), 'In this area, 59 of 100 stops take longer.');
  assert.equal(said(T.HOURS + 1), '100 typical residential stops take 2h 38. On big city streets they take 4h 05.');
  assert.deepEqual([(2 * 60 + 38) * 60, (4 * 60 + 5) * 60].map((s, i) => Math.abs(s - 100 * [95, 147][i]) <= 30), [true, true]);
  // the sentence to keep: half as long again
  assert.ok(Math.abs(147 / 95 - 1.5) < 0.06);
  assert.ok(f.length + KEEP <= 40);
  assert.equal(said(T.SORT), 'This is Boston in 795 small areas. Red areas have more long stops.');
  // the medians are those of the paper's page
  assert.equal(said(T.RACE), 'A typical residential stop takes 95 seconds. On big city streets it takes 147.');
});

test('Boston: what is said of the two ends of the order is true', () => {
  const f = film(),
    fifth = Math.round(f.n / 5),
    homes = (l) => l.filter((j) => boston.k[j]).length / l.length;
  assert.ok(f.p.every((v, i) => !i || v >= f.p[i - 1]));
  assert.equal(new Set(f.order).size, 795);
  assert.ok(homes(f.order.slice(0, fifth)) > 0.75, 'few long stops: residential');
  assert.ok(homes(f.order.slice(-fifth)) < 0.3, 'many: city streets');
  // "big" streets: more of the length is main road
  const big = (l) => {
    let a = 0,
      b = 0;
    for (const j of l)
      for (const { kind, at } of lists[j])
        for (let i = 2; i < at.length; i += 2) {
          const d = Math.hypot(at[i] - at[i - 2], at[i + 1] - at[i - 1]);
          b += d;
          if (kind > 3) a += d;
        }
    return a / b;
  };
  assert.ok(big(f.order.slice(-fifth)) > 1.5 * big(f.order.slice(0, fifth)), `${big(f.order.slice(-fifth))} ${big(f.order.slice(0, fifth))}`);
});

test('Boston: one thing at a time, three moves of the camera, and rest after every sentence', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(film(), w, h);
    assert.equal(m.sentences.length, 8);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length === 3 && m.together === 0, JSON.stringify(m.camera));
    assert.ok(m.still > 0.35, String(m.still));
  }
});

test('Boston: the watches and the two rounds are as long as the numbers say', () => {
  const f = film(),
    turns = (s, i = 1) => s.filter((m) => m[6] === 1).map((m) => +(m[8] - m[7]).toFixed(4)).filter((_, k) => k % i === 0);
  // on the street: a full circle is there from the start; 63 seconds, and 262: once round and more
  assert.deepEqual(turns(f.at(1).marks), [1, 1]);
  assert.deepEqual(turns(f.at(T.RISE).marks), [1, 0.42, 1, 1, +(262 / 150 - 1).toFixed(4)]);
  // 95 and 147 seconds of 150
  assert.deepEqual(turns(f.at(T.RACE).over), [1, 0.6333, 1, 0.98]);
  // a hundred pieces in each line, as long as 95 to 147
  const bars = f.at(T.HOURS + 1).over.filter((m) => m[6] === 2),
    lines = [...new Set(bars.map((m) => m[1]))].map((y) => bars.filter((m) => m[1] === y)),
    long = (l) => l.at(-1)[0] + l.at(-1)[3] - l[0][0] + l[0][3];
  assert.deepEqual(lines.map((l) => l.length), [100, 100]);
  assert.ok(Math.abs(long(lines[1]) / long(lines[0]) - 147 / 95) < 0.005);
});

test('Boston: the van brakes before a corner and before it stands, and follows the streets', () => {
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
  // never far from a street of its piece
  const f = film(),
    streets = lists[676].filter((l) => l.kind > 1),
    U = 450 / 25.357 / 255;
  for (let t = T.GO; t < T.RISE; t += 0.05) {
    const v = f.at(t).vans[0],
      p = [v.x - f.X[f.hero], v.y - f.Y[f.hero]].map((q) => q / U + 127.5),
      far = Math.min(...streets.flatMap(({ at }) => Array.from({ length: at.length / 2 - 1 }, (_, i) => {
        const [a, b, c, e] = at.subarray(2 * i, 2 * i + 4),
          u = Math.max(0, Math.min(1, ((p[0] - a) * (c - a) + (p[1] - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)));
        return Math.hypot(p[0] - a - u * (c - a), p[1] - b - u * (e - b));
      })));
    assert.ok(far < 5, `${t} ${far}`);
  }
});

test('Boston: every piece lies where it belongs: on the plan, in order, and in the city again', () => {
  const f = film(),
    places = (s) => Array.from({ length: f.n }, (_, i) => [...s.pieces.data.subarray(8 * i, 8 * i + 6)]),
    near = (a, b, e) => Math.abs(a - b) < e;
  for (const see of [() => f.at(T.BOSTON), () => f.at(T.END, { idle: 60 })]) {
    const now = see();
    places(now).forEach(([x, y, z, size, red, alpha], i) => {
      if (now.prints.some((p) => p.i === i)) return assert.equal(alpha, 0);
      assert.ok(near(x, f.X[i], 1e-3) && near(y, f.Y[i], 1e-3) && z === 0 && size === 1 && alpha === 1 && near(red, f.p[i], 1e-6), `${i}`);
    });
  }
  const row = places(f.at(T.SIDEBY));
  row.forEach(([x, y, z], i) => assert.ok(z === 0 && near(x, f.sx[i], 1e-3) && near(y, f.sy[i], 1e-3)));
  for (let i = 23; i < f.n; i++) assert.ok(row[i][0] > row[i - 23][0]);
  // the two that are taken out: one of the residential, one of the city streets
  assert.deepEqual(f.pair.map((r) => boston.k[f.order[r]]), [1, 0]);
  assert.ok(f.pair[0] < f.n / 5 && f.pair[1] > (4 * f.n) / 5);
});

test('Boston: the same moment is the same picture, forwards, backwards and in another film', () => {
  pure(film, (s) => [s.cam, [...s.pieces.data], s.board && [...s.board.data], s.marks, s.vans, s.parcels, s.prints, s.over, s.words, s.say]);
});
test('Boston: the camera has no corner, and the van drives without a jump', () => {
  for (const w of [[1440, 900], [390, 844], [1024, 700]]) smooth(film(), w);
  const f = film();
  let was = null;
  for (let t = 0; t < T.COVER; t += 1 / 60) {
    const { x, y, way } = f.at(t).vans[0];
    if (was) {
      assert.ok(Math.hypot(x - was[0], y - was[1]) < 0.35, `${t}`);
      assert.ok(Math.abs(Math.atan2(Math.sin(way - was[2]), Math.cos(way - was[2]))) < 0.5, `turn ${t}`);
    }
    was = [x, y, way];
  }
});

test('Boston, your turn: the sentence is about the piece under the hand', () => {
  const f = film(),
    END = f.length;
  f.frame(1440, 900);
  f.at(END);
  // a number stands there before anything is touched
  f.tick(0.01, 1);
  assert.equal(f.at(END).say.text, 'Tap the map to find a quick area. Here, <b>59</b> of 100 stops take long.');
  for (const r of [0, 100, 400, 700, 794]) {
    // tapped: the one that lay there goes back, this one is lifted out and put down, and then it is said what it is
    f.choose(r);
    f.tick(1 / 60, END);
    assert.ok(!f.at(END).say.text.includes(boston.k[f.order[r]] ? 'A residential area' : 'A city area') || f.hand.said !== r);
    for (let k = 0; k < 200 && f.tick(1 / 60, END); k++);
    const s = f.at(END);
    assert.ok(s.say.text.includes(`<b>${Math.round(100 * boston.p[f.order[r]])}</b> of 100`));
    assert.ok(s.say.text.includes(boston.k[f.order[r]] ? 'A residential area' : 'A city area'));
    const p = boston.p[f.order[r]],
      more = boston.p.filter((v) => v > p).length,
      fewer = boston.p.filter((v) => v < p).length;
    assert.equal(/fewer than in most of Boston/.test(s.say.text), more > 397.5);
    assert.equal(/more than in most of Boston/.test(s.say.text), fewer > 397.5);
    assert.deepEqual(s.prints.map((p) => p.i), [r]);
    assert.equal(s.prints[0].z, 0);
  }
});
