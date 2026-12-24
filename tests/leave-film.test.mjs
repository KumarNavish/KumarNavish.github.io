// The seven guests: the limit itself on many parties, the numbers and words of the film, the try, and the visitor's turn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Leave, T } from '../modules/leave-film.mjs';
import { calls, fitted, others, parties, seven, without } from '../modules/clocks.mjs';
import { balanced, spectrum, thinned } from '../modules/published-maths.mjs';
import { dice } from '../modules/nature.mjs';
import { lens } from '../modules/stage.mjs';
import { turnPart } from '../modules/turn.mjs';
import { motion } from '../scripts/motion.mjs';
import { pure, seen, sentences, smooth, titled } from './film-checks.mjs';

const plain = (s) => s.replace(/<\/?b>/g, ''),
  big = (s) => s.words.filter((w) => w.size > 120 && w.alpha > 0.95).map((w) => w.s).join(''),
  least_ = (N, gone) => fitted(without(N, gone), undefined, true).left,
  /** The smallest number of the matrix without the guests in gone. */
  least = (n, links, gone = 0) => {
    const kept = [...Array(n).keys()].filter((v) => !((gone >> v) & 1));
    return spectrum(kept.length, links.filter(([s, t]) => kept.includes(s) && kept.includes(t)).map(([s, t, a]) => [kept.indexOf(s), kept.indexOf(t), a]))[0];
  },
  fewest = (N) => {
    const { ways, must } = thinned(7, N.angles()),
      fits = ways.filter((w) => w.fits);
    return { must, best: fits.filter((w) => w.out === fits[0].out) };
  };

test('one guest less lowers the number by 1 at most: random parties of any size, any angles, any lines, every guest, every order', () => {
  const roll = dice(41);
  let most = 0,
    checked = 0;
  for (let k = 0; k < 400; k++) {
    const n = 3 + Math.floor(6 * roll()),
      dense = 0.4 + 0.6 * roll(),
      links = [];
    for (let s = 0; s < n; s++) for (let t = s + 1; t < n; t++) if (roll() < dense) links.push([s, t, 360 * roll()]);
    let gone = 0,
      now = least(n, links);
    for (const v of [...Array(n).keys()].sort(() => roll() - 0.5).slice(0, n - 1)) {
      const next = least(n, links, (gone |= 1 << v));
      assert.ok(now <= next + 1 + 1e-9, `${now} ${next}`);
      most = Math.max(most, now - next);
      now = next;
      checked++;
    }
  }
  assert.ok(checked > 1500 && most > 0.8 && most <= 1 + 1e-9, `${checked} ${most}`);
  // it can be exactly 1: three guests, one line turned half round, one of them leaves
  assert.ok(Math.abs(least(3, [[0, 1, 0], [1, 2, 0], [0, 2, 180]]) - 1) < 1e-9);
});

test('the same for the parties of the page, whoever has left already', () => {
  for (const N of [seven(), ...Array.from({ length: others }, (_, k) => calls(k))])
    for (let gone = 0; gone < 128; gone++)
      for (let v = 0; v < 7; v++) {
        const more = gone | (1 << v);
        if (more === gone || [...more.toString(2)].filter((c) => c === '1').length > 4) continue;
        assert.ok(least_(N, gone) <= least_(N, more) + 1 + 1e-9);
      }
});

test('160 parties: the number is never higher than the fewest who must leave, and rounded up it is exactly that in 102', () => {
  const all = parties();
  assert.equal(all.length, 160);
  for (const p of all) {
    assert.ok(p.least <= p.fewest + 1e-9);
    assert.ok(Math.abs(p.least - least(7, p.links)) < 1e-9);
    assert.equal(p.fewest, Math.min(...Array.from({ length: 128 }, (_, g) => (balanced(7, p.links, g) ? [...g.toString(2)].filter((c) => c === '1').length : 9))));
  }
  assert.equal(all.filter((p) => Math.ceil(p.least - 1e-9) === p.fewest).length, 102);
  // the film shows every fourth of them, and in front one each for one, two and three guests
  const { many } = new Leave();
  assert.deepEqual([many.length, ...many.slice(0, 3).map((p) => p.fewest)], [40, 1, 2, 3]);
  assert.ok(many.every((p) => all.some((q) => q.least === p.least && q.fewest === p.fewest)));
});

test('the sentences, with the numbers that were counted', () => {
  const f = new Leave(),
    { N } = f,
    said = (t) => plain(f.at(t).say.text),
    who = (l) => l.map((v) => N.city[v].n);
  sentences(f);
  titled(f, 48);
  assert.deepEqual([who(f.trip), N.step(0, 2), N.step(2, 4), N.step(4, 0), N.wrong(f.trip)], [['Anna', 'Ben', 'Carla'], 2, 1, -6, -3]);
  assert.deepEqual(f.sum, [2, 1, 6]);
  assert.equal(said(T.ASK - 0.4), 'But Carla says: “I came six hours after Anna.”<br>Two and one make three, not six.');
  assert.equal(new Set(N.city.map((c) => c.h)).size, 7);
  // the film itself sends four out, and only with the fourth the rest agree
  f.first.reduce((g, v, k) => {
    assert.equal(balanced(7, N.angles(), g), false);
    if (k === 3) assert.equal(balanced(7, N.angles(), g | (1 << v)), true);
    return g | (1 << v);
  }, 0);
  assert.equal(said(T.FOUR + 0.5), 'Four are out, and the rest agree.<br>Would fewer have been enough?');
  assert.ok(2 ** 60 > 1e18);
  // the number, and what it says
  const { must, best } = fewest(N);
  assert.deepEqual([f.number.toFixed(2), f.must, must, best.length, best[0].out], ['2.06', 3, 3, 1, 3]);
  assert.equal(best[0].gone, f.who.reduce((g, v) => g | (1 << v), 0));
  assert.equal(big(f.at(T.ONE)), '2.06');
  // after two of them it still stands, and no other two would have brought it lower
  assert.equal(big(f.at(T.THREE)), '0.63');
  for (let p = 0; p < 7; p++) for (let q = 0; q < p; q++) assert.ok(f.state(N, (1 << p) | (1 << q)).least > 0.62);
  assert.equal(said(T.WIDE), 'Without Mei, Luis and Carla<br>the table is down, and the rest agree.');
  assert.equal(big(f.at(T.WIDE - 0.1)), '0');
  // everybody who is wrong is one of the three: all wrong statements are about them
  const wrong = N.links.filter((l, k) => N.old[k] !== N.right[k]);
  assert.ok(wrong.length === 8 && wrong.every((l) => f.who.includes(l.s) || f.who.includes(l.t)));
});

test('the table stands as high as the number says, each step of the stair is 1, and the table is never lower than the step of the last guest', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const f = new Leave();
    f.frame(w, h);
    const { H, N } = f,
      z = (t) => f.at(t).raised.table.z / H;
    assert.equal(z(T.TRY), 0);
    assert.ok(Math.abs(z(T.ONE) - f.number) < 1e-9);
    const { blocks, step } = f.at(T.ONE).raised.stair;
    assert.equal(step, H);
    [0, 1, 2].forEach((k) => assert.ok(Math.abs(blocks[k][1] / H - (f.number - k)) < 1e-9));
    assert.equal(blocks[3][1], 0);
    f.who.forEach((_, k) => {
      const now = f.state(N, f.who.slice(0, k + 1).reduce((g, v) => g | (1 << v), 0)).least;
      assert.ok(Math.abs(f.told_.tops.at(-3 + k).to - now) < 1e-12);
    });
    for (let t = T.GO[0]; t < T.WIDE; t += 0.02) {
      const out = T.GO.filter((g) => t >= g).length;
      assert.ok(z(t) >= Math.max(0, f.number - out) - 1e-9, `${t} ${z(t)}`);
    }
    assert.equal(z(T.WIDE), 0);
    // the guests who left stand on their steps
    f.who.forEach((v, k) => assert.ok(Math.abs(f.now(f.told_, T.WIDE).place[v].z - Math.max(0, f.number - k - 1) * H) < 1e-6));
  }
});

test('the other parties: every red and blue column is as high as counted', () => {
  const f = new Leave(),
    { all, step } = f.at(T.NEVER).raised.many;
  assert.ok(all.length === 40 && step === f.H);
  all.forEach(([, , , red, blue], i) => assert.ok(red === f.many[i].least && blue === f.many[i].fewest));
});

const parts = (s) => [s.cam, seen(s.cards), s.lines, s.raised, s.words, s.say];
test('the same moment is the same picture, forwards, backwards and in another film', () => pure(() => new Leave(), parts));
test('the camera has no corner', () => {
  for (const w of [[1440, 900], [390, 844], [1024, 700]]) smooth(new Leave(), w);
});
test('one thing at a time: a sentence comes when all is still, and nothing moves for a second and more', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const m = motion(new Leave(), w, h);
    assert.equal(m.sentences.length, 14);
    for (const s of m.sentences) assert.ok(!s.comes.length && s.rest > 1.18, `${w} ${s.at} ${s.comes} ${s.rest}`);
    assert.ok(m.camera.length === 3 && m.together < 0.1 && m.still > 0.35, `${m.together} ${m.still}`);
  }
});

test('the try: guests are sent out by hand, and the film goes on from there', () => {
  for (const [w, h] of [[1440, 900], [1366, 640], [390, 844]])
    for (const some of [[], [3], [0, 1], [5, 3, 4]]) {
      const f = new Leave(),
        free = f.frame(w, h),
        see = lens(f.at(T.TRY, { trying: 0 }).cam, w, h, free),
        wait = () => {
          for (let k = 0; k < 200; k++) f.tick(1 / 60, T.TRY);
        };
      assert.equal(f.tries[0].done(), false);
      for (const v of some) {
        const o = f.lies(v, 'in'),
          [x, y] = see.see(o.x, o.y, 9);
        assert.ok(f.down({ clientX: x, clientY: y }, see, T.TRY), `${w} ${v}`);
        f.up();
        wait();
        f.at(T.TRY, { trying: 0 });
      }
      assert.deepEqual(f.trial.row, some);
      const fits = some.length === 3;
      assert.equal(f.tries[0].done(), fits);
      assert.match(f.at(T.TRY, { trying: 0 }).say.text, fits ? /the rest agree/ : some.length ? /still red/ : /^Send guests out/);
      const there = f.now(f.trial, f.trial.clock).place.map((o) => [o.x, o.y]);
      f.drop();
      // nothing jumps
      f.now(f.told_, T.TRY + 1e-4).place.forEach((o, v) => assert.ok(Math.hypot(o.x - there[v][0], o.y - there[v][1]) < 0.5));
      assert.match(f.at(T.FOUR + 0.5).say.text, fits ? /^Three are out/ : /^Four are out/);
      assert.ok(f.now(f.told_, T.FOUR).lines.every((l) => l.colour[2] > 0.7), 'all lines are blue');
      assert.equal(f.now(f.told_, T.LIFT).lines.length, 21);
      // from the beginning again, all is as it was
      f.at(2);
      assert.deepEqual(f.mine, []);
      assert.match(f.at(T.FOUR + 0.5).say.text, /^Four/);
    }
});

test('your turn: other guests, each time with exactly one smallest group, and what is promised is true', () => {
  const sizes = new Set();
  for (let k = 0; k < others; k++) {
    const N = calls(k),
      { must, best } = fewest(N);
    assert.ok(best.length === 1 && best[0].out === must);
    sizes.add(must);
    const f = new Leave(),
      E = f.length,
      settle = () => {
        for (let i = 0; i < 900 && f.tick(1 / 60, E); i++);
      },
      said = () => plain(f.at(E).say.text),
      high = () => f.at(E).raised.table.z / f.H;
    for (let i = 0; i < k; i++) f.next();
    settle();
    assert.deepEqual(f.hand.now.N.old, N.old);
    assert.equal(said(), `At least ${must} guests must leave: this is certain.<br>Send guests out until the table lands.`);
    assert.ok(Math.abs(high() - least_(N, 0)) < 1e-6);
    const inside = [0, 1, 2, 3, 4, 5, 6].filter((v) => (best[0].gone >> v) & 1),
      outside = [0, 1, 2, 3, 4, 5, 6].filter((v) => !inside.includes(v));
    for (let v = 0; v < 7; v++) {
      const { n } = N.city[v],
        left = least_(N, 1 << v);
      f.switch(v);
      settle();
      assert.equal(big(f.at(E)), left.toFixed(2));
      assert.ok(Math.abs(high() - left) < 1e-6 && high() >= least_(N, 0) - 1);
      assert.equal(said(), `${left < least_(N, 0) - 0.005 ? `Without ${n} the table sinks to ${left.toFixed(2)}.` : `Without ${n} the table does not sink.`}<br>At least ${Math.ceil(left)} more must leave.`);
      f.switch(v);
      settle();
      assert.equal(said(), `${n} is back.<br>At least ${must} guests must leave.`);
      assert.equal(f.at(E).lines.length, 21);
    }
    inside.forEach((v) => f.switch(v));
    settle();
    assert.ok(big(f.at(E)) === '0' && high() === 0);
    assert.match(said(), new RegExp(`are out, and the rest agree\\.<br>Nobody can do it with fewer than ${must}\\.$`));
    f.switch(outside[0]);
    settle();
    assert.equal(said(), `The rest agree. You sent out ${must + 1}.<br>At least ${must} had to leave: can you find them?`);
    let i = 1;
    while (f.hand.now.out < 4) f.switch(outside[i++]);
    f.switch(outside[i]);
    assert.equal(said(), 'At least three guests must stay.');
    assert.equal(f.hand.now.out, 4);
    // one is called back: whoever came after goes one step up
    f.switch(inside[0]);
    settle();
    const { place } = f.now(f.hand, f.hand.clock);
    f.hand.row.forEach((v, j) => assert.ok(Math.abs(place[v].x - f.step(j, 0).x) < 1e-6));
  }
  assert.deepEqual([...sizes].sort(), [2, 3]);
});

test('your turn: a tap, a push and the keys do the same, in every window; another party comes', () => {
  for (const [w, h] of [[1440, 900], [1366, 640], [1185, 610], [390, 844]]) {
    const f = new Leave(),
      E = f.length,
      free = f.frame(w, h),
      settle = () => {
        for (let i = 0; i < 900 && f.tick(1 / 60, E); i++);
      };
    settle();
    const see = lens(f.at(E).cam, w, h, free),
      { box } = turnPart(w, h),
      cards = f.at(E).cards,
      spot = (v) => see.see(...(v === 7 ? [...f.link_, 0] : [cards.get(v, 'x'), cards.get(v, 'y'), cards.get(v, 'z')]));
    for (let v = 0; v < 8; v++) {
      f.at(E);
      const [x, y] = spot(v);
      assert.ok(x > box[0] && x < box[0] + box[2] && y > box[1] && y < box[1] + box[3], `${w} ${v} ${x} ${y}`);
      assert.equal(f.hover({ clientX: x, clientY: y }, see, E), v < 7 ? 'grab' : 'pointer');
      if (v === 7) continue;
      const e = { clientX: x, clientY: y };
      // a small push changes nothing
      assert.ok(f.down(e, see, E));
      f.move({ clientX: x + 9, clientY: y }, see);
      f.up();
      settle();
      assert.equal(f.hand.gone, 0);
      f.down(e, see, E);
      f.up();
      settle();
      assert.equal(f.hand.gone, 1 << v);
      f.key({ key: `${v + 1}` }, E);
      settle();
      assert.equal(f.hand.gone, 0);
      // over the edge of the table, to the stair
      f.down(e, see, E);
      f.move({ clientX: see.see(f.step(0, 1).x, 0, 0)[0], clientY: y }, see);
      f.up();
      settle();
      assert.equal(f.hand.gone, 1 << v);
      f.switch(v);
      settle();
    }
    const [x, y] = spot(7);
    assert.ok(f.down({ clientX: x, clientY: y }, see, E));
    settle();
    assert.equal(f.hand.N.city[0].n, 'Lea');
    f.key({ key: 'ArrowDown' }, E);
    f.go();
    assert.match(f.at(E).say.loud, /^Lea: out\. Without Lea/);
  }
});
