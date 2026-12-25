// The film of the weather program: what it says is worked out by the method of the paper, what stands on the table shows it, and it is a pure function of time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
let ink = []; // what is printed on the sheet in work
globalThis.document = {
  title: '',
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => ({ getContext: () => new Proxy({ fillRect: () => (ink = []), fillText: (s) => ink.push(s) }, { get: (o, k) => o[k] ?? (() => ({ addColorStop() {} })), set: () => true }) }),
};
const { Ground, THERE } = await import('../modules/published-maths.mjs'),
  { RainFilm } = await import('../modules/town-rain-film.mjs'),
  { EACH } = await import('../modules/town-pieces.mjs'),
  { HIGH, LOW, N } = await import('../modules/town-rain.mjs'),
  { AGAIN, EARLY, KEPT, START, WEEKS, wetDays } = await import('../modules/rain-days.mjs');
const weather = JSON.parse(read('data/weather.json')),
  starts = JSON.parse(read('data/natural-gradient/starts.json')),
  close = (a, b, e = 1e-4) => Math.abs(a - b) < e,
  plain = (s) => s.replace(/<br>/g, ' ').replace(/<\/?b>/g, '');
/** The film on a table that only takes notes. */
function film(w = 1440, h = 900) {
  const f = new RainFilm(weather, starts);
  f.town = {
    pieces: new Float32Array(EACH * f.most),
    gl: { deleteVertexArray() {} },
    mesh: (data) => ({ n: data.length / 10, data }),
    ink: () => [...ink],
    tops() {},
    stand: () => ({ block: null, say(s) { this.text = s; this.block = { of: this }; }, at(...a) { this.place = a; } }),
    blocks: ({ at, size, look, near }) => ({ at, sizes: size, look, lift: new Float32Array(4 * near), scored() {} }),
  }; // prettier-ignore
  f.flag = f.town.stand();
  f.word = f.town.stand();
  f.thread_ = f.town.blocks({ size: [1, 1, 1, 1], near: 1 });
  f.frame(w, h);
  f.build();
  f.mode = 'film';
  return f;
}
const SIZES = [[1440, 900], [390, 844]],
  rest = (f, k) => f.moves[k][1] + 0.4,
  piece = (f, i) => [...f.town.pieces.slice(EACH * i, EACH * (i + 1))],
  sure = (f, i) => (piece(f, i)[5] - LOW) / (HIGH - LOW),
  run = (f, s) => {
    let n = 0;
    while (n < s * 60 && f.step(1 / 60)) n++;
    return n / 60;
  };

test('the numbers in the sentences are worked out', () => {
  const f = film(),
    said = (k) => plain(f.at(rest(f, k)).say.text),
    after = (r, k) => f.yesAt(RainFilm.along(r, k));
  assert.equal(N, 160);
  assert.equal(wetDays(weather).length, WEEKS);
  assert.equal(WEEKS, 14);
  assert.deepEqual([f.first.rounds, f.first.took, f.second.took], [4817, 220, 421]);
  assert.deepEqual([after(f.first, 0), after(f.first, EARLY), after(f.first, 220), after(f.second, 421)], [40, 100, 130, 134]);
  assert.equal(EARLY, 50);
  assert.match(said(0), /says 90%\.$/);
  assert.match(said(1), /160 versions/);
  assert.match(said(2), /last 14 days/);
  assert.equal(said(3), 'After 50 rounds, 100 say rain. How long must they learn at most?');
  assert.match(said(5), /134 say rain/);
  assert.match(said(8), /at most 4,817 rounds\.$/);
  assert.match(said(9), /^They needed 220\./);
  assert.match(said(10), /^From 160 other starts/);
});

test('it is short, its sentences too, and nothing moves while one is read', () => {
  for (const size of SIZES) {
    const f = film(...size);
    assert.ok(f.length <= 70, String(f.length));
    for (const [a, z, text] of f.lines) {
      const lines = text.split('<br>');
      assert.ok(lines.length <= 2 && lines.every((l) => l.split(' ').length <= 9) && !/[\u2013\u2014]/.test(text), text);
      assert.ok(z - a > 0.5 + 0.27 * plain(text).split(' ').length, text);
      const see = (t) => JSON.stringify([f.scene(t).cam, f.scene(t).balls, [...f.town.pieces.slice(0, EACH * f.town.count)]]);
      assert.equal(see(a + 0.01), see(z - 0.01), text);
    }
    assert.equal(f.chapters.length, 7);
    assert.deepEqual(f.chapters.map((c) => c.name), ['What it does', 'The problem', 'Try it', 'Why', 'The idea', 'The test', 'Your turn']);
  }
});

test('at rest every block is as high as its version is sure, and the flag has counted them', () => {
  for (const size of SIZES) {
    const f = film(...size);
    for (const [k, r, n, yes] of [[1, f.first, 0, 40], [3, f.first, EARLY, 100], [5, f.second, 421, 134], [6, f.second, 421, 134], [8, f.first, 0, 40], [9, f.first, 220, 130]]) {
      f.scene(rest(f, k));
      for (let i = 0; i < N; i++) assert.ok(close(sure(f, i), RainFilm.says(i, RainFilm.along(r, n))), `${k} ${i}`);
      assert.equal(f.flag.text[0], `${yes} of 160`);
    }
  }
});

test('ten blocks stand between the two wires, and in every round of both runs they stay there', () => {
  const f = film(),
    { M } = f.ground,
    between = ([, c], [lo, hi]) => c >= lo - 1e-9 && c <= hi + 1e-9;
  for (const [r, s] of [[f.first, START], [f.second, AGAIN]]) {
    const limits = [Math.min(s[1], 1 / Math.sqrt(M)), Math.max(s[1], Math.sqrt(2))];
    for (let k = 0; k <= r.took; k++) assert.ok(between([0, r.c[k]], limits), String(k));
    if (r === f.second) assert.deepEqual(f.limits_, limits);
  }
  const scene = f.scene(rest(f, 6)),
    row = Array.from({ length: N }, (_, i) => i).filter((i) => close(piece(f, i)[1], f.set.row[2]));
  assert.equal(row.length, 10);
  assert.ok(scene.meshes.some((m) => m.shape === f.frame_));
  row.forEach((i, j) => j && assert.ok(piece(f, i)[5] > piece(f, row[j - 1])[5])); // by size
});

test('the stair takes the fixed share, the learning is always below it, and it ends where the thread ends', () => {
  const f = film(),
    { first } = f;
  for (let k = 0; k <= first.took; k++) assert.ok(f.wrong(first, k) <= first.gap * first.share ** k + 1e-9);
  assert.equal(((1 - first.share) * 100).toFixed(2), '0.13');
  f.scene(rest(f, 8));
  const { stair } = f;
  assert.equal(stair.length, 20);
  stair.forEach(([k, h]) => assert.ok(close((h - 0.02) / (stair[0][1] - 0.02), first.share ** k, 1e-3)));
  assert.ok(first.rounds - stair.at(-1)[0] < 250);
  const { lift, sizes } = f.thread_;
  assert.ok(close(lift[0] + sizes[0], f.at_(4817)));
  assert.deepEqual(f.word.text, ['at most', '4,817 rounds']);
  // and the marble has hardly left the start when they are done
  const ball = f.scene(rest(f, 9)).balls[0].at[0];
  assert.ok(close(ball, f.at_(220)) && (ball - f.at_(0)) / (f.at_(4817) - f.at_(0)) < 0.05);
});

test('160 other starts: wood as high as promised, blue as high as needed, at most 16 in 100', () => {
  assert.equal(starts.length, 160);
  assert.ok(starts.every(([rounds, took]) => took <= 0.16 * rounds));
  const f = film(),
    most = Math.max(...starts.map((s) => s[0]));
  f.scene(rest(f, 10));
  assert.equal(f.town.count, 320);
  f.starts.forEach((s, i) => assert.ok(close(piece(f, 2 * i)[5] - 0.03, (5 * s.rounds) / most) && close(piece(f, 2 * i + 1)[5] - 0.03, (5 * s.took) / most), String(i)));
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const see = (f, t) => {
      const { cam, balls, line, faint } = f.scene(t);
      return JSON.stringify([cam, balls, line, faint, [...f.town.pieces.slice(0, EACH * f.town.count)], cam.at[0] < 50 && f.flag.text, f.at(t).say]);
    },
    f = film(),
    ts = Array.from({ length: 60 }, (_, i) => (i * f.length) / 60),
    there = ts.map((t) => see(f, t));
  for (let i = 59; i >= 0; i--) assert.equal(see(f, ts[i]), there[i]);
  const g = film();
  for (const i of [30, 3, 55, 17]) assert.equal(see(g, ts[i]), there[i]);
});

test('the camera has no jump and no corner, but where the table is changed', () => {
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

test('try it: the visitor lets them learn, hears the count, and the film goes on from there', () => {
  const f = film(),
    { at } = f.tries[0];
  f.mode = 'try';
  f.step(1 / 60);
  f.scene(at);
  assert.match(plain(f.asks()), /^Pull the marble/);
  assert.ok(!f.done());
  f.let();
  run(f, 6);
  f.scene(at);
  assert.equal(plain(f.asks()), 'After 220 rounds, 130 say rain. Is that long enough?');
  for (let i = 0; i < 150; i++) f.step(1 / 60);
  assert.ok(f.done());
  f.mode = 'film';
  assert.ok(run(f, 6) < 5);
  f.scene(at);
  for (let i = 0; i < N; i++) assert.ok(close(sure(f, i), f.says(i, at)));
});

test('your turn: the promise comes first, and from every start it holds', () => {
  for (const size of SIZES) {
    const f = film(...size);
    f.mode = 'turn';
    f.step(1 / 60);
    run(f, 4);
    assert.match(f.tell(), /^Choose another start/);
    for (const x of [0, 0.3, 0.62, 1]) {
      f.marble.to = x;
      f.step(1 / 60);
      let first = '';
      for (let i = 0; i < 60 && !first; i++) (f.step(1 / 60), (first = f.tell().match(/we promise.*?([\d,]+)<\/b> rounds/)?.[1] ?? ''));
      const promised = +first.replace(',', '');
      assert.ok(promised > 1000);
      run(f, 9);
      const [needed, was] = [...f.tell().matchAll(/<b>([\d,]+)<\/b>/g)].map((m) => +m[1].replace(',', '')),
        real = f.ground.run(5 * x - 2.5, START[1]);
      assert.deepEqual([needed, was], [real.took, real.rounds]);
      assert.ok(needed < 0.16 * was);
      assert.ok(f.at_(real.rounds) <= f.at_(6000)); // it lies on the paper
      f.scene(f.length);
      for (let i = 0; i < N; i++) assert.ok(close(sure(f, i), RainFilm.says(i, RainFilm.along(real, Infinity)), 0.01));
    }
    f.another();
    f.step(1 / 60);
    assert.match(f.tell(), /promise/);
  }
});

/* ---------- what is true of the weather and the method, whatever the picture is ---------- */
test('the 14 days are those of the weather of Seattle, 13 to 26 April 2014', () => {
  const day = (Date.UTC(2014, 3, 13) - Date.parse(weather.from)) / 864e5;
  assert.equal(wetDays(weather).join(''), weather.wet.slice(day, day + WEEKS));
  assert.equal(wetDays(weather).filter(Boolean).length, 9);
});

test('90% is what the version says to which the camera goes, and 40 say more than 50%', () => {
  const says = Array.from({ length: N }, (_, i) => RainFilm.says(i, START));
  assert.ok(says.some((p) => Math.round(100 * p) === 90));
  assert.equal(says.filter((p) => p > 0.5).length, 40);
  // the same worked out again: spread evenly over a bell curve
  const { z } = { z: says.map((p) => (Math.log(p / (1 - p)) - START[0]) / START[1]) };
  assert.ok(z.every((v, i) => !i || v > z[i - 1]) && close(z[0] + z.at(-1), 0, 1e-6));
  assert.ok(close(z.reduce((s, v) => s + v * v, 0) / N, 1, 0.02));
});

test('both starts lead to the same forecasts, and neither run is ever above its promise', () => {
  const { first, second, ground } = film(),
    [a, b] = [first, second].map((r) => [r.m.at(-1), r.c.at(-1)]);
  assert.ok(Math.abs(START[0] - AGAIN[0]) > 2);
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.12);
  for (const r of [first, second]) r.m.forEach((m, k) => assert.ok(ground.at(m, r.c[k]).L - ground.least <= r.gap * r.share ** k + 1e-9));
});

test('the 160 other starts: the kept runs are the real ones, every promise is kept, and all reach the same answer', () => {
  const { ground } = film(),
    height = (m, c) => ground.at(m, c).L - ground.least,
    yes = (m, c) => Array.from({ length: N }, (_, i) => RainFilm.says(i, [m, c])).filter((p) => p > 0.5).length;
  assert.equal(starts.length, 160);
  assert.equal(yes(ground.m, ground.c), 135);
  starts.forEach(([rounds, took, ...at], i) => {
    const [m, c] = [at[0] / 1000, at[1] / 1000],
      end = [at.at(-2) / 1000, at.at(-1) / 1000];
    assert.equal(at.length, 2 * KEPT);
    assert.equal(ground.promise(m, c).rounds, rounds);
    assert.ok(took <= rounds && took <= 0.16 * rounds, `${took} ${rounds}`);
    assert.ok(height(...end) < THERE * 1.05);
    assert.ok(yes(...end) >= 129 && yes(...end) <= 142, String(yes(...end)));
    if (took > 3000) return;
    const run = ground.run(m, c);
    assert.equal(run.took, took, String(i));
    for (let k = 0; k < KEPT; k++) {
      const n = Math.round(took * (k / (KEPT - 1)) ** 2);
      assert.ok(Math.abs(run.m[n] - at[2 * k] / 1000) < 6e-4 && Math.abs(run.c[n] - at[2 * k + 1] / 1000) < 6e-4);
    }
  });
});

test('plain steps: the same rule creeps where the spread is squared, and arrives where it is not', () => {
  const g = new Ground(WEEKS, wetDays(weather).filter(Boolean).length),
    STEP = 0.02,
    STEPS = 36,
    SQUARE = 1.055, // twice the spread at the lowest place: divided by it, its square grows there as fast as the spread
    FAR = 3,
    h = ([m, c]) => g.at(m, c).L - g.least,
    // how far back a spread lies, on either measure, and the spread that lies there
    back = [(c) => c, (c) => (c * c) / SQUARE],
    spread = [(y) => y, (y) => Math.sqrt(y * SQUARE)],
    slope = (f, x, d = 1e-5) => (f(x + d) - f(x - d)) / (2 * d),
    way = (from, map) =>
      Array.from({ length: STEPS }).reduce(
        (l) => {
          const [m, c] = l.at(-1),
            y = back[map](c);
          return [...l, [m - STEP * slope((v) => h([v, c]), m), spread[map](y - STEP * slope((v) => h([m, spread[map](v)]), y))]];
        },
        [from],
      ),
    creeps = way([0.3, FAR], 1),
    rolls = way(creeps.at(-1), 0);
  assert.ok(Math.abs(SQUARE - 2 * g.c) < 1e-3);
  assert.equal(creeps.length, STEPS + 1);
  assert.equal(Math.round((100 * h(creeps.at(-1))) / h(creeps[0])), 88);
  assert.ok(h(rolls.at(-1)) < 0.06);
  // there every step takes at least 7 in 100 of what is still wrong
  for (let k = 1; k < rolls.length; k++) assert.ok(h(rolls[k]) < 0.93 * h(rolls[k - 1]), String(k));
  // the farther from the best place the steeper, all the way; not so with the square
  const steep = (c, map) => g.at(g.m, c).back / (map ? (2 * c) / SQUARE : 1);
  for (let c = 0.7; c < FAR; c += 0.1) assert.ok(steep(c + 0.1, 0) > steep(c, 0));
  assert.ok(steep(FAR, 1) < steep(1.2, 1) && steep(FAR, 0) > 5.5 * steep(FAR, 1));
});
