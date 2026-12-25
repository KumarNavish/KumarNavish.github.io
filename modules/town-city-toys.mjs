/* The two example areas of the deliveries as wooden toys: houses, tall houses, cars, parking places, trees and the driver, all along the real streets of the area.
 * city-ways.mjs says where they stand (drawn). There y goes down, as on a screen; here it is turned over once, for the table. */
import { mix } from './stage.mjs';
import { dice } from './nature.mjs';
import { STREET } from './city.mjs';
import { CLEAR } from './city-ways.mjs';
import { outside, pieces } from './houses.mjs';
import { slab } from './town-city.mjs';
import { linear, plate, tube } from './town-pieces.mjs';

const WHITE = [0.93, 0.92, 0.88],
  GLASS = linear('#27407f'),
  BLUE = linear('#2f57c8'),
  RED = linear('#d63f28'),
  LEAF = linear('#5c9a68'),
  WALLS = ['#f3e3c3', '#e9b45a', '#d98a5c', '#efd2a0', '#c9684a'].map(linear),
  CARS = ['#f4f1ea', '#e8b23c', '#2b3f8c', '#cf3524', '#8fb0ee'].map(linear);

/** What `draw` makes around 0 is put where the body stands, and the plan is turned over: north goes away from the one who looks. */
function put(o, { x, y, a }, draw) {
  const t = [],
    [c, s] = [Math.cos(a), Math.sin(a)];
  draw(t);
  for (let i = 0; i < t.length; i += 30)
    for (const k of [0, 20, 10]) {
      const [p, q, z, n, m, l, ...rest] = t.slice(i + k, i + k + 10);
      o.push(x + c * p - s * q, -(y + s * p + c * q), z, c * n - s * m, -(s * n + c * m), l, ...rest);
    }
}
/** The same with x and y changed: for shapes that are long the other way. */
const across = (o, draw) => {
  const t = [];
  draw(t);
  for (let i = 0; i < t.length; i += 30) for (const k of [0, 20, 10]) ((v) => o.push(v[1], v[0], v[2], v[4], v[3], ...v.slice(5)))(t.slice(i + k, i + k + 10));
};
const box = (o, w, d, z, h, e, colour, gloss) => slab(o, [[-w / 2, z], [w / 2, z], [w / 2, z + h], [-w / 2, z + h]], d / 2, e, colour, gloss); // prettier-ignore
/** Windows (and doors) on the four walls of a body: s from -1 to 1 along the wall. */
function pane(o, w, d, wall, s, z, wide, high, colour) {
  const e = 0.004,
    long = wall < 2 ? w : d,
    m = (s * long) / 2,
    at = (u, v) => [[u, -d / 2 - e, v], [u, d / 2 + e, v], [-w / 2 - e, u, v], [w / 2 + e, u, v]][wall]; // prettier-ignore
  plate(o, [at(m - wide / 2, z), at(m + wide / 2, z), at(m + wide / 2, z + high), at(m - wide / 2, z + high)], [[0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0]][wall], colour, 0.7); // prettier-ignore
}
function house(o, { w, d, h, roof }, roll) {
  box(o, w, d, 0, h, 0.014, WHITE, 0.3);
  across(o, (t) => slab(t, [[-d / 2 - 0.055, h - 0.012], [d / 2 + 0.055, h - 0.012], [0.012, h + roof + 0.05], [-0.012, h + roof + 0.05]], w / 2 + 0.045, 0.014, BLUE, 0.34)); // prettier-ignore
  put(o, { x: 0.27 * w, y: -0.12 * d, a: 0 }, (t) => box(t, 0.085, 0.085, h + 0.02, roof + 0.05, 0.01, linear('#c9684a'), 0.3));
  pane(o, w, d, 0, 0, 0, 0.13, 0.22, RED);
  for (const s of [-0.62, 0.62]) for (const wall of [0, 1]) pane(o, w, d, wall, s, 0.12, 0.11, 0.12, GLASS);
  for (const wall of [2, 3]) pane(o, w, d, wall, 0, 0.12, 0.11, 0.12, GLASS);
  return roll;
}
function flat(o, { w, d, h }, roll) {
  const wall = WALLS[Math.floor(roll() * WALLS.length)];
  box(o, w, d, 0, h, 0.014, wall, 0.3);
  box(o, w + 0.07, d + 0.07, h, 0.05, 0.014, RED, 0.34);
  put(o, { x: w * roll.between(-0.28, 0.28), y: 0, a: 0 }, (t) => box(t, 0.2, 0.2, h + 0.05, 0.12, 0.012, WHITE, 0.3));
  const rows = Math.max(1, Math.floor((h - 0.06) / 0.24));
  for (const k of [0, 1, 2, 3]) {
    const n = Math.max(1, Math.floor((k < 2 ? w : d) / 0.23));
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < n; i++) {
        const door = k === 0 && r === 0 && i === Math.floor(n / 2);
        pane(o, w, d, k, (2 * i + 1) / n - 1, door ? 0 : 0.07 + (r * (h - 0.06)) / rows, door ? 0.15 : 0.1, door ? 0.21 : 0.13, door ? linear('#1b2a63') : GLASS);
      }
  }
}
function car(o, { w, d }, roll) {
  const c = CARS[Math.floor(roll() * CARS.length)];
  slab(o, [[-w / 2, 0.035], [w / 2, 0.035], [w / 2, 0.095], [w * 0.22, 0.11], [w * 0.1, 0.165], [-w * 0.32, 0.165], [-w * 0.42, 0.11], [-w / 2, 0.1]], d / 2, 0.014, c, 0.6); // prettier-ignore
  for (const s of [-1, 1]) {
    plate(o, [[-0.3 * w, 0.112], [0.16 * w, 0.112], [0.07 * w, 0.152], [-0.29 * w, 0.152]].map(([x, z]) => [x, (s * d) / 2 + s * 0.003, z]), [0, s, 0], GLASS, 0.8); // prettier-ignore
    for (const x of [-0.29, 0.29]) tube(o, [[x * w, s * (d / 2 - 0.03), 0.04, 0], [x * w, s * (d / 2 - 0.03), 0.04, 0.04], [x * w, s * (d / 2 + 0.008), 0.04, 0.036], [x * w, s * (d / 2 + 0.008), 0.04, 0]], [0.03, 0.035, 0.06], 0.4, 10); // prettier-ignore
  }
}
/** A blue tile with a white P: it is read from the front of the table, however the street runs. */
function lot(o, b) {
  put(o, b, (t) => box(t, b.w, b.d, 0, 0.05, 0.014, BLUE, 0.4));
  put(o, { ...b, a: 0 }, (t) => {
    const z = 0.056,
      flat = (p) => plate(t, p.map(([x, y]) => [x, y, z]), [0, 0, 1], [0.97, 0.98, 1], 0.4), // prettier-ignore
      arc = (r, k) => ((a) => [0.02 + r * Math.cos(a), -0.115 + r * Math.sin(a)])(-Math.PI / 2 + (k / 10) * Math.PI);
    flat([[-0.16, -0.28], [-0.07, -0.28], [-0.07, 0.29], [-0.16, 0.29]]);
    flat([[-0.08, -0.28], [0.03, -0.28], [0.03, -0.195], [-0.08, -0.195]]);
    flat([[-0.08, -0.035], [0.03, -0.035], [0.03, 0.05], [-0.08, 0.05]]);
    for (let k = 0; k < 10; k++) flat([arc(0.165, k), arc(0.165, k + 1), arc(0.08, k + 1), arc(0.08, k)]);
  });
}
function tree(o, x, y, size) {
  tube(o, [[x, -y, 0, 0.03], [x, -y, 0.12 * size, 0.03]], linear('#a9743d'), 0.3, 8);
  tube(o, [[x, -y, 0.1 * size, 0], [x, -y, 0.11 * size, 0.17 * size], [x, -y, 0.15 * size, 0.18 * size], [x, -y, 0.58 * size, 0.03], [x, -y, 0.61 * size, 0]], LEAF, 0.32, 14); // prettier-ignore
}
const far = ([a, b, c, d], x, y) => {
  const u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
  return Math.hypot(x - a - u * (c - a), y - b - u * (d - b));
};
/** Everything that stands on area k, in five handfuls, from the place [x, y] outwards: corners for town.mesh. The tall houses are handfuls of their own. */
export function stands(k, { bodies }, list, [X, Y]) {
  const roll = dice(31 + k),
    way = pieces(list),
    groups = Array.from({ length: 5 }, () => []),
    near = (o) => Math.min(4, Math.floor(Math.hypot(o.x - X, o.y - Y) / 2.1)),
    lots = [];
  for (const b of bodies) {
    if (b.sort === 'lot') lot(lots, b);
    else put(groups[b.sort === 'car' ? 0 : near(b)], b, (t) => (b.sort === 'house' ? house : b.sort === 'flat' ? flat : car)(t, b, roll));
  }
  for (let i = 0, n = 0; i < 900 && n < (k ? 9 : 34); i++) {
    const [x, y, size] = [roll.between(-7, 7), roll.between(-7.4, 7.4), roll.between(0.75, 1.2)];
    if (outside(x, y) > -0.35 || way.some((s) => far(s, x, y) < s[4] + 0.2) || bodies.some((b) => Math.hypot(b.x - x, b.y - y) < b.w / 2 + 0.24) || CLEAR[k].some(([a, b, r]) => Math.hypot(a - x, b - y) < r)) continue;
    tree(groups[near({ x, y })], x, y, size);
    n++;
  }
  return { groups: groups.filter((g) => g.length), lots };
}
/** The streets of an area, lying flat. colour(kind): of each street. */
export function ways_(list, colour) {
  const o = [];
  for (const { kind, at } of [...list].sort((a, b) => a.kind - b.kind)) {
    const half = STREET[kind] / 2,
      z = 0.012 + 0.003 * kind,
      c = colour(kind),
      up = (p) => plate(o, p.map(([x, y]) => [x, -y, z]), [0, 0, 1], c, 0.4); // prettier-ignore
    for (const [a, b, X, Y] of pieces([{ kind, at }])) {
      const l = Math.hypot(X - a, Y - b),
        n = Math.max(1, Math.ceil(l / 0.12)),
        [p, q] = [(half * -(Y - b)) / (l || 1), (half * (X - a)) / (l || 1)],
        on = (u) => outside(mix(a, X, u), mix(b, Y, u)) < -0.1 - half;
      if (l < 1e-6) continue;
      for (let i = 0; i < n; i++) {
        let j = i;
        if (!on(i / n)) continue;
        while (j < n && on((j + 1) / n)) j++;
        if (j > i) up([[mix(a, X, i / n) - p, mix(b, Y, i / n) - q], [mix(a, X, j / n) - p, mix(b, Y, j / n) - q], [mix(a, X, j / n) + p, mix(b, Y, j / n) + q], [mix(a, X, i / n) + p, mix(b, Y, i / n) + q]]); // prettier-ignore
        i = j;
      }
      for (const [x, y] of [[a, b], [X, Y]]) if (outside(x, y) < -0.1 - half) up(Array.from({ length: 10 }, (_, i) => [x + half * Math.cos((i / 5) * Math.PI), y + half * Math.sin((i / 5) * Math.PI)])); // prettier-ignore
    }
  }
  return o;
}
/** The driver, a peg doll with a red cap, half a unit high; it looks along x. */
export function driver() {
  const o = [],
    skin = linear('#f6d3a2'),
    ball = (z, r, colour, from = 0, to = Math.PI) => tube(o, Array.from({ length: 11 }, (_, k) => ((a) => [0, 0, z - r * Math.cos(a), Math.max(0, r * Math.sin(a))])(mix(from, to, k / 10))), colour, 0.5, 20); // prettier-ignore
  tube(o, [[0, 0, 0, 0], [0, 0, 0, 0.1], [0, 0, 0.16, 0.1], [0, 0, 0.29, 0.07], [0, 0, 0.32, 0.03], [0, 0, 0.33, 0]], linear('#24367f'), 0.5, 20);
  ball(0.4, 0.092, skin);
  ball(0.405, 0.1, RED, 1.65, Math.PI);
  slab(o, [[0.05, 0.415], [0.16, 0.41], [0.16, 0.425], [0.05, 0.43]], 0.07, 0.005, RED, 0.5); // prettier-ignore
  return o;
}
