/* Cities, their clocks, and the notes that say how far to turn a watch between two of them. An hour is 30 degrees on the face of a clock. */
import { dice } from './nature.mjs';
import { cyclesOf, frustration, laplacian, spectrum } from './published-maths.mjs';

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
export const START = 10 + 1 / 6; // ten past ten: when a trip begins, if nobody says anything else
/** What time it is in Basel, in hours. */
export const basel = (now = new Date()) => {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now).split(':');
  return +h + +m / 60;
};
export const face = (h) => ((((h + 6) % 12) + 12) % 12) - 6; // hours as a clock shows them: -6 to 6
export const time = (h) => {
  const m = ((Math.round(h * 60) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export const hours = (h) => `${Math.abs(h) % 1 ? Math.floor(Math.abs(h)) + '½' : Math.abs(h)} hour${Math.abs(h) === 1 ? '' : 's'}`;

/** names: the cities, or guests { n, h } who came at the hour h; links: [from, to, by how many hours the note is wrong today] */
export class Notes {
  constructor(names, links) {
    this.start = START;
    this.city = names.map((n) => (n.n ? n : { n, lon: CITIES[n][0], lat: CITIES[n][1], h: CITIES[n][2] }));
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
    let w = this.start;
    return [w, ...trip.map((v, k) => (w += this.step(v, trip[(k + 1) % trip.length], h)))];
  }
  /** How many hours it is wrong at the end, on the face of a clock. */
  wrong(trip, h) {
    const e = face(this.walk(trip, h).at(-1) - this.start);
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
/**
 * What the number is. Every city may set its clock as it likes, so that the notes fit as well as they can (a clock may also count a
 * little more or less than another): the eigenvector of the smallest eigenvalue. turn: by how many hours each clock is set away from the
 * true time; rest: how many hours still do not fit, for each note; left: all rests together, which is the number itself.
 * all: the plain Laplacian, whose number is never larger than the guests that must go; otherwise the normalized one.
 */
export function fitted(n, h = n.old, all = false) {
  const N = n.city.length,
    links = n.angles(h),
    [A, B] = laplacian(N, links, !all),
    top = all ? 2 * N : 2, // no eigenvalue is larger
    deg = n.city.map((_, i) => links.filter(([s, t]) => s === i || t === i).length);
  // starting from the true times
  let x = n.city.map((c, i) => [Math.cos((c.h * Math.PI) / 6), -Math.sin((c.h * Math.PI) / 6)].map((v) => v * (all ? 1 : Math.sqrt(deg[i]))));
  for (let k = 0; k < 400; k++) {
    const y = x.map(([a, b], i) => {
        let r = top * a,
          s = top * b;
        for (let j = 0; j < N; j++) {
          r -= A[i][j] * x[j][0] - B[i][j] * x[j][1];
          s -= A[i][j] * x[j][1] + B[i][j] * x[j][0];
        }
        return [r, s];
      }),
      l = Math.hypot(...y.flat()),
      far = Math.max(...y.map(([a, b], i) => Math.hypot(a / l - x[i][0], b / l - x[i][1])));
    x = y.map(([a, b]) => [a / l, b / l]);
    if (far < 1e-13) break;
  }
  if (!all) x = x.map((v, i) => v.map((q) => q / Math.sqrt(deg[i])));
  let turn = x.map(([a, b], i) => face((-Math.atan2(b, a) * 6) / Math.PI - n.city[i].h));
  // all clocks together may be turned as one likes: they stay as near to the true time as they can
  const off = turn[0],
    near = turn.map((v) => face(v - off)),
    mean = near.reduce((s, v) => s + v, 0) / N;
  turn = near.map((v) => (Math.abs(v - mean) < 1e-9 ? 0 : v - mean));
  let left = 0;
  const rest = n.links.map((l, k) => {
    const a = (h[k] * Math.PI) / 6,
      [p, q] = [x[l.s], x[l.t]];
    left += (p[0] - Math.cos(a) * q[0] + Math.sin(a) * q[1]) ** 2 + (p[1] - Math.cos(a) * q[1] - Math.sin(a) * q[0]) ** 2;
    const r = face(turn[l.t] - turn[l.s] + l.real - h[k]);
    return Math.abs(r) < 1e-7 ? 0 : r;
  });
  const by = x.reduce((s, v, i) => s + (all ? 1 : deg[i]) * (v[0] ** 2 + v[1] ** 2), 0);
  return { turn, rest, left: left / by };
}

/** Seven guests of a party. Any two of them say how many hours the one came after the other; eight of these 21 are wrong by three hours. */
const GUESTS = [
  ['Anna', 'Omar', 'Ben', 'Mei', 'Carla', 'Luis', 'Zoe'],
  ['Sara', 'Ivan', 'Maya', 'Tom', 'Aiko', 'Paul', 'Nina'],
  ['Lea', 'Amir', 'Rosa', 'Max', 'Yuna', 'Ella', 'Hugo'],
  ['Ines', 'Ravi', 'Kim', 'Nora', 'Jack', 'Lina', 'Emil'],
  ['Mia', 'Leo', 'Aida', 'Finn', 'Ana', 'Kofi', 'Elsa'],
];
const HOURS = [0, 1, 2, 5, 3, 6, 4]; // when they came: so long after the first
const party = (k, wrong) => {
  const links = [];
  for (let s = 0; s < 7; s++) for (let t = s + 1; t < 7; t++) links.push([s, t, wrong[`${s}-${t}`] ?? 0]);
  return new Notes(GUESTS[k].map((n, i) => ({ n, h: HOURS[i] })), links);
};
export const seven = () => party(0, { '0-3': -3, '0-4': 3, '1-3': 3, '1-4': -3, '2-3': -3, '2-5': 3, '3-4': -3, '5-6': 3 });
/** Other parties, for the reader. In each, exactly one smallest group of guests spoils everything, and the number
 * says how large it is: the test counts it. */
const CALLS = [
  [[0, 1, 4], [0, 2, 2], [0, 4, -4], [2, 4, 5], [4, 6, 5]],
  [[0, 1, -5], [0, 2, -2], [0, 6, -2], [1, 2, -4], [1, 4, 1], [1, 6, -5], [2, 5, -5], [3, 6, 3], [4, 6, -5]],
  [[1, 2, 5], [2, 3, -1], [2, 5, 4], [4, 6, 4], [5, 6, -3]],
  [[0, 1, -4], [0, 5, 1], [1, 5, -4], [1, 6, 5], [4, 5, 5]],
];
export const others = CALLS.length;
export const calls = (k) => party(1 + (k % others), Object.fromEntries(CALLS[k % others].map(([a, b, wrong]) => [`${a}-${b}`, wrong])));
/** The same without the guests in gone (bits). kept: which of them are left; own: which of the links. */
export function without(n, gone) {
  const kept = n.city.map((_, v) => v).filter((v) => !((gone >> v) & 1)),
    own = n.links.map((_, k) => k).filter((k) => kept.includes(n.links[k].s) && kept.includes(n.links[k].t)),
    links = own.map((k) => ({ ...n.links[k], s: kept.indexOf(n.links[k].s), t: kept.indexOf(n.links[k].t) })),
    old = own.map((k) => n.old[k]);
  return { kept, own, links, old, city: kept.map((v) => n.city[v]), angles: (h = old) => links.map((l, k) => [l.s, l.t, 30 * h[k]]) };
}
/**
 * 160 made-up parties of seven guests. In each, one to four of them are wrong: a statement about any of these is wrong with a chance of 80 in 100, by one to
 * eleven hours. Gives for each the number, and the fewest guests who must leave until the others agree, found by trying all 128 ways; few to many.
 */
export function parties(many = 160, seed = 7) {
  const roll = dice(seed);
  return Array.from({ length: many }, () => {
    const some = 1 + Math.floor(4 * roll()),
      who = new Set(),
      links = [];
    while (who.size < some) who.add(Math.floor(7 * roll()));
    for (let s = 0; s < 7; s++) for (let t = s + 1; t < 7; t++) links.push([s, t, (who.has(s) || who.has(t)) && roll() < 0.8 ? 30 * (1 + Math.floor(11 * roll())) : 0]);
    return { links, least: spectrum(7, links)[0], fewest: frustration(7, links)[0] };
  }).sort((a, b) => a.fewest - b.fewest || a.least - b.least);
}
