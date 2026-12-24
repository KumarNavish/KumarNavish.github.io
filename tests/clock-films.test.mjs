// The clocks: their numbers, their words, their camera, and the visitor's hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHARE, T as AT, Trips, number } from '../modules/trips-film.mjs';
import { basel, eight, face, fitted, least } from '../modules/clocks.mjs';
import { dice } from '../modules/nature.mjs';
import { cyclesOf, spectrum } from '../modules/published-maths.mjs';
import { lens } from '../modules/stage.mjs';
import { motion } from '../scripts/motion.mjs';
import { smooth, sentences, titled, pure, seen } from './film-checks.mjs';

const windows = [[1440, 900], [390, 844], [1366, 640], [1024, 700]],
  plain = (s) => s.replace(/<br>/g, ' ').replace(/<\/?b>/g, ''),
  /** The number that stands in the picture: its figures one by one beside the three cities, or in one piece over the sheet. */
  stands = (s) => {
    const w = s.words.filter((o) => o.alpha > 0.95 && /^[0-9.]+$/.test(o.s));
    return w.map((o) => o.s).join('');
  },
  near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`),
  /** How many hours are red on each line, read off the picture. */
  red = (f, s) =>
    s.globe.links.slice(17).map((l, k) => {
      const whole = (f.ways[k].long * Math.PI * f.globe.r * 1.06) / 180;
      return l.alpha ? ((l.to - l.from) * whole) / 74 : 0;
    }),
  sum = (l) => l.reduce((a, v) => a + v, 0);

test('clocks: the sentences, with the numbers that were counted', () => {
  const f = new Trips();
  sentences(f);
  titled(f, 48);
  assert.equal(f.n, 160);
  assert.deepEqual(f.route.map((i) => f.N.city[i].n), ['Basel', 'New York', 'São Paulo']);
  assert.equal(f.N.wrong(f.route), 1);
  assert.equal(f.N.step(0, 1), -6);
  assert.match(plain(f.at(AT.NOTE + 0.5).say.text), /six hours behind Basel/);
  assert.match(plain(f.at(AT.SOUTH + 0.5).say.text), /two hours later\. The flight home: five hours later/);
  assert.equal(f.N.step(3, 0), 5);
  assert.match(plain(f.at(AT.WRONG + 0.5).say.text), /Back home, your watch is one hour wrong/);
  assert.equal(f.N.step(1, 3), 2);
  assert.match(plain(f.at(AT.MANY + 0.5).say.text), /160 round trips\. 41 do not fit/);
  assert.equal(f.bad(AT.MANY), 41);
  assert.equal(f.trips.filter((c) => f.N.wrong(c)).length, 80);
  // the number of three lines with 20 minutes each: 1 - cos 10 degrees
  near(f.must, 1 - Math.cos(Math.PI / 18), 1e-9);
  assert.deepEqual([AT.BEST + 0.5, AT.GONE + 0.5, AT.MANY + 0.5, AT.ALL + 0.1, AT.FITS].map((t) => stands(f.at(t))), ['0.015', '0', '0.021', '0', '0']);
  // it is 0 only when no watch is wrong
  for (let t = AT.KNOWS + 0.3; t < AT.PHOTOS; t += 0.05) if (stands(f.at(t)) === '0') for (let k = 0; k < f.n; k++) assert.deepEqual(f.shows(k, t), { e: 0, side: 0 }, `${t} ${k}`);
});

test('clocks: the trip begins now, by the clock of Basel, wherever the reader is', () => {
  assert.equal(basel(new Date('2026-12-23T15:20:00Z')), 16 + 20 / 60);
  assert.equal(basel(new Date('2026-07-01T22:05:00Z')), 5 / 60);
  for (const start of [16 + 1 / 3, 23.5, 0]) {
    const f = new Trips();
    f.depart(start);
    f.at(3);
    assert.equal(f.bad(AT.MANY), 41);
    const d = { hour: f.dials.get(0, 'hour'), minute: f.dials.get(0, 'minute') };
    assert.ok(Math.abs(d.hour - (start % 12)) < 1e-4 && Math.abs(d.minute - (start % 1)) < 1e-4);
  }
});

test('clocks: the red moves from line to line, and all of it together is one hour, at every moment until the note is corrected', () => {
  for (const [w, h] of windows) {
    const f = new Trips();
    f.frame(w, h);
    const at = (t) => red(f, f.at(t)).filter((_, k) => f.loop.includes(k));
    for (let t = AT.LIES; t < AT.FIX[0][0]; t += 0.05) near(sum(at(t)), 1, 0.012);
    const on = (t) => at(t).map((v) => +v.toFixed(2)); // Basel to New York, Basel to São Paulo, New York to São Paulo
    assert.deepEqual([AT.LIES, AT.STAYS, AT.GOES, AT.GONE_ROUND, AT.BEST, AT.GONE].map(on), [[0, 1, 0], [0, 0, 1], [1, 0, 0], [1, 0, 0], [0.33, 0.33, 0.33], [0, 0, 0]]);
    // in between it was on every line: it went once round, and each clock was turned by the hour that passed it
    const seen_ = new Set();
    for (let t = AT.GOES; t < AT.GONE_ROUND; t += 0.02) on(t).forEach((v, k) => v === 1 && seen_.add(k));
    assert.equal(seen_.size, 3);
    [[AT.GOES, [0, -1, -1]], [AT.GONE_ROUND, [-1, -2, -2]]].forEach(([t, l]) => [0, 1, 3].forEach((v, i) => near(f.turns(t)[v], l[i], 1e-9)));
  }
});

test('along a round trip the red, with its sign, is what the watch is wrong, however the clocks are set', () => {
  const f = new Trips(),
    { N } = f;
  for (let n = 0; n < 200; n++) {
    const turn = N.city.map((_, i) => 5 * Math.sin(12.9 * n + 78.2 * i)),
      h = N.old.map((v, k) => v + 3 * Math.sin(3.7 * n + 5.1 * k)),
      trip = f.trips[(7 * n) % 160],
      all = sum(trip.map((v, i) => { const [k, there] = f.link(v, trip[(i + 1) % trip.length]); return (there ? -1 : 1) * f.rest(k, turn, h); }));
    near(face(all), N.wrong(trip, h), 1e-9);
  }
});

test('any network, any angle: the number is 0 exactly when every round trip fits, and it lies between 0 and 2', () => {
  const roll = dice(5);
  let fit = 0;
  for (let n = 0; n < 160; n++) {
    const N = 3 + Math.floor(5 * roll()),
      own = Array.from({ length: N }, () => 360 * roll()),
      links = [];
    for (let v = 1; v < N; v++) links.push([Math.floor(v * roll()), v]);
    for (let s = 0; s < N; s++) for (let t = s + 1; t < N; t++) if (roll() < 0.5 && !links.some(([a, b]) => a === s && b === t)) links.push([s, t]);
    const l = links.map(([s, t]) => [s, t, own[t] - own[s]]);
    if (roll() < 0.5) l[Math.floor(l.length * roll())][2] += 5 + 350 * roll();
    const all = spectrum(N, l, true),
      off = cyclesOf(N, l).some((c) => {
        const a = sum(c.map((v, i) => { const w = c[(i + 1) % c.length], e = l.find(([s, t]) => (s === v && t === w) || (s === w && t === v)); return e[0] === v ? e[2] : -e[2]; }));
        return Math.abs(Math.sin((a * Math.PI) / 360)) > 1e-6;
      });
    assert.equal(all[0] > 1e-9, off);
    assert.ok(all[0] > -1e-9 && all.at(-1) < 2 + 1e-9);
    fit += +!off;
  }
  assert.ok(fit > 50 && fit < 130, String(fit));
});

test('the try: the hand turns a clock, the red goes on to the next line, never away; and the film goes on from there', () => {
  for (const [w, h] of windows) {
    const f = new Trips(),
      free = f.frame(w, h),
      look = () => f.at(AT.TRY, { trying: 0 }),
      see = lens(look().cam, w, h, free),
      run = (s) => { for (let i = 0; i < 60 * s; i++) { f.tick(1 / 60, AT.TRY); look(); } },
      spin = (v, turns) => {
        const [x, y] = see.see(...f.near[v]),
          e = (a) => ({ clientX: x + 30 * Math.sin(a), clientY: y - 30 * Math.cos(a), pointerType: 'touch' });
        assert.ok(f.down(e(0), see, AT.TRY));
        for (let i = 1; i <= 60; i++) f.move(e((i / 60) * turns * 2 * Math.PI), see);
        f.up(e(0));
        run(1);
      },
      all = () => sum(red(f, look()).filter((_, k) => f.loop.includes(k)));
    assert.match(plain(look().say.text), /^Turn the clocks/);
    near(all(), 1, 0.005);
    spin(3, -0.5);
    near(all(), 1, 0.005);
    assert.match(plain(look().say.text), /still one hour/);
    spin(1, -0.4);
    near(all(), 1, 0.005);
    spin(0, 1.5);
    assert.ok(all() > 1.5);
    assert.match(plain(look().say.text), /more than one hour/);
    // only touched: it moves too, and the red does not get longer
    const was = all(),
      [x, y] = see.see(...f.near[0]),
      e = { clientX: x, clientY: y, pointerType: 'touch' };
    assert.ok(f.down(e, see, AT.TRY));
    f.up(e);
    run(1);
    assert.ok(all() <= was + 0.005);
    run(6);
    assert.ok(f.tries[0].done());
    // the film takes the clocks over as they are
    const turn = [...f.trial.turn];
    f.drop(0);
    f.turns(AT.TRY).forEach((v, i) => near(v, turn[i]));
    near(sum(red(f, f.at(AT.STAYS)).filter((_, k) => f.loop.includes(k))), 1, 0.005);
    // from the beginning again nothing of it is left
    f.at(1);
    assert.equal(f.mine, null);
  }
});

test('the number is what still does not fit when all clocks are set as well as they can be', () => {
  const N = eight(),
    of = (h) => fitted(N, h),
    lead = N.links.map((_, k) => k).sort((a, b) => Math.abs(of(N.old).rest[b]) - Math.abs(of(N.old).rest[a]))[0];
  assert.ok(Math.abs(of(N.old).left - least(N, N.old)) < 1e-9);
  // most of it on the older of the two notes
  assert.deepEqual([N.links[lead].s, N.links[lead].t], [0, 7]);
  // no other setting does better: the clocks as they really are, or a little off the best
  const right = of(N.right);
  assert.ok(right.left < 1e-20 && right.turn.every((v) => v === 0) && right.rest.every((v) => v === 0));
  for (let k = 0; k < N.links.length; k++) for (const d of [-3, 2, 6]) {
    const h = [...N.old];
    h[k] += d;
    assert.ok(Math.abs(of(h).left - least(N, h)) < 1e-6, `${k} ${d}`);
  }
});


test('clocks: the same moment is the same picture, forwards, backwards and in another film', () => {
  pure(() => new Trips(), (s) => [s.cam, s.dials && seen(s.dials), seen(s.cards), s.globe?.turn, s.globe?.links, s.words, s.say]);
});
test('clocks: the camera has no corner', () => {
  for (const w of windows) smooth(new Trips(), w);
});

test('clocks, your turn: every note that is changed is seen in the number; only when all round trips fit again it is 0', () => {
  const f = new Trips();
  f.frame(1440, 900);
  const T = f.length,
    settle = () => {
      for (let i = 0; i < 400; i++) f.tick(1 / 60, T);
    },
    turn = (s, t, key) => {
      while (f.N.links[f.hand.pick].s !== s || f.N.links[f.hand.pick].t !== t) f.next();
      f.key({ key }, T);
      settle();
    },
    said = () => plain(f.at(T).say.text);
  f.at(T);
  settle();
  assert.equal(stands(f.at(T)), '0');
  assert.match(said(), /^All 160 round trips fit\./);
  // Tokyo has two notes: both changed alike, everything fits again, and only its clock is another
  turn(0, 6, 'ArrowUp');
  assert.match(said(), /^The number is not 0: 41 round trips do not fit\. Now change Tokyo's other note\.$/);
  assert.notEqual(stands(f.at(T)), '0');
  turn(6, 7, 'ArrowDown');
  assert.equal(said(), "The number is 0 again: all 160 round trips fit. Tokyo's clock just goes 1 hour ahead.");
  assert.equal(stands(f.at(T)), '0');
  assert.equal(f.trips.filter((_, k) => f.yours(k).side > 0.5).length, 0);
  turn(0, 6, 'ArrowDown');
  turn(6, 7, 'ArrowUp');
  assert.equal(said(), 'The number is 0: all 160 round trips fit.');
  for (let k = 0; k < f.N.links.length; k++) {
    f.next();
    assert.ok(f.key({ key: 'ArrowUp' }, T));
    settle();
    const { pick, h } = f.hand,
      bad = f.trips.filter((c) => f.N.wrong(c, h)).length,
      // an hour more on one line: wrong is exactly every trip that uses it
      { s, t } = f.N.links[pick],
      uses = f.trips.filter((c) => c.some((v, i) => (v === s && c[(i + 1) % c.length] === t) || (v === t && c[(i + 1) % c.length] === s))).length;
    assert.equal(bad, uses);
    assert.ok(said().startsWith(`The number is not 0: ${bad} round trips do not fit.`));
    assert.ok(f.least(f.hand.q) > 0 && stands(f.at(T)) === number(f.least(f.hand.q)));
    f.key({ key: 'ArrowDown' }, T);
    settle();
    assert.equal(f.least(f.hand.q) < 5e-10, true);
  }
});

test('clocks: one thing at a time, and rest after every sentence', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(new Trips(), w, h);
    assert.equal(m.sentences.length, 13);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length === 3 && m.still > 0.45, JSON.stringify(m.camera));
    // and while it moves no clock is turned
    const f = new Trips();
    f.frame(w, h);
    for (const [a, z] of m.camera) for (const v of [0, 1, 3]) {
      const at = [a, z].map((t) => (f.at(t), f.dials.get(v, 'hour')));
      near(at[0], at[1], 1e-6);
    }
  }
});

test('clocks: in the end three photos lie in one picture, turned by what their notes say', () => {
  for (const [w, h] of windows) {
    const f = new Trips(),
      free = f.frame(w, h),
      spins = (t) => (f.at(t), [3, 4, 5].map((i) => (f.cards.get(i, 'spin') * 180) / Math.PI)),
      see = lens(f.at(AT.TURNS).cam, w, h, free);
    const [a, b, c] = spins(AT.TURNS);
    [[b - a, 20], [b - c, 15], [c - a, 5]].forEach(([d, n]) => near(d, n, 1e-3));
    // the three notes fit: once round is 0
    for (const n of ['20\u00b0|', '15\u00b0|', '5\u00b0|']) assert.ok(f.tags.includes(n));
    for (const i of [3, 4, 5]) {
      const [x, y, k] = see.see(f.cards.get(i, 'x'), f.cards.get(i, 'y'), 0),
        [W, H] = ['w', 'h'].map((v) => (f.cards.get(i, v) * k) / 2);
      assert.ok(x - W > 0 && x + W < w && y - H > 50 && y + H < h - (w < h ? 170 : 128), `${w} ${i} ${y + H}`);
    }
    spins(AT.FITS).forEach((v) => near(v, 0, 1e-6));
    const x = [3, 4, 5].map((i) => f.cards.get(i, 'x'));
    near(x[1] - x[0], (f.wide * (1 - SHARE)) / 2, 1e-2);
    near(x[2] - x[1], (f.wide * (1 - SHARE)) / 2, 1e-2);
  }
});

test('clocks: a push sets the globe turning and friction stops it, the same loss of speed in every moment', () => {
  const f = new Trips();
  for (const [a, z] of AT.LEGS) {
    // how far the ground under the watch has gone, in degrees
    const at = (t) => f.middle(t, 0).map((v) => (v * Math.PI) / 180),
      go = (t) => {
        const [[p, q], [r, s]] = [at(t - 0.01), at(t + 0.01)];
        return (Math.acos(Math.min(1, Math.sin(q) * Math.sin(s) + Math.cos(q) * Math.cos(s) * Math.cos(p - r))) * 180) / Math.PI / 0.02;
      },
      v = [0.45, 0.6, 0.75, 0.9].map((u) => go(a + 0.12 + u * (z - a - 0.12)));
    for (let i = 1; i < 4; i++) assert.ok(v[i] < v[i - 1]);
    assert.ok(Math.abs(go(z + 0.05)) < 1e-3);
    if (z < AT.LEGS[2][0]) assert.ok(Math.abs((v[0] - v[1]) / (v[2] - v[3]) - 1) < 0.02, `${v}`);
  }
});

test('clocks: when a note is corrected only the watches that depend on it are set, one after the other', () => {
  const f = new Trips(),
    { s, t } = f.N.links[f.old[1]],
    uses = f.trips.map((c, k) => (c.some((v, j) => (v === s && c[(j + 1) % c.length] === t) || (v === t && c[(j + 1) % c.length] === s)) ? k : -1)).filter((k) => k >= 0);
  assert.deepEqual([...f.anew.keys()].sort((a, c) => a - c), uses);
  const starts = [...f.anew.values()].map((o) => o.at);
  for (let j = 1; j < starts.length; j++) assert.ok(starts[j] > starts[j - 1] + 0.02);
  assert.ok(starts[0] > AT.FIX[1][1]); // the thread is let go first
});

test('clocks, your turn: the thread follows the hand, pulls back, and swings out; the globe goes on and is stopped', () => {
  const f = new Trips(),
    T = f.length,
    free = f.frame(1440, 900),
    run = (s) => {
      let live = true;
      for (let i = 0; i < s * 60; i++) live = f.tick(1 / 60, T);
      return live;
    };
  f.at(T);
  run(6);
  const see = lens(f.at(T).cam, 1440, 900, free),
    [x, y] = see.see(...f.tag),
    e = (dx, dy, timeStamp) => ({ clientX: x + dx, clientY: y + dy, timeStamp, pointerType: 'mouse' });
  assert.ok(f.down(e(0, 0, 0), see, T));
  f.move(e(0, -20, 10), see);
  assert.ok(Math.abs(f.hand.pull - 20) < 0.5); // at once
  f.move(e(0, -44, 20), see);
  assert.equal(f.hand.h[f.hand.pick], f.N.right[f.hand.pick] + 2);
  f.move(e(0, -400, 30), see);
  assert.ok(f.hand.pull < 110); // the farther, the harder it holds
  f.move(e(0, -44, 40), see);
  f.up(e(0, -44, 50));
  let low = 0;
  for (let i = 0; i < 60; i++) {
    f.tick(1 / 60, T);
    low = Math.min(low, f.hand.pull);
  }
  assert.ok(low < -5 && low > -30, String(low));
  assert.equal(run(4), false);
  assert.equal(f.hand.pull, 0);
  assert.equal(f.trips.filter((_, k) => f.yours(k).side > 0.5).length, 41);
  // the globe: taken at an empty place of the sea
  const g = f.globe,
    [a, b] = see.see(g.x - 10, g.y + 0.85 * g.r, g.z),
    p = (dx, timeStamp) => ({ clientX: a + dx, clientY: b, timeStamp, pointerType: 'mouse' });
  assert.ok(f.down(p(0, 1000), see, T) && f.hand.ball);
  for (let i = 1; i <= 6; i++) f.move(p(12 * i, 1000 + 16 * i), see);
  const held = f.hand.lon;
  f.up(p(72, 1100));
  run(0.1);
  assert.ok(f.middle(T, 0)[0] < held - 5);
  assert.equal(run(6), false);
  assert.ok(f.middle(T, 0)[0] < held - 15 && f.hand.go === null);
});

