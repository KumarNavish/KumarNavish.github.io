// The film of the questions: every number it says, counted again from the answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Votes, verdict } from '../modules/votes-film.mjs';
import { lines, plain, pure, steady } from './steady.mjs';
import { titled } from './film-checks.mjs';
const D = JSON.parse(read('data/majority.json')),
  film = () => new Votes(D);

test('the first question: two of three said First, the right answer is Second', () => {
  const [q, answers, right] = D.q[D.first],
    said = [0, 1, 2].map((j) => answers['ABCDE'.indexOf(D.draws[(3 * D.first + j) * 32])]);
  assert.match(q, /second place/);
  assert.deepEqual(said.sort(), ['First', 'First', 'Second']);
  assert.equal(answers['ABCDE'.indexOf(right)], 'Second');
});

// counted again, without the film: how often three answers are the same, and how often they are then right
const L = 'ABCDE',
  row = (q, j) => D.draws.slice((3 * q + j) * 32, (3 * q + j + 1) * 32),
  in100 = ([all, right]) => Math.round((100 * right) / all);
/** Three AIs once each: every one of the 32 x 32 x 32 ways to take one answer of each, by how often each letter was given. */
function three() {
  const n = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
  D.q.forEach(([, , gold], q) => {
    const c = [0, 1, 2].map((j) => [...L].map((l) => row(q, j).split(l).length - 1));
    for (let i = 0; i < 125; i++) {
      const [x, y, z] = [i % 5, Math.floor(i / 5) % 5, Math.floor(i / 25)],
        ways = c[0][x] * c[1][y] * c[2][z],
        most = x === y || x === z ? x : y === z ? y : -1,
        same = most < 0 ? 1 : x === y && y === z ? 3 : 2;
      n[same][0] += ways;
      if (L[most] === gold) n[same][1] += ways;
    }
  });
  return n;
}
/** One AI three times: every three different rounds of the 32. */
function alone(j) {
  const n = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
  D.q.forEach(([, , gold], q) => {
    const r = row(q, j);
    for (let a = 0; a < 32; a++)
      for (let b = 0; b < a; b++)
        for (let c = 0; c < b; c++) {
          const same = 4 - new Set([r[a], r[b], r[c]]).size,
            most = r[a] === r[b] || r[a] === r[c] ? r[a] : r[b];
          n[same][0]++;
          if (same > 1 && most === gold) n[same][1]++;
        }
  });
  return n;
}

test('the numbers: three AIs once, and one AI three times', () => {
  const f = film(),
    t = three(),
    all = 160 * 32 ** 3,
    ones = [0, 1, 2].map(alone),
    times = (160 * 32 * 31 * 30) / 6;
  assert.deepEqual([3, 2, 1].map((n) => Math.round((100 * t[n][0]) / all)), [53, 38, 8]);
  assert.deepEqual([3, 2].map((n) => in100(t[n])), [94, 78]);
  assert.deepEqual(ones.map((o) => in100(o[3])), [92, 92, 57]);
  assert.deepEqual(ones.map((o) => in100(o[2])), [51, 63, 11]);
  assert.deepEqual(ones.map((o) => Math.round((100 * o[3][0]) / times)), [88, 77, 98]);
  const two = ones.reduce((s, o) => s.map((v, k) => v + o[2][k]), [0, 0]);
  assert.equal(in100(two), 56);
  // and the film has the same
  for (const n of [2, 3]) {
    assert.equal(f.odds.three[n].right, in100(t[n]));
    ones.forEach((o, j) => assert.deepEqual([f.odds.one[j][n].right, f.odds.one[j][n].share], [in100(o[n]), Math.round((100 * o[n][0]) / times)]));
  }
  assert.equal(f.odds.any[2].right, 56);
  assert.equal(f.sure, 2);
});

test('the sentences say these numbers', () => {
  const f = film(),
    said = (t) => plain(f.at(t).say.text).replaceAll('\u00a0', ' ');
  assert.equal(said(15.6), 'All three the same: 94 in 100 right.');
  assert.equal(said(18.2), 'Only two the same: 78 in 100 right.');
  assert.equal(said(23), '98 of 100 times it repeats itself.');
  assert.equal(said(25.6), 'But only 57 in 100 are right.');
  assert.equal(said(28), 'Back to the runner: two were wrong.');
  assert.equal(said(31), 'Correct one, and the two right ones win.');
  assert.equal(said(34), 'Eight such corrections: 95 in 100 right.');
  // before the corrections 131 of 146 were right, after them 139
  const right = (of) => {
    const v = D.q.map((_, q) => verdict(...of.subarray(3 * q, 3 * q + 3)));
    return [v.filter((a, q) => L[a] === D.q[q][2]).length, v.filter((a) => a >= 0).length];
  };
  assert.deepEqual([right(f.plan.old), right(f.plan.now)], [[131, 146], [139, 146]]);
  assert.equal(Math.round((100 * 139) / 146), 95);
  lines(f);
});

test('the sheet shows the questions that the sentence speaks of, dark if right and red if wrong', () => {
  const f = film(),
    // the picture of a card says its question, its letter and in which colours
    code = (kind) => (q, a) => q * 40 + a * 5 + kind;
  f.pictures = { said: code(0), answer: code(1), thin: (q) => q * 40 + 1000 * 40, fixed: (q) => q * 40 + 1000 * 40, word: () => 0 };
  const strong = (t) => {
    const [, cards] = f.at(t).cards,
      out = [0, 0];
    for (let q = 0; q < 160; q++) {
      const v = cards.get(q, 'front');
      if (cards.get(q, 'alpha') < 1 || cards.get(q, 'ink') < 0.9 || v < 0) continue;
      assert.equal(v % 5, 0, 'open');
      assert.equal(Math.floor(v / 40), q);
      out[+(L[(v % 40) / 5] === D.q[q][2])]++;
    }
    return out;
  };
  assert.deepEqual(strong(15.6), [5, 81]); // 94 in 100
  assert.deepEqual(strong(18), [13, 49]); // 79 in 100 in this round, 78 over all
  assert.deepEqual(strong(25.9), [67, 88]); // 57 in 100
  // the visitor's hand
  Object.assign(f.hand, { on: { 1: 0, 2: 1, 3: 0 }, ans: [0, 0, 1] });
  assert.deepEqual(strong(f.length), [13, 49]);
  Object.assign(f.hand, { m: 1, mode: 1, ans: [0, 0, 0], on: { 1: 0, 2: 0, 3: 1 } });
  const [answers, cards] = f.at(f.length).cards,
    right = [0, 0, 0],
    wrong = [0, 0, 0];
  for (let k = 0; k < 480; k++) {
    assert.equal(cards.get(Math.floor(k / 3), 'alpha'), 0);
    if (answers.get(k, 'ink') < 0.9 || answers.get(k, 'front') < 0) continue;
    (L[(answers.get(k, 'front') % 40) / 5] === D.q[Math.floor(k / 3)][2] ? right : wrong)[k % 3]++;
  }
  assert.deepEqual([right, wrong], [[129, 113, 88], [10, 8, 67]]);
});

test('the visitor’s three answers: a tap changes one, and the sentence says what it means', () => {
  const f = film(),
    words = () => [0, 1, 2].map((j) => f.label(j)).join(' '),
    say = () => plain(f.say());
  f.at(f.length);
  assert.match(say(), /^Ask three AIs, in another window/);
  f.turn(1);
  assert.equal(words(), 'same other same');
  assert.equal(say(), 'When only two agreed, 78 in 100 were right. About one in 5 is wrong: look it up.');
  f.turn(0);
  assert.equal(words(), 'other other other');
  assert.match(say(), /At most one of them is right/);
  f.turn(2);
  assert.equal(f.alike, 2);
  assert.equal(f.label(2), 'same');
  f.turn([0, 1, 2].find((j) => f.label(j) === 'other'));
  assert.equal(words(), 'same same same');
  assert.equal(say(), 'When three AIs agreed, 94 in 100 answers were right. Fine for a recipe. Check it for medicine.');
  f.ask(1);
  assert.equal(say(), 'Repeating proves little: one of our AIs was then right only 57 in 100 times. Ask two others.');
  assert.match(f.tell(), /^One AI, asked three times: all the same\./);
  // with the keyboard every state comes round
  const seen = [];
  for (let k = 0; k < 6; k++) {
    f.next();
    seen.push(f.alike);
  }
  assert.deepEqual(seen, [2, 1, 3, 2, 1, 3]);
  // the three cards are the largest thing in every window, everything lies inside the free part, and nothing on anything else
  for (const [w, h, least] of [[1440, 900, 300], [1366, 640, 220], [1185, 610, 200], [390, 844, 110]]) {
    const [, , fw, fh] = f.frame(w, h),
      zoom = f.last.zoom,
      { cards, wide, high, under, over } = f.panel,
      [mx, my] = [fw / 2 / zoom + 0.5, fh / 2 / zoom + 0.5];
    assert.ok(wide * zoom > least, `${w}: ${wide * zoom}`);
    assert.ok(cards[0][0] - wide / 2 > -mx && cards[2][0] + wide / 2 < mx && cards[0][1] - high / 2 > -my);
    assert.ok(cards[1][0] - cards[0][0] > wide && under > cards[0][1] + high / 2 && over > under);
    for (const at of [(q) => [f.home[q]], (q) => [0, 1, 2].map((j) => f.spot(q, j))]) {
      const taken = new Set();
      for (let q = 0; q < 160; q++)
        for (const [x, y, s] of at(q)) {
          assert.ok(Math.abs(x) + 44 * s < mx && y + 33 * s < my && y - 33 * s > over, `${w}: ${q}`);
          taken.add(`${x.toFixed(2)} ${y.toFixed(2)}`);
        }
      assert.equal(taken.size, 160 * at(0).length);
    }
  }
});

test('eight corrections, one after the other: each makes one wrong card right, and nothing else changes', () => {
  const f = film();
  f.pictures = { said: (q, a) => q * 40 + a, answer: () => 0, thin: () => 0, fixed: (q) => 10000 + q, word: () => 0 };
  assert.equal(f.plan.changed.length, 8);
  // one wrong answer in each of eight questions; the right one was given once before, and is given twice then
  for (const k of f.plan.changed) {
    const q = Math.floor(k / 3),
      gold = 'ABCDE'.indexOf(D.q[q][2]);
    assert.equal(f.plan.now[k], gold);
    assert.equal([0, 1, 2].filter((j) => f.plan.old[3 * q + j] === gold).length, 1);
  }
  const face = (t) => Array.from({ length: 160 }, (_, q) => f.at(t).cards[1].get(q, 'front')),
    blue = (t) => face(t).filter((v) => v >= 10000).length;
  assert.deepEqual([31.2, 32.9, 33.2, 34.3].map(blue), [1, 2, 4, 8]);
  const [a, z] = [face(32.3), face(34.3)];
  assert.equal(a.filter((v, q) => v !== z[q]).length, 7); // the first of the eight is already right
  assert.ok(f.turns[0] === D.first && f.at(34.3).cards[1].get(D.first, 'front') === 10000 + D.first);
});

test('the same forwards and backwards, and a steady camera', () => {
  pure(film, (f, t) => {
    const s = f.at(t);
    return JSON.stringify([s.cam, s.cards.map((c) => [...c.data]), s.words, s.say]);
  });
  steady(film(), 'votes');
});

test('the question stands first, alone', () => titled(film()));
