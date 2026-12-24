// The film of the words: the beam adds up what the read numbers say, and the film is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { ANSWERED, POSTED, PULL, RIGHT, T, Words } from '../modules/words-film.mjs';
import { calm } from './calm.mjs';
import { pure, seen, sentences, titled } from './film-checks.mjs';
import { motion } from '../scripts/motion.mjs';
import { lens } from '../modules/stage.mjs';
const { words } = JSON.parse(read('data/published.json')),
  sizes = [[1440, 900], [1366, 640], [390, 844]],
  film = (w = 1440, h = 900) => {
    const f = new Words(words);
    f.frame(w, h);
    return f;
  },
  plain = (s) => s.replace(/<br>/g, ' ').replace(/<\/?b>/g, ''),
  wait = (f, s, t = f.length) => {
    for (let k = 0; k < s * 60; k++) f.tick(1 / 60, t);
  };

test('every word hangs where the read numbers say, and the beam rests at the angle of their sum', () => {
  for (const size of sizes) {
    const f = film(...size);
    words.forEach(([w, a, p], i) => {
      const [x, , z] = f.hook(i, 0);
      assert.ok(Math.abs(x / f.unit - Math.log2(p / a)) < 1e-12 && z === f.top, w);
      assert.ok(Math.abs(x) < f.half, 'on the beam');
      assert.equal(x < 0, a > p);
    });
    // in the film: 1 and 7 words hang there when the sentences come
    for (const [t, names] of [[T.LITTLE, ['Religion']], [T.SIDE, ['Religion', 'Leader', 'Swearing', 'Law', 'Terrorism', 'Negative emotion', 'Government']]]) {
      const ratio = names.reduce((r, n) => ((o) => (r * o[2]) / o[1])(words.find(([w]) => w === n)), 1);
      assert.ok(Math.abs(Math.tan(f.tilt(t)) - PULL * Math.log2(ratio)) < 1e-9);
      assert.equal(f.tilt(t) < 0, ratio < 1);
    }
  }
  // what the sentences say
  const f = film(),
    times = (n) => f.times(f.of(n));
  assert.deepEqual([times('Religion'), times('Swearing'), times('Law'), times('Government')], ['1.2', '1.6', '1.5', '1.6']);
  assert.ok(f.tilt(T.LITTLE) < 0 && f.tilt(T.SIDE) < 4 * f.tilt(T.LITTLE)); // many small pulls add up
  assert.equal((2 ** Math.abs(['Religion', 'Leader', 'Swearing', 'Law', 'Terrorism', 'Negative emotion', 'Government'].reduce((s, n) => s + f.arm[f.of(n)], 0))).toFixed(1), '2.3');
});

test('no two words that hang there touch, at any angle, and all is in the window', () => {
  for (const size of sizes) {
    const f = film(...size),
      { box } = { box: f.margin },
      l = lens(f.mine, ...size, f.free),
      all = words.map((_, i) => i);
    for (const list of [all, all.filter((i) => f.arm[i] < 0), all.filter((i) => f.arm[i] > 0), []]) {
      const angle = f.rest(list),
        rect = (at, i) => ((k) => [k[0] - (k[2] * f.wide[i]) / 2, k[0] + (k[2] * f.wide[i]) / 2, k[1] - (k[2] * f.high) / 2, k[1] + (k[2] * f.high) / 2])(l.see(...at)),
        R = all.map((i) => rect(list.includes(i) ? f.hung(i, angle) : f.shelf[i], i));
      R.forEach((a, i) => {
        assert.ok(a[0] > 0 && a[1] < size[0] && a[2] > box.top && a[3] < size[1] - box.bottom + 2, `${size} ${words[i][0]} ${a.map(Math.round)}`);
        R.slice(i + 1).forEach((c, k) => assert.ok(a[1] < c[0] + 1 || c[1] < a[0] + 1 || a[3] < c[2] + 1 || c[3] < a[2] + 1, `${size}: ${words[i][0]} touches ${words[i + 1 + k][0]}`));
      });
      const ends = [-1, 1].map((s) => l.see(s * f.half * Math.cos(angle), 0, f.top - s * f.half * Math.sin(angle)));
      assert.ok(ends.every(([x, y]) => x > 0 && x < size[0] && y > box.top), 'the ends of the beam');
    }
  }
});

test('the crowds have as many people as the collection, and 78 of 100 are told rightly', () => {
  for (const size of sizes) {
    const f = film(...size);
    assert.equal(f.crowd.filter((p) => p[0] < 0).length, ANSWERED);
    assert.equal(f.crowd.filter((p) => p[0] > 0).length, POSTED);
    assert.equal(ANSWERED + POSTED, 1787);
    assert.equal(f.good.size, RIGHT);
    assert.equal(f.people.length, 100);
    // the colour is the side on which somebody really is, the place is what the program said: 50 and 50, 78 of them agree
    const all = f.at(T.HUNDRED + 0.5).folk.all.filter((p) => p[1] >= f.at100 - 20),
      left = all.filter((p) => p[0] < 0),
      blue = (p) => p[6] > p[4];
    assert.deepEqual([all.length, left.length, all.filter(blue).length], [100, 50, 50]);
    assert.equal(all.filter((p) => blue(p) === p[0] < 0).length, RIGHT);
    // before that nobody has a colour
    const [one, ...rest] = f.at(T.TRUTH - 0.05).folk.all.filter((p) => p[1] >= f.at100 - 20);
    assert.ok(rest.every((p) => p[4] === one[4]));
  }
});

test('the try: pushed to either side the person stands there, the answer says why nobody can tell, and the film brings the person back', () => {
  for (const [key, side, says] of [['ArrowLeft', -1, /only 1\.2 times as often/], ['ArrowRight', 1, /a little more often/]]) {
    const f = film(),
      { at, done } = f.tries[0];
    f.at(at, { trying: 0 });
    assert.match(plain(f.guess()), /^This person writes about religion\. Would they answer hate, or post it\? Push/);
    assert.ok(!done());
    assert.ok(f.key({ key }, at));
    wait(f, 4, at);
    assert.ok(done() && Math.abs(f.me.x - side * f.reachs) < 1);
    assert.match(plain(f.at(at, { trying: 0 }).say.text), says);
    f.drop();
    assert.ok(Math.abs(f.walks(at) - side * f.reachs) < 1);
    assert.ok(Math.abs(f.walks(T.BOTH)) < 1e-9);
    f.at(1);
    assert.equal(f.left, 0);
  }
  // with the hand
  const f = film(),
    { at } = f.tries[0],
    s = f.at(at, { trying: 0 }),
    l = lens(s.cam, 1440, 900, f.free),
    [x, y] = l.see(0, f.personY, 50),
    e = (dx) => ({ clientX: x + dx, clientY: y });
  assert.ok(f.down(e(0), l, at));
  f.move(e(200), l);
  f.up(e(200), l);
  assert.equal(f.me.side, 1);
});

test('your turn: words are hung up and taken down by a touch, by a pull and by keys; the sentence says the product', () => {
  for (const size of sizes) {
    const f = film(...size),
      END = f.length;
    f.reset();
    wait(f, 5);
    const l = lens(f.at(END).cam, ...size, f.free),
      e = (i, dy = 0) => ((p) => ({ clientX: p[0], clientY: p[1] + dy }))(l.see(...f.place(i, f.hand.angle).at)),
      ratio = () => f.hanging.reduce((r, i) => (r * words[i][2]) / words[i][1], 1),
      level = () => assert.ok(Math.abs(Math.tan(f.hand.angle) - PULL * Math.log2(ratio())) < 1e-6);
    assert.equal(f.hanging.length, 3);
    level();
    const g = f.of('Government');
    assert.ok(f.down(e(g), l, END));
    f.up(e(g), l);
    wait(f, 7);
    assert.equal(f.hanging.length, 4);
    level();
    assert.equal(plain(f.tell()), `Together these 4 topics are ${(1 / ratio()).toFixed(1)} times as typical of people who answer hate. A hint, never a verdict.`);
    // pulled down from the beam
    const law = f.of('Law'),
      from = e(law);
    assert.ok(f.down(from, l, END));
    f.move({ clientX: from.clientX, clientY: from.clientY + 60 }, l);
    f.move({ clientX: from.clientX, clientY: size[1] - 200 }, l);
    f.up({}, l);
    wait(f, 7);
    assert.ok(!f.hanging.includes(law));
    level();
    for (const i of f.hanging) f.turn(i);
    wait(f, 7);
    assert.equal(f.hand.angle, 0);
    assert.equal(plain(f.tell()), 'No topic hangs there. So the beam says nothing.');
    f.hand.pick = f.of('Swearing');
    f.press();
    assert.equal(plain(f.tell()), 'People who post hate write 1.6 times as often about swear words. One topic is only a weak hint.');
    assert.ok(f.key({ key: 'ArrowDown' }, END));
    assert.match(f.aloud(), /^[A-Z][a-z ]+: (on|not on) the beam\. /);
    // back in the film nothing of it is left
    f.tick(0.01, 3);
    assert.equal(f.hanging.length, 3);
  }
});

test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(film(), w, h);
    assert.equal(m.sentences.length, 12);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length === 4 && m.still > 0.4, JSON.stringify(m.camera));
  }
});
test('short sentences, and the question first', () => {
  sentences(film());
  titled(film(), 48);
});
test('the same picture at the same time, forwards, backwards and in a new film', () => pure(film, (s) => [s.cam, s.cards.map(seen), s.words, s.folk.all, s.folk.rods, s.say]));
test('the camera is calm', () => calm(film()));
