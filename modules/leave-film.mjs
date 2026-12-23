/* How many of these seven guests are wrong? Any two of them say how many hours the one came after the other: a thread from card to card. One round of
 * three does not add up; then all 35 rounds; one number measures it, a bead on a scale. A guest fewer lowers it by at most 1, so 2.06 needs at least three.
 * Three are drawn away with their threads, and it is 0. In the end another party, and the reader pushes guests out. A pure function of time.
 * What lies on the table is told by events, each with its moment: a card is put down, pushed or drawn away; a thread is laid, dyed or pulled after a card;
 * the bead swings to a number. The film has a fixed list of them, the reader's hand adds its own. */
import { Cards, clamp, fill, mix, picture } from './stage.mjs';
import { chance, freePart, saying, shot } from './film.mjs';
import { settle, turnPart } from './turn.mjs';
import { brought, dice, drawn, layOut, reach, stone, swing } from './nature.mjs';
import { BLUE, PALE, RED, large } from './round.mjs';
import { calls, fitted, others, seven, without } from './clocks.mjs';
import { cyclesOf } from './published-maths.mjs';

const CARD = 126, // a name card
  TALL = 64,
  SEAT = [0, 3, 2, 1, 4, 5, 6], // where each guest sits, round the table; the first at the front
  OUT = 40, // so far a guest who leaves is pushed from the table
  COLS = 7,
  ROWS = 5,
  CW = 77,
  SMALL = [70, 54],
  HOURS = [58, 36], // a slip with the hours that somebody has said
  STRIP = 34; // how high a strip is that is as long as 1 on the scale
/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.42,
  after = (t, more = 0) => +(t + READ + more).toFixed(2),
  LONG = 0.25, // more for a sentence of two lines
  SAYS = 1.42, // a thread is laid and stands, with its slip
  COME = [-9, 2.4, 2.68], // Anna lies there; Ben and Carla are put down
  LEGS = [3.4], // what the three say
  SAID = [];
for (let k = 0; k < 3; k++) {
  SAID[k] = +(LEGS[k] + SAYS).toFixed(2);
  if (k < 2) LEGS[k + 1] = after(SAID[k]);
}
const DYE = 0.7, // so long a thread takes a colour
  BAD = after(SAID[2]), // the three threads turn red
  SUM = BAD + 0.95, // But 2 and 1 are not 6.
  ALL = after(SUM), // the slips are taken away, the others come, each with its threads
  EACH = 0.24,
  VIEW = ALL + 2.8, // the camera makes room for more
  DEAL = VIEW + 1.45, // the 35 rounds are laid out
  COUNT = DEAL + 1.85, // Of 35 such rounds, 28 do not add up.
  SWEEP = after(COUNT), // they are taken away
  RULE = SWEEP + 0.35, // the scale is pushed in
  BEAD = RULE + 0.95, // the bead goes to its number
  NUMBER = BEAD + 0.98, // One number measures the trouble.
  ONE = after(NUMBER, LONG), // a strip as long as 1 is put on the scale
  FALLS = ONE + 0.75, // Without one guest it falls by 1 at most.
  TWO = after(FALLS), // two more
  NEED = TWO + 1.05, // Two are not enough. So at least 3 are wrong.
  FREE = after(NEED, LONG), // the strips are taken away
  GO = [0, 1, 2].map((k) => FREE + 0.35 + 1.2 * k), // three leave
  ZERO = GO[2] + 1.3, // Now it is 0.
  END = +after(ZERO, 2 * LONG).toFixed(1),
  RISE = 0.9; // in the end the sentence to keep goes up first, then the next party comes
export const T = { LEGS, SAID, BAD, SUM, ALL, VIEW, DEAL, COUNT, SWEEP, RULE, BEAD, NUMBER, ONE, FALLS, TWO, NEED, FREE, GO, ZERO, END };
const INK = [0.078, 0.094, 0.169],
  b = (s) => `<b>${s}</b>`,
  WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  hours = (h) => `${WORDS[Math.abs(h)]} hour${Math.abs(h) === 1 ? '' : 's'}`,
  names = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]),
  bits = (g) => {
    let n = 0;
    for (; g; g &= g - 1) n++;
    return n;
  },
  mix3 = (a, c, u) => a.map((v, i) => mix(v, c[i], u)),
  soft = (u) => u * u * (3 - 2 * u),
  calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') ?? {};
/** Words come and go in a fifth of a second. */
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));
/** Where seat k is, in halves of the table's width and height; y towards the viewer. */
const seat = (k) => [-Math.sin((2 * Math.PI * k) / 7), Math.cos((2 * Math.PI * k) / 7)];
export const seatOf = (v) => seat(SEAT[v]);
/** The event of a list, in the order of time, that holds at time t. */
const last = (list, t) => list.findLast((e) => t >= e.at);

/* ---------- threads ---------- */
const SWINGS = swing({ swings: 3.5, loss: 0.31 }),
  runs = (long) => 0.44 + 0.0005 * long, // so long the hand takes from one card to the other
  LAID = 1.25; // a thread that was laid stands after that
const SCALE = swing({ swings: 1.65, loss: 0.55 }); // the bead goes to its number, once a little too far
const ruler = new Map(),
  RULER = (far) => ruler.get(far) ?? (ruler.set(far, stone({ to: far, stop: 3300, force: 9000 })), ruler.get(far));
/** A thread from p to q, t seconds after its event: a hand leads its end from the one card to the other, it lies slack behind it, is pulled tight and swings
 * out; or its other end is loose, and it is pulled after the card at `to`. Gives its ends and how far it hangs to the side, or null if it is gone. */
function thread(e, p, q, t, i) {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
    side = chance(i, 1) < 0.5 ? -1 : 1;
  if (e.pulls) {
    const u = clamp(t / 0.44) ** 2;
    if (u >= 1) return null;
    const loose = (a, z) => a.map((v, k) => mix(v, z[k], u)),
      hang = side * 0.16 * long * Math.sqrt(u) * (1 - u);
    return e.first ? [p, loose(q, p), hang] : [loose(p, q), q, hang];
  }
  const run = runs(long),
    u = clamp(reach(t, run, 0.02)),
    hang = side * (0.05 + 0.04 * chance(i, 3)) * long * Math.sin((Math.PI / 2) * clamp(t / (0.6 * run))) * (1 - SWINGS.at(t - run)),
    end = (a, z) => a.map((v, k) => mix(v, z[k], u));
  return e.first ? [p, end(p, q), hang] : [end(q, p), q, hang];
}

export class Leave {
  constructor() {
    const N = (this.N = seven());
    // the rounds of three; those that do not add up lie first
    this.rounds = cyclesOf(7, N.links.map((l) => [l.s, l.t]))
      .filter((c) => c.length === 3)
      .sort((p, q) => !!N.wrong(q) - !!N.wrong(p));
    this.n = this.rounds.length;
    this.trip = [0, 2, 4]; // Anna, Ben and Carla
    this.who = [5, 3, 4]; // who leaves, in this order
    this.which = 0;
    this.known = new Map();
    const first = this.state(N, 0);
    this.number = first.least;
    this.must = first.must;
    // the guests; the slips with hours; the strips; the rounds, no two kinds in a row
    this.cards = new Cards(13 + this.n);
    this.mixed = [...this.rounds.keys()].sort((p, q) => chance(p, 5) - chance(q, 5));
    this.length = END;
    this.crook = [0.011, -0.014, 0.008, 0.016, -0.01, -0.006, 0.013];
    const { city } = N,
      [p, q, r] = this.trip,
      [x, y, z] = [N.step(p, q), N.step(q, r), N.step(p, r)],
      left = first.least - 2;
    this.sum = [x, y, z];
    this.chapters = [
      { name: 'Three guests', at: 0, still: ALL - 0.05 },
      { name: 'All seven', at: ALL, still: SWEEP - 0.05 },
      { name: 'One number', at: SWEEP, still: FREE - 0.05 },
      { name: 'Three leave', at: FREE, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [SAID[0], LEGS[1] + 0.6, `${city[p].n}: “${city[q].n} came ${hours(x)} after me.”`],
      [SAID[1], LEGS[2] + 0.6, `${city[q].n}: “${city[r].n} came ${hours(y)} after me.”`],
      [SAID[2], BAD + 0.6, `${city[r].n}: “${city[p].n} came ${hours(z)} before me.”`],
      [SUM, ALL + 0.6, `But ${b(x)} plus ${b(y)} is not ${b(z)}.`],
      [COUNT, SWEEP + 0.6, `Seven guests make ${b(this.n)} groups of three.<br>In ${b(first.bad)} of them, the times do not fit.`],
      [NUMBER, ONE + 0.4, `One number says how much they disagree: ${b(first.least.toFixed(2))}.<br>If all agreed, it would be ${b(0)}.`],
      [FALLS, TWO + 0.6, `One guest leaving lowers it by ${b(1)} at most.`],
      [NEED, FREE + 0.4, `After two, at least ${b(left.toFixed(2))} would be left.<br>So at least ${b(this.must)} guests are wrong.`],
      [ZERO, END, `${names(this.who.map((v) => city[v].n))} leave, and it is ${b(0)}.<br>The other four agree.`],
    ];
    this.frame(1440, 900);
  }
  /** The party N without the guests in gone: how many rounds do not add up, what share of its rounds for every pair, the number, and how
   * many guests at least are still wrong. */
  state(N, gone) {
    const key = N.city[0].n + gone;
    if (!this.known.has(key)) {
      const rounds = this.rounds.filter((c) => !c.some((v) => (gone >> v) & 1)),
        wrong = rounds.filter((c) => N.wrong(c)),
        of = (list, l) => list.filter((c) => c.includes(l.s) && c.includes(l.t)).length,
        left = fitted(without(N, gone), undefined, true).left,
        least = wrong.length ? left : 0;
      this.known.set(key, { N, gone, bad: wrong.length, rounds: rounds.length, red: N.links.map((l) => of(wrong, l) / (of(rounds, l) || 1)), least, must: Math.ceil(least - 1e-9), out: bits(gone) });
    }
    return this.known.get(key);
  }
  /* ---------- where everything lies ---------- */
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h));
    if (tall) {
      // the sentence to keep takes two lines above, and in the end more words stand below
      free[1] += 12;
      free[3] -= 84;
    }
    const rx = (this.rx = tall ? 192 : 230),
      ry = (this.ry = tall ? 206 : 178),
      W = 2 * (rx + OUT) + CARD,
      H = 2 * (ry + OUT) + TALL,
      panel = tall ? 290 : 545,
      gap = tall ? 22 : 62,
      all = tall ? [W, H + gap + panel] : [W + gap + panel, H];
    this.table = tall ? [0, -all[1] / 2 + H / 2] : [-all[0] / 2 + W / 2, 0];
    this.panel = tall ? [0, all[1] / 2 - panel / 2] : [all[0] / 2 - panel / 2 + 8, 0];
    this.CH = tall ? 56 : 66;
    this.unit = tall ? 142 : 152; // so long is 1 on the line of the number; there is room for one more on the left
    const [X, Y] = this.table,
      turn = turnPart(w, h),
      end = settle(turn, free, ...all),
      table = { x: X, y: Y, zoom: fill(free, W - 1.7 * OUT, 0.96 * H - 1.7 * OUT), pitch: tall ? 14 : 24, yaw: tall ? 0 : -4, blur: 8 };
    this.shots = [[0, table], [VIEW, table], [VIEW + 1.45, end]];
    this.type = turn.two / end.zoom;
    this.low = Y + (h - free[1] - free[3] / 2) / table.zoom + 40; // here the picture of the table ends below
    this.foot = end.y + (h - free[1] - free[3] / 2) / end.zoom + 40; // and here the last one
    this.side = end.x + w / 2 / end.zoom + 60 - this.on(0)[0]; // so far on the right the scale is not seen
    this.film();
    this.start();
    return free;
  }
  /** The place of guest v at the table. */
  at0(v) {
    const [x, y] = seatOf(v);
    return [this.table[0] + x * this.rx, this.table[1] + y * this.ry];
  }
  /** Where the card of guest v lies: at the table, or pushed out, and then more crooked. */
  lies(v, out) {
    const [x, y] = this.at0(v),
      [dx, dy] = seatOf(v);
    return { x: x + OUT * out * dx, y: y + OUT * out * dy, spin: this.crook[v] * (1 - out) + 0.075 * out * (v % 2 ? 1 : -1) };
  }
  /** Where the number v stands on its line. */
  on(v) {
    return [this.panel[0] + (v - 1.5) * this.unit + (this.tall ? 60 : 34), this.panel[1] + (this.tall ? 48 : 78)];
  }
  /** The card of the home sheet turns into the card of the first guest. */
  get door() {
    const [x, y] = this.at0(0);
    return { x, y, w: CARD };
  }

  /* ---------- events ---------- */
  /** A card is put down at its seat. */
  puts(v, at, front, low) {
    const o = this.lies(v, 0),
      move = brought({ w: CARD, h: TALL, seed: v, far: low - o.y });
    return { at, ends: at + move.T, front, pose: (t) => ((m) => ({ ...m, x: o.x + m.x, y: o.y + m.y, spin: m.spin }))(move.at(t)) };
  }
  /** It lies there. */
  rests(v, out, front, at = -1) {
    const o = this.lies(v, out);
    return { at, ends: at, front, pose: () => o };
  }
  /** It is pushed from where it lies, with the speed v that it has, to the place `to`; there it stands. */
  pushes(at, from, to, front, v = [0, 0]) {
    const dx = to.x - from.x,
      dy = to.y - from.y,
      far = Math.hypot(dx, dy) || 1e-6,
      move = stone({ to: far, v: (v[0] * dx + v[1] * dy) / far, stop: 1250, force: 4200 });
    return { at, ends: at + move.T, front, pose: (t) => ((s) => ({ x: from.x + dx * s, y: from.y + dy * s, spin: mix(from.spin, to.spin, s) }))(move.at(t) / far) };
  }
  /** It is drawn away over the table. */
  leaves(at, from, way, front) {
    const move = drawn(way, 0.5, 0.12);
    return { at, ends: at + 0.5, front, pose: (t) => ((m) => (t >= 0.5 ? null : { x: from.x + m.x, y: from.y + m.y, spin: from.spin + m.spin }))(move.at(t)) };
  }
  /** How the thread i looks in a state: as red as the share of its rounds that do not add up; blue when everything fits. */
  dye({ red, bad }, i) {
    const r = red[i] ** 1.6;
    return { colour: mix3(bad ? PALE : BLUE, RED, r), width: mix(bad ? 1.7 : 2.8, 3, r) };
  }
  /** The film's own list. */
  film() {
    const { N, trip, who } = this,
      { links } = N,
      guests = N.city.map(() => []),
      threads = links.map(() => ({ moves: [], dyes: [] })),
      pale = { colour: PALE, width: 1.7 },
      blue = { colour: BLUE, width: 3.4 },
      red = { colour: RED, width: 3.4 },
      first = this.state(N, 0),
      here = new Set(trip);
    trip.forEach((v, k) => guests[v].push(k ? this.puts(v, COME[k], v, this.low) : this.rests(v, 0, v, -9)));
    // what the three say
    trip.forEach((p, k) => {
      const q = trip[(k + 1) % 3],
        i = links.findIndex((l) => (l.s === p && l.t === q) || (l.t === p && l.s === q));
      threads[i].moves.push({ at: LEGS[k], first: links[i].s === p });
      threads[i].dyes.push({ at: LEGS[k], ...blue }, { at: BAD + [0, 0.13, 0.05][k], ...red });
    });
    // the others come, each with threads to all who are there
    N.city.map((_, v) => v).filter((v) => !here.has(v)).sort((p, q) => SEAT[p] - SEAT[q]).forEach((v, k) => {
      const e = this.puts(v, ALL + 0.12 + EACH * k + 0.08 * chance(v), v, this.low);
      guests[v].push(e);
      [...here].forEach((w, j) => {
        const i = links.findIndex((l) => (l.s === v && l.t === w) || (l.t === v && l.s === w));
        threads[i].moves.push({ at: e.ends + 0.055 * j + 0.05 * chance(i, 4), first: links[i].s === v });
        threads[i].dyes.push({ at: 0, ...pale });
      });
      here.add(v);
    });
    threads.forEach((l, i) => l.dyes.push({ at: DEAL + 0.7 + 0.4 * chance(i, 6), ...this.dye(first, i) }));
    // three leave: to the left, or up, where nobody sits
    let gone = 0;
    who.forEach((v, k) => {
      const way = { 5: [this.tall ? 700 : 260, this.tall ? -60 : -980], 3: [-900, 60], 4: [90, -960] }[v];
      guests[v].push(this.leaves(GO[k], this.lies(v, 0), way, v));
      links.forEach((l, i) => l.s !== v && l.t !== v || threads[i].moves.at(-1).pulls || threads[i].moves.push({ at: GO[k] + 0.05 + 0.1 * chance(i, 2), pulls: true, first: l.s === v }));
      const now = this.state(N, (gone |= 1 << v));
      links.forEach((l, i) => threads[i].moves.at(-1).pulls || threads[i].dyes.push({ at: GO[k] + 0.35 + 0.15 * chance(i, 6), ...this.dye(now, i) }));
    });
    const least = (k) => this.state(N, who.slice(0, k).reduce((g, v) => g | (1 << v), 0)).least,
      beads = [{ at: -1, from: 0, to: 0 }, { at: BEAD, from: 0, to: this.number }, ...GO.map((g, k) => ({ at: g + 0.25, from: least(k), to: least(k + 1) }))];
    this.told_ = { guests, threads, beads };
    this.slips = [];
    // the rounds are laid out on the free side of the table
    const [px, py] = this.panel,
      places = this.rounds.map((_, i) => [px + ((i % COLS) - (COLS - 1) / 2) * CW + 3 * (chance(i, 2) - 0.5), py + (Math.floor(i / COLS) - (ROWS - 1) / 2) * this.CH + 3 * (chance(i, 3) - 0.5)]);
    this.places = places;
    this.sheet = layOut(places, { hands: [[px + 150, this.foot + 40], [px - 150, this.foot + 40]], every: 0.17, size: 7, seed: 9, start: 0.03 });
  }
  /** How things stand at time t of a list of events. */
  now({ guests, threads, beads, held }, t, N) {
    const place = guests.map((list, v) => {
        const e = last(list, t),
          o = held?.v === v ? held.at : e?.pose(t - e.at); // what is held is where the hand is, and its threads go with it
        return o ? { z: 0, axis: 0, turn: 0, bend: 0, ...o, front: e.front } : null;
      }),
      lines = [];
    threads.forEach(({ moves, dyes }, i) => {
      const e = last(moves, t),
        { s, t: to } = N.links[i];
      if (!e || !place[s] || !place[to]) return;
      const go = thread(e, [place[s].x, place[s].y], [place[to].x, place[to].y], t - e.at, i);
      if (go) this.draw(lines, go, dyes, t, e.first);
    });
    const e = last(beads, t),
      v = mix(e.from, e.to, SCALE.at(t - e.at)),
      next = beads[beads.indexOf(e) + 1];
    // at 0 the scale ends: there the bead strikes and comes back. The number is there while the bead stands
    return { place, lines, bead: Math.abs(v), number: e.to, stands: word(t, e.at + SCALE.T - 0.25, next?.at) };
  }
  /** Adds a thread to the lines: bent while it hangs, and in two colours while the new one soaks along it. */
  draw(out, [p, q, hang], dyes, t, first) {
    const k = dyes.findLastIndex((d) => t >= d.at),
      now = dyes[Math.max(0, k)],
      was = dyes[k - 1],
      u = was ? clamp((t - now.at) / DYE) : 1,
      wet = u < 1,
      n = Math.abs(hang) > 0.15 ? 16 : wet ? 12 : 1,
      dx = q[0] - p[0],
      dy = q[1] - p[1],
      long = Math.hypot(dx, dy);
    if (long < 1) return;
    const point = (a) => {
      const h = (hang * Math.sin(Math.PI * a)) / long;
      return [p[0] + dx * a - dy * h, p[1] + dy * a + dx * h];
    };
    let from = p;
    for (let j = 0; j < n; j++) {
      const to = j === n - 1 ? q : point((j + 1) / n),
        way = first ? (j + 0.5) / n : 1 - (j + 0.5) / n,
        s = wet ? soft(clamp((1.45 * u - way) / 0.45)) : 1;
      out.push({ x: from[0], y: from[1], X: to[0], Y: to[1], colour: s < 1 ? mix3(was.colour, now.colour, s) : now.colour, width: s < 1 ? mix(was.width, now.width, s) : now.width, alpha: 1 });
      from = to;
    }
  }
  at(t, { idle = 0 } = {}) {
    const { N, trip, hand, cards } = this,
      yours = t >= END,
      cam = shot(this.shots, t),
      words = [],
      party = yours ? hand.now.N : N,
      now = this.now(yours ? hand : this.told_, yours ? hand.clock : t, party),
      { place, lines } = now;
    place.forEach((o, v) => cards.set(v, o ? { w: CARD, h: TALL, ink: 1, ...o, front: picture(0, o.front), back: -1, alpha: 1, shade: 1, frame: yours && this.keys && hand.pick === v ? 1 : 0 } : { alpha: 0 }));
    /* the hours that the three have said, on slips of paper on their threads */
    LEGS.forEach((a, k) => {
      const at = a + 0.66,
        off = ALL + 0.07 * k;
      if (yours || t < at || t > off + 0.4) return cards.set(7 + k, { alpha: 0 });
      const [p, q] = [this.at0(trip[k]), this.at0(trip[(k + 1) % 3])],
        x = mix(p[0], q[0], 0.5),
        y = mix(p[1], q[1], 0.5),
        o = t < off ? brought({ w: HOURS[0], h: HOURS[1], seed: 20 + k, far: this.low - y }).at(t - at) : drawn([40 - 30 * k, this.low + 60 - y], 0.4, 0.1).at(t - off);
      cards.set(7 + k, { bend: 0, turn: 0, axis: 0, ...o, x: x + o.x, y: y + o.y, w: HOURS[0], h: HOURS[1], alpha: 1, ink: 1, shade: 0.8, front: picture(2, k), back: -1 });
    });
    this.lay(yours ? Infinity : t);
    this.strips(yours ? Infinity : t);
    if (t > RULE) this.line(t, now, words, lines);
    const say = yours ? { text: this.tell(), alpha: this.ready, key: this.aloud(), loud: this.aloud() } : saying(this.lines, t);
    return { cam, cards, words, lines, say, layer: this.layer };
  }
  /** The 35 rounds: laid out, handful after handful, and drawn away again. */
  lay(t) {
    for (let k = 0; k < this.n; k++) {
      const i = this.mixed[k],
        id = 13 + k,
        off = SWEEP + 0.05 * (k % 5) + 0.05 * chance(k, 8),
        e = this.sheet[k];
      if (t < DEAL + e.start || t > off + 0.42) {
        this.cards.set(id, { alpha: 0 });
        continue;
      }
      const o = e.at(t - DEAL),
        go = t > off ? drawn([this.side * 0.9, 60 * (chance(k, 9) - 0.5)], 0.42, 0.3 * (chance(k, 7) - 0.5)).at(t - off) : { x: 0, y: 0, spin: 0 };
      this.cards.set(id, { ...o, x: o.x + go.x, y: o.y + go.y, spin: o.spin + go.spin + 0.03 * (chance(k, 4) - 0.5), w: SMALL[0], h: SMALL[1], front: picture(1, i), back: -1, ink: 1, alpha: 1, shade: 1 });
    }
  }
  /** What guests can take away at most, 1 each: strips of paper as long as 1, put on the scale one after the other. */
  strips(t) {
    [ONE, TWO, TWO + 0.36].forEach((at, k) => {
      const off = FREE + 0.05 * k,
        [x, y] = [this.on(this.number - k - 0.5)[0], this.on(0)[1] - 38];
      if (t < at || t > off + 0.4) return this.cards.set(10 + k, { alpha: 0 });
      const o = t < off ? brought({ w: this.unit, h: STRIP, seed: 31 + k, far: this.foot - y }).at(t - at) : drawn([-20 + 20 * k, this.foot + 60 - y], 0.4, 0.06).at(t - off);
      this.cards.set(10 + k, { bend: 0, turn: 0, axis: 0, ...o, x: x + o.x, y: y + o.y, spin: 0.35 * o.spin, w: this.unit, h: STRIP, alpha: 1, ink: 1, shade: 1, front: picture(3, 0), back: -1 });
    });
  }
  /** The scale from 0 to 3, pushed in from the side with its bead; and over it the number, as soon as the bead stands. */
  line(t, { bead, number, stands }, words, lines) {
    const { tall } = this,
      yours = t >= END,
      [X, Y] = this.panel,
      [x0, y] = this.on(0),
      off = t < RULE + 1 ? this.side - RULER(this.side).at(t - RULE) : 0,
      none = number < 0.005,
      alpha = yours || t > BEAD ? stands : 0;
    if (alpha > 0) large(words, none ? '0' : number.toFixed(2), X, Y - (tall ? 28 : 16), tall ? 150 : 205, { alpha, colour: none ? 'ink' : 'red' });
    lines.push({ x: x0 + off, y, X: this.on(3)[0] + off, Y: y, colour: INK, width: 2, alpha: 1 });
    for (let k = 0; k <= 3; k++) {
      const x = this.on(k)[0] + off;
      lines.push({ x, y: y - 7, X: x, Y: y + 7, colour: INK, width: 2, alpha: 1 });
      words.push({ s: String(k), x, y: y + 44, size: 32, align: 0.5 });
    }
    const x = this.on(bead)[0] + off;
    lines.push({ x, y, X: x, Y: y, colour: none && alpha > 0 ? INK : RED, width: 22, alpha: 1 });
    if (yours && !this.hand.now.bad) words.push({ s: 'Another party', x: this.link[0], y: this.link[1], size: this.type, align: 0.5, alpha: this.ready, colour: 'blue' });
  }
  /** Where the words "Another party" stand. */
  get link() {
    return [this.panel[0], this.panel[1] + (this.tall ? 138 : 196)];
  }

  /* ---------- your turn: another party ---------- */
  /** Another party: whoever lies there is drawn away, with all threads, and the next seven are put down. */
  start() {
    const { N } = this,
      was = this.state(N, this.who.reduce((g, v) => g | (1 << v), 0));
    this.hand = this.party(calls(this.which), {
      guests: N.city.map((_, v) => ((was.gone >> v) & 1 ? [] : [this.rests(v, 0, v)])),
      threads: N.links.map((l, i) => ({ moves: this.told_.threads[i].moves.at(-1).pulls ? [] : [{ at: -9, first: true }], dyes: [{ at: -9, ...this.dye(was, i) }] })),
      bead: was.least,
    }, RISE);
    this.touched = this.keys = false;
  }
  party(N, { guests, threads, bead }, at) {
    const now = this.state(N, 0),
      low = this.foot,
      roll = dice(50 + this.which);
    let come = at;
    guests = guests.map((list, v) => {
      const e = list.at(-1),
        here = e?.pose(9);
      if (!here) return [];
      come = at + 0.42;
      const [dx, dy] = seatOf(v),
        // away from the scale: down, up or to the left
        way = this.tall ? [dx * 700, Math.min(0, dy) * 300] : dx > 0.3 ? [dx * 200, Math.sign(dy) * 900] : [dx * 700 - 200, dy * 800];
      return [e, this.leaves(at + 0.1 * roll(), here, way, e.front)];
    });
    threads = threads.map(({ moves, dyes }, i) => ({ moves: moves.length && !moves.at(-1).pulls ? [moves.at(-1), { at: at + 0.06, pulls: true, first: i % 2 === 0 }] : [], dyes: dyes.slice(-1) }));
    // the new ones, one after the other round the table, each with the threads to those who are there
    const index = 7 * (1 + (this.which % others)),
      order = [0, 1, 2, 3, 4, 5, 6].sort((p, q) => SEAT[p] - SEAT[q]);
    let end = 0;
    order.forEach((v, k) => {
      const e = this.puts(v, come + 0.13 * k + 0.05 * roll(), index + v, low);
      guests[v].push(e);
      order.slice(0, k).forEach((w, j) => {
        const i = N.links.findIndex((l) => (l.s === v && l.t === w) || (l.t === v && l.s === w));
        threads[i].moves.push({ at: e.ends + 0.04 * j, first: N.links[i].s === v });
        threads[i].dyes.push({ at: e.ends - DYE, ...this.dye(now, i) });
        end = Math.max(end, e.ends + 0.04 * j + LAID);
      });
    });
    const swings = end - 0.9;
    return { now, clock: calm.matches ? 1e6 : 0, open: end, until: swings + SCALE.T, ends: 0, guests, threads, beads: [{ at: -9, from: bead, to: bead }, { at: swings, from: bead, to: now.least }], pick: -1, held: null, told: null };
  }
  /** How far the words are there: all has come to rest. */
  get ready() {
    return word(this.hand.clock, this.hand.until);
  }
  tell() {
    const { now, told } = this.hand,
      { N, bad, least, must, out, gone } = now,
      first = this.state(N, 0).must,
      n = (v) => b(v.toFixed(2)),
      still = out ? `At least ${b(must)} more must go` : `At least ${b(must)} are wrong`;
    if (told === 'full') return 'At least three guests must stay.';
    if (!bad) return out > first ? `The others agree now, but you sent out more than you had to.` : `You found them: ${names(N.city.filter((_, v) => (gone >> v) & 1).map((c) => c.n))}. The other ${WORDS[7 - out]} agree.`;
    if (!told) return `At least ${b(must)} guests are wrong. Send guests out until the number is ${b(0)}.`;
    const { n: who } = N.city[told.v];
    if (!((gone >> told.v) & 1)) return `${who} is back, and the number is ${n(least)}. ${still}.`;
    return least < told.before - 0.005 ? `Without ${who} it falls to ${n(least)}. ${still}.` : `Without ${who} it does not fall, so ${who} may be right.`;
  }
  /** What is read aloud: with the keys also who is chosen. */
  aloud() {
    const { pick, now } = this.hand,
      who = pick === 7 ? 'Another party. ' : pick >= 0 ? `${now.N.city[pick].n}: ${(now.gone >> pick) & 1 ? 'out' : 'in'}. ` : '';
    return ((this.keys ? who : '') + this.tell()).replace(/<\/?b>/g, '');
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (h.clock) {
        // the next time there is another party
        this.which = (this.which + 1) % others;
        this.start();
      }
      return false;
    }
    if (h.clock >= Math.max(h.until, h.ends) + 0.25) return false;
    h.clock += dt;
    return true;
  }
  /** Where the card of guest v lies just now. */
  here(v) {
    const h = this.hand,
      e = last(h.guests[v], h.clock);
    return h.held?.v === v ? h.held.at : e.pose(h.clock - e.at);
  }
  /** Pushes a guest out or back, as long as a round of three is left. speed: with which the hand lets go. */
  switch(v, speed) {
    const h = this.hand,
      { N, gone, least } = h.now;
    this.touched = true;
    h.clock = Math.max(h.clock, h.open); // all lie there
    if (bits(gone ^ (1 << v)) > 4) {
      this.goes(v, +!!((gone >> v) & 1), speed);
      return (h.told = 'full');
    }
    const now = this.state(N, gone ^ (1 << v)),
      out = !((gone >> v) & 1),
      at = h.clock,
      land = this.goes(v, +out, speed),
      bead = last(h.beads, at),
      from = Math.abs(mix(bead.from, bead.to, SCALE.at(at - bead.at)));
    let ready = land;
    N.links.forEach((l, i) => {
      const own = h.threads[i],
        other = l.s === v ? l.t : l.s;
      if (l.s === v || l.t === v) {
        if ((now.gone >> other) & 1) return;
        if (out) own.moves = [own.moves.at(-1), { at: at + 0.04 + 0.1 * chance(i, 2), pulls: true, first: l.s === v }];
        else {
          const lay = land + 0.12 * chance(i, 2);
          own.moves = [...own.moves.slice(-1), { at: lay, first: l.s === v }];
          own.dyes = [{ at: -9, ...this.dye(now, i) }];
          ready = Math.max(ready, lay + 0.6);
          return;
        }
      }
      const to = this.dye(now, i),
        d = own.dyes.at(-1);
      if (d.width !== to.width || d.colour.some((c, k) => c !== to.colour[k])) own.dyes = [d, { at: (out ? at : ready) + 0.25 + 0.15 * chance(i, 6), ...to }];
    });
    h.beads = [{ at: -9, from, to: from }, { at: out ? at + 0.15 : ready, from, to: now.least }];
    Object.assign(h, { now, told: { v, before: least }, until: h.beads[1].at + SCALE.T - 0.2 });
  }
  /** The card of guest v goes to its seat or out of the circle. Gives when it stands. */
  goes(v, out, speed) {
    const h = this.hand,
      e = this.pushes(h.clock, { spin: this.crook[v], ...this.here(v) }, this.lies(v, out), h.guests[v].at(-1).front, speed);
    h.guests[v] = [this.rests(v, out, e.front, -9), e];
    h.held = null;
    h.ends = e.ends;
    return e.ends;
  }
  /** The next party, at once. */
  next() {
    const { guests, threads, beads } = this.hand;
    this.which = (this.which + 1) % others;
    this.hand = this.party(calls(this.which), { guests: guests.map((l) => [{ ...l.at(-1), at: -1, pose: ((o) => () => o)(l.at(-1).pose(99)) }]), threads: threads.map(({ moves, dyes }) => ({ moves: moves.map((m) => ({ ...m, at: -99 })), dyes })), bead: beads.at(-1).to }, 0.02);
    this.keys = false;
  }
  /** Who is there on the screen: 0 to 6, 7 for another party, or -1. */
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      { now } = this.hand;
    if (!now.bad && Math.abs(x - this.link[0]) < 130 && Math.abs(y - this.link[1] + 10) < 34) return 7;
    return now.N.city.findIndex((_, v) => {
      const o = this.lies(v, (now.gone >> v) & 1);
      return Math.abs(x - o.x) < CARD / 2 + 8 && Math.abs(y - o.y) < TALL / 2 + 14;
    });
  }
  hover(e, lens, t) {
    if (t < END) return '';
    const v = this.find(e, lens);
    if (v >= 0) this.keys = false;
    return v < 0 ? '' : v < 7 ? 'grab' : 'pointer';
  }
  down(e, lens, t) {
    const v = t >= END ? this.find(e, lens) : -1,
      h = this.hand;
    if (v < 0) return false;
    this.keys = false;
    h.pick = v;
    if (v === 7) {
      this.next();
      return true;
    }
    if (h.clock < h.open) return false;
    const [x, y] = lens.touch(e.clientX, e.clientY),
      at = { spin: this.lies(v, (h.now.gone >> v) & 1).spin, ...this.here(v) };
    h.held = { v, at, from: at, dx: at.x - x, dy: at.y - y, seen: [e.clientX, e.clientY], way: [[e.timeStamp, at.x, at.y]] };
    return true;
  }
  move(e, lens) {
    const { held } = this.hand;
    if (!held) return;
    const [x, y] = lens.touch(e.clientX, e.clientY);
    held.at = { ...held.at, x: x + held.dx, y: y + held.dy };
    held.far = Math.max(held.far ?? 0, Math.hypot(e.clientX - held.seen[0], e.clientY - held.seen[1]));
    held.way.push([e.timeStamp, held.at.x, held.at.y]);
  }
  /** Let go: only touched, or pushed over the line, it changes sides; else it goes back to where it lay. */
  up(e) {
    const { held, now } = this.hand;
    if (!held) return;
    const { v, at, way, far = 0 } = held,
      end = e?.timeStamp ?? way.at(-1)[0],
      old = way.find(([t]) => end - t < 100),
      s = old ? (end - old[0]) / 1000 : 0,
      speed = s > 0.012 ? [1, 2].map((k) => clamp((way.at(-1)[k] - old[k]) / s, -1500, 1500)) : [0, 0],
      [x, y] = this.at0(v),
      [dx, dy] = seatOf(v),
      len = Math.hypot(dx, dy),
      out = ((at.x + 0.1 * speed[0] - x) * dx + (at.y + 0.1 * speed[1] - y) * dy) / len / OUT, // 0 at the seat, 1 outside
      is = (now.gone >> v) & 1;
    if (far < 6 || (is ? out < 0.55 : out > 0.55)) this.switch(v, speed);
    else this.goes(v, is, speed);
  }
  tap(e, lens, t) {
    return t >= END;
  }
  /** Up and down choose a guest, or another party once this one is solved; the button, or the guest's number, sends out or brings back. */
  key(e, t) {
    if (t < END) return false;
    const h = this.hand,
      d = { ArrowUp: -1, ArrowDown: 1 }[e.key],
      n = h.now.bad ? 7 : 8;
    if (/^[1-7]$/.test(e.key)) {
      h.pick = +e.key - 1;
      this.go();
    } else if (d) h.pick = (Math.max(h.pick, d > 0 ? -1 : 0) + d + n) % n;
    else return false;
    this.keys = true;
    return true;
  }
  go(keys = true) {
    const h = this.hand;
    this.keys = keys;
    if (h.pick < 0) h.pick = 0;
    if (h.pick === 7) this.next();
    else this.switch(h.pick);
  }
}
