/* The ring that is gone: seven wooden guests on a round table that stands as high as they disagree. The model, and its film. Between any two guests is a thread, for what
 * they say of each other: the redder, the more of its groups of three do not fit. The number is worked out anew for those who are there, and
 *
 *     the lower side of the table is exactly so many blocks high, and a guest who leaves lowers it by 1 at most.
 *
 * So the first block that reaches up to the table says how many must leave at least. In the film everybody who leaves takes one block away and stands on it:
 * when three stand there, no block is left, and the table lies on the floor. In "Your turn" it is another party, and its number is all that one is told. */
import { floor } from './town-film.mjs';
import { between, clamp, hop, mix, RED as RED_, BLUE as BLUE_, soft, Tale } from './town-tale.mjs';
import { card } from './town-clocks.mjs';
import { calls, others, parties, seven, without } from './clocks.mjs';
import { cyclesOf, spectrum } from './published-maths.mjs';
import { box, BRASS, linear, lines, point, pose, quad, rnd, SERIF, sheet, strung, ThingTown, TINT, tube, turned } from './things.mjs';

const SEAT = [0, 2, 3, 1, 4, 5, 6], // where each guest sits, as in the film
  STEP = 1.5, // so high is 1
  R = 4.1, // the table,
  PLATE = 0.34,
  SITS = 3.05, // and its guests, so that none stands before another one's name
  AROUND = [0, 38, 91, 150, 210, 269, 322].map((a) => (a * Math.PI) / 180),
  RED = linear('#cf3524'),
  ROSE = linear('#ecaea2'),
  PALE = linear('#a9b9e4'),
  BLUE = linear('#3553bd'),
  WOOD = linear('#e2b67a'),
  SKIN = linear('#fbdcae'),
  CREAM = linear('#fffaf0'),
  mix3 = (a, b, u) => a.map((v, i) => mix(v, b[i], u)),
  COATS = ['#3553bd', '#e3a93c', '#cf3b29', '#f3ead8', '#7e9fe0', '#8c2f3c', '#3d8577'].map(linear),
  HAIR = ['#5b2f1a', '#26201f', '#d9a24c', '#7a3a1c', '#3a2418', '#b9b4ad', '#8d4a22'].map(linear),
  BUN = [1, 0, 0, 1, 1, 0, 1];

/** What the film knows of a party without the guests in gone: the number, how many must leave at least, how red every thread is. */
export function party(N, gone) {
  const rounds = cyclesOf(7, N.links.map((l) => [l.s, l.t])).filter((c) => c.length === 3 && !c.some((v) => (gone >> v) & 1)), // prettier-ignore
    wrong = rounds.filter((c) => N.wrong(c)),
    of = (list, l) => list.filter((c) => c.includes(l.s) && c.includes(l.t)).length,
    left = without(N, gone),
    least = wrong.length ? spectrum(left.city.length, left.angles())[0] : 0;
  return { bad: wrong.length, least, must: Math.ceil(least - 1e-9), red: N.links.map((l) => of(wrong, l) / (of(rounds, l) || 1)) };
}

/* ---------- shapes ---------- */
/** A wooden peg doll in its painted coat, looking along -y. */
export function doll(bun) {
  const o = [];
  turned(o, [0, 0, 0], 2, [[0, 0], [0, 0.4], [0.03, 0.45], [0.1, 0.46], [0.45, 0.42], [0.8, 0.34], [1.02, 0.25], [1.1, 0.17]], [1, 1, 1], 0.72, 32, TINT); // prettier-ignore
  turned(o, [0, 0, 0], 2, [[1.0, 0.262], [1.03, 0.29], [1.08, 0.29], [1.11, 0.25]], CREAM, 0.6, 28);
  turned(o, [0, 0, 1.44], 2, Array.from({ length: 15 }, (_, k) => ((a) => [-0.37 * Math.cos(a), Math.max(0, 0.37 * Math.sin(a))])((k / 14) * Math.PI)), SKIN, 0.6, 32); // prettier-ignore
  for (const s of [-1, 1]) {
    tube(o, Array.from({ length: 7 }, (_, k) => ((a) => [s * 0.125, -0.335 - 0.022 * -Math.cos(a), 1.46, 0.036 * Math.sin(a)])((k / 6) * Math.PI)), [0.02, 0.025, 0.06], 0.8, 10); // prettier-ignore
    // cheeks
    tube(o, Array.from({ length: 5 }, (_, k) => ((a) => [s * 0.205, -0.292 - 0.012 * -Math.cos(a), 1.355, 0.055 * Math.sin(a)])((k / 4) * Math.PI)), linear('#eb9a83'), 0.5, 10); // prettier-ignore
    // arms along the coat
    tube(o, [[s * 0.3, 0, 0.98, 0.0], [s * 0.33, -0.01, 0.95, 0.08], [s * 0.43, -0.06, 0.72, 0.09], [s * 0.42, -0.14, 0.52, 0.075], [s * 0.41, -0.16, 0.48, 0]], [0.86, 0.86, 0.86], 0.72, 12, TINT); // prettier-ignore
  }
  const cap = [];
  turned(cap, [0, 0, 0], 2, Array.from({ length: 12 }, (_, k) => ((a) => [0.4 * Math.cos(a), Math.max(0, 0.4 * Math.sin(a))])((1 - k / 11) * 1.95 )), [1, 1, 1], 0.55, 32, TINT - 1); // prettier-ignore
  if (bun) turned(cap, [0, 0, 0.45], 2, Array.from({ length: 11 }, (_, k) => ((a) => [-0.17 * Math.cos(a), Math.max(0, 0.17 * Math.sin(a))])((k / 10) * Math.PI)), [1, 1, 1], 0.55, 20, TINT - 1); // prettier-ignore
  // it sits a little to the back
  const [c, s] = [Math.cos(0.62), Math.sin(0.62)];
  for (let i = 0; i < cap.length; i += 12) {
    for (const j of [0, 3]) [cap[i + j + 1], cap[i + j + 2]] = [c * cap[i + j + 1] + s * cap[i + j + 2], -s * cap[i + j + 1] + c * cap[i + j + 2]];
    cap[i + 1] += 0.012;
    cap[i + 2] += 1.45;
  }
  return [o, cap];
}
/** The table: a plate of wood on a post, which goes down into the floor. Its lower side is at 0. */
function table() {
  const o = [];
  turned(o, [0, 0, 0], 2, [[0, 0], [0, R - 0.1], [0.05, R - 0.02], [0.12, R], [PLATE - 0.1, R], [PLATE - 0.03, R - 0.03], [PLATE, R - 0.1]], WOOD, 0.3, 96); // prettier-ignore
  turned(o, [0, 0, 0], 2, [[PLATE, R - 0.1], [PLATE, 0]], WOOD, 0.3, 96);
  // a fine painted line runs round it
  turned(o, [0, 0, 0], 2, [[PLATE + 0.004, R - 0.28], [PLATE + 0.004, R - 0.34]], BLUE, 0.5, 96);
  turned(o, [0, 0, 0], 2, [[-0.32, 0.75], [-0.3, 0.95], [-0.06, 1.1], [0, 1.1]], WOOD, 0.3, 40);
  return o;
}
/** Its post is a brass screw. */
function screw() {
  const path = [];
  for (let k = 0; k <= 60; k++) path.push([-7 + (k / 60) * 6.8, k % 2 ? 0.44 : 0.36]);
  return turned([], [0, 0, 0], 2, path, BRASS, 0.95, 28);
}
const cube = (k) => {
  const o = box([], [0, 0, STEP / 2], [STEP, STEP, STEP - 0.012], linear(['#e7bf87', '#d9a765', '#efd2a1'][k % 3]), 0.3, 0.05),
    h = STEP / 2;
  return quad(o, [[-h + 0.06, -h - 0.002, 0.06], [h - 0.06, -h - 0.002, 0.06], [h - 0.06, -h - 0.002, STEP - 0.06], [-h + 0.06, -h - 0.002, STEP - 0.06]], [1, 1, 1], 0.4, [(k % 4) / 4, 0, (k % 4 + 1) / 4, 1]); // prettier-ignore
};
/** A little open box for a ring; it is empty. */
function empty() {
  const o = [],
    blue = linear('#24408f'),
    silk = linear('#fdf3e4');
  box(o, [0, 0, 0.42], [1.7, 1.5, 0.84], blue, 0.5, 0.12);
  box(o, [0, 0, 0.84], [1.46, 1.26, 0.08], silk, 0.45, 0.04);
  for (const s of [-1, 1]) box(o, [0, s * 0.33, 0.9], [1.4, 0.56, 0.2], silk, 0.45, 0.1);
  tube(o, [[-0.72, 0.76, 0.86, 0], [-0.72, 0.76, 0.86, 0.05], [0.72, 0.76, 0.86, 0.05], [0.72, 0.76, 0.86, 0]], BRASS, 0.95, 12);
  return o;
}
const lid = () => {
  const o = box([], [0, -0.16, 0.78], [1.7, 0.42, 1.5], linear('#24408f'), 0.5, 0.12);
  return box(o, [0, -0.36, 0.78], [1.42, 0.06, 1.22], linear('#fdf3e4'), 0.45, 0.03);
};
export const stand = (w, h) => {
  const o = box([], [0, 0, h / 2], [w, 0.05, h], CREAM, 0.42, 0.02);
  return quad(o, [[-w / 2 + 0.01, -0.027, 0.01], [w / 2 - 0.01, -0.027, 0.01], [w / 2 - 0.01, -0.027, h - 0.01], [-w / 2 + 0.01, -0.027, h - 0.01]], [1, 1, 1], 0.42, [0, 0, 1, 1]); // prettier-ignore
};
const pointer = () => tube([], [[0, 0, 0, 0.05], [1.2, 0, 0, 0.05], [1.2, 0, 0, 0.12], [1.65, 0, 0, 0]], BRASS, 0.95, 14); // prettier-ignore

/** The glass of the detective: a brass ring on a wooden stick, lying. */
function glass() {
  const o = tube([], Array.from({ length: 29 }, (_, k) => ((a) => [0.62 * Math.cos(a), 0.62 * Math.sin(a), 0.12, 0.075])((k / 28) * 2 * Math.PI)), BRASS, 0.95, 12);
  tube(o, [[0.66, 0, 0.12, 0.06], [0.9, 0, 0.12, 0.06], [0.9, 0, 0.12, 0.1], [1.0, 0, 0.12, 0.12], [1.8, 0, 0.12, 0.14], [1.9, 0, 0.12, 0.1], [1.92, 0, 0.12, 0]], linear('#8a3f2a'), 0.7, 14); // prettier-ignore
  return o;
}
/* the small tables of the other parties */
const MINI = 0.6, // so high is 1 there
  ROUND = 0.72;
/** A small table with seven guests on it. */
function small() {
  const o = [];
  turned(o, [0, 0, 0], 2, [[0, 0], [0, ROUND], [0.02, ROUND + 0.02], [0.09, ROUND + 0.02], [0.11, ROUND], [0.11, 0]], WOOD, 0.3, 28);
  for (let v = 6; v >= 0; v--) {
    const a = ((v + 0.5) / 7) * 2 * Math.PI,
      c = [ROUND * 0.7 * Math.cos(a), ROUND * 0.7 * Math.sin(a), 0.11];
    turned(o, c, 2, [[0, 0], [0, 0.13], [0.2, 0.11], [0.33, 0.06]], COATS[v], 0.7, 9);
    turned(o, [c[0], c[1], c[2] + 0.4], 2, [[-0.11, 0], [-0.08, 0.08], [0, 0.115], [0.02, 0.112]], SKIN, 0.6, 9);
    turned(o, [c[0], c[1], c[2] + 0.4], 2, [[0.02, 0.118], [0.07, 0.095], [0.118, 0]], HAIR[v], 0.55, 9);
  }
  return o;
}
const leg = () => turned([], [0, 0, 0], 2, [[0, 0.24], [0.05, 0.24], [0.08, 0.09], [1, 0.09]], BRASS, 0.95, 14),
  /** A blue block of few corners: a hundred of them stand there. Its edges are cut a little. */
  brick = () => {
    const [a, b, h, e] = [0.28, 0.255, MINI - 0.015, 0.03],
      o = [],
      ring = (r, z) => [[-r, -r, z], [r, -r, z], [r, r, z], [-r, r, z]], // prettier-ignore
      [p, q, t] = [ring(a, 0), ring(a, h - e), ring(b, h)];
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      quad(o, [p[k], p[j], q[j], q[k]], BLUE, 0.6);
      quad(o, [q[k], q[j], t[j], t[k]], BLUE, 0.6);
    }
    return quad(o, t, BLUE, 0.6);
  };

/* ---------- print ---------- */
const NUMBERS = 4;
function figures() {
  const c = sheet(1024, 256),
    g = c.getContext('2d');
  const wood = ['#e7bf87', '#d9a765', '#efd2a1'];
  for (let k = 0; k < NUMBERS; k++) {
    g.fillStyle = wood[k % 3];
    g.fillRect(256 * k, 0, 256, 256);
    g.fillStyle = '#24408f';
    lines(g, String(k + 1), 256 * k + 128, 128, 200, 190, 600);
  }
  return c;
}
export function written(text, w, h, colour = '#1b2a63', size = 0.62) {
  const c = sheet(w, h),
    g = c.getContext('2d');
  g.fillStyle = '#fffdf7';
  g.fillRect(0, 0, w, h);
  g.fillStyle = colour;
  lines(g, text, w / 2, h / 2, w * 0.86, h * size, 600);
  return c;
}

/* ---------- the film ---------- */
export const beats = [
  { part: 'What it does', go: 1.8, say: 'A ring is gone. A detective asks seven guests<br>when they came.' },
  { part: 'The problem', go: 2.4, say: 'Ben came two hours after Anna,<br>Carla one hour after Ben.' },
  { go: 1.7, say: 'But Carla says: six hours after Anna.<br>That does not fit.' },
  { go: 1.6, say: 'At least how many must leave,<br>until the rest agree?' },
  { part: 'Try it', go: 3.6, say: 'Four are out, and the rest agree.<br>Can you do it with fewer?' },
  { part: 'Why', go: 2.8, say: 'The table stands as high as they disagree:<br>2.06 blocks.' },
  { go: 2.5, say: 'A guest who leaves lowers it<br>by one block at most.' },
  { part: 'The idea', go: 2.4, say: 'No two can bring it to the floor.<br>So at least three must leave.' },
  { go: 2.4, say: 'Carla is the third. The table is down:<br>the rest agree.' },
  { part: 'The test', go: 3.4, say: '40 other parties: blocks show how many had<br>to leave. No table stands higher.' },
  { go: 1.2, say: 'The height is quickly calculated,<br>even for thousands of guests.' },
];
const [ASK, SAY, BUT, ALL, FOUR, WHY, ONE, TWO, THREE, TEST, QUICK] = beats.keys(),
  /** Who goes in the film: first four, then the three who are enough, each with when they go in that movement. */
  TRIED = [4, 2, 3, 5],
  ENOUGH = [3, 5, 4],
  /** What they say in the film: [thread, hours, where its paper stands]. */
  SAID = [[[0, 2], '2 h', 'Ben later'], [[2, 4], '1 h', 'Carla later'], [[0, 4], '6 h', 'Carla later']],
  INK_ = '#1b2a63',
  ones = (g) => [...g.toString(2)].filter((c) => c === '1').length,
  note = (a, b, colour) => [[a, 176, colour, 600], [b, 92]],
  /** From one place to another in a bow. */
  leap = (from, to, u, more = 1.1, round = 0) => to.map((q, j) => mix(from[j], q, u) + (j === 1 ? -round * hop(u) : j === 2 ? (more + 0.12 * Math.hypot(to[0] - from[0], to[1] - from[1])) * hop(u) : 0)),
  scaled = (at, z) => ((m) => ((m[8] *= z), (m[9] *= z), (m[10] *= z), m))(pose({ at })),
  bits = (list) => list.reduce((a, v) => a | (1 << v), 0);

/** The model, and its film. */
export class Guests extends Tale {
  constructor() {
    super(beats);
    this.parties = [seven(), ...Array.from({ length: others }, (_, k) => calls(k))];
    this.which = 0; // 0: the party of the film
    this.many = parties().filter((_, i) => i % 4 === 3); // every fourth of the 160 of the test
    this.tries = [{ at: this.lines.find((l) => l[2] === beats[FOUR].say)[1] - 0.25, done: () => !this.now.bad && this.row.length < 4 && this.stands.every((a) => !a.from) && this.level < 0.01 }];
    this.gone = 0;
    this.row = []; // who is out, in the order in which they left
    this.states = new Map();
    this.stands = Array.from({ length: 7 }, () => ({ u: 0, out: 0, from: null, slot: 0 })); // u: how far on its way
    this.dyes = this.now.red.map((r) => this.dye(r, this.now.bad));
    this.level = this.now.least;
    this.v = 0;
    this.mark = null; // how high it was before the last one left
    this.near = null;
    this.hold = null;
    this.turned = 0;
    this.limits = { yaw: [-44, 40], pitch: [-12, 40], far: [0.5, 1.12] };
  }
  get N() {
    return this.parties[this.which];
  }
  /** What is known of party `which` without those in gone. */
  known(gone, which = this.which) {
    const k = 128 * which + gone;
    if (!this.states.has(k)) this.states.set(k, party(this.parties[which], gone));
    return this.states.get(k);
  }
  /** The fewest who are enough, found by trying: for the button that sends out one after another. */
  get enough() {
    const all = Array.from({ length: 128 }, (_, g) => g).sort((a, b) => ones(a) - ones(b));
    return all.find((g) => !this.known(g).bad);
  }
  get now() {
    return this.known(this.gone);
  }
  dye(r, bad) {
    r **= 1.6;
    return !bad ? BLUE : r < 0.001 ? PALE : mix3(ROSE, RED, r);
  }

  /* ---------- once ---------- */
  open(canvas) {
    this.build(new ThingTown(canvas));
  }
  build(town) {
    this.town = town;
    const dolls = [0, 1].map((b) => doll(b).map((o) => town.thing(o)));
    this.shape = { dolls, table: town.thing(table()), screw: town.thing(screw()), cubes: [0, 1, 2].map((k) => town.thing(cube(k))), empty: town.thing(empty()), lid: town.thing(lid()), name: town.thing(stand(1.24, 0.46)), card: town.thing(stand(3.5, 1.75)), pointer: town.thing(pointer()), threads: town.loose(21 * 4 * 7 * 6), tag: town.thing(card(1.36, 0.92)), glass: town.thing(glass()), small: town.thing(small()), leg: town.thing(leg()), brick: town.thing(brick()) }; // prettier-ignore
    this.art = { figures: town.picture(figures()), names: {} };
  }
  name(n) {
    return (this.art.names[n] ??= this.town.picture(written(n, 384, 142)));
  }
  /** What the paper says: about those who are left. */
  says(mode = this.mode) {
    const { must, bad, least } = this.now;
    if (mode === 'turn') return bad ? note(least.toFixed(2), 'blocks high', RED_) : note('0', 'the rest agree', BLUE_);
    return bad ? [[`at least ${must}`, 140, RED_, 600], [this.gone ? 'more must leave' : 'must leave', 96]] : [['the rest', 130, BLUE_, 600], ['agree', 130, INK_, 600]]; // prettier-ignore
  }

  /* ---------- for each size of the window ---------- */
  lay(w, h, tall) {
    this.tall = tall;
    this.set = tall
      ? { table: [-0.9, 2.6], tower: [4.1, 0.9], row: [-4.5, -4.9, 1.5], card: [-2.3, -10.6, 0.06], box: [3.0, -12, -0.4], glass: [0.4, -13, 0.5], glass_: [-1.6, -9.4, 0.5], text: [0, -6.2], side: [0.7, -4.0, -1.75], says: [2.7, -7.7, 0.1], thing: [-3.7, -8.8, -0.3], open: { at: [0, -0.9, 1.6], far: 60, yaw: -3, pitch: 34, lens: 24, shift: [0, 0.02], away: [0, 0, 11, 17], blur: 0.12 } }
      : { table: [0, 1.6], tower: [6.1, 0.4], row: [-5.4, -4.6, 1.62], card: [-8.3, -0.4, 0.14], box: [9.3, -2.6, -0.5], glass: [6.9, -4.1, 0.35], glass_: [8.6, -3.4, 0.35], text: [0, -6.4], side: [-5.95, 0.7, -1.85], says: [9.7, 1.9, -0.12], thing: [12.6, -1.5, -0.5], open: { at: [0.5, 0.2, 1.5], far: 35, yaw: -5, pitch: 31, lens: 24, shift: [0, 0], away: [0, 1, 18, 14], blur: 0.13 } }; // prettier-ignore
    const { set } = this,
      [tx, ty] = set.table,
      up = tall ? 0.12 : 100 / h,
      z = tall ? 1 : Math.max(1, 0.73 / (1 - 242 / h)) * Math.max(1, (1.5 * h) / w),
      cam = (x, y, high, far, yaw, pitch, wide, deep, more = 0) => ({ at: [x, y, high], far: far * z, yaw, pitch, lens: 24, shift: [0, up + more], away: [x, y + 0.5, wide, deep], blur: 0.12 }),
      [fx, fy] = (set.field = tall ? [0, -40] : [0, -36]);
    set.grid = tall ? [5, 2.15, 2.5] : [10, 2.35, 2.75]; // how many in a row, how far apart
    if (tall) {
      const all = cam(0, 0.6, 1.4, 62, -3, 32, 12, 15);
      this.cams = [cam(-0.6, -2.0, 1.2, 55, -3, 28, 11, 14), cam(tx, ty, 3.6, 38, -3, 42, 9, 9), cam(tx, ty, 3.6, 38, -3, 42, 9, 9), all, all, all, all, all, all, cam(fx, fy, 0.5, 71, -3, 38, 12, 18), cam(fx, fy - 1.5, 0.5, 68, -5, 32, 12, 18)];
    } else {
      const all = cam(-0.1, 0.6, 1.7, 31.5, -4, 27, 18, 11);
      this.cams = [cam(6.3, 0.2, 2.4, 27, -8, 24, 14, 9), cam(tx + 0.4, ty - 0.6, 3.6, 23.5, -4, 42, 12, 8), cam(tx + 0.4, ty - 0.6, 3.6, 23.5, -4, 42, 12, 8), cam(1.5, 1, 2.2, 28, -5, 30, 16, 10), all, all, all, all, all, cam(fx, fy, 0.6, 36, -4, 34, 19, 12), cam(fx + 1, fy - 0.6, 0.6, 31, -8, 28, 18, 10)];
    }
    set.turn = this.cams[WHY];
    // On the way to "Your turn" the other parties stand right behind the place of the table. It rises out of the paper with its new party, and only when
    // it stands they sink into it: so there is always something to see
    set.near = [fx, ty + (tall ? 16.5 : 12.5)];
    this.foot = (tall ? 300 : 215) / h;
    this.ways = { [FOUR]: [0, 0.35], [WHY]: [0, 0.4], [TEST]: [0, 0.6] };
    const W = tall ? 11 : 14,
      H = tall ? W / 4 : W / 8,
      c = sheet(2048, tall ? 512 : 256),
      g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 2048, c.height);
    g.fillStyle = '#fff';
    (tall ? ['The higher the table,', 'the more do not fit.'] : ['The higher the table, the more do not fit.']).forEach((s, k) => lines(g, s, 1024, 128 + 200 * k, 2000, ((tall ? 0.74 : 0.62) * 2048) / W));
    if (h < 700 && !tall) Object.assign(this.set.open, { far: 43, shift: [0, -0.04] });
    this.printed = { ink: this.town.ink(c, this.printed?.ink), at: [this.set.text[0] - W / 2, this.set.text[1] - H / 2, W, H] };
  }
  /** Is it on the way from the other parties to "Your turn"? */
  get leaves() {
    return this.mode === 'turn' && this.in < 1;
  }
  camera(t) {
    if (!this.leaves) return super.camera(t);
    const { set } = this,
      from = this.cams.at(-1),
      by = set.near[1] - set.field[1],
      back = ([x, y, ...more]) => [x, y + by, ...more];
    return between({ ...from, at: back(from.at), away: back(from.away) }, set.turn, soft(this.in));
  }
  state(t) {
    return this.leaves ? this.held_() : super.state(t);
  }
  seat(v) {
    const a = AROUND[SEAT[v]],
      [x, y] = this.set.table;
    return [x - Math.sin(a) * SITS, y - Math.cos(a) * SITS];
  }
  /** Where the k-th of those who are out stands: before the film in a row in front, later at the side, where no words are. */
  slot(k, open = this.mode === 'open' || (this.own && !this.used)) {
    const [x, y, d] = open ? this.set.row : this.set.side;
    if (open) return [x + k * d, y - (k % 2) * 0.12, 0];
    return this.tall ? [x + (k % 4) * d, y - 1.5 * (k > 3), 0] : [x + (k % 4) * d, y - 2 * (k > 3) - (k % 2) * 0.12, 0];
  }
  get top() {
    return Math.max(0, this.level) * STEP + PLATE;
  }
  /** Where the foot of guest v is. */
  place(v) {
    if (this.hold?.v === v) return this.hold.at;
    const a = this.stands[v],
      out = !!((this.gone >> v) & 1),
      to = out ? this.slot(a.slot) : [...this.seat(v), this.top];
    if (!a.from || a.u >= 1) return to;
    const u = soft(a.u),
      from = a.from;
    return leap(from, to, u);
  }

  /* ---------- the hand ---------- */
  under({ eye, d }) {
    let best = null,
      near = Infinity;
    for (let v = 0; v < 7; v++) {
      const [x, y, z] = this.place(v),
        m = this.tall ? 1.25 : 1;
      // a doll is a post
      for (let h = 0.25; h < 1.8; h += 0.25) {
        const p = [x - eye[0], y - eye[1], z + h - eye[2]],
          t = p.reduce((s, q, i) => s + q * d[i], 0),
          e = Math.sqrt(Math.max(0, p.reduce((s, q) => s + q * q, 0) - t * t));
        if (e < 0.5 * m && t < near) ((near = t), (best = v));
      }
    }
    return best;
  }
  over(ray) {
    this.near = ray && !this.hold ? this.under(ray) : null;
    return this.near === null && !(ray && this.papers(ray)) ? '' : 'pointer';
  }
  label() {
    const v = this.near;
    if (v === null || this.hold) return null;
    const [x, y, z] = this.place(v);
    return { at: [x, y, z + 1.95], html: `<b>${this.N.city[v].n}</b> press to ${(this.gone >> v) & 1 ? 'bring back' : 'send out'}` };
  }
  /** The paper, for another party. */
  papers(ray) {
    const [x, y] = this.set.says,
      t = (y - ray.eye[1]) / ray.d[1];
    return this.mode === 'turn' && t > 0 && Math.abs(ray.eye[0] + ray.d[0] * t - x) < 1.8 && Math.abs(ray.eye[2] + ray.d[2] * t - 0.9) < 1.1;
  }
  press(ray) {
    if (this.papers(ray)) return (this.other(), true);
    const v = this.under(ray);
    if (v === null) return false;
    this.send(v);
    return true;
  }
  /** A guest can be carried, too. */
  take(ray) {
    const v = this.under(ray);
    if (v === null) return false;
    const p = this.place(v);
    this.grab = { v, z: p[2] + 0.9, x: floor(ray, p[2] + 0.9), p, moved: false };
    return true;
  }
  pull(ray) {
    const g = this.grab,
      q = g && floor(ray, g.z);
    if (!g || (!g.moved && Math.hypot(q[0] - g.x[0], q[1] - g.x[1]) < 0.35)) return;
    g.moved = true;
    this.hold = { v: g.v, at: [g.p[0] + q[0] - g.x[0], g.p[1] + q[1] - g.x[1], g.p[2] + 0.55] };
  }
  drop() {
    const { hold: held, grab } = this;
    this.grab = null;
    this.hold = null;
    if (!held) return;
    const [x, y] = this.set.table,
      out = Math.hypot(held.at[0] - x, held.at[1] - y) > R + 0.2;
    if (out !== !!((this.gone >> held.v) & 1)) this.send(held.v, held.at);
    else Object.assign(this.stands[grab.v], { from: held.at, u: 0.35 });
  }
  /** Guest v is sent out, or comes back. */
  send(v, from = this.place(v)) {
    const before = this.now.least,
      out = !((this.gone >> v) & 1);
    this.gone ^= 1 << v;
    if (out) {
      // the first free place in the row
      const free = [0, 1, 2, 3, 4, 5, 6].find((k) => !this.row.some((q) => this.stands[q].slot === k));
      this.stands[v].slot = free;
      this.row.push(v);
      this.mark = before;
    } else {
      this.row = this.row.filter((q) => q !== v);
      this.mark = null;
    }
    Object.assign(this.stands[v], { from, u: 0 });
    this.turned = 1;
    this.near = null;
    this.acts++;
  }
  /** Another party sits down. */
  other() {
    this.which = 1 + (this.which % others);
    this.sits();
    this.turned = 1;
  }
  /** The page's own handle: the next of those who are enough goes; then all come back. */
  next() {
    const v = [3, 5, 4, 0, 1, 2, 6].find((q) => (this.enough >> q) & 1 && !((this.gone >> q) & 1));
    if (this.now.bad && v !== undefined) this.send(v);
    else for (const q of [...this.row]) this.send(q);
  }
  entered(player, live) {
    super.entered(player, live);
    document.getElementById('l-out').onclick = () => (this.next(), player.wake(true));
  }
  key(e) {
    const k = '1234567'.indexOf(e.key),
      by = { ArrowLeft: -1, ArrowRight: 1 }[e.key],
      // left and right: another guest, in the order in which they sit; up and down: this one goes, or comes back
      seats = [...SEAT.keys()].sort((a, b) => ((SEAT[a] + 3) % 7) - ((SEAT[b] + 3) % 7));
    if (by) return ((this.near = seats[(seats.indexOf(this.near ?? seats[by > 0 ? 6 : 0]) + by + 7) % 7]), true);
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const v = this.near ?? 3;
      this.send(v);
      this.near = v;
      return true;
    }
    if (e.key.toLowerCase() === 'p' && this.mode === 'turn') return (this.other(), true);
    if (k < 0) return false;
    this.send(k);
    return true;
  }
  told() {
    const { least, must, bad } = this.now;
    return `${this.row.length ? this.row.map((v) => this.N.city[v].n).join(', ') + (this.row.length > 1 ? ' are out. ' : ' is out. ') : ''}${bad ? `The table is ${least.toFixed(2)} blocks high. At least ${must} must leave.` : 'The table lies on the floor: the rest agree.'}`;
  }
  /** Everybody is at the table, and it is as high as they disagree. */
  sits() {
    this.gone = 0;
    this.row = [];
    this.stands.forEach((a) => Object.assign(a, { u: 0, from: null, slot: 0 }));
    this.dyes = this.now.red.map((r) => this.dye(r, this.now.bad));
    if (this.which === 0 || this.mode !== 'turn') this.level = this.now.least;
    Object.assign(this, { mark: null, near: null, hold: null, grab: null, acts: 0 });
  }
  home(mode = this.mode) {
    this.which = mode === 'turn' ? 1 : 0;
    this.v = 0;
    this.turned = 0;
    this.sits();
    this.level = this.now.least;
  }
  takes_over() {
    this.home('try');
    TRIED.forEach((v, k) => ((this.gone |= 1 << v), this.row.push(v), (this.stands[v].slot = k)));
    this.level = 0;
    this.dyes = this.now.red.map((r) => this.dye(r, 0));
  }
  tell() {
    const { least, must, bad } = this.now,
      need = this.known(0).must,
      n = ['Nobody is', 'One is', 'Two are', 'Three are', 'Four are', 'Five are', 'Six are', 'Seven are'][this.row.length];
    if (bad) return this.row.length ? `${n} out: ${least.toFixed(2)} blocks.<br>At least ${must} more must leave.` : `Another party: ${least.toFixed(2)} blocks high.<br>So at least ${must} must leave. Who?`;
    return this.row.length > need ? `The rest agree. But ${['', 'one is', 'two are', 'three are'][need]} enough.<br>Can you find them?` : `${n} out, and the rest agree.<br>The number told you: fewer was impossible.`;
  }
  moves_(dt) {
    let moves = !!this.hold;
    for (const a of this.stands) if (a.from) ((a.u = Math.min(1, a.u + dt / 0.75)), (moves = true), a.u >= 1 && (a.from = null));
    // the table is heavy: it goes when the guest has left it
    const waits = this.stands.some((a) => a.from && a.u < 0.4),
      go = this.now.least - this.level;
    if (!waits && (go || this.v)) {
      this.v += go * 30 * dt - this.v * 8.5 * dt;
      this.level += this.v * dt;
      if (this.level < 0) ((this.level = 0), (this.v *= -0.2));
      if (Math.abs(go) < 0.0015 && Math.abs(this.v) < 0.01) ((this.level = this.now.least), (this.v = 0));
      moves = true;
    }
    if (this.turned) ((this.turned = Math.max(0, this.turned - dt / 0.9)), (moves = true));
    this.now.red.forEach((r, i) => {
      const to = this.dye(r, this.now.bad),
        c = this.dyes[i];
      if (c.some((v, k) => Math.abs(v - to[k]) > 0.002)) ((this.dyes[i] = mix3(c, to, 1 - Math.exp(-dt * 5))), (moves = true));
      else this.dyes[i] = to;
    });
    return moves;
  }

  /* ---------- the picture ---------- */
  held_() {
    return {
      who: `p${this.which}`,
      at: this.stands.map((_, v) => this.place(v)),
      level: Math.max(0, this.level),
      dyes: this.dyes.map((c) => [...c]),
      ties: this.N.links.map((l) => +!(((this.gone >> l.s) & 1) || ((this.gone >> l.t) & 1) || this.hold?.v === l.s || this.hold?.v === l.t)),
      thick: Array(21).fill(1),
      tags: [0, 0, 0],
      tower: [0, 1, 2].map((k) => this.stood(k)),
      card: { says: this.says(), yaw: 0, up: 0.3 * hop(this.turned) },
      sunk: +(this.mode !== 'open'),
      far: this.mode === 'turn' ? 1 : 0, // the tower stays as it is
    };
  }
  /** Where block k of the tower stands. */
  stood(k) {
    return [this.set.tower[0] + 0.05 * (rnd(k, 8) - 0.5), this.set.tower[1], k * STEP];
  }
  told_(t) {
    const p = (k, a, b) => this.part(t, k, a, b),
      N = this.parties[0],
      { side } = this.set,
      known = (list) => this.known(bits(list), 0),
      seats = N.city.map((_, v) => [...this.seat(v), 0]),
      spot = (k) => this.slot(k, false),
      // who is out, and how far on the way: those of the four, and back; then the three who are enough
      four = TRIED.map((_, i) => p(FOUR, 0.16 * i + 0.1, 0.16 * i + 0.34)),
      back = TRIED.map((_, i) => p(WHY, 0.1 * i, 0.1 * i + 0.3)),
      three = [ONE, TWO, THREE].map((k) => p(k, 0.24, 0.62)),
      gives = [ONE, TWO, THREE].map((k) => p(k, 0, 0.36));
    // the table is heavy: it goes when the guest has left it
    let level = known([]).least;
    TRIED.forEach((_, i) => (level = mix(level, known(TRIED.slice(0, i + 1)).least, p(FOUR, 0.16 * i + 0.24, 0.16 * i + 0.46))));
    level = mix(level, known([]).least, p(WHY, 0.4, 1));
    ENOUGH.forEach((_, i) => (level = mix(level, known(ENOUGH.slice(0, i + 1)).least, p([ONE, TWO, THREE][i], 0.5, 1))));
    const top = level * STEP + PLATE,
      at = seats.map(([x, y]) => [x, y, top]),
      off = Array(7).fill(0); // how much of a guest is away from the table
    TRIED.forEach((v, i) => {
      if (four[i] > 0) at[v] = back[i] > 0 ? leap(spot(i), at[v], back[i]) : leap(at[v], spot(i), four[i]);
      off[v] = Math.max(off[v], clamp(4 * four[i]) * (1 - clamp(4 * back[i] - 3)));
    });
    ENOUGH.forEach((v, i) => {
      if (three[i] > 0) at[v] = leap(at[v], [...spot(i).slice(0, 2), STEP], three[i]);
      off[v] = Math.max(off[v], clamp(4 * three[i]));
    });
    // what the threads show
    const paint = (list) => ((s) => s.red.map((r) => this.dye(r, s.bad)))(known(list)),
      steps = [[paint([]), 1], [N.links.map(() => PALE), p(ASK, 0, 0.7)]],
      of = SAID.map(([[a, b]]) => N.links.findIndex((l) => l.s === a && l.t === b)),
      told = [p(SAY, 0.35, 0.65), p(SAY, 0.7, 1), p(BUT, 0, 0.5)],
      quiet = p(ALL, 0, 0.5);
    steps.push([N.links.map((_, i) => (of.includes(i) ? BLUE : PALE)), p(SAY, 0.3, 0.6)], [N.links.map((_, i) => (of.includes(i) ? RED : PALE)), p(BUT, 0.5, 1)], [paint([]), p(ALL, 0.3, 1)]);
    TRIED.forEach((_, i) => steps.push([paint(TRIED.slice(0, i + 1)), p(FOUR, 0.16 * i + 0.2, 0.16 * i + 0.46)]));
    steps.push([paint([]), p(WHY, 0.4, 0.9)]);
    ENOUGH.forEach((_, i) => steps.push([paint(ENOUGH.slice(0, i + 1)), p([ONE, TWO, THREE][i], 0.55, 1)]));
    const dyes = steps.reduce((c, [to, u]) => (u <= 0 ? c : u >= 1 ? to : c.map((v, i) => mix3(v, to[i], u))), steps[0][0]);
    // the paper is turned round
    const says = [
        [['at least 3', 140, RED_, 600], ['must leave', 96]], note('How many', 'must leave?', INK_), note('4 out', 'the rest agree', BLUE_), note('2.06', 'blocks high', RED_), note('1.17', 'blocks high', RED_), note('0.63', 'blocks high', RED_), note('0', 'the rest agree', BLUE_),
      ], // prettier-ignore
      flips = [p(ASK, 0, 0.6), p(FOUR, 0.78, 1), p(WHY, 0.74, 1), ...[ONE, TWO, THREE].map((k) => p(k, 0.76, 1))],
      now = flips.findLastIndex((v) => v > 0);
    return {
      who: 'p0', at, level, dyes,
      ties: N.links.map((l) => 1 - Math.max(off[l.s], off[l.t])),
      thick: N.links.map((_, i) => (of.includes(i) ? mix(1, 2.6, told[of.indexOf(i)] * (1 - quiet)) : mix(1, 0.7, told[0] * (1 - quiet)))),
      tags: told.map((u) => u * (1 - quiet)),
      tower: [0, 1, 2].map((k) => {
        const i = 2 - k, // the upper one goes first
          u = gives[i];
        return u > 0 ? leap(this.stood(k), spot(i), u, 0.2, this.tall ? 2.5 : 5.2) : this.stood(k);
      }),
      card: now < 0 ? { says: says[0], yaw: 0, up: 0 } : this.turns_(says[now], says[now + 1], flips[now]),
      sunk: p(ASK, 0, 0.8), far: this.plain(t, TEST, 0.3, 1),
    }; // prettier-ignore
  }
  draw(s, cam) {
    const { set, shape: S, art } = this,
      N = this.parties[+s.who.slice(1)],
      { open } = set,
      [tx, ty] = set.table,
      z = s.level * STEP,
      yaw = (open.yaw * Math.PI) / 180,
      go = (a, b) => (b ? a.map((v, j) => mix(v, b[j], soft(s.sunk))) : a),
      things = [{ shape: S.table, m: pose({ at: [tx, ty, z], yaw: 0.3 }) }, { shape: S.screw, m: pose({ at: [tx, ty, z] }) }],
      list = [];
    N.links.forEach((l, i) => {
      const [a, b] = [s.at[l.s], s.at[l.t]],
        said = clamp((s.thick[i] - 1) / 1.6),
        h = mix(0.2 + 0.08 * rnd(i, 4), 1.24, said),
        w = 0.028 * s.thick[i] * s.ties[i];
      if (w > 0.002) list.push(...strung([a[0], a[1], a[2] + h], [b[0], b[1], b[2] + h], 0.02, w, s.dyes[i], 4));
    });
    S.threads.set(list);
    things.push({ shape: S.threads });
    s.at.forEach((p, v) => {
      const lifted = this.near === v ? 0.1 : 0,
        out = clamp((Math.hypot(p[0] - tx, p[1] - ty) - SITS) * 2),
        inward = Math.atan2(tx - p[0], -(ty - p[1])), // looks to the middle, and half to the visitor
        m = pose({ at: [p[0], p[1], p[2] + lifted], yaw: yaw * 0.5 + mix(0.28 * Math.sin(inward), 0.12 * (rnd(v, 6) - 0.5), out), size: 1.12 }),
        [body, cap] = S.dolls[BUN[v]];
      things.push({ shape: body, m, tint: COATS[v] }, { shape: cap, m, tint: HAIR[v] });
      things.push({ shape: S.name, m: pose({ at: [p[0], p[1] - 0.58, p[2] + lifted + 0.44], yaw: yaw * 0.5 + 0.1 * (rnd(v, 7) - 0.5), lean: 0.2 }), map: this.name(N.city[v].n) });
    });
    // what three of them say stands on the table, each at its thread
    SAID.forEach(([[a, b], hours, who], i) => {
      const u = s.tags[i];
      if (u <= 0.01) return;
      const [p, q] = [this.seat(a), this.seat(b)],
        x = (p[0] + q[0]) / 2 + [-0.35, 0, 0.35][i],
        y = (p[1] + q[1]) / 2 + [-0.2, -0.35, -0.2][i];
      things.push({ shape: S.tag, m: pose({ at: [x, y, z + PLATE + 1.6 * (1 - soft(u)) + 0.02], yaw: yaw * 0.6, lean: 0.35, size: clamp(u * 3) }), map: this.paper([[hours, 190, i === 2 ? RED_ : INK_, 600], [who, 128]], 768, 520), paper: true }); // prettier-ignore
    });
    s.tower.forEach((at, k) => things.push({ shape: S.cubes[k], m: pose({ at, yaw: yaw * 0.4 + 0.09 * (rnd(k, 9) - 0.5) }), map: art.figures, grain: 0, seed: k }));
    // a brass hand on the table shows its height at the blocks
    const [bx, by] = set.tower;
    things.push({ shape: S.pointer, m: pose({ at: [bx - STEP / 2 - 1.68, by - 0.2, z + 0.06] }) });
    const c = s.card,
      card = go(set.card, set.says);
    things.push({ shape: S.card, m: pose({ at: [card[0], card[1], c.up], yaw: yaw - card[2] * 0.4 + c.yaw, lean: 0.3 * Math.cos(c.yaw) + c.up, size: this.tall && s.sunk ? mix(1, 0.86, s.sunk) : 1 }), map: this.paper(c.says) });
    const box_ = go(set.box, set.thing),
      b = { at: [box_[0], box_[1], 0], yaw: box_[2] };
    things.push({ shape: S.empty, m: pose(b) }, { shape: S.lid, m: pose({ at: point(pose(b), [0, 0.76, 0.84]), yaw: box_[2], lean: 0.42 }) });
    const g = go(set.glass, set.glass_);
    things.push({ shape: S.glass, m: pose({ at: [g[0], g[1], 0], yaw: g[2] }) });
    // the other parties are far behind the camera until it goes there, and then the table is
    const { leaves } = this,
      there = !leaves && cam.at[1] < set.field[1] + 12;
    if (there) things.length = 0;
    if (leaves) {
      const low = 7 * (soft(this.in * 2.4) - 1);
      for (const o of things) ((o.m = o.m ? [...o.m] : pose({ at: [0, 0, 0] })), (o.m[14] += low));
      this.others(1, things, set.near, -5 * soft(this.in * 1.8 - 0.8));
    }
    else if (s.far > 0 && cam.at[1] < ty - 8) this.others(s.far, things);
    const [ax, ay, aw, ad] = cam.away;
    this.town.box = [ax - aw * 0.75, ax + aw * 0.75, ay - ad * 0.75, ay + 0.75 * ad, 6.6];
    return {
      cam, things, blocks: [], strips: [], meshes: [], print: this.printed.ink, printAt: this.printed.at, faint: clamp(s.sunk * 1.4), away: cam.away, blur: cam.blur,
      edge: this.mode === 'open' ? (this.tall ? [0.02, 0.08, 0.02, 0.14] : [0.04, 0.06, 0.04, 0.1]) : this.tall ? [0.02, this.foot, 0.02, 0.2] : [0.05, this.foot, 0.05, 0.14],
    }; // prettier-ignore
  }
  /** The other parties: small tables as high as the number says, each beside as many blocks as guests had to leave. u: how far they have risen;
   * down: how deep they have sunk. */
  others(u, things, field = this.set.field, down = 0) {
    const { set, shape: S } = this,
      [fx, fy] = field,
      [n, dx, dy] = set.grid,
      rows = Math.ceil(this.many.length / n);
    this.many.forEach(({ least, fewest }, i) => {
      const r = Math.floor(i / n),
        x = fx + ((i % n) - (n - 1) / 2) * dx - 0.35,
        y = fy + (r - (rows - 1) / 2) * dy,
        v = soft((u * 1.9 - 0.9 * (i / 39)) / 1),
        z = least * MINI * v;
      things.push({ shape: S.small, m: pose({ at: [x, y, z + down], yaw: rnd(i, 3) * 6 }) });
      if (z > 0.02) things.push({ shape: S.leg, m: scaled([x, y, down], z) });
      for (let k = 0; k < fewest; k++) things.push({ shape: S.brick, m: pose({ at: [x + 1.13, y - 0.1, k * MINI + down], yaw: 0.12 * (rnd(i * 5 + k, 9) - 0.5) }) });
    });
  }
}
