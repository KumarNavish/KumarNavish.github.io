// The clocks: their numbers, their words, their camera, and the visitor's hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T as AT, Trips, number } from '../modules/trips-film.mjs';
import { basel, eight, fitted, least } from '../modules/clocks.mjs';
import { lens } from '../modules/stage.mjs';
import { motion } from '../scripts/motion.mjs';
import { smooth, sentences, titled, pure, seen } from './film-checks.mjs';

const windows = [[1440, 900], [390, 844], [1024, 700]];
/** What stands over the sheet behind "Does not fit:". */
const fits = (s) => (s.words.some((w) => w.s === 'Does not fit:' && w.alpha > 0.95) ? s.words.at(-2).s : '');

test('clocks: the sentences of the chapters, with the numbers that were counted', () => {
  const f = new Trips();
  sentences(f);
  titled(f);
  assert.deepEqual([f.n, f.bad(24), f.trips.filter((c) => f.N.wrong(c)).length], [160, 80, 80]);
  assert.match(f.at(17).say.text, /still <b>10:10<\/b>/);
  assert.match(f.at(15).say.text, /<b>12:10<\/b>/);
  assert.equal(plain(f.at(24.5).say.text), 'There are 160 round trips.<br>After 80 of them your watch is wrong.');
  // the number over the sheet; it follows when the last watch is set anew
  assert.deepEqual([28, 32.4, 34, 35.3].map((t) => fits(f.at(t))), ['0.022', '0.005', '0.005', '0']);
  let zeros = 0;
  for (let t = AT.KNOWS + 0.1; t < f.length; t += 0.05) {
    if (fits(f.at(t)) !== '0') continue;
    zeros++;
    for (let k = 0; k < f.n; k++) assert.deepEqual(f.shows(k, t), { e: 0, side: 0 }, `${t} ${k}`);
  }
  assert.ok(zeros > 20);
  assert.deepEqual([24, 32.4, 35.3].map((t) => f.bad(t)), [80, 50, 0]);
  // the one trip that is flown first: two hours wrong at home
  const trip = f.trips[f.hero];
  assert.deepEqual(trip.map((i) => f.N.city[i].n), ['Basel', 'New York', 'São Paulo', 'Sydney']);
  assert.equal(f.N.wrong(trip), 2);
  assert.equal(f.N.step(0, 1), -6);
});

test('clocks: the trip begins now, by the clock of Basel, wherever the reader is', () => {
  assert.equal(basel(new Date('2026-12-23T15:20:00Z')), 16 + 20 / 60);
  assert.equal(basel(new Date('2026-07-01T22:05:00Z')), 5 / 60);
  for (const [start, home, back] of [[16 + 1 / 3, '16:20', '18:20'], [23.5, '23:30', '01:30'], [0, '00:00', '02:00']]) {
    const f = new Trips();
    f.depart(start);
    assert.match(f.at(3).say.text, new RegExp(home));
    assert.match(f.at(14.8).say.text, new RegExp(back));
    assert.match(f.at(17).say.text, new RegExp(home));
    assert.equal(f.bad(24), 80);
    // the hands of the clock in Basel
    const d = { hour: f.dials.get(0, 'hour'), minute: f.dials.get(0, 'minute') };
    assert.ok(Math.abs(d.hour - (start % 12)) < 1e-4 && Math.abs(d.minute - (start % 1)) < 1e-4);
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

const plain = (s) => s.replace(/<\/?b>/g, '');

test('clocks: the same moment is the same picture, forwards, backwards and in another film', () => {
  pure(() => new Trips(), (s) => [s.cam, s.dials && seen(s.dials), seen(s.cards), s.globe?.turn, s.globe?.links, s.lines, s.area, s.words, s.say]);
});
test('clocks: the camera has no corner', () => {
  for (const w of windows) smooth(new Trips(), w);
});

test('clocks, your turn: two notes are old; every pull changes the watches, the number and the sentence; both corrected, all agree', () => {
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
    said = () => f.at(T).say.text.replace(/<\/?b>/g, '');
  f.at(T);
  settle();
  assert.ok(f.wrong(f.hand.q) === 80 && fits(f.at(T)) === '0.022');
  assert.match(said(), /^Two notes are out of date\. Pull the red lines until all 160 round trips work\.$/);
  turn(1, 2, 'ArrowUp');
  const worse = f.trips.filter((c) => f.N.wrong(c, f.hand.h)).length;
  assert.equal(said(), `${worse > 80 ? 'Worse' : worse < 80 ? 'Better' : 'No better'}: ${worse} trips end at the wrong time.${worse === 80 ? '' : ' Before, it was 80.'}`);
  assert.match(f.at(T).say.loud, /^Los Angeles: 2 hours behind New York\./);
  turn(1, 2, 'ArrowDown');
  turn(0, 7, 'ArrowUp');
  turn(0, 7, 'ArrowUp');
  turn(0, 3, 'ArrowUp');
  assert.equal(said(), 'You found them. All 160 round trips work now.');
  assert.ok(f.wrong(f.hand.q) === 0 && fits(f.at(T)) === '0');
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
    assert.equal(said(), `Worse: ${bad} trips end at the wrong time. Before, it was 0.`);
    assert.equal(f.wrong(f.hand.q), bad);
    assert.ok(f.least(f.hand.q) > 0 && fits(f.at(T)) === number(f.least(f.hand.q)));
    f.key({ key: 'ArrowDown' }, T);
    settle();
    assert.equal(f.least(f.hand.q) < 5e-10, true);
  }
});

test('clocks: one thing at a time, one move of the camera, and rest after every sentence', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(new Trips(), w, h);
    assert.equal(m.sentences.length, 8);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length === 1 && m.together === 0 && m.still > 0.35, JSON.stringify(m.camera));
    // and while it moves nothing else does: no clock, no thread, no globe
    const f = new Trips(),
      see = (t) => ((s) => JSON.stringify([seen(s.dials), s.globe.turn, s.globe.links]))(f.at(t));
    f.frame(w, h);
    assert.equal(see(AT.PULL), see((AT.PULL + AT.WIDE) / 2));
    assert.equal(see(AT.PULL), see(AT.WIDE));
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
  const f = new Trips();
  f.anew.forEach((some, i) => {
    const { s, t } = f.N.links[f.old[i]],
      uses = f.trips.map((c, k) => (c.some((v, j) => (v === s && c[(j + 1) % c.length] === t) || (v === t && c[(j + 1) % c.length] === s)) ? k : -1)).filter((k) => k >= 0);
    assert.deepEqual([...some.keys()].sort((a, c) => a - c), uses);
    const starts = [...some.values()].map((o) => o.at);
    for (let j = 1; j < starts.length; j++) assert.ok(starts[j] > starts[j - 1] + 0.02);
    assert.ok(starts[0] > AT.FIX[i][1]); // the thread is let go first
  });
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
  assert.equal(f.hand.h[f.old[0]], f.N.right[f.old[0]]);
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
  assert.equal(f.trips.filter((_, k) => f.yours(k).side > 0.5).length, 50);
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

