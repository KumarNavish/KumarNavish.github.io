/* The two example areas of the deliveries, one of homes and one of the busy city: the streets that the van takes, where it stands, the way to the door, and the
 * houses, cars and parking places beside them (drawn). In units of the map, 25 metres; y goes down, as on a screen. No browser needed. */
import { mix } from './stage.mjs';
import { chance } from './film.mjs';
import { SIDE } from './city.mjs';
import { area, outside, pieces } from './houses.mjs';
import { drive, road } from './van.mjs';

export const HERO = 676, // its streets are those of the example of a city area,
  HOME = 399; // and of the one with homes
const // where the van drives among homes and in the city: the streets it takes, where it starts and where it stands; 0 to 255 is 450 metres
  ROUTES = [[[110, 161], [190, 140], [233, 128]], [[18, 165], [127, 87], [207, 182], [91, 288]]],
  FROM = [[125, 157], [40, 149]],
  STOPS = [[160, 148], [183, 153]];
export const onTile = (p) => p.map((v) => (v / 255 - 0.5) * SIDE),
  ways = ROUTES.map((l) => road(l.map(onTile))),
  along = (k, p) => {
    const [x, y] = onTile(p);
    let best = 0,
      far = Infinity;
    for (let s = 0; s < ways[k].long; s += 0.02) {
      const [a, c] = ways[k].at(s),
        d = Math.hypot(a - x, c - y);
      if (d < far) [far, best] = [d, s];
    }
    return best;
  },
  BEGIN = FROM.map((p, k) => along(k, p)),
  PLACE = STOPS.map((p, k) => along(k, p)),
  DOOR = along(1, [96, 109]) + 3.2, // the door in the city, that the van must pass
  CLOSE = along(1, [56, 136]),
  HOW = { go: 7, brake: 8, side: 12 },
  LEGS = ways.map((w, k) => drive(w, BEGIN[k], PLACE[k], HOW));
/** Beside way k at s: the point `off` from its middle, on the far side of the street; and how a house stands there with its door to the street. */
export const beside = (k, s, off) => {
    const [x, y] = ways[k].at(s),
      [X, Y] = ways[k].at(s + 0.1),
      l = Math.hypot(X - x, Y - y),
      n = [(Y - y) / l, -(X - x) / l];
    return { x: x + n[0] * off, y: y + n[1] * off, a: Math.atan2(-n[0], n[1]), n };
  },
  KERB = 0.44, // where the driver walks
  DOORS = [PLACE[0] + 0.8, DOOR],
  house = (k, s, o) => ({ ...o, ...(({ x, y, a }) => ({ x, y, a }))(beside(k, s, 0.5 + o.d / 2)) }),
  // the two houses that get a parcel, and the cars that stand before the second
  TARGETS = [house(0, DOORS[0], { sort: 'house', w: 0.95, d: 0.62, h: 0.42, roof: 0.26 }), house(1, DOORS[1], { sort: 'flat', w: 1.5, d: 0.85, h: 1.05, roof: 0 })],
  CARS = [-1.05, -0.5, 0.05, 0.6, 1.15, 1.7].flatMap((q, i) => [0.27, -0.27].map((off, j) => ({ sort: 'car', ...beside(1, DOORS[1] + q + 0.06 * chance(i, j), off), w: 0.42, d: 0.19, h: 0.13, roof: 0 }))),
  // where nothing else may stand, so that the street is seen
  CLEAR = [0, 1].map((k) => {
    const [a, z] = k ? [CLOSE, PLACE[1]] : [BEGIN[0] - 0.5, PLACE[0] + 1.6];
    return [...Array.from({ length: 26 }, (_, i) => beside(k, mix(a, z, i / 25), -0.85)).map((o) => [o.x, o.y, k ? 0.62 : 0.8]), ...Array.from({ length: 16 }, (_, i) => beside(k, k ? z - i * 0.2 : z - 0.4 + i * 0.1, KERB)).map((o) => [o.x, o.y, 0.3]), [TARGETS[k].x, TARGETS[k].y + 0.5, 1.25]];
  }),
  // the way from the van to the door, as points
  PATHS = [0, 1].map((k) => {
    const from = PLACE[k] - 0.1,
      to = DOORS[k],
      row = Array.from({ length: 13 }, (_, i) => beside(k, mix(from, to, i / 12), KERB));
    return road([...(k ? [beside(k, from, 0.26)] : []), ...row, beside(k, to, 0.56)].map((o) => [o.x, o.y]).filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.01), 0.05);
  });
/** What stands in the two areas. lists: the streets as in the file. */
export function examples(lists) {
  const all = [area(lists[HOME], 'homes', 11, { free: CLEAR[0], put: [TARGETS[0]], taken: [TARGETS[0].x, TARGETS[0].y, 2.2] }), area(lists[HERO], 'city', 5, { free: CLEAR[1], put: [TARGETS[1]], taken: [TARGETS[1].x, TARGETS[1].y, 4.3] })];
  all[1].bodies.push(...CARS);
  return all;
}
/** How many wide and small streets the map of each area shows. */
export const signs = (lists) =>
  lists.map((l) => {
    const seen = [new Set(), new Set()];
    for (const [x, y, X, Y, , kind, line] of pieces(l)) for (let u = 0; u <= 1; u += 0.1) if (outside(mix(x, X, u), mix(y, Y, u)) < -0.3) seen[+(kind < 4)].add(line);
    return seen.map((o) => o.size);
  });
