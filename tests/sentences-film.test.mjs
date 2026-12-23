// The film of the sentences: what is still, what moves and between which bounds, and that every area is its share.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Gap } from '../modules/gap.mjs';
import { Sentences, dice, percent, DRAWS, CAREFUL, DARING } from '../modules/sentences-film.mjs';
import { block, cells, plan } from '../modules/tree.mjs';
import { lines, plain, pure, steady } from './steady.mjs';
import { titled } from './film-checks.mjs';

const STOPPED = 24; // the dial is back in the middle
const gaps = JSON.parse(read('data/distillation.json')).map((d) => new Gap(d)),
  first = gaps.findIndex((g) => g.s === 'Who ate the last piece of'),
  film = () => new Sentences(gaps, first);

test('what the lines say is true of the page', () => {
  const f = film(),
    g = gaps[first],
    said = (t) => plain(f.at(t).say.text),
    sum = (T, n) => g.shares(T).slice(0, n).reduce((a, v) => a + v, 0);
  assert.deepEqual(g.w.slice(0, 4), ['pizza', 'cake', 'pie', 'chocolate']);
  // drawn once and once more: another word
  assert.equal(new Set(f.luckyOnes).size, 2);
  assert.ok(f.luckyOnes.every((k) => k >= 0));
  // careful: three words have 96 of 100 chances, and all twenty draws; daring: 10 words and four that are not in the list
  assert.equal(said(14), 'Careful: almost always pizza, cake or pie.');
  assert.ok(sum(CAREFUL, 3) > 0.96);
  assert.ok(f.stages[1].every((k) => k >= 0 && k < 3));
  assert.equal(said(17), 'Daring: almost any word can come.');
  assert.equal(f.stages[2].filter((k) => k < 0).length, 4);
  assert.equal(new Set(f.stages[2].filter((k) => k >= 0).map((k) => g.w[k].toLowerCase())).size, 10);
  // how much is red, under the pages
  const under = (t) => f.at(t).words.filter((w) => /AI/.test(w.s) && w.alpha > 0.99).map((w) => w.s);
  assert.deepEqual(under(22.3), ['big AI: 45% red', 'small AI: 45% red']);
  assert.deepEqual(under(25.5), ['big AI: 11% red', 'small AI: ? red']);
  assert.deepEqual(under(29), ['big AI: 11% red', 'small AI: 11% red']);
  assert.deepEqual([DARING, 1].map((T) => percent(g.rest(T))), ['45%', '11%']);
  assert.equal(said(33), 'So it is with all 160 sentences.');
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
  assert.equal(page(8, first, true).m, undefined);
  assert.ok(Math.abs(page(22.3, first, false).m - gaps[first].rest(DARING)) < 1e-9);
  const reached = [1, 0];
  for (let t = STOPPED; t < 27.9; t += 0.05) {
    const { m, least, T } = page(t, first, false);
    assert.equal(T, 1);
    assert.ok(least <= m + 1e-9);
    reached[0] = Math.min(reached[0], m);
    reached[1] = Math.max(reached[1], m);
  }
  // it goes from one end to the other: from nothing to about three times as much as there is
  const [lo, hi] = gaps[first].guess(1, DARING);
  assert.ok(reached[0] - lo < 0.01 && hi - reached[1] < 0.01 && hi > 2.8 * gaps[first].rest(1));
  assert.ok(Math.abs(page(29, first, false).m - gaps[first].rest(1)) < 1e-9);
  // then all pages: first not known, then exactly right
  for (const { i, m, whole } of f.at(31).pages) {
    const [lo, hi] = gaps[i].guess(1, DARING);
    if (!whole) assert.ok(m >= lo - 1e-9 && m <= hi + 1e-9);
  }
  const last = f.at(32.8).pages.filter((p) => !p.whole);
  assert.equal(last.length, 160);
  for (const { i, m } of last) assert.ok(Math.abs(m - gaps[i].rest(1)) < 1e-9);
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
  assert.match(plain(f.say()), /^Pull the dial\. Can you make the AI say the same word 20 times\?/);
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
      if (most === 20) assert.match(s, /^All 20 say /);
      else if (T < 0.85) assert.match(s, new RegExp(`^(Careful|Even careful it is not sure): ${most} of 20 say `));
      else if (most >= 16) assert.match(s, new RegExp(`^(Even daring|In between): ${most} of 20 say .*very sure`));
      else assert.match(s, new RegExp(`${T > 1.2 ? 'Daring' : 'In between'}: ${kinds} different word`));
      if (T > 1.2 && rare && most < 16) assert.match(s, new RegExp(`, ${rare} times? something else`));
      // what is drawn on the floor is what was counted
      const drawn = f.at(f.length).words.filter((w) => w.top && w.alpha > 0.99);
      assert.equal(drawn.filter((w) => w.s === 'something' && w.colour === 'red').length, rare);
      assert.equal(drawn.filter((w) => w.colour !== 'red').length, DRAWS - rare);
    }
    f.other();
  }
  // it can be done: the second sentence says the same word 20 times
  const again = film();
  again.set(CAREFUL);
  assert.equal(plain(again.say()), 'Even careful it is not sure: 10 of 20 say “cake”. Is it surer of another sentence?');
  again.other();
  assert.match(plain(again.say()), /^All 20 say “tight”/);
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
    return JSON.stringify([s.cam, s.pages, s.cards.map((c) => [...c.data]), s.words, s.say]);
  });
  steady(film(), 'sentences');
});

test('the question stands first, alone', () => titled(film()));
