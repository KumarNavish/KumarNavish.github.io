// The film of the sentences: what is still, what moves and between which bounds, and that every area is its share.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Gap } from '../modules/gap.mjs';
import { Sentences, dice, percent, DRAWS, CAREFUL, DARING, ELSE, T } from '../modules/sentences-film.mjs';
import { block, cells, plan } from '../modules/tree.mjs';
import { lines, plain, pure, steady } from './steady.mjs';
import { titled } from './film-checks.mjs';
import { motion } from '../scripts/motion.mjs';

const gaps = JSON.parse(read('data/distillation.json')).map((d) => new Gap(d)),
  first = gaps.findIndex((g) => g.s === 'Who ate the last piece of'),
  film = () => new Sentences(gaps, first),
  /** What stands on the slips that are seen, and how often each: the film asks for the picture of each. */
  onSlips = (f, t) => {
    const names = [];
    f.pictures = (s) => (names.includes(s) || names.push(s), names.indexOf(s));
    const cards = f.at(t).cards;
    f.pictures = undefined;
    return cards.flatMap((c) => Array.from({ length: c.n }, (_, i) => c.read(i))).filter((c) => c.alpha > 0 && c.front >= 0).map((c) => names[c.front]);
  };

test('what the lines say is true of the page', () => {
  const f = film(),
    g = gaps[first],
    said = (t) => plain(f.at(t).say.text),
    sum = (T, n) => g.shares(T).slice(0, n).reduce((a, v) => a + v, 0);
  assert.deepEqual(g.w.slice(0, 4), ['pizza', 'cake', 'pie', 'chocolate']);
  // drawn once and once more: another word
  assert.equal(new Set(f.luckyOnes).size, 2);
  assert.ok(f.luckyOnes.every((k) => k >= 0));
  // on the slips is what was drawn: one, then another one
  assert.deepEqual(T.DRAW.map((t) => onSlips(f, t + 0.6)), f.luckyOnes.map((k) => [g.w[k]]));
  // careful: three words have 96 of 100 chances, and all twenty draws; daring: 10 words and four that are not in the list
  assert.equal(said(T.CARE + 1), 'When careful, it mostly says pizza, cake or pie.');
  assert.ok(sum(CAREFUL, 3) > 0.96);
  assert.ok(f.stages[0].every((k) => k >= 0 && k < 3));
  assert.equal(said(T.DARE + 1), 'When daring, it can say almost anything.');
  assert.equal(f.stages[1].filter((k) => k < 0).length, 4);
  assert.equal(new Set(f.stages[1].filter((k) => k >= 0).map((k) => g.w[k].toLowerCase())).size, 10);
  [T.CARE, T.DARE].forEach((t, i) => assert.deepEqual(onSlips(f, t + 0.1), f.stages[i].map((k) => (k < 0 ? ELSE : g.w[k]))));
  // they are taken away, not gone at once
  for (const t of [T.UP, T.KID]) assert.equal(onSlips(f, t + 0.15).length, DRAWS);
  // how much is red, under the pages: the number of the small AI lies there on a slip
  const under = (t) => {
    const all = f.at(t).words.filter((w) => w.y === f.desk.names && w.alpha > 0.99).sort((a, b) => a.x - b.x).map((w) => w.s);
    return [all.join(' '), ...onSlips(f, t)];
  };
  assert.deepEqual(under(T.GETS + 0.3), ['big AI: 45% red small AI : red', '45%']);
  assert.deepEqual(under(T.UNSURE + 0.3), ['big AI: 11% red small AI : ? red']);
  assert.deepEqual(under(T.SAME + 0.3), ['big AI: 11% red small AI : red', '11%']);
  assert.deepEqual([DARING, 1].map((T) => percent(g.rest(T))), ['45%', '11%']);
  assert.equal(said(T.LAST + 1), 'The same works for all 160 sentences.');
  lines(f);
  for (const [a, z] of f.lines) assert.ok(z - a > 1.99);
});

test('the big page is the truth; the red of the small one stays between what four words and one number allow, and is right after the second', () => {
  const f = film(),
    page = (t, i, whole) => f.at(t).pages.find((p) => p.i === i && !!p.whole === whole);
  // the bounds hold for every sentence and every place of the dial
  for (const g of gaps)
    for (const T of [0.6, 0.8, 1, 1.25, 1.5]) {
      const [lo, hi] = g.guess(T, DARING);
      assert.ok(lo <= g.rest(T) + 1e-4 && g.rest(T) <= hi + 1e-4, `${g.s} ${T}`);
      if (T === DARING) assert.ok(hi - lo < 1e-9);
    }
  assert.equal(page(T.CARE, first, true).m, undefined);
  assert.ok(Math.abs(page(T.GETS, first, false).m - gaps[first].rest(DARING)) < 1e-9);
  // the dial goes back: what is sure is red, up to the most that is possible pale, and the truth lies between, all the way
  for (let t = T.GETS; t < T.SECOND; t += 0.05) {
    const { m, least, T: at } = page(t, first, false),
      real = gaps[first].rest(at);
    assert.ok(least <= real + 1e-4 && real <= m + 1e-4, `${t}`);
  }
  // in the middle: from nothing to about three times as much as there is
  const [lo, hi] = gaps[first].guess(1, DARING),
    open = page(T.UNSURE, first, false);
  assert.deepEqual([open.T, open.least, open.m], [1, lo, hi]);
  assert.ok(lo < 0.01 && hi > 2.8 * gaps[first].rest(1));
  // the second number: exactly right
  const sure = page(T.SAME, first, false);
  assert.ok(Math.abs(sure.m - gaps[first].rest(1)) < 1e-9 && Math.abs(sure.least - sure.m) < 1e-9);
  // then all pages, each one right
  const last = f.at(T.LAST).pages.filter((p) => !p.whole);
  assert.equal(last.length, 160);
  for (const { i, m, rest, four } of last) assert.ok(Math.abs(m - gaps[i].rest(1)) < 1e-9 && rest === 1 && four.every((v) => v === 1));
});

test('words are drawn as often as their chances say', () => {
  const f = film(),
    roll = dice(11),
    many = 40000;
  for (const T of [CAREFUL, 1, DARING]) {
    const n = new Map();
    for (let j = 0; j < many; j++) {
      const k = f.pick(first, T, roll());
      n.set(k, (n.get(k) ?? 0) + 1);
    }
    const p = [...gaps[first].shares(T)];
    for (let k = 0; k < 8; k++) assert.ok(Math.abs((n.get(k) ?? 0) / many - p[k]) < 0.01, `${T} ${gaps[first].w[k]}`);
    // what is not in the list, and the one entry of it that is a mark and no word
    const other = p[48] + p.slice(0, 48).reduce((s, v, k) => s + (/[\p{L}\p{N}]/u.test(gaps[first].w[k]) ? 0 : v), 0);
    assert.ok(Math.abs((n.get(-1) ?? 0) / many - other) < 0.01);
  }
});

test('your turn: the sentence counts what lies on the twenty slips', () => {
  const f = film(),
    seen = () => f.hand.now.map((k) => (k < 0 ? '' : f.gaps[f.hand.i].w[k].toLowerCase())),
    settle = () => {
      for (let k = 0; k < 400 && f.tick(1 / 60, f.length); k++);
    };
  f.at(f.length);
  assert.match(plain(f.say()), /^Move the slider\. Can you get the same word all 20 times\?/);
  for (let n = 0; n < 30; n++) {
    for (const T of [0.6, 0.8, 1, 1.3, 1.5]) {
      f.set(T);
      settle();
      const words = seen(),
        most = Math.max(...[...new Set(words)].filter(Boolean).map((w) => words.filter((v) => v === w).length)),
        kinds = new Set(words.filter(Boolean)).size,
        rare = words.filter((w) => !w).length,
        s = plain(f.say());
      assert.equal(words.length, DRAWS);
      if (most === 20) assert.match(s, /^It says “.*” all 20 times\./);
      else if (T < 0.85) assert.match(s, new RegExp(`^(When careful, it|Even when careful, it is not sure\\. It) says “.*” ${most} of 20 times`));
      else if (most >= 16) assert.match(s, new RegExp(`^(Even when daring, it|It) says “.*” ${most} of 20 times\\. It is very sure`));
      else assert.match(s, new RegExp(`^${T > 1.2 ? 'When daring, it says' : '20 draws give'} ${kinds} different word`));
      if (T > 1.2 && rare && most < 16) assert.match(s, new RegExp(` and ${rare} times? something rare`));
      // what is drawn on the floor is what was counted
      const drawn = onSlips(f, f.length);
      assert.equal(drawn.filter((w) => w === ELSE).length, rare);
      assert.deepEqual(drawn.filter((w) => w !== ELSE).map((w) => w.toLowerCase()), words.filter(Boolean));
    }
    f.other();
    settle();
  }
  // it can be done: the second sentence says the same word 20 times
  const again = film(),
    rest = () => {
      for (let k = 0; k < 400 && again.tick(1 / 60, again.length); k++);
    };
  again.set(CAREFUL);
  rest();
  assert.equal(plain(again.say()), 'Even when careful, it is not sure. It says “cake” 10 of 20 times. Try another sentence.');
  again.other();
  rest();
  assert.match(plain(again.say()), /^It says “tight” all 20 times/);
  // every sentence comes round once
  const all = new Set();
  for (let k = 0; k < 160; k++) {
    all.add(f.hand.i);
    f.other();
  }
  assert.equal(all.size, 160);
});

test('the lines above the page are never wider than their place', () => {
  const f = film();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    f.frame(w, h);
    for (const g of gaps) {
      const l = f.above(g);
      assert.ok(l.length <= 2 && l.every((s) => f.wide(s) * f.desk.size <= f.desk.room) && l.join(' ') === g.s + '\u00a0…', g.s);
    }
  }
});

test('both pages are laid out alike: at the same share of red every word lies at the same place, and every area is exact', () => {
  const [a, c] = [new Float64Array(200), new Float64Array(16)];
  for (const g of gaps) {
    const lie = plan(Float64Array.from(g.shares(1)), g.w.map((w) => 0.3 + 0.55 * w.length));
    for (const T of [0.6, 1, 1.5]) {
      const p = g.shares(T),
        m = g.rest(T);
      cells(lie, p, a);
      block(lie.head, p, 1, 1 - m, c);
      for (let k = 0; k < 16; k++) assert.ok(Math.abs(a[k] - c[k]) < 1e-9);
      for (let k = 0; k < 4; k++) assert.ok(Math.abs(c[4 * k + 2] * c[4 * k + 3] - p[k]) < 1e-9);
    }
  }
});

test('the same forwards and backwards, and a steady camera', () => {
  pure(film, (f, t) => {
    const s = f.at(t);
    return JSON.stringify([s.cam, s.pages, s.cards.map((c) => Array.from({ length: c.n }, (_, i) => c.read(i)).filter((o) => o.alpha > 0)), s.words, s.say]);
  });
  steady(film(), 'sentences');
});

test('the question stands first, alone', () => titled(film()));

test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(film(), w, h);
    assert.equal(m.sentences.length, 9);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length <= 5 && m.together === 0, JSON.stringify(m.camera));
    assert.ok(m.movements > 150 && m.alike < m.movements / 50, `${m.alike} of ${m.movements} movements alike`);
    assert.ok(m.still > 0.4);
  }
  assert.ok(T.END <= 36.6);
});

test('the dial has weight: thrown it slides on and is stopped by friction, held it stays under the finger, and no sentence comes before all lies still', () => {
  const f = film(),
    lens = { touch: (x, y) => [x, y] },
    [from, to, y] = f.desk.dial,
    x = (v) => from + ((v - CAREFUL) / (DARING - CAREFUL)) * (to - from),
    e = (v, ms) => ({ clientX: x(v), clientY: y, timeStamp: ms });
  f.at(f.length);
  assert.ok(f.down(e(1.02, 0), lens, f.length));
  assert.equal(f.hand.T, 1); // held beside its middle, it does not jump
  for (let k = 1; k <= 8; k++) f.move(e(1.02 + 0.014 * k, 16 * k), lens);
  assert.ok(Math.abs(f.dialAt() - x(1.112)) < 1e-9 && f.ready === 0);
  f.up(e(1.132, 128));
  const way = [f.hand.T];
  while (f.hand.fly) {
    f.tick(1 / 60, f.length);
    way.push(f.hand.T);
    assert.equal(f.ready, 0);
  }
  const speed = way.slice(1).map((v, k) => v - way[k]);
  assert.ok(way.length > 8 && way.at(-1) > 1.2 && way.at(-1) === f.hand.to);
  assert.ok(speed.every((v, k) => v >= 0 && (!k || v <= speed[k - 1] + 1e-9)));
  // the slips with another word are turned over; then the sentence
  assert.ok(f.hand.slips.some((s) => s.how === 'turn') && f.ready === 0);
  for (let k = 0; k < 400 && f.tick(1 / 60, f.length); k++);
  f.at(f.length, { idle: 9 });
  assert.equal(f.ready, 1);
  // twenty others: none of the new ones lies there before the old ones are on their way
  f.again();
  f.tick(1 / 60, f.length);
  assert.equal(onSlips(f, f.length).length, DRAWS);
  for (let k = 0; k < 400 && f.tick(1 / 60, f.length); k++);
  assert.equal(onSlips(f, f.length).length, DRAWS);
  f.at(f.length, { idle: 9 });
  assert.equal(f.ready, 1);
});
