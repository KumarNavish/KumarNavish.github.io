// The film of Boston: its numbers, its words, its camera, and the visitor's hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { Deliveries } from '../modules/city-film.mjs';
import { streets } from '../modules/published-maths.mjs';
import { KEEP } from '../modules/film.mjs';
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
  // 59 red dots lie there when the sentence is read
  assert.equal(f.at(13).marks.filter((m) => m[4][0] > 0.8 && m[5] === 1).length, 59);
  assert.match(f.at(13).say.text, /<b>59<\/b> of 100/);
  assert.equal(f.at(35).say.text.replace(/<.?b>/g, ''), '100 stops, residential: 2h 38. City: 4h 05.');
  assert.deepEqual([(2 * 60 + 38) * 60, (4 * 60 + 5) * 60].map((s, i) => Math.abs(s - 100 * [95, 147][i]) <= 30), [true, true]);
  // the sentence to keep: half as long again
  assert.ok(Math.abs(147 / 95 - 1.5) < 0.06);
  assert.ok(f.length + KEEP <= 40);
  assert.match(f.at(16).say.text, /<b>795<\/b>/);
  // the medians are those of the paper's page
  assert.ok(/95/.test(f.at(33.5).say.text) && /147/.test(f.at(33.5).say.text));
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

test('Boston: the same moment is the same picture, forwards, backwards and in another film', () => {
  pure(film, (s) => [s.cam, [...s.pieces.data], s.marks, s.van, s.print, s.words, s.say]);
});
test('Boston: the camera has no corner, and the van drives without a jump', () => {
  for (const w of [[1440, 900], [390, 844], [1024, 700]]) smooth(film(), w);
  const f = film();
  let was = null;
  for (let t = 0; t < 13; t += 1 / 60) {
    const { x, y, way } = f.at(t).van;
    if (was) {
      assert.ok(Math.hypot(x - was[0], y - was[1]) < 0.35, `${t}`);
      assert.ok(Math.abs(Math.atan2(Math.sin(way - was[2]), Math.cos(way - was[2]))) < 0.5, `turn ${t}`);
    }
    was = [x, y, way];
  }
});

test('Boston, your turn: the sentence is about the piece under the hand', () => {
  const f = film(),
    T = f.length;
  f.frame(1440, 900);
  f.at(T);
  // a number stands there before anything is touched
  f.tick(0.01, 1);
  assert.equal(f.at(T).say.text, 'Tap the map: where would your round be quick? Here, <b>59</b> of 100 stops are long.');
  for (const r of [0, 100, 400, 700, 794]) {
    f.choose(r);
    const s = f.at(T);
    assert.ok(s.say.text.includes(`<b>${Math.round(100 * boston.p[f.order[r]])}</b> of 100`));
    assert.ok(s.say.text.includes(boston.k[f.order[r]] ? 'Residential' : 'City'));
    const p = boston.p[f.order[r]],
      more = boston.p.filter((v) => v > p).length,
      fewer = boston.p.filter((v) => v < p).length;
    assert.equal(/Quick: most of Boston has more/.test(s.say.text), more > 397.5);
    assert.equal(/Slow: most of Boston has fewer/.test(s.say.text), fewer > 397.5);
    assert.equal(s.print.i, r);
  }
});
