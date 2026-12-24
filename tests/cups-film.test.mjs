// The film of the cups: what stands on the boards, counted again; the smallest number of corrections against trying everything; the hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { BOARDS, END_BOARD, FIXED, MOVES, N, NAMES, SORTED, START, T, Vote, WANT } from '../modules/cups-film.mjs';
import { FULL, WRONG } from '../modules/cups.mjs';
import { amount, count, lay, least, most, NOBODY, RIGHT, verdict } from '../modules/vote.mjs';
import { lens } from '../modules/stage.mjs';
import { TITLE } from '../modules/film.mjs';
import { motion } from '../scripts/motion.mjs';
import { plain, pure, steady } from './steady.mjs';
import { sentences } from './film-checks.mjs';

const D = JSON.parse(read('data/majority.json')),
  film = () => new Vote(D),
  SIZES = [[1440, 900], [1366, 640], [390, 844]],
  said = (f, t) => plain(f.at(t).say.text).replace('<br>', ' '),
  wrongs = (rows) => rows.map((r) => r.filter((v) => v !== RIGHT).sort().join(''));

/** Every way to fill n columns with three cups each, in any order of the columns: the fewest cups that differ from what the AIs say, if each may
 * lay its answers in any order, so that `want` columns are right and none is wrong. */
function tryAll(own, n, want) {
  const kinds = [];
  for (let k = 0; k < 64; k++) kinds.push([(k & 3) - 1, ((k >> 2) & 3) - 1, (k >> 4) - 1]);
  const good = kinds.filter((k) => [RIGHT, NOBODY].includes(verdict(...k))),
    have = own.map((l) => [-1, 0, 1, 2].map((v) => l.filter((a) => a === v).length)),
    now = have.map(() => [0, 0, 0, 0]);
  let best = Infinity;
  const go = (from, left, right) => {
    if (!left) {
      if (right < want) return;
      best = Math.min(best, have.reduce((s, h, j) => s + h.reduce((q, m, v) => q + Math.max(0, now[j][v] - m), 0), 0));
      return;
    }
    if (right + left < want) return;
    for (let i = from; i < good.length; i++) {
      good[i].forEach((v, j) => now[j][v + 1]++);
      go(i, left - 1, right + +(verdict(...good[i]) === RIGHT));
      good[i].forEach((v, j) => now[j][v + 1]--);
    }
  };
  go(0, n, 0);
  return best;
}
test('the smallest number of corrections is the one that trying everything finds', () => {
  let cases = 0;
  for (const n of [2, 3, 4])
    for (let a = 0; a <= n; a++)
      for (let b = 0; b <= n; b++)
        for (let c = 0; c <= n; c += n === 4 ? 2 : 1)
          for (let want = 0; want <= n; want++) {
            const w = [a, b, c],
              own = w.map((m, j) => Array.from({ length: n }, (_, k) => (k < m ? amount(j, k) : RIGHT)));
            assert.equal(least(w, n, want), tryAll(own, n, want), `${w} of ${n}, ${want} right`);
            cases++;
          }
  assert.ok(cases > 700, String(cases));
});

test('for every task of "Your turn" the board is as good as it can be: the mistakes of each AI, and exactly so many cups to correct', () => {
  for (let w = 0; w <= N; w++)
    for (let want = 0; want <= N; want++) {
      const need = least([w, w, w], N, want),
        { rows, must, goal } = lay([w, w, w], N, want),
        fixed = rows.map((r, j) => r.map((v, c) => (must[j][c] ? RIGHT : v)));
      assert.ok(rows.every((r) => r.length === N && r.filter((v) => v !== RIGHT).length === w));
      assert.equal(must.flat().filter(Boolean).length, need);
      assert.ok(must.every((r, j) => r.every((m, c) => !m || rows[j][c] !== RIGHT)));
      assert.equal(count(rows).wrong, 0);
      assert.deepEqual([count(fixed).wrong, count(fixed).right >= want, goal >= want], [0, true, true], `${w} ${want}`);
      // without corrections as many as possible are right
      if (!need) assert.equal(count(rows).right >= most([w, w, w], N), true);
    }
});

test('the board: every AI is wrong ten times and stays so while the mistakes move; from 10 right and 8 wrong to 15 and none', () => {
  assert.deepEqual(count(START), { right: 10, wrong: 8, doctor: 2 });
  assert.equal(new Set(NAMES).size, N);
  BOARDS.forEach((b, k) => {
    assert.ok(b.every((r) => r.filter((v) => v !== RIGHT).length === 10));
    assert.deepEqual(wrongs(b), wrongs(START));
    if (k) assert.ok(count(b).right >= count(BOARDS[k - 1]).right && count(b).wrong < count(BOARDS[k - 1]).wrong);
  });
  for (const m of MOVES) assert.deepEqual(m.map(([j, a]) => [j, a].join()).sort(), m.map(([j, , b]) => [j, b].join()).sort());
  assert.deepEqual(count(BOARDS.at(-1)), { right: 15, wrong: 0, doctor: 5 });
  assert.equal(most([10, 10, 10], N), 15);
  // for 18 six must be corrected, and the film corrects six wrong ones
  assert.equal(least([10, 10, 10], N, WANT), 6);
  assert.equal(new Set(FIXED.map(String)).size, 6);
  // a right vote needs two right answers: 18 need 36, and no move makes more than the 30 there are
  const rights = (rows) => rows.flat().filter((v) => v === RIGHT).length;
  assert.deepEqual([...BOARDS, SORTED].map(rights), Array(BOARDS.length + 1).fill(30));
  assert.equal(2 * WANT - 30, 6);
  // every child keeps its three glasses when the right ones are put in front, and there they stand in pairs as far as they go
  SORTED[0].forEach((_, c) => assert.deepEqual(SORTED.map((r) => r[c]).sort(), BOARDS.at(-1).map((r) => r[c]).sort()));
  for (const j of [1, 2]) assert.deepEqual(SORTED[j].map((v) => v === RIGHT), [...Array(15).fill(true), ...Array(5).fill(false)]);
  assert.ok(FIXED.every(([j, c]) => SORTED[j][c] !== RIGHT));
  assert.deepEqual(count(END_BOARD), { right: 18, wrong: 0, doctor: 2 });
  // every child but the last two has exactly one wrong cup then
  assert.deepEqual(Array.from({ length: N }, (_, c) => END_BOARD.filter((r) => r[c] !== RIGHT).length), [...Array(18).fill(1), 3, 3]);
});

/** What is in the cups on the screen, read from the picture: rows of the board (3: what is given), sorted by their place. */
function seen(f, t, now) {
  f.at(t, now);
  const what = (i) => {
    const full = f.cups.get(i, 'full'),
      red = f.cups.get(i, 'red');
    if (f.cups.get(i, 'cross') > 0.9) return NOBODY;
    return red ? WRONG.findIndex((v) => Math.abs(v - full) < 1e-3) : Math.abs(full - FULL) < 1e-3 ? RIGHT : 'half';
  };
  const rows = [0, 1, 2, 3].map(() => []);
  for (let i = 0; i < 80; i++) {
    const [x, y] = [f.cups.get(i, 'x'), f.cups.get(i, 'y')],
      j = [0, 1, 2, 3].reduce((a, b) => (Math.abs(f.spot(b, 0)[1] - y) < Math.abs(f.spot(a, 0)[1] - y) ? b : a));
    rows[j].push([x, what(i)]);
  }
  return rows.map((r) => r.sort((a, b) => a[0] - b[0]).map((c) => c[1]));
}
test('the picture shows these boards, and under them what the vote gives', () => {
  const f = film(),
    votes = (rows) => rows[0].map((_, c) => verdict(rows[0][c], rows[1][c], rows[2][c]));
  for (const [t, board] of [[T.ALL, START], [T.TRY, START], [T.BEST, BOARDS.at(-1)], [T.COUNT, BOARDS.at(-1)], [T.CLOSE, SORTED], [T.MISS, SORTED], [T.DONE, END_BOARD]]) assert.deepEqual(seen(f, t), [...board, votes(board)], String(t));
  // Mia's glasses alone: a second mistake of the same amount comes from another child, and wins
  const near = (t, j) => {
      f.at(t);
      const [x, y] = f.out(j),
        i = Array.from({ length: 80 }, (_, i) => i).find((i) => Math.hypot(f.cups.get(i, 'x') - x, f.cups.get(i, 'y') - y) < 20);
      return [f.cups.get(i, 'red'), +f.cups.get(i, 'full').toFixed(2)];
    },
    right = [0, FULL],
    wrong = [1, WRONG[1]];
  assert.deepEqual([0, 1, 2, 3].map((j) => near(T.ONE + 1, j)), [right, wrong, right, right]);
  assert.deepEqual([0, 1, 2, 3].map((j) => near(T.TWO + 1, j)), [right, wrong, wrong, wrong]);
  // Mia, Tom and Ada
  assert.deepEqual([0, 10, 19].map((c) => votes(START)[c]), [RIGHT, 2, NOBODY]);
});

test('the sentences', () => {
  const f = film();
  sentences(f);
  assert.ok(f.lines[0][0] >= TITLE);
  f.at(1.3);
  assert.deepEqual(f.door, film().door);
  assert.equal(said(f, T.ALL + 1), 'Of 20 children, 8 get a wrong amount. When can you trust such a vote?');
  assert.equal(said(f, T.LAST + 1), 'So at least 8 answers must be corrected. Before that, you cannot trust the vote.');
  assert.ok(f.asked > T.ALL + 1.3 && f.asked < T.ADVICE);
  assert.deepEqual(f.chapters.map((c) => c.name), ['What it does', 'The problem', 'Try it', 'Why', 'The idea', 'The test', 'Your turn']);
  // one mistake moves alone first, from Tom to Sam, and is marked
  f.at(T.TRY + 0.65);
  const going = Array.from({ length: 80 }, (_, i) => i).filter((i) => [0, 1].some((k) => Math.abs(f.cups.get(i, 'xy'[k]) - f.spot(Math.floor(i / N), i % N)[k]) > 1));
  assert.deepEqual(going, [45, 50]);
  assert.ok(f.cups.get(50, 'ring') < -0.9 && f.cups.get(45, 'ring') === 0);
});

test('the real answers: eight corrections make the vote as good as was asked, and no seven of these answers do', () => {
  const f = film(),
    { columns, fixed } = f.real,
    tally = (list) => {
      const v = list.map((s) => verdict(...s));
      return [v.filter((a) => a === RIGHT).length, v.filter((a) => a >= 0).length];
    },
    good = ([right, wrong]) => right + wrong >= 0.9 * 160 && wrong <= 0.05 * (right + wrong);
  assert.equal(columns.length, 160);
  assert.equal(new Set(columns.map((c) => c.q)).size, 160);
  for (const c of columns) {
    const old = D.plans.find((p) => p.c === 90 && p.a === 5).old.slice(3 * c.q, 3 * c.q + 3);
    c.say.forEach((v, j) => assert.equal(v === RIGHT, old[j] === D.q[c.q][2]));
    // the same wrong answer is the same amount, another one is another
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) assert.equal(c.say[a] === c.say[b], old[a] === old[b]);
  }
  const before = tally(columns.map((c) => c.say)),
    after = tally(columns.map((c, k) => c.say.map((v, j) => (fixed.some(([a, b]) => a === k && b === j) ? RIGHT : v))));
  assert.deepEqual([before, after, fixed.length], [[131, 15], [139, 7], 8]);
  // the picture: a cup for each question, and what stands over them
  const shown = (t) => {
      f.at(t);
      const red = Array.from({ length: 160 }, (_, k) => [f.cups.get(80 + k, 'red') > 0, f.cups.get(80 + k, 'cross') > 0.9]);
      return [red.filter(([r, c]) => !r && !c).length, red.filter(([r]) => r).length];
    },
    over = (t) => f.at(t).words.filter((w) => w.alpha > 0.9 && /are wrong/.test(w.s)).map((w) => w.s);
  assert.deepEqual([shown(T.REAL + 1), shown(T.LAST + 1)], [before, after]);
  assert.deepEqual([over(T.REAL + 1), over(T.LAST + 1)], [['15 are wrong'], ['7 are wrong']]);
  assert.ok(!good(before) && good(after));
  // one correction changes one question: a wrong vote becomes right or open, an open one right. No seven of these reach it
  for (let a = 0; a <= 7; a++) for (let b = 0; a + b <= 7; b++) for (let c = 0; a + b + c <= 7; c++) assert.ok(!good([131 + a + c, 15 - a - b]));
  // over all rounds the smallest number is 8.47 in 160 questions
  assert.equal((f.real.D * 160).toFixed(2), '8.47');
});

test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [SIZES[0], SIZES[2]]) {
    const m = motion(film(), w, h);
    assert.equal(m.sentences.length, 14);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length <= 7 && m.still > 0.4, JSON.stringify(m.camera));
  }
});

test('the same forwards and backwards, and a steady camera', () => {
  pure(film, (f, t) => {
    const s = f.at(t),
      rows = (r) => Array.from({ length: r.n }, (_, i) => (r.get(i, 'alpha') > 0 ? [...r.data.slice(i * r.stride, (i + 1) * r.stride)] : 0));
    return JSON.stringify([s.cam, rows(s.glass.cups), rows(s.glass.rails), s.words.filter((w) => w.alpha !== 0), s.say]);
  });
  const f = film(),
    at = f.at.bind(f);
  f.at = (t) => at(t, { idle: 0 });
  steady(f, 'cups');
});

/** A pointer at a place of the floor. */
const finger = (l, x, y) => (([a, b]) => ({ clientX: a, clientY: b, pointerType: 'touch' }))(l.see(x, y, 0));
test('the try: one handle moves the mistakes; at its end the film goes on from there', () => {
  for (const [w, h] of SIZES) {
    const f = film(),
      free = f.frame(w, h),
      [{ at, done }] = f.tries,
      see = () => f.at(at, { trying: 0 }),
      l = lens(see().cam, w, h, free);
    assert.match(plain(see().say.text), /^Pull the blue handle/);
    assert.equal(f.hover(finger(l, 0, 0), l, at), '');
    assert.ok(f.down(finger(l, -f.railX, f.railY), l, at));
    f.move(finger(l, 0, f.railY), l);
    assert.equal(plain(see().say.text).replace('<br>', ' '), 'You only moved mistakes to other children. Now 11 are right and 7 are wrong.');
    f.move(finger(l, f.railX + 9, f.railY), l);
    f.up();
    assert.equal(plain(see().say.text).replace('<br>', ' '), 'You moved the mistakes as well as possible. 15 are right now, and none are wrong.');
    if (w > h) assert.deepEqual(seen(f, at, { trying: 0 }).slice(0, 3), BOARDS.at(-1));
    assert.ok(!done());
    f.tick(2);
    assert.ok(done());
    f.drop(0);
    assert.equal(f.way(at + 0.01, null), 1);
    f.at(at - 1);
    assert.equal(f.way(at + 0.01, null), 0);
  }
});

test('your turn: two handles, the exact answer, and the corrections', () => {
  for (const [w, h] of SIZES) {
    const f = film(),
      free = f.frame(w, h),
      see = () => f.at(f.length, { idle: 99 }),
      say = () => plain(f.say()).replace(/<[^>]+>/g, ' ').replace(/ +/g, ' '),
      l = lens(see().cam, w, h, free),
      hold = (x, y) => f.down(finger(l, x, y), l, f.length),
      to = (x, y) => (f.move(finger(l, x, y), l), f.up(), see());
    assert.match(say(), /^How many children/);
    assert.ok(hold(...f.grip));
    const [gx, gy] = f.grip;
    to(gx + 3 * 27, gy);
    assert.deepEqual(f.task, { w: 10, want: 18, fixed: false });
    assert.match(say(), /^Different mistakes are not enough. At least six glasses must be corrected. Correct them/);
    f.finish();
    see();
    assert.equal(f.own.filter((q) => q.ring < 0).length, 6);
    f.correct();
    f.finish();
    see();
    assert.equal(say(), 'Now 18 children get the right amount, and none a wrong one. Fewer than six corrections can never do it.');
    assert.deepEqual([18, 2], [f.own.filter((q) => q.j === 3 && q.v === RIGHT).length, f.own.filter((q) => q.j === 3 && q.v === NOBODY).length]);
    assert.ok(hold(f.marks.kx, f.marks.y));
    to(f.marks.x0 + 0.3 * (f.marks.x1 - f.marks.x0), f.marks.y);
    assert.deepEqual(f.task, { w: 6, want: 18, fixed: false });
    assert.match(say(), /^Different mistakes are enough for 18 children. Even all 20/);
    // every cup is one of the board that was reckoned, whatever was done before
    for (const [w, want] of [[13, 20], [0, 5], [20, 20], [9, 17], [10, 18]]) {
      f.set({ w, want, fixed: false });
      const rows = [0, 1, 2].map((j) => f.own.filter((q) => q.j === j).sort((a, b) => a.c - b.c).map((q) => q.v));
      assert.deepEqual(rows, lay([w, w, w], N, want).rows);
      f.finish();
    }
    // all lies in the window, over the words
    const s = see(),
      L = lens(s.cam, w, h, free);
    for (const q of f.own) {
      const [x, y] = L.see(q.x + f.desk, q.y, 0);
      assert.ok(x > 8 && x < w - 8 && y > 70 && y < h - (w < h ? 214 : 160), `${w}: ${x} ${y}`);
    }
  }
});
