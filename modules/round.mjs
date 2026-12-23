/* What the two films with the globe share: the globe beside its sheet, the cities on it, the ways between them, and the hand that turns it. */
import { LENS, clamp, fill, mix } from './stage.mjs';
import { freePart } from './film.mjs';
import { margins, settle, turnPart } from './turn.mjs';
import { height, onGlobe, turn, way } from './globe.mjs';

export const BLUE = [0.247, 0.357, 0.753],
  PALE = [0.66, 0.71, 0.88],
  RED = [0.812, 0.208, 0.09];
export const Hour = (h) => (((h % 12) + 12) % 12); // the place of the hour hand
export const soft = (t, a, z, s = 0.35) => clamp(Math.min((t - a) / s, (z - t) / s));
/** The scene fades into white under it: far where the camera is close to the globe (back = 0). */
export const white = (tall, back) => (tall ? { bottom: 142, soft: mix(150, 34, back) } : { bottom: 128, soft: mix(170, 36, back) });

/** A number that stands large on the floor, x its middle. Every figure keeps its place while the number runs. */
export function large(words, s, x, y, size, o = {}) {
  const wide = (c) => (c === '.' ? 0.27 : 0.6) * size,
    all = [...s].reduce((a, c) => a + wide(c), 0);
  let at = x - all / 2;
  for (const c of s) {
    words.push({ s: c, x: at + wide(c) / 2, y, size, align: 0.5, ...o });
    at += wide(c);
  }
}

export class Round {
  constructor(N) {
    this.N = N;
    this.ways = N.links.map((l) => way([N.city[l.s].lon, N.city[l.s].lat], [N.city[l.t].lon, N.city[l.t].lat]));
  }
  /** Where the globe and its sheet of W x T, with a line of words over it, lie in a window of this size. */
  lay(w, h, W, T, head) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h));
    if (tall) {
      // in the end a phone has the sentence to keep above the picture, and more lines under it
      free[1] += 14;
      free[3] -= 86;
    }
    const f = h / 2 / Math.tan((LENS * Math.PI) / 360),
      // how large the globe is seen at the end
      seen = tall ? clamp(((free[3] / free[2]) * W - T - head - 60) / 2, 230, 330) : 250,
      all = tall ? [W, 2 * seen + 80 + head + T] : [2 * seen + 74 + W, T + head],
      last = turnPart(w, h),
      end = settle(last, free, ...all),
      D = f / end.zoom;
    let r = seen,
      up;
    for (let k = 0; k < 30; k++) {
      up = 1.2 * r;
      r = (seen * Math.sqrt((D - up) ** 2 - r * r)) / D;
    }
    const k = (D - up) / D,
      [X, Y] = tall ? [0, -all[1] / 2 + seen + 30] : [-all[0] / 2 + seen, 0];
    // it is high: from the camera it is seen farther out than it is
    this.globe = { x: mix(end.x, X, k), y: mix(end.y, Y, k), z: up, r, turn: null, alpha: 1, links: [] };
    this.top = up + r;
    this.end = end;
    this.low = margins(last, h).bottom; // so high the white stands under the scene in the end
    this.type = last.two / end.zoom;
    this.sheet = tall ? [0, all[1] / 2 - T / 2] : [all[0] / 2 - W / 2, head / 2];
    return free;
  }
  /** Two kinds of shots: near the top of the globe, a w x h piece of it, and the whole globe, s times as much as it needs. */
  lenses() {
    const { x, y, z, r } = this.globe,
      { free, tall } = this;
    return {
      near: (w, h, dx, dy, o) => ({ x: x + dx, y: y + dy, z: this.top, zoom: tall ? fill(free, w * 0.5, h * 0.9) : fill(free, w, h), ...o, blur: (o.blur ?? 50) * (tall ? 0.6 : 1) }),
      whole: (s, o) => ({ x, y, z, zoom: Math.min(free[2] / (2 * r * s), free[3] / (2 * r * s)) * 0.98, ...o }),
    };
  }
  link(p, q) {
    const k = this.N.links.findIndex((l) => (l.s === p && l.t === q) || (l.s === q && l.t === p));
    return [k, this.N.links[k].s === p];
  }
  /** u of the way from city p to city q: longitude, latitude, and how high, in radii. */
  fly(p, q, u) {
    const [k, there] = this.link(p, q),
      v = there ? u : 1 - u;
    return [...this.ways[k].at(v), height(this.ways[k], v)];
  }
  /** A point over the ground, lon, lat, and up radii, as it stands in the room; and the way out there. */
  over(m, lon, lat, up = 0) {
    const g = this.globe,
      n = turn(m, onGlobe(lon, lat));
    return [g.x + n[0] * g.r * (1 + up), g.y + n[1] * g.r * (1 + up), g.z + n[2] * g.r * (1 + up), n];
  }
  /** The two directions of a clock that lies on the ground there, twelve to the north. */
  lying(m, lon, lat) {
    const [ax, ay, az] = turn(m, [-Math.sin((lon * Math.PI) / 180), Math.cos((lon * Math.PI) / 180), 0]),
      n = turn(m, onGlobe(lon, lat));
    return { ax, ay, az, bx: n[1] * az - n[2] * ay, by: n[2] * ax - n[0] * az, bz: n[0] * ay - n[1] * ax };
  }
  /* ---------- the hand on the globe ---------- */
  /** True if a point of the screen lies on the globe. */
  onBall(e, lens) {
    const g = this.globe,
      [x, y, k] = lens.see(g.x, g.y, g.z);
    return Math.hypot(x - e.clientX, y - e.clientY) < g.r * k * 1.05;
  }
  seize(e) {
    const h = this.hand;
    h.from = [e.clientX, e.clientY, h.lon, h.lat];
  }
  spin(e, lens) {
    const h = this.hand,
      g = this.globe,
      [x, y, lon, lat] = h.from,
      k = 57.3 / (g.r * lens.see(g.x, g.y, g.z)[2]);
    h.lon = lon - (e.clientX - x) * k;
    h.lat = clamp(lat + (e.clientY - y) * k, -60, 70);
  }
}
