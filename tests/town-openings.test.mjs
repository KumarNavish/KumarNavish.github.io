// The models before the films of the weather and of the deliveries: every height is a worked out or a measured number, and the hand does what it should.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { read, root } from './files.mjs';
import { streets } from '../modules/published-maths.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { title: '', querySelector: () => null, getElementById: () => null };
const { learning, N, RainTown } = await import('../modules/town-rain.mjs'),
  { CityTown, means } = await import('../modules/town-city.mjs'),
  { prism } = await import('../modules/town-pieces.mjs');

const weather = JSON.parse(read('data/weather.json')),
  { boston } = JSON.parse(read('data/published.json')),
  bytes = readFileSync(new URL('data/streets.bin', root)),
  lists = streets(bytes[0] === 0x1f ? new Uint8Array(gunzipSync(bytes)).buffer : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)),
  calm = (f) => {
    for (let i = 0; i < 3000; i++) if (!f.step(1 / 60)) return i;
    assert.fail('it does not come to rest');
  };

test('the weather: the run of the film, 220 rounds of at most 4,817; first they disagree, then most say rain', () => {
  const l = learning(weather);
  assert.deepEqual([l.took, l.rounds, l.yes(0), l.yes(50), l.yes(220)], [220, 4817, 40, 100, 130]);
  const spread = (k) => Math.max(...l.chances(k)) - Math.min(...l.chances(k));
  assert.ok(spread(220) < 0.75 * spread(0));
  const text = read('modules/content.mjs');
  assert.ok(text.includes('After 220 rounds, 130 of them say rain') && Math.round(4817 / 220) === 22);
});

test('the weather: every block rests at its own chance, wherever the marble lies; no two share a place', () => {
  const f = new RainTown(weather);
  f.lay(1440, 900, false);
  f.mode = 'open';
  assert.equal(new Set(f.spots.map((p) => p.map((v) => Math.round(v * 2)).slice(0, 2).join())).size, N);
  for (const x of [0.4, 1, 0]) {
    f.marble.x = x;
    calm(f);
    const to = f.learned.chances(220 * x);
    f.h.forEach((h, i) => assert.ok(Math.abs(h - to[i]) < 1e-6));
  }
  assert.equal(f.told(), 'After 0 rounds of learning, 40 of 160 versions say rain.');
  assert.ok(f.key({ key: 'End' }));
  calm(f);
  assert.equal(f.marble.x, 1);
  for (const u of [0, 1]) {
    f.pose(u);
    f.h.forEach((h, i) => assert.ok(Math.abs(h - f.learned.chances(220 * u)[i]) < 1e-6));
  }
});

test('Boston: as planned every block is its share; from the map alone it is the mean of its kind', () => {
  const m = means(boston);
  assert.deepEqual(m.map((v) => Math.round(100 * v)), [41, 23]);
  assert.ok(read('modules/content.mjs').includes('41 in 100 in the busy city, 23 among quiet homes'));
  assert.equal(lists.length, boston.p.length);
  const f = new CityTown(boston, lists);
  f.lay(1440, 900, false);
  f.mode = 'open';
  calm(f);
  f.h.forEach((h, i) => assert.ok(Math.abs(h - boston.p[i]) < 1e-6));
  f.key({ key: 'm' });
  calm(f);
  f.h.forEach((h, i) => assert.ok(Math.abs(h - m[boston.k[i]]) < 1e-6));
  // north is to the right, the harbour in front; no block stands in another
  assert.ok(f.place(300, 0)[0] > f.place(300, 600)[0] && f.place(480, 100)[1] < f.place(20, 100)[1]);
  f.spots.forEach(([x, y], i) => f.spots.forEach(([a, b], j) => j < i && assert.ok(Math.hypot(a - x, b - y) > 0.66, `${i} ${j}`)));
});

test('Boston: the van goes to an area that is pressed, dropped on, or lies that way, and tells what holds there', () => {
  const f = new CityTown(boston, lists);
  f.lay(1440, 900, false);
  f.mode = 'open';
  f.at_ = f.stands();
  const down = (x, y) => ({ eye: [x, y, 50], d: [0, 0, -1] }),
    on = (i) => down(...f.spots[i]);
  assert.equal(f.under(on(450)), 450);
  assert.ok(f.press(on(450)));
  calm(f);
  assert.equal(f.on, 450);
  assert.ok(f.told().includes(`${Math.round(100 * boston.p[450])} of 100`));
  f.at_ = f.stands();
  assert.ok(f.take(on(450)));
  for (const i of [450, 300, 100]) f.pull(on(i));
  f.drop();
  calm(f);
  assert.equal(f.on, 100);
  // left and right belong to the marble; up and down lead the van to every area once, and home
  f.key({ key: 'ArrowLeft' });
  assert.equal(f.on, 100);
  calm(f);
  assert.equal(f.marble.x, 0);
  f.key({ key: 'ArrowRight' });
  calm(f);
  assert.equal(f.marble.x, 1);
  const been = new Set();
  for (let i = 0; i < f.spots.length; i++) (f.key({ key: 'ArrowUp' }), been.add(f.on));
  assert.deepEqual([been.size, f.on], [f.spots.length, 100]);
});

test('a piece looks outwards on all its sides', () => {
  for (const n of [4, 6]) {
    const [s, out] = prism(n);
    assert.equal(s.length, out.length);
    for (let i = 0; i < s.length; i += 3) assert.ok(s[i] * out[i] + s[i + 1] * out[i + 1] + s[i + 2] * out[i + 2] > 0.5);
  }
});

test('the marble comes to the finger and stays there, also where a picture takes a tenth of a second', () => {
  const f = Object.assign(Object.create(RainTown.prototype), { marble: { x: 0, v: 0, held: 0.6, to: null } });
  for (let i = 0; i < 20; i++) (f.roll(0.1), assert.ok(f.marble.x < 0.7));
  assert.ok(Math.abs(f.marble.x - 0.6) < 0.01);
});
