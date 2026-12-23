/* How many of these seven guests are wrong? Any two of them say how many hours the one came after the other. One round of three does not add
 * up; then all 35 rounds; one number measures it. Every guest is tried: without one of them it falls by at most 1, so 2.06 needs at least
 * three. Three leave, and it is 0. In the end another party, and the reader sends guests out. A pure function of time. */
import { Cards, clamp, fill, flip, mix, picture } from './stage.mjs';
import { chance, freePart, glide, part, saying, shot } from './film.mjs';
import { BLUE, PALE, RED, large, soft } from './round.mjs';
import { calls, fitted, others, seven, without } from './clocks.mjs';
import { cyclesOf } from './published-maths.mjs';

const CARD = 126, // a name card
  TALL = 64,
  SEAT = [0, 3, 2, 1, 4, 5, 6], // where each guest sits, round the table; the first at the front
  OUT = 26, // so far a guest who leaves goes from the table
  LEGS = [[5.2, 6.4], [7.8, 8.9], [10.2, 11.3]], // what the first three say
  BAD = 12.2, // it does not add up
  ALL = 14.4, // all the others say something too
  DEAL = 16.4, // the 35 rounds come
  SHOW = 17.7, // and show whether they add up
  KNEW = [19.9, 21.0], // they make room for the number
  ZERO = 22.4, // from 0 to 3
  TRY = [24.7, 27.9], // every guest is tried
  TWO = 28.1,
  THREE = 30.3,
  GO = [32.5, 33.35, 34.2], // three leave
  END = 36.6,
  COLS = 7,
  ROWS = 5,
  CW = 77,
  SMALL = [70, 54];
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
  calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') ?? {};
/** Where seat k is, in halves of the table's width and height; y towards the viewer. */
const seat = (k) => [-Math.sin((2 * Math.PI * k) / 7), Math.cos((2 * Math.PI * k) / 7)];
export const seatOf = (v) => seat(SEAT[v]);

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
    this.tries = [0, 1, 2, 3, 4, 5, 6].sort((p, q) => SEAT[p] - SEAT[q]);
    this.cards = new Cards(10 + this.n);
    this.length = END;
    this.start();
    const { city } = N,
      [p, q, r] = this.trip,
      [x, y, z] = [N.step(p, q), N.step(q, r), N.step(p, r)],
      left = first.least - 2;
    this.sum = [x, y, z];
    this.chapters = [
      { name: 'One round', at: 0, still: 13.6 },
      { name: '35 rounds', at: ALL, still: 19.4 },
      { name: 'One number', at: KNEW[0], still: 29.9 },
      { name: 'Three leave', at: THREE, still: 36.0 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [2.5, 4.9, 'Seven guests came at different hours.'],
      [5.0, 7.3, `${city[p].n}: “${city[q].n} came ${hours(x)} after me.”`],
      [7.4, 9.7, `${city[q].n}: “${city[r].n} came ${hours(y)} after me.”`],
      [9.8, 12.1, `${city[r].n}: “${city[p].n} came ${hours(z)} before me.”`],
      [12.2, 14.3, `But ${b(x)} and ${b(y)} are not ${b(z)}.`],
      [14.4, 16.5, 'Who is wrong? Nobody knows yet.'],
      [16.6, 19.8, `Of ${b(this.n)} such rounds, ${b(first.bad)} do not add up.`],
      [19.9, 22.3, `One number measures the trouble: ${b(first.least.toFixed(2))}.`],
      [22.4, 24.6, `${b(0)} would mean: everybody agrees.`],
      [24.7, 28.0, `Without one guest it falls by ${b(1)} at most.`],
      [28.1, 30.2, `Two are not enough: ${b(left.toFixed(2))} would be left.`],
      [30.3, 32.4, `So at least ${b(this.must)} guests are wrong.`],
      [32.5, 34.5, `${names(this.who.map((v) => city[v].n))} leave.`],
      [34.6, 36.58, `Now it is ${b(0)}: the other four agree.`],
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
  start() {
    const now = this.state(calls(this.which), 0);
    this.hand = { now, was: this.state(this.N, this.who.reduce((g, v) => g | (1 << v), 0)), time: 0, long: 1.3, pick: -1, over: -1, told: null, trail: [] };
    this.touched = this.keys = false;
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
    const rx = (this.rx = tall ? 206 : 244),
      ry = (this.ry = tall ? 220 : 192),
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
      end = { zoom: fill(free, ...all) },
      // from behind the guest who speaks, over the table
      from = (v, o) => {
        const [x, y] = seatOf(v);
        return { x: X + 0.1 * x * rx, y: Y + 0.1 * y * ry, zoom: tall ? fill(free, 600, 620) : fill(free, 700, 390), pitch: tall ? 36 : 50, yaw: (360 * SEAT[v]) / 7, blur: 26, focus: [X + 0.45 * x * rx, Y + 0.45 * y * ry, 0], ...o };
      },
      [p, q, r] = this.trip,
      [ax, ay] = this.at0(p),
      near = (o) => ({ x: ax, y: ay, zoom: tall ? fill(free, 190, 190) : fill(free, 330, 150), pitch: 42, yaw: -13, blur: 46, focus: [ax, ay, 0], ...o });
    this.shots = [
      [0, near()],
      [2.3, near({ yaw: -9 })],
      [4.6, from(p, { yaw: -5 })],
      [6.1, from(p)],
      [8.15, from(q)],
      [8.6, from(q)],
      [10.65, from(r)],
      [11.7, from(r)],
      [14.3, from(p, { yaw: 360, x: X, y: Y, pitch: 24, blur: 8, focus: [X, Y, 0], zoom: tall ? fill(free, W, H) : fill(free, W, H) * 1.04 })],
      [14.5, from(p, { yaw: 360, x: X, y: Y, pitch: 24, blur: 8, focus: [X, Y, 0], zoom: tall ? fill(free, W, H) : fill(free, W, H) * 1.04 })],
      [16.5, { ...end, yaw: 360, focus: [0, 0, 0] }],
    ];
    return free;
  }
  /** The place of guest v at the table. */
  at0(v) {
    const [x, y] = seatOf(v);
    return [this.table[0] + x * this.rx, this.table[1] + y * this.ry];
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
  /* ---------- what holds at time t ---------- */
  /** What holds, what held before, how far the one has become the other, and how far every guest is out. */
  now(t) {
    const { hand, N, who } = this,
      out = N.city.map(() => 0);
    if (t >= END) {
      const u = glide(hand.time, 0, 1);
      return { now: hand.now, was: hand.was, u, out: out.map((_, v) => mix((hand.was.gone >> v) & 1, (hand.now.gone >> v) & 1, u)), least: mix(hand.was.least, hand.now.least, u) };
    }
    let was = this.state(N, 0),
      now = was,
      u = 1;
    who.forEach((v, i) => {
      if (t < GO[i]) return;
      [was, now, u] = [now, this.state(N, now.gone | (1 << v)), glide(t, GO[i], GO[i] + 0.8)];
      out[v] = u;
    });
    let least = mix(was.least, now.least, u);
    // every guest is tried: one goes back while the next one leaves
    const s = part(t, ...TRY) * 8;
    if (s > 0 && s < 8) {
      const k = Math.floor(s),
        e = glide(s - k, 0.15, 0.85),
        of = (j) => (j < 0 || j > 6 ? this.number : this.state(N, 1 << this.tries[j]).least);
      if (k > 0) out[this.tries[k - 1]] = 1 - e;
      if (k < 7) out[this.tries[k]] = e;
      least = mix(of(k - 1), of(k), e);
    }
    return { now, was, u, out, least };
  }
  at(t, { idle = 0 } = {}) {
    const { N, trip, tall, hand, cards } = this,
      yours = t >= END,
      cam = { ...shot(this.shots, t) },
      face = (cam.yaw * Math.PI) / 180, // the names turn with the viewer
      words = [],
      lines = [],
      { now, was, u, out, least } = this.now(t);
    if (cam.yaw > 180) cam.yaw -= 360;
    const place = N.city.map((_, v) => {
      const [x, y] = seatOf(v),
        [X, Y] = this.at0(v);
      return [X + x * OUT * out[v], Y + y * OUT * out[v]];
    });
    /* the guests */
    const party = yours ? 1 + (this.which % others) : 0,
      other = yours && hand.fresh !== undefined, // another party comes: the cards turn over
      v_ = other ? hand.time : 1;
    N.city.forEach((_, v) => {
      const from = 2.35 + 0.2 * SEAT[v],
        come = v === 0 ? 1 : glide(t, from, from + 0.9),
        [x, y] = place[v],
        k = 0.45 * chance(v, 2),
        f = flip(other ? part(v_, k, k + 0.55) : 0, CARD, 1, 0.1),
        here = yours && (this.keys ? hand.pick === v : hand.over === v),
        // until somebody is tapped they lift one after the other
        wave = yours && !this.touched && idle < 12.6 ? 13 * Math.max(0, Math.sin(Math.max(0, idle * 2 - SEAT[v] * 0.75))) ** 6 : 0;
      cards.set(v, {
        x, y, z: 130 * (1 - come) + 34 * Math.sin(Math.PI * clamp(out[v])) + (here ? 7 : 0) + wave + f.z, w: CARD, h: TALL, spin: face, turn: f.turn, bend: f.bend, alpha: clamp(come * 3),
        ink: 1 - 0.72 * out[v], front: picture(0, 7 * (other ? hand.fresh : party) + v), back: picture(0, 7 * party + v), frame: here && this.keys ? 1 : 0, shade: 1,
      });
    });
    /* what any two say: a line each, as red as the share of its rounds that do not add up */
    const red = glide(t, SHOW, SHOW + 1.6),
      fine = mix(+!was.bad, +!now.bad, u);
    N.links.forEach((l, i) => {
      const j = trip.findIndex((v, k) => (v === l.s && trip[(k + 1) % 3] === l.t) || (v === l.t && trip[(k + 1) % 3] === l.s)),
        first = ALL + 0.1 + 0.9 * chance(i),
        o = { x: place[l.s][0], y: place[l.s][1], X: place[l.t][0], Y: place[l.t][1] },
        bad = yours || t > SHOW ? red * mix(was.red[i], now.red[i], u) : 0,
        here = yours && [l.s, l.t].includes(this.keys ? hand.pick : hand.over),
        rest = { colour: mix3(mix3(PALE, BLUE, fine), RED, bad ** 1.6), width: mix(mix(1.7, 2.8, fine), 3, bad ** 1.6) + (here ? 1.4 : 0) };
      let grown = glide(t, first, first + 0.9),
        there = true,
        colour = rest.colour,
        width = rest.width;
      if (j >= 0 && t < 18) {
        const e = glide(t, ALL, ALL + 1.4);
        grown = glide(t, ...LEGS[j]);
        there = l.s === trip[j];
        colour = mix3(mix3(BLUE, RED, glide(t, BAD, BAD + 0.7)), rest.colour, e);
        width = mix(3.4, rest.width, e);
      }
      if (grown <= 0) return;
      if (there) Object.assign(o, { X: mix(o.x, o.X, grown), Y: mix(o.y, o.Y, grown) });
      else Object.assign(o, { x: mix(o.X, o.x, grown), y: mix(o.Y, o.y, grown) });
      lines.push({ ...o, colour, width, alpha: 1 - Math.max(out[l.s], out[l.t]) });
    });
    /* the hours that the three have said, on slips of paper on their lines */
    LEGS.forEach(([a, z], k) => {
      const [p, q] = [place[trip[k]], place[trip[(k + 1) % 3]]],
        on = soft(t, z - 0.45, ALL + 0.5, 0.4),
        [x, y] = [mix(p[0], q[0], 0.5), mix(p[1], q[1], 0.5)];
      cards.set(7 + k, { x, y, z: 2, w: 58, h: 36, spin: face, alpha: on, ink: 1, shade: 0.6, front: -1, back: -1 });
      if (on > 0) words.push({ s: `${Math.abs(this.sum[k])} h`, x: x - Math.sin(face) * 9, y: y + Math.cos(face) * 9, z: 3.5, size: 27, align: 0.5, spin: face, alpha: on, colour: t > BAD + 0.3 ? 'red' : 'blue', top: true });
    });
    const area = { at: trip.map((v) => place[v]), colour: RED, alpha: 0.13 * glide(t, BAD, BAD + 0.7) * (1 - glide(t, ALL, ALL + 0.9)) };
    for (let i = 0; i < this.n; i++) this.round(i, t);
    /* the number */
    if (t > KNEW[0]) this.line(t, least, now, words, lines);
    const say = yours ? { text: this.tell(), alpha: 1, key: this.aloud(), loud: this.aloud() } : saying(this.lines, t);
    return { cam, cards, words, lines, area, say, live: yours && !this.touched && idle < 12.6 && !calm.matches, layer: this.layer };
  }
  /** The number, large, and under it its place on a line from 0 to 3. */
  line(t, least, now, words, lines) {
    const { tall, hand } = this,
      yours = t >= END,
      come = glide(t, KNEW[0] + 0.5, KNEW[1] + 0.2),
      rule = glide(t, ZERO - 0.1, ZERO + 1.1),
      [X, Y] = this.panel,
      y = this.on(0)[1],
      none = least < 0.005,
      colour = none ? INK : RED,
      size = tall ? 150 : 205;
    large(words, none ? '0' : least.toFixed(2), X, Y - (tall ? 28 : 16) + 30 * (1 - come), size, { alpha: come, colour: none ? 'ink' : 'red' });
    if (rule <= 0) return;
    lines.push({ x: this.on(0)[0], y, X: this.on(3 * rule)[0], Y: y, colour: INK, width: 2, alpha: 1 });
    for (let k = 0; k <= 3; k++) {
      const a = glide(rule, k / 3 - 0.15, k / 3 + 0.05),
        [x] = this.on(k);
      lines.push({ x, y: y - 7, X: x, Y: y + 7, colour: INK, width: 2, alpha: a });
      words.push({ s: String(k), x, y: y + 44, size: 32, align: 0.5, alpha: a });
    }
    /* what guests can take away at most: 1 each */
    const gone = 1 - glide(t, GO[0] - 0.3, GO[0] + 0.3);
    if (!yours && gone > 0) {
      [[TRY[0], TRY[0] + 1.1, '1 guest'], [TWO, TWO + 0.9, '2 guests'], [THREE, THREE + 0.8, '3 guests']].forEach(([a, z, s], k) => {
        const e = glide(t, a, z),
          from = this.on(this.number - k)[0] - 5,
          to = this.on(this.number - k - 1)[0] + 5;
        if (e <= 0) return;
        lines.push({ x: from, y: y - 23, X: mix(from, to, e), Y: y - 23, colour: k < 2 ? BLUE : RED, width: 7, alpha: 0.9 * gone });
        words.push({ s, x: (from + to) / 2, y: y - 38, size: 25, align: 0.5, alpha: gone * glide(e, 0.5, 1), colour: k < 2 ? 'blue' : 'red' });
      });
      // where the number was without each of them
      const s = part(t, ...TRY) * 8;
      this.tries.forEach((v, j) => {
        const a = glide(s, j + 0.7, j + 1),
          [x] = this.on(this.state(this.N, 1 << v).least);
        if (a > 0) lines.push({ x, y, X: x, Y: y, colour: RED, width: 11, alpha: 0.35 * a * gone });
      });
    }
    /* where it was before, and the way from there */
    const trail = yours ? hand.trail : [0, ...GO.filter((g) => t >= g)].map((g, i) => (i ? this.state(this.N, this.who.slice(0, i).reduce((q, v) => q | (1 << v), 0)).least : this.number));
    trail.slice(0, -1).forEach((v) => {
      const [x] = this.on(v);
      if (Math.abs(v - least) > 0.03) lines.push({ x, y, X: x, Y: y, colour: RED, width: 11, alpha: 0.35 });
    });
    const [x] = this.on(least);
    lines.push({ x, y, X: x, Y: y, colour, width: 22, alpha: rule });
    if (yours && !now.bad) {
      const [px, py] = this.link;
      words.push({ s: 'Another party', x: px, y: py, size: tall ? 32 : 30, align: 0.5, alpha: glide(hand.time, 0.5, 1), colour: 'blue' });
    }
  }
  /** Where the words "Another party" stand. */
  get link() {
    return [this.panel[0], this.panel[1] + (this.tall ? 138 : 196)];
  }
  /** Card i of the sheet: a round of three. It comes from the table and turns over to show whether it adds up. */
  round(i, t) {
    if (t < DEAL || t > KNEW[1] + 0.3) return this.cards.set(10 + i, { alpha: 0 });
    const [c, r] = [i % COLS, Math.floor(i / COLS)],
      X = this.panel[0] + (c - (COLS - 1) / 2) * CW,
      Y = this.panel[1] + (r - (ROWS - 1) / 2) * this.CH,
      from = DEAL + 0.75 * (i / this.n),
      u = glide(t, from, from + 0.8),
      a = SHOW + 0.55 * ((c + r) / (COLS + ROWS)),
      f = flip(part(t, a, a + 0.7), SMALL[0], 1, 0.12),
      g = 0.35 * chance(i, 4),
      off = glide(t, KNEW[0] - 0.1 + g, KNEW[0] + 0.45 + g),
      P = this.rounds[i].map((v) => this.at0(v)),
      k = (j) => (P[0][j] + P[1][j] + P[2][j]) / 3;
    this.cards.set(10 + i, {
      x: mix(k(0), X, u), y: mix(k(1), Y, u), z: 90 * Math.sin(Math.PI * u) + f.z + 1, w: SMALL[0], h: SMALL[1], turn: f.turn, bend: f.bend, spin: 0.2 * Math.sin(Math.PI * u) * (chance(i) - 0.5),
      front: picture(1, 3 * i), back: picture(1, 3 * i + (this.N.wrong(this.rounds[i]) ? 1 : 2)), ink: 1, alpha: clamp((t - from) / 0.15) * (1 - off), shade: 1,
    });
  }

  /* ---------- your turn: another party ---------- */
  tell() {
    const { now, told } = this.hand,
      { N, bad, least, must, out, gone } = now,
      first = this.state(N, 0).must,
      n = (v) => b(v.toFixed(2)),
      still = out ? `at least ${b(must)} more must go` : `at least ${b(must)} are wrong`;
    if (told === 'full') return 'Three must stay: a round needs three.';
    if (!bad) return out > first ? `All agree, without ${b(out)}. But fewer would do.` : `Found: ${names(N.city.filter((_, v) => (gone >> v) & 1).map((c) => c.n))}. The other ${WORDS[7 - out]} agree.`;
    if (!told) return `At least ${b(must)} are wrong. Who? Send guests out until it is ${b(0)}.`;
    const { n: who } = N.city[told.v];
    if (!((gone >> told.v) & 1)) return `${who} is back: ${n(least)}. So ${still}.`;
    return least < told.before - 0.005 ? `Without ${who} it falls to ${n(least)}: ${still}.` : `Without ${who} it does not fall. Perhaps ${who} was right.`;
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
      if (h.time) {
        // the next time there is another party
        this.which = (this.which + 1) % others;
        this.start();
      }
      return false;
    }
    if (h.time === 0) {
      if (h.fresh === undefined && !this.touched) h.fresh = 0;
      h.trail = [h.now.least];
      if (calm.matches) h.time = 1;
    }
    h.time = Math.min(1, h.time + dt / h.long);
    if (h.time === 1) h.fresh = undefined;
    return h.time < 1;
  }
  /** Sends a guest out or brings the guest back, as long as a round of three is left. */
  switch(v) {
    const h = this.hand,
      { N, gone, least } = h.now;
    this.touched = true;
    if (bits(gone ^ (1 << v)) > 4) return (h.told = 'full');
    h.trail = [...h.trail, this.state(N, gone ^ (1 << v)).least].slice(-5);
    Object.assign(h, { was: h.now, now: this.state(N, gone ^ (1 << v)), told: { v, before: least }, time: 1e-6, long: 0.7, fresh: undefined });
  }
  /** The next party, at once. */
  next() {
    const was = this.hand.now,
      fresh = 1 + (this.which % others);
    this.which = (this.which + 1) % others;
    this.start();
    Object.assign(this.hand, { was, fresh });
  }
  /** Who is there on the screen: 0 to 6, 7 for another party, or -1. */
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      { now } = this.hand;
    if (!now.bad && Math.abs(x - this.link[0]) < 130 && Math.abs(y - this.link[1] + 10) < 34) return 7;
    return now.N.city.findIndex((_, v) => {
      const [sx, sy] = seatOf(v),
        [X, Y] = this.at0(v),
        o = OUT * ((now.gone >> v) & 1);
      return Math.abs(x - X - sx * o) < CARD / 2 + 8 && Math.abs(y - Y - sy * o) < TALL / 2 + 14;
    });
  }
  hover(e, lens, t) {
    if (t < END) return '';
    const v = this.find(e, lens);
    this.hand.over = e.pointerType === 'mouse' ? v : -1;
    if (v >= 0) this.keys = false;
    return v >= 0 ? 'pointer' : '';
  }
  down(e, lens, t) {
    const v = t >= END ? this.find(e, lens) : -1;
    if (v < 0) return false;
    this.keys = false;
    this.hand.pick = v;
    this.go(false);
    return true;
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
