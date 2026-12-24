// The film of the birds: what it says is what was measured, what is shown is what was measured, and it is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { read, root } from './files.mjs';
import { pure, seen, sentences, smooth, titled } from './film-checks.mjs';
import { Birds, HEART, judged, LINE, N, nearest, percent, SIZES, T, viewAt, VIEWS } from '../modules/birds-film.mjs';
import { TOLD } from '../modules/learn.mjs';
import { flip, lens, travel, camera } from '../modules/stage.mjs';
import { flight, FAR } from '../modules/film.mjs';
import { motion } from '../scripts/motion.mjs';
const D = JSON.parse(read('data/memory/memory.json')),
  lesson = new Uint8Array(readFileSync(new URL('data/memory/lesson.bin', root))),
  W = JSON.parse(read('data/memory/trainings.json')),
  film = () => new Birds(D, lesson, W),
  DESK = 2 * N + 4, // where the photo and its two prints lie in the list of cards
  plain = (s) => s.replace(/<br>/g, ' '),
  close = (a, b, e = 1e-6) => Math.abs(a - b) < e,
  right = (s) => [...s.right].filter((c) => c === '1').length,
  said = (f, t) => plain(f.at(t).say.text),
  count = (f, t) => f.at(t).words.filter((w) => /right$/.test(w.s) && w.alpha > 0.9).map((w) => w.s),
  settle = (f) => {
    for (let k = 0; k < 600 && f.tick(1 / 60, f.length); k++);
  };

test('the numbers in the sentences are counted from the data', () => {
  const f = film(),
    [first, last, often, views, hurt] = [D.once[0], D.once.at(-1), D.often, D.oftenViews, D.onceViews].map(right);
  assert.deepEqual([first, last, often, views, hurt], [66, 33, 20, 35, 26]);
  assert.deepEqual([D.birds[0], D.birds.at(-1)], [20, 200]);
  for (const [t, n, words] of [
    [T.RUN, first, 'It cannot store every old photo. It keeps a few and practises them.'],
    [T.RAIL, last, 'New birds change the same memory. Why does it forget birds it still practises?'],
    [T.DOWN, often, 'Now the kept photos are perfect. But other photos of these birds got even worse.'],
    [T.LESS, views, `With a new cut each time, ${views} others are right instead of ${often}.`],
    [T.RULE, hurt, 'But too early, new cuts only confuse it.'],
    [T.FAR, often, 'The gap between the two sheets tells us: small, leave the photo; wide, cut it differently.'],
  ]) {
    assert.equal(said(f, t - 0.01), words);
    assert.deepEqual(count(f, t - 0.01), [`${n} of ${N} right`]);
  }
  assert.equal(said(f, T.RIGHT + 1), 'In 226 of 266 trainings, the gap told us rightly if new cuts help.');
  // what the counts are compared with
  const beside = (t) => f.at(t).words.filter((w) => /names|same photos/.test(w.s) && w.alpha > 0.9).map((w) => w.s);
  assert.deepEqual([T.RUN, T.RAIL, T.LESS, T.RULE].map((t) => beside(t - 0.01)[0]), ['20 names to choose from', '200 names to choose from', `${often} with the same photos`, `${last} with the same photos`]);
  // "perfect", "by heart", "it makes mistakes again", "the gap" before and past the line
  assert.ok(D.often.old.filter((p) => p >= HEART).length > 0.85 * N && D.often.old[N - 1] > 0.995 && D.moved[N - 1] < 0.01);
  assert.ok(D.gap[0] < LINE && D.gap[1] > LINE);
  // the wrong name: before its first lesson the bird is not known, at the end of it it is
  assert.ok(D.first[0] < 0.01 && D.first[3] > 0.9);
  sentences(f);
});

test('the names on the phone: right, then wrong and red, then right again after the photo was learned', () => {
  const f = film(),
    names = (t) => f.at(t).words.filter((w) => /Swallow$/.test(w.s) && w.alpha > 0.9).map((w) => [w.s, w.colour ?? 'ink']);
  assert.deepEqual(names(T.NEXT - 0.2), [['Tree Swallow', 'ink']]);
  assert.deepEqual(names(T.LEARN), [['Cliff Swallow', 'red']]);
  assert.deepEqual(names(T.GONE - 0.2), [['Tree Swallow', 'ink']]);
  const ink = (t) => f.at(t).cards.get(N - 1, 'ink');
  assert.ok(close(ink(T.NEXT), 1) && close(ink(T.GONE - 0.01), D.first[3], 1e-3) && ink(T.LEARN) < 0.1);
});

test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(film(), w, h);
    assert.equal(m.sentences.length, 12);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length <= 5 && m.together < 0.1, `${JSON.stringify(m.camera)} ${m.together}`);
  }
});

test('print strength at rest is exactly the measured sureness, and red exactly what is missing', () => {
  const f = film();
  for (const [t, s] of [[T.RUN, D.once[0]], [T.RAIL, D.once.at(-1)], [T.DOWN, D.often], [T.LESS, D.oftenViews], [T.RULE, D.onceViews], [T.FAR, D.often]]) {
    const { cards } = f.at(t - 0.01);
    for (let k = 0; k < N; k++) {
      assert.ok(close(cards.get(k, 'ink'), s.old[k]) && close(cards.get(N + k, 'ink'), s.new[k]), `${t} ${k}`);
      assert.equal(cards.get(k, 'rough') + cards.get(N + k, 'rough') + cards.get(k, 'cut'), 0);
      assert.equal(cards.get(N + k, 'red'), 0); // what is never practised teaches nothing
      assert.equal(cards.get(k, 'red'), 1);
    }
  }
});

test('three prints alone: the kept photo is known by heart until it is cut differently, the other photo of its bird goes and comes back as measured', () => {
  const KEPT = 2 * N + 10,
    [had, lost, won] = [D.once[0], D.often, D.oftenViews].map((o) => o.new[N - 2]),
    f = film();
  for (const size of [[1440, 900], [390, 844]]) {
    f.frame(...size);
    const see = (t) => ((c) => [KEPT, KEPT + 1, 2 * N].map((i) => c.get(i, 'ink')))(f.at(t).cards),
      sure = (t) => f.at(t).words.filter((w) => /sure$/.test(w.s) && w.alpha > 0.9).map((w) => w.s);
    let [kept, other, met] = see(T.PUSH - 0.01);
    assert.ok(close(kept, D.often.old[N - 1]) && close(other, had) && close(met, D.meet[0][1]) && met < 0.01);
    assert.deepEqual(sure(T.PUSH - 0.2), ['over 99% sure', `${percent(had)} sure`, 'under 1% sure']);
    [kept, other] = see(T.ASK);
    assert.ok(close(kept, D.often.old[N - 1]) && close(other, lost, 0.02) && lost < 0.01);
    [kept, other] = see(T.UP - 0.01);
    assert.ok(close(kept, D.moved[N - 1]) && close(other, won, 1e-3));
    assert.deepEqual(sure(T.UP - 0.2), ['under 1% sure', `${percent(won)} sure`, 'under 1% sure']);
    // no print and no word leaves the picture
    const s = f.at(T.UP - 0.01),
      l = lens(s.cam, ...size, f.free);
    for (const w of s.words) {
      const [x] = l.see(w.x, w.y),
        wide = 0.26 * w.s.length * w.size * s.cam.zoom;
      assert.ok(x - wide > 0 && x + wide < size[0], w.s);
    }
  }
});

test('the sheets lie as far apart as the gap, and the ruler reaches from one to the other', () => {
  for (const size of [[1440, 900], [390, 844]]) {
    const f = film();
    f.frame(...size);
    const far = (t) => {
        const { cards } = f.at(t),
          a = f.tall ? 'y' : 'x';
        return cards.get(N, a) - cards.get(0, a) - (f.tall ? f.sh : f.sw);
      },
      wide = far(T.DOWN - 0.01),
      small = far(T.WIDE - 0.01),
      own = f.spot(1, 0, 0)[+f.tall] - f.spot(0, 0, 0)[+f.tall] - (f.tall ? f.sh : f.sw); // no card lies exactly in its row
    assert.ok(close((wide - own) / (small - own), D.gap[1] / D.gap[0], 1e-3));
    const s = f.at(T.FAR - 0.01),
      [line] = s.strips.at(-1).s;
    // its ends are 7 pixels from the sheets
    assert.ok(close((line.len + 14 / f.z) / f.unit, D.gap[1], 1e-6));
    assert.ok(s.words.some((w) => w.s === 'wide gap' && w.alpha > 0.9));
  }
});

test('before it is asked, every print is the photo itself', () => {
  const { cards } = film().at(T.ASKED - 0.05);
  assert.ok(Array.from({ length: 2 * N }, (_, i) => i).every((i) => !cards.get(i, 'alpha') || i === N - 1 || cards.get(i, 'ink') === 1));
});

test('266 other trainings: two sheets each, as far apart as the gap, red where it was wrong, all in the picture', () => {
  assert.deepEqual([W.gap.length, W.gain.length], [266, 266]);
  const helped = (past) => W.gain.filter((v, i) => W.gap[i] > LINE === past && v >= 0).length,
    far = W.gap.filter((g) => g > LINE).length;
  assert.deepEqual([far, helped(true), 266 - far, 266 - far - helped(false)], [201, 177, 65, 49]);
  assert.equal(judged(W).filter(Boolean).length, 226);
  assert.equal(W.gain.filter((v) => v >= 0).length, 193); // always changing the view: 73 in 100
  const gaps = [...W.gap].sort((a, b) => a - b);
  for (const [w, h] of [[1440, 900], [1366, 640], [390, 844]]) {
    const f = film(),
      free = f.frame(w, h),
      s = f.at(T.END - 0.01),
      l = lens(s.cam, w, h, free),
      all = Array.from({ length: 266 }, (_, i) => [0, 1].map((k) => s.cards.read(2 * N + 12 + 2 * i + k)));
    assert.equal(all.filter(([a, b]) => !a.wash && !b.wash).length, 226);
    all.forEach(([a, b], i) => {
      assert.ok(close((f.tall ? b.y - a.y - a.h : b.x - a.x - a.w) / f.unit, gaps[i], 0.02));
      for (const o of [a, b]) {
        const [X, Y] = l.see(o.x - o.w / 2, o.y - o.h / 2),
          [X1, Y1] = l.see(o.x + o.w / 2, o.y + o.h / 2);
        assert.ok(o.alpha === 1 && X > free[0] - 1 && X1 < free[0] + free[2] + 1 && Y > free[1] && Y1 < free[1] + free[3], `${w} ${X} ${Y}`);
      }
      const next = all[i + 1]?.[0]; // no two lie on each other
      if (next) assert.ok(next.x - next.w / 2 > b.x + b.w / 2 || next.y - next.h / 2 > b.y + b.h / 2);
    });
    for (const [text, colour] of [['the gap was right: 226', 'ink'], ['wrong: 40', 'red']]) assert.ok(s.words.some((o) => o.s === text && (o.colour ?? 'ink') === colour && o.alpha === 1), text);
    // no word leaves the window
    for (const o of s.words) {
      const [a, y] = l.see(o.x, o.y),
        wide = 0.52 * o.s.length * o.size * s.cam.zoom;
      assert.ok(a - wide * (o.align ?? 0) > 0 && a + wide * (1 - (o.align ?? 0)) < w && y > 60, `${w} ${o.s}`);
    }
  }
});

test('the same picture at the same time, forwards, backwards and in a new film', () => pure(film, (s) => [s.cam, seen(s.cards), s.words, s.strips, s.say, s.phone, s.ripples]));

test('the try: the hand pulls, the prints are the measured ones at both ends, and the film goes on from there', () => {
  for (const size of [[1440, 900], [390, 844]]) {
    const f = film(),
      free = f.frame(...size),
      now = { trying: 0 },
      l = lens(f.at(T.TRY, now).cam, ...size, free),
      e = (u) => {
        const [clientX, clientY] = l.see(f.rail.a + u * (f.rail.b - f.rail.a), f.rail.y);
        return { clientX, clientY };
      };
    assert.match(f.at(T.TRY, now).say.text, /Pull the blue handle/);
    assert.ok(!f.down({ ...e(0), clientY: e(0).clientY + 60 }, l, T.TRY));
    const [a, b] = [e(0), e(1)];
    assert.ok(f.down(a, l, T.TRY));
    f.move({ ...a, clientX: a.clientX + 0.6 * (b.clientX - a.clientX) }, l);
    f.at(T.TRY, now);
    f.up();
    for (let k = 0; k < 400 && !f.tries[0].done(); k++) f.tick(1 / 60, T.TRY);
    assert.ok(f.tries[0].done() && f.u === 1);
    const s = f.at(T.TRY, now);
    for (let k = 0; k < N; k++) assert.ok(close(s.cards.get(k, 'ink'), D.often.old[k]) && close(s.cards.get(N + k, 'ink'), D.often.new[k]));
    assert.match(s.say.text, /perfect now/);
    const look = [...s.cards.data];
    f.drop();
    assert.ok([...f.at(T.TRY).cards.data].every((v, i) => close(v, look[i], 1e-4)));
    // and without a hand the film pulls by itself
    assert.ok(f.key({ key: 'ArrowRight' }, T.TRY) !== true);
  }
});

test('your turn: every measured view of the frame after every number of looks, and nothing in between', () => {
  const f = film(),
    at = (n, v) => lesson[n * VIEWS + v] / 255;
  assert.equal(lesson.length, TOLD.length * VIEWS);
  assert.deepEqual(nearest({ z: 0.925, x: 0.49, y: 0.95 }), { s: 2, row: 8, col: 4 });
  f.at(f.length);
  const heard = new Set();
  for (const n of [0, 3, 7, TOLD.length - 1])
    SIZES.forEach((z, s) => {
      for (const [row, col] of [[0, 0], [4, 4], [2, 7]]) {
        f.hand.at = n;
        f.place({ z: z + 0.004, x: (col + 0.3) / 8, y: (row - 0.3) / 8 });
        settle(f);
        const { cards, words, say } = f.at(f.length),
          p = [at(n, 0), at(n, viewAt(s, row, col))];
        assert.equal(f.hand.z, z);
        assert.equal(cards.get(DESK, 'ink'), 1);
        p.forEach((v, k) => assert.ok(close(cards.get(DESK + 1 + k, 'ink'), v) && cards.get(DESK + 1 + k, 'red') === 1 && !cards.get(DESK + 1 + k, 'rough'), `${n} ${z} ${row} ${col}`));
        assert.deepEqual(words.map((w) => w.s).filter((w) => /sure$/.test(w)), p.map((v) => `${percent(v)} sure`));
        const m = say.text;
        heard.add(m);
        assert.equal(/never seen/.test(m), !TOLD[n]);
        assert.equal(/photo itself still teaches/.test(m), TOLD[n] > 0 && p[0] < HEART);
        assert.equal(/teaches almost nothing/.test(m), TOLD[n] > 0 && p[0] >= HEART && p[1] >= HEART);
        assert.ok(m.split('<br>').every((l) => l.split(' ').length <= 9) && f.tell().startsWith(plain(m)));
      }
    });
  assert.ok(heard.size >= 5, [...heard].join('|'));
});

test('the desk: nothing of it is seen from the tests, and its words come with it', () => {
  for (const [w, h] of [[1440, 900], [390, 844], [1366, 640], [2560, 1080]]) {
    const f = film(),
      free = f.frame(w, h);
    assert.ok(f.at(f.length, { idle: 0 }).words.every((o) => !o.alpha));
    const l = lens(f.at(f.length, { idle: 0 }).cam, w, h, free),
      d = f.desk();
    assert.ok(l.see(d.photo.x, d.photo.y - d.photo.h / 2)[1] > h - 130, `${w}`);
    assert.match(f.at(f.length).say.text, /^Move the frame/);
  }
});

test('the frame follows the hand: moved inside, pulled at a corner, never out of the photo; the handle too', () => {
  const f = film(),
    l = lens(f.at(f.length).cam, 1440, 900, f.frame(1440, 900)),
    d = f.desk(),
    p = d.photo,
    pt = (x, y) => (([clientX, clientY]) => ({ clientX, clientY }))(l.see(x, y)),
    at = (u, v) => pt(p.x + (u - 0.5) * p.w * p.pw, p.y + (v - 0.5) * p.h * p.ph),
    drag = (a, b) => {
      assert.ok(f.down(a, l, f.length));
      f.move(b, l);
      f.up();
    };
  drag(at(0.5, 0.5), at(0.1, 0.1));
  assert.deepEqual([f.hand.x, f.hand.y, f.hand.now], [0, 0, { s: 3, row: 0, col: 0 }]);
  drag(at(0.9, 0.9), at(0.7, 0.7));
  assert.equal(f.hand.now.s, 6);
  drag(at(0.7, 0.7), at(0.2, 0.2));
  assert.equal(f.hand.z, SIZES.at(-1));
  drag(at(0.6, 0.6), at(1.3, 1.3));
  assert.equal(f.hand.now.s, 0);
  drag(pt(d.rail.b, d.rail.y), pt(d.rail.a - 50, d.rail.y));
  assert.equal(f.looks, 0);
});

test('thrown, the frame goes on, is slowed by friction and stops on a measured place inside the photo', () => {
  const f = film(),
    l = lens(f.at(f.length).cam, 1440, 900, f.frame(1440, 900)),
    p = f.desk().photo,
    e = (u, v, timeStamp) => (([clientX, clientY]) => ({ clientX, clientY, timeStamp }))(l.see(p.x + (u - 0.5) * p.w * p.pw, p.y + (v - 0.5) * p.h * p.ph));
  f.place({ z: SIZES[5], x: 0.1, y: 0.5 });
  settle(f);
  f.down(e(0.5, 0.5, 1000), l, f.length);
  for (let k = 1; k <= 5; k++) f.move(e(0.5 + 0.012 * k, 0.5, 1000 + 16 * k), l);
  const x = f.hand.x,
    way = [];
  f.up(e(0.56, 0.5, 1080));
  for (let k = 0; k < 300 && f.tick(1 / 60, f.length); k++) way.push(f.hand.x);
  assert.ok(way.length < 120 && way.at(-1) > x + 0.05 && way.at(-1) <= 1);
  assert.ok(Math.abs(way.at(-1) * 8 - Math.round(way.at(-1) * 8)) < 1e-9);
  const step = way.map((v, i) => v - (i ? way[i - 1] : x));
  assert.ok(step[0] > step[Math.floor(step.length / 2)]);
});

test('the camera has no corner in its speed, also on the way to the desk', () => {
  for (const size of [[1440, 900], [390, 844]]) {
    const f = film();
    smooth({ frame: (...a) => f.frame(...a), length: f.length + 3, at: (t) => f.at(t, { idle: t - f.length }) }, size);
  }
});

test('no jump: between two frames nothing goes further than it can', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const f = film(),
      free = f.frame(w, h);
    let old = null;
    for (let t = 0; t <= f.length + 3; t += 1 / 30) {
      const c = f.at(t, { idle: t - f.length }).cam;
      if (old) assert.ok(Math.abs(Math.log(c.zoom / old.zoom)) < 0.09 && Math.abs(c.yaw - old.yaw) < 1.5, `${w} ${t}`);
      const [x, y] = lens(c, w, h, free).see(c.x, c.y, c.z);
      assert.ok(Math.abs(x - free[0] - free[2] / 2) < 1e-6 && Math.abs(y - free[1] - free[3] / 2) < 1e-6);
      old = c;
    }
  }
});

test('the room: straight from above one unit is one pixel, touch undoes see, and a turned card stays above the floor', () => {
  const l = lens({ x: 10, y: 20 }, 1000, 800);
  assert.deepEqual(l.see(110, 20).map((v) => Math.round(v * 1e6) / 1e6), [600, 400, 1]);
  const m = lens({ zoom: 3, pitch: 40, yaw: 20 }, 1000, 800),
    [px, py] = m.see(12, -7);
  const [x, y] = m.touch(px, py);
  assert.ok(Math.hypot(x - 12, y + 7) < 1e-6);
  for (let u = 0; u <= 1; u += 0.05) assert.ok(flip(u, 88).z + 1e-9 >= 44 * Math.abs(Math.sin(flip(u, 88).turn)));
  assert.equal(travel(camera({ zoom: 1 }), camera({ zoom: 4 }), 0.5).zoom, 2);
});

test('the question stands first: the words of the film come after it, and nothing moves while the camera arrives', () => titled(film(), 48));

test('from one film to the next: one steady way over the empty floor', () => {
  const a = { x: 40, y: -90, zoom: 0.8, blur: 30 },
    b = { x: 12, y: 300, zoom: 7, pitch: 48, yaw: 18, blur: 60, focus: [12, 290, 0] },
    way = Array.from({ length: 169 }, (_, i) => flight(a, b, i / 168, FAR)),
    place = way.map((c, i) => [c.x + (i / 168 >= 0.47 ? FAR : 0), c.y, Math.log(c.zoom), c.pitch]);
  for (const k of ['x', 'y', 'zoom', 'pitch', 'yaw']) {
    assert.ok(Math.abs(way[0][k] - camera(a)[k]) < 1e-9, k);
    assert.ok(Math.abs(way.at(-1)[k] - b[k]) < 1e-9, k);
  }
  for (let i = 1; i < way.length; i++) {
    assert.ok(Math.abs(place[i][0] - place[i - 1][0]) * way[i].zoom < 144, String(i)); // a tenth of the window in a sixtieth of a second at most
    assert.ok(Math.abs(place[i][2] - place[i - 1][2]) < 0.09 && Math.abs(place[i][3] - place[i - 1][3]) < 1.5, String(i));
  }
});
