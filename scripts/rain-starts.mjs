// Writes data/natural-gradient/starts.json: 160 starts all over the ground, and their real runs. node scripts/rain-starts.mjs (some minutes of a slow computer)
// Each: [the promised rounds, the rounds it took, then m and c in thousandths at KEPT moments of the run: after took * (k / (KEPT - 1)) ^ 2 rounds].
import { writeFileSync } from 'node:fs';
import { Ground } from '../modules/published-maths.mjs';
import { KEPT, WEEKS, wetDays } from '../modules/rain-film.mjs';
import { readFileSync } from 'node:fs';

const file = (f) => new URL('../data/' + f, import.meta.url),
  ground = new Ground(WEEKS, wetDays(JSON.parse(readFileSync(file('weather.json')))).filter(Boolean).length),
  frac = (v) => v - Math.floor(v);
const out = Array.from({ length: 160 }, (_, i) => {
  // evenly spread, none in the same row or column as another
  const m = +(-1.85 + 4.7 * frac((i + 0.5) * 0.7548776662)).toFixed(3),
    c = +(0.3 + 2.55 * frac((i + 0.5) * 0.569840291)).toFixed(3),
    r = ground.run(m, c),
    at = Array.from({ length: KEPT }, (_, k) => Math.round(r.took * (k / (KEPT - 1)) ** 2));
  for (let t = 0, gap = r.gap; t <= r.took; t += Math.max(1, Math.floor(r.took / 400)), gap = r.gap * r.share ** t)
    if (ground.at(r.m[t], r.c[t]).L - ground.least > gap + 1e-9) throw Error(`start ${i}, round ${t}`);
  return [r.rounds, r.took, ...at.flatMap((t) => [Math.round(1000 * r.m[t]), Math.round(1000 * r.c[t])])];
});
writeFileSync(file('natural-gradient/starts.json'), JSON.stringify(out));
console.log('slowest, as a part of its promise:', Math.max(...out.map((o) => o[1] / o[0])).toFixed(3), 'longest promise', Math.max(...out.map((o) => o[0])));
