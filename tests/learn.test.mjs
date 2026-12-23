// A photo of the visitor's own: two tiny AIs learn it. Here with made-up photos: soft spots of colour, always the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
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
  learn = (arm, from = rgb) => [...lesson(from, arm, seed)].filter(Boolean),
  both = [learn(0), learn(1)],
  grids = both.map((l) => l.at(-1).grid),
  map = (g) => Array.from({ length: SIDE * SIDE }, (_, q) => g[viewAt(2, 0, 0) + q] / 255);

test('both know the photo they learned; after a small move only the one that had a new view each time', () => {
  for (const g of grids) assert.ok(g[0] / 255 > 0.9);
  assert.ok(Math.min(...map(grids[0])) < 0.5);
  assert.ok(Math.min(...map(grids[1])) > 0.5);
});

test('it tells how it learns: the first always saw the whole photo, and the last map is the one that counts', () => {
  both.forEach((l, arm) => {
    assert.deepEqual(l.slice(0, -1).map((o) => o.looks), TOLD);
    assert.ok(l[0].map.every((p) => Math.abs(p - 1 / CLASS) < 1e-6)); // it begins with no idea
    l.at(-2).map.forEach((p, q) => assert.ok(Math.abs(p - map(grids[arm])[q]) < 0.003));
    if (!arm) for (const o of l.slice(0, -1)) assert.deepEqual([...o.views.slice(0, 3)], [0, 0, 1]);
    else assert.ok(l[3].views[2] < 1 && l[3].views[2] !== l[4].views[2]);
  });
});

test('the same photo gives the same answers', () => {
  assert.deepEqual([...learn(0).at(-1).grid], [...grids[0]]);
});

test('without a worker it is learned here, a little at a time, and gives the same', async () => {
  let worst = 0,
    last = performance.now();
  const clock = setInterval(() => ((worst = Math.max(worst, performance.now() - last)), (last = performance.now())), 1);
  const got = await new Promise((done) => {
    const grid = [];
    teach(rgb, seed, (k, now) => {
      if (now.grid) grid[k] = now.grid;
      if (grid[0] && grid[1]) done(grid);
    }, true);
  });
  clearInterval(clock);
  assert.deepEqual(got.map((g) => seedOf(g)), grids.map((g) => seedOf(g)));
  assert.ok(worst < 250, `${worst} ms`); // far below on an ordinary computer; this one may be busy
});

test('the views of the two are the views of the film', () => {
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
  const f = new Birds(D, new Uint8Array(gunzipSync(readFileSync(new URL('data/memory/grid.bin', root))))),
    run = (s) => {
      for (let k = 0; k < s * 60; k++) f.tick(1 / 60, f.length);
    },
    sure = () => f.at(f.length).words.filter((w) => /% sure$/.test(w.s)).map((w) => parseInt(w.s.replace(/\D+/, '')));
  f.at(f.length);
  f.bring({ front: Array(CLASS).fill(-1), ids: classmates(D.lab, seed), shape: 0.75 });
  run(2);
  assert.equal(f.own.at, 0); // nothing is shown that was not told
  assert.equal(f.means(), 'Two small AIs are learning your photo.');
  f.at(f.length);
  both.forEach((l, k) => l.forEach((now) => f.hear(k, now)));
  run(8);
  assert.ok(!f.learning);
  for (const size of [[1440, 900], [390, 844]]) {
    f.frame(...size);
    for (const [row, col] of [[4, 4], [0, 0], [8, 8], [2, 7]]) {
      f.place({ x: col / (SIDE - 1), y: row / (SIDE - 1) });
      run(1);
      const p = grids.map((g) => g[viewAt(2, row, col)] / 255);
      sure().forEach((s, k) => assert.ok(Math.abs(s - 100 * p[k]) < 1.01));
      if (p[0] < 0.5 && p[1] >= 0.5) assert.equal(f.means(), 'Only the AI with new views still knows it.');
      if (p[0] >= 0.5 && p[1] >= 0.5) assert.equal(f.means(), 'Both AIs still know it. Now move the frame.');
    }
  }
  f.dismiss();
  for (let k = 0; k < 90; k++) {
    f.at(f.length);
    f.tick(1 / 60, f.length);
  }
  assert.equal(f.own, null);
  assert.equal(f.hand.pick, f.hero);
});
