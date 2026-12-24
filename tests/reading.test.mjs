// Every sentence of every film stands long enough to be read, and no film takes a minute and a half.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEEP, pace, reading } from '../modules/film.mjs';
import { films } from '../scripts/motion.mjs';

for (const [name, make] of Object.entries(films))
  test(`${name}: there is time to read, and it ends within a minute and a half`, async () => {
    const { lines, length } = await make(),
      dt = 1 / 60,
      stood = lines.map(() => 0);
    let s = 0;
    for (let t = 0; t < length; t += dt * pace(lines, t), s += dt) {
      const k = lines.findIndex(([a, z]) => t >= a && t < z);
      if (k >= 0) stood[k] += dt;
    }
    lines.forEach(([, z, text], k) => {
      const said = typeof text === 'function' ? text(z) : text;
      assert.ok(!said || stood[k] > reading(said) - 0.1, `${stood[k].toFixed(2)} s for ${said}`);
    });
    assert.ok(s + KEEP < 88, `${s + KEEP}`);
  });
