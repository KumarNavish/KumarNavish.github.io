// The film of the note: every strip is as long as its chance, the two AIs are the two ends of what fits the note, and what the lines say is true.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { Gap, V } from '../modules/gap.mjs';
import { K } from '../modules/maths.mjs';
import { TITLE } from '../modules/film.mjs';
import { lens } from '../modules/stage.mjs';
import { CAREFUL, DARING, HIDDEN, L, Notes, PICKS, T, exact, hundred } from '../modules/notes-film.mjs';
import { lines, plain, pure, steady } from './steady.mjs';
import { motion } from '../scripts/motion.mjs';

const gaps = JSON.parse(read('data/distillation.json')).map((d) => new Gap(d)),
  first = gaps.findIndex((g) => g.s === 'She called her mother every'),
  film = () => new Notes(gaps, first),
  near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`),
  settings = [1, 1.1, 1.2, 1.35, 1.5, 1.7, 1.9, 2],
  said = (f, t, now) => plain(f.at(t, now).say.text).replace(/<br>/g, ' '),
  words = (s) => s.strips.flatMap((g) => g.w ?? []).filter((w) => (w.alpha ?? 1) > 0.9).map((w) => w.s),
  /** How long the red strips of each row are together, as a share of the row; the rows by where they lie. */
  reds = (s) => {
    const rows = new Map();
    for (const o of s.strips.flatMap((g) => g.s)) if (o.colour === 'red' && o.touch === undefined && o.spin === 0) {
      const y = Math.round(o.y);
      rows.set(y, (rows.get(y) ?? 0) + o.len / L);
    }
    return [...rows].sort((a, b) => a[0] - b[0]).map((r) => r[1]);
  };

test('the four words and the 67 are real, and the strips are a whole row', () => {
  const f = film();
  assert.deepEqual(f.gap.w.slice(0, 4), ['week', 'Sunday', 'day', 'month']);
  assert.equal(HIDDEN, V - K);
  assert.equal(HIDDEN, 151932);
  near(f.note.p.reduce((a, v) => a + v, f.note.m), 1);
  assert.equal(hundred(f.note.m), '67');
  // all that is laid out in the beginning: 48 words and the rest, L long together but for the cracks
  const s = f.at(T.WORD + 0.5).strips.flatMap((g) => g.s).filter((o) => o.wid === f.H);
  assert.equal(s.length, 49);
  s.forEach((o, i) => assert.ok(o.len <= f.all[i] * L && o.len > 0.89 * f.all[i] * L));
});

test('the two large chatbots leave the same note and are the two ends of what fits it, at every setting', () => {
  const { note, ends } = film();
  for (const size of ends) near(note.at(DARING, size).red, note.m);
  for (const T of settings) {
    const [lo, hi] = note.allows(T),
      [few, many] = ends.map((s) => note.at(T, s));
    near(few.red, hi);
    near(many.red, lo);
    for (const o of [few, many]) near(o.four.reduce((a, v) => a + v, 0) + o.n * o.piece + o.last, 1);
    // whatever number of words shares the red strip, it lies between
    for (let v = 0; v <= 1; v += 0.05) {
      const { red } = note.at(T, note.size(v));
      assert.ok(red > lo - 1e-9 && red < hi + 1e-9, `${T} ${v}`);
    }
  }
  assert.deepEqual(ends.map((s) => note.at(DARING, s).words), [11, HIDDEN]);
  assert.equal(note.at(DARING, ends[0]).n, 10);
  assert.deepEqual(ends.map((s) => hundred(note.at(CAREFUL, s).red)), ['61', 'under 1']);
  // the two numbers of each note say among how many words the rest is shared
  const [few, many] = ends.map((s) => note.among(note.at(CAREFUL, s).red));
  assert.equal(Math.round(few), 10);
  near(many, HIDDEN, 1);
  assert.deepEqual(ends.map((s) => exact(note.at(CAREFUL, s).red)), ['61', '0.01']);
});

test('careful is every chance times itself, and then one whole row again', () => {
  const { note, ends } = film(),
    { four, piece } = note.at(CAREFUL, ends[0]),
    sum = note.p.reduce((s, v) => s + v * v, 0) + 10 * note.h ** 2 + (note.m - 10 * note.h) ** 2;
  four.forEach((v, i) => near(v, note.p[i] ** 2 / sum));
  near(piece, note.h ** 2 / sum);
});

test('a second number holds the red strip: what is left open is exactly what the bounds say, and nothing at both settings of the note', () => {
  const { note } = film();
  for (const v of [0.02, 0.21, 0.5, 0.8]) {
    const second = note.at(CAREFUL, note.size(v)).red,
      squares = (second / (1 - second)) * note.p.reduce((s, x) => s + x * x, 0);
    for (const T of settings) {
      const [lo, hi] = note.allows(T, second),
        one = note.allows(T),
        same = note.at(T, note.size(v)).red;
      assert.ok(lo > one[0] - 1e-9 && hi < one[1] + 1e-9 && same > lo - 1e-6 && same < hi + 1e-6);
      for (let w = 0; w <= 1; w += 0.1) {
        const o = note.mixed(T, second, w);
        assert.ok(o.red > lo - 1e-6 && o.red < hi + 1e-6, `${v} ${T} ${w}: ${lo} ${o.red} ${hi}`);
        near(o.four.reduce((a, x) => a + x, 0) + o.red, 1);
        near(o.n * o.piece + o.last + o.hairs, o.red);
        if (T === CAREFUL) near(o.red, second, 1e-6);
        if (T === DARING) near(o.red, note.m, 1e-9);
      }
      // pulled as far as it goes, the hand comes nearly to the other end
      if (T === 1.5 && v < 0.6) assert.ok(note.mixed(T, second, 1).red < lo + 0.12 * (hi - lo) + 0.01);
    }
    assert.ok(squares > 0);
  }
});

test('the 160: the truth lies inside every zone, and the second number shrinks 69 in 100 to 15', () => {
  const f = film();
  assert.equal(f.lines160.length, 160);
  for (const o of f.lines160) for (const [lo, hi] of [o.one, o.two]) assert.ok(lo <= o.true + 1e-5 && o.true <= hi + 1e-5);
  near(f.open[0], 0.6923, 1e-3);
  near(f.open[1], 0.1453, 1e-3);
  assert.match(said(f, T.CLOSED + 1), /^In 160 real sentences, what must be guessed shrinks from 69 to 15 in 100\.$/);
  assert.ok(words(f.at(T.ZIP - 0.1)).includes('on average 69 in 100 to guess') && words(f.at(T.CLOSED + 1)).includes('on average 15 in 100 to guess'));
  const F = f.field,
    bottom = F.tops[0] + F.high,
    see = (t, colour) => f.at(t).strips.flatMap((g) => g.s).filter((o) => o.colour === colour).map((o) => [(bottom - o.y) / F.high, o.len / F.high]);
  // each zone goes from the least to the most that fits the note, and the red mark in it is the truth
  for (const [t, k] of [[T.ZIP, 'one'], [T.CLOSED, 'two']]) {
    const zones = see(t, 'blue');
    assert.equal(zones.length, 160);
    zones.forEach(([from, len], i) => (near(from, f.lines160[i][k][0]), near(len, f.lines160[i][k][1] - f.lines160[i][k][0])));
    see(t, 'red').forEach(([from, len], i) => near(from + len / 2, f.lines160[i].true));
  }
  assert.ok(f.lines160.every((o, i) => !i || o.true >= f.lines160[i - 1].true));
  // the zone from the phone is the one of its sentence
  near(f.lines160[f.mine160].true, gaps[first].rest(1.2));
});

test('what is seen is what is said', () => {
  const f = film(),
    [few, many] = f.ends.map((s) => f.note.at(CAREFUL, s).red);
  let s = f.at(T.SAME + 0.6);
  assert.deepEqual(words(s).filter((w) => /in 100/.test(w)), Array(2).fill('the rest: 67 in 100'));
  reds(s).forEach((v) => near(v, f.note.m, 2e-3));
  s = f.at(T.WHICH + 0.5);
  assert.deepEqual(words(s).filter((w) => /in 100/.test(w)), ['the rest: 61 in 100', 'the rest: under 1 in 100']);
  reds(s).forEach((v, i) => near(v, [few, many][i], 2e-3));
  // on the phone: the note, and what must be guessed from it at careful
  const zone = (t) => {
      const { gauge: g } = f.large,
        o = f.at(t).strips.flatMap((q) => q.s).find((o) => o.colour === 'blue');
      return o && [(g.y - o.y) / g.high, (g.y - o.y + o.len) / g.high];
    },
    [lo, hi] = f.note.allows(CAREFUL),
    said1 = said(f, T.GUESS + 0.5);
  zone(T.GUESS + 0.5).forEach((v, i) => near(v, [lo, hi][i]));
  assert.deepEqual(words(f.at(T.GUESS + 0.5)).filter((w) => /^\d+$/.test(w)), ['12', '8', '7', '7', '67', '61', '0']);
  assert.match(said1, /So it must guess: 0 to 61\.$/);
  // with the second number nothing is left to guess there
  assert.equal(zone(T.SECOND + 0.5), undefined);
  assert.deepEqual(f.note.allows(CAREFUL, f.zones[1]).map(hundred), ['17', '17']);
  assert.deepEqual(words(f.at(T.SECOND + 0.5)).filter((w) => /^\d+$/.test(w)), ['12', '8', '7', '7', '67', '17', '17']);
  assert.match(said(f, T.WORD + 0.5), /“week” comes 12 times in 100\.$/);
  assert.ok(f.asked > T.GETS + 1.2 && f.asked < T.SAME);
  assert.deepEqual(f.chapters.map((c) => c.name), ['What it does', 'The problem', 'Try it', 'Why', 'The idea', 'The test', 'Your turn']);
  lines(f);
});

test('careful is picking twice: two picks that agree have the chances of the careful setting; and what is seen of the picks', () => {
  const f = film();
  for (const size of f.ends) {
    const d = f.note.at(DARING, size),
      twice = [...d.four.map((v) => v * v), d.n * d.piece ** 2 + d.last ** 2],
      sum = twice.reduce((a, v) => a + v, 0),
      c = f.note.at(CAREFUL, size);
    [...c.four, c.red].forEach((v, i) => near(v, twice[i] / sum));
  }
  // 40 second picks fall on the same places in both rows; three lie on the marked piece, none on the crumb
  const s = f.at(T.CRUMB + 0.5),
    stones = s.strips.flatMap((g) => g.s).filter((o) => o.ends === 1),
    ink = stones.filter((o) => o.colour === 'ink'),
    white = stones.filter((o) => o.colour === 'white');
  assert.deepEqual([stones.length, ink.length, white.length], [2 * PICKS + 2, 2 * PICKS - 3, 5]);
  const [up, down] = [0, 1].map((r) => stones.filter((o) => Math.abs(o.y - f.rows[r]) < f.H / 2).map((o) => Math.round(o.x + o.len / 2)));
  assert.deepEqual(up, down);
  const mark = s.strips.flatMap((g) => g.s).filter((o) => o.colour === 'blue'),
    on = (o, m) => o.x + o.len / 2 > m.x && o.x + o.len / 2 < m.x + m.len;
  assert.equal(mark.length, 2);
  assert.equal(white.filter((o) => on(o, mark[0])).length, 5); // the first pick in both rows, and the three above
  assert.ok(!ink.some((o) => on(o, mark[0]) && Math.abs(o.y - f.rows[0]) < f.H / 2) && !ink.some((o) => on(o, mark[1])));
  assert.ok(words(s).includes('3 of 40 hit it again') && words(s).includes('none hits it again'));
});

test('the same forwards and backwards, a steady camera, and the question alone at the start', () => {
  pure(film, (f, t) => JSON.stringify(f.at(t)));
  steady(film(), 'note');
  const f = film(),
    door = JSON.stringify(f.door),
    start = JSON.stringify(f.at(0).strips);
  assert.ok(f.lines[0][0] >= TITLE && f.length <= 48);
  assert.equal(JSON.stringify(f.at(1.3).strips), start);
  assert.equal(JSON.stringify(f.door), door);
  f.chapters.slice(0, -1).forEach((c) => assert.ok(f.at(c.still).say?.alpha > 0.9, c.name));
});

test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [1366, 640], [390, 844]]) {
    const m = motion(film(), w, h);
    assert.equal(m.sentences.length, 14);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length <= 7 && m.still > 0.4, JSON.stringify(m.camera));
  }
});

test('words stay on their strips and in the window', () => {
  const f = film();
  for (const [w, h] of [[1440, 900], [1366, 640], [390, 844]]) {
    const free = f.frame(w, h);
    for (const t of [T.WORD + 1, T.GETS + 1, T.SAME + 0.6, T.WHICH + 1, T.LIKE + 1, T.CRUMB + 1, T.GUESS + 1, T.SECOND + 1, T.ZIP - 0.1, T.CLOSED + 1, T.END]) {
      const s = f.at(t, { idle: 9 }),
        l = lens(s.cam, w, h, free);
      for (const o of s.strips.flatMap((g) => g.w ?? []).filter((o) => (o.alpha ?? 1) > 0.02 && !(t < T.MODES && /^(daring|careful)$/.test(o.s)))) { // the dial is still on its way then
        const wide = f.wide(o.s) * o.size,
          a = l.see(o.x - (o.align ?? 0) * wide, o.y),
          z = l.see(o.x + (1 - (o.align ?? 0)) * wide, o.y - o.size);
        if (w > h && t > T.ZOOM && t < T.LEAVE && o.x < f.note.p.reduce((a, v) => a + v, 0) * L - L / 2) continue; // the four words are left behind then
        assert.ok(a[0] > 0 && z[0] < w + 6 && z[1] > 0 && a[1] < h, `${w} ${t} ${o.s} ${a} ${z}`);
        if (t > T.NEAR || !['Saturday', '4'].includes(o.s)) assert.ok(o.size * a[2] > (w < 700 ? 10 : 10.5), `${w} ${t} ${o.s}: ${o.size * a[2]} px`);
      }
    }
  }
});

const eye = { touch: (x, y) => [x, y] },
  at = (x, y, ms = 0) => ({ clientX: x, clientY: y, timeStamp: ms }),
  settle = (f, t) => {
    for (let k = 0; k < 400 && f.tick(1 / 60, t); k++);
  };

test('the try: the visitor turns both chatbots to careful, the numbers follow, and the film goes on from there', () => {
  const f = film(),
    { at: t, done } = f.tries[0],
    { dial } = f,
    x = (u) => dial.x + (u - 0.5) * dial.long;
  assert.ok(!f.down(at(x(0), dial.y), eye, t - 3) && !done());
  assert.match(said(f, t, { trying: 0, idle: 1 }), /^Turn the blue dial to careful\./);
  assert.equal(f.hover(at(x(0), dial.y), eye, t), 'ew-resize');
  assert.ok(f.down(at(x(0), dial.y), eye, t));
  for (const u of [0.2, 0.5, 0.8, 1]) {
    f.move(at(x(u), dial.y, 1000 * u), eye);
    f.tick(1 / 60, t);
    const [a, z] = f.ends.map((s) => hundred(f.note.at(Notes.setting(u), s).red));
    assert.equal(said(f, t, { trying: 0 }), `Now the rest is ${a} in 100 above, and ${z} in 100 below.`);
    reds(f.at(t, { trying: 0 })).forEach((v, i) => near(v, f.note.at(Notes.setting(u), f.ends[i]).red, 2e-3));
  }
  f.up(at(x(1), dial.y, 2000));
  assert.ok(!done());
  for (let k = 0; k < 60; k++) f.tick(1 / 60, t);
  assert.ok(done());
  // it stays at careful, and is let go where the film turns back
  f.drop(0);
  for (const s of [t + 0.1, t + 0.8, T.WHICH + 1]) {
    f.tick(1 / 60, s);
    assert.equal(f.turned(s), 1);
  }
  f.tick(1 / 60, T.HOME + 0.1);
  assert.deepEqual(JSON.stringify(f.at(T.LIKE)), JSON.stringify(film().at(T.LIKE)));
});

test('your turn: with one number the note never changes and the red strip goes from end to end; with two it hardly moves', () => {
  const f = film(),
    end = f.length,
    see = () => f.at(end, { idle: 9 }),
    Y = f.mine,
    many = Y.dial,
    pull = (d, from, to, ms = 0) => {
      const x = (u) => d.x + (u - 0.5) * d.long;
      assert.ok(f.down(at(x(from), d.y, ms), eye, end));
      f.move(at(x(to), d.y, ms + 300), eye);
      see();
    },
    note = () => words(see()).slice(0, 7);
  see();
  near(f.note.at(CAREFUL, f.note.size(f.real)).red, gaps[first].rest(1), 1e-3); // it starts as the AI is
  assert.match(plain(f.say()), /^Pull the blue knob\./);
  const was = note();
  assert.ok(was.includes('67') && was.includes('Add a second number'));
  for (const [u, i] of [[0, 1], [1, 0]]) {
    pull(many, f.hand.many.x, u);
    f.up(at(0, 0, 900));
    near(f.now.red, f.note.allows(1.5)[i]);
    assert.deepEqual(note(), was);
    // the sentence says what the hand has changed, and what not
    assert.equal(plain(f.say()), i ? 'Fewer words share the red strip, so it grows<br>to 65 in 100. The note is the same.' : 'More words share the red strip, so it shrinks<br>to 7 in 100. The note is the same.');
  }
  // two numbers
  f.hand.many.x = f.hand.many.to = f.real;
  see();
  assert.equal(f.hover(at(f.press.x, f.press.y), eye, end), 'pointer');
  assert.ok(f.tap(at(f.press.x - 5, f.press.y), eye, end) && f.hand.two);
  assert.equal(hundred(f.hand.second), '17');
  assert.equal(plain(f.say()), 'Now only 24 to 49 times in 100.<br>The second number holds the red strip.');
  pull(many, f.real, 1);
  assert.ok(f.hand.many.x === f.real && f.hand.many.give > 0.03);
  assert.equal(plain(f.say()), 'You pull, but the red strip hardly moves:<br>the second number holds it.');
  f.up(at(0, 0));
  settle(f, end);
  assert.equal(f.hand.many.give, 0);
  const [lo, hi] = f.now.allows;
  assert.deepEqual([lo, hi].map(hundred), ['24', '49']);
  pull(many, f.real, 0);
  assert.ok(f.now.red < hi && f.now.red > lo && f.now.red < lo + 0.15 * (hi - lo));
  f.up(at(0, 0));
  settle(f, end);
  see();
  assert.ok(f.tap(at(f.press.x, f.press.y), eye, end) && !f.hand.two);
  // the arrows do the same, and before the end nothing can be pulled
  assert.ok(f.key({ key: 'ArrowUp' }, end) && !f.key({ key: 'c' }, end) && !f.key({ key: 'ArrowUp' }, 5) && !f.down(at(many.x, many.y), eye, 5));
  settle(f, end);
  assert.equal(f.hand.many.x, f.hand.many.to);
  f.tick(1 / 60, 3);
  assert.ok(!f.touched);
});
