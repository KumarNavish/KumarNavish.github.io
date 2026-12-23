// The clocks, and the seven guests: their numbers, their words, their camera, and the visitor's hand.
import { turnPart } from '../modules/turn.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { T as AT, Trips, number } from '../modules/trips-film.mjs';
import { Leave, T as P } from '../modules/leave-film.mjs';
import { basel, calls, eight, fitted, least, others, seven, without } from '../modules/clocks.mjs';
import { thinned } from '../modules/published-maths.mjs';
import { lens } from '../modules/stage.mjs';
import { motion } from '../scripts/motion.mjs';
import { smooth, sentences, titled, pure, seen } from './film-checks.mjs';

const windows = [[1440, 900], [390, 844], [1024, 700]];
const words = (s) => s.words.map((w) => w.s);
/** What stands over the sheet behind "Does not fit:". */
const fits = (s) => (s.words.some((w) => w.s === 'Does not fit:' && w.alpha > 0.95) ? s.words.at(-2).s : '');
const big = (s) => s.words.filter((w) => w.size > 200 && w.alpha > 0.95).map((w) => w.s).join('');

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
  assert.ok(Math.abs(fitted(seven(), undefined, true).left - new Leave().number) < 1e-9);
});

const plain = (s) => s.replace(/<\/?b>/g, '');
/** All ways to send guests out, counted by the mathematics of the paper: the fewest that leave everything fitting. */
const fewest = (N) => {
  const { ways, must, least } = thinned(7, N.angles()),
    fits = ways.filter((w) => w.fits);
  return { must, least, best: fits.filter((w) => w.out === fits[0].out) };
};

test('party: the sentences, with the numbers that were counted', () => {
  const f = new Leave(),
    said = (t) => plain(f.at(t).say.text),
    { N } = f,
    who = (l) => l.map((v) => N.city[v].n);
  sentences(f);
  titled(f);
  // time to read
  for (const [a, z, s] of f.lines) assert.ok(z - a > 1.75, s);
  // one round: 2 and 1 hours after, but 6 before
  assert.deepEqual([P.LEGS[1], P.LEGS[2], P.BAD, P.ALL].map(said), ['Anna: “Ben came two hours after me.”', 'Ben: “Carla came one hour after me.”', 'Carla: “Anna came six hours before me.”', 'But 2 plus 1 is not 6.']);
  assert.deepEqual([who(f.trip), N.step(0, 2), N.step(2, 4), N.step(4, 0), N.wrong(f.trip)], [['Anna', 'Ben', 'Carla'], 2, 1, -6, -3]);
  // the slips on the three threads say the same: pictures 0, 1 and 2 are written from these numbers
  assert.deepEqual(f.sum, [2, 1, 6]);
  assert.deepEqual([7, 8, 9].map((k) => [f.at(P.SUM).cards.get(k, 'front') % 1024, f.at(P.SUM).cards.get(k, 'alpha')]), [[0, 1], [1, 1], [2, 1]]);
  // nobody came at the same hour
  assert.equal(new Set(N.city.map((c) => c.h)).size, 7);
  // all rounds of three
  assert.deepEqual([f.rounds.length, new Set(f.rounds.map((c) => [...c].sort().join())).size, f.rounds.filter((c) => N.wrong(c)).length], [35, 35, 28]);
  assert.equal(said(P.SWEEP), 'Seven guests make 35 groups of three.<br>In 28 of them, the times do not fit.');
  // the number, and what it says
  const { must, least: left, best } = fewest(N);
  assert.ok(Math.abs(left - f.number) < 1e-9);
  assert.deepEqual([f.number.toFixed(2), f.must, must, best.length, best[0].out], ['2.06', 3, 3, 1, 3]);
  assert.equal(said(P.ONE), 'One number says how much they disagree: 2.06.<br>If all agreed, it would be 0.');
  assert.equal(big(f.at(P.NUMBER)), '2.06');
  assert.equal(said(P.TWO), 'One guest leaving lowers it by 1 at most.');
  assert.equal(said(P.FREE), 'After two, at least 0.06 would be left.<br>So at least 3 guests are wrong.');
  // the three strips are each as long as 1 and lie on the scale from the number down; two do not reach 0
  const strips = [10, 11, 12].map((k) => f.at(P.FREE).cards.read(k));
  strips.forEach((o, k) => assert.ok(Math.abs(o.w - f.unit) < 1e-3 && Math.abs(o.x + o.w / 2 - f.on(f.number - k)[0]) < 0.01));
  assert.ok(strips[1].x - f.unit / 2 > f.on(0)[0] && strips[2].x - f.unit / 2 < f.on(0)[0]);
  // the three: every wrong word is about one of them, and nobody else is needed
  assert.equal(best[0].gone, f.who.reduce((g, v) => g | (1 << v), 0));
  const wrong = N.links.filter((l, k) => N.old[k] !== N.right[k]);
  assert.ok(wrong.length === 8 && wrong.every((l) => f.who.includes(l.s) || f.who.includes(l.t)));
  // each of them is wrong about some and right about others: another hour of arrival would not mend it
  for (const v of f.who) assert.ok(new Set(N.links.flatMap((l, k) => (l.s === v ? [N.old[k] - N.right[k]] : l.t === v ? [N.right[k] - N.old[k]] : []))).size > 1);
  assert.equal(said(P.END - 0.1), 'Luis, Mei and Carla leave, and it is 0.<br>The other four agree.');
  assert.equal(big(f.at(P.END - 0.1)), '0');
});

test('party: without any one guest the number falls by 1 at most; when the three leave it falls every time, by less than 1, to 0', () => {
  const f = new Leave(),
    { N } = f,
    all = [0, 1, 2, 3, 4, 5, 6].map((v) => fitted(without(N, 1 << v), undefined, true).left);
  assert.deepEqual(all.map((v) => v.toFixed(2)), ['1.62', '1.78', '1.64', '1.17', '1.40', '1.56', '1.93']);
  assert.ok(all.every((v) => v > f.number - 1 && v < f.number));
  const way = [0, 1, 2, 3].map((n) => f.state(N, f.who.slice(0, n).reduce((g, v) => g | (1 << v), 0)).least);
  assert.deepEqual(way.map((v) => v.toFixed(2)), ['2.06', '1.56', '0.63', '0.00']);
  // each of them stands large as soon as the bead stands there, and only then
  const shown = [];
  for (let t = P.NUMBER; t < P.END; t += 0.01) {
    const v = big(f.at(t));
    if (v && shown.at(-1) !== v) shown.push(v);
    if (v) assert.ok(Math.abs(f.now(f.told_, t, N).bead - +v) < 0.02, `${t} ${v}`);
  }
  assert.deepEqual(shown, ['2.06', '1.56', '0.63', '0']);
  way.slice(1).forEach((v, i) => assert.ok(v < way[i] && way[i] - v < 1));
});

test('in every party and whoever has left: without one guest more the number is smaller by 1 at most', () => {
  const least_ = (N, gone) => fitted(without(N, gone), undefined, true).left;
  for (const N of [seven(), ...Array.from({ length: others }, (_, k) => calls(k))])
    for (let gone = 0; gone < 128; gone++)
      for (let v = 0; v < 7; v++) {
        const more = gone | (1 << v);
        if (more === gone || [...more.toString(2)].filter((c) => c === '1').length > 4) continue;
        assert.ok(least_(N, gone) <= least_(N, more) + 1 + 1e-9);
      }
});

for (const [name, F] of [['clocks', Trips], ['party', Leave]]) {
  test(`${name}: the same moment is the same picture, forwards, backwards and in another film`, () => {
    pure(() => new F(), (s) => [s.cam, s.dials && seen(s.dials), seen(s.cards), s.globe?.turn, s.globe?.links, s.lines, s.area, s.words, s.say]);
  });
  test(`${name}: the camera has no corner`, () => {
    for (const w of windows) smooth(new F(), w);
  });
}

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

test('party, your turn: other guests, each time with exactly one smallest group, and the number knows how large it is', () => {
  const sizes = new Set();
  for (let k = 0; k < others; k++) {
    const N = calls(k),
      { must, best } = fewest(N);
    assert.equal(best.length, 1);
    assert.equal(best[0].out, must);
    sizes.add(must);
    assert.ok(N.city.every((c) => !seven().city.some((d) => d.n === c.n)) && new Set(N.city.map((c) => c.n)).size === 7);
    const f = new Leave(),
      T = f.length,
      settle = () => {
        for (let i = 0; i < 900 && f.tick(1 / 60, T); i++);
      },
      said = () => plain(f.at(T).say.text),
      n = (v) => v.toFixed(2),
      least_ = (gone) => fitted(without(N, gone), undefined, true).left;
    f.frame(1440, 900);
    // coming back to the end after the film brings the next party
    for (let i = 0; i < k; i++) {
      settle();
      f.tick(1 / 60, 3);
    }
    settle();
    assert.deepEqual(f.hand.now.N.old, N.old);
    assert.equal(said(), `At least ${must} guests are wrong. Send guests out until the number is 0.`);
    assert.equal(big(f.at(T)), n(least_(0)));
    const inside = [0, 1, 2, 3, 4, 5, 6].filter((v) => (best[0].gone >> v) & 1),
      outside = [0, 1, 2, 3, 4, 5, 6].filter((v) => !inside.includes(v));
    // every single guest: out and back, and the sentence says what is true
    for (let v = 0; v < 7; v++) {
      const name = N.city[v].n,
        left = least_(1 << v);
      f.switch(v);
      settle();
      assert.equal(big(f.at(T)), n(left));
      assert.equal(said(), left < least_(0) - 0.005 ? `Without ${name} it falls to ${n(left)}. At least ${Math.ceil(left)} more must go.` : `Without ${name} it does not fall, so ${name} may be right.`);
      // whoever is needed can be told: without them it falls
      if (inside.includes(v)) assert.ok(left < least_(0) - 0.005);
      f.switch(v);
      settle();
      assert.equal(said(), `${name} is back, and the number is ${n(least_(0))}. At least ${must} are wrong.`);
    }
    inside.forEach((v) => f.switch(v));
    settle();
    assert.equal(big(f.at(T)), '0');
    assert.match(said(), /^You found them: .* The other (five|four) agree\.$/);
    for (const v of inside) assert.ok(said().includes(N.city[v].n));
    f.switch(outside[0]);
    settle();
    assert.equal(said(), `The others agree now, but you sent out more than you had to.`);
    // a round needs three guests
    let i = 1;
    while (f.hand.now.out < 4) f.switch(outside[i++]);
    f.switch(outside[i]);
    assert.equal(said(), 'At least three guests must stay.');
    assert.equal(f.hand.now.out, 4);
    settle();
    f.switch(outside[0]);
    assert.equal(f.hand.now.out, 3);
  }
  assert.deepEqual([...sizes].sort(), [2, 3]);
});

test('party, your turn: a tap, a click and the keys do the same; solved, it offers another party', () => {
  for (const [w, h] of [[1440, 900], [1366, 640], [1185, 610], [390, 844]]) {
    const f = new Leave(),
      T = f.length,
      free = f.frame(w, h),
      settle = () => {
        for (let i = 0; i < 900 && f.tick(1 / 60, T); i++);
      };
    settle();
    const see = lens(f.at(T).cam, w, h, free),
      touch = (v, pointerType = 'touch') => {
        const [a, b] = see.see(...(v === 7 ? f.link : f.at0(v))),
          hit = f.down({ clientX: a, clientY: b, pointerType, timeStamp: 1000 }, see, T);
        f.up({ timeStamp: 1080 });
        settle();
        return hit;
      };
    // everything lies in the part of the window that is free in the visitor's turn
    const { box } = turnPart(w, h);
    for (const [x, y] of [...[0, 1, 2, 3, 4, 5, 6].map((v) => f.at0(v)), f.on(0), f.on(3), f.link]) {
      const [a, b] = see.see(x, y);
      assert.ok(a > box[0] && a < box[0] + box[2] && b > box[1] && b < box[1] + box[3], `${w} ${a} ${b}`);
    }
    for (let v = 0; v < 7; v++) {
      assert.ok(touch(v, v % 2 ? 'mouse' : 'touch'));
      assert.equal(f.hand.now.gone, 1 << v);
      f.key({ key: `${v + 1}` }, T);
      assert.equal(f.hand.now.gone, 0);
    }
    f.key({ key: 'ArrowDown' }, T);
    f.go();
    assert.equal(f.hand.now.gone, 1);
    assert.match(f.at(T).say.loud, /^Sara: out\. Without Sara it falls/);
    assert.equal(touch(7), false); // not solved yet
    touch(4);
    assert.ok(words(f.at(T)).includes('Another party'));
    assert.ok(touch(7));
    assert.equal(f.hand.now.N.city[0].n, 'Lea');
    assert.equal(f.hand.now.gone, 0);
    assert.ok(!words(f.at(T)).includes('Another party'));
  }
});

test('party, your turn: a card is pushed out of the circle and back; the threads go with it, and a small push changes nothing', () => {
  const f = new Leave(),
    END = f.length,
    free = f.frame(1440, 900),
    run = () => {
      for (let i = 0; i < 900 && f.tick(1 / 60, END); i++);
    };
  f.at(END);
  run();
  const see = lens(f.at(END).cam, 1440, 900, free),
    pull = (v, far, ms) => {
      const o = f.here(v),
        [dx, dy] = v === 0 ? [0, 1] : [0, -1],
        e = (u, timeStamp) => (([clientX, clientY]) => ({ clientX, clientY, timeStamp }))(see.see(o.x + dx * far * u, o.y + dy * far * u));
      assert.ok(f.down(e(0, 1000), see, END));
      for (let k = 1; k <= 5; k++) f.move(e(k / 5, 1000 + (ms * k) / 5), see);
      // held, it is where the hand is, and so are the ends of its threads
      const s = f.at(END);
      assert.ok(Math.abs(s.cards.get(v, 'y') - o.y - dy * far) < 0.01);
      if (!((f.hand.now.gone >> v) & 1)) assert.ok(s.lines.filter((l) => [l.y, l.Y].some((y) => Math.abs(y - o.y - dy * far) < 0.01)).length >= 6);
      f.up(e(1, 1000 + ms));
      run();
    };
  pull(0, 12, 600);
  assert.equal(f.hand.now.gone, 0);
  assert.ok(Math.abs(f.here(0).y - f.at0(0)[1]) < 1e-6);
  pull(0, 60, 300);
  assert.equal(f.hand.now.gone, 1);
  const touching = (v) => f.at(END).lines.filter((l) => [[l.x, l.y], [l.X, l.Y]].some(([x, y]) => Math.hypot(x - f.here(v).x, y - f.here(v).y) < 0.5)).length;
  assert.equal(touching(0), 0, 'its threads went with it');
  pull(0, -45, 300);
  assert.equal(f.hand.now.gone, 0);
  assert.equal(touching(0), 6, 'and they are laid again');
});

test('party: one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(new Leave(), w, h);
    assert.equal(m.sentences.length, 9);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length === 1 && m.together === 0 && m.still > 0.4, JSON.stringify(m.camera));
    assert.ok(m.alike < m.movements / 15, `${m.alike} of ${m.movements}`);
  }
});
