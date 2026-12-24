// A photo of the visitor's own: a tiny AI learns it. Here with made-up photos: soft spots of colour, always the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { read, root } from './files.mjs';
import { dice, lesson, PIX, seedOf, SIDE, teach, TOLD, viewAt, viewBox, VIEWS } from '../modules/learn.mjs';
import { Birds, CLASS, classmates, nearest, SIZES } from '../modules/birds-film.mjs';
const D = JSON.parse(read('data/memory/memory.json')),
  B = PIX * PIX * 3;

/** Spots of many sizes, as in a photo with things in it. */
function photo(seed) {
  const roll = dice(seed),
    out = new Float64Array(B).fill(128);
  for (let k = 0; k < 60; k++) {
    const x = roll() * PIX,
      y = roll() * PIX,
      r = 3 + 26 * roll() ** 2,
      colour = [0, 1, 2].map(() => 200 * roll() - 100);
    for (let j = 0; j < PIX; j++) for (let i = 0; i < PIX; i++) if ((i - x) ** 2 + (j - y) ** 2 < r * r) for (let c = 0; c < 3; c++) out[(j * PIX + i) * 3 + c] += colour[c];
  }
  return Uint8Array.from(out, (v) => Math.min(255, Math.max(0, v)));
}
const rgb = new Uint8Array(CLASS * B);
for (let k = 0; k < CLASS; k++) rgb.set(photo(k + 1), k * B);
const seed = seedOf(rgb.subarray(0, B)),
  learn = () => [...lesson(rgb, seed)].filter(Boolean),
  all = learn(),
  last = all.at(-1).grid;

test('it knows the photo it learned, and loses it after a small move of the camera', () => {
  assert.ok(last[0] / 255 > 0.9);
  assert.ok(Math.min(...Array.from({ length: SIDE * SIDE }, (_, q) => last[viewAt(2, 0, 0) + q] / 255)) < 0.5);
});

test('it begins with no idea, and tells how it learns', () => {
  assert.deepEqual(all.map((o) => o.looks), TOLD);
  assert.ok(all[0].grid.every((p) => p === Math.round(255 / CLASS)));
  assert.ok(all.every((o) => o.grid.length === VIEWS));
});

test('the same photo gives the same answers', () => {
  assert.deepEqual(learn().map((o) => seedOf(o.grid)), all.map((o) => seedOf(o.grid)));
});

test('without a worker it is learned here, a little at a time, and gives the same', async () => {
  let worst = 0,
    was = performance.now();
  const clock = setInterval(() => ((worst = Math.max(worst, performance.now() - was)), (was = performance.now())), 1);
  const got = await new Promise((done) => {
    const heard = [];
    teach(rgb, seed, (now) => heard.push(now) === TOLD.length && done(heard), true);
  });
  clearInterval(clock);
  assert.deepEqual(got.map((o) => seedOf(o.grid)), all.map((o) => seedOf(o.grid)));
  assert.ok(worst < 250, `${worst} ms`); // far below on an ordinary computer; this one may be busy
});

test('the views it tells are the views of the film', () => {
  for (let v = 0; v < VIEWS; v++) {
    const [x, y, z] = viewBox(v),
      room = 1 - z || 1,
      { s, row, col } = nearest({ z, x: x / room, y: y / room });
    assert.equal(viewAt(s, row, col), v);
  }
  assert.equal(SIZES.length, 8);
});

test('16 birds beside it, no two of one kind, the same ones for the same photo', () => {
  for (const s of [1, 2, 77]) {
    const ids = classmates(D.lab, s);
    assert.equal(new Set(ids.map((i) => D.lab[i])).size, 16);
    assert.deepEqual(classmates(D.lab, s), ids);
  }
});

test('in the film: it is laid down, learned, answered in a sentence, and taken away again', () => {
  const f = new Birds(D, new Uint8Array(readFileSync(new URL('data/memory/lesson.bin', root))), JSON.parse(read('data/memory/trainings.json'))),
    run = (s) => {
      for (let k = 0; k < s * 60; k++) {
        f.at(f.length);
        f.tick(1 / 60, f.length);
      }
    };
  f.at(f.length);
  f.bring({ id: -1, shape: 0.75 });
  run(3);
  assert.ok(f.learning && f.goal(0) === 0); // nothing is shown that was not told
  assert.match(f.means(), /^A small program now learns this photo/);
  all.slice(0, 5).forEach((now) => f.hear(now));
  run(6);
  assert.ok(f.learning && f.hand.at === 4);
  all.slice(5).forEach((now) => f.hear(now));
  run(8);
  assert.ok(!f.learning && f.looks === 100);
  for (const size of [[1440, 900], [390, 844]]) {
    f.frame(...size);
    for (const [row, col] of [[4, 4], [0, 0], [8, 8], [2, 7]]) {
      f.place({ z: SIZES[2], x: col / (SIDE - 1), y: row / (SIDE - 1) });
      run(1);
      const sure = f.at(f.length).words.filter((w) => /% sure$/.test(w.s)).map((w) => parseInt(w.s.replace(/\D+/, '')));
      [last[0], last[viewAt(2, row, col)]].forEach((p, k) => assert.ok(Math.abs(sure[k] - (100 * p) / 255) < 1.01));
    }
  }
  assert.match(f.tell(), /Your photo, practised 100 times/);
  f.tick(1 / 60, 3); // back in the film
  assert.equal(f.on.id, f.hero);
});
