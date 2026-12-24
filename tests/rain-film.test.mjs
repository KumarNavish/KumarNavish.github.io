// The film of the forecasters: its numbers are those of the algorithm, of the theorem and of the weather, and it is the same forwards and backwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
import { AGAIN, EARLY, KEPT, Rain, START, STEPS, T, WEEKS, wetDays } from '../modules/rain-film.mjs';
import { back, FAR, HIGH, DEEP, place, S, SQUARE } from '../modules/ground.mjs';
import { THERE } from '../modules/published-maths.mjs';
import { lens } from '../modules/stage.mjs';
import { TITLE } from '../modules/film.mjs';
import { calm } from './calm.mjs';
import { seen, sentences, titled } from './film-checks.mjs';
import { motion } from '../scripts/motion.mjs';
const W = JSON.parse(read('data/weather.json')),
  STARTS = JSON.parse(read('data/natural-gradient/starts.json')),
  film = () => new Rain(W, STARTS),
  plain = (s) => s.replace(/<\/?b>/g, ''),
  number = (n) => n.toLocaleString('en-US'),
  said = (f, t) => plain(f.at(t).say.text),
  settle = (f, s = 8, t = f.length) => {
    for (let i = 0; i < 60 * s; i++) f.tick(1 / 60, t);
  };

test('the 14 days are those of the weather of Seattle, 13 to 26 April 2014', () => {
  const day = (Date.UTC(2014, 3, 13) - Date.parse(W.from)) / 864e5;
  assert.equal(wetDays(W).join(''), W.wet.slice(day, day + WEEKS));
  assert.equal(wetDays(W).filter(Boolean).length, 9);
});

test('the numbers of the sentences', () => {
  const f = film(),
    yes = (m, c) => f.z.filter((z) => m + c * z > 0).length,
    p = 1 / (1 + Math.exp(-(START[0] + START[1] * f.z[f.hero])));
  assert.equal(Math.round(100 * p), 90);
  assert.match(said(f, T.SAID + 1), /says 90%\.$/);
  const yesAt = (r, k) => yes(r.m.at(k), r.c.at(k));
  assert.deepEqual([yes(...START), yesAt(f.first, EARLY), yesAt(f.first, -1), yesAt(f.second, -1)], [40, 100, 130, 134]);
  assert.match(said(f, T.ALL + 1), /We ask 160 versions:<br>/);
  assert.match(said(f, T.LEARN + 1), /learn from the last<br>14 days,/);
  assert.match(said(f, T.STOP + 1), /^After 50 rounds, 100 say rain\.<br>How long must they learn at most\?$/);
  assert.match(said(f, T.SAME + 1), /^Almost the same: 134 say rain\./);
  // what stands on the table is what the windows say
  const table = (t) => f.at(t).words.filter((w) => /^\d+ say|^round/.test(w.s) && w.alpha > 0.9).map((w) => w.s);
  assert.deepEqual(table(T.LEARN + 1), ['120 say dry', '40 say rain']);
  assert.deepEqual(table(T.STOP + 1), ['60 say dry', '100 say rain', 'round 50']);
  assert.deepEqual(table(T.SAME + 1), ['26 say dry', '134 say rain', 'round 421']);
  assert.ok(f.at(T.LAST + 1).words.some((w) => w.s === '130 of 160 say rain' && w.alpha > 0.9));
  assert.equal(f.at(T.SAID + 1).words.filter((w) => w.s === '90%').length, f.z.filter((z) => Math.round(100 / (1 + Math.exp(-START[0] - START[1] * z))) === 90).length);
  assert.ok(f.asked > T.STOP && f.asked < T.TRY);
  // the promise, and the round in which the real run is there
  assert.deepEqual([f.first.rounds, f.first.took], [4817, 220]);
  assert.match(said(f, T.SHARE + 1), /from here, at most 4,817 rounds\.$/);
  assert.match(said(f, T.NEEDED + 1), /^It needed 220\./);
  assert.deepEqual(f.at(T.NEEDED + 1).words.map((w) => w.s), ['the ball: 220 rounds', 'our promise: 4,817 rounds']);
  sentences(f);
  titled(f, 48);
  assert.ok(f.lines[0][0] >= TITLE);
});

test('both starts lead to the same forecasts, and the ball in the film is never above the promised line', () => {
  const f = film(),
    [a, b] = [f.first, f.second].map((r) => [r.m.at(-1), r.c.at(-1)]);
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.12);
  for (const r of [f.first, f.second]) r.m.forEach((m, k) => assert.ok(f.height(m, r.c[k]) <= r.gap * r.share ** k + 1e-9));
  for (let t = T.ROLL; t < T.NEEDED; t += 0.05) {
    const { ground } = f.at(t);
    assert.ok(f.height(...f.ball(t)) <= Math.max(ground.ring, THERE) + 1e-9, String(t));
  }
});

test('the 160 other starts: the kept runs are the real ones, every promise is kept, and all reach the same answer', () => {
  const f = film();
  assert.equal(STARTS.length, 160);
  STARTS.forEach(([rounds, took, ...at], i) => {
    const m = at[0] / 1000,
      c = at[1] / 1000;
    assert.equal(at.length, 2 * KEPT);
    assert.equal(f.ground.promise(m, c).rounds, rounds);
    assert.ok(took <= rounds && took <= 0.16 * rounds, `${took} ${rounds}`);
    assert.ok(f.height(at.at(-2) / 1000, at.at(-1) / 1000) < THERE * 1.05);
    // where a run stops, from 129 to 142 of the 160 say rain; at the lowest place it is 135
    const yes = f.yes([at.at(-2) / 1000, at.at(-1) / 1000]);
    assert.ok(yes >= 129 && yes <= 142, String(yes));
    if (took > 3000) return;
    const run = f.ground.run(m, c);
    assert.equal(run.took, took, String(i));
    for (let k = 0; k < KEPT; k++) {
      const n = Math.round(took * (k / (KEPT - 1)) ** 2);
      assert.ok(Math.abs(run.m[n] - at[2 * k] / 1000) < 6e-4 && Math.abs(run.c[n] - at[2 * k + 1] / 1000) < 6e-4);
    }
  });
  assert.equal(f.at(T.LAST + 0.5).balls.length, 161);
});

test('plain steps: the same rule creeps on the usual ground and arrives in the bowl', () => {
  const f = film(),
    h = (p) => f.height(...p),
    { creeps, rolls } = f,
    left = h(creeps.at(-1)) / h(creeps[0]);
  assert.equal(creeps.length, STEPS + 1);
  assert.equal(Math.round(100 * left), 88);
  assert.ok(h(rolls.at(-1)) < 0.06);
  // in the bowl every step takes at least 7 in 100 of the height
  for (let k = 1; k < rolls.length; k++) assert.ok(h(rolls[k]) < 0.93 * h(rolls[k - 1]), String(k));
  // the steps are those down the drawn grounds: straight against their steepness, equally long for the same steepness
  const y = (c, map) => -back(c, map) / DEEP;
  for (const [way, map] of [[creeps, 1], [rolls, 0]]) {
    const [[m, c], [M, C]] = way,
      d = 1e-5,
      steep = [(f.height(m + d, c) - f.height(m - d, c)) / (2 * d), (f.height(m, c + d) - f.height(m, c - d)) / (y(c + d, map) - y(c - d, map))];
    assert.ok(Math.abs(M - m + 0.02 * steep[0]) < 1e-5 && Math.abs(y(C, map) - y(c, map) + 0.02 * steep[1]) < 1e-4, String(map));
  }
  // what is said: up the cut, the bowl gets steeper all the way; the usual ground does not
  const steep = (c, map) => f.ground.at(f.home[0], c).back / (map ? (2 * c) / SQUARE : 1);
  for (let c = 0.7; c < FAR; c += 0.1) assert.ok(steep(c + 0.1, 0) > steep(c, 0));
  assert.ok(steep(FAR, 1) < steep(1.2, 1) && steep(FAR, 0) > 5.5 * steep(FAR, 1));
  // both grounds are alike at the lowest place, and have the same heights everywhere
  assert.ok(Math.abs(SQUARE - 2 * f.home[1]) < 1e-3);
  assert.equal(place(1, 2, 3, 0)[2], place(1, 2, 3, 1)[2]);
  assert.ok(HIGH > 0 && S > 0);
});

test('the ball is made of all 160 windows, and leaves a mark every third round', () => {
  const f = film(),
    small = f.at(T.GATHER + 0.7),
    all = f.at(T.HOLD + 1);
  assert.ok(small.balls[0][3] < all.balls[0][3] && small.windows.n > 0 && small.windows.n < 160);
  assert.deepEqual([all.balls.length, all.windows.n], [1, 0]);
  for (const [t, n] of [[T.FLAT + 1, 'creeps'], [T.BACK - 0.1, 'rolls']]) {
    const s = f.at(t);
    assert.equal(s.balls.length, 1 + 1 + STEPS / 3, n);
    assert.ok(s.words.some((w) => w.s === '36 rounds' && w.alpha > 0.9));
  }
});

test('the try: the 160 are pushed to another start, and learn again', () => {
  for (const [w, h] of [[1440, 900], [1366, 640], [390, 844]]) {
    const f = film(),
      free = f.frame(w, h),
      scene = f.at(T.TRY, { trying: 0 }),
      see = lens(scene.cam, w, h, free),
      [m, c] = f.hand.at,
      at = (x, y) => {
        const [clientX, clientY] = see.see(x, y, 0);
        return { clientX, clientY };
      },
      { clientX, clientY } = at(800 * m, 400);
    assert.deepEqual(f.hand.at, [f.first.m.at(-1), f.first.c.at(-1)]);
    assert.ok(!f.down({ clientX: 5, clientY: 5 }, see, T.TRY));
    assert.ok(f.down({ clientX, clientY }, see, T.TRY));
    // to the side: drier; up: further apart
    f.move(at(800 * (m - 2), 400 - 1000), see);
    assert.ok(Math.abs(f.hand.at[0] - m + 2) < 0.01 && Math.abs(f.hand.at[1] - c * Math.exp(1000 / 1400)) < 0.01, String(f.hand.at));
    f.up();
    assert.ok(!f.tries[0].done());
    settle(f, 4, T.TRY);
    assert.ok(f.tries[0].done());
    assert.ok(f.height(...f.hand.at) <= THERE);
    assert.match(plain(f.at(T.TRY, { trying: 0 }).say.text), /^Almost the same: 1[23]\d say rain\.$/);
    // the film goes on from where the hand let go
    f.drop();
    assert.deepEqual(f.ball(T.TRY), f.from);
  }
});

test('your turn: anywhere on the ground, the promise is that of the theorem and the run keeps it', () => {
  for (const [w, h] of [[1440, 900], [1366, 640], [390, 844]]) {
    const f = film(),
      free = f.frame(w, h),
      end = f.length;
    f.at(end);
    assert.ok(!f.here(end));
    settle(f);
    assert.match(said(f, end), /^Put the ball anywhere/);
    const see = lens(f.at(end).cam, w, h, free),
      on = (m, c) => {
        const [clientX, clientY] = see.see(...place(m, c, f.height(m, c)));
        return { clientX, clientY };
      };
    for (const [m, c] of [[-1.5, 2], [1.8, 1.4], [1, 2.7]]) {
      const [x, y, z] = f.at(end).balls[0],
        [clientX, clientY] = see.see(x, y, z);
      assert.ok(f.down({ clientX, clientY }, see, end), `${w} ${m} ${c}`);
      f.move(on(m, c), see);
      assert.ok(Math.hypot(f.hand.at[0] - m, f.hand.at[1] - c) < 0.05, String(f.hand.at));
      const { rounds } = f.ground.promise(...f.hand.at);
      assert.equal(said(f, end), `From here we promise:<br>at most ${number(rounds)} rounds.`);
      f.up();
      assert.equal(said(f, end), `Our promise: at most ${number(rounds)} rounds.`);
      settle(f, 5);
      const { run } = f.hand;
      assert.ok(run.took <= rounds);
      run.m.forEach((v, k) => k % 50 || assert.ok(f.height(v, run.c[k]) <= run.gap * run.share ** k + 1e-9));
      assert.equal(said(f, end), `The ball needed ${number(run.took)} rounds. Our careful promise,<br>made before the start, was at most ${number(rounds)}.`);
    }
    // the blue words change the measure, and take it back
    const { at, align } = f.other,
      e = { clientX: at[0] + (align ? -40 : 40), clientY: at[1] - 4 };
    assert.equal(f.hover(e, see, end), 'pointer');
    f.tap(e, see, end);
    settle(f, 3);
    assert.match(said(f, end), /^With the usual measure, higher does not mean steeper/);
    assert.ok(f.at(end).words.some((v) => v.s === 'Our measure'));
    f.tap(e, see, end);
    settle(f, 3);
    assert.equal(f.at(end).lines.length, 0);
    // back in the film everything is as at the start
    f.tick(1 / 60, 10);
    assert.equal(f.hand.phase, 'rest');
  }
});

test('your turn with the keys: up and down move the start, s changes the measure, the button lets go', () => {
  const f = film(),
    end = f.length;
  settle(f);
  const c = f.hand.at[1];
  assert.ok(f.key({ key: 'ArrowUp' }, end) && f.hand.at[1] > c);
  f.key({ key: 'ArrowDown' }, end);
  assert.match(f.at(end).say.loud, /^From here we promise: at most [\d,]+ rounds\.$/);
  f.go();
  settle(f, 5);
  assert.match(f.at(end).say.loud, /^The ball needed \d+ rounds/);
  f.key({ key: 's' }, end);
  settle(f, 3);
  assert.match(f.at(end).say.loud, /simple proof gives no promise/);
  assert.equal(f.key({ key: 'ArrowUp' }, 5), false);
});

test('the same picture at the same time, forwards, backwards and in a new film', () => {
  const f = film(),
    times = Array.from({ length: 47 }, (_, i) => i * 0.98),
    snap = (g, t) => {
      const s = g.at(t);
      return JSON.stringify([s.cam, seen(s.cards), [...s.windows.data], s.lines, s.balls, s.ground, s.words, s.say]);
    },
    there = times.map((t) => snap(f, t));
  assert.ok([...times].reverse().map((t) => snap(f, t)).reverse().every((s, i) => s === there[i]));
  assert.equal(snap(film(), times[20]), there[20]);
});

test('words come when all is still, and no two things move alike', () => {
  const m = motion(film());
  assert.equal(m.sentences.length, 12);
  for (const s of m.sentences) assert.ok(!s.comes.length && s.rest >= 1.19, `${s.text}: ${s.comes} ${s.rest}`);
  assert.ok(m.camera.length <= 5 && m.alike === 0 && m.still > 0.35, `${m.camera.length} ${m.alike} ${m.still}`);
});

test('the camera is calm', () => calm(film()));
test('the second start is not the first', () => assert.ok(Math.abs(START[0] - AGAIN[0]) > 2));
