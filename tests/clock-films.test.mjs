// The two films with clocks: their numbers, their words, their camera, and the visitor's hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Trips, number } from '../modules/trips-film.mjs';
import { Leave } from '../modules/leave-film.mjs';
import { smooth, sentences, titled, pure, seen } from './film-checks.mjs';

const windows = [[1440, 900], [390, 844], [1024, 700]];
const words = (s) => s.words.map((w) => w.s);
const big = (s) => s.words.filter((w) => w.size > 200 && w.alpha > 0.95).map((w) => w.s).join('');

test('clocks: the sentences of the chapters, with the numbers that were counted', () => {
  const f = new Trips();
  sentences(f);
  titled(f);
  assert.deepEqual([f.n, f.bad(26.2), f.trips.filter((c) => f.N.wrong(c)).length], [160, 80, 80]);
  assert.match(f.at(18).say.text, /10:10/);
  assert.match(f.at(25.8).say.text, /<b>80<\/b>/);
  // the number that stands large on the floor
  assert.deepEqual([29.6, 32.9, 34.8, 36].map((t) => big(f.at(t))), ['0.022', '0.005', '0', '0']);
  // it is 0 in the moment in which the last watch comes right, and not before
  for (let t = 29.6; t < 36.2; t += 0.05) {
    const zero = big(f.at(t)) === '0',
      off = Math.max(...f.trips.map((c) => Math.abs(f.N.wrong(c, f.notes(t)))));
    if (zero) assert.ok(off < 0.001, `${t} ${off}`);
    if (off < 1e-9) assert.ok(zero, `${t}`);
  }
  assert.equal(f.bad(36), 0);
  // the one trip that is flown first: two hours wrong at home
  const trip = f.trips[f.hero];
  assert.deepEqual(trip.map((i) => f.N.city[i].n), ['Basel', 'New York', 'São Paulo', 'Sydney']);
  assert.equal(f.N.wrong(trip), 2);
  assert.equal(f.N.step(0, 1), -6);
});

test('leave cities out: the sentences of the chapters, with the numbers that were counted', () => {
  const f = new Leave();
  sentences(f);
  titled(f);
  assert.deepEqual([f.n, f.none, f.must, f.fit, f.number.toFixed(2)], [99, 29, 3, 8, '2.06']);
  assert.equal(f.N.wrong(f.trip), 3);
  for (const [t, m] of [[23, '29'], [28.8, '3'], [34, '99'], [34, '8']]) assert.ok(f.at(t).say.text.includes(`<b>${m}</b>`), `${t} ${m}`);
  assert.equal(big(f.at(26.5)), '2.06');
  assert.equal(big(f.at(28.8)), '3');
  // the number stands there alone: the sheet is empty
  assert.ok(seen(f.at(26.5).cards).every((c) => !c));
  // every try before the number is one that does not agree, and has a red trip that shows it
  f.sheetOf.forEach((w, k) => assert.equal(!!f.proof[k], !w.fits));
  assert.ok(f.sheetOf.slice(0, 29).every((w) => !w.fits && w.out < 3));
  assert.ok(f.tries.every((a, i) => !i || a > f.tries[i - 1]));
});

for (const [name, F] of [['clocks', Trips], ['leave cities out', Leave]]) {
  test(`${name}: the same moment is the same picture, forwards, backwards and in another film`, () => {
    pure(() => new F(), (s) => [s.cam, seen(s.dials), seen(s.cards), s.globe.turn, s.globe.links, s.words, s.say]);
  });
  test(`${name}: the camera has no corner`, () => {
    for (const w of windows) smooth(new F(), w);
  });
}

test('clocks, your turn: a note that is pulled wrong makes watches wrong, and the number says so', () => {
  const f = new Trips();
  f.frame(1440, 900);
  const T = f.length,
    settle = () => {
      for (let i = 0; i < 400; i++) f.tick(1 / 60, T);
    };
  f.at(T);
  settle();
  assert.ok(words(f.at(T)).includes('Right after all 160') && words(f.at(T)).includes('The one number: 0'));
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
    assert.ok(w.includes(`Wrong after ${bad} of 160`), w.at(-1));
    assert.ok(f.least(f.hand.q) > 0 && w.includes(`The one number: ${number(f.least(f.hand.q))}`));
    f.key({ key: 'ArrowDown' }, T);
    settle();
    assert.equal(f.least(f.hand.q) < 5e-10, true);
  }
});

test('leave cities out, your turn: a tap takes a city out and puts it back; at least three stay', () => {
  const f = new Leave(),
    T = f.length,
    gone = () => f.sheetOf[f.hand.way].gone;
  f.frame(1440, 900);
  f.at(T);
  f.tick(1 / 60, T);
  assert.ok(f.sheetOf[f.hand.way].fits);
  for (let v = 0; v < 7; v++) if ((gone() >> v) & 1) f.key({ key: `${v + 1}` }, T);
  assert.equal(gone(), 0);
  for (let v = 0; v < 7; v++) f.key({ key: `${v + 1}` }, T);
  let left = 0;
  for (let v = 0; v < 7; v++) left += 1 - ((gone() >> v) & 1);
  assert.ok(left >= 3, `${left}`);
  // what is said about a way is true of it
  for (let k = 0; k < f.n; k++) {
    f.choose(k);
    assert.equal(f.hand.way, k);
    assert.ok(f.tell().length > 10);
  }
});
