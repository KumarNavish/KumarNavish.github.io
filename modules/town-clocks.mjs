/* Five clocks on a paper map, and the notes between them: the film of the round trips, and before and after it the same thing in the visitor's hand. A trip round
 * the world: from each city a thread leads to the next, and its paper tag says how far to turn a watch. One tag still shows the hours of July. So a watch that
 * goes round comes home two hours wrong, and the notes do not fit the clocks:
 *
 *     each red bead on a thread is 12 minutes by which its note does not fit the two clocks at its ends.
 *
 * Who turns a clock takes beads from the one thread and gives them to the next: along the round trip there are always as many (blue ones, which count the other
 * way, taken off). Only another note changes that. When the clocks are set as well as they can be, each of the five threads keeps two beads, 24 minutes or 12
 * degrees on the face of a clock, and the number of the paper is 1 - cos 12 degrees = 0.022. It is 0 exactly when the round trip fits.
 * Then all eight cities: 17 notes, 160 round trips, a watch for each (the notes: clocks.mjs, published-maths.mjs). */
import { floor } from './town-film.mjs';
import { between, BLUE as SAYS, clamp, fallen, hop, INK, mix, RED as WARNS, soft, Tale } from './town-tale.mjs';
import { CITIES, eight, face, START, tripsOf } from './clocks.mjs';
import { along, box, BRASS, disc, linear, lines, point, pose, quad, rnd, SERIF, sheet, STEEL, strung, ThingTown, TINT, tube, turned, within } from './things.mjs';

/** The round trip, and what the note to the next city says. */
export const TRIP = ['Basel', 'New York', 'São Paulo', 'Nairobi', 'Sydney'],
  NOTES = [-6, 2, 6, 8, -8], // Sydney to Basel: right in July, today it is ten
  BEAD = 5; // so many beads for an hour
const N = TRIP.length,
  hour = (k) => CITIES[TRIP[k % N]][2],
  RED = linear('#d2402c'),
  BLUE = linear('#3553bd'),
  CREAM = linear('#fffaf0'),
  DARK = linear('#1b2a63'),
  BODY = ['#cf3b29', '#2f4cae', '#e9e3d4', '#2f4cae', '#e9e3d4'].map(linear);
/** By how many hours each note does not fit the clocks. turn: how far each clock is set from its true time. */
export const misfit = (notes, turn) => notes.map((h, k) => h - (hour(k + 1) + turn[(k + 1) % N] - hour(k) - turn[k]));
/** What a watch is wrong at home, in hours. */
export const wrong = (notes) => notes.reduce((a, b) => a + b, 0);
export const says = (h) => {
  const a = Math.abs(h),
    n = `${Math.floor(a) || !(a % 1) ? Math.floor(a) : ''}${{ 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }[a % 1] ?? ''}`;
  return n;
};
/** The one number of a round trip whose watch is so many hours wrong: every clock is set as well as it can be, and each note keeps the same share. */
export const number = (h) => 1 - Math.cos((Math.PI * face(h)) / 6 / N);
const figure = (h) => (number(h) < 5e-5 ? '0' : number(h).toFixed(3));
/** The round trips between the eight cities, and by how many hours a watch comes home wrong if only the note from Basel to Sydney does. */
export function trips() {
  const n = eight(),
    h = n.links.map(({ s, t }, k) => (n.city[s].n === 'Basel' && n.city[t].n === 'Sydney' ? n.old[k] : n.right[k]));
  return { links: n.links.map(({ s, t }) => [n.city[s].n, n.city[t].n]), wrong: tripsOf(n).map((c) => n.wrong(c, h)) };
}
const minutes = (beads) => `${(60 / BEAD) * Math.abs(beads)} minutes`;
const count = (h) => `${says(h)} hour${Math.abs(h) === 1 || (h && Math.abs(h) < 1) ? '' : 's'}`;

/* ---------- shapes ---------- */
/** An alarm clock with two bells, its foot at 0, looking along -y. */
function clock() {
  const o = [],
    z = 1.2,
    c = [0, 0, z];
  turned(o, c, 1, [[-0.3, 0.95], [-0.24, 1], [0.2, 1], [0.32, 0.95], [0.4, 0.84], [0.4, 0.84], [0.4, 0]], [1, 1, 1], 0.78, 56, TINT); // prettier-ignore
  turned(o, c, 1, [[-0.3, 0.98], [-0.33, 1.04], [-0.4, 1.06], [-0.46, 1.03], [-0.48, 0.96], [-0.44, 0.9], [-0.36, 0.885]], BRASS, 0.95, 64); // prettier-ignore
  disc(o, [0, -0.365, z], 0.89, [1, 1, 1], 0.8);
  for (const s of [-1, 1]) {
    const d = [s * Math.sin(0.62), 0, Math.cos(0.62)],
      at = (r, w) => [c[0] + d[0] * r, 0, z + d[2] * r, w];
    tube(o, [at(0.9, 0.05), at(1.2, 0.05)], STEEL, 0.95, 10);
    tube(o, [[1.12, 0.44], [1.15, 0.47], [1.22, 0.45], [1.33, 0.38], [1.42, 0.27], [1.47, 0.14], [1.485, 0]].map((v) => at(...v)), BRASS, 0.96, 32); // prettier-ignore
    tube(o, [at(1.47, 0.07), at(1.53, 0.075), at(1.57, 0.05), at(1.58, 0)], BRASS, 0.95, 12);
    const f = [s * Math.sin(2.5), 0, Math.cos(2.5)],
      leg = (r, w) => [f[0] * r, 0, z + f[2] * r, w];
    tube(o, [leg(0.92, 0.1), leg(1.2, 0.075), leg(1.36, 0.06), leg(1.38, 0.11), leg(1.46, 0.12), leg(1.5, 0.06), leg(1.51, 0)], BRASS, 0.95, 16);
  }
  // the hammer between the bells, and the handle over them
  tube(o, [[0, 0, z + 0.95, 0.03], [0, 0, z + 1.32, 0.03]], STEEL, 0.95, 8);
  tube(o, [[-0.13, 0, z + 1.33, 0], [-0.13, 0, z + 1.33, 0.08], [0.13, 0, z + 1.33, 0.08], [0.13, 0, z + 1.33, 0]], STEEL, 0.95, 16);
  tube(o, Array.from({ length: 25 }, (_, k) => ((a) => [0.62 * Math.cos(a), 0.02, z + 1.38 + 0.5 * Math.sin(a), 0.035])((k / 24) * Math.PI)), BRASS, 0.95, 10); // prettier-ignore
  return o;
}
/** A hand that points up from its axle, in front of the dial. */
function hand(long, wide, y) {
  const o = [],
    d = 0.02;
  for (const s of [1]) quad(o, [[-wide, y, -0.12], [wide, y, -0.12], [wide * 0.5, y, long], [-wide * 0.5, y, long]], DARK, 0.5); // prettier-ignore
  quad(o, [[wide, y, -0.12], [wide, y + d, -0.12], [wide * 0.5, y + d, long], [wide * 0.5, y, long]], DARK, 0.5); // prettier-ignore
  quad(o, [[-wide, y + d, -0.12], [-wide, y, -0.12], [-wide * 0.5, y, long], [-wide * 0.5, y + d, long]], DARK, 0.5); // prettier-ignore
  return turned(o, [0, y, 0], 1, [[0.01, wide * 1.7], [-0.015, wide * 1.7], [-0.015, wide * 1.7], [-0.015, 0]], DARK, 0.6, 16); // prettier-ignore
}
/** A gold pocket watch, its middle at 0, looking along -y, with its crown, its ring and a piece of chain. */
function watch() {
  const o = [],
    GOLD = [0.86, 0.56, 0.16];
  turned(o, [0, 0, 0], 1, [[-0.16, 0.86], [-0.2, 0.9], [-0.2, 0.96], [-0.12, 1.01], [0, 1.03], [0.12, 0.98], [0.2, 0.8], [0.23, 0.4], [0.235, 0]], GOLD, 0.96, 56); // prettier-ignore
  disc(o, [0, -0.165, 0], 0.87, [1, 1, 1], 0.8);
  tube(o, [[0, 0, 0.98, 0.09], [0, 0, 1.1, 0.09], [0, 0, 1.1, 0.14], [0, 0, 1.12, 0.16], [0, 0, 1.24, 0.16], [0, 0, 1.27, 0.13], [0, 0, 1.28, 0]], GOLD, 0.95, 18); // prettier-ignore
  tube(o, Array.from({ length: 33 }, (_, k) => ((a) => [0.27 * Math.sin(a), 0, 1.36 - 0.27 * Math.cos(a) + 0.02, 0.035])((k / 32) * 2 * Math.PI)), GOLD, 0.95, 8); // prettier-ignore
  return o;
}
const bead = () => tube([], Array.from({ length: 13 }, (_, k) => ((a) => [-Math.cos(a), 0, 0, Math.max(Math.sin(a), k % 12 ? 0.2 : 0.2)])((k / 12) * Math.PI)), [1, 1, 1], 0.82, 18, TINT); // prettier-ignore
/** A paper that stands: its picture in front, its foot at 0. */
export const card = (w, h) => {
  const o = box([], [0, 0, h / 2], [w, 0.045, h], CREAM, 0.42, 0.02);
  return quad(o, [[-w / 2 + 0.01, -0.024, 0.01], [w / 2 - 0.01, -0.024, 0.01], [w / 2 - 0.01, -0.024, h - 0.01], [-w / 2 + 0.01, -0.024, h - 0.01]], [1, 1, 1], 0.42, [0, 0, 1, 1]); // prettier-ignore
};
/** A paper tag that hangs, with its hole at 0. */
function tag() {
  const o = [],
    [w, h] = [1.5, 0.86],
    P = [[-w / 2, -h - 0.16], [w / 2, -h - 0.16], [w / 2, 0.02], [w / 2 - 0.2, 0.2], [-w / 2 + 0.2, 0.2], [-w / 2, 0.02]], // prettier-ignore
    uv = ([x, z]) => [x / w + 0.5, (0.2 - z) / (h + 0.36)];
  for (const y of [-0.012, 0.012]) for (let k = 1; k < 5; k++) for (const q of [P[0], P[k], P[k + 1]]) o.push(q[0], y, q[1], 0, Math.sign(y), 0, 1, 1, 1, 0.42, ...uv(q)); // prettier-ignore
  P.forEach((a, k) => ((b) => quad(o, [[...[a[0], -0.012, a[1]]], [b[0], -0.012, b[1]], [b[0], 0.012, b[1]], [a[0], 0.012, a[1]]], CREAM, 0.42))(P[(k + 1) % 6])); // prettier-ignore
  return o;
}
/** A sheet that was folded: w x h, with its folds. */
function folded(w, h, nx, ny) {
  const o = [],
    I = nx * 6,
    J = ny * 6,
    ridge = (u, n) => 1 - Math.abs(((u * n) % 1) * 2 - 1) ** 1.6,
    z = (u, v) => 0.012 + 0.1 * (Math.floor(u * nx - 1e-6) % 2 ? 0.25 : 1) * ridge(Math.min(u, 0.99999), nx) * 0.6 + 0.045 * ridge(Math.min(v, 0.99999), ny) + 0.02 * Math.sin(u * 9 + v * 5) ** 2,
    at = (i, j) => [(i / I - 0.5) * w, (j / J - 0.5) * h, z(i / I, j / J)],
    put = (i, j) => {
      const e = 1e-3,
        [u, v] = [i / I, j / J],
        a = (z(Math.min(1, u + e), v) - z(Math.max(0, u - e), v)) / (2 * e * w),
        b = (z(u, Math.min(1, v + e)) - z(u, Math.max(0, v - e))) / (2 * e * h),
        l = Math.hypot(a, b, 1);
      o.push(...at(i, j), -a / l, -b / l, 1 / l, 1, 1, 1, 0.4, u, 1 - v);
    };
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) put(i + a, j + b); // prettier-ignore
  return o;
}
const passport = () => {
  const [w, d, h] = [2.1, 2.9, 0.16],
    o = box([], [0, 0, h / 2], [w - 0.06, d - 0.08, h - 0.05], CREAM, 0.42, 0.02);
  for (const z of [0.022, h - 0.02]) box(o, [0, 0, z], [w, d, 0.035], linear('#23357e'), 0.45, 0.017);
  return quad(o, [[-w / 2 + 0.05, -d / 2 + 0.05, h], [w / 2 - 0.05, -d / 2 + 0.05, h], [w / 2 - 0.05, d / 2 - 0.05, h], [-w / 2 + 0.05, d / 2 - 0.05, h]], [1, 1, 1], 0.45, [0, 0, 1, 1]); // prettier-ignore
};

/* ---------- print ---------- */
function dial(pocket, ground = pocket ? '#fffefb' : '#fffbf0') {
  const c = sheet(768, 768),
    g = c.getContext('2d'),
    ink = '#1b2a63';
  g.fillStyle = ground;
  g.fillRect(0, 0, 768, 768);
  g.translate(384, 384);
  g.fillStyle = g.strokeStyle = ink;
  for (let k = 0; k < 60; k++) {
    g.save();
    g.rotate((k * Math.PI) / 30);
    g.fillRect(k % 5 ? -2.5 : -6, -362, k % 5 ? 5 : 12, k % 5 ? 20 : 34);
    g.restore();
  }
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 365, 0, 7);
  g.stroke();
  g.font = `600 ${pocket ? 104 : 112}px ${SERIF}`;
  g.textAlign = 'center';
  for (let k = 1; k <= 12; k++) {
    const a = (k * Math.PI) / 6;
    g.fillText(k, 264 * Math.sin(a), -264 * Math.cos(a) + 39);
  }
  return c;
}
function note(h, c = sheet(384, 312)) {
  const g = c.getContext('2d');
  g.fillStyle = '#fffcf3';
  g.fillRect(0, 0, 384, 312);
  g.strokeStyle = '#c9812a';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(192, 52, 19, 0, 7);
  g.stroke();
  g.fillStyle = '#6b7aa8';
  g.beginPath();
  g.arc(192, 52, 14, 0, 7);
  g.fill();
  g.fillStyle = '#1b2a63';
  lines(g, `${says(h)} h`, 192, 150, 350, 132, 600);
  lines(g, h === 0 ? 'the same' : h < 0 ? 'earlier' : 'later', 192, 250, 350, 78);
  return c;
}
function cover() {
  const c = sheet(400, 552),
    g = c.getContext('2d');
  g.fillStyle = '#23357e';
  g.fillRect(0, 0, 400, 552);
  g.fillStyle = g.strokeStyle = '#e2b65c';
  lines(g, 'PASSPORT', 200, 84, 300, 50, 600);
  g.lineWidth = 6;
  for (const k of [1, 0.62, 0.2]) (g.beginPath(), g.ellipse(200, 300, 100 * k, 100, 0, 0, 7), g.stroke());
  for (const y of [-52, 0, 52]) (g.beginPath(), g.moveTo(200 - Math.sqrt(1e4 - y * y), 300 + y), g.lineTo(200 + Math.sqrt(1e4 - y * y), 300 + y), g.stroke());
  g.strokeRect(168, 468, 64, 34);
  g.beginPath();
  g.arc(200, 485, 9, 0, 7);
  g.stroke();
  return c;
}

const LIFT = 1.45, // so high the threads are tied, at the sides of the clocks
  // where on its thread a tag hangs, where its beads are, how far a name on the map is moved out of the way, and how far a clock
  WIDE = { hangs: [0.5, 0.34, 0.34, 0.2, 0.51], strung: [0.5, 0.5, 0.62, 0.62, 0.77], aside: [0, -1.5, 0, 0, -0.45], moved: [[0.25, 0], [-0.2, 0.1], [0, -0.8], [0, 0], [0.2, 0]] },
  TALL = { hangs: [0.5, 0.5, 0.5, 0.52, 0.47], strung: [0.6, 0.5, 0.5, 0.36, 0.7], aside: [-0.4, 0.2, 0, 0.35, -0.45], moved: [[0.4, 0], [-0.1, 0], [-0.1, -0.5], [0, 0], [0.1, 0]] };
/* ---------- the film ---------- */
export const beats = [
  { go: 1.4, part: 'What it does', say: 'You fly round the world with a watch.<br>Each note says how to set it.' },
  { go: 5.3, part: 'The problem', say: 'Back home, the watch is two hours wrong.<br>So at least one note is wrong.' },
  { go: 1.7, part: 'Try it', say: 'Ten red beads: two hours that do not fit.', also: 'Turn the clocks. Can you lose the beads?' },
  { go: 2.9, part: 'Why', say: 'We turn Sydney’s clock. The beads only move<br>to the next thread.' },
  { go: 4.4, say: 'What one thread loses, the next one gets.<br>They never leave the round trip.' },
  { go: 3, part: 'The idea', say: 'All clocks set as well as they can be:<br>one number is left, <b>0.022</b>.' },
  { go: 3.4, part: 'The test', say: 'Eight cities, 17 notes, <b>160</b> round trips.<br>One wrong note spoils <b>41</b> of them.' },
  { go: 3.3, say: 'The note is corrected. All 160 trips fit,<br>and the number is <b>0</b>.' },
  { go: 0.3, say: 'It is 0 only when every round trip fits.<br>Nobody has to follow them one by one.' },
];
const [FLY, HOME, BEADS, MOVE, ROUND, SHARE, MANY, FIX] = beats.keys(),
  TEN = 10, // beads
  WAITS = 2.4, // so many of them are in the air at once
  /** Every push of beads from thread to thread: in which movement, when in it, which clock is turned, and to where; the n beads that go, the first one first; from
   * thread k they go to `to`. two: on their last thread only two stay together. */
  PUSHES = [
    { beat: MOVE, a: 0.14, b: 1, clock: 4, turn: [0, -2], go: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], from: 4, to: 3 },
    ...[3, 2, 1].map((c, k) => ({ beat: ROUND, a: 0.3 * k, b: 0.4 + 0.3 * k, clock: c, turn: [0, -2], go: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], from: c, to: c - 1 })),
    ...[1, 2, 3, 4].map((c) => ({ beat: SHARE, a: 0.02 + 0.13 * (c - 1), b: 0.42 + 0.13 * (c - 1), clock: c, turn: [-2, -0.4 * c], go: Array.from({ length: TEN - 2 * c }, (_, j) => TEN - 1 - j), from: c - 1, to: c, two: true })),
    ...[1, 2, 3, 4].map((c) => ({ beat: MANY, a: 0.05 * (c - 1), b: 0.3 + 0.05 * (c - 1), clock: c, turn: [-0.4 * c, 0], go: Array.from({ length: 2 * c }, (_, j) => 2 * c - 1 - j), from: c - 1, to: c })),
  ],
  MORE = ['Los Angeles', 'Kolkata', 'Tokyo'];


export class Clocks extends Tale {
  /** world: the coasts of world.json; now: what time it is in Basel. */
  constructor(world, now = START) {
    super(beats);
    Object.assign(this, { world, now });
    this.trips = trips();
    this.tries = [{ at: this.lines.find((l) => l[2] === beats[BEADS].also)[1] - 0.25, done: () => !this.grip && this.still > 3.5 && this.acts > 1 }];
    this.notes = [...NOTES];
    this.turn = Array(N).fill(0); // how far the visitor has set each clock,
    this.shown = Array(N).fill(0); // and where its hands are by now
    this.swing = Array(N).fill(0); // a tag that was touched
    this.marble = { x: 0, v: 0, held: null };
    this.beads = [];
    this.near = null;
    this.limits = { yaw: [-38, 34], pitch: [-16, 34], far: [0.5, 1.1] };
    this.pause = 0;
  }

  /* ---------- once ---------- */
  open(canvas) {
    this.build(new ThingTown(canvas));
  }
  build(town) {
    this.town = town;
    this.shape = {
      clock: town.thing(clock()), hour: town.thing(hand(0.5, 0.055, -0.4)), minute: town.thing(hand(0.76, 0.036, -0.425)), watch: town.thing(watch()),
      small: [town.thing(hand(0.48, 0.055, -0.19)), town.thing(hand(0.74, 0.036, -0.21))], bead: town.thing(bead()), tag: town.thing(tag()), card: town.thing(card(3.3, 1.65)), passport: town.thing(passport()), tick: town.thing(TICKS.body), tickHour: town.thing(TICKS.hour), tickMinute: town.thing(TICKS.minute), net: town.loose(12 * 10 * 7 * 6),
      threads: Array.from({ length: N }, () => town.loose(15 * 7 * 6)),
    }; // prettier-ignore
    this.art = { dial: town.picture(dial()), watch: town.picture(dial(true)), wrong: town.picture(dial(true, '#f2917e')), cover: town.picture(cover()) };
    this.said = new Map();
    this.count();
    this.beads.forEach((b) => (b.fresh = true));
  }
  /** What a tag says. */
  tag(h) {
    if (!this.said.has(h)) this.said.set(h, this.town.picture(note(h)));
    return this.said.get(h);
  }
  /** The paper with what stays: in hours, or as the number. */
  flag(kind, h = Math.abs(wrong(this.notes))) {
    const c = h ? WARNS : SAYS;
    return {
      hours: [[h ? count(h) : '0 hours', 150, c, 600], [h ? 'do not fit' : 'the trip fits', 100]],
      number: [[figure(h), 165, c, 600], [h ? 'cannot be settled' : 'the trip fits', 82]],
      many: [['41 of 160', 140, WARNS, 600], ['round trips are wrong', 74]],
      none: [['0', 175, SAYS, 600], ['every round trip fits', 78]],
    }[kind];
  }

  /* ---------- for each size of the window ---------- */
  lay(w, h, tall) {
    this.tall = tall;
    const lon = [tall ? 41 : 27, tall ? 0.0405 : 0.0635],
      lat = [tall ? 12 : 9.5, tall ? 0.118 : 0.088],
      sheet_ = tall ? [12.6, 15] : [20.4, 11.5],
      mid = tall ? [0, 7.4] : [0, 4.6];
    this.set = {
      lon, lat, sheet: sheet_, mid, clock: tall ? 0.94 : 1.06, ...(tall ? TALL : WIDE),
      at: TRIP.map((c, k) => (([x, y]) => [mid[0] + (CITIES[c][0] - lon[0]) * lon[1] + x, mid[1] + (CITIES[c][1] - lat[0]) * lat[1] + y])((tall ? TALL : WIDE).moved[k])),
      line: tall ? [-2.4, -2.9, 4.8, 0.17] : [-2.6, -2.5, 5.6, 0.17],
      flag: tall ? [-3.6, -1.35, 0.1] : [-8.6, -2.1, 0.14],
      pass: tall ? null : [8.9, -3.2, -0.35],
      side: tall ? null : [[-12.3, 1.7], [12.1, 1.9]],
      // a watch for each round trip: middle, first row, how far apart, how many in a row, how large
      field: tall ? [0, -3.3, 0.8, 16, 0.375] : [0, -2.4, 1.08, 32, 0.49],
    }; // prettier-ignore
    const { set } = this,
      low = h < 700 && !tall,
      // the words need the lowest part of the window, the name and the question the uppermost: the picture lies between them
      up = tall ? 0.12 : 100 / h,
      z = tall ? 1 : Math.max(1, 0.73 / (1 - 242 / h)) * Math.max(1, (1.5 * h) / w),
      cam = (x, y, far, yaw, pitch, wide, deep, more = 0) => ({ at: [x, y, 0], far: far * z, yaw, pitch, lens: 24, shift: [0, up + more], away: [x, y + 0.5, wide, deep], blur: 0.12 }),
      [B, , , , S] = set.at,
      home = this.off(0);
    set.more = MORE.map((c, k) => [mid[0] + (CITIES[c][0] - lon[0]) * lon[1] + (tall ? [1.5, 0.3, -0.35] : [0.3, 0.2, -0.3])[k], mid[1] + (CITIES[c][1] - lat[0]) * lat[1] + (tall ? [-2.1, 0.4, 0.3] : [-0.5, 0.6, 0.1])[k]]);
    if (tall) {
      set.open = { ...cam(0, 5, 63, -4, 50, 13, 17), shift: [0, 0.03], away: [0, 5, 13, 17] };
      const all = cam(0, 4.6, 66, -4, 50, 13, 17),
        wide = cam(0, 1, 76, -4, 52, 13, 21);
      this.cams = [cam(B[0] - 0.2, B[1] - 1.6, 42, -4, 44, 11, 11, 0.05), cam(home[0] + 0.5, home[1] + 1.2, 32, -4, 40, 11, 10, 0.12), cam((B[0] + S[0]) / 2, (B[1] + S[1]) / 2 - 0.5, 50, -4, 46, 12, 13), all, all, all, wide, wide, wide];
      this.trip_ = all;
    } else {
      set.open = { ...cam(0.1, 3.1, (low ? 42 : 38.5) / z, -7, 43, 19, 14), shift: [0, low ? -0.045 : 0.02], away: [0, 3.6, 19, 14], blur: 0.14 };
      const all = cam(0.1, 4.8, 33.5, -5, 43, 19, 12),
        wide = cam(0.1, 1.2, 48.5, -4, 48, 24, 16);
      this.cams = [cam(B[0] - 1.6, B[1] - 2.6, 24.5, -7, 40, 14, 7.5), cam(home[0] + 0.9, home[1] + 0.9, 15.2, -6, 35, 12, 5.2), cam((B[0] + S[0]) / 2 + 0.2, (B[1] + S[1]) / 2 + 0.2, 27, -6, 42, 16, 8.5), all, all, all, wide, wide, wide];
      this.trip_ = all;
    }
    set.turn = this.trip_;
    this.foot = (tall ? 300 : 215) / h; // so far up the picture is paler, where the words stand
    this.ways = { [MANY]: [0, 0.6], [MOVE]: [0, 0.5] };
    if (this.mapped !== tall) {
      this.mapped = tall;
      this.shape.map = this.town.thing(folded(...sheet_, tall ? 4 : 6, tall ? 4 : 3));
      this.art.map = this.town.picture(this.chart(), this.art.map);
    }
    this.print();
  }
  /** The map: sea, land, hours along its edge, names. */
  chart() {
    const { sheet: [W, H], lon, lat, at, mid } = this.set, // prettier-ignore
      u = 2048 / W,
      c = sheet(2048, Math.round(H * u)),
      g = c.getContext('2d'),
      X = (l) => ((l - lon[0]) * lon[1] + W / 2) * u,
      Y = (b) => (H / 2 - (b - lat[0]) * lat[1]) * u,
      e = 0.42 * u,
      inside = [e, e, W * u - 2 * e, H * u - 2 * e];
    g.fillStyle = '#fffdf8';
    g.fillRect(0, 0, c.width, c.height);
    g.save();
    g.beginPath();
    g.rect(...inside);
    g.clip();
    g.fillStyle = '#d3e3f6';
    g.fillRect(...inside);
    // the hours, one stripe a little darker than the next
    for (let k = -14; k < 16; k++) if (k % 2) ((g.fillStyle = '#c9dcf3'), g.fillRect(X(15 * k - 7.5), 0, 15 * lon[1] * u, c.height));
    const land = () =>
      this.world.forEach((l) => {
        for (const o of [0, -360, 360]) {
          g.beginPath();
          for (let i = 0; i < l.length; i += 2) g.lineTo(X(l[i] / 10 + o), Y(l[i + 1] / 10));
          g.closePath();
          g.fill();
          g.stroke();
        }
      });
    g.lineJoin = 'round';
    g.strokeStyle = '#eef5fd';
    g.fillStyle = '#eef5fd';
    g.lineWidth = 0.3 * u;
    land();
    g.strokeStyle = '#8ba3d6';
    g.fillStyle = '#f8ecd0';
    g.lineWidth = 0.035 * u;
    land();
    g.strokeStyle = '#7f98d255';
    g.lineWidth = 0.018 * u;
    for (let k = -12; k <= 16; k++) (g.beginPath(), g.moveTo(X(15 * k), 0), g.lineTo(X(15 * k), c.height), g.stroke());
    for (let k = -4; k <= 5; k++) (g.beginPath(), g.moveTo(0, Y(20 * k)), g.lineTo(c.width, Y(20 * k)), g.stroke());
    g.restore();
    g.strokeStyle = '#3f5bc0';
    g.lineWidth = 0.05 * u;
    g.strokeRect(...inside);
    g.fillStyle = '#3f5bc0';
    for (let k = -14; k < 14; k++) {
      const x = X(15 * k);
      if (x < 1.4 * e || x > c.width - 1.4 * e) continue;
      lines(g, k > 0 ? '+' + k : k < 0 ? '\u2212' + -k : '0', x, c.height - 0.5 * e, 2 * e, 0.27 * u);
      lines(g, k > 0 ? '+' + k : k < 0 ? '\u2212' + -k : '0', x, 0.5 * e, 2 * e, 0.27 * u);
    }
    g.fillStyle = '#1b2a63';
    TRIP.forEach((s, k) => {
      const [x, y] = [at[k][0] - mid[0], at[k][1] - mid[1]];
      lines(g, s, (x + W / 2 + this.set.aside[k]) * u, (H / 2 - y + (this.tall ? 0.95 : 0.86)) * u, 9e3, (this.tall ? 0.62 : 0.5) * u, 600);
    });
    return c;
  }
  print() {
    const [x, y, l] = this.set.line,
      w = this.tall ? 13 : 16,
      h = w / 4,
      at = [x + l / 2 - w / 2, y - h * 0.62, w, h],
      c = sheet(2048, 512),
      g = c.getContext('2d'),
      u = 2048 / w,
      size = this.tall ? 0.72 : 0.6,
      put = (s, a, b, side) => ((g.textAlign = side), g.fillText(s, (a - at[0]) * u, (at[1] + h - b) * u));
    g.fillStyle = '#000';
    g.fillRect(0, 0, 2048, 512);
    g.fillStyle = '#fff';
    g.font = `500 ${size * u}px ${SERIF}`;
    if (this.tall) (put('leave home', x - 1.7, y - 1.15, 'left'), put('back home', x + l + 1.7, y - 1.15, 'right'));
    else (put('leave home', x - 0.72, y - 0.17, 'right'), put('back home', x + l + 0.72, y - 0.17, 'left'));
    this.printed = { ink: this.town.ink(c, this.printed?.ink), at };
  }

  /* ---------- where things are ---------- */
  place(k) {
    const { at, clock: s, open: cam } = this.set,
      [x, y] = at[k % N];
    return pose({ at: [x, y, 0.06], yaw: ((cam.yaw * 0.6 - x * 0.9) * Math.PI) / 180, lean: 0.2, size: s });
  }
  /** The two ends of thread k, at the sides of its clocks that look at each other. */
  ends(k) {
    const to = Math.sign(this.set.at[(k + 1) % N][0] - this.set.at[k][0]);
    return [k, k + 1].map((c, q) => point(this.place(c), [(q ? -1 : 1) * to * 1.02, 0, LIFT]));
  }
  /** Where the watch rests beside clock c. */
  off(c) {
    const p = this.set.at[c % N];
    return [p[0] + (c % N ? 1.2 : this.tall ? -0.9 : -1.5), p[1] - (c % N ? 0.95 : this.tall ? 3 : 1.75), 0.68];
  }
  /** On the trip the camera first goes back over the whole map, and at home near to the watch. */
  camera(t) {
    const [a, b] = this.moves[HOME];
    if (this.mode === 'open' || this.mode === 'turn' || t < a || t >= b) return super.camera(t);
    const u = this.part(t, HOME, 0, 0.36);
    return u < 1 ? between(this.cams[FLY], this.trip_, u) : between(this.trip_, this.cams[HOME], this.part(t, HOME, 0.64, 1));
  }
  /** The watch when the marble has come x of its way: its place, and what it shows. */
  travel(x, notes = this.notes) {
    const s = clamp(x) * N,
      k = Math.min(N - 1, Math.floor(s)),
      u = s - k,
      go = soft(u / 0.74),
      set = soft((u - 0.76) / 0.2),
      [a, b] = [this.off(k), this.off(k + 1)],
      p = a.map((v, j) => mix(v, b[j], go));
    let h = this.now + CITIES.Basel[2] - 1;
    for (let j = 0; j < k; j++) h += notes[j];
    p[2] += 1.9 * hop(go) ** 0.8;
    return { at: p, h: h + set * notes[k], roll: 0.24 * Math.sin(go * 2 * Math.PI) * Math.sign(b[0] - a[0] || 1), size: 0.68 * (1 + 0.12 * hop(go)) };
  }
  /* ---------- beads ---------- */
  /** So many beads belong on each thread now; above 0 red. */
  get wanted() {
    return misfit(this.notes, this.turn).map((r) => Math.round(r * BEAD));
  }
  /** Beads go from the threads that have too many to those that have too few. */
  count() {
    const want = this.wanted,
      free = [];
    want.forEach((n, k) => {
      const own = this.beads.filter((b) => b.k === k && !b.gone),
        good = own.filter((b) => b.red === n > 0);
      free.push(...own.filter((b) => b.red !== n > 0), ...good.slice(Math.abs(n)));
    });
    want.forEach((n, k) => {
      for (let q = this.beads.filter((b) => b.k === k && !b.gone && !free.includes(b)).length; q < Math.abs(n); q++) {
        // the nearest one of its colour, or a new one
        const near = (b) => Math.min((b.k - k + N) % N, (k - b.k + N) % N),
          b = free.filter((b) => b.red === n > 0).sort((a, c) => near(a) - near(c))[0];
        if (b) (free.splice(free.indexOf(b), 1), Object.assign(b, { k, from: b.at && [...b.at], u: 0 }));
        else this.beads.push({ k, red: n > 0, size: 0, at: null, u: 1 });
      }
    });
    for (const b of free) b.gone = true;
  }
  strewn() {
    const lists = Array.from({ length: N }, () => []);
    for (const b of this.beads) if (!b.gone) lists[b.k].push(b);
    lists.forEach((l, k) => {
      const [a, z] = this.ends(k),
        long = Math.hypot(...a.map((v, j) => v - z[j])),
        wide = Math.min(2.06 * this.radius, (long - 0.5) / Math.max(1, l.length)) / long;
      l.forEach((b, i) => (b.goal = [k, this.set.strung[k] + (i - (l.length - 1) / 2) * wide]));
    });
  }
  get radius() {
    return this.tall ? 0.23 : 0.21;
  }

  /* ---------- the hand ---------- */
  under(ray) {
    const [x, y, l] = this.set.line,
      g = floor(ray, 0.35);
    if (Math.hypot(g[0] - x - this.marble.x * l, g[1] - y) < 0.85) return { marble: true };
    const { eye, d } = ray,
      hit = (p, r) => {
        const v = p.map((q, i) => q - eye[i]),
          t = v.reduce((s, q, i) => s + q * d[i], 0);
        return Math.sqrt(Math.max(0, v.reduce((s, q) => s + q * q, 0) - t * t)) < r ? t : Infinity;
      };
    let best = null,
      near = Infinity;
    for (let k = 0; k < N; k++) {
      const c = hit(point(this.place(k), [0, -0.3, 1.2]), 1.05 * this.set.clock),
        [a, z] = this.ends(k),
        t = hit(along(a, z, this.sag(k), this.set.hangs[k]).map((v, j) => v - (j === 2 ? 0.45 : 0)), 0.75);
      if (c < near) ((near = c), (best = { clock: k }));
      if (t < near) ((near = t), (best = { tag: k }));
    }
    return best;
  }
  over(ray) {
    this.near = ray && this.under(ray);
    return !this.near ? '' : this.near.tag !== undefined ? 'pointer' : 'grab';
  }
  label() {
    const n = this.near;
    if (!n || this.grip || n.marble) return null;
    if (n.clock !== undefined) return { at: point(this.place(n.clock), [0, 0, 3.1]), html: `<b>${TRIP[n.clock]}</b> turn its hands` };
    const [a, z] = this.ends(n.tag);
    return { at: [...along(a, z, 0, this.set.hangs[n.tag]).slice(0, 2), 2], html: `<b>${TRIP[n.tag]} to ${TRIP[(n.tag + 1) % N]}</b> press to change this note` };
  }
  /** Which way a ray points from the middle of dial k, in hours. */
  aims(ray, k) {
    const { eye, d } = ray,
      m = this.place(k),
      c = point(m, [0, -0.4, 1.2]),
      n = [m[4], m[5], m[6]],
      t = c.reduce((s, v, i) => s + (v - eye[i]) * n[i], 0) / d.reduce((s, v, i) => s + v * n[i], 0),
      p = eye.map((v, i) => v + d[i] * t - c[i]),
      on = (j) => p.reduce((s, v, i) => s + v * m[j + i], 0);
    return (Math.atan2(on(0), on(8)) * 6) / Math.PI;
  }
  take(ray) {
    const n = this.under(ray);
    if (!n || n.tag !== undefined || (n.marble && this.mode !== 'open')) return false;
    this.used = true;
    this.acts++;
    this.grip = n;
    this.pause = 0;
    if (n.marble) this.pull(ray);
    else Object.assign(n, { was: this.aims(ray, n.clock), from: this.turn[n.clock], go: 0 });
    return true;
  }
  pull(ray) {
    const g = this.grip;
    if (!g) return;
    if (g.marble) this.marble.held = clamp((floor(ray, 0.35)[0] - this.set.line[0]) / this.set.line[2]);
    else {
      const a = this.aims(ray, g.clock);
      g.go += face(a - g.was);
      g.was = a;
      this.sets(g.clock, g.from + g.go);
    }
  }
  drop() {
    this.grip = null;
    this.marble.held = null;
  }
  /** Clock k is set, to a whole quarter. */
  sets(k, h) {
    this.used = true;
    this.still = 0;
    const to = clamp(Math.round(h * BEAD) / BEAD, -2, 2);
    if (to === this.turn[k]) return;
    this.turn[k] = to;
    this.count();
  }
  /** Note k says an hour more, an hour less, and again what it said. */
  changes(k) {
    this.used = true;
    const by = this.notes[k] - NOTES[k];
    this.notes[k] = NOTES[k] + (by === 0 ? -1 : by === -1 ? -2 : by === -2 ? 1 : 0);
    this.swing[k] = 1;
    this.turned_ = 1;
    this.count();
  }
  press(ray) {
    const n = this.under(ray);
    // the film asks to turn the clocks: there the notes stay
    if (n?.tag !== undefined) return this.mode !== 'try' && (this.changes(n.tag), true);
    if (this.mode !== 'open') return false;
    const [x, y, l] = this.set.line,
      g = floor(ray);
    if (Math.abs(g[1] - y) > 1.2 || g[0] < x - 3.4 || g[0] > x + l + 3.4) return false;
    this.goes(clamp((g[0] - x) / l) > 0.5 ? 1 : 0);
    return true;
  }
  /** The marble rolls there by itself. */
  goes(x) {
    this.used = true;
    this.marble.goal = x;
  }
  entered(player, live) {
    super.entered(player, live);
    const hand = document.getElementById('g-walk');
    hand.oninput = () => (this.goes(hand.value / N), player.wake(true));
    this.walks = (x) => (hand.value = Math.round(x * N));
  }
  key(e) {
    const k = '12345'.indexOf(e.key);
    if (this.mode === 'try' && k < 0) return false;
    if (k >= 0) return (this.acts++, this.sets(k, this.turn[k] >= 2 ? -2 : this.turn[k] + 0.5), true);
    if (e.key === 'n') return (this.changes(N - 1), true);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return (this.goes(clamp(Math.round((this.marble.goal ?? this.marble.x) * N + (e.key === 'ArrowRight' ? 1 : -1)) / N)), true);
    return false;
  }
  told() {
    const w = Math.abs(wrong(this.notes));
    if (this.marble.x > 0.999) return w ? `Back home, the watch is ${count(w)} wrong.` : 'Back home, the watch is right.';
    return `${w ? count(w) + ' do not fit' : 'The round trip fits'}. ${this.wanted.map((n, k) => (n ? `${TRIP[k]} to ${TRIP[(k + 1) % N]}: ${minutes(n)}.` : '')).filter(Boolean).join(' ')}`;
  }
  moves_(dt) {
    this.still += dt;
    const m = this.marble,
      was = m.x;
    let moves = false;
    if (m.held !== null) {
      m.goal = undefined;
      m.v += (m.held - m.x) * 260 * dt - m.v * 30 * dt;
      m.x += m.v * dt;
    } else if (m.goal !== undefined) {
      // it takes its time from city to city
      const go = m.goal - m.x;
      m.v += (Math.sign(go) * Math.min(0.17, Math.abs(go) * 3) - m.v) * (1 - Math.exp(-dt * 6));
      m.x += m.v * dt;
      if (Math.abs(go) < 0.002) ((m.x = m.goal), (m.v = 0), (m.goal = undefined));
    } else if (m.v || m.x % (1 / N) > 1e-6) {
      // and stops in the nearest one
      const to = Math.round(m.x * N) / N;
      m.v = 0;
      m.x = Math.abs(to - m.x) < 0.001 ? to : mix(m.x, to, 1 - Math.exp(-dt * 5));
    }
    m.x = clamp(m.x);
    if (m.x !== was) ((moves = true), this.walks?.(m.x));
    for (let k = 0; k < N; k++) {
      const go = this.turn[k] - this.shown[k];
      if (go) ((this.shown[k] = Math.abs(go) < 0.002 ? this.turn[k] : this.shown[k] + go * (1 - Math.exp(-dt * 14))), (moves = true));
      if (this.swing[k]) ((this.swing[k] = Math.max(0, this.swing[k] - dt / 1.5)), (moves = true));
    }
    if (this.turned_) ((this.turned_ = Math.max(0, this.turned_ - dt / 0.8)), (moves = true));
    for (const b of this.beads) {
      if (b.u < 1) ((b.u = Math.min(1, b.u + dt / 0.55)), (moves = true));
      const to = b.gone ? 0 : 1;
      if (b.size !== to) ((b.size = b.fresh ? 1 : clamp(b.size + Math.sign(to - b.size) * (dt / 0.3))), (moves = true));
      b.fresh = false;
    }
    if (this.beads.some((b) => b.gone && !b.size)) this.beads = this.beads.filter((b) => !b.gone || b.size);
    // the others on a thread make room
    this.strewn();
    for (const b of this.beads) {
      if (!b.goal) continue;
      const [k, u] = b.goal;
      if (b.on !== k || b.s === undefined) ((b.s = b.on === undefined ? u : u), (b.on = k));
      else if (b.s !== u) ((b.s = Math.abs(u - b.s) < 1e-4 ? u : mix(b.s, u, 1 - Math.exp(-dt * 12))), (moves = true));
    }
    return moves;
  }
  sag(k) {
    const [a, z] = this.ends(k);
    return 0.03 * Math.hypot(a[0] - z[0], a[1] - z[1]);
  }

  /* ---------- the film's own numbers ---------- */
  home(mode = this.mode) {
    this.notes = [...NOTES];
    this.turn = Array(N).fill(0);
    this.shown = Array(N).fill(0);
    this.swing = Array(N).fill(0);
    Object.assign(this.marble, { x: 0, v: 0, held: null, goal: undefined });
    Object.assign(this, { grip: null, near: null, turned_: 0, beads: [], kind: mode === 'turn' ? 'number' : 'hours', still: 0, acts: 0 });
    this.count();
    this.beads.forEach((b) => (b.fresh = true));
    this.walks?.(0);
  }
  /** For the try: the clocks and beads are as at the start, only the watch has come home. */
  takes_over() {
    this.home('try');
    this.marble.x = 1;
  }
  tell() {
    const h = Math.abs(wrong(this.notes));
    if (!h) return 'The number is <b>0</b>: the round trip fits,<br>however the clocks are set.';
    return this.turn.some(Boolean) ? `The beads move, the number stays: <b>${figure(h)}</b>.<br>Press a note to change it.` : `One note is wrong again: <b>${figure(h)}</b>.<br>Press a note, or turn a clock.`;
  }
  held_() {
    const beads = this.beads.map((b) => {
      const [k, u] = b.goal ?? [b.k, 0.5],
        [a, z] = this.ends(k),
        p = along(a, z, this.sag(k), b.s ?? u),
        go = soft(b.u ?? 1);
      b.at = b.from && go < 1 ? this.over_(p.map((v, j) => mix(b.from[j], v, go)), go) : p;
      return [...b.at, b.size * this.fits(k), +b.red];
    });
    const f = this.turned_ ?? 0;
    return {
      turn: [...this.shown], notes: [...this.notes], swing: [...this.swing], beads: this.filled(beads), watch: this.lands(this.marble.x, this.notes),
      flag: { says: this.flag(this.kind ?? 'hours'), yaw: 0, up: 0.25 * hop(f) }, sunk: +(this.mode !== 'open'), more: 0, field: 0, right: 0, fall: 0,
    }; // prettier-ignore
  }
  over_(p, u) {
    return [p[0], p[1], p[2] + 1.5 * hop(u)];
  }
  /** The two lists of beads are always as long: who is not there has no size. */
  filled(l) {
    const [a, z] = this.ends(4),
      none = [...along(a, z, 0, 0.5), 0, 1];
    return [...l, ...Array(Math.max(0, 24 - l.length)).fill(none)];
  }
  lands(x, notes) {
    return { ...this.travel(x, notes), bad: x >= 0.999 && Math.abs(wrong(notes)) > 0.01 ? 1 : 0 };
  }
  /** How large the beads on thread k are: ten fill the shortest one. */
  fits(k) {
    const [a, z] = this.ends(k);
    return clamp((Math.hypot(...a.map((v, j) => v - z[j])) - 0.5) / TEN / (2.06 * this.radius), 0.7, 1);
  }
  /** Where on its thread bead i of n lies. */
  strung_(k, i, n) {
    const [a, z] = this.ends(k),
      long = Math.hypot(...a.map((v, j) => v - z[j])),
      wide = Math.min(2.06 * this.radius, (long - 0.5) / TEN) / long,
      half = ((n - 1) / 2) * wide + 0.25 / long;
    return clamp(this.set.strung[k], half, 1 - half) + (i - (n - 1) / 2) * wide;
  }
  /** Bead i after u of its way from place s of thread k to place e of the thread q beside it: along the thread, over the clock between them, and along the other. */
  climbs(k, s, q, e, u) {
    const on = (t, v) => ((l) => along(...l, this.sag(t), clamp(v)))(this.ends(t)),
      up = q > k,
      v = soft(u);
    if (v < 0.36) return on(k, mix(s, up ? 1 : 0, v / 0.36));
    if (v > 0.64) return on(q, mix(up ? 0 : 1, e, (v - 0.64) / 0.36));
    const a = on(k, up ? 1 : 0),
      b = on(q, up ? 0 : 1),
      w = (v - 0.36) / 0.28;
    return a.map((x, j) => mix(x, b[j], w) + (j === 2 ? 2.3 * this.set.clock * hop(w) : j === 1 ? -0.5 * hop(w) : 0));
  }
  told_(t) {
    const p = (k, a, b) => this.part(t, k, a, b),
      l = (k, a, b) => this.plain(t, k, a, b),
      turn = Array(N).fill(0),
      beads = Array.from({ length: TEN }, (_, i) => ({ k: 4, s: this.strung_(4, i, TEN), at: null }));
    for (const { beat, a, b, clock, turn: [from, to], go, from: k, to: q, two } of PUSHES) {
      const u = p(beat, a, b);
      if (u <= 0) continue;
      turn[clock] = mix(from, to, u);
      // the beads come a moment after the clock
      const late = (go.length - 1 + WAITS) * p(beat, a + 0.03, Math.min(1, b + 0.05));
      go.forEach((i, j) => {
        const v = clamp((late - j) / WAITS),
          o = beads[i],
          e = two && Math.floor(i / 2) === q ? this.strung_(q, i % 2, 2) : this.strung_(q, i, TEN);
        if (v <= 0) return;
        if (v < 1) o.at = this.climbs(k, o.s, q, e, v);
        else Object.assign(o, { k: q, s: e, at: null });
      });
      // those that stay move together
      if (two && clock === 1) for (const i of [0, 1]) beads[i].s = mix(this.strung_(0, i, TEN), this.strung_(0, i, 2), u);
      if (beat === MANY && clock === 4) for (const i of [8, 9]) beads[i].s = mix(this.strung_(4, i % 2, 2), this.strung_(4, i, TEN), u);
    }
    const fix = l(FIX, 0.08, 0.3),
      right = l(FIX, 0.3, 1),
      notes = [...NOTES],
      flips = [p(SHARE, 0.62, 1), p(MANY, 0.7, 1), p(FIX, 0.62, 1)],
      now = flips.findLastIndex((v) => v > 0),
      says = ['hours', 'number', 'many', 'none'].map((k) => this.flag(k, 2)),
      x = l(HOME, 0, 0.93),
      counted = l(BEADS, 0.3, 1);
    if (fix > 0.5) notes[4] = -10;
    return {
      turn, notes, swing: [0, 0, 0, 0, 1 - fix < 1 ? 1 - fix : 0],
      beads: this.filled(beads.map((o, i) => {
        const [a, z] = this.ends(o.k),
          q = o.at ?? along(a, z, this.sag(o.k), o.s),
          down = clamp((l(FIX, 0.22, 0.62) - 0.05 * i) / 0.5), // the note fits: they fall off, and lie there
          r = this.radius;
        if (counted > 0 && counted < 1) q[2] += 0.42 * hop((counted * (TEN + 3) - i) / 4);
        if (down > 0) (q[0] += 0.75 * soft(down) * (rnd(i, 3) - 0.35), (q[1] -= (0.35 + 0.5 * rnd(i, 4)) * soft(down)), (q[2] = r + 0.1 + fallen(down, q[2] - r - 0.1)));
        return [...q, this.fits(o.k), 1];
      })),
      watch: { ...this.travel(x, NOTES), ...(right > 0 ? { h: this.travel(1, NOTES).h - 2 * soft(right * 2) } : {}), bad: x >= 1 ? 1 - soft(right * 2) : 0 },
      flag: now < 0 ? { says: says[0], yaw: 0, up: 0 } : this.turns_(says[now], says[now + 1], flips[now]),
      sunk: p(FLY, 0, 0.6), more: l(MANY, 0.3, 0.8), field: l(MANY, 0.25, 1), right, fall: 0,
    }; // prettier-ignore
  }

  /* ---------- the picture ---------- */
  draw(s, cam, t) {
    const { set, shape: S, art } = this,
      things = [{ shape: S.map, m: pose({ at: [...set.mid, 0], yaw: this.tall ? 0 : -0.012 }), map: art.map, paper: true }],
      rest = misfit(s.notes, s.turn),
      yaw = (cam.yaw * Math.PI) / 180,
      // in the film the paper and the passport make room for the words
      aside = (a, b) => [0, 1].map((j) => (b ? mix(a[j], b[j], soft(s.sunk)) : a[j])),
      hands = (p, time, shapes) => {
        const up = (roll) => within(p, pose({ at: [0, 0, shapes === S.small ? 0 : 1.2], roll }));
        things.push({ shape: shapes[0], m: up((time * Math.PI) / 6), flat: true }, { shape: shapes[1], m: up(time * 2 * Math.PI), flat: true });
      };
    for (let k = 0; k < N; k++) {
      const p = this.place(k);
      things.push({ shape: S.clock, m: p, map: art.dial, tint: BODY[k] });
      hands(p, this.now + hour(k) - 1 + s.turn[k], [S.hour, S.minute]);
      // the thread, and its tag
      const [a, z] = this.ends(k),
        sag = this.sag(k),
        mid = along(a, z, sag, set.hangs[k]),
        // (it hangs before every thread: no line runs over what it says)
        front = (k % 3 ? [0, -0.8, 0.75] : [0, -0.55, 0]).map((v, j) => mid[j] + v), // two of them under their threads
        w = s.swing[k];
      S.threads[k].set(strung(a, z, sag, 0.032, Math.abs(rest[k]) > 0.02 ? (rest[k] > 0 ? RED : BLUE) : [0.62, 0.45, 0.2]));
      things.push({ shape: S.threads[k] });
      things.push({ shape: S.tag, m: pose({ at: front, yaw: (set.open.yaw * Math.PI) / 180, lean: 0.5, roll: 0.05 * (rnd(k, 3) - 0.5) + 0.35 * Math.sin(w * 14) * w, size: this.tall ? 1.05 : 1 }), map: this.tag(s.notes[k]), paper: true });
    }
    s.beads.forEach(([x, y, z, size, red], i) => {
      if (size > 0.01) things.push({ shape: S.bead, m: pose({ at: [x, y, z], yaw: -0.3 + 0.2 * rnd(i, 5), size: this.radius * size }), tint: red > 0.5 ? RED : BLUE });
    });
    if (s.more > 0) this.others(s, things, hands);
    if (s.field > 0) this.many(s, things);
    const w = s.watch,
      pw = pose({ at: w.at, yaw, lean: 0.55, roll: w.roll, size: w.size });
    things.push({ shape: S.watch, m: pw, map: w.bad > 0.5 ? art.wrong : art.watch });
    hands(pw, w.h, S.small);
    const f = s.flag;
    things.push({ shape: S.card, m: pose({ at: [...aside(set.flag, set.side?.[0]), f.up], yaw: -0.1 + f.yaw, lean: 0.34 * Math.cos(f.yaw) + f.up, size: this.tall ? 1.1 : 1 }), map: this.paper(f.says) });
    if (set.pass) things.push({ shape: S.passport, m: pose({ at: [...aside(set.pass, set.side?.[1]), 0], yaw: set.pass[2] }), map: art.cover });
    const [x, y, l] = set.line,
      r = 0.42,
      mx = this.mode === 'film' && !this.own ? 0 : this.marble.x,
      q = -(mx * l) / r,
      [ax, ay, aw, ad] = cam.away;
    this.town.box = [ax - aw * 0.8, ax + aw * 0.8, ay - ad * 0.8, ay + 0.7 * ad, 4.2];
    return {
      cam, things, blocks: [], strips: [], meshes: [],
      balls: s.sunk < 1 ? [{ at: [x + mx * l, y, r - 0.07 - 1.2 * s.sunk], r, roll: [Math.cos(q), 0, Math.sin(q), Math.sin(q) * 0.48, 0.88, -Math.cos(q) * 0.48, -Math.sin(q) * 0.88, 0.48, Math.cos(q) * 0.88] }] : [],
      print: this.printed.ink, printAt: this.printed.at, faint: clamp(s.sunk * 1.3), line: s.sunk > 0.7 ? undefined : [x, y, l, set.line[3] * (1 - s.sunk / 0.7)], away: cam.away, blur: cam.blur,
      edge: this.mode === 'open' ? (this.tall ? [0.02, 0.06, 0.02, 0.18] : [0.04, 0.05, 0.04, 0.12]) : this.tall ? [0.02, this.foot, 0.02, 0.2] : [0.05, this.foot, 0.05, 0.16],
    }; // prettier-ignore
  }
  /** The three other cities, and all notes that were not on the trip. */
  others(s, things, hands) {
    const { set, shape: S, art } = this;
    MORE.forEach((c, k) => {
      const v = clamp(s.more * 1.5 - 0.2 * k);
      if (v <= 0) return;
      const [x, y] = set.more[k],
        p = pose({ at: [x, y, 0.06 + (this.mode === 'turn' ? 2.6 * (soft(v) - 1) : fallen(v, 7))], yaw: ((set.open.yaw * 0.6 - x * 0.9) * Math.PI) / 180, lean: 0.2, size: 0.62 * set.clock });
      things.push({ shape: S.clock, m: p, map: art.dial, tint: BODY[[4, 3, 0][k]] });
      hands(p, this.now + CITIES[c][2] - 1, [S.hour, S.minute]);
    });
    const v = soft(s.more * 2.2 - 1.2);
    if (v <= 0) return;
    if (this.spun !== set || this.spun_ !== v) {
      const at = (c) => ((k) => (k >= 0 ? point(this.place(k), [0, 0.1, 1.2]) : ((q) => [set.more[q][0], set.more[q][1] + 0.05, 0.8 * set.clock])(MORE.indexOf(c))))(TRIP.indexOf(c)),
        trip = (a, b) => TRIP.some((c, k) => [a, b].includes(c) && [a, b].includes(TRIP[(k + 1) % N]) && a !== b);
      S.net.set(this.trips.links.filter(([a, b]) => !trip(a, b)).flatMap(([a, b]) => strung(at(a), at(b).map((z, j) => mix(at(a)[j], z, v)), 0.3, 0.028, [0.62, 0.45, 0.2], 10)));
      Object.assign(this, { spun: set, spun_: v });
    }
    things.push({ shape: S.net });
  }
  /** One watch for each of the 160 round trips, as it comes home. */
  many(s, things) {
    const { set, shape: S, art } = this,
      [X, Y, d, cols] = set.field,
      rows = this.trips.wrong.length / cols,
      base = (k) => [X + ((k % cols) - (cols - 1) / 2) * d, Y - Math.floor(k / cols) * d * 1.04];
    if (this.sown !== set) {
      // those that are right never move again: one shape for each row
      this.sown = set;
      this.rows = Array.from({ length: rows }, (_, r) => {
        const o = [];
        this.trips.wrong.forEach((w, k) => {
          if (w || Math.floor(k / cols) !== r) return;
          const [x, y] = base(k);
          for (const [list, roll] of [[TICKS.body, 0], [TICKS.hour, (this.now * Math.PI) / 6], [TICKS.minute, this.now * 2 * Math.PI]]) moved(o, list, this.lies(x, y, k, roll, 0));
        });
        return this.town.thing(o);
      });
    }
    // in the film they fall onto the table; when it is the visitor's again they sink into the paper, so that nothing flies over the map
    const drop = (r) => ((v) => (this.mode === 'turn' ? 1.1 * (soft(v) - 1) : fallen(v, 9)))(clamp(s.field * 1.6 - 0.6 * (r / rows))),
      there = (r) => s.field * 1.6 > 0.6 * (r / rows);
    this.rows.forEach((shape, r) => there(r) && things.push({ shape, m: pose({ at: [0, 0, drop(r)] }), map: art.watch }));
    let n = 0;
    this.trips.wrong.forEach((w, k) => {
      if (!w) return;
      const [x, y] = base(k),
        r = Math.floor(k / cols),
        u = soft(s.right * 1.9 - 0.55 - 0.7 * (n++ / 41));
      if (!there(r)) return;
      const z = drop(r) + 0.25 * hop(u);
      things.push({ shape: S.tick, m: this.lies(x, y, k, 0, z), map: u < 0.5 ? art.wrong : art.watch });
      for (const [shape, turn] of [[S.tickHour, ((this.now + w * (1 - u)) * Math.PI) / 6], [S.tickMinute, this.now * 2 * Math.PI]]) things.push({ shape, m: this.lies(x, y, k, turn, z), flat: true });
    });
  }
  /** A small watch on its back, its twelve away from the visitor. */
  lies(x, y, k, roll, z) {
    const a = 0.16 * (rnd(k, 8) - 0.5);
    return pose({ at: [x + 0.05 * (rnd(k, 9) - 0.5), y + 0.05 * (rnd(k, 10) - 0.5), z + 0.12], yaw: a, lean: Math.PI / 2, roll, size: this.set.field[4] });
  }
}
/** Corners of a shape, at the place m, added to a list. */
function moved(o, list, m) {
  for (let i = 0; i < list.length; i += 12) {
    const p = point(m, list.slice(i, i + 3)),
      n = [0, 1, 2].map((r) => m[r] * list[i + 3] + m[4 + r] * list[i + 4] + m[8 + r] * list[i + 5]),
      l = Math.hypot(...n);
    for (const v of p) o.push(v);
    for (const v of n) o.push(v / l);
    for (let j = 6; j < 12; j++) o.push(list[i + j]);
  }
  return o;
}
/** A watch with few corners: there are many of them. */
const GOLD = [0.86, 0.56, 0.16],
  TICKS = {
    body: (() => {
      const o = turned([], [0, 0, 0], 1, [[0.16, 0.84], [0, 1.02], [-0.14, 1], [-0.17, 0.86]], GOLD, 0.96, 18); // prettier-ignore
      disc(o, [0, -0.14, 0], 0.88, [1, 1, 1], 0.6, [0, 0, 1, 1], 18);
      return tube(o, [[0, 0, 0.98, 0.1], [0, 0, 1.22, 0.14], [0, 0, 1.3, 0]], GOLD, 0.95, 8);
    })(),
    hour: hand(0.48, 0.09, -0.17),
    minute: hand(0.74, 0.06, -0.18),
  };
