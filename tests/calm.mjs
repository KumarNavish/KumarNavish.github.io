// The camera of every film: its speed has no corner, and nothing at its middle races over the screen.
import assert from 'node:assert/strict';
import { lens } from '../modules/stage.mjs';
export function calm(film) {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const free = film.frame(w, h),
      step = 1 / 60,
      row = [];
    for (let t = 0; t < film.length; t += step) row.push({ ...film.at(t).cam });
    for (let k = 2; k < row.length; k++) {
      const [a, b, c] = row.slice(k - 2, k + 1),
        by = (key) => ((c[key] - 2 * b[key] + a[key]) * b.zoom) / h,
        zoom = Math.log((c.zoom * a.zoom) / b.zoom ** 2);
      assert.ok(Math.abs(by('x')) < 0.004 && Math.abs(by('y')) < 0.004 && Math.abs(zoom) < 0.004, `${w} ${(k * step).toFixed(2)}: ${by('x')} ${by('y')} ${zoom}`);
      // the middle of one picture in the next but five
      const d = row[k + 4];
      if (!d) continue;
      const [x, y] = lens(d, w, h, free).see(c.x, c.y, c.z);
      assert.ok(Math.hypot(x - free[0] - free[2] / 2, y - free[1] - free[3] / 2) < Math.max(w, h) / 3, `${w} ${(k * step).toFixed(2)}`);
    }
  }
}
