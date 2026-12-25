// The town of food photos: who stands in the ring is what was counted, the two pins stand where they were measured, the film is a pure function of time, and every photo has its credit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { projects } from '../modules/content.mjs';
import { drift } from '../modules/drift-words.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
const paint = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 500 }) : () => {}), set: () => true });
globalThis.document ??= { title: '', querySelector: () => null, createElement: () => ({ getContext: () => paint }) };
const { PizzaTown, R, FIVE, TEST, TRUST, beats, carried, side, trust } = await import('../modules/town-pizza.mjs'),
  { KEEP } = await import('../modules/film.mjs');

const D = JSON.parse(read('data/drift/drift.json')),
  N = 1440,
  close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`),
  up = (l) => [...l].sort((a, b) => a - b),
  pizzas = (l) => l.filter((i) => D.names[D.kind[i]] === 'Pizza').length,
  SIZES = [[1440, 900], [390, 844]];

/** The film without a window: what is drawn is only noted. */
function film(w = 1440, h = 900, mode = 'film') {
  const f = new PizzaTown(D, {});
  let n = 0;
  f.build({
    gl: new Proxy({}, { get: (_, k) => (/^[A-Z_]+$/.test(k) ? 1 : () => ({})) }),
    blocks: ({ at, size }) => ({ at, size, lift: new Float32Array(at.length), placed() {} }),
    mesh: () => ({ v: ++n }),
    photos: () => ++n,
    ink: () => ++n,
  });
  f.frame(w, h);
  f.mode = mode;
  return f;
}
const seen = (s) => JSON.stringify([s.cam, s.balls, s.meshes, s.line, s.faint, s.away, s.edge, s.blocks.map(({ of, t, late, grow, paler }) => [...[of.lift, of.at].map((a) => a.reduce((x, v, i) => x + v * (1 + (i % 977)), 0)), t, late, grow, paler])]),
  run = (f, s) => {
    for (let k = 0; k < s * 60; k++) f.step(1 / 60);
  };
/** Where every photo is now, as the renderer has it. */
const places = (f) => {
  const l = [];
  f.seat.forEach((g, k) => g.forEach((i, j) => (l[i] = f.groups[k].of.lift.slice(4 * j, 4 * j + 3))));
  return l;
};

test('1,440 photos, 60 of each dish, and the pizzas that were counted among the 60 nearest', () => {
  assert.equal(D.kind.length, N);
  assert.equal(D.names.length, 24);
  for (const k of D.names.keys()) assert.equal(D.kind.filter((x) => x === k).length, 60, D.names[k]);
  for (const l of Object.values(D.found)) assert.equal(new Set(l).size, 60);
  assert.deepEqual(Object.fromEntries(Object.entries(D.found).map(([k, l]) => [k, pizzas(l)])), { before: 22, stay: 16, others: 11, five: 26 });
  assert.ok(D.near.every((i) => i >= 330 && D.names[D.kind[i]] === 'Pizza'));
});

test('the ring holds exactly the 60 nearest: before, after, and where the pin goes', () => {
  for (const size of SIZES) {
    const f = film(...size);
    for (const [beat, l] of [[1, 'before'], [3, 'stay'], [5, 'five']]) {
      const s = f.scene(f.moves[beat][1] + 0.5),
        [x, y] = s.meshes.find((m) => m.shape === f.ring).at,
        [px, py] = s.meshes.find((m) => m.shape === f.pins.red).at;
      close(x, px);
      close(y, py);
      assert.deepEqual(up([...places(f)].flatMap((p, i) => (Math.hypot(p[0] - x, p[1] - y) < R ? [i] : []))), up(D.found[l]), `${size} ${l}`);
      // the pizzas in it are raised, and only they
      const high = places(f).flatMap((p, i) => (p[2] > 0.3 && f.pizza[i] && D.found[l].includes(i) ? [i] : []));
      assert.equal(high.length, pizzas(D.found[l]), l);
    }
  }
});

test('the visitor updates the town by the marble: 22, then 16, and back; a photo that is touched says its name', () => {
  const f = film(1440, 900, 'open'),
    count = () => (f.scene(0), pizzas([...places(f)].flatMap((p, i) => (Math.hypot(p[0] - f.set.pin[0], p[1] - f.set.pin[1]) < R ? [i] : []))));
  assert.equal(count(), 22);
  assert.equal(f.set_(1), 1);
  run(f, 6);
  assert.deepEqual([f.U, f.marble.x, count()], [1, 1, 16]);
  assert.equal(f.step(1 / 60), false); // it rests, and nothing more is drawn
  const i = D.found.stay.find((k) => f.pizza[k]),
    [x, y] = places(f)[i];
  f.over({ eye: [x, y, 50], d: [0, 0, -1] });
  assert.match(f.label().html, /^<b>Pizza<\/b> one of the 60 nearest$/);
  f.over(null);
  f.move(-1);
  run(f, 6);
  assert.equal(count(), 22);
  // the film finds everything at home again
  f.set_(1);
  run(f, 4);
  f.mode = 'film';
  run(f, 0.9);
  assert.deepEqual([f.U, f.marble.x], [0, 0]);
});

test('a block is pushed up, carried, set down and settles; some come later', () => {
  let high = 0;
  for (let i = 0; i < 400; i += 7) {
    assert.deepEqual([carried(0, i, 0, 0), carried(1, i, 20, 0)], [[0, 0], [1, 0]]);
    let was = 0;
    for (let u = 0; u <= 1; u += 0.004) {
      const [go, z] = carried(u, i, (i % 40) - 20, 0);
      assert.ok(go >= was && z >= 0 && z < 1.3);
      was = go;
      high = Math.max(high, z);
    }
  }
  assert.ok(high > 0.9);
  assert.ok(side(0) > side(1000));
});

test('the pin goes five sevenths of the way from where all others went to the middle of the five kept photos', () => {
  close(FIVE, 5 / 7);
  const f = film(),
    s = f.scene(f.moves[5][1] + 0.3),
    [x, y] = s.meshes.find((m) => m.shape === f.pins.red).at,
    mean = [0, 1].map((k) => f.photos.reduce((a, p) => a + p[k], 0) / 5);
  [x, y].forEach((v, k) => close(v - f.set.pin[k], f.others[k] + FIVE * (mean[k] - f.others[k])));
});

test('the two places on the thread, for never, a little, often and all the time', () => {
  assert.deepEqual(TRUST.map((o) => [o.shown, o.best, o.usual]), [[0, 77, 78], [4, 57, 95], [16, 18, 97], [64, 15, 97]]);
  TRUST.forEach(({ best, usual }, k) => assert.deepEqual(trust(k), { best, usual }));
  assert.deepEqual(TEST, { alone: 14.7, own: 35 });
  for (const size of SIZES) {
    const f = film(...size);
    for (const [beat, k] of [[6, 0], [7, 3], [8, 3]]) {
      const { meshes } = f.scene(f.moves[beat][1] + 0.3),
        pegs = meshes.filter((m) => m.shape === f.peg).map((m) => m.at[0]),
        at = (shape) => (100 * (meshes.find((m) => m.shape === shape).at[0] - pegs[0])) / (pegs[1] - pegs[0]);
      close(at(f.pins.blue), TRUST[k].best, 1e-6);
      close(at(f.pins.usual), TRUST[k].usual, 1e-6);
    }
    // so many blocks of a hundred stand high
    const { size: s } = f.answers.of,
      high = (o) => Array.from({ length: 100 }, (_, i) => s[4 * i + o]).filter((v) => v > 0.5).length;
    assert.deepEqual([high(2), high(3)], [15, 35]);
  }
});

test('Your turn: the visitor pulls the pin, and only then the best place is shown', () => {
  const f = film(1440, 900, 'turn');
  run(f, 2.2);
  const blue = () => f.scene(f.length).meshes.find((m) => m.shape === f.pins.blue).at[3];
  assert.ok(blue() < -4);
  assert.match(f.tell(), /practised a little\.<br>Where should the pin stand/);
  const down = (x, y) => ({ eye: [x, y - 0.01, 60], d: [0, 0.01 / 60, -1] }),
    side = (x) => ({ eye: [x, -60, 1], d: [0, 1, 0] });
  assert.equal(f.take(side(f.on(50))), true);
  f.pull(side(f.on(30)));
  f.drop();
  run(f, 1.5);
  close(blue(), 0);
  assert.match(f.tell(), /The best place was <b>57<\/b>, yours is <b>30<\/b>\.<br>Programs now say <b>95<\/b>/);
  // the marble rolls to another of its four places: again the visitor says it first
  const [x, y, l] = f.set.dial;
  assert.equal(f.take(down(x + l / 3, y)), true);
  f.pull(down(x + 0.98 * l, y));
  run(f, 0.5);
  f.drop();
  run(f, 4);
  assert.equal(f.yours.x, 1);
  assert.match(f.tell(), /practised all the time/);
  assert.ok(blue() < -4);
  assert.equal(f.key({ key: 'Enter', target: {} }), true);
  run(f, 1.5);
  assert.match(f.tell(), /<b>15<\/b>, yours is <b>50<\/b>/);
  assert.equal(f.step(1 / 60), false);
});

test('the film: short sentences with time to read, at most 70 seconds and the sentence to keep, the same at the same time', () => {
  for (const { say } of beats) {
    const l = say.split('<br>');
    assert.ok(l.length <= 2 && l.every((x) => x.split(' ').length <= 9), say);
    assert.ok(!/[–—]/.test(say) && !/\bAI\b/.test(say), say);
  }
  const { keep } = projects.find((p) => p.id === 'drift');
  assert.equal(keep, 'Trust a kept photo less, the more often it was practised.');
  for (const size of SIZES) {
    const f = film(...size);
    assert.ok(f.length <= 70.5 && f.length + KEEP < 75, String(f.length));
    const ts = Array.from({ length: 50 }, (_, i) => (i * f.length) / 50),
      there = ts.map((t) => seen(f.scene(t)));
    for (let i = 49; i >= 0; i--) assert.equal(seen(f.scene(ts[i])), there[i], String(ts[i]));
    // nothing moves while a sentence stands
    for (const [a, z] of f.lines) assert.equal(seen(f.scene(a + 0.07)), seen(f.scene(z - 0.01)), String(a));
  }
});

test('the camera is heavy: no jump and no corner', () => {
  for (const size of SIZES) {
    const f = film(...size),
      c = [];
    for (let t = 0; t < f.length; t += 1 / 60) c.push(f.camera(t));
    for (let i = 2; i < c.length; i++)
      for (const of of [(q) => q.at[0], (q) => q.at[1], (q) => q.far, (q) => q.yaw * 0.5]) {
        const bend = of(c[i]) - 2 * of(c[i - 1]) + of(c[i - 2]);
        assert.ok(Math.abs(bend) < 0.02, `${size} ${(i / 60).toFixed(2)} ${bend}`);
      }
  }
});

test('the card tells the limits', () => {
  const all = drift.measured.join(' ');
  for (const s of ['one small program, trained once', 'These were not food', '0.2 to 1.7', 'the gain is small', '77, 57, 18 and 15', '78, 95, 97 and 97', '14.7', '35.0']) assert.ok(all.includes(s), s);
});

test('every photo has author, title and link', () => {
  const rows = [...read('data/drift/credits.html').matchAll(/<li><a href="https:\/\/[^"]+">[^<]+<\/a> by [^<]+, ([^<]+)<\/li>/g)].map((m) => m[1]);
  assert.equal(rows.length, N + 20 + 17);
  assert.deepEqual(rows.slice(0, N), D.kind.map((k) => D.names[k].toLowerCase()));
  assert.equal(new Set(rows.slice(N, N + 20)).size, 20);
  assert.ok(rows.slice(N + 20).every((s) => s === 'pizza'));
});
