// The clocks, and the seven guests: their numbers, their words, their camera, and the visitor's hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Trips, number } from '../modules/trips-film.mjs';
import { Leave } from '../modules/leave-film.mjs';
import { basel, calls, eight, fitted, least, others, seven, without } from '../modules/clocks.mjs';
import { thinned } from '../modules/published-maths.mjs';
import { lens } from '../modules/stage.mjs';
import { smooth, sentences, titled, pure, seen } from './film-checks.mjs';

const windows = [[1440, 900], [390, 844], [1024, 700]];
const words = (s) => s.words.map((w) => w.s);
const big = (s) => s.words.filter((w) => w.size > 200 && w.alpha > 0.95).map((w) => w.s).join('');

test('clocks: the sentences of the chapters, with the numbers that were counted', () => {
  const f = new Trips();
  sentences(f);
  titled(f);
  assert.deepEqual([f.n, f.bad(25), f.trips.filter((c) => f.N.wrong(c)).length], [160, 80, 80]);
  assert.match(f.at(17).say.text, /still <b>10:10<\/b>/);
  assert.match(f.at(14.5).say.text, /<b>12:10<\/b>/);
  assert.match(f.at(24.5).say.text, /<b>80<\/b>/);
  assert.equal(plain(f.at(29).say.text), 'What does not fit: 0.022. Zero would be perfect.');
  // the number that stands large on the floor
  assert.deepEqual([29.6, 32, 34, 34.5].map((t) => big(f.at(t))), ['0.022', '0.005', '0', '0']);
  // it is 0 in the moment in which the last watch comes right, and not before
  for (let t = 29.2; t < 34.5; t += 0.05) {
    const zero = big(f.at(t)) === '0',
      off = Math.max(...f.trips.map((c) => Math.abs(f.N.wrong(c, f.notes(t)))));
    if (zero) assert.ok(off < 0.001, `${t} ${off}`);
    if (off < 1e-9) assert.ok(zero, `${t}`);
  }
  assert.equal(f.bad(35.9), 0);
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
    assert.match(f.at(4).say.text, new RegExp(home));
    assert.match(f.at(14.5).say.text, new RegExp(back));
    assert.match(f.at(17).say.text, new RegExp(home));
    assert.equal(f.bad(25), 80);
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
  // everybody gets at least two seconds
  for (const [a, z, s] of f.lines) assert.ok(z - a > 1.95, s);
  // one round: 2 and 1 hours after, but 6 before
  assert.deepEqual([6, 8.5, 11, 13.5].map(said), ['Anna: “Ben came two hours after me.”', 'Ben: “Carla came one hour after me.”', 'Carla: “Anna came six hours before me.”', 'But 2 and 1 are not 6.']);
  assert.deepEqual([who(f.trip), N.step(0, 2), N.step(2, 4), N.step(4, 0), N.wrong(f.trip)], [['Anna', 'Ben', 'Carla'], 2, 1, -6, -3]);
  assert.deepEqual(words(f.at(11.6)).filter((w) => / h$/.test(w)), ['2 h', '1 h', '6 h']);
  // nobody came at the same hour
  assert.equal(new Set(N.city.map((c) => c.h)).size, 7);
  // all rounds of three
  assert.deepEqual([f.rounds.length, new Set(f.rounds.map((c) => [...c].sort().join())).size, f.rounds.filter((c) => N.wrong(c)).length], [35, 35, 28]);
  assert.equal(said(18), 'Of 35 such rounds, 28 do not add up.');
  // the number, and what it says
  const { must, least: left, best } = fewest(N);
  assert.ok(Math.abs(left - f.number) < 1e-9);
  assert.deepEqual([f.number.toFixed(2), f.must, must, best.length, best[0].out], ['2.06', 3, 3, 1, 3]);
  assert.equal(said(21), 'One number measures the trouble: 2.06.');
  assert.equal(big(f.at(23)), '2.06');
  assert.equal(said(26), 'Without one guest it falls by 1 at most.');
  assert.equal(said(29), 'Two are not enough: 0.06 would be left.');
  assert.equal(said(31), 'So at least 3 guests are wrong.');
  // the three: every wrong word is about one of them, and nobody else is needed
  assert.equal(best[0].gone, f.who.reduce((g, v) => g | (1 << v), 0));
  assert.equal(said(33.5), 'Luis, Mei and Carla leave.');
  const wrong = N.links.filter((l, k) => N.old[k] !== N.right[k]);
  assert.ok(wrong.length === 8 && wrong.every((l) => f.who.includes(l.s) || f.who.includes(l.t)));
  // each of them is wrong about some and right about others: another hour of arrival would not mend it
  for (const v of f.who) assert.ok(new Set(N.links.flatMap((l, k) => (l.s === v ? [N.old[k] - N.right[k]] : l.t === v ? [N.right[k] - N.old[k]] : []))).size > 1);
  assert.equal(said(36), 'Now it is 0: the other four agree.');
  assert.equal(big(f.at(36)), '0');
});

test('party: without any one guest the number falls by 1 at most; when the three leave it falls every time, by less than 1, to 0', () => {
  const f = new Leave(),
    { N } = f,
    all = [0, 1, 2, 3, 4, 5, 6].map((v) => fitted(without(N, 1 << v), undefined, true).left);
  assert.deepEqual(all.map((v) => v.toFixed(2)), ['1.62', '1.78', '1.64', '1.17', '1.40', '1.56', '1.93']);
  assert.ok(all.every((v) => v > f.number - 1 && v < f.number));
  // the film shows each of them, large
  const shown = new Set();
  for (let t = 24.7; t < 28; t += 0.01) shown.add(big(f.at(t)));
  for (const v of all) assert.ok(shown.has(v.toFixed(2)), v);
  const way = [0, 1, 2, 3].map((n) => f.state(N, f.who.slice(0, n).reduce((g, v) => g | (1 << v), 0)).least);
  assert.deepEqual(way.map((v) => v.toFixed(2)), ['2.06', '1.56', '0.63', '0.00']);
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
  assert.ok(words(f.at(T)).includes('Wrong after 80 of 160') && words(f.at(T)).includes('Does not fit: 0.022'));
  assert.match(said(), /^Two notes are old\. Pull the red lines until all 160 watches are right\.$/);
  turn(1, 2, 'ArrowUp');
  const worse = f.trips.filter((c) => f.N.wrong(c, f.hand.h)).length;
  assert.equal(said(), `${worse > 80 ? 'Worse' : worse < 80 ? 'Better' : 'No better'}: ${worse} watches are wrong.${worse === 80 ? '' : ' Before: 80.'}`);
  assert.match(f.at(T).say.loud, /^Los Angeles: 2 hours behind New York\./);
  turn(1, 2, 'ArrowDown');
  turn(0, 7, 'ArrowUp');
  turn(0, 7, 'ArrowUp');
  turn(0, 3, 'ArrowUp');
  assert.equal(said(), 'Found. All 160 watches agree.');
  assert.ok(words(f.at(T)).includes('Right after all 160') && words(f.at(T)).includes('Does not fit: 0'));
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
    const w = words(f.at(T));
    assert.equal(said(), `Worse: ${bad} watches are wrong. Before: 0.`);
    assert.ok(w.includes(`Wrong after ${bad} of 160`), w.at(-1));
    assert.ok(f.least(f.hand.q) > 0 && w.includes(`Does not fit: ${number(f.least(f.hand.q))}`));
    f.key({ key: 'ArrowDown' }, T);
    settle();
    assert.equal(f.least(f.hand.q) < 5e-10, true);
  }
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
        for (let i = 0; i < 120; i++) f.tick(1 / 60, T);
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
    assert.equal(said(), `At least ${must} are wrong. Who? Send guests out until it is 0.`);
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
      assert.equal(said(), left < least_(0) - 0.005 ? `Without ${name} it falls to ${n(left)}: at least ${Math.ceil(left)} more must go.` : `Without ${name} it does not fall. Perhaps ${name} was right.`);
      // whoever is needed can be told: without them it falls
      if (inside.includes(v)) assert.ok(left < least_(0) - 0.005);
      f.switch(v);
      settle();
      assert.equal(said(), `${name} is back: ${n(least_(0))}. So at least ${must} are wrong.`);
    }
    inside.forEach((v) => f.switch(v));
    settle();
    assert.equal(big(f.at(T)), '0');
    assert.match(said(), /^Found: .* The other (five|four) agree\.$/);
    for (const v of inside) assert.ok(said().includes(N.city[v].n));
    f.switch(outside[0]);
    settle();
    assert.equal(said(), `All agree, without ${must + 1}. But fewer would do.`);
    // a round needs three guests
    let i = 1;
    while (f.hand.now.out < 4) f.switch(outside[i++]);
    f.switch(outside[i]);
    assert.equal(said(), 'Three must stay: a round needs three.');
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
        for (let i = 0; i < 120; i++) f.tick(1 / 60, T);
      };
    settle();
    const see = lens(f.at(T).cam, w, h, free),
      touch = (v, pointerType = 'touch') => {
        const [a, b] = see.see(...(v === 7 ? f.link : f.at0(v))),
          hit = f.down({ clientX: a, clientY: b, pointerType }, see, T);
        settle();
        return hit;
      };
    // everything lies in the free part of the window
    for (const [x, y] of [...[0, 1, 2, 3, 4, 5, 6].map((v) => f.at0(v)), f.on(0), f.on(3), f.link]) {
      const [a, b] = see.see(x, y);
      assert.ok(a > free[0] && a < free[0] + free[2] && b > free[1] && b < free[1] + free[3], `${w} ${a} ${b}`);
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
