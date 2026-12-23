// Where the 260 photos of the pizza lie on the table before and after the new dishes were learned: writes `table` in data/drift/drift.json from
// `at`, the places that come out of the measured likeness (before, after). node scripts/pizza-table.mjs
// Who lies in the circle is fixed (at every place where the pin can stand), and how far from the pin, about. Which way from it is free: so those that
// have to leave the circle begin at its far side, and those that come begin at the side from which the new dishes are pushed in.
import { readFileSync, writeFileSync } from 'node:fs';
import { clamp } from '../modules/stage.mjs';

const file = new URL('../data/drift/drift.json', import.meta.url),
  D = JSON.parse(readFileSync(file, 'utf8'));
if (D.at.length > 2) D.at = [D.at[0], D.at.at(-1)];
const R = D.radius,
  ALL = 260,
  [before, after, moved] = [D.left[0], D.left.at(-1), D.moved].map((l) => new Set(l)),
  spots = D.at.map((all) => Array.from({ length: ALL }, (_, i) => [all[2 * i], all[2 * i + 1]])),
  [sx] = D.step,
  way = (x, y) => Math.hypot(x - clamp(x, 0, 1.22 * sx), y), // from everywhere the pin can stand
  outer = spots[1].filter(([x, y]) => way(x, y) > R);
// the outer ones are pushed on, and there is room for the new dishes at the left
const goal = outer.map(([x, y]) => [x < -300 ? -300 + 0.55 * (x + 300) : x + 80, y]);
outer.forEach((p, k) => ([p[0], p[1]] = goal[k]));
for (let turn = 0; turn < 160; turn++) {
  for (let k = 0; k < outer.length; k++) {
    const p = outer[k];
    for (const q of spots[1]) {
      const dx = p[0] - q[0],
        dy = p[1] - q[1],
        d = Math.sqrt(dx * dx + dy * dy);
      if (d > 60 || d < 1e-6) continue;
      const by = (0.3 * (60 - d)) / d;
      p[0] += dx * by;
      p[1] += dy * by;
      if (way(...q) > R) (q[0] -= dx * by), (q[1] -= dy * by);
    }
    const cx = clamp(p[0], 0, 1.22 * sx),
      far = way(...p);
    if (far < R + 7) {
      p[0] = cx + ((p[0] - cx) / far) * (R + 7);
      p[1] *= (R + 7) / far;
    }
    p[0] = Math.max(p[0], -462);
  }
}
const was = [0, 1].map((s) => spots[s].map(([x, y]) => Math.hypot(x, y))),
  far = was.map((l) => [...l]),
  group = [(i) => +before.has(i), (i) => 2 * after.has(i) + moved.has(i)],
  cost = (i, p, q) => {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      len = dx * dx + dy * dy || 1,
      u = clamp(-(p[0] * dx + p[1] * dy) / len),
      by = Math.sqrt((p[0] + u * dx) ** 2 + (p[1] + u * dy) ** 2), // how near it passes the pin
      a = Math.hypot(...p) - far[0][i],
      z = Math.hypot(...q) - far[1][i];
    return (dx - 100) ** 2 + 1.6 * dy * dy + (dx < 0 ? 3 * dx * dx : 0) + 0.5 * a * a + 0.12 * z * z + (by < 46 && u > 0 && u < 1 ? 30000 : 0);
  };
for (let turn = 0, any = true; any && turn < 14; turn++) {
  any = false;
  for (const s of [1, 0])
    for (let i = 0; i < ALL; i++)
      for (let j = 0; j < i; j++) {
        if (group[s](i) !== group[s](j)) continue;
        const [a, z] = [spots[s], spots[1 - s]],
          c = (k, p) => (s ? cost(k, z[k], p) : cost(k, p, z[k]));
        if (c(i, a[j]) + c(j, a[i]) < c(i, a[i]) + c(j, a[j]) - 1e-6) {
          [a[i], a[j]] = [a[j], a[i]];
          any = true;
        }
      }
}
D.table = spots.map((l) => l.flat().map(Math.round));
writeFileSync(file, JSON.stringify(D));
