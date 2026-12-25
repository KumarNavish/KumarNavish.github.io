/* Two example areas as small models: along their real streets stand houses, blocks of flats, parked cars and parking places, which are made up.
 * Worked out once from a seed, in units of the map (25 metres). town-city-toys.mjs builds them. */
import { mix } from './stage.mjs';
import { dice } from './nature.mjs';
import { SIDE, STREET } from './city.mjs';

const EDGE = 7.16, // from the middle of an area to its side
  FLAT = 0.953;
/** How far a point is outside the six-sided area (below 0: inside). */
export const outside = (x, y) => Math.max(Math.abs(x), Math.abs(x) * 0.5 + (Math.abs(y) / FLAT) * 0.8660254) - EDGE;
const unit = (v) => (v / 255 - 0.5) * SIDE;
/** The straight pieces of all streets of an area: [x, y, X, Y, half their width, kind, number of the line]. */
export const pieces = (lines) =>
  lines.flatMap(({ kind, at }, n) => Array.from({ length: at.length / 2 - 1 }, (_, i) => [...Array.from(at.subarray(2 * i, 2 * i + 4), unit), STREET[kind] / 2, kind, n]));
const beside = ([a, b, c, d], x, y) => {
  const u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
  return Math.hypot(x - a - u * (c - a), y - b - u * (d - b));
};
/** Points over the ground of a body, its corners among them. */
const ground = ({ x, y, a, w, d }, more = 0) => {
  const c = Math.cos(a),
    s = Math.sin(a),
    out = [];
  for (let i = -6; i <= 6; i++) for (let j = -3; j <= 3; j++) {
    const p = (i / 12) * (w + more),
      q = (j / 6) * (d + more);
    out.push([x + c * p - s * q, y + s * p + c * q]);
  }
  return out;
};
const within = ({ x, y, a, w, d }, [p, q], more) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return Math.abs(c * (p - x) + s * (q - y)) < w / 2 + more && Math.abs(-s * (p - x) + c * (q - y)) < d / 2 + more;
};
const touch = (a, b, more) => Math.hypot(a.x - b.x, a.y - b.y) < (a.w + b.w) / 2 + 1 && (ground(a).some((p) => within(b, p, more)) || ground(b).some((p) => within(a, p, more)));

/** The part of a straight piece that lies in the area, as a flat body, or null. */
const inside = ([a, b, c, d, half, , line]) => {
  const N = 200,
    on = Array.from({ length: N + 1 }, (_, i) => i / N).filter((u) => outside(mix(a, c, u), mix(b, d, u)) < -0.05);
  if (on.length < 2) return null;
  const [u, v] = [on[0], on.at(-1)],
    l = Math.hypot(c - a, d - b);
  return { x: mix(a, c, (u + v) / 2), y: mix(b, d, (u + v) / 2), a: Math.atan2(d - b, c - a), w: l * (v - u), d: half * 1.5, line };
};

/** What stands in the two kinds of areas: how wide, deep and high a body is (least, most), how far apart, and how many parking places. */
const KINDS = {
  homes: { w: [0.62, 0.78], d: [0.5, 0.58], h: [0.3, 0.36], roof: 0.2, gap: 0.3, back: 0.2, lots: 7, flats: 0.03 },
  city: { w: [1.0, 1.9], d: [0.72, 0.9], h: [0.5, 1.1], roof: 0, gap: 0.14, back: 0.16, lots: 3, flats: 0.9 },
};
/** An area: { bodies: [{ sort: 'house' | 'flat' | 'lot', x, y, a, w, d, h, roof }], wide: pieces of the wide roads, count }. free: places [x, y, r] where nothing may stand; taken: one round which there is no parking place. */
export function area(lines, name, seed, { free = [], put = [], taken = [0, 0, 0] } = {}) {
  const k = KINDS[name],
    roll = dice(seed),
    way = pieces(lines),
    bodies = [],
    fits = (o, more, room) =>
      ground(o, more).every(([x, y]) => outside(x, y) < -0.22 && way.every((s) => beside(s, x, y) > s[4] + room) && free.every(([a, b, r]) => Math.hypot(a - x, b - y) > r)) && bodies.every((b) => !touch(o, b, more)),
    walk = (step, make) => {
      for (const s of way) {
        const [a, b, c, d, half, kind] = s,
          l = Math.hypot(c - a, d - b),
          spin = Math.atan2(d - b, c - a);
        if (kind < 2 || l < 0.5) continue;
        for (const side of [-1, 1]) for (let q = roll() * step; q < l; q += step) make({ x: mix(a, c, q / l), y: mix(b, d, q / l), a: spin, side, half });
      }
    },
    set = ({ x, y, a, side, half }, o, back) => {
      const off = half + back + o.d / 2;
      return { ...o, x: x - Math.sin(a) * side * off, y: y + Math.cos(a) * side * off, a: side < 0 ? a : a + Math.PI };
    };
  for (const o of put) bodies.push(o);
  // the parking places first, far from each other
  const lots = [];
  walk(0.5, (p) => lots.push(set(p, { sort: 'lot', w: 0.86, d: 0.86, h: 0, roof: 0 }, 0.12)));
  while (bodies.filter((b) => b.sort === 'lot').length < k.lots && lots.length) {
    const far = (o) => Math.min(9 + roll() * 0.01, ...bodies.filter((b) => b.sort === 'lot').map((b) => Math.hypot(b.x - o.x, b.y - o.y)), -1.6 * outside(o.x, o.y) + 0.5) - (Math.hypot(o.x - taken[0], o.y - taken[1]) < taken[2] ? 9 : 0),
      best = lots.map((o) => [far(o), o]).reduce((a, b) => (b[0] > a[0] ? b : a))[1];
    lots.splice(lots.indexOf(best), 1);
    if (fits(best, 0.05, 0.08)) bodies.push(best);
  }
  for (const small of [0, 1, 2])
    walk(0.12, (p) => {
      const flat = roll() < k.flats,
        kind = KINDS[flat ? 'city' : 'homes'],
        w = roll.between(...kind.w) * (flat ? 1 - 0.22 * small : 1),
        o = set(p, { sort: flat ? 'flat' : 'house', w, d: roll.between(...kind.d), h: roll.between(...kind.h) * (flat && name === 'homes' ? 0.6 : 1), roof: kind.roof }, kind.back + 0.05 * roll());
      if (fits(o, k.gap, 0.06)) bodies.push(o);
    });
  const wide = way.filter((s) => s[5] > 3).map(inside).filter(Boolean),
    of = (sort) => bodies.filter((b) => b.sort === sort).length;
  return { bodies, wide, count: { lot: of('lot'), house: of('house'), flat: of('flat'), wide: new Set(wide.map((o) => o.line)).size } };
}
