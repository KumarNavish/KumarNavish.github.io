/* A wooden beam, on which topics are hung: the model, and its film, of those who answer hate and those who post it. Every topic weighs the same, and
 *
 *     it hangs as far from the middle as one side writes about it more often than the other: at log2(b / a),
 *
 * so the beam adds up what the topics say, and comes to rest at tan(angle) = PULL x sum. One topic hardly moves it, many do. a and b are read off a figure of an
 * earlier preprint (data/published.json). The hateful post and its answer lie there covered. In the film stand behind the beam all who were in the collection, a peg
 * for each; and at a second place the 100 people of the test, who go to the side that the program told. */
import { BLUE as BLUE_, clamp, fallen, hop, INK, mix, RED as RED_, soft, Tale } from './town-tale.mjs';
import { doll } from './town-guests.mjs';
import { ANSWERED, POSTED, PULL, RIGHT } from './words-film.mjs';
import { box, BRASS, linear, lines, point, pose, quad, rnd, sheet, strung, ThingTown, TINT, tube, turned } from './things.mjs';

const BLUE = linear('#3553bd'),
  RED = linear('#cf3524'),
  CREAM = linear('#fffaf0'),
  SKIN = linear('#fbdcae'),
  WOODS = ['#ecca96', '#dcab6b', '#f1d8ae', '#d3a062', '#e4ba80'],
  WOOD = linear('#d9a765'),
  /** So far from the middle hangs what one side writes about twice as often. */
  ARM = 8.4,
  HIGH = 7.1, // the beam,
  LONG = 6.5, // and half of it
  BLOCK = [1.78, 0.42, 0.84],
  LEVEL = { Pride: 1, Religion: 2, Terrorism: 3, Leader: 4, Government: 1, Law: 3, Ridicule: 1, 'Negative emotion': 4, Hate: 2, Swearing: 1, Envy: 3 }, // how long its thread is
  FIRST = ['Religion', 'Swearing', 'Law'], // what hangs there when the visitor comes
  ROW = ['Government', 'Hate', 'Religion', 'Leader', 'Envy', 'Law', 'Ridicule', 'Pride', 'Swearing', 'Negative emotion', 'Terrorism'];

/* ---------- shapes ---------- */
function post() {
  const o = [];
  turned(o, [0, 0, 0], 2, [[0, 1.9], [0.12, 1.96], [0.24, 1.92], [0.3, 1.8], [0.34, 1.5], [0.42, 1.42], [0.55, 1.36], [0.62, 1.1], [0.7, 0.62], [0.95, 0.42], [1.3, 0.36], [1.4, 0.46], [1.55, 0.5], [1.7, 0.46], [1.8, 0.34], [3.2, 0.4], [4.6, 0.31], [5.4, 0.27], [5.5, 0.4], [5.62, 0.44], [5.74, 0.4], [5.84, 0.28], [HIGH - 0.35, 0.25], [HIGH - 0.35, 0.25], [HIGH - 0.35, 0.33], [HIGH - 0.15, 0.36], [HIGH - 0.15, 0.36], [HIGH - 0.15, 0]], WOOD, 0.3, 44); // prettier-ignore
  // a brass fork holds the axle
  for (const s of [-1, 1]) box(o, [0, s * 0.36, HIGH + 0.02], [0.34, 0.08, 0.62], BRASS, 0.95, 0.03);
  turned(o, [0, 0, HIGH], 1, [[-0.5, 0], [-0.5, 0.1], [-0.47, 0.15], [-0.4, 0.15], [-0.4, 0.09], [0.4, 0.09], [0.4, 0.15], [0.5, 0.12], [0.5, 0]], BRASS, 0.95, 24); // prettier-ignore
  return o;
}
/** The beam, its middle at 0: the left half has a blue end, the right one a red one; a brass needle stands on it. */
function beam(arms) {
  const o = [];
  // it is thinner at its ends
  const n = 26,
    at = (k) => -LONG + (2 * LONG * k) / n,
    thick = (x) => 0.2 + 0.17 * (1 - (x / LONG) ** 2),
    ring = (x) => [[-0.2, -thick(x)], [0.2, -thick(x)], [0.2, thick(x)], [-0.2, thick(x)]]; // prettier-ignore
  for (let k = 0; k < n; k++) {
    const [a, b] = [at(k), at(k + 1)],
      [p, q] = [ring(a), ring(b)],
      paint = Math.abs((a + b) / 2) > LONG * 0.84 ? (a < 0 ? BLUE : RED) : null;
    for (let s = 0; s < 4; s++) quad(o, [[a, ...p[s]], [b, ...q[s]], [b, ...q[(s + 1) % 4]], [a, ...p[(s + 1) % 4]]], paint ?? linear('#e6bd83'), paint ? 0.6 : 0.3); // prettier-ignore
  }
  for (const s of [-1, 1]) {
    quad(o, ((r) => (s > 0 ? r : [...r].reverse()))(ring(s * LONG).map((v) => [s * LONG, ...v])), s < 0 ? BLUE : RED, 0.6);
    turned(o, [s * LONG, 0, 0], 0, (s < 0 ? [[-0.3, 0], [-0.28, 0.1], [-0.18, 0.15], [-0.06, 0.1], [0, 0.14], [0.02, 0.14]] : [[-0.02, 0.14], [0, 0.14], [0.06, 0.1], [0.18, 0.15], [0.28, 0.1], [0.3, 0]]), BRASS, 0.95, 20); // prettier-ignore
  }
  box(o, [0, 0, 0], [0.7, 0.46, 0.86], BRASS, 0.95, 0.06);
  tube(o, [[0, 0, 0.4, 0.07], [0, 0, 0.6, 0.05], [0, 0, 1.9, 0.022], [0, 0, 2.1, 0]], BRASS, 0.95, 12);
  // a small ring for every topic
  for (const x of arms) tube(o, Array.from({ length: 13 }, (_, k) => ((a) => [x + 0.09 * Math.sin(a), 0, -thick(x) - 0.07 - 0.09 * Math.cos(a), 0.022])((k / 12) * 2 * Math.PI)), BRASS, 0.95, 6); // prettier-ignore
  return o;
}
const block = (k) => {
  const [w, d, h] = BLOCK,
    o = box([], [0, 0, h / 2], [w, d, h], linear(WOODS[k % 5]), 0.3, 0.05),
    [u, v] = [(k % 3) / 3, Math.floor(k / 3) / 4];
  quad(o, [[-w / 2 + 0.05, -d / 2 - 0.002, 0.05], [w / 2 - 0.05, -d / 2 - 0.002, 0.05], [w / 2 - 0.05, -d / 2 - 0.002, h - 0.05], [-w / 2 + 0.05, -d / 2 - 0.002, h - 0.05]], [1, 1, 1], 0.36, [u, v, u + 1 / 3, v + 1 / 4]); // prettier-ignore
  return tube(o, [[0, 0, h - 0.02, 0.05], [0, 0, h + 0.04, 0.05], [0, 0, h + 0.05, 0.03], [0, 0, h + 0.05, 0]], BRASS, 0.95, 10);
};
/** The plate behind the needle. */
function scale() {
  const o = [],
    n = 28,
    at = (k, r, y) => ((a) => [r * Math.sin(a), y, r * Math.cos(a)])(((k / n) * 2 - 1) * 0.62),
    uv = ([x, , z]) => [0.5 + x / 2.8, 1 - (z - 0.9) / 1.7];
  for (let k = 0; k < n; k++) {
    const P = [at(k, 1.25, 0.2), at(k + 1, 1.25, 0.2), at(k + 1, 2.3, 0.2), at(k, 2.3, 0.2)];
    for (const i of [0, 1, 2, 0, 2, 3]) o.push(...P[i], 0, -1, 0, 1, 1, 1, 0.5, ...uv(P[i]));
    const Q = P.map((p) => [p[0], 0.27, p[2]]);
    for (const i of [2, 1, 0, 3, 2, 0]) o.push(...Q[i], 0, 1, 0, ...CREAM, 0.5, -1, -1);
    quad(o, [P[3], P[2], Q[2], Q[3]], BRASS, 0.95);
  }
  box(o, [0, 0.3, 0.75], [0.16, 0.06, 1.3], BRASS, 0.95, 0.02);
  return o;
}
function spool() {
  const o = [],
    W = linear('#e6bd83');
  turned(o, [0, 0, 0], 2, [[0, 0], [0, 0.6], [0.05, 0.64], [0.13, 0.62], [0.2, 0.45], [0.2, 0.45], [0.2, 0.34]], W, 0.3, 32);
  turned(o, [0, 0, 0], 2, [[1.24, 0.34], [1.24, 0.45], [1.24, 0.45], [1.31, 0.62], [1.39, 0.64], [1.44, 0.6], [1.44, 0.6], [1.44, 0.14], [1.44, 0.14], [1.3, 0.12]], W, 0.3, 32); // prettier-ignore
  const path = [];
  for (let k = 0; k <= 44; k++) path.push([0.2 + (k / 44) * 1.04, (k % 2 ? 0.5 : 0.465) + 0.02 * Math.sin(k * 0.4)]);
  turned(o, [0, 0, 0], 2, path, BLUE, 0.5, 32);
  return o;
}
/** One peg of many: a small figure of few corners. */
function peg(o, [x, y, z = 0], size, colour, n = 6) {
  turned(o, [x, y, z], 2, [[0, 0.2 * size], [0.42 * size, 0.13 * size], [0.5 * size, 0.05 * size]], colour, 0.62, n);
  return turned(o, [x, y, z + 0.6 * size], 2, [[-0.13 * size, 0.04 * size], [-0.03 * size, 0.14 * size], [0.08 * size, 0.12 * size], [0.145 * size, 0]], SKIN, 0.5, n);
}
/** So many pegs in uneven rows, in a field from the middle outwards. */
function crowd(many, side, [x, y, wide, deep], size) {
  const near = [],
    far = [],
    step = Math.sqrt((wide * deep) / many),
    n = Math.max(1, Math.round(wide / step));
  for (let i = 0; i < many; i++)
    peg(Math.floor(i / n) * (deep / Math.ceil(many / n)) < 3 ? near : far, [x + side * ((i % n) + 0.5 * (Math.floor(i / n) % 2) + 0.42 * (rnd(i, 2) - 0.5)) * (wide / n), y + (Math.floor(i / n) + 0.42 * (rnd(i, 3) - 0.5)) * (deep / Math.ceil(many / n))], size * (0.9 + 0.2 * rnd(i, 4)), side < 0 ? BLUE : RED); // prettier-ignore
  return [near, far];
}
const COIN = 1.15;
/** A brass coin; its middle at 0. */
function coin() {
  const o = turned([], [0, 0, 0], 2, [[-0.09, 0], [-0.09, COIN - 0.06], [-0.05, COIN], [0.05, COIN], [0.09, COIN - 0.04], [0.09, COIN - 0.2], [0.06, COIN - 0.22], [0.06, 0]], BRASS, 0.95, 48); // prettier-ignore
  // what it is worth here is printed on it
  const at = (k) => ((a) => [0.9 * Math.cos(a), 0.9 * Math.sin(a)])((k / 40) * 2 * Math.PI);
  for (let k = 0; k < 40; k++) for (const [x, y] of [[0, 0], at(k), at(k + 1)]) o.push(x, y, 0.075, 0, 0, 1, 1, 1, 1, 0.8, 0.5 + x / 1.8, 0.5 - y / 1.8); // prettier-ignore
  return o;
}
const paper = (w, h) => quad(box([], [0, 0, 0.02], [w, h, 0.03], CREAM, 0.42, 0.012), [[-w / 2, -h / 2, 0.036], [w / 2, -h / 2, 0.036], [w / 2, h / 2, 0.036], [-w / 2, h / 2, 0.036]], [1, 1, 1], 0.42, [0, 0, 1, 1]), // prettier-ignore
  stand = (w, h) => quad(box([], [0, 0, h / 2], [w, 0.05, h], CREAM, 0.42, 0.02), [[-w / 2 + 0.01, -0.027, 0.01], [w / 2 - 0.01, -0.027, 0.01], [w / 2 - 0.01, -0.027, h - 0.01], [-w / 2 + 0.01, -0.027, h - 0.01]], [1, 1, 1], 0.42, [0, 0, 1, 1]); // prettier-ignore

/* ---------- print ---------- */
const NAMES = { 'Negative emotion': ['Bad', 'feelings'] };
function topics(words) {
  const c = sheet(1536, 1024),
    g = c.getContext('2d');
  words.forEach((s, k) => {
    const [x, y] = [512 * (k % 3), 256 * Math.floor(k / 3)];
    g.fillStyle = WOODS[k % 5];
    g.fillRect(x, y, 512, 256);
    // a little grain
    g.fillStyle = '#7a4a1a12';
    for (let i = 0; i < 26; i++) g.fillRect(x, y + 256 * rnd(i, k), 512, 1 + 5 * rnd(i, k + 20));
    g.fillStyle = '#1b2a63';
    const l = NAMES[s] ?? [s];
    lines(g, l, x + 256, y + 126, 440, l.length > 1 ? 104 : 142, 600);
  });
  return c;
}
function ticks() {
  const c = sheet(560, 340),
    g = c.getContext('2d');
  g.fillStyle = '#fffbf0';
  g.fillRect(0, 0, 560, 340);
  const u = 200;
  g.translate(280, 340 + 0.9 * u);
  for (let k = -12; k <= 12; k++) {
    // every mark is one more doubling, in quarters
    const a = Math.atan(PULL * k * 0.25);
    g.save();
    g.rotate(a);
    g.fillStyle = k < 0 ? '#3553bd' : k > 0 ? '#cf3524' : '#1b2a63';
    const w = k % 4 ? 3 : 7;
    g.fillRect(-w / 2, -2.2 * u, w, k % 4 ? 34 : 70);
    g.restore();
  }
  return c;
}
/** The post: whose it is and what it says are covered. */
function covered(blue) {
  const c = sheet(720, 880),
    g = c.getContext('2d'),
    [dark, mid, pale] = blue ? ['#3553bd', '#a9b8e6', '#d3dbf4'] : ['#cf3524', '#e9b3a8', '#f3d3cb'],
    bar = (x, y, w, h, colour) => ((g.fillStyle = colour), g.beginPath(), g.roundRect(x, y, w, h, h * 0.3), g.fill());
  g.fillStyle = '#fffdf8';
  g.fillRect(0, 0, 720, 880);
  g.fillStyle = blue ? '#8fa3e2' : '#ee9c8c';
  g.beginPath();
  g.arc(140, 150, 62, 0, 7);
  g.fill();
  bar(236, 104, 260, 34, mid);
  bar(236, 160, 170, 24, pale);
  (blue ? [540, 575, 460] : [560, 580, 510, 570, 350]).forEach((w, k) => bar(72, 290 + 92 * k, w, 58, dark));
  [0, 1, 2].forEach((k) => bar(80 + 160 * k, 790, 90, 26, '#dfe5f7'));
  return c;
}
function fifty() {
  const c = sheet(256, 256),
    g = c.getContext('2d');
  g.fillStyle = '#e8b64c';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#7a4a10';
  lines(g, ['50'], 128, 132, 230, 150, 600);
  return c;
}
function label(text, colour) {
  const c = sheet(720, 360),
    g = c.getContext('2d');
  g.fillStyle = '#fffdf7';
  g.fillRect(0, 0, 720, 360);
  g.fillStyle = colour;
  lines(g, text, 360, 180, 640, 124, 600);
  return c;
}

/* ---------- the film ---------- */
export const beats = [
  { part: 'What it does', go: 2, say: 'Someone posts hate. We keep it covered.<br>Somebody else answers.' },
  { part: 'The problem', go: 2.4, say: 'On Twitter we found 1,239 who answered<br>and 548 who posted hate.' },
  { go: 2.3, say: 'Here is somebody new. Can their writing tell<br>which side this person is on?' },
  { part: 'Try it', go: 1.9, say: 'This person writes about religion.<br>The beam hardly moves. Nobody can know.', also: 'Hang up what else this person may write about.' },
  { part: 'Why', go: 1.3, say: 'Each topic hangs toward those who write<br>about it more often: here, 1.2 times.' },
  { part: 'The idea', go: 4.8, say: 'Many small pulls add up.<br>Together they lean to those who answer.' },
  { go: 1.5, say: 'A program weighs all words,<br>together with activity.' },
  { part: 'The test', go: 3.2, say: 'Of 100 new people, half from each side,<br>it told the right side for 78.' },
  { go: 1.2, say: 'A coin would get 50 right.<br>It is a hint, never a verdict.' },
  { go: 2, say: 'It could help to find and support people<br>who answer hate. That was not tested yet.' },
];
const [HATE, CROWD, WHO, ONE, WHY, MANY, SIDE, TEST, LUCK, HELP] = beats.keys(),
  /** What the new person of the film writes about, in the order in which it is hung up. */
  WRITES = ['Religion', 'Swearing', 'Law', 'Leader', 'Negative emotion', 'Terrorism', 'Government'],
  note = (a, b, d, colour = INK) => [[a, 150, colour, 600], [b, 84], [d, 84]], // prettier-ignore
  /** It swings and comes to rest: from 0 to 1. */
  swings = (u) => ((u = clamp(u)), 1 - (1 - u) ** 2.4 * Math.cos(2 * Math.PI * 1.3 * u)),
  ABOVE = 9, // so high the new person waits, out of sight
  PLAIN = linear('#e8c48e'),
  DARK = linear('#a8713a'),
  TELL = 0.14; // below this the beam is as good as level

/** The model, and its film. */
export class Beam extends Tale {
  /** words: [topic, how often those write about it who answer, and those who post] */
  constructor(words) {
    super(beats);
    this.words = words;
    this.arm = words.map(([, a, p]) => Math.log2(p / a)); // below 0: to those who answer
    this.hangs = words.map(([w]) => FIRST.includes(w));
    this.go = words.map(() => 1); // how far each is on its way to where it belongs
    this.angle = this.rest;
    this.v = 0;
    this.near = null;
    this.flip = 0;
    this.still = 0;
    this.writes = WRITES.map((w) => words.findIndex(([n]) => n === w));
    this.tries = [{ at: this.lines.find((l) => l[2] === beats[ONE].also)[1] - 0.25, done: () => this.still > 3 && this.hangs.filter(Boolean).length > 2 }];
    // the 100: 50 of each side, of whom the program tells 39 rightly; who is told wrongly is chance
    this.people = Array.from({ length: 100 }, (_, i) => ({ red: i % 2, luck: rnd(i, 11) }));
    for (const red of [0, 1]) this.people.filter((q) => q.red === red).sort((a, b) => a.luck - b.luck).forEach((q, k) => (q.right = k < RIGHT / 2)); // prettier-ignore
    const free = [0, 0];
    this.people.forEach((q, i) => (q.mixed = rnd(i, 12)));
    for (const q of [...this.people].sort((a, b) => a.mixed - b.mixed)) ((q.side = q.right ? q.red : 1 - q.red), (q.place = free[q.side]++));
    this.limits = { yaw: [-40, 40], pitch: [-8, 40], far: [0.5, 1.12] };
  }
  /** What the topics on the beam say together, in doublings; above 0: like those who post. */
  get sum() {
    return this.hangs.reduce((s, on, i) => s + (on && this.go[i] >= 1 ? this.arm[i] : 0), 0);
  }
  get all() {
    return this.hangs.reduce((s, on, i) => s + (on ? this.arm[i] : 0), 0);
  }
  /** The angle at which it rests; above 0 its right end is lower. */
  get rest() {
    return Math.atan(PULL * this.sum);
  }
  /** The same for these topics. */
  leans(list) {
    return Math.atan(PULL * list.reduce((s, i) => s + this.arm[i], 0));
  }

  /* ---------- once ---------- */
  open(canvas) {
    this.build(new ThingTown(canvas));
  }
  build(town) {
    this.town = town;
    this.shape = {
      post: town.thing(post()), beam: town.thing(beam(this.arm.map((a) => a * ARM))), blocks: this.words.map((_, k) => town.thing(block(k))), scale: town.thing(scale()),
      spool: town.thing(spool()), post_: town.thing(paper(2.7, 3.3)), side: town.thing(stand(2.7, 1.35)), card: town.thing(stand(3.7, 1.95)), threads: town.loose(this.words.length * 3 * 7 * 6 + 1), person: doll(1).map((o) => town.thing(o)), coin: town.thing(coin()), figures: [BLUE, RED].map((c) => town.thing(peg([], [0, 0], 1.55, c, 12))),
    }; // prettier-ignore
    this.art = { topics: town.picture(topics(this.words.map(([w]) => w))), ticks: town.picture(ticks()), covered: town.picture(covered()), answer: town.picture(covered(true)), fifty: town.picture(fifty()), told: [town.picture(label(['it says:', 'answers hate'], '#2f4cae')), town.picture(label(['it says:', 'posts hate'], '#c2341f'))], sides: [town.picture(label(['people who', 'answer hate'], '#2f4cae')), town.picture(label(['people who', 'post hate'], '#c2341f'))] }; // prettier-ignore
  }
  /** What the beam says, in words. */
  get says() {
    const n = this.hangs.filter(Boolean).length,
      s = this.all;
    if (!n) return ['nothing', 'hangs there', ''];
    if (Math.abs(s) < TELL) return ['level:', 'nobody can', 'know'];
    return [`${(2 ** Math.abs(s)).toFixed(1)} times`, 'more typical of those', s < 0 ? 'who answer hate' : 'who post hate'];
  }
  get papers() {
    const [a, b, d] = this.says;
    return note(a, b, d, Math.abs(this.all) < TELL ? INK : this.all < 0 ? BLUE_ : RED_);
  }

  /* ---------- for each size of the window ---------- */
  lay(w, h, tall) {
    this.tall = tall;
    this.set = tall
      ? { beam: [0, 3], row: [4, 2.05, 1.8, -3.3], post: [3.4, -10.4, -0.14], spool: null, card: [-2.6, -11.2, 0.05], sides: 4.6, text: null, line: [4, 2.05, 2.0, -3.1], rest: [-12, -3, 0, 2], says: [-3.1, -9.3, 0.05], answer: [0.3, -10.7, 0.1], more: [[0.2, -14.0, -0.1], [3.3, -13.8, 0.12]], person: [0, -0.9], blue: [-3.1, -1.4], crowd: [[-0.7, 9, 9, 24], [0.9, 9, 5.4, 18]], test: [0, -46], open: { at: [0, 0, 2.9], far: 72, yaw: -3, pitch: 27, lens: 24, shift: [0, 0.03], away: [0, -1, 12, 19], blur: 0.12 } }
      : { beam: [0, 2], row: [6, 2.1, 1.95, -2.75], post: [9.4, -2.4, -0.22], spool: [-7.9, -5.2], card: [-9.3, -2.3, 0.12], sides: 5.9, text: [0, -6.5], line: [7, 1.98, 0, -2.5], rest: [-11.5, -1.7, 2.05, 2], says: [-9.8, 2.4, 0.12], answer: [12.7, -2.2, 0.12], more: [[15.6, -1.7, -0.1], [15.0, -3.4, 0.22]], person: [0, -0.7], blue: [-3.5, -0.9], crowd: [[-1.2, 7.5, 15, 12], [1.2, 7.5, 9.6, 8.5]], test: [0, -36], open: { at: [0.2, 0, 3.0], far: w > 1100 ? 39 : 43, yaw: -5, pitch: 24, lens: 24, shift: [0, w > 1100 ? -0.03 : -0.1], away: [0, 0.5, 18, 14], blur: 0.12 } }; // prettier-ignore
    const { set } = this,
      [px, py] = set.post,
      [fx, fy] = set.test,
      up = tall ? 0.12 : 100 / h,
      z = tall ? 1 : Math.max(1, 0.73 / (1 - 242 / h)) * Math.max(1, (1.5 * h) / w),
      cam = (x, y, high, far, yaw, pitch, wide, deep, more = 0) => ({ at: [x, y, high], far: far * z, yaw, pitch, lens: 24, shift: [0, up + more], away: [x, y + 0.5, wide, deep], blur: 0.12 });
    if (tall) {
      const all = cam(0, 0, 3.2, 72, -3, 24, 12, 13);
      this.cams = [cam(1.9, py + 0.2, 0, 34, -4, 48, 9, 5.5), { ...cam(0, 13, 1, 84, -3, 38, 13, 22), away: [0, 18, 13, 16] }, cam(0, 0.4, 3, 62, -3, 22, 12, 12), all, cam(0, 1, 4.3, 57, -3, 20, 11, 10), all, all, cam(fx, fy, 0.4, 62, -3, 40, 12, 15), cam(fx, fy - 3, 0.4, 52, -3, 40, 12, 14), cam(1.8, py - 1.7, 0, 39, -4, 48, 9, 7)];
    } else {
      const all = cam(-0.4, 0.8, 4, 38, -4, 19, 19, 10);
      this.cams = [cam(11.9, py - 0.1, 0, 15.5, -5, 46, 9, 6), { ...cam(-1.4, 9.5, 1.4, 39, -4, 34, 22, 16), away: [0, 11.5, 23, 9] }, cam(-0.2, 0.6, 3.9, 34, -6, 18, 17, 9), all, cam(-0.6, 1, 4.1, 31, -4, 15, 14, 8), all, cam(-1.2, 0.8, 4, 35.5, -9, 18, 18, 10), cam(fx, fy - 0.6, 0.5, 31, -4, 35, 18, 10), cam(fx + 0.6, fy - 1.6, 0.4, 26.5, -6, 35, 16, 9), cam(12.6, py + 0.1, 0, 19, 4, 44, 12, 8)];
    }
    set.turn = this.cams[ONE];
    this.foot = (tall ? 300 : 215) / h;
    this.ways = { [MANY]: [0, 0.4], [TEST]: [0, 0.68] };
    if (this.peopled !== tall) {
      this.peopled = tall;
      const both = [crowd(ANSWERED, -1, set.crowd[0], 0.96), crowd(POSTED, 1, set.crowd[1], 0.96)]; // prettier-ignore
      this.shape.crowd = [...both.map(([near]) => near), ...both.map(([, far]) => far)].map((o) => this.town.thing(o));
    }
    if (h < 700 && !tall) (Object.assign(this.set.open, { far: 47, shift: [0, -0.065] }), (this.set.text = null)); // a low window has no room for the printed line
    if (!this.set.text) return (this.printed = { ink: this.town.ink(sheet(4, 4), this.printed?.ink), at: [1e3, 0, 1, 1] });
    const W = 14,
      H = W / 8,
      c = sheet(2048, 256),
      g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 2048, 256);
    g.fillStyle = '#fff';
    lines(g, 'Hang up what a person writes about.', 1024, 128, 1960, (0.64 * 2048) / W);
    this.printed = { ink: this.town.ink(c, this.printed?.ink), at: [this.set.text[0] - W / 2, this.set.text[1] - H / 2, W, H] };
  }
  /** The ring of topic i on the beam, and the foot of its block under it. */
  hook(i, angle = this.angle) {
    const [x, y] = this.set.beam,
      a = this.arm[i] * ARM,
      low = 0.2 + 0.17 * (1 - (a / LONG) ** 2) + 0.16;
    return point(pose({ at: [x, y, HIGH], roll: angle }), [a, 0, -low]);
  }
  under_(i, angle) {
    const [x, y, z] = this.hook(i, angle),
      l = LEVEL[this.words[i][0]];
    return [x, y + 0.5 * (l - 2.5), z - 0.28 - 1.02 * (l - 1) - BLOCK[2]];
  }
  slot(i, open = this.mode === 'open' || (this.own && !this.used)) {
    if (!open) {
      // for the film those that it hangs up lie in one row, in their order; the others are put aside
      const k = this.writes.indexOf(i),
        [n, dx, dy, y] = this.set.line,
        many = Math.min(n, 7 - Math.floor(k / n) * n);
      if (k >= 0) return [((k % n) - (many - 1) / 2) * dx, y - Math.floor(k / n) * dy + 0.1 * (rnd(k, 3) - 0.5), 0];
      const j = this.words.map((_, q) => q).filter((q) => !this.writes.includes(q)).indexOf(i), // prettier-ignore
        [rx, ry, rd] = this.set.rest;
      return [rx + (j % 2) * rd + 0.12 * (rnd(j, 5) - 0.5), ry, Math.floor(j / 2) * (BLOCK[2] + 0.02)];
    }
    const [n, dx, dy, y] = this.set.row,
      k = ROW.indexOf(this.words[i][0]),
      r = Math.floor(k / n),
      many = Math.min(n, ROW.length - r * n);
    return [((k % n) - (many - 1) / 2) * dx + 0.1 * (rnd(k, 2) - 0.5), y - r * dy + 0.1 * (rnd(k, 3) - 0.5), 0];
  }
  place(i) {
    const [a, b] = this.hangs[i] ? [this.slot(i), this.under_(i)] : [this.under_(i), this.slot(i)];
    return this.way(a, b, this.go[i]);
  }
  way(a, b, u) {
    u = soft(u);
    if (u >= 1) return b;
    return a.map((v, j) => mix(v, b[j], j === 2 ? soft(u * 1.25) : u) + (j === 1 ? -1.3 * hop(u) : j === 2 ? 0.9 * hop(u) : 0));
  }

  /* ---------- the hand ---------- */
  under({ eye, d }) {
    let best = null,
      near = Infinity;
    this.words.forEach((_, i) => {
      // its front
      const [x, y, z] = this.place(i),
        t = (y - BLOCK[1] / 2 - eye[1]) / d[1],
        a = eye[0] + d[0] * t - x,
        b = eye[2] + d[2] * t - z,
        more = this.tall ? 0.12 : 0.04;
      if (t > 0 && t < near && Math.abs(a) < BLOCK[0] / 2 + more && b > -more && b < BLOCK[2] + 0.22) ((near = t), (best = i));
    });
    return best;
  }
  over(ray) {
    this.near = ray ? this.under(ray) : null;
    return this.near === null ? '' : 'pointer';
  }
  label() {
    const i = this.near;
    if (i === null || this.go[i] < 1) return null;
    const [w, a, p] = this.words[i],
      n = Math.max(a / p, p / a).toFixed(1),
      at = this.place(i);
    return { at: [at[0], at[1], at[2] + BLOCK[2] + 0.1], html: `<b>${NAMES[w]?.join(' ') ?? w}</b> ${n} times as often by those who ${a > p ? 'answer' : 'post'}` };
  }
  press(ray) {
    const i = this.under(ray);
    if (i === null) return false;
    this.hang(i);
    return true;
  }
  /** Topic i is hung up, or taken down. */
  hang(i) {
    this.hangs[i] = !this.hangs[i];
    this.go[i] = 1 - this.go[i];
    this.near = null;
    this.flip = 1;
    this.still = 0;
  }
  /** The page's own handle: the next topic is hung up; then all are taken down. */
  next() {
    const i = this.words.findIndex((_, k) => !this.hangs[k]);
    if (i >= 0) this.hang(i);
    else this.words.forEach((_, k) => this.hang(k));
  }
  entered(player, live) {
    super.entered(player, live);
    document.getElementById('w-hang').onclick = () => (this.next(), player.wake(true));
  }
  key(e) {
    const k = '1234567890'.indexOf(e.key),
      by = { ArrowLeft: -1, ArrowRight: 1 }[e.key],
      n = ROW.length,
      at = this.near === null ? null : ROW.indexOf(this.words[this.near][0]),
      topic = (j) => this.words.findIndex(([w]) => w === ROW[(j + n) % n]);
    // left and right: another topic; up and down: it is hung up, or taken down
    if (by) return ((this.near = topic(at === null ? (by > 0 ? 0 : n - 1) : at + by)), true);
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const i = this.near ?? topic(0);
      if (this.hangs[i] !== (e.key === 'ArrowUp')) this.hang(i);
      this.near = i;
      return true;
    }
    if (k < 0) return false;
    this.hang(this.words.findIndex(([w]) => w === ROW[k]));
    return true;
  }
  told() {
    const l = this.words.filter((_, i) => this.hangs[i]).map(([w]) => w.toLowerCase());
    return `${l.length ? l.join(', ') + (l.length > 1 ? ' hang' : ' hangs') + ' on the beam. Together: ' : ''}${this.says.join(' ').trim()}.`;
  }
  home(mode = this.mode) {
    this.hangs = this.words.map(([w]) => (mode === 'try' ? WRITES[0] === w : FIRST.includes(w)));
    this.go.fill(1);
    this.angle = this.rest;
    Object.assign(this, { v: 0, near: null, flip: 0, still: 0 });
  }
  takes_over() {
    this.home('try');
  }
  tell() {
    const s = this.all;
    if (!this.hangs.some(Boolean)) return 'Hang up what somebody writes about.<br>To which side does it lean?';
    if (Math.abs(s) < TELL) return 'The beam is level. Nobody can know.<br>Hang up one topic more.';
    return `${(2 ** Math.abs(s)).toFixed(1)} times as typical of those who ${s < 0 ? 'answer' : 'post'} hate.<br>It is a hint, never a verdict.`;
  }
  moves_(dt) {
    let moves = false;
    if (this.mode === 'try') ((this.still += dt), (moves = this.still < 3.2));
    this.go.forEach((u, i) => u < 1 && ((this.go[i] = Math.min(1, u + dt / 0.85)), (moves = true)));
    const off = this.rest - this.angle;
    if (off || this.v) {
      this.v += off * 17 * dt - this.v * 2.3 * dt;
      this.angle += this.v * dt;
      if (Math.abs(off) < 2e-4 && Math.abs(this.v) < 2e-3) ((this.angle = this.rest), (this.v = 0));
      moves = true;
    }
    if (this.flip) ((this.flip = Math.max(0, this.flip - dt / 0.8)), (moves = true));
    return moves;
  }

  /* ---------- the picture ---------- */
  held_() {
    const { set, mode } = this;
    return {
      at: this.words.map((_, i) => this.place(i)),
      on: this.hangs.map((on, i) => +(on && this.go[i] >= 1)),
      angle: this.angle,
      sway: clamp(-0.5 * this.v, -0.2, 0.2),
      card: { says: this.papers, yaw: 0, up: 0.25 * hop(this.flip) },
      sunk: +(mode !== 'open'),
      person: mode === 'open' ? [...set.person, ABOVE] : [...set.person, 0],
      answers: [0, 1, 2].map((k) => +(k ? mode === 'turn' && !this.tall : mode !== 'open')),
      sorted: +(mode === 'turn'),
      coin: +(mode === 'turn'),
    };
  }
  told_(t) {
    const p = (k, a, b) => this.part(t, k, a, b),
      l = (k, a, b) => this.plain(t, k, a, b),
      { set, writes } = this,
      first = this.words.map((_, i) => i).filter((i) => FIRST.includes(this.words[i][0])),
      // when each is hung up: the first alone, the others one after another
      ups = writes.map((_, k) => (k ? [MANY, 0.02 + 0.125 * (k - 1), 0.02 + 0.125 * (k - 1) + 0.17] : [ONE, 0, 0.5])),
      falls = writes.map((_, k) => (k ? [MANY, ups[k][2], Math.min(1, ups[k][2] + 0.19)] : [ONE, 0.5, 1])),
      down = first.map((_, k) => p(HATE, 0.05 + 0.12 * k, 0.45 + 0.12 * k)),
      empty = swings(l(HATE, 0.3, 1));
    let angle = this.leans(first) * (1 - empty),
      before = 0;
    writes.forEach((_, k) => {
      const now = this.leans(writes.slice(0, k + 1));
      angle += (now - before) * swings(l(...falls[k]));
      before = now;
    });
    const slots = this.words.map((_, i) => this.slot(i, true)),
      aside = p(HATE, 0.1, 0.8),
      at = this.words.map((_, i) => {
        const lies = this.slot(i, false),
          j = first.indexOf(i),
          k = writes.indexOf(i),
          here = j < 0 ? this.way(slots[i], lies, aside) : this.way(this.under_(i, angle), lies, down[j]),
          u = k < 0 ? 0 : p(...ups[k]);
        return u > 0 ? this.way(lies, this.under_(i, angle), u) : here;
      }),
      on = this.words.map((_, i) => {
        const k = writes.indexOf(i);
        return +((k >= 0 && p(...ups[k]) >= 1) || (first.includes(i) && down[first.indexOf(i)] <= 0));
      }),
      // the paper is turned round
      s = (n) => 2 ** Math.abs(writes.slice(0, n).reduce((q, i) => q + this.arm[i], 0)),
      says = [
        note('0.0', '', ''), note('Which side', 'is this person on?', ' '), note(`${s(1).toFixed(1)} times`, 'more typical of those', 'who answer hate', BLUE_), note(`${s(7).toFixed(1)} times`, 'more typical of those', 'who answer hate', BLUE_),
      ], // prettier-ignore
      flips = [p(HATE, 0.1, 0.8), p(ONE, 0.6, 1), p(MANY, 0.86, 1)],
      now = flips.findLastIndex((v) => v > 0);
    says[0] = this.opened ??= ((h, g) => ((this.hangs = this.words.map((_, i) => first.includes(i))), (g = this.papers), (this.hangs = h), g))(this.hangs);
    const falls_ = p(WHO, 0.35, 0.85),
      goes = p(SIDE, 0.1, 0.9);
    return {
      at, on, angle, sway: 0,
      card: now < 0 ? { says: says[0], yaw: 0, up: 0 } : this.turns_(says[now], says[now + 1], flips[now]),
      sunk: p(HATE, 0, 0.8),
      person: [mix(set.person[0], set.blue[0], goes), mix(set.person[1], set.blue[1], goes), l(WHO, 0.35, 0.85) > 0 ? fallen(l(WHO, 0.35, 0.95), ABOVE) + 0.35 * Math.abs(Math.sin(3 * Math.PI * goes)) : falls_ ? 0 : ABOVE],
      answers: [p(HATE, 0.35, 1), p(HELP, 0.35, 0.85), p(HELP, 0.5, 1)],
      sorted: l(TEST, 0.4, 1), coin: l(LUCK, 0, 0.95),
    }; // prettier-ignore
  }
  draw(s, cam) {
    const { set, shape: S, art } = this,
      { open } = set,
      [bx, by] = set.beam,
      yaw = (open.yaw * Math.PI) / 180,
      at = [bx, by, HIGH],
      go = (a, b) => a.map((v, j) => mix(v, b[j], soft(s.sunk))),
      far = cam.at[1] < set.test[1] + 14,
      things = [],
      list = [];
    if (far) this.hundred(s, things);
    else {
      const [, ay, , deep] = cam.away;
      things.push({ shape: S.post, m: pose({ at: [bx, by, 0] }), grain: 2 }, { shape: S.beam, m: pose({ at, roll: s.angle }) }, { shape: S.scale, m: pose({ at }), map: art.ticks });
      things.push({ shape: S.post_, m: pose({ at: [set.post[0], set.post[1], 0], yaw: set.post[2] }), map: art.covered, paper: true });
      // the answers are laid beside it
      [set.answer, ...set.more].forEach(([x, y, turn], k) => {
        const u = s.answers[k];
        if (u > 0) things.push({ shape: S.post_, m: pose({ at: [mix(x + (this.tall ? -9 : 9), x, soft(u)), y, 0.03 * k + 0.5 * hop(u)], yaw: turn + 0.5 * (1 - soft(u)), size: 0.92 }), map: art.answer, paper: true });
      });
      // all who were in the collection stand behind the beam
      if (s.sunk >= 1) for (const c of S.crowd.slice(0, ay + deep > 12 ? 4 : 2)) things.push({ shape: c }); // the most of them only where the white does not hide them
      this.words.forEach((_, i) => {
        const p = s.at[i],
          on = s.on[i] > 0.5,
          lifted = this.near === i && !on ? 0.12 : 0;
        if (on) list.push(...strung(this.hook(i, s.angle), [p[0], p[1], p[2] + BLOCK[2] + 0.03], 0, 0.024, BLUE, 1));
        things.push({ shape: S.blocks[i], m: pose({ at: [p[0], p[1], p[2] + lifted], yaw: on ? 0.05 * (rnd(i, 5) - 0.5) : 0.1 * (rnd(i, 4) - 0.5) * (1 - s.on[i]), roll: on ? s.sway : 0 }), map: art.topics, seed: i });
      });
      S.threads.set(list);
      things.push({ shape: S.threads });
      if (set.spool && s.sunk < 1) things.push({ shape: S.spool, m: pose({ at: [set.spool[0] - 9 * soft(s.sunk), set.spool[1], 0], yaw: 0.4, size: 0.85 }), grain: 2 });
      for (const q of [-1, 1]) things.push({ shape: S.side, m: pose({ at: [bx + q * set.sides, by - 0.9, 0], yaw: yaw * 0.6 - q * 0.1, lean: 0.22 }), map: art.sides[+(q > 0)] });
      if (s.person[2] < ABOVE - 0.01) {
        const m = pose({ at: s.person, yaw: yaw * 0.5, size: 1.65 });
        things.push({ shape: S.person[0], m, tint: PLAIN }, { shape: S.person[1], m, tint: DARK });
      }
      const c = s.card,
        card = go(set.card, set.says);
      things.push({ shape: S.card, m: pose({ at: [card[0], card[1], c.up], yaw: yaw - 0.05 + c.yaw, lean: 0.24 * Math.cos(c.yaw) + 1.2 * c.up, size: this.tall ? 1.1 : 1 }), map: this.paper(c.says, 888, 468) });
    }
    const [ax, ay, aw, ad] = cam.away;
    this.town.box = [ax - aw * 0.75, ax + aw * 0.75, ay - ad * 0.75, ay + 0.75 * ad, 9.4];
    return {
      cam, things, blocks: [], strips: [], meshes: [], print: this.printed.ink, printAt: this.printed.at, faint: clamp(s.sunk * 1.4), away: cam.away, blur: cam.blur,
      edge: this.mode === 'open' ? (this.tall ? [0.02, 0.08, 0.02, 0.14] : [0.04, 0.06, 0.04, 0.1]) : this.tall ? [0.02, this.foot, 0.02, 0.2] : [0.05, this.foot, 0.05, 0.14],
    }; // prettier-ignore
  }
  /** The 100 new people: first they stand together, then each goes to the side that the program told. The colour is where a person really belongs. */
  hundred(s, things) {
    const { set, shape: S, art } = this,
      [fx, fy] = set.test,
      d = this.tall ? 0.86 : 1.05,
      n = this.tall ? 5 : 10, // in a row, on each side
      gap = this.tall ? 0.85 : 1.6,
      yaw = (set.open.yaw * Math.PI) / 180,
      deep = this.tall ? 10 : 5;
    this.people.forEach((q, i) => {
      const u = soft((s.sorted * 1.7 - 0.7 * q.luck) / 1),
        a = [((i % 10) - 4.5) * 0.8 + 0.2 * (rnd(i, 6) - 0.5), (Math.floor(i / 10) - 4.5) * 0.72 + 0.2 * (rnd(i, 7) - 0.5)],
        col = q.place % n,
        row = Math.floor(q.place / n),
        b = [(q.side ? 1 : -1) * (gap + col * d), (row - (deep - 1) / 2) * (this.tall ? 0.95 : 1.25)],
        j = 0.16 * (rnd(i, 8) - 0.5);
      things.push({ shape: S.figures[q.red], m: pose({ at: [fx + mix(a[0], b[0], u) + j, fy + mix(a[1], b[1], u) + 0.16 * (rnd(i, 9) - 0.5), 0.5 * hop(u)] }) });
    });
    for (const q of [-1, 1]) things.push({ shape: S.side, m: pose({ at: [fx + q * (this.tall ? 2.6 : 6.3), fy - (this.tall ? 5.9 : 4.5), 0], yaw: yaw * 0.6, lean: 0.35, size: this.tall ? 0.95 : 1 }), map: art.told[+(q > 0)] });
    if (s.sorted > 0.72) things.push({ shape: S.card, m: pose({ at: [fx + (this.tall ? -2 : -0.6), fy - (this.tall ? 8 : 4.8), fallen((s.sorted - 0.72) / 0.28, 8)], yaw, lean: 0.4, size: this.tall ? 0.9 : 0.8 }), map: this.paper([[`${RIGHT} of 100`, 160, BLUE_, 600], ['on the right side', 92]], 888, 468) });
    const u = s.coin;
    if (u > 0) {
      // it falls, wobbles on its edge and lies
      const w = (1 - u) ** 1.5;
      things.push({ shape: S.coin, m: pose({ at: [fx + (this.tall ? 2.2 : 2.6), fy - (this.tall ? 8.2 : 4.9), 0.1 + COIN * Math.abs(Math.sin(1.1 * w)) + 7 * clamp(1 - 2.6 * u) ** 2], yaw: yaw + 9 * w, lean: 1.1 * w, size: 1.05 }), map: art.fifty });
    }
  }
}
