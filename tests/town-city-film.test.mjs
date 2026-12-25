// The film of the deliveries: what it says is in the data, what stands on the table shows it, and it is a pure function of time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { read } from './files.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document = {
  title: '',
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({}), set: () => true }) }),
};
const { CityFilm } = await import('../modules/town-city-film.mjs'),
  { means } = await import('../modules/town-city.mjs'),
  { EACH } = await import('../modules/town-pieces.mjs'),
  { HERO, HOME, onTile, ways } = await import('../modules/city-ways.mjs'),
  { outside, pieces } = await import('../modules/houses.mjs'),
  { drive, road } = await import('../modules/van.mjs'),
  { stands } = await import('../modules/town-city-toys.mjs'),
  { streets } = await import('../modules/published-maths.mjs');
const { boston } = JSON.parse(read('data/published.json')),
  lists = streets(new Uint8Array(gunzipSync(readFileSync(new URL('../data/streets.bin', import.meta.url)))).buffer),
  close = (a, b, e = 1e-4) => Math.abs(a - b) < e,
  plain = (s) => s.replace(/<br>/g, ' ').replace(/<\/?b>/g, ''),
  mean = means(boston),
  N = 795,
  SIZES = [[1440, 900], [390, 844]];
/** The film on a table that only takes notes. */
function film(w = 1440, h = 900) {
  const f = new CityFilm(boston, lists),
    stand = () => ({ block: null, say(s) { this.text = s; this.block = { of: this }; }, at(...a) { this.place = a; } }), // prettier-ignore
    shape = (name) => ({ name }),
    board = () => ({ groups: [0, 1, 2].map((i) => shape('houses' + i)), lots: shape('lots'), streets: shape('streets'), lit: shape('lit'), feet: shape('feet') });
  f.town = { pieces: new Float32Array(EACH * (N + 4)), tops: { grid: [] }, ink: () => 1 };
  Object.assign(f, { boards: [board(), board()], man: shape('man'), shape: shape('van'), parcel: shape('parcel'), pole: shape('pole'), flag: stand(), times: [stand(), stand()], seen_: [stand(), stand()], shows_: stand(), load: { lift: new Float32Array(404) } }); // prettier-ignore
  f.frame(w, h);
  f.mode = 'film';
  return f;
}
const [ONE, HOMES, CITY, FLAT, , KNOW, BUSY, STREETS, IDEA, LEARN, TEST, LAST] = Array.from({ length: 12 }, (_, k) => k),
  rest = (f, k) => f.moves[k][1] + 0.4,
  piece = (f, i) => [...f.town.pieces.slice(EACH * i, EACH * (i + 1))],
  share = (f, i) => (piece(f, i)[5] - 0.1) / 3.3,
  papers = (s) => s.blocks.map((o) => o.of.text).filter(Boolean),
  run = (f, s) => {
    let n = 0;
    while (n < s * 60 && f.step(1 / 60)) n++;
    return n / 60;
  };

test('the numbers in the sentences are in the data', () => {
  const f = film(),
    said = (k) => plain(f.at(rest(f, k)).say.text);
  assert.deepEqual([boston.p.length, boston.k[HOME], boston.k[HERO]], [N, 1, 0]);
  assert.match(said(ONE), /100 parcels/);
  assert.match(said(HOMES), /one minute/);
  assert.match(said(CITY), /over four minutes/);
  assert.match(said(KNOW), /795/);
  assert.match(said(BUSY), /only three parking places/);
  assert.match(said(TEST), /more than half/);
  assert.equal(f.examples[1].count.lot, 3);
  assert.ok(f.examples[1].count.flat > 9 && f.examples[0].count.flat < 4);
  // both flags of the two stops, and the counts beside the busy area
  assert.deepEqual(papers(f.scene(rest(f, HOMES))), [['1:03', 'minutes']]);
  assert.ok(papers(f.scene(rest(f, CITY))).some((s) => s[0] === '4:22'));
  const seen = papers(f.scene(rest(f, BUSY)));
  assert.ok(seen.some((s) => s.join(' ') === `${f.examples[1].count.flat} tall houses`) && seen.some((s) => s.join(' ') === 'only 3 parking places'));
  // red on the map and more than 30 in 100, or blue and not more: 538 areas, more than half
  assert.equal(boston.p.filter((p, i) => (boston.k[i] === 0) === p > 0.3).length, 538);
});

test('it is short, its sentences too, and nothing moves while one is read', () => {
  for (const size of SIZES) {
    const f = film(...size);
    assert.ok(f.length <= 70, String(f.length));
    for (const [a, z, text] of f.lines) {
      const lines = text.split('<br>');
      assert.ok(lines.length <= 2 && lines.every((l) => l.split(' ').length <= 9) && !/[\u2013\u2014]/.test(text), text);
      assert.ok(z - a > 0.5 + 0.27 * plain(text).split(' ').length, text);
      const see = (t) => JSON.stringify([((s) => [s.cam, s.meshes, s.balls])(f.scene(t)), [...f.town.pieces.slice(0, EACH * f.town.count)], [...f.load.lift]]);
      assert.equal(see(a + 0.01), see(z - 0.01), text);
    }
    assert.deepEqual(f.chapters.map((c) => c.name), ['What it does', 'The problem', 'Try it', 'Why', 'The idea', 'The test', 'Your turn']);
  }
});

test('the blocks: as planned, blank, sorted by the map alone, planned but for those kept back, and expected', () => {
  for (const size of SIZES) {
    const f = film(...size);
    f.scene(0);
    for (let i = 0; i < N; i++) assert.ok(close(share(f, i), boston.p[i]), String(i));
    f.scene(rest(f, KNOW));
    let known = 0;
    for (let i = 0; i < N; i++) {
      if (i === HOME || i === HERO) continue; // these two are boards
      if (share(f, i) > 1e-4) (known++, assert.ok(close(share(f, i), boston.p[i])));
    }
    assert.equal(known, 4); // the one where the van came to, and three more
    f.scene(rest(f, IDEA));
    for (let i = 0; i < N; i++) assert.ok(close(share(f, i), mean[boston.k[i]]) && close(piece(f, i)[4], 0.3336), String(i));
    // its colour is the kind
    for (let i = 0; i < N; i++) assert.equal(piece(f, i)[8] > piece(f, i)[10], boston.k[i] === 0);
    f.scene(rest(f, LEARN));
    const back = f.kept.filter(Boolean).length;
    assert.ok(back > 120 && back < 200);
    for (let i = 0; i < N; i++) if (!f.kept[i]) assert.ok(close(share(f, i), boston.p[i]), String(i));
    f.scene(rest(f, LAST));
    for (let i = 0; i < N; i++) assert.ok(close(share(f, i), mean[boston.k[i]]), String(i));
    assert.deepEqual(f.flag.text, ['expected: 41', 'of 100 take long']);
  }
});

test('the column: 55 of 100 of its height are blue', () => {
  const f = film();
  f.scene(rest(f, TEST));
  assert.equal(f.town.count, N + 4);
  const [a, c] = [piece(f, N + 2), piece(f, N + 3)];
  assert.ok(close(a[5] / (a[5] + c[5]), 0.55) && c[2] >= a[5]);
  assert.deepEqual(f.shows_.text, ['55 of 100', 'explained by the map']);
});

test('the van keeps to its streets, stands at the door and in the second row, and all 100 parcels go into it', () => {
  const f = film(),
    van = (t) => f.scene(t).meshes.find((m) => m.shape.name === 'van').at;
  for (const [k, move, a, z] of [[0, HOMES, 0, 1], [1, CITY, 0.45, 1]]) {
    const way = pieces(lists[[HOME, HERO][k]]).filter((p) => p[5] > 1);
    let was = null;
    for (let u = a; u <= z; u += 0.01) {
      const [X, Y, q] = van(f.moves[move][0] + u * (f.moves[move][1] - f.moves[move][0])),
        [x, y] = [X - f.sites[k][0], f.sites[k][1] - Y],
        far = Math.min(...way.map(([a, b, c, e]) => {
          const v = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)));
          return Math.hypot(x - a - v * (c - a), y - b - v * (e - b));
        }));
      assert.ok(far < 0.35, `${k} ${u} ${far}`);
      if (was) assert.ok(Math.hypot(X - was[0], Y - was[1]) < 0.9 && Math.abs(Math.atan2(Math.sin(q - was[2]), Math.cos(q - was[2]))) < 0.5, `${k} ${u}`);
      was = [X, Y, q];
    }
  }
  assert.ok(ways.length === 2 && onTile([127.5, 127.5]).every((v) => close(v, 0)));
  f.scene(rest(f, ONE));
  const heap = Array.from({ length: 100 }, (_, i) => [...f.load.lift.slice(4 * i, 4 * i + 3)]);
  assert.equal(new Set(heap.map((p) => p.map((v) => v.toFixed(3)).join())).size, 100);
  const [x, y] = van(rest(f, HOMES));
  for (let i = 0; i < 101; i++) assert.ok(close(f.load.lift[4 * i], x, 1e-3) && close(f.load.lift[4 * i + 1], y, 1e-3), String(i));
});

test('the toys: every corner is a number, and all of them stand on their board', () => {
  const f = film();
  [HOME, HERO].forEach((i, k) => {
    const { groups, lots } = stands(k, f.examples[k], lists[i], [0, 0]);
    for (const m of [...groups, lots]) {
      assert.ok(m.length % 30 === 0 && m.length && m.every(Number.isFinite));
      for (let q = 0; q < m.length; q += 10) assert.ok(outside(m[q], -m[q + 1]) < 0.05 && m[q + 2] > -0.001 && m[q + 2] < 1.4);
    }
  });
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const see = (f, t) => {
      const { cam, meshes, balls, blocks } = f.scene(t);
      return JSON.stringify([cam, meshes, balls, blocks.length, papers({ blocks }), [...f.town.pieces.slice(0, EACH * f.town.count)], f.at(t).say]);
    },
    f = film(),
    ts = Array.from({ length: 70 }, (_, i) => (i * f.length) / 70),
    there = ts.map((t) => see(f, t));
  for (let i = 69; i >= 0; i--) assert.equal(see(f, ts[i]), there[i], String(ts[i]));
  const g = film();
  for (const i of [30, 3, 55, 17]) assert.equal(see(g, ts[i]), there[i]);
});

test('the camera has no jump and no corner', () => {
  for (const size of SIZES) {
    const f = film(...size),
      C = [];
    for (let t = 0; t <= f.length; t += 1 / 60) {
      const cam = f.camera(t);
      C.push([...cam.at.map((v) => (20 * v) / cam.far), 20 * Math.log(cam.far), cam.yaw / 3, cam.pitch / 3]);
    }
    for (let i = 2; i < C.length; i++) {
      const bend = Math.hypot(...C[i].map((v, k) => v - 2 * C[i - 1][k] + C[i - 2][k])),
        go = Math.hypot(...C[i].map((v, k) => v - C[i - 1][k]));
      assert.ok(bend < 0.12 && go < 1.2, `${size} ${(i / 60).toFixed(2)} ${bend} ${go}`);
    }
  }
});

test('try it: the van is put into areas, each tells its share, and the film goes on from there', () => {
  const f = film(),
    { at } = f.tries[0];
  f.mode = 'try';
  f.step(1 / 60);
  f.scene(at);
  assert.match(plain(f.asks()), /^Put the van into another area/);
  for (const [k, i] of [100, 500, 676].entries()) {
    f.go(i);
    run(f, 6);
    f.scene(at);
    assert.equal(plain(f.asks()), `Here ${Math.round(100 * boston.p[i])} of 100 stops take long. ${793 - k} areas are left.`);
  }
  assert.ok(!f.done());
  for (let i = 0; i < 150; i++) f.step(1 / 60);
  assert.ok(f.done());
  f.mode = 'film';
  assert.ok(run(f, 6) < 5);
  const g = film();
  f.scene(at);
  g.scene(at);
  assert.deepEqual([...f.town.pieces], [...g.town.pieces]);
});

test('your turn: every area says its kind and its streets, first as the map expects, then as planned', () => {
  for (const size of SIZES) {
    const f = film(...size);
    f.mode = 'turn';
    f.step(1 / 60);
    run(f, 4);
    assert.match(f.tell(), /^Put the van anywhere/);
    for (const i of [0, 100, HOME, 700, 794]) {
      const [wide, small] = f.signs[i],
        kind = boston.k[i];
      f.marble.to = 0;
      f.go(i);
      run(f, 8);
      f.scene(f.length);
      const says = `${kind ? 'Quiet homes' : 'Busy city'}: ${wide} wide road${wide === 1 ? '' : 's'}, ${small} small.`;
      assert.equal(plain(f.tell()), `${says} From the map, ${kind ? 23 : 41} of 100 stops take long.`);
      f.key({ key: 'm' });
      run(f, 8);
      f.scene(f.length);
      assert.equal(plain(f.tell()), `${says} As planned, ${Math.round(100 * boston.p[i])} of 100 stops take long.`);
      assert.equal(f.flag.text[0], `planned: ${Math.round(100 * boston.p[i])}`);
    }
  }
});

/* ---------- what is true of Boston, whatever the picture is ---------- */
test('the map and the planned times: most areas with many long stops are busy city, though this is the smaller part', () => {
  const long = boston.p.map((p) => p > 0.3),
    city = (i) => !boston.k[i],
    part = (test, of) => boston.p.filter((_, i) => of(i) && test(i)).length / boston.p.filter((_, i) => of(i)).length;
  assert.equal(Math.round(100 * part(city, (i) => long[i])), 61);
  assert.equal(Math.round(100 * part((i) => !city(i), (i) => !long[i])), 73);
  assert.ok(part(city, () => true) < 0.42);
  const agree = boston.p.filter((_, i) => city(i) === long[i]).length;
  assert.equal(agree, 538);
  assert.ok(Math.abs(agree / N - 2 / 3) < 0.02);
});

test('the example areas: the counts are those of the things that stand there, none on a street, none in another', () => {
  const f = film();
  f.examples.forEach(({ bodies, count }, k) => {
    for (const sort of ['lot', 'house', 'flat']) assert.equal(bodies.filter((b) => b.sort === sort).length, count[sort]);
    const way = pieces(lists[[HOME, HERO][k]]);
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
  assert.deepEqual([HOME, HERO, boston.k[HOME], boston.k[HERO]], [399, 676, 1, 0]);
  assert.ok(homes.house > 2 * city.house && city.flat > 9 && homes.flat < 4 && city.wide > homes.wide);
  assert.equal(city.lot, 3);
  assert.deepEqual(film().examples[0].count, homes, 'the same every time');
});

test('the van brakes before a corner and before it stands', () => {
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
});
