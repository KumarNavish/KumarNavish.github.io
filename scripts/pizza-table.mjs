// Where the 1,440 blocks of the town of photos stand, before and after the update: writes `table` (x, y, turn of each, in hundredths) into data/drift/drift.json.
//   node scripts/pizza-table.mjs like.json [seed]     like.json: { sim: [before, after] }, how alike each two dishes are for the program (24 x 24)
// Given, and exact: who is among the 60 closest to the pin, before (`before`) and after the update at each of the three places where the pin is counted: where it
// was (`stay`), where all others went (`others`), and where five kept pizza photos lead it (`five`); and these places (see `spot`).
// Free, made for the eye: where in or outside the ring a photo stands. Photos of one dish stand together, alike dishes near each other, and between two dishes is a street.
import { readFileSync, writeFileSync } from 'node:fs';
import { FIVE, R, side, spot } from '../modules/town-pizza.mjs';

const file = new URL('../data/drift/drift.json', import.meta.url),
  D = JSON.parse(readFileSync(file, 'utf8')),
  { sim } = JSON.parse(readFileSync(process.argv[2], 'utf8')),
  N = D.kind.length,
  K = D.names.length,
  PIZZA = D.names.indexOf('Pizza'),
  ALLEY = 0.12, // between two blocks of a dish,
  STREET = 0.52, // and of two dishes
  EDGE = 0.13, // no block is nearer to the line of a ring
  TURNS = 3200;
let seed = +(process.argv[3] ?? 5);
const rnd = () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646,
  hyp = Math.hypot,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const others = spot(D.ways.others),
  own = spot(D.ways.all),
  // by the rule of the film; where the program itself brought it lies 0.26 beside this
  middle5 = others.map((v, k) => v + FIVE * (D.ways.photos.reduce((a, p) => a + spot(p)[k], 0) / D.ways.photos.length - v)),
  discs = [
    [[[0, 0], new Set(D.found.before), 1]],
    [
      [[0, 0], new Set(D.found.stay), 1],
      [others, new Set(D.found.others), 0.3],
      [middle5, new Set(D.found.five), 0.3],
    ],
  ],
  members = D.names.map((_, k) => D.kind.flatMap((v, i) => (v === k ? [i] : [])));

/* the quarters: 23 of them round the pin, those with many near photos close to it, alike ones side by side */
const lots = [];
for (let r = 0; r < 3; r++)
  for (let k = 0, n = [5, 7, 11][r]; k < n; k++) {
    const a = r === 0 ? [-0.88, 0.4, 1.57, 2.74, 4.02][k] : Math.PI * (r === 1 ? ((k + 0.5) / n) * 1.4 - 0.2 : ((k + 0.5) / n) * 1.16 - 0.08);
    lots.push([[5.2, 11, 16.6][r] * Math.cos(a) * [1, 1.1, 1.14][r], [4.4, 7.4, 12.6][r] * Math.sin(a) + 0.4]);
  }
const dishes = D.names.map((_, k) => k).filter((k) => k !== PIZZA),
  pull = members.map((m) => m.reduce((s, i) => s + (D.found.before.includes(i) || D.found.stay.includes(i) ? 1 : 0) + 6 / (20 + i), 0));
function lay(sims, start) {
  const at = start ?? lots.map((_, i) => dishes[i] ?? -1),
    cost = () => {
      let c = 0;
      at.forEach((k, i) => {
        if (k < 0) return;
        c += pull[k] * hyp(...lots[i]) * 0.55;
        at.forEach((q, j) => j < i && q >= 0 && (c += Math.max(0, sims[k][q]) * hyp(lots[i][0] - lots[j][0], lots[i][1] - lots[j][1])));
      });
      return c;
    };
  let c = cost();
  for (let n = 0; n < 30000; n++) {
    const [i, j] = [rnd(), rnd()].map((v) => Math.floor(v * lots.length));
    [at[i], at[j]] = [at[j], at[i]];
    const z = cost();
    if (z <= c || rnd() < Math.exp((c - z) / (3 * (1 - n / 30000) + 1e-3))) c = z;
    else [at[i], at[j]] = [at[j], at[i]];
  }
  return at;
}
const plan = lay(sim[0]);
/** The middle of a dish: the quarter goes on by the way of all others. */
const middle = (k, s) => {
  if (k === PIZZA) return s ? own : [0, 0];
  const [x, y] = lots[plan.indexOf(k)];
  return [x + s * others[0], y + s * others[1]];
};

/** A pizza has its place in the quarter: before, the pin stands in the middle of a long one; the update brings it to the far side of the ring. */
const goal = (i, s) => {
  const inside = discs[s][0][1].has(i) || (s && discs[1][2][1].has(i));
  if (s) return inside ? own : own.map((v) => (v / hyp(...own)) * (R + 2.3));
  return inside ? [0, 0] : [(i % 2 ? 1 : -1) * (R + 2.2), 0];
};

/* ---------- the places ---------- */
const half = Array.from({ length: N }, (_, i) => side(i, D.kind[i] === PIZZA) / 2);
function keep(p, i, s) {
  for (let n = 0; n < 3; n++)
    for (const [[x, y], set, e] of discs[s]) {
      const d = hyp(p[0] - x, p[1] - y) || 1,
        m = half[i] * 1.12 * e + EDGE * e,
        to = set.has(i) ? Math.min(d, R - m) : Math.max(d, R + m);
      p[0] = x + ((p[0] - x) * to) / d;
      p[1] = y + ((p[1] - y) * to) / d;
    }
}
const right = (p, i, s) => discs[s].every(([[x, y], set]) => hyp(p[0] - x, p[1] - y) < R === set.has(i));
/** The table ends in front; at the sides and behind it fades. */
const front = (x) => -6.1 + 0.02 * Math.max(0, Math.abs(x) - 4) ** 2;
const spots = [0, 1].map((s) => {
  const P = Array.from({ length: N }, (_, i) => {
    const m = middle(D.kind[i], s);
    let p,
      far = 1;
    do {
      far += 0.05;
      p = [m[0] + (rnd() - 0.5) * 3 * far, m[1] + (rnd() - 0.5) * 3 * far];
      if (D.kind[i] === PIZZA) {
        const c = goal(i, s);
        p = [c[0] + (rnd() - 0.5) * (s ? 4 : 5) * far, c[1] + (rnd() - 0.5) * 2 * far];
      }
      if (far > 20) keep(p, i, s);
    } while (!right(p, i, s) && far < 21);
    return p;
  });
  for (let turn = 0; turn < TURNS; turn++) {
    const go = P.map(() => [0, 0]),
      end = turn / TURNS,
      cell = 1.7,
      map = new Map();
    P.forEach(([x, y], i) => {
      const key = Math.floor(x / cell) * 1000 + Math.floor(y / cell);
      map.has(key) ? map.get(key).push(i) : map.set(key, [i]);
    });
    P.forEach(([x, y], i) => {
      const cx = Math.floor(x / cell),
        cy = Math.floor(y / cell);
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const j of map.get((cx + a) * 1000 + cy + b) ?? []) {
            if (j >= i) continue;
            const dx = x - P[j][0],
              dy = y - P[j][1],
              same = D.kind[i] === D.kind[j],
              gap = half[i] + half[j] + (same ? ALLEY : STREET * (0.35 + 0.65 * Math.min(1, half[i] + half[j]))) * (end > 0.8 ? 0.85 : 0.3 + 0.7 * end),
              ox = gap - Math.abs(dx),
              oy = gap - Math.abs(dy);
            if (ox <= 0 || oy <= 0) continue;
            const k = ox < oy ? 0 : 1,
              by = (end > 0.8 ? 0.5 : 0.42) * Math.min(ox, oy) * Math.sign([dx, dy][k] || 1);
            go[i][k] += by;
            go[j][k] -= by;
          }
    });
    const w = end > 0.75 ? 0 : 0.016 * (1 - 0.8 * end);
    P.forEach((p, i) => {
      const k = D.kind[i],
        m = k === PIZZA ? goal(i, s) : middle(k, s),
        dx = m[0] - p[0],
        dy = m[1] - p[1];
      if (k === PIZZA) {
        go[i][0] += dx * w * (s ? 1 : 0.5);
        go[i][1] += dy * w * (s ? 1.4 : 2.4);
      } else {
        go[i][0] += dx * w;
        go[i][1] += dy * w;
        // the near ones to the side of the pin
        const l = hyp(...p) || 1;
        for (const q of [0, 1]) go[i][q] -= ((p[q] / l) * half[i] - (p[q] / l) * 0.3) * 0.12 * (1 - end);
      }
      for (const q of [0, 1]) p[q] += clamp(go[i][q], -0.6, 0.6) + (end < 0.5 ? (rnd() - 0.5) * 0.25 * (1 - 2 * end) : 0);
      p[1] = Math.max(p[1], front(p[0]) + half[i]);
      keep(p, i, s);
      const l = hyp(...p);
      if (l < 0.42 + half[i]) for (const q of [0, 1]) p[q] *= (0.42 + half[i]) / (l || 1); // the pin stands on the paper
    });
  }
  // where it is still too narrow, a block looks for a better place not far away
  const tight = (i, x, y) => {
    let c = 0;
    for (let j = 0; j < N; j++) {
      if (j === i) continue;
      const o = half[i] + half[j] + 0.04 - Math.max(Math.abs(x - P[j][0]), Math.abs(y - P[j][1]));
      if (o > 0) c += o;
    }
    return c;
  };
  for (let round = 0; round < 80; round++) {
    let any = false;
    for (let i = 0; i < N; i++) {
      let best = tight(i, ...P[i]);
      if (best < 0.045) continue;
      any = true;
      const from = P[i].slice(),
        reach = 0.6 + 0.08 * round;
      for (let n = 0; n < 420; n++) {
        const p = [from[0] + (rnd() - 0.5) * 2 * reach, from[1] + (rnd() - 0.5) * 2 * reach],
          before = p.slice();
        keep(p, i, s);
        if (hyp(p[0] - before[0], p[1] - before[1]) > 1 || !right(p, i, s) || hyp(...p) < 0.36 + half[i] || p[1] < front(p[0]) + half[i]) continue;
        const c = tight(i, ...p) + 0.02 * hyp(p[0] - from[0], p[1] - from[1]);
        if (c < best) ((best = c), (P[i] = p));
      }
    }
    if (!any) break;
  }
  return P;
});
/* two of a dish in the same parts change places if that makes their ways shorter */
const group = (i, s) => discs[s].map(([, set]) => +set.has(i)).join('');
for (let any = true, turn = 0; any && turn < 80; turn++) {
  any = false;
  for (const m of members)
    for (const i of m)
      for (const j of m) {
        if (j >= i || Math.abs(half[i] - half[j]) > 0.035) continue;
        for (const s of [0, 1]) {
          if (group(i, s) !== group(j, s)) continue;
          const a = spots[s],
            z = spots[1 - s],
            d = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
          if (d(a[i], z[j]) + d(a[j], z[i]) < d(a[i], z[i]) + d(a[j], z[j]) - 1e-6) ([a[i], a[j]] = [a[j], a[i]], (any = true));
        }
      }
}
D.table = spots.map((l) => l.flatMap((p) => p.map((v) => Math.round(100 * v))));
writeFileSync(file, JSON.stringify(D));
const wrong = spots.map((P, s) => P.filter((p, i) => !right(p, i, s)).length),
  over = spots.map((P) => P.reduce((n, p, i) => n + P.slice(0, i).filter((q, j) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) < half[i] + half[j] - 0.02).length, 0)),
  box = spots.map((P) => [0, 1].flatMap((k) => [Math.min(...P.map((p) => p[k])), Math.max(...P.map((p) => p[k]))].map((v) => +v.toFixed(1)))),
  far = spots[0].map((p, i) => hyp(p[0] - spots[1][i][0], p[1] - spots[1][i][1])).sort((a, b) => a - b);
console.log({ wrong, over, box, way: [0.1, 0.5, 0.9, 1].map((q) => +far[Math.floor(q * (N - 1))].toFixed(1)) });
