// How things move: weight, air, friction, rest; and that a print develops to exactly the strength it is given.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, LAID, STOP, brought, coast, crown, dealt, develop, dice, dolly, drawn, inkAt, laid, layOut, letGo, nudge, points, pushed, reach, shove, slide, spring, stone, swept, swing, tremble, turnOver } from '../modules/nature.mjs';
const DT = 1 / 240,
  THIN = 0.05, // millimetres: a sixth of the paper's thickness, between two steps
  times = (T) => Array.from({ length: Math.ceil(T / DT) + 1 }, (_, i) => i * DT),
  low = (o) => Math.min(...points(o).map((p) => p[2])),
  lies = (o) => assert.ok(Math.abs(o.z) < 1e-9 && Math.abs(Math.sin(o.turn)) < 1e-9 && !o.bend && !o.curl, JSON.stringify(o)),
  all = [...Array(LAID).keys()].map(laid);

test('a print that is let go falls no faster than its weight allows, touches down and comes to rest flat, nearly straight, at its place', () => {
  for (const f of all) {
    const from = f.at(0);
    let fast = f.v[2];
    times(f.T).forEach((t) => {
      const o = f.at(t);
      assert.ok(o.z >= from.z + Math.min(0, f.v[2]) * t - (G * t * t) / 2 - 0.05, `${t}`);
      assert.ok(low(o) > -THIN, `through the table: ${low(o)}`);
    });
    for (let t = DT; t < 0.05; t += DT) {
      const v = (f.at(t).z - f.at(t - DT).z) / DT;
      assert.ok(v < fast + 60, 'it gets faster and faster');
      fast = v;
    }
    const end = f.at(f.T);
    lies(end);
    assert.ok(Math.hypot(end.x, end.y) < 1e-9 && Math.abs(end.spin) <= 0.0262);
    assert.deepEqual(f.at(f.T + 9), end);
    assert.ok(f.T > 0.1 && f.T < 0.6);
  }
});

test('one corner touches first', () => {
  for (const f of all) {
    const t = times(f.T).find((t) => low(f.at(t)) < 0.4),
      high = points(f.at(t)).map((p) => p[2]);
    assert.ok(Math.max(...high) - Math.min(...high) > 2, String(Math.max(...high)));
  }
});

test('the same seed, the same movement; no two takes are alike', () => {
  const how = { z: 30, lean: [0.1, 0.06], v: [80, -200, 0] };
  for (const t of times(0.4)) assert.deepEqual(letGo(how).at(t), letGo(how).at(t));
  assert.deepEqual(turnOver({ seed: 3 }).at(0.31), turnOver({ seed: 3 }).at(0.31));
  const path = (f) => [0.02, 0.05, 0.08].flatMap((t) => ((o) => [o.x, o.y, o.z, 40 * o.turn])(f.at(t)));
  all.forEach((a, i) => all.slice(0, i).forEach((b) => assert.ok(Math.max(...path(a).map((v, k) => Math.abs(v - path(b)[k]))) > 1.5, String(i))));
  assert.notEqual(dice(1)(), dice(2)());
});

test('what slides loses the same speed in every moment and stops dead, its turning with it', () => {
  const s = slide({ v: [600, -800], turn: 0.3 }),
    at = (t) => Math.hypot(s.at(t).x, s.at(t).y);
  assert.ok(Math.abs(s.T - 1000 / STOP) < 1e-9);
  for (let t = 2 * DT; t < s.T; t += DT) assert.ok(Math.abs((at(t) - 2 * at(t - DT) + at(t - 2 * DT)) / DT ** 2 + STOP) < 1);
  assert.ok((at(s.T) - at(s.T - DT)) / DT < STOP * DT && at(s.T + 1) === at(s.T) && s.at(s.T).spin === 0.3);
  const to = slide({ to: [30, 40] });
  assert.ok(Math.hypot(...to.v) < 580 && to.at(to.T).x === 30 && to.at(to.T).y === 40);
  // against a neighbour: together they have the same push as before, and no more speed
  const [a, b] = nudge([500, 100], [1, 0]),
    push = a.v.map((v, k) => v + b.v[k]);
  assert.ok(Math.abs(push[0] - 500) < 1e-6 && Math.abs(push[1] - 100) < 1e-6 && b.v[0] > a.v[0]);
});

test('laid out: every print gets to its own place and lies there, from friction only after it has touched down, and each in its own way', () => {
  const places = Array.from({ length: 60 }, (_, i) => [((i % 12) - 5.5) * 96, Math.floor(i / 12) * 72]),
    moves = layOut(places, { hands: [[300, 700], [-300, 700]], seed: 4 });
  moves.forEach((m, i) => {
    const o = m.at(m.T);
    assert.ok(Math.hypot(o.x - places[i][0], o.y - places[i][1]) < 1e-6 && o.z === 0);
    for (let t = m.start; t <= m.T; t += 5 * DT) assert.ok(low(m.at(t)) > -THIN);
  });
  assert.equal(new Set(moves.map((m) => m.T.toFixed(4))).size, 60);
  const d = dealt([200, -900], 1),
    at = (t) => Math.hypot(d.at(t).x, d.at(t).y),
    slows = [];
  assert.ok(Math.abs(at(0) - Math.hypot(200, 900)) < 1e-6);
  for (let t = d.lies + 2 * DT; t < d.T - DT; t += DT) slows.push((at(t) - 2 * at(t - DT) + at(t - 2 * DT)) / DT ** 2);
  assert.ok(Math.max(...slows) - Math.min(...slows) < 5 && Math.abs(slows[0] / STOP - 1) < 0.16);
});

test('turned over by a hand: the edge bends first, then the print follows, falls and lies on its other side', () => {
  for (const seed of [3, 4, 8, 11, 23])
    for (const back of [false, true]) {
      const m = turnOver({ seed, back, from: 0.01, rest: -0.012, to: seed % 2 ? 1 : -1 }),
        start = m.at(0),
        end = m.at(m.T),
        half = (t) => Math.abs(m.at(t).turn - (back ? Math.PI : 0));
      lies(end);
      assert.ok(Math.abs(end.spin + 0.012) < 1e-9 && Math.abs(Math.cos(end.turn) - (back ? 1 : -1)) < 1e-9);
      // nothing jumps at the start, at the end or in between
      const same = (a, b, by) => points(a).forEach((p, i) => p.forEach((v, k) => assert.ok(Math.abs(v - points(b)[i][k]) < by, `${seed} ${back} ${v - points(b)[i][k]}`)));
      same(start, { spin: 0.01, turn: back ? Math.PI : 0 }, 0.01);
      same(m.at(m.T - 1e-6), end, 0.2);
      for (const t of times(m.T).slice(1)) {
        same(m.at(t), m.at(t - DT), 14);
        assert.ok(low(m.at(t)) > -THIN, `${t} ${low(m.at(t))}`);
      }
      const bent = times(m.T).find((t) => m.at(t).curl > 0.35);
      assert.ok(half(bent) < 0.12 && m.let > 0.3 && m.T < 1);
      // let go beyond upright, it falls faster and faster until the air takes it up
      assert.ok(half(m.let) > Math.PI / 2 && half(m.let + 0.09) - half(m.let + 0.06) > half(m.let + 0.03) - half(m.let));
    }
});

test('the hand, a swing, and the heavy camera', () => {
  assert.deepEqual([reach(0), +reach(0.9).toFixed(9), dolly(0), +dolly(1).toFixed(9)], [0, 1, 0, 1]);
  assert.ok(Math.max(...times(0.9).map((t) => reach(t))) > 1.03); // a little too far, then corrected
  // the camera: fastest before the middle, and the last eighth of its way takes a third of the time
  const v = Array.from({ length: 100 }, (_, i) => dolly((i + 1) / 100) - dolly(i / 100));
  assert.ok(v.every((x) => x >= 0) && v.indexOf(Math.max(...v)) < 46 && dolly(0.67) > 0.87);
  const s = swing({ swings: 2, loss: 0.2 }),
    p = times(s.T).map(s.at),
    most = Math.max(...p);
  assert.ok(most > 1.3 && most < 1.7 && s.at(s.T) === 1 && Math.abs(s.at(0.95 * s.T) - 1) < 0.01);
  // let go it is stopped by friction, on the place that is nearest; at the edge it stops at once
  const near = (q) => Math.round(q * 8) / 8,
    c = coast({ x: 0.2, v: 1.5, stop: 3, near });
  assert.equal(c.at(c.T), near(0.2 + 2.25 / 6));
  assert.ok(Math.abs((c.at(1e-4) - 0.2) / 1e-4 - 1.5) < 0.01);
  assert.equal(coast({ x: 0.9, v: 3, stop: 3, a: 0, b: 1 }).at(9), 1);
  // a spring: one small overshoot, then rest
  let q = [0, 0],
    over = 0;
  for (let k = 0; k < 240; k++) over = Math.max(over, (q = spring(q, 1, 1 / 60))[0]);
  assert.deepEqual(q, [1, 0]);
  assert.ok(over > 1.005 && over < 1.08);
  const a = drawn([0, 300]);
  assert.ok(a.at(0.1).y - a.at(0).y < a.at(0.4).y - a.at(0.3).y);
});

test('a print develops unevenly, shadows first, and its mean strength is exactly the one given', () => {
  const N = 240,
    roll = dice(9);
  for (const own of [0, 1.7, 40]) {
    // a picture: dark below, light above, with something in it
    const light = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) light.push(Math.min(1, Math.max(0, 1 - j / N + 0.3 * Math.sin(i / 9) * (roll() < 0.7))));
    const mean = light.reduce((a, b) => a + b) / light.length;
    for (const ink of [0.004, 0.1, 0.29, 0.5, 0.8, 0.97]) {
      const all = light.map((l, k) => inkAt(ink, 1, l, mean, ((k % N) + 0.5) / N, (Math.floor(k / N) + 0.5) / N, own)),
        got = all.reduce((a, b) => a + b) / all.length;
      assert.ok(Math.abs(got - ink) < 1e-4, `${ink} ${got}`);
      assert.ok(Math.min(...all) >= 0 && Math.max(...all) <= 1);
      const dark = all.slice(-10 * N).reduce((a, b) => a + b) / 10 / N;
      assert.ok(dark > ink * 1.05 || ink > 0.9);
    }
    for (const end of [0, 1]) assert.equal(inkAt(end, 1, 0.3, mean, 0.4, 0.4, own), end);
    assert.equal(inkAt(0.29, 0, 0.3, mean, 0.4, 0.4, own), 0.29);
  }
  // on the way it only goes one way, and at rest it is even
  let last = 0;
  for (let t = 0; t < 1.5; t += DT) {
    const { ink } = develop(t, 0, 0.7, 1.4);
    assert.ok(ink >= last && ink <= 0.7);
    last = ink;
  }
  assert.deepEqual(develop(0, 0.2, 0.7), { ink: 0.2, rough: 0 });
  assert.deepEqual(develop(2, 0.2, 0.7), { ink: 0.7, rough: 0 });
});

test('a piece that is pushed gets faster, then loses the same speed in every moment, and stops dead at its place', () => {
  const m = shove({ to: [300, 400], turn: 0.5, spin: 0.1, push: 3 }),
    way = (t) => Math.hypot(m.at(t).x, m.at(t).y),
    speed = (t) => (way(t + 1e-4) - way(t - 1e-4)) / 2e-4,
    top = m.T / 4; // pushed three times as strongly as it is slowed
  assert.deepEqual(m.at(0), { x: 0, y: 0, spin: -0.4, done: 0 });
  assert.deepEqual(m.at(m.T), { x: 300, y: 400, spin: 0.1, done: 1 });
  for (const u of [0.1, 0.5, 0.9]) {
    assert.ok(Math.abs(speed(u * top) / (u * top) - 3 * STOP) < 3);
    assert.ok(Math.abs(speed(m.T - u * (m.T - top)) / (u * (m.T - top)) - STOP) < 3);
  }
  assert.equal(shove({ to: [0, 0] }).at(0).done, 1);
});

test('the crown of a watch: every notch a little too far and back, and in the end exactly there', () => {
  for (const by of [-6, 1, 0.42, 5.5, 14]) {
    const c = crown(by);
    assert.equal(c.at(0), 0);
    assert.equal(c.at(c.T), by);
    assert.ok(Math.abs(c.at(c.T - 1e-6) - by) < 1e-3);
    const most = Math.max(...times(c.T).map((t) => c.at(t) / by)),
      notch = 1 / Math.ceil(Math.abs(by));
    assert.ok(most > 1 + 0.05 * notch && most < 1 + 0.15 * notch, `${by} ${most}`);
  }
});

test('what is pushed in trembles less and less and stands still', () => {
  const { T, at } = tremble(),
    swings = (a, z) => Math.max(...times(T).filter((t) => t >= a && t < z).map((t) => Math.abs(at(t))));
  assert.equal(at(0), 0);
  assert.equal(at(T), 0);
  assert.ok(swings(0, T / 3) > 0.5 && swings(0, T) <= 1.1);
  assert.ok(swings(T / 3, (2 * T) / 3) < swings(0, T / 3) / 2 && swings((2 * T) / 3, T) < swings(T / 3, (2 * T) / 3) / 2);
});

test('an arm sweeps the table: nothing moves before it is met, nothing stays behind, and it only goes one way', () => {
  const places = Array.from({ length: 40 }, (_, i) => [(i % 8) * 90 - 315, Math.floor(i / 8) * 70 - 140]),
    make = () => swept(places, { from: -420, to: 900 }),
    all = make();
  all.forEach((m, i) => {
    const [x, y] = places[i],
      before = m.at(m.start - 0.002);
    assert.deepEqual([before.x, before.y, before.z], [x, y, 0]);
    let last = x;
    for (const t of times(m.T)) {
      const o = m.at(t);
      assert.ok(o.x >= last - 1e-9 && o.z >= 0, `${i} ${t}`);
      last = o.x;
    }
    assert.ok(last > 700, `${i} stays at ${last}`);
  });
  // what lies further to the right is met later
  assert.ok(all[7].start > all[0].start);
  const again = make();
  all.forEach((m, i) => assert.deepEqual(again[i].at(0.6), m.at(0.6)));
});

test('sent over the table: without a jump in its speed, slowed evenly, and it stands exactly at its place', () => {
  for (const [x, v, to] of [[0, 0, 400], [0, 0, -30], [100, -300, 400], [100, 900, 400], [100, 300, -400], [5, 0, 5]]) {
    const s = stone({ x, v, to }),
      way = times(s.T + 0.1).map(s.at);
    assert.ok(Math.abs(s.at(0) - x) < 1e-6 && s.at(s.T) === to && way.at(-1) === to);
    for (let k = 2; k < way.length; k++) assert.ok(Math.abs(way[k] - 2 * way[k - 1] + way[k - 2]) / DT ** 2 < 3700 + 1e3 * (v === 900), `${x} ${v} ${to}`);
    if (v && way.length > 9) assert.ok(Math.abs((way[1] - way[0]) / DT - v) < 40);
  }
});

test('one card that is brought: from below the picture, low over the table, never through it, and it lies at its place', () => {
  for (const [w, h, seed] of [[126, 64, 0], [200, 41, 3], [47, 26, 5]]) {
    const b = brought({ w, h, seed, far: 500 });
    assert.ok(Math.abs(b.at(0).y - 500) < 80 && b.at(0).z < 80 && b.T < 0.8);
    times(b.T).forEach((t) => assert.ok(low({ ...b.at(t), w, h }) > -THIN, `${w} ${t}`));
    lies(b.at(b.T + 0.01));
    assert.ok(Math.hypot(b.at(b.T + 0.01).x, b.at(b.T + 0.01).y) < 1e-9);
  }
});

test('pushed: the hand makes it faster, friction alone stops it, and it comes to rest where it shall', () => {
  const m = pushed({ to: [300, -400], turn: 0.02 }),
    s = (t) => Math.hypot(m.at(t).x, m.at(t).y),
    v = (t) => (s(t + 1e-4) - s(t - 1e-4)) / 2e-4;
  assert.ok(Math.abs(s(m.T) - 500) < 1e-6 && s(0) === 0 && m.at(m.T).spin === 0.02);
  assert.ok(m.let < 0.25 * m.T && v(m.let * 0.5) < v(m.let * 0.9));
  for (const u of [0.3, 0.6, 0.9]) assert.ok(Math.abs((v(m.T * u) - v(m.T * u + 0.01)) / 0.01 - STOP) < 0.02 * STOP);
});
