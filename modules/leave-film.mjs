/* At least how many of these guests are wrong? A ring is gone after a party, and any two guests say how many hours the one came after the other: a thread from
 * card to card. Some of it does not fit. The visitor sends guests out until the rest agree, and cannot know if fewer would have been enough. Then one number is
 * worked out from the threads, and the table is lifted so high. If all agree it stands on the floor, and
 *
 *     a guest who leaves lowers it by 1 at most.
 *
 * Why: let L be the matrix, x (of length 1) the numbers of the others for which x*Lx is smallest without guest v. With 0 for v, x*Lx grows only by the threads
 * to v, each by |x_u|^2, and all |x_u|^2 together are 1. So least(all) <= least(without v) + 1, for every guest and every order.
 *
 * So a table that is 2.06 high needs at least three: after two it still stands. That is the stair: each of its steps is exactly 1 high, and the table never stands
 * lower than the step of the guest who left last. The film shows the reason: a bar of one step stands beside every other guest, and goes with the guest who leaves.
 * In the end 40 other parties, and one for the reader. A pure function of time: what lies on the table is told
 * by events, each with its moment. */
import { Cards, clamp, mix, picture } from './stage.mjs';
import { chance, freePart, glide, saying, shot } from './film.mjs';
import { fitting, turnPart } from './turn.mjs';
import { brought, drawn, reach, stone, swing } from './nature.mjs';
import { BLUE, PALE, RED, large } from './round.mjs';
import { TALL } from './folk.mjs';
import { calls, fitted, others, parties, seven, without } from './clocks.mjs';
import { cyclesOf } from './published-maths.mjs';

const SEAT = [0, 2, 3, 1, 4, 5, 6], // where each guest sits, round the table; the first at the front
  THICK = 9, // the plate of the table
  COLUMN = 58,
  DEEP = 74, // half as deep is the stair
  HOURS = [76, 47], // a slip with the hours that somebody has said
  LOW = 58, // so far the camera goes down to see how high something is
  LEAN = 0.66, // so far the cards are raised then, to be read
  FLAT = 25, // seen from here or higher they lie flat
  OPEN = 46, // and so the table is seen first
  GUEST = 1.45, // how large a guest is
  WOOD = [0.42, 0.52, 0.86],
  GOLD = [0.88, 0.64, 0.2];
/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.42,
  after = (t, more = 0) => +(t + READ + more).toFixed(2),
  LONG = 0.15, // more for a sentence of two lines
  DYE = 0.7, // so long a thread takes a colour
  TAKEN = 1.75, // somebody takes the ring
  RING = 2.45, // A ring is gone.
  TWO = after(RING, 0.12), // what Anna and Ben say, and their threads
  LEGS = [after(TWO), after(TWO) + 0.7],
  NOT = LEGS[1] + 1.46, // But Carla says something else.
  THIRD = after(NOT),
  RED_ = THIRD + 1, // the three threads turn red
  ASK = RED_ + 0.95,
  ALL = after(ASK, 0.05), // the slips are taken away, and all others get their threads
  SEVEN = ALL + 2.5,
  TRY = SEVEN + 0.1, // here the visitor sends guests out, or the film does it:
  SENT = 0.42,
  FOUR = TRY + 4 * SENT + 1.05, // the rest agree, but were fewer enough?
  WAYS = after(FOUR, LONG) + 0.22,
  BACK = after(WAYS), // they come back
  DOWN = BACK + 1.6, // the camera goes down
  WHY = DOWN + 1.45,
  LIFT = after(WHY), // the table is lifted
  STAIR = LIFT + 0.25, // the stair is pushed beside it
  NUMBER = LIFT + 1.4,
  BARS = NUMBER + 0.2, // one guest alone: a line to each other guest, and what it can add there
  ONE = BARS + 1.5,
  GO = [after(ONE)], // this guest leaves
  SINKS = GO[0] + 1.4;
GO.push(after(SINKS)); // and another, and it still stands: that is seen in silence
const THREE = GO[1] + 2.5;
GO.push(after(THREE, 0.05));
const LANDS = GO[2] + 1.35,
  WIDE = after(LANDS), // the camera goes to other parties
  FIELD = WIDE + 1.6,
  MANY = FIELD + 0.12,
  BACKS = after(MANY, 0.05), // and back, and more of them come
  NEVER = BACKS + 1.65,
  QUICK = after(NEVER, 0.05),
  END = +after(QUICK, 0.1).toFixed(1),
  OVER = [0.4, 1.85], // in the end the sentence to keep goes up, then the camera goes to the visitor's table,
  RISE = 1.75; // and the next party comes
export const T = { RING, LEGS, TWO, THIRD, RED: RED_, NOT, ASK, ALL, SEVEN, TRY, FOUR, WAYS, BACK, DOWN, WHY, LIFT, NUMBER, STAIR, BARS, ONE, GO, SINKS, THREE, LANDS, WIDE, FIELD, MANY, BACKS, NEVER, QUICK, END };
const ROSE = [0.95, 0.72, 0.66],
  b = (s) => `<b>${s}</b>`,
  WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'],
  hours = (h) => `${WORDS[Math.abs(h)].toLowerCase()} hour${Math.abs(h) === 1 ? '' : 's'}`,
  guests = (n) => `${b(n)} guest${n === 1 ? '' : 's'}`,
  names = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]),
  mix3 = (a, c, u) => a.map((v, i) => mix(v, c[i], u)),
  soft = (u) => u * u * (3 - 2 * u),
  calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') ?? {};
/** Words come and go in a fifth of a second. */
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));
/** Where guest v sits, on a circle of radius 1; y towards the viewer. */
export const seatOf = (v) => [-Math.sin((2 * Math.PI * SEAT[v]) / 7), Math.cos((2 * Math.PI * SEAT[v]) / 7)];
/** The event of a list that holds at time t. */
const last = (list, t) => list.findLast((e) => t >= e.at),
  /** A value that goes from one event to the next as a hand moves a heavy thing. */
  slow = (list, t) => ((e) => mix(e.from, e.to, reach(t - e.at, 1, 0)))(last(list, t));

/* ---------- threads ---------- */
const SWINGS = swing({ swings: 3.5, loss: 0.31 }),
  runs = (long) => 0.4 + 0.0005 * long; // so long the hand takes from one card to the other
/** A thread from p to q, t seconds after its event: a hand leads its end from the one card to the other, it lies slack behind it, is pulled tight and swings
 * out; or its other end is loose, and it is pulled after the card that leaves. Gives its ends and how far it hangs to the side, or null if it is gone. */
function thread(e, p, q, t, i) {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
    side = chance(i, 1) < 0.5 ? -1 : 1;
  if (e.pulls) {
    const u = clamp(t / 0.4) ** 2;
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
    const N = (this.N = seven()),
      links = N.links.map((l) => [l.s, l.t]);
    this.rounds = cyclesOf(7, links).filter((c) => c.length === 3);
    this.trip = [0, 2, 4]; // Anna, Ben and Carla
    this.first = [4, 2, 3, 5]; // whom the film sends out, one after the other, until the rest agree
    this.who = [3, 5, 4]; // the three who are enough
    this.which = 0;
    this.known = new Map();
    // every fourth of the 160 parties of the test; three stand in front, for one, two and three guests
    this.many = parties().filter((_, i) => i % 4 === 3);
    for (const n of [3, 2, 1]) {
      const some = this.many.filter((p) => p.fewest === n),
        [one] = some.sort((a, c) => Math.abs(a.least - n + 0.35) - Math.abs(c.least - n + 0.35));
      this.many.splice(this.many.indexOf(one), 1);
      this.many.unshift(one);
    }
    this.number = this.state(N, 0).least;
    this.must = this.state(N, 0).must;
    this.cards = new Cards(17); // seven guests, seven more while one party goes and the next comes, three slips
    this.facing = [...Array(14).keys()];
    this.length = END;
    this.crook = [0.02, -0.03, 0.025, 0.035, -0.02, -0.03, 0.02];
    this.mine = []; // who is out when the visitor's try ends
    const { city } = N,
      [p, q, r] = this.trip,
      [x, y, z] = [N.step(p, q), N.step(q, r), N.step(p, r)];
    this.sum = [x, y, z];
    this.chapters = [
      { name: 'What it does', at: 0, still: NOT - 0.35 },
      { name: 'The problem', at: NOT, still: TRY - 0.35 },
      { name: 'Try it', at: TRY, still: BACK - 0.05 },
      { name: 'Why', at: BACK, still: GO[0] - 0.05 },
      { name: 'The idea', at: THREE, still: WIDE - 0.05 },
      { name: 'The test', at: WIDE, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    this.asked = ALL + 0.5;
    this.tries = [{ at: TRY, done: () => this.trial.now.bad === 0 && this.trial.clock > this.trial.until + 1.3 }];
    this.lines = [
      [RING, TWO - 0.1, 'At a party, a ring is gone.<br>A detective asks seven guests when they came.'],
      [TWO, NOT - 0.1, `${city[p].n} says: “${city[q].n} came ${hours(x)} after me.”<br>${city[q].n} says: “${city[r].n} came ${hours(y)} after me.”`],
      [NOT, ASK - 0.1, `But ${city[r].n} says: “I came ${hours(z)} after ${city[p].n}.”<br>${WORDS[x]} and ${WORDS[y].toLowerCase()} make ${WORDS[x + y].toLowerCase()}, not ${WORDS[Math.abs(z)].toLowerCase()}.`],
      [ASK, TRY + 0.01, 'So someone is wrong. All seven say such things.<br>At least how many of them are wrong?'],
      [FOUR, WAYS - 0.22, () => `${WORDS[this.out]} ${this.out === 1 ? 'is' : 'are'} out, and the rest agree.<br>Would fewer have been enough?`],
      [WAYS, BACK + 0.9, 'We cannot try it all. With 60 guests<br>there are a billion billion ways.'],
      [WHY, NUMBER - 0.4, 'So we lift the table. Its height shows<br>how much they disagree, per guest.'],
      [ONE, GO[0] + 0.5, `Between ${city[this.who[0]].n} and each guest is one line.<br>It adds one step for that guest at most.`],
      [SINKS, THREE - 1.2, `So without ${city[this.who[0]].n}, the height per guest<br>sinks by one step at most.`],
      [THREE, LANDS - 0.1, 'Two are out, and it still stands.<br>So at least three guests must be wrong.'],
      [LANDS, WIDE + 0.5, `Without ${names(this.who.map((v) => city[v].n))}<br>the table is down, and the rest agree.`],
      [MANY, BACKS + 0.2, 'For three other parties we tried every way.<br>The blue blocks show how many had to leave.'],
      [NEVER, QUICK - 0.1, `In ${b(this.many.length)} parties, no table stands higher than<br>its blocks. So it never asks for too many.`],
      [QUICK, END, 'It is quickly calculated, even for thousands.<br>So we often know when to stop searching.'],
    ];
    this.frame(1440, 900);
  }
  /** The party N without the guests in gone: how many groups of three do not fit, what share of its groups for every pair, the number, how many must still
   * leave at least, and how many are out. */
  state(N, gone) {
    const key = N.city[0].n + gone;
    if (!this.known.has(key)) {
      const rounds = this.rounds.filter((c) => !c.some((v) => (gone >> v) & 1)),
        wrong = rounds.filter((c) => N.wrong(c)),
        of = (list, l) => list.filter((c) => c.includes(l.s) && c.includes(l.t)).length,
        least = wrong.length ? fitted(without(N, gone), undefined, true).left : 0;
      this.known.set(key, { N, gone, bad: wrong.length, red: N.links.map((l) => of(wrong, l) / (of(rounds, l) || 1)), least, must: Math.ceil(least - 1e-9), out: [0, 1, 2, 3, 4, 5, 6].filter((v) => (gone >> v) & 1).length });
    }
    return this.known.get(key);
  }
  /* ---------- where everything lies ---------- */
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      turn = turnPart(w, h),
      { box } = turn;
    this.card = tall ? [130, 62] : [128, 60];
    this.R = tall ? 236 : 262; // the table,
    this.sits = this.R - 52; // its guests,
    this.outside = this.R + 58; // and those who were sent out, as long as it stands on the floor
    this.H = tall ? 158 : 134; // so high is 1
    this.steps = { x: this.R + (tall ? 46 : 44), land: tall ? 84 : 96, w: tall ? 122 : 154 };
    this.unit = this.steps.w;
    const { x, land, w: W } = this.steps,
      right = x + land + 3 * W,
      { H, R } = this,
      ring = (r, z) => Array.from({ length: 12 }, (_, i) => [r * Math.cos(i * 0.5236), r * Math.sin(i * 0.5236), z]),
      from = { pitch: OPEN, yaw: 0, blur: 0 },
      low = { pitch: LOW, yaw: 0, blur: 0 },
      // the table as high as it ever is, with its guests; the floor under it; the stair
      all = [...ring(R, 2.4 * H), [0, -this.sits, 2.4 * H + 76], [seatOf(2)[0] * this.sits, seatOf(2)[1] * this.sits, 3.1 * H], ...ring(R, 0), [right, DEEP + 150, 0]],
      top = fitting(from, [...ring(this.outside + (tall ? 65 : 20), 0), [0, -this.outside, 90]], free, w, h, free),
      end = fitting(low, all, tall ? [box[0], box[1] + 12, box[2], box[3] - 44] : [box[0], box[1], box[2], box[3] - 14], w, h, free);
    // the other parties lie far behind the table: three in front, the more the farther
    const rows = tall ? [3, 5, 7, 8, 8, 9] : [3, 6, 9, 11, 11],
      dx = tall ? 372 : 400,
      dy = tall ? 560 : 640,
      Y = -2600,
      place = this.many.map((_, i) => {
        let row = 0,
          k = i;
        while (k >= rows[row]) k -= rows[row++];
        return [(k - (rows[row] - 1) / 2) * dx - 60 + (row ? 40 * (chance(i, 2) - 0.5) : 0), Y - row * dy + (row ? 40 * (chance(i, 3) - 0.5) : 0)];
      });
    this.places = place;
    const xs = place.map((p) => p[0]),
      ys = place.map((p) => p[1]),
      three = fitting(low, [[place[0][0] - 120, Y, 0], [place[2][0] + 260, Y, 0], [0, Y, 3.2 * H], [0, Y + 150, 0]], [free[0], free[1] + 10, free[2], free[3] - 34], w, h, free),
      wide = fitting({ ...low, pitch: tall ? 50 : 55 }, [[Math.min(...xs) - 90, Math.min(...ys), 0], [Math.max(...xs) + 240, Math.min(...ys), 0], [0, Math.min(...ys), 4.1 * H], [0, Y + (tall ? 260 : 170), 0]], [free[0], free[1] + 10, free[2], free[3] - 10], w, h, free);
    this.side = 0.62 * (Math.max(...xs) - Math.min(...xs)) + 1500; // so far to the side one of them is not seen
    this.shots = [[0, top], [DOWN, top], [DOWN + 1.43, end], [WIDE, end], [FIELD - 0.02, three], [BACKS, three], [BACKS + 1.55, wide]];
    this.look = [[0, wide], [OVER[0], wide], [OVER[1], end]];
    this.three_ = 1 / three.zoom;
    this.end = end;
    this.below = h / top.zoom; // so far below its middle the picture of the table has ended
    this.far = w / end.zoom; // and so far to the side the last one
    this.type = turn.two / end.zoom;
    this.tell_();
    this.start();
    return free;
  }
  /** Where the words "Another party" stand: before the stair. */
  get link_() {
    const { x, land, w } = this.steps;
    return [x + (land + 3 * w) / 2, DEEP + (this.tall ? 150 : 130)];
  }
  /** The middle of a step: the k-th guest who leaves stands there (0 for the first). level: how high the table was before anybody left. */
  step(k, level) {
    const { x, land, w } = this.steps,
      at = Math.min(k, 2);
    return { x: x + land + (at + 0.5) * w + (k > 2 ? 14 : 0), y: k > 2 ? 104 : 6, z: Math.max(0, level - at - 1) * this.H };
  }
  /** Where the card of guest v is: at its seat ('in'), beside the table ('out'), or on step k. on: does it go up and down with the table? */
  lies(v, where, level = 0) {
    const [x, y] = seatOf(v);
    if (where === 'in') return { x: x * this.sits, y: y * this.sits, z: 0, on: 1, spin: this.crook[v] };
    if (where === 'out') return { x: x * this.outside, y: y * this.outside, z: 0, on: 0, spin: 3 * this.crook[v] };
    return { ...this.step(where, level), on: 0, spin: this.crook[v] };
  }
  /** The card of the home sheet turns into the card of the first guest. */
  get door() {
    const [x, y] = seatOf(0);
    return { x: x * this.sits, y: y * this.sits, w: this.card[0] };
  }

  /* ---------- a story: what happens to a party ---------- */
  /** Nobody is there yet. lifted: the table is as high as the number says. */
  story(N, lifted, level = 0) {
    return { N, lifted, gone: 0, row: [], guests: N.city.map(() => []), threads: N.links.map(() => ({ moves: [], dyes: [] })), tops: [{ at: -9, from: level, to: level }], levels: [{ at: -9, from: level, to: level }] };
  }
  link(N, p, q) {
    return N.links.findIndex((l) => (l.s === p && l.t === q) || (l.t === p && l.s === q));
  }
  /** Guest v is put down at the seat. */
  puts(s, v, at, front, low) {
    const o = this.lies(v, 'in'),
      [w, h] = this.card,
      move = brought({ w, h, seed: v, far: low - o.y }),
      e = { at, ends: at + move.T, front, pose: (t) => ((m) => ({ ...m, x: o.x + m.x, y: o.y + m.y, spin: m.spin, on: 1 }))(move.at(t)) };
    s.guests[v].push(e);
    return e;
  }
  /** It lies there from the beginning. */
  rests(s, v, where, front, level) {
    const o = this.lies(v, where, level);
    s.guests[v].push({ at: -9, ends: -9, front, pose: () => o });
  }
  /** It is carried from where it is to another place. */
  carries(s, v, at, where, level) {
    const from = this.pose(s, v, at),
      to = this.lies(v, where, level),
      far = Math.hypot(to.x - from.x, to.y - from.y),
      time = 0.45 + 0.0005 * far + 0.08 * chance(v, 5),
      hop = Math.min(46, 0.16 * far),
      e = {
        at,
        ends: at + time,
        front: s.guests[v].at(-1).front,
        pose: (t) => {
          const u = clamp(reach(t, time, 0)),
            o = Object.fromEntries(['x', 'y', 'z', 'spin', 'on'].map((k) => [k, mix(from[k], to[k], u)]));
          o.hop = 4 * hop * u * (1 - u);
          return o;
        },
      };
    s.guests[v].push(e);
    return e;
  }
  pose(s, v, t) {
    if (s.held?.v === v) return s.held.at;
    const e = last(s.guests[v], t);
    return e && { z: 0, ...e.pose(t - e.at) };
  }
  /** How the thread i looks in a state: as red as the share of its groups that do not fit; blue when everything fits. */
  dye({ red, bad }, i) {
    const r = red[i] ** 1.6;
    return { colour: !bad ? BLUE : r < 0.001 ? PALE : mix3(ROSE, RED, r), width: mix(bad ? 2 : 3.2, 3.6, r) };
  }
  /** The threads of all who are there take the colours of the state. */
  dyes(s, now, at, but = -1) {
    s.N.links.forEach((l, i) => {
      const { moves, dyes } = s.threads[i],
        to = this.dye(now, i),
        was = dyes.at(-1);
      if (l.s === but || l.t === but || !moves.length || moves.at(-1).pulls || (was.width === to.width && was.colour.every((c, k) => c === to.colour[k]))) return;
      dyes.push({ at: at + 0.2 + 0.15 * chance(i, 6), ...to });
    });
  }
  /** Guest v is sent out, or comes back; the threads go with the card, and the table is set to its new height. Gives when all is at rest. */
  send(s, v, at) {
    const { N } = s,
      out = !((s.gone >> v) & 1),
      level = s.levels.at(-1).to,
      now = this.state(N, (s.gone ^= 1 << v));
    s.row = out ? [...s.row, v] : s.row.filter((u) => u !== v);
    let e = this.carries(s, v, at, out ? (s.lifted ? s.row.length - 1 : 'out') : 'in', level),
      ends = e.ends;
    // who came after this one goes one step up
    if (!out && s.lifted) s.row.forEach((u, k) => this.moved(s, u, k) || this.carries(s, u, at + 0.12 * (k + 1), k, level));
    N.links.forEach((l, i) => {
      if (l.s !== v && l.t !== v) return;
      if ((now.gone >> (l.s === v ? l.t : l.s)) & 1) return;
      const own = s.threads[i];
      if (out) own.moves.push({ at: at + 0.04 + 0.1 * chance(i, 2), pulls: true, first: l.s === v });
      else {
        const lay = e.ends - 0.2 + 0.12 * chance(i, 2);
        own.moves.push({ at: lay, first: l.s === v });
        own.dyes.push({ at: lay - DYE, ...this.dye(now, i) });
        ends = Math.max(ends, lay + 1);
      }
    });
    const when = out ? at : e.ends;
    this.dyes(s, now, out ? at : e.ends - 0.45, v);
    ends = Math.max(ends, when + 1.05);
    if (s.lifted) {
      s.tops.push({ at: when + 0.15, from: slow(s.tops, when + 0.15), to: now.least });
      ends = when + 1.2;
    }
    return ends;
  }
  /** Is guest u already on its way to step k? */
  moved(s, u, k) {
    const o = this.step(k, s.levels.at(-1).to),
      p = s.guests[u].at(-1).pose(9);
    return Math.hypot(o.x - p.x, o.y - p.y) < 1;
  }
  /** The film's own list. */
  tell_() {
    const { N, trip } = this,
      s = (this.told_ = this.story(N, false)),
      pale = { colour: PALE, width: 2 },
      blue = { colour: BLUE, width: 3.8 },
      red = { colour: RED, width: 3.8 },
      here = new Set(trip);
    N.city.forEach((_, v) => this.rests(s, v, 'in', v));
    // what the three say: Anna of Ben, Ben of Carla, and Carla of Anna
    trip.forEach((p, k) => {
      const i = this.link(N, p, trip[(k + 1) % 3]),
        at = [...LEGS, THIRD][k];
      s.threads[i].moves.push({ at, first: N.links[i].s === p });
      s.threads[i].dyes.push({ at, ...blue }, { at: RED_ + [0, 0.13, 0.05][k], ...red });
    });
    // then every guest says it about every other
    N.links.forEach((l, i) => {
      if (here.has(l.s) && here.has(l.t)) return;
      s.threads[i].moves.push({ at: ALL + 0.35 + 0.85 * chance(i, 4), first: chance(i, 8) < 0.5 });
      s.threads[i].dyes.push({ at: 0, ...pale });
    });
    const first = this.state(N, 0);
    s.threads.forEach((l, i) => l.dyes.push({ at: SEVEN - 0.95 + 0.2 * chance(i, 6), ...this.dye(first, i) }));
    // until the rest agree: the film goes on from what the visitor has done
    const mine = this.mine.reduce((g, v) => g | (1 << v), 0);
    for (const v of this.mine) {
      this.send(s, v, TRY);
      // it lay there already
      s.guests[v].splice(-1, 1);
      const o = this.lies(v, 'out');
      s.guests[v].push({ at: TRY, ends: TRY, front: v, pose: () => o });
    }
    if (this.mine.length) {
      const now = this.state(N, mine);
      s.threads.forEach(({ moves, dyes }, i) => {
        const l = N.links[i],
          gone = (mine >> l.s) & 1 || (mine >> l.t) & 1;
        while (moves.at(-1).pulls) moves.pop();
        while (dyes.length > 1 && dyes.at(-1).at > SEVEN) dyes.pop();
        if (gone) moves.push({ at: TRY - 0.4, pulls: true, first: true });
        else dyes.push({ at: TRY - DYE, ...this.dye(now, i) });
      });
    }
    if (this.state(N, mine).bad) {
      const back = this.mine.filter((v) => !this.first.includes(v)),
        more = this.first.filter((v) => !this.mine.includes(v));
      const go = [...back, ...more];
      go.forEach((v, k) => this.send(s, v, TRY + 0.05 + SENT * k * Math.min(1, 4 / go.length)));
    }
    this.out = s.row.length;
    [...s.row].forEach((v, k) => this.send(s, v, BACK + 0.05 + 0.08 * k));
    // the table is lifted, and three leave over the stair
    s.lifted = true;
    s.tops.push({ at: LIFT, from: 0, to: this.number });
    s.levels.push({ at: LIFT, from: this.number, to: this.number });
    this.who.forEach((v, k) => this.send(s, v, GO[k]));
    this.slide = stone({ to: this.far, stop: 2400, force: 9000 });
    this.come = this.many.map((_, i) => ({ side: i % 2 ? 1 : -1, at: i < 3 ? 0 : BACKS + 0.25 + 0.75 * chance(i, 7), move: stone({ to: this.side, stop: 0.0011 * this.side * 6000, force: 0.0011 * this.side * 26000 }) }));
  }
  /** How things stand at time t of a story. */
  now(s, t) {
    const { N } = s,
      { H } = this,
      top = slow(s.tops, t),
      level = slow(s.levels, t),
      place = s.guests.map((list, v) => {
        const o = this.pose(s, v, t);
        if (!o) return null;
        const under = o.on * (top * H + THICK) + o.z * (1 - o.on);
        return { axis: 0, turn: 0, bend: 0, spin: 0, hop: 0, ...o, under, z: under + (o.hop ?? 0) + (o.on ? o.z * o.on : 0), front: last(list, t).front };
      }),
      lines = [];
    s.threads.forEach(({ moves, dyes }, i) => {
      const e = last(moves, t),
        { s: a, t: c } = N.links[i];
      if (!e || !place[a] || !place[c]) return;
      const go = thread(e, ...[a, c].map((v) => [place[v].x, place[v].y, place[v].under + 1.5]), t - e.at, i);
      if (go) this.draw(lines, go, dyes, t, i);
    });
    const e = last(s.tops, t),
      next = s.tops[s.tops.indexOf(e) + 1];
    return { place, lines, top, level, number: e.to, stands: word(t, e.at + 0.95, next?.at) };
  }
  /** Adds a thread to the lines, bent while it hangs. */
  draw(out, [p, q, hang], dyes, t, i) {
    const k = dyes.findLastIndex((d) => t >= d.at),
      now = dyes[Math.max(0, k)],
      was = dyes[k - 1],
      u = was ? clamp((t - now.at) / DYE) : 1,
      s = soft(u),
      n = Math.abs(hang) > 0.15 ? 16 : 1,
      long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (long < 1) return;
    const point = (a) => {
      const h = (hang * Math.sin(Math.PI * a)) / long;
      return [mix(p[0], q[0], a) - (q[1] - p[1]) * h, mix(p[1], q[1], a) + (q[0] - p[0]) * h, mix(p[2], q[2], a)];
    };
    let from = p;
    for (let j = 0; j < n; j++) {
      const to = j === n - 1 ? q : point((j + 1) / n);
      out.push({ x: from[0], y: from[1], z: from[2], X: to[0], Y: to[1], Z: to[2], colour: s < 1 ? mix3(was.colour, now.colour, s) : now.colour, width: s < 1 ? mix(was.width, now.width, s) : now.width, alpha: 1, i });
      from = to;
    }
  }
  at(t, { trying = null } = {}) {
    const { trip, hand, cards, H } = this,
      yours = t >= END,
      cam = yours ? shot(this.look, hand.clock) : shot(this.shots, t),
      words = [];
    this.trying_ = trying === 0;
    if (trying === null && t < TRY - 0.01 && this.mine.length) {
      this.mine = [];
      this.tell_();
    }
    if (trying === null && t < TRY - 0.01 && this.trial.row.length) this.again();
    const s = trying === 0 ? this.trial : yours ? hand : this.told_,
      clock = trying === 0 ? this.trial.clock : yours ? hand.clock : t,
      { place, lines, top, level, number, stands } = this.now(s, clock),
      old = yours && s.old ? s.old(clock) : [],
      // the cards lean towards the eye when it is low
      lean = (this.lean = LEAN * clamp((cam.pitch - FLAT) / (LOW - FLAT))),
      all = [],
      rods = [],
      [w, h] = this.card,
      marks = [],
      chosen = yours || trying === 0 ? this.pick : -1;
    [...place, ...Array.from({ length: 7 }, (_, k) => old[k] ?? null)].forEach((o, k) => {
      if (!o) return cards.set(k, { alpha: 0 });
      const flat = Math.abs(o.turn) + Math.abs(o.bend) > 0.02 && lean < 0.02; // it is just being put down
      cards.set(k, { x: o.x, y: o.y, z: o.z + (h / 2) * Math.sin(lean), spin: o.spin, bend: flat ? o.bend : 0, w, h, ink: 1, back: -1, alpha: 1, shade: 0, axis: flat ? o.axis : Math.PI / 2, turn: flat ? o.turn : lean, front: picture(0, o.front), frame: chosen === k ? 1 : 0 });
      // the guest stands behind the card
      all.push([o.x, o.y - 22, o.z - (o.on ? 0 : 1), GUEST, ...WOOD, 1]);
      const up = Math.max(0, o.z - o.under);
      marks.push([o.x + 4 + 0.3 * up, o.y + 5 + 0.4 * up, o.under + 0.6, 0.66 * w + 0.4 * up, 0.72 * h * Math.cos(0.6 * lean) + 0.4 * up, 0.42 * Math.exp(-up / 60)]);
    });
    /* the hours that the three have said, on slips of paper on their threads */
    [...LEGS, THIRD].forEach((a, k) => {
      const at = a + 0.5,
        off = ALL + 0.07 * k;
      if (yours || t < at || t > off + 0.4) return cards.set(14 + k, { alpha: 0 });
      const [p, q] = [this.lies(trip[k], 'in'), this.lies(trip[(k + 1) % 3], 'in')],
        x = mix(p.x, q.x, 0.5),
        y = mix(p.y, q.y, 0.5) + (k === 1 ? 46 : 0), // between Ben and Carla there is no room for it
        o = t < off ? brought({ w: HOURS[0], h: HOURS[1], seed: 20 + k, far: this.below - y }).at(t - at) : drawn([40 - 30 * k, this.below + 60 - y], 0.4, 0.1).at(t - off);
      cards.set(14 + k, { bend: 0, turn: 0, axis: 0, ...o, x: x + o.x, y: y + o.y, z: o.z + THICK + 2, w: HOURS[0], h: HOURS[1], alpha: 1, ink: 1, shade: 0, front: picture(1, k), back: -1 });
    });
    const raised = {
      table: { x: 0, y: 0, r: this.R, z: top * H, thick: THICK, column: COLUMN, seams: [level - 1, level - 2].map((v) => v * H) },
      stair: yours || t > STAIR ? this.stair(level, yours ? 0 : this.far - this.slide.at(t - STAIR), words) : null,
      marks,
      many: yours ? (hand.clock < OVER[1] ? this.others(END) : null) : t > WIDE + 0.25 ? this.others(t) : null,
    };
    if (!yours && t < TAKEN + 0.6) this.ring(t, rods, marks);
    if (!yours && t > NUMBER && t < GO[0] + 1.6) this.alone(t, lines, place, rods, words);
    if (!yours && t > MANY - 0.4 && t < BACKS + 0.4) this.counts(word(t, MANY - 0.35, BACKS + 0.3), words);
    if (yours) words.push({ s: 'Another party', x: this.link_[0], y: this.link_[1], size: this.type * 1.05, align: 0.5, colour: 'blue', stand: true, alpha: this.ready });
    const shown = yours || t >= LIFT ? stands * (yours ? word(hand.clock, OVER[1] - 0.3) : word(t, NUMBER - 0.25) - word(t, WIDE)) : 0;
    if (shown > 0) {
      const at = [];
      large(at, number < 0.005 ? '0' : number.toFixed(2), this.steps.x + this.steps.land + (this.tall ? 1.8 : 2.12) * this.steps.w, 0, this.tall ? 128 : 172, { alpha: shown, colour: number < 0.005 ? 'blue' : 'red' });
      words.push(...at.map((o) => ({ ...o, z: (this.tall ? 2.05 : 1.72) * H, stand: true })));
      const middle = at.reduce((a, o) => a + o.x, 0) / at.length;
      (this.tall ? ['disagreement', 'per guest'] : ['disagreement per guest']).forEach((s, k) => words.push({ s, x: middle, y: 0, z: (this.tall ? 1.74 - 0.21 * k : 1.42) * H, size: this.type * (this.tall ? 0.78 : 1), align: 0.5, colour: number < 0.005 ? 'blue' : 'red', stand: true, alpha: shown }));
    }
    const tell = trying === 0 ? this.guess() : null,
      say = tell ? { text: tell, alpha: 1, key: this.aloud(tell), loud: this.aloud(tell) } : yours ? ((x) => ({ text: x, alpha: this.ready, key: this.aloud(x), loud: this.aloud(x) }))(this.tell()) : saying(this.lines, t);
    return { cam, cards, words, lines, raised, guests: { all, rods }, say, layer: this.layer };
  }
  /** Only the lines of the first guest who will leave are strong, and beside each other guest stands a bar: one step, more it cannot add there. They go with this guest. */
  alone(t, lines, place, rods, words) {
    const { N, H } = this,
      v = this.who[0],
      u = glide(t, BARS, BARS + 0.4) * (1 - glide(t, GO[0] + 0.8, GO[0] + 1.3));
    for (const l of lines) {
      const mine = N.links[l.i].s === v || N.links[l.i].t === v;
      l.colour = mix3(l.colour, mine ? RED : [0.9, 0.92, 0.98], u);
      l.width = mix(l.width, mine ? 4.2 : 1.4, u);
    }
    lines.sort((a, c) => +(N.links[a.i].s === v || N.links[a.i].t === v) - +(N.links[c.i].s === v || N.links[c.i].t === v));
    let k = 0;
    place.forEach((o, w) => {
      if (w === v) return;
      const high = H * reach(t - BARS - 0.25 - 0.07 * k++, 0.75, 0) * (1 - reach(t - GO[0] - 0.15, 1, 0)),
        x = o.x + (this.tall ? 50 : 48),
        z = o.under + 1;
      if (high > 0.5) rods.push([x, o.y - 24, z, x, o.y - 24, z + high, 3.6, ...RED, 1], [x, o.y - 24, z + high, x, o.y - 24, z + high, 9, ...RED, 1]);
    });
    const e = place[0], // over the bar of the first guest, who sits in front
      alpha = word(t, ONE - 0.2, GO[0] + 0.1);
    if (alpha > 0) words.push({ s: 'one step', x: e.x + 48, y: e.y - 20, z: e.under + 1.14 * H, size: (this.tall ? 0.7 : 0.95) * this.type, align: 0.5, colour: 'red', stand: true, top: true, alpha });
  }
  /** What stands under the three parties in front. */
  counts(alpha, words) {
    const size = (this.tall ? 14 : 24) * this.three_;
    this.places.slice(0, 3).forEach(([x, y], i) => {
      const { least, fewest } = this.many[i];
      for (const [much, name, at, colour] of [[least.toFixed(2), 'height', x - 10, 'red'], [fewest, fewest > 1 ? 'guests' : 'guest', x + 172, 'blue']])
        (this.tall ? [much, name] : [colour === 'red' ? `${name} ${much}` : `${much} ${name}`]).forEach((s, k) => words.push({ s: String(s), x: at, y: y + 120 + 2.1 * k * size, size, align: 0.5, colour, stand: true, top: true, alpha }));
    });
  }
  /** The ring with its stone, in the middle of the table; then somebody takes it. */
  ring(t, rods, marks) {
    const r = 34,
      n = 40,
      u = t < TAKEN ? 0 : reach(t - TAKEN, 0.6, 0) ** 1.6,
      x = 620 * u,
      y = 40 * u - 10,
      z = THICK + 4 + 240 * u,
      at = (i) => [x + r * Math.cos((2 * Math.PI * i) / n), y, z + r + r * Math.sin((2 * Math.PI * i) / n)];
    for (let i = 0; i < n; i++) rods.push([...at(i), ...at(i + 1), 4.2, ...GOLD, 1]);
    const [X, Y, Z] = at(n / 4);
    for (const d of [-1, 1]) rods.push([X + 5 * d, Y, Z, X + 9 * d, Y, Z + 11, 2, ...GOLD, 1]);
    rods.push([X, Y, Z + 11, X, Y, Z + 11, 10, 0.5, 0.68, 1, 1]);
    marks.push([x + 12 + 0.2 * z, y + 8 + 0.2 * z, THICK + 0.6, 62, 22, 0.6 * (1 - u)]);
  }
  /** The stair: its first block is as high as the table was, and each step is 1 lower, down to the floor. off: so far to the side it still is. */
  stair(level, off, words) {
    const { x, land, w } = this.steps,
      { H } = this;
    [0, 1, 2, 3].forEach((k) => words.push({ s: `${k} out`, x: (k ? x + land + (k - 0.5) * w : x + land / 2) + off, y: DEEP + (this.tall ? 40 : 34), z: 0, size: 27, align: 0.5, colour: 'blue', stand: true, alpha: 1 }));
    return { x: x + off, deep: DEEP, step: H, blocks: [[land, level * H], ...[1, 2, 3].map((k) => [w, Math.max(0, level - k) * H])] };
  }
  /** The other parties: three lie there, the others are pushed in from both sides. */
  others(t) {
    const all = [];
    this.many.forEach((p, i) => {
      const [x, y] = this.places[i],
        { side, at, move } = this.come[i];
      if (t > at) all.push([x + side * (this.side - move.at(t - at)), y, 0, p.least, p.fewest]);
    });
    return { r: 64, step: this.H, all };
  }

  /* ---------- the hand: in the try, and in your turn ---------- */
  /** The try begins: all seven are there. */
  again() {
    const { N } = this,
      s = this.story(N, false),
      first = this.state(N, 0);
    N.city.forEach((_, v) => this.rests(s, v, 'in', v));
    s.threads.forEach((l, i) => {
      l.moves.push({ at: -9, first: true });
      l.dyes.push({ at: -9, ...this.dye(first, i) });
    });
    this.trial = Object.assign(s, { clock: 0, open: 0, until: 0, now: first });
    this.pick = -1;
  }
  guess() {
    const { now } = this.trial,
      n = `${b(now.out)} ${now.out === 1 ? 'guest is' : 'guests are'} out`;
    if (this.trial.full) return 'At least three guests must stay.';
    if (!now.out) return 'Send guests out, as few as you can,<br>until no line is red.';
    return now.bad ? `${n}, and some lines are still red.` : `${n}, and the rest agree.`;
  }
  /** After the try the film goes on from there. */
  drop() {
    this.mine = [...this.trial.row];
    this.trying_ = false;
    this.pick = -1;
    this.tell_();
    this.again();
  }
  /** Your turn: another party. Whoever is there is drawn away, with all threads, and the next seven are put down. */
  start() {
    this.again();
    const s = this.told_;
    this.hand = this.party(calls(this.which), this.now(s, END - 0.001), RISE);
    this.touched = false;
  }
  party(N, was, at) {
    const now = this.state(N, 0),
      s = this.story(N, true, 0),
      gone = was.place.map((o, v) => o && { o, move: drawn([(o.on ? -1.2 : 0.6) * this.far, -260 + 90 * v], 0.55, 0.2), at: at + 0.18 * chance(v, 3) }),
      index = 7 * (1 + (this.which % others));
    s.tops = [{ at: -9, from: was.top, to: was.number }];
    s.levels = [{ at: -9, from: was.level, to: was.level }];
    s.old = (t) => gone.map((g) => {
      const u = t - (g?.at ?? 0);
      if (!g || u > 0.55) return null;
      const m = g.move.at(u);
      return { ...g.o, x: g.o.x + m.x, y: g.o.y + m.y, spin: g.o.spin + m.spin, z: g.o.z + 60 * clamp(u / 0.3) };
    });
    let end = 0;
    const order = [0, 1, 2, 3, 4, 5, 6].sort((p, q) => SEAT[p] - SEAT[q]);
    order.forEach((v, k) => {
      const e = this.puts(s, v, at + 0.5 + 0.13 * k + 0.05 * chance(v, 4), index + v, this.below);
      order.slice(0, k).forEach((w, j) => {
        const i = this.link(N, v, w);
        s.threads[i].moves.push({ at: e.ends + 0.04 * j, first: N.links[i].s === v });
        s.threads[i].dyes.push({ at: e.ends - DYE, ...this.dye(now, i) });
        end = Math.max(end, e.ends + 0.04 * j + 1);
      });
    });
    const lift = end - 0.5;
    s.levels.push({ at: lift, from: was.level, to: now.least });
    s.tops.push({ at: lift, from: was.number, to: now.least });
    return Object.assign(s, { now, clock: calm.matches ? 1e6 : 0, down: Math.max(...s.guests.map((l) => l[0].ends)), open: end, until: lift + 1.1, told: null });
  }
  /** How far the words are there: the new party has come to rest. */
  get ready() {
    return word(this.hand.clock, this.hand.open + 0.6);
  }
  tell() {
    const { now, told, full, N, row } = this.hand,
      need = this.state(N, 0).must,
      n = b(now.least.toFixed(2)),
      still = `At least ${b(now.must)} more must leave.`;
    if (full) return 'At least three guests must stay.';
    if (this.hand.hint >= 0) return `Bring ${N.city[this.hand.hint].n} ${(now.gone >> this.hand.hint) & 1 ? 'to the table' : 'to the stair'},<br>or just tap the card.`;
    if (!now.bad)
      return now.out > need
        ? `The rest agree. You sent out ${b(now.out)}.<br>At least ${b(need)} had to leave: can you find them?`
        : `${names(row.map((v) => N.city[v].n))} are out, and the rest agree.<br>Nobody can do it with fewer than ${b(need)}.`;
    if (!told) return `At least ${guests(need)} must leave: this is certain.<br>Send guests out until the table lands.`;
    const { n: who } = N.city[told.v];
    if (!((now.gone >> told.v) & 1)) return `${who} is back.<br>${now.out ? still : `At least ${guests(need)} must leave.`}`;
    return now.least < told.before - 0.005 ? `Without ${who} the table sinks to ${n}.<br>${still}` : `Without ${who} the table does not sink.<br>${still}`;
  }
  /** What is read aloud: with the keys also who is chosen. */
  aloud(text) {
    const s = this.trying_ ? this.trial : this.hand,
      who = this.pick >= 0 ? `${s.N.city[this.pick].n}: ${(s.now.gone >> this.pick) & 1 ? 'out' : 'in'}. ` : '';
    return (who + text).replace(/<br>/g, ' ').replace(/<\/?b>/g, '');
  }
  tick(dt, t) {
    const s = this.trying_ ? this.trial : this.hand;
    if (!this.trying_ && t < END) {
      if (s.clock) {
        // the next time there is another party
        this.which = (this.which + 1) % others;
        this.start();
      }
      return false;
    }
    if (!this.trying_ && s.clock >= Math.max(s.until, s.open + 0.6) + 0.25) return false;
    s.clock += dt;
    return s.clock < s.until + 2;
  }
  /** Sends a guest out or calls back, as long as three are left. */
  switch(v) {
    const s = this.trying_ ? this.trial : this.hand;
    this.touched = true;
    s.clock = Math.max(s.clock, s.open); // all lie there
    s.full = !((s.gone >> v) & 1) && s.row.length > 3;
    if (s.full) return this.returns(s, v);
    s.hint = -1;
    const before = s.now.least,
      from = this.pose(s, v, s.clock);
    s.held = null;
    s.guests[v].push({ at: s.clock - 1e-6, ends: s.clock, front: s.guests[v].at(-1).front, pose: () => from });
    s.until = this.send(s, v, s.clock);
    s.now = this.state(s.N, s.gone);
    s.told = { v, before };
  }
  /** Its card goes back to where it belongs. */
  returns(s, v) {
    const from = this.pose(s, v, s.clock),
      k = s.row.indexOf(v);
    s.held = null;
    s.guests[v].push({ at: s.clock - 1e-6, ends: s.clock, front: s.guests[v].at(-1).front, pose: () => from });
    s.until = Math.max(s.until, this.carries(s, v, s.clock, k < 0 ? 'in' : s.lifted ? k : 'out', s.levels.at(-1).to).ends + 0.1);
  }
  /** The next party, at once. */
  next() {
    const was = this.now(this.hand, Math.max(this.hand.clock, this.hand.open + 2));
    this.which = (this.which + 1) % others;
    this.hand = this.party(calls(this.which), was, 0.02);
    this.pick = -1;
  }
  /** Whose card is under the pointer: 0 to 6, 7 for another party, or -1. */
  find(e, l) {
    const s = this.trying_ ? this.trial : this.hand,
      lean = this.lean,
      [w, h] = this.card,
      { place } = this.now(s, Math.max(s.clock, s.open)),
      near = place.map((o, v) => {
        const [x, y, k] = l.see(o.x, o.y, o.z + (h / 2) * Math.sin(lean));
        return [Math.max(Math.abs(e.clientX - x) / (k * w), Math.abs(e.clientY - y) / (k * h)), v];
      }).sort((a, c) => a[0] - c[0])[0];
    if (near[0] < 0.66) return near[1];
    const [x, y] = l.see(...this.link_, 0);
    return !this.trying_ && s.clock > s.open && Math.abs(e.clientX - x) < 74 && Math.abs(e.clientY - y + 6) < 22 ? 7 : -1;
  }
  hover(e, l, t) {
    if (t < END ? !this.trying_ : this.hand.clock < this.hand.down) return ''; // or they are still coming
    const v = this.find(e, l);
    return v < 0 ? '' : v < 7 ? 'grab' : 'pointer';
  }
  down(e, l, t) {
    if (t < END && !this.trying_) return false;
    const s = this.trying_ ? this.trial : this.hand,
      v = this.find(e, l);
    if (v < 0) return false;
    this.pick = -1;
    if (v === 7) {
      this.next();
      return true;
    }
    if (s.clock < (s.down ?? 0)) return false;
    s.clock = Math.max(s.clock, s.open);
    const o = this.pose(s, v, s.clock),
      z = this.now(s, s.clock).place[v].z,
      [x, y] = l.touch(e.clientX, e.clientY, z);
    s.hint = -1;
    s.held = { v, z, at: o, from: o, dx: o.x - x, dy: o.y - y, seen: [e.clientX, e.clientY], far: 0 };
    return true;
  }
  move(e, l) {
    const { held } = this.trying_ ? this.trial : this.hand;
    if (!held) return;
    const [x, y] = l.touch(e.clientX, e.clientY, held.z);
    held.at = { ...held.at, x: x + held.dx, y: y + held.dy, hop: 8 };
    held.far = Math.max(held.far, Math.hypot(e.clientX - held.seen[0], e.clientY - held.seen[1]));
  }
  /** Let go: only touched, or brought to the other side of the edge of the table, it changes sides; else it goes back to where it was. */
  up() {
    const s = this.trying_ ? this.trial : this.hand,
      { held } = s;
    if (!held) return;
    const out = Math.hypot(held.at.x, held.at.y) > this.R - 10,
      is = !!((s.gone >> held.v) & 1);
    if (held.far < 6 || out !== is) this.switch(held.v);
    else {
      this.returns(s, held.v);
      s.hint = held.v;
    }
  }
  tap(e, l, t) {
    return t >= END;
  }
  /** Up and down choose a guest; the button, or the guest's number, sends out or calls back. */
  key(e, t) {
    if (t < END && !this.trying_) return false;
    const d = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'p' && !this.trying_) this.next();
    else if (/^[1-7]$/.test(e.key)) {
      this.pick = +e.key - 1;
      this.switch(this.pick);
    } else if (d) this.pick = (Math.max(this.pick, d > 0 ? -1 : 0) + d + 7) % 7;
    else if (this.trying_ && e.key === 'Enter' && this.pick >= 0) this.switch(this.pick);
    else return false;
    return true;
  }
  go() {
    if (this.pick < 0) this.pick = 0;
    this.switch(this.pick);
  }
}
