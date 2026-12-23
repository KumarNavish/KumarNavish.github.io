/* Cities, their clocks, and the notes that say how far to turn a watch between two of them. An hour is 30 degrees on the face of a clock. */
import { cyclesOf, spectrum, thinned } from './published-maths.mjs';

/** longitude, latitude, hours ahead of Greenwich on 23 December */
export const CITIES = {
  Basel: [7.6, 47.6, 1],
  'New York': [-74, 40.7, -5],
  'Los Angeles': [-118.2, 34, -8],
  'São Paulo': [-46.6, -23.5, -3],
  Nairobi: [36.8, -1.3, 3],
  Kolkata: [88.4, 22.6, 5.5],
  Tokyo: [139.7, 35.7, 9],
  Sydney: [151.2, -33.9, 11],
};
export const START = 10 + 1 / 6; // it is ten past ten where a trip begins
export const face = (h) => ((((h + 6) % 12) + 12) % 12) - 6; // hours as a clock shows them: -6 to 6
export const time = (h) => {
  const m = ((Math.round(h * 60) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export const hours = (h) => `${Math.abs(h) % 1 ? Math.floor(Math.abs(h)) + '½' : Math.abs(h)} hour${Math.abs(h) === 1 ? '' : 's'}`;

/** names: the cities; links: [from, to, by how many hours the note is wrong today] */
export class Notes {
  constructor(names, links) {
    this.city = names.map((n) => ({ n, lon: CITIES[n][0], lat: CITIES[n][1], h: CITIES[n][2] }));
    this.links = links.map(([s, t, wrong]) => {
      const real = this.city[t].h - this.city[s].h;
      return { s, t, real, was: real + wrong };
    });
    this.old = this.links.map((l) => l.was);
    this.right = this.links.map((l) => l.real);
  }
  /** The notes as angles. h: the hours that they say now. */
  angles(h = this.old) {
    return this.links.map((l, k) => [l.s, l.t, 30 * h[k]]);
  }
  /** By how many hours a watch is turned from city a to city b. */
  step(a, b, h = this.old) {
    const k = this.links.findIndex((l) => (l.s === a && l.t === b) || (l.s === b && l.t === a));
    return this.links[k].s === a ? h[k] : -h[k];
  }
  /** What a watch says at every stop of a round trip, and back at its beginning. */
  walk(trip, h = this.old) {
    let w = START;
    return [w, ...trip.map((v, k) => (w += this.step(v, trip[(k + 1) % trip.length], h)))];
  }
  /** How many hours it is wrong at the end, on the face of a clock. */
  wrong(trip, h) {
    const e = face(this.walk(trip, h).at(-1) - START);
    return Math.abs(e) < 1e-9 ? 0 : e;
  }
}
/** Eight cities, 17 notes; two are left over from July. */
export const eight = () =>
  new Notes(
    ['Basel', 'New York', 'Los Angeles', 'São Paulo', 'Nairobi', 'Kolkata', 'Tokyo', 'Sydney'],
    [[0, 1, 0], [0, 3, -1], [0, 4, 0], [0, 5, 0], [0, 6, 0], [0, 7, -2], [1, 2, 0], [1, 3, 0], [1, 4, 0], [2, 3, 0], [2, 4, 0], [3, 4, 0], [3, 7, 0], [4, 5, 0], [4, 7, 0], [5, 7, 0], [6, 7, 0]],
  );
/** Every round trip between them, the shortest first. A round trip can begin in any of its cities. */
export const tripsOf = (n) =>
  cyclesOf(n.city.length, n.links.map((l) => [l.s, l.t])).map((c, k) => {
    const j = c[0] ? k % c.length : 0;
    return [...c.slice(j), ...c.slice(0, j)];
  });
/** The one number: 0 exactly when every round trip agrees. */
export const least = (n, h) => Math.max(0, spectrum(n.city.length, n.angles(h), true)[0]);

/** Seven cities, a note between any two, eight of them wrong by three hours. */
export const seven = () => {
  const wrong = { '0-3': -3, '0-4': 3, '1-3': 3, '1-4': -3, '2-3': -3, '2-5': 3, '3-4': -3, '5-6': 3 },
    links = [];
  for (let s = 0; s < 7; s++) for (let t = s + 1; t < 7; t++) links.push([s, t, wrong[`${s}-${t}`] ?? 0]);
  return new Notes(['Basel', 'Nairobi', 'Kolkata', 'New York', 'São Paulo', 'Sydney', 'Tokyo'], links);
};
/** All ways to leave cities out that still leave a round trip, the fewest first, and how many must go at least. */
export function leaving(n) {
  const r = thinned(n.city.length, n.angles());
  return { ...r, ways: r.ways.filter((w) => w.out <= n.city.length - 3) };
}
