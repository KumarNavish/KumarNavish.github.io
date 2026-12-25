// The films of the clocks, the guests and the beam on the table: the hand has the thing before, in and after the film. Their sentences, their numbers, and one thing at a time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
const paint = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 500 }) : () => {}), set: () => true });
globalThis.document ??= { title: '', querySelector: () => null, createElement: () => ({ getContext: () => paint }) };
const { beats: CLOCKS, Clocks, misfit, number, trips, wrong } = await import('../modules/town-clocks.mjs'),
  { beats: GUESTS, Guests, party } = await import('../modules/town-guests.mjs'),
  { beats: BEAM, Beam } = await import('../modules/town-beam.mjs'),
  { calls, others, parties, seven } = await import('../modules/clocks.mjs'),
  { spectrum } = await import('../modules/published-maths.mjs'),
  { ANSWERED, POSTED, RIGHT } = await import('../modules/words-film.mjs'),
  { KEEP } = await import('../modules/film.mjs'),
  { papers } = await import('../modules/content.mjs');

const { words } = JSON.parse(read('data/published.json')),
  SIZES = [[1440, 900], [1366, 640], [390, 844]], // prettier-ignore
  close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`),
  FILMS = { clocks: [CLOCKS, () => new Clocks([], 10)], guests: [GUESTS, () => new Guests()], beam: [BEAM, () => new Beam(words)] };
function made(f, w = 1440, h = 900) {
  let n = 0;
  const shape = () => ({ v: ++n, n: 3, set(l) { this.list = l; } }); // prettier-ignore
  f.build({ thing: shape, loose: shape, picture: () => ++n, ink: () => ++n });
  f.frame(w, h);
  f.mode = 'film';
  f.step(1 / 60);
  return f;
}
const run = (f, s) => {
    for (let k = 0; k < s * 60; k++) f.step(1 / 60);
  },
  said = (f, k) => f.moves[k][1] + 0.2, // when sentence k stands
  /** Everything that is drawn. */
  seen = (s) => JSON.stringify([s.cam, s.edge, s.faint, s.balls, s.things.map((t) => [t.shape.v, t.shape.list, t.m, t.map, t.tint])]);

for (const [name, [beats, make]] of Object.entries(FILMS)) {
  test(`${name}: short sentences, at most 70 seconds and the sentence to keep, the same at the same time, and nothing moves while one reads`, () => {
    for (const s of beats.flatMap((b) => [b.say, b.also].filter(Boolean))) {
      const l = s.split('<br>');
      assert.ok(l.length <= 2 && l.every((x) => x.split(' ').length <= 9), s);
      assert.ok(!/[–—]/.test(s) && !/\bAI\b/.test(s), s);
    }
    const f = made(make());
    assert.deepEqual(f.chapters.map((c) => c.name), ['What it does', 'The problem', 'Try it', 'Why', 'The idea', 'The test', 'Your turn']); // prettier-ignore
    assert.ok(f.length <= 70.5 && f.length + KEEP < 75, String(f.length));
    const ts = Array.from({ length: 60 }, (_, i) => (i * f.length) / 60),
      there = ts.map((t) => seen(f.scene(t)));
    for (let i = 59; i >= 0; i--) assert.equal(seen(f.scene(ts[i])), there[i], String(ts[i]));
    const g = made(make());
    for (const i of [30, 3, 41, 17]) seen(g.scene(ts[i]));
    for (const [a, z] of f.lines) assert.equal(seen(f.scene(a + 0.07)), seen(f.scene(z - 0.01)), String(a));
  });
  test(`${name}: the camera is heavy: no jump and no corner`, () => {
    for (const size of SIZES) {
      const f = made(make(), ...size),
        c = [];
      for (let t = 0; t < f.length; t += 1 / 60) c.push(f.camera(t));
      for (let i = 2; i < c.length; i++)
        for (const of of [(q) => q.at[0], (q) => q.at[1], (q) => q.far, (q) => q.yaw * 0.5]) {
          const bend = of(c[i]) - 2 * of(c[i - 1]) + of(c[i - 2]);
          assert.ok(Math.abs(bend) < 0.02, // it goes from place to place in two seconds
            `${size} ${(i / 60).toFixed(2)} ${bend}`);
        }
    }
  });
  test(`${name}: from the hand to the film, into the try and out of it, and to "Your turn" no thing jumps`, () => {
    for (const size of SIZES) {
      const f = made(make(), ...size),
        places = () => Object.values(f.state(t)).flat(3).filter((v) => typeof v === 'number'), // prettier-ignore
        [{ at }] = f.tries;
      let t = at,
        was;
      const goes = (mode, time, s, most) => {
        f.mode = mode;
        t = time;
        for (let k = 0; k < s * 60; k++) {
          f.step(1 / 60);
          const now = places();
          if (was && was.length === now.length) now.forEach((v, i) => assert.ok(Math.abs(v - was[i]) < most, `${mode} ${k} ${i}: ${was[i]} ${v}`));
          was = now;
        }
      };
      goes('film', at, 0.2, 0.8);
      goes('try', at, 0.5, 0.8);
      goes('film', at, 1.5, 0.8);
      goes('film', f.length, 0, 0.8);
      was = undefined;
      f.mode = 'turn';
      t = f.length;
      run(f, 4);
      assert.equal(f.mode, 'turn');
      assert.equal(f.in, 1);
      assert.ok(f.tell().split('<br>').every((l) => l.split(' ').length <= 9), f.tell()); // prettier-ignore
    }
  });
}

/** The things that stand on the paper where the white does not hide them (the shader of town.mjs fades from .42 on). */
const stand = ({ things, cam: { away: [ax, ay, w, d] } }) =>
  things.filter(({ m }) => {
    const [x, y, z] = m ? m.slice(12, 15) : [Infinity, 0, 0];
    return z > -0.2 && ((x - ax) / w) ** 2 + ((y - ay) / (y > ay ? d : 1.5 * d)) ** 2 < 0.42;
  });
for (const [name, [, make]] of Object.entries(FILMS))
  test(`${name}: on the way to "Your turn" the table is never empty, and the first picture is the last one of the film`, () => {
    for (const size of SIZES) {
      const f = made(make(), ...size),
        last = stand(f.scene(f.length)).length;
      f.mode = 'turn';
      for (let k = 0; f.in < 1; k++) {
        f.step(1 / 60);
        const s = f.scene(f.length),
          n = stand(s).length;
        assert.ok(n >= (name === 'beam' ? 3 : 12), `${size} ${k}: ${n}`);
        if (!k) assert.ok(Math.abs(n - last) < 4, `${size}: ${n} ${last}`);
      }
      // and at the end nothing jumps out of the picture
      const before = f.camera(f.length);
      f.step(1 / 60);
      assert.deepEqual(f.camera(f.length), before);
    }
  });
test('guests: the other parties stand until the table does', () => {
  for (const size of SIZES) {
    const f = made(new Guests(), ...size),
      high = (s, shape) => s.things.filter((t) => t.shape === shape).map((t) => t.m[14]);
    f.mode = 'turn';
    f.step(1 / 60);
    const first = high(f.scene(f.length), f.shape.brick);
    for (; f.in < 1; f.step(1 / 60)) {
      const s = f.scene(f.length),
        up = high(s, f.shape.screw)[0] > -0.01,
        stay = high(s, f.shape.brick).every((z, i) => Math.abs(z - first[i]) < 1e-6);
      assert.ok(up || stay, String(f.in));
    }
  }
});

test('clocks: ten beads are two hours; shared by five notes the number is 0.022; 41 of the 160 round trips are wrong, and none after the note is corrected', () => {
  const f = made(FILMS.clocks[1]()),
    beads = (t) => f.told_(t).beads.filter((b) => b[3] > 0).length;
  close(number(2), 1 - Math.cos((12 * Math.PI) / 180));
  close(number(2), spectrum(5, [[0, 1, -180], [1, 2, 60], [2, 3, 180], [3, 4, 240], [4, 0, -240]], true)[0], 1e-6); // prettier-ignore
  assert.equal(number(2).toFixed(3), '0.022');
  assert.match(CLOCKS[5].say, /0\.022/);
  const all = trips();
  assert.deepEqual([all.links.length, all.wrong.length, all.wrong.filter(Boolean).length], [17, 160, 41]);
  assert.match(CLOCKS[6].say.replace(/<\/?b>/g, ''), /17 notes, 160 round trips\.<br>One wrong note spoils 41/);
  for (let k = 2; k < 7; k++) assert.equal(beads(said(f, k)), 10);
  assert.deepEqual([f.told_(said(f, 6)).notes[4], f.told_(said(f, 7)).notes[4]], [-8, -10]);
});

test('clocks: however the clocks are set and whatever the notes say, the misfits together are what the watch is wrong', () => {
  for (let n = 0; n < 200; n++) {
    const notes = [-6, 2, 6, 8, -8].map((h, k) => h + 3 * Math.sin(3.7 * n + 5.1 * k)),
      turn = notes.map((_, i) => 5 * Math.sin(12.9 * n + 78.2 * i));
    close(misfit(notes, turn).reduce((a, b) => a + b, 0), wrong(notes), 1e-9);
  }
  assert.equal(wrong([-6, 2, 6, 8, -8]), 2);
});

test('guests: the statements, the heights and the three who are enough; no two are, and no table of the 40 is higher than its blocks', () => {
  const N = seven(),
    f = made(new Guests()),
    of = (n) => N.city.findIndex((c) => c.n === n),
    out = (...l) => party(N, l.reduce((a, n) => a | (1 << of(n)), 0)); // prettier-ignore
  assert.deepEqual([N.step(of('Anna'), of('Ben')), N.step(of('Ben'), of('Carla')), N.step(of('Anna'), of('Carla'))], [2, 1, 6]);
  assert.deepEqual([out(), out('Mei'), out('Mei', 'Luis')].map((p) => p.least.toFixed(2)), ['2.06', '1.17', '0.63']);
  assert.equal(out('Mei', 'Luis', 'Carla').bad, 0);
  for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) assert.ok(party(N, (1 << a) | (1 << b)).least > 0);
  // the table of the film stands where the number says
  [[4, 0], [5, 2.056], [6, 1.172], [7, 0.628], [8, 0]].forEach(([k, h]) => close(f.told_(said(f, k)).level, h, 1e-3)); // prettier-ignore
  assert.equal(f.many.length, 40);
  for (const { least, fewest } of f.many) assert.ok(least <= fewest + 1e-9);
  assert.equal(parties().filter((p) => Math.ceil(p.least - 1e-9) === p.fewest).length, 102);
  // each who left stands on the block taken along, and none is left
  const s = f.told_(said(f, 8));
  [3, 5, 4].forEach((v, i) => [0, 1].forEach((j) => close(s.at[v][j], s.tower[2 - i][j])));
});

test('guests: the film sends four out one after the other, and only with the fourth the rest agree', () => {
  const f = made(new Guests()),
    s = f.told_(said(f, 4)),
    away = s.at.map((_, v) => v).filter((v) => f.N.links.every((l, i) => (l.s !== v && l.t !== v) || s.ties[i] < 0.01));
  assert.equal(away.length, 4);
  assert.equal(f.known(away.reduce((a, v) => a | (1 << v), 0)).bad, 0);
  const row = [...away].sort((a, b) => s.at[a][0] - s.at[b][0]);
  row.reduce((g, v) => (assert.ok(f.known(g).bad > 0), g | (1 << v)), 0);
});

test('guests, your turn: other parties; the paper brings the next; what the number promises is just enough', () => {
  const f = made(new Guests());
  f.mode = 'turn';
  run(f, 3);
  for (let k = 0; k < others; k++) {
    assert.equal(f.N.city[0].n, calls(k).city[0].n);
    const { must } = f.now;
    assert.match(f.tell(), new RegExp(`at least ${must} must leave`));
    for (let i = 0; i < must; i++) {
      assert.ok(f.now.bad);
      f.next();
      run(f, 3);
    }
    assert.equal(f.now.bad, 0);
    assert.match(f.tell(), /fewer was impossible/);
    assert.ok(f.key({ key: 'p' }));
    run(f, 3);
  }
});

test('beam: 1,239 and 548 people, a new person whose topics add up to 2.3, and 78 of 100', () => {
  const f = made(new Beam(words)),
    n = (v) => v.toLocaleString('en-US');
  assert.ok(BEAM[1].say.includes(n(ANSWERED)) && BEAM[1].say.includes(n(POSTED)) && BEAM[7].say.includes(String(RIGHT)));
  const times = (l) => (2 ** Math.abs(l.reduce((s, i) => s + f.arm[i], 0))).toFixed(1);
  assert.deepEqual([times(f.writes.slice(0, 1)), times(f.writes)], ['1.2', '2.3']);
  close(f.told_(said(f, 3)).angle, f.leans(f.writes.slice(0, 1)));
  close(f.told_(said(f, 5)).angle, f.leans(f.writes));
  assert.ok(f.told_(said(f, 5)).angle < 0);
  // 50 of each side, 39 of each told rightly; the colour is where they belong
  for (const red of [0, 1]) {
    const all = f.people.filter((q) => q.red === red);
    assert.deepEqual([all.length, all.filter((q) => q.side === red).length], [50, RIGHT / 2]);
    assert.equal(new Set(f.people.filter((q) => q.side === red).map((q) => q.place)).size, 50);
  }
  // no block stands in another one while they hang there
  const { at } = f.told_(said(f, 5));
  at.forEach((a, i) => at.slice(0, i).forEach((b) => assert.ok(Math.abs(a[0] - b[0]) > 1.7 || Math.abs(a[2] - b[2]) > 0.8 || Math.abs(a[1] - b[1]) > 0.4)));
});

test('the cards say what is measured and what is drawn', () => {
  const of = (id) => papers.find((p) => p.id === id).measured.join(' ');
  assert.match(of('gain-graphs'), /12 minutes[\s\S]*0\.022[\s\S]*41 red ones/);
  assert.match(of('spectral-bounds'), /made up[\s\S]*102 parties/);
  assert.match(of('interaction-dynamics'), /made up[\s\S]*No real post is shown/);
});
