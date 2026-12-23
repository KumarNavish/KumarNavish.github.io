// The camera of a film has no jump and no corner: its place and size, taken every 1/60 of a second.
import assert from 'node:assert/strict';
import { lens } from '../modules/stage.mjs';
export function steady(film, name) {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const free = film.frame(w, h),
      cam = Array.from({ length: Math.floor(film.length * 60) + 1 }, (_, i) => film.at(i / 60).cam);
    for (let i = 2; i < cam.length; i++) {
      const [a, b, c] = [cam[i - 2], cam[i - 1], cam[i]],
        size = c.zoom / Math.max(w, h),
        bent = (k, by) => Math.abs(a[k] - 2 * b[k] + c[k]) * by,
        turn = Math.abs(Math.log(a.zoom) - 2 * Math.log(b.zoom) + Math.log(c.zoom));
      assert.ok(turn < 0.004 && bent('x', size) < 0.004 && bent('y', size) < 0.004 && bent('pitch', 1) < 0.05 && bent('yaw', 1) < 0.05, `${name} ${w}: corner at ${i / 60}`);
      if (i < 6) continue;
      // what the camera looked at a tenth of a second ago has not gone further than a third of the picture
      const o = cam[i - 6],
        [x, y] = lens(c, w, h, free).see(o.x, o.y, o.z);
      assert.ok(Math.abs(x - free[0] - free[2] / 2) < w / 3 && Math.abs(y - free[1] - free[3] / 2) < h / 3, `${name} ${w}: too fast at ${i / 60}`);
    }
  }
}
/** The same picture at the same time: forwards, backwards and in a new film. */
export function pure(make, snap) {
  const f = make(),
    times = Array.from({ length: 41 }, (_, i) => (i / 40) * f.length),
    there = times.map((t) => snap(f, t)),
    back = [...times].reverse().map((t) => snap(f, t)).reverse();
  assert.deepEqual(back, there);
  const other = make();
  for (const k of [9, 23, 40]) assert.equal(snap(other, times[k]), there[k]);
}
export const plain = (s) => s.replace(/<\/?b>/g, '');
/** Every line has at most nine words, and what is read aloud is what is seen in the end. */
export function lines(film) {
  for (const [a, z, text, loud] of film.lines) {
    const seen = plain(typeof text === 'string' ? text : text(z - 0.4));
    const parts = seen.split('<br>');
    assert.ok(parts.length <= 2 && parts.every((l) => l.split(' ').length <= 9), seen);
    assert.ok(z - a > 1.8, seen);
    if (loud) assert.equal(seen, plain(loud));
  }
}
