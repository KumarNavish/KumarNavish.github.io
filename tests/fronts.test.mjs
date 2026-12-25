// The models that lie before the films of the clocks, the guests and the beam: what they show is what the films know.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
const paint = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 500 }) : () => {}), set: () => true });
globalThis.document ??= { title: '', querySelector: () => null, createElement: () => ({ getContext: () => paint }) };
const { Clocks, misfit, NOTES, says, TRIP, wrong } = await import('../modules/town-clocks.mjs'),
  { Guests, party } = await import('../modules/town-guests.mjs'),
  { Beam } = await import('../modules/town-beam.mjs'),
  { eight, seven } = await import('../modules/clocks.mjs'),
  { frustration } = await import('../modules/published-maths.mjs'),
  { point, pose } = await import('../modules/things.mjs'),
  { PULL } = await import('../modules/words-film.mjs');

const { words } = JSON.parse(read('data/published.json')),
  close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`),
  SIZES = [[1440, 900], [390, 844]]; // prettier-ignore
/** A model without a window. */
function made(f, w = 1440, h = 900) {
  let n = 0;
  const shape = () => ({ v: ++n, n: 3, set(l) { this.list = l; } }); // prettier-ignore
  f.build({ thing: shape, loose: shape, picture: () => ++n, ink: () => ++n });
  f.frame(w, h);
  run(f, 0.2);
  return f;
}
function run(f, s) {
  for (let k = 0; k < s * 60; k++) f.step(1 / 60);
}

test('the clocks: every note is one of the film, and one still shows July: the watch comes home two hours wrong', () => {
  const N = eight(),
    of = (s) => N.city.findIndex((c) => c.n === s);
  TRIP.forEach((s, k) => close(N.step(of(s), of(TRIP[(k + 1) % TRIP.length])), NOTES[k]));
  assert.equal(wrong(NOTES), 2);
  assert.equal(misfit(NOTES, [0, 0, 0, 0, 0]).filter(Boolean).length, 1);
  assert.deepEqual([1, 0.5, 2.25, 8, 0].map(says), ['1', '½', '2¼', '8', '0']);
});

test('the clocks: beads go from thread to thread when a clock is turned, never away; only another note takes them', () => {
  const f = made(new Clocks([])),
    all = () => f.beads.filter((b) => !b.gone).reduce((s, b) => s + (b.red ? 1 : -1), 0);
  assert.equal(f.beads.length, 10); // a bead is 12 minutes
  for (let k = 0; k < 60; k++) {
    f.sets(k % 5, ((k * 7) % 17) / 5 - 2);
    run(f, 0.1);
    assert.equal(all(), 10, String(k));
    f.wanted.forEach((n, t) => assert.equal(f.beads.filter((b) => !b.gone && b.k === t).length, Math.abs(n)));
  }
  run(f, 3);
  assert.equal(f.step(1 / 60), false); // it rests, and nothing more is drawn
  for (const k of TRIP.keys()) f.sets(k, 0);
  f.changes(4);
  f.changes(4); // ten hours earlier: the note of today
  run(f, 2);
  assert.deepEqual([f.notes[4], wrong(f.notes), f.beads.length], [-10, 0, 0]);
});

test('the clocks: the watch goes from city to city, and shows at home what the notes add up to', () => {
  for (const size of SIZES) {
    const f = made(new Clocks([]), ...size);
    close(f.travel(1).h - f.travel(0).h, 2);
    f.travel(1).at.forEach((v, k) => close(v, f.travel(0).at[k]));
    let was = f.travel(0).at;
    for (let x = 0; x <= 1; x += 0.002) {
      const { at } = f.travel(x);
      assert.ok(Math.hypot(...at.map((v, k) => v - was[k])) < 0.6);
      was = at;
    }
    f.goes(1);
    run(f, 12);
    assert.equal(f.marble.x, 1);
    assert.match(f.told(), /2 hours wrong/);
  }
});

test('the guests: the table is as high as the number, a guest who leaves lowers it by 1 at most, and it never asks for too many', () => {
  const N = seven(),
    links = N.links.map((l, k) => [l.s, l.t, 30 * N.old[k]]),
    all = Array.from({ length: 128 }, (_, g) => party(N, g));
  close(all[0].least, 2.06, 0.005);
  assert.equal(all[0].must, 3);
  assert.equal(frustration(7, links)[0], 3);
  for (let g = 0; g < 128; g++) for (let v = 0; v < 7; v++) if (!((g >> v) & 1)) assert.ok(all[g].least <= all[g | (1 << v)].least + 1 + 1e-9, `${g} ${v}`);
  for (const size of SIZES) {
    const f = made(new Guests(), ...size),
      low = () => (f.scene().things[0].m[14] / 1.5);
    close(low(), all[0].least);
    let gone = 0;
    for (const v of [3, 5, 4]) {
      f.send(v);
      run(f, 6);
      close(low(), all[(gone |= 1 << v)].least);
    }
    close(low(), 0);
    assert.match(f.told(), /the rest agree/);
    assert.equal(f.step(1 / 60), false);
    // no two stand on one place
    const at = Array.from({ length: 7 }, (_, v) => f.place(v));
    for (let a = 0; a < 7; a++) for (let b = 0; b < a; b++) assert.ok(Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]) > 1.2);
    f.send(5);
    run(f, 6);
    close(low(), all[gone & ~32].least);
  }
});

test('the beam: every topic hangs at its measured place, one hardly moves it, many do', () => {
  const f = made(new Beam(words)),
    of = (s) => words.findIndex(([w]) => w === s),
    only = (l) => {
      words.forEach(([w], i) => f.hangs[i] !== l.includes(w) && f.hang(i));
      run(f, 14);
      return (f.angle * 180) / Math.PI;
    };
  words.forEach(([, a, p], i) => close(f.arm[i], Math.log2(p / a)));
  const [x, y] = f.set.beam;
  only([]);
  words.forEach((_, i) => close(f.hook(i)[0] - x, 8.4 * f.arm[i]));
  assert.ok(Math.abs(only(['Religion'])) < 2.1);
  assert.match(f.says.join(' '), /1.2 times more typical of those who answer/);
  const many = ['Government', 'Law', 'Leader', 'Terrorism', 'Religion', 'Pride'];
  close(Math.tan((only(many) * Math.PI) / 180), PULL * many.reduce((s, w) => s + f.arm[of(w)], 0));
  assert.ok(f.angle < -0.25);
  assert.equal(f.step(1 / 60), false);
  assert.ok(only(['Swearing', 'Envy']) > 10);
  // the blocks hang free: none in another one, none on the table
  only(words.map(([w]) => w));
  const at = words.map((_, i) => f.place(i));
  at.forEach((a, i) => {
    assert.ok(a[2] > 0.3, words[i][0]);
    at.slice(0, i).forEach((b) => assert.ok(Math.abs(a[0] - b[0]) > 1.7 || Math.abs(a[2] - b[2]) > 0.8 || Math.abs(a[1] - b[1]) > 0.4));
  });
  assert.ok(y > 0);
});

test('a thing leans back, turns and rolls as a clock does', () => {
  const near = (a, b) => a.forEach((v, i) => close(v, b[i]));
  near(point(pose({ roll: Math.PI / 2 }), [0, 0, 1]), [1, 0, 0]); // a quarter past
  near(point(pose({ yaw: Math.PI / 2 }), [1, 0, 0]), [0, 1, 0]);
  assert.ok(point(pose({ lean: 0.2 }), [0, 0, 1])[1] > 0);
});

test('the arrows belong to the thing on the table: another guest, who goes and comes back; another topic, hung up and taken down', () => {
  const g = made(new Guests()),
    key = (f, k) => assert.ok(f.key({ key: 'Arrow' + k }), k),
    met = new Set();
  for (let i = 0; i < 7; i++) (key(g, 'Right'), met.add(g.near));
  assert.equal(met.size, 7);
  const v = g.near;
  key(g, 'Up');
  assert.equal(g.gone, 1 << v);
  run(g, 2);
  assert.equal(g.near, v);
  key(g, 'Down');
  assert.equal(g.gone, 0);
  const b = made(new Beam(words)),
    seen = new Set();
  for (let i = 0; i < b.words.length; i++) (key(b, 'Right'), seen.add(b.near));
  assert.equal(seen.size, b.words.length);
  const others = () => b.hangs.filter((h, i) => h && i !== b.near).length,
    n = others();
  key(b, 'Up');
  assert.deepEqual([b.hangs[b.near], others()], [true, n]);
  key(b, 'Down');
  assert.deepEqual([b.hangs[b.near], others()], [false, n]);
});
