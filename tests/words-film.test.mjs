// The film of the words: every strip lies where the read numbers say, and the film is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { T, Topics } from '../modules/words-film.mjs';
import { calm } from './calm.mjs';
import { titled } from './film-checks.mjs';
import { motion } from '../scripts/motion.mjs';
import { lens } from '../modules/stage.mjs';
const { words } = JSON.parse(read('data/published.json')),
  film = () => new Topics(words),
  plain = (s) => s.replace(/<\/?b>/g, '');

/** All eight words pushed, and everything come to rest. */
const placed = (w, h) => {
  const f = film();
  f.frame(w, h);
  f.words.forEach((_, i) => !f.has(i) && f.push(i, i % 2 ? 90 : -90, undefined, i % 3 ? 0 : 900)); // wherever they are pushed
  for (let k = 0; k < 400; k++) f.tick(0.03, f.length);
  return f;
};

test('sides, distances and numbers are those of the figure, wherever the visitor pushed the words', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const f = placed(w, h),
      { cards: [bars, cards], words: said, say } = f.at(f.length);
    f.words.forEach(([, a, b], i) => {
      // a bar for each side, from the middle line, all on one scale
      for (const [k, v] of [[0, a], [1, b]]) {
        const W = bars.get(i + k * f.n, 'w'),
          x = bars.get(i + k * f.n, 'x');
        assert.ok(Math.abs(W / f.unit - v) < 1e-3);
        assert.ok(Math.abs(Math.abs(x) - W / 2) < 1e-3 && (k ? x > 0 : x < 0));
        assert.ok(W < f.half);
      }
      // the strip lies on the side of the longer one, with its middle at its end
      assert.equal(cards.get(i, 'x') > 0, b > a);
      assert.ok(Math.abs(Math.abs(cards.get(i, 'x')) - Math.max(a, b) * f.unit) < 1e-3);
      assert.ok(Math.abs(cards.get(i, 'x')) + f.wide[i] / 2 <= f.half + 1e-3);
      assert.ok(said.some((s) => s.s === `${(Math.max(a, b) / Math.min(a, b)).toFixed(1)}×` && s.alpha > 0.9));
    });
    assert.equal(plain(say.text), 'People who post hate write more about 5 topics, all insults or bad feelings.');
    assert.deepEqual(f.theirs.sort(), ['Envy', 'Hate', 'Negative emotion', 'Ridicule', 'Swearing']);
  }
  // in the film a slip draws each ribbon behind it, first the shorter one, and stands exactly at its end; there it turns back or stays
  const f = film();
  f.ex.forEach((i, k) => {
    const go = [T.GO1, T.GO2, T.GO3][k],
      way = f.way(i, 1 - +(f.side[i] > 0)),
      long = (t) => [0, 1].map((q) => f.at(t).cards[0].get(i + q * f.n, 'w') / f.unit),
      side = +(f.side[i] > 0);
    assert.ok(go + way.T < [T.SAID1, T.SAID2, T.SAID3][k]);
    let was = [0, 0];
    for (let t = go; t < go + way.T; t += 0.02) {
      const now = long(t),
        x = f.at(t).cards[1].get(i, 'x');
      now.forEach((v, q) => assert.ok(v >= was[q] - 1e-4 && v <= f.words[i][1 + q] + 1e-3));
      // while a ribbon gets longer the slip stands at its end
      now.forEach((v, q) => v > was[q] + 1e-3 && assert.ok(Math.abs(Math.abs(x) - v * f.unit) < 1e-2 && x > 0 === !!q));
      if (now[side] > 0) assert.ok(Math.abs(now[1 - side] - f.words[i][2 - side]) < 1e-3, 'the shorter one is there first');
      was = now;
    }
  });
  const at = (t) => f.at(t).words.filter((w) => / times/.test(w.s) && w.alpha > 0.5).map((w) => w.s);
  assert.deepEqual([at(T.SAID1 + 1), at(T.SAID2 + 1), at(T.SAID3 + 1)], [['1.6 times as often'], ['1.6 times as often'], ['1.5 times as often']]);
  for (const [a, z, s] of f.lines) assert.ok(s.split('<br>').every((l) => plain(l).split(' ').length <= 9) && z - a > 1.7, s);
  // the sentence to keep: swearing on the one side, law and government on the other
  const more = (s) => f.side[f.words.findIndex(([w]) => w === s)] > 0;
  assert.deepEqual(['Swearing', 'Law', 'Government'].map(more), [true, false, false]);
});

test('your turn: eight words lie in the middle; one that is pushed slides to its side and says how much', () => {
  const f = film(),
    END = f.length,
    i = f.words.findIndex(([w]) => w === 'Religion');
  f.frame(1440, 900);
  let s = f.at(END);
  assert.equal(f.words.filter((_, k) => Math.abs(s.cards[1].get(k, 'x')) < 1e-3).length, 8);
  assert.equal(s.cards[0].get(i, 'w'), 0);
  f.choose(i);
  assert.equal(f.told(), 'Religion: who writes more about it?');
  assert.ok(f.key({ key: 'ArrowRight' }, END));
  for (let k = 0; k < 120; k++) f.tick(0.03, END);
  s = f.at(END);
  assert.ok(s.cards[1].get(i, 'x') < 0);
  assert.equal(plain(s.say.text), 'Religion: people who answer hate write about it 1.2 times as often.');
  // back in the film nothing of it is left
  f.tick(0.01, 3);
  assert.equal(f.put.size, 0);
  assert.equal(f.told(), 'Who writes more about each topic? Push the word to that side.');
});

test('your turn: thrown to the wrong side it glides there, stands, and is drawn over; let go in the middle it goes back; held, it goes no further than its ribbon', () => {
  const f = film(),
    END = f.length,
    free = f.frame(1440, 900),
    l = lens(f.at(END).cam, 1440, 900, free),
    i = f.words.findIndex(([w]) => w === 'Religion'),
    e = (x, timeStamp) => (([clientX, clientY]) => ({ clientX, clientY, timeStamp }))(l.see(x, f.at0[i])),
    pull = (...xs) => {
      assert.ok(f.down(e(f.at(END).cards[1].get(i, 'x'), 1000), l, END));
      xs.forEach((x, k) => f.move(e(x, 1016 + 16 * k), l));
      f.up(e(xs.at(-1), 1016 + 16 * xs.length));
    },
    run = () => {
      const x = [];
      for (let k = 0; k < 600 && f.tick(1 / 60, END); k++) x.push(f.at(END).cards[1].get(i, 'x'));
      return x;
    };
  pull(5, 12, 20);
  assert.ok(!f.has(i) || run().length);
  const back = film();
  back.frame(1440, 900);
  assert.ok(back.down(e(0, 1000), l, END));
  back.move(e(20, 1300), l);
  back.up(e(20, 1700));
  for (let k = 0; k < 600 && back.tick(1 / 60, END); k++);
  assert.ok(!back.has(i) && Math.abs(back.at(END).cards[1].get(i, 'x')) < 1e-6);
  f.reset();
  pull(20, 50, 90, 140);
  const x = run(),
    [left, right] = f.ends[i];
  assert.ok(Math.abs(Math.max(...x) - right) < 0.5, 'to the end of the ribbon');
  assert.ok(Math.abs(x.at(-1) - left) < 1e-3 && x.length < 270, `${x.at(-1)} ${left} ${x.length}`);
  assert.ok(f.down(e(left, 1000), l, END));
  f.move(e(left - 200, 1100), l);
  assert.ok(f.at(END).cards[1].get(i, 'x') > left - 20);
});

test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(film(), w, h);
    assert.equal(m.sentences.length, 6);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length === 2 && m.together === 0 && m.still > 0.4, JSON.stringify(m.camera));
  }
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const f = film(),
    times = Array.from({ length: 19 }, (_, i) => i * 0.97),
    snap = (g, t) => {
      const s = g.at(t);
      return JSON.stringify([s.cam, s.cards.map((c) => [...c.data]), s.words, s.middle, s.say]);
    },
    there = times.map((t) => snap(f, t));
  assert.deepEqual([...times].reverse().map((t) => snap(f, t)).reverse(), there);
  assert.equal(snap(film(), times[10]), there[10]);
});

test('the camera is calm', () => calm(film()));

test('the question stands first, alone', () => titled(film()));
