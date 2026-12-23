// A slow computer, played with a clock of our own: how long a picture takes depends on how fine it is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Pace } from '../modules/stage.mjs';
/** Runs for `s` seconds; cost: how long a picture takes at so many pixels. Returns what was in force at the end of each second. */
function run(pace, s, cost) {
  const out = [];
  for (let t = 0, next = 1; t < s; ) {
    const d = Math.max(1 / 60, cost(pace.now[0] ** 2));
    pace.step(d);
    t += d;
    if (t >= next) {
      out.push(pace.now[0]);
      next++;
    }
  }
  return out;
}

test('a fast computer always has the finest pictures, and one slow moment changes nothing', () => {
  const p = new Pace();
  assert.ok(run(p, 60, () => 0.009).every((v) => v === 1));
  p.step(0.4);
  assert.ok(run(p, 10, () => 0.009).every((v) => v === 1));
});

test('longer than 22 ms for a second: pixels and blur step down until it is fast enough, and stay there', () => {
  const p = new Pace(),
    cost = (pixels) => 0.04 * pixels,
    all = run(p, 8, cost);
  assert.equal(all[0], 1);
  assert.ok(all[2] < 1 && all.at(-1) < 1 && cost(all.at(-1) ** 2) < 0.022);
  assert.ok(p.now[1] < 1);
});

test('when nothing moves the picture is fine; when it moves again it is as before', () => {
  const p = new Pace();
  run(p, 6, (pixels) => 0.04 * pixels);
  const low = p.now;
  assert.ok(p.quiet());
  assert.deepEqual(p.now, [1, 1]);
  assert.ok(!p.quiet());
  assert.ok(p.step(0));
  assert.equal(p.now, low);
});

test('when the computer has time again it goes back up; when that is too much it tries less and less often', () => {
  const p = new Pace();
  run(p, 5, (pixels) => 0.04 * pixels);
  assert.equal(run(p, 40, () => 0.01).at(-1), 1);
  const q = new Pace(),
    all = run(q, 300, (pixels) => 0.03 * pixels),
    ups = all.filter((v, i) => i && v > all[i - 1]).length;
  assert.ok(ups > 0 && ups < 9, String(ups));
});

test('if fewer pixels do not help, the pictures stay fine', () => {
  const p = new Pace();
  assert.equal(run(p, 20, () => 1 / 30).at(-1), 1);
});

test('without a graphics card a picture takes a second: coarsest within five seconds; one long wait does nothing', () => {
  const p = new Pace();
  let past = 0;
  while (p.now[0] > 0.45 && past < 60) {
    const d = 1.2 * p.now[0] ** 2;
    p.step(d);
    past += d;
  }
  assert.ok(past < 5, `${past} s`);
  const q = new Pace();
  run(q, 5, () => 0.009);
  q.step(20); // the window was hidden
  assert.ok(run(q, 5, () => 0.009).every((v) => v === 1));
});
