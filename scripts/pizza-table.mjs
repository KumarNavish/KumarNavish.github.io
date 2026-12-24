// Where the 200 photos of the pizza film lie on the table before and after the new dishes were learned: writes `table` in data/drift/drift.json.
// node scripts/pizza-table.mjs
// Given, and exact: who is among the 60 closest to the pin, before (`before`) and afterwards at each of the three places where the pin stands to be counted
// (`stay`, `others`, `five`); and these places, from the measured ways (see places). Free: where in or outside the circles a photo lies. It is
// chosen so that similar photos lie close together, none covers another, and pizzas go the measured mean way of the pizzas, all others theirs, as far as
// the circles let them.
import { readFileSync, writeFileSync } from 'node:fs';
import { places, spot } from '../modules/drift-film.mjs';
import { dice } from '../modules/nature.mjs';

const file = new URL('../data/drift/drift.json', import.meta.url),
  D = JSON.parse(readFileSync(file, 'utf8')),
  R = D.radius,
  N = D.kind.length - 50,
  roll = dice(+(process.argv[2] ?? 5)),
  pizza = (i) => D.names[D.kind[i]] === 'Pizza',
  { others, five } = places(D.ways),
  own = spot(D.ways.all),
  EDGE = 8, // no photo lies nearer to the line of a circle
  GAP = 57,
  BOX = [[-520, 440, -345, 385], [-375, 585, -300, 430]],
  discs = [[[[0, 0], new Set(D.found.before)]], [[[0, 0], new Set(D.found.stay)], [others, new Set(D.found.others)], [five, new Set(D.found.five)]]];
// every kind has its own part of the table: the pizzas round the place of the pin, the others round them; the new dishes move them as they were measured
const kinds = [...new Set(D.kind.slice(0, N))].filter((k) => D.names[k] !== 'Pizza'),
  home = (i, s) => {
    if (pizza(i)) return s ? own.map((v) => 2.2 * v) : [-40, 70];
    const a = (2 * Math.PI * kinds.indexOf(D.kind[i])) / kinds.length;
    return [400 * Math.cos(a) + s * others[0], 300 * Math.sin(a) + s * others[1]];
  };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Into the parts of the table that are its own. */
function hold(p, i, s) {
  for (let k = 0; k < 3; k++)
    for (const [[x, y], set] of discs[s]) {
      const d = Math.hypot(p[0] - x, p[1] - y) || 1,
        to = set.has(i) ? Math.min(d, R - EDGE) : Math.max(d, R + EDGE);
      p[0] = x + ((p[0] - x) * to) / d;
      p[1] = y + ((p[1] - y) * to) / d;
    }
  p[0] = clamp(p[0], BOX[s][0], BOX[s][1]);
  p[1] = clamp(p[1], BOX[s][2], BOX[s][3]);
}
const right = (p, i, s) => discs[s].every(([[x, y], set]) => Math.hypot(p[0] - x, p[1] - y) < R === set.has(i));
const spots = [1, 0].reduce((all, s) => {
  const P = Array.from({ length: N }, (_, i) => {
    let p;
    do p = [roll.between(BOX[s][0], BOX[s][1]), roll.between(BOX[s][2], BOX[s][3])];
    while (!right(p, i, s));
    return p;
  });
  for (let turn = 0; turn < 5000; turn++) {
    const go = P.map(() => [0, 0]),
      gap = GAP + 3 * (1 - turn / 5000);
    for (let i = 0; i < N; i++)
      for (let j = 0; j < i; j++) {
        const dx = P[i][0] - P[j][0],
          dy = P[i][1] - P[j][1],
          d = Math.max(Math.abs(dx), Math.abs(dy)) * 0.5 + Math.hypot(dx, dy) * 0.5;
        if (d >= gap) continue;
        const by = (0.24 * (gap - d)) / (Math.hypot(dx, dy) || 1);
        go[i][0] += dx * by;
        go[i][1] += dy * by;
        go[j][0] -= dx * by;
        go[j][1] -= dy * by;
      }
    P.forEach((p, i) => {
      p[0] += go[i][0];
      p[1] += go[i][1];
      hold(p, i, s);
    });
  }
  all[s] = P;
  return all;
}, []);
// two that lie in the same parts change places if their ways are better then
const group = (i, s) => discs[s].map(([, set]) => +set.has(i)).join(''),
  cost = (i, a, z) => {
    const [x, y] = pizza(i) ? own : others;
    return (z[0] - a[0] - x) ** 2 + (z[1] - a[1] - y) ** 2 + (pizza(i) ? 1 : 0.5) * (Math.hypot(a[0] - home(i, 0)[0], a[1] - home(i, 0)[1]) ** 2 + Math.hypot(z[0] - home(i, 1)[0], z[1] - home(i, 1)[1]) ** 2);
  };
for (let any = true, turn = 0; any && turn < 60; turn++) {
  any = false;
  for (const s of [0, 1])
    for (let i = 0; i < N; i++)
      for (let j = 0; j < i; j++) {
        if (group(i, s) !== group(j, s)) continue;
        const [a, z] = [spots[s], spots[1 - s]],
          c = (k, p) => (s ? cost(k, z[k], p) : cost(k, p, z[k]));
        if (c(i, a[j]) + c(j, a[i]) < c(i, a[i]) + c(j, a[j]) - 1e-6) {
          [a[i], a[j]] = [a[j], a[i]];
          any = true;
        }
      }
}
D.table = spots.map((l) => l.flat().map((v) => Math.round(v)));
writeFileSync(file, JSON.stringify(D));
const way = (which) => {
    const l = spots[0].flatMap((p, i) => (which(i) ? [[spots[1][i][0] - p[0], spots[1][i][1] - p[1]]] : []));
    return [0, 1].map((k) => Math.round(l.reduce((s, p) => s + p[k], 0) / l.length));
  },
  near = spots.map((P) => Math.min(...P.flatMap((p, i) => P.slice(0, i).map((q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])))))),
  hidden = spots.map((P) => P.flatMap((p, i) => P.slice(0, i).filter((q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) < 50)).length);
console.log('wrong places', spots.map((P, s) => P.filter((p, i) => !right(p, i, s)).length), 'ways', way(pizza), own, way((i) => !pizza(i)), others, 'nearest', near, 'pairs under 50', hidden);
