/* The film of the forecasts, as a pure function of time. One window in the rain, seen close: one forecast says 62%. Then 160 forecasters, each a window, as they
 * guess at first; a hand lays out the same 60 days for all of them, and they learn. The next morning is dry. So all 45 days are laid out on which they said
 * about the same, each a print of its real weather, and a hand puts the dry ones aside. In the end the days and the forecast are the reader's own.
 * Every number comes from the algorithm of the paper or from the weather of Seattle; hills, light and drops are drawn freely. How drops move: glass.mjs, how
 * prints and the camera move: nature.mjs. */
import { Cards, clamp, fill, mix, picture } from './stage.mjs';
import { chance as luck, freePart, saying, shot } from './film.mjs';
import { dealt, dice, layOut, pushed, spring } from './nature.mjs';
import { settle, turnPart } from './turn.mjs';
import { Belief, normals, chance } from './published-maths.mjs';
import { dropsAt, KEYS, Pane, storyOf, take, way } from './glass.mjs';
import { DROP, EACH, PANE } from './windows.mjs';

const N = 160,
  CW = 96,
  CH = 74,
  DAYS = 60,
  OWN = 14, // the mornings in the reader's hand
  MONTHS = 'January February March April May June July August September October November December'.split(' '),
  WEEK = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' '),
  ONE = 15; // 16 January 2015
const b = (n) => `<b>${n}</b>`,
  pc = (v) => Math.round(100 * v),
  LEAST = 8, // so many of the 160 are left out at either end when it says what most say
  MOST = N - 1 - LEAST;

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is still, and nothing moves for READ seconds from then on. */
const READ = 1.45,
  after = (t, more = 0) => +(t + READ + more).toFixed(2);
const SAID = 2.4, // One forecast says 62%. Until then it rains on the one window
  MORE = after(SAID, -0.05), // it rains on
  UP = MORE + 2.6, // the camera goes back
  GUESS = UP + 1.7, // Here are 160 forecasters ...
  LAY = after(GUESS, 0.6), // the 60 days are laid down
  SAME = LAY + 2.15, // Each learns from the same 60 days.
  LEARN = after(SAME), // their weather changes
  KNOW = LEARN + 3.3, // Now they are much closer ...
  DOWN = after(KNOW), // the camera goes down to a few of them
  MORNING = DOWN + 1.5, // it clears
  DRY = MORNING + 2.75, // Next morning, it stays dry.
  WRONG = after(DRY, -0.05), // Was the forecast wrong? You cannot tell from one day.
  OVER = after(WRONG, 0.35), // the camera goes over to the empty table
  COUNT = OVER + 1.6, // the 45 days are laid out
  THEM = COUNT + 2.1, // On 45 days it said 60 to 70%.
  SPLIT = after(THEM), // a hand puts the dry ones aside
  WET = SPLIT + 3.45, // On 28 of them, it rained. That is 62 in 100.
  END = +after(WET, 0.2).toFixed(1),
  RISE = 0.8, // the sentence to keep goes up first; then the camera goes over to the reader's days
  THERE = 2.5,
  GIVE = 2.8; // and then they are the reader's: so long after the end, in the hand's time
export const T = { SAID, MORE, UP, GUESS, LAY, SAME, LEARN, KNOW, DOWN, MORNING, DRY, WRONG, OVER, COUNT, THEM, SPLIT, WET, END };
const calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') ?? {};
/** Words come and go in a quarter of a second. */
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.25, z === Infinity ? 1 : (z - t) / 0.25));

/* ---------- the weather of a window ---------- */
/** How wet the glass is for a chance of rain: not at all up to 50%, then in three steps. */
export const level = (p) => (p <= 0.5 ? 0 : p < 0.65 ? 1 : p < 0.82 ? 2 : 3);
/** How dark the sky is: clear up to 25%, all clouds from 60% on. */
const gloom = (p) => clamp((p - 0.25) / 0.35);
/** Light comes and goes slowly at first and at last, as clouds do. */
const light = (t, a, long) => ((u) => u * u * (3 - 2 * u))(clamp((t - a) / long));
const TAKES = 9, // so many stories of a small pane, each also seen in a mirror
  NEAR = 3, // and of one that is seen from near, with finer drops
  SMALL = { size: [0.7, 2.3], many: 44, hold: 2.05 },
  FINE = { size: [0.3, 1.5], many: 190, hold: 1.75 };
const takes = {};
const small = (i) => (takes[i] ??= take(40 + i, SMALL)),
  fine = (i) => (takes['f' + i] ??= take(70 + i, FINE));
/** Works all of them out, one after the other, with a pause for the page after each. */
export async function prepare(pause = () => new Promise((then) => setTimeout(then))) {
  const all = [hero, ...Array.from({ length: TAKES }, (_, i) => () => small(i)), ...Array.from({ length: NEAR }, (_, i) => () => fine(i))];
  for (const make of all) {
    make();
    await pause();
  }
}
/** The one window: it has rained for a while; it rains until the first words, once more after them, a little when it learns; and in the morning it dries. at: when
 * each of them ends on its own clock. */
const BEFORE = 6,
  SHOWERS = [[2.25, 1.55, 1.3], [2.5, 1.75, 1.3], [1.5, 0.9, 0.6]];
function hero() {
  if (takes.hero) return takes.hero;
  const p = new Pane(14, { size: [0.3, 1.6], many: 62, hold: 1.62 }),
    at = [];
  p.shower(BEFORE, BEFORE - 1);
  at.push(p.t);
  for (const s of SHOWERS) {
    p.shower(...s);
    at.push(p.t);
  }
  p.drain(1.1);
  p.dries(1.4);
  at.push(p.t);
  return (takes.hero = Object.assign(p.told(), { at }));
}
/** The clock of the one window at time t of the film. */
function heroTime(t) {
  const { at } = hero(),
    go = (k, a) => mix(at[k], at[k + 1], clamp((t - a) / (at[k + 1] - at[k])));
  return t < MORE ? go(0, 0) : t < LEARN ? go(1, MORE) : t < MORNING ? go(2, LEARN + 0.35) : go(3, MORNING);
}
/** Where a pane is `t` seconds after it began to go along the pieces of a way. */
function along(at, pieces, t) {
  for (const { on, a, b: z } of pieces) {
    if (t < z - a) return t <= 0 ? at : { on, u: a + t };
    t -= z - a;
    at = { on, u: z };
  }
  return at;
}

/* ---------- the reader's own days ---------- */
/** What the 160 learn from a row of days, the oldest first: was it wet on the day before, and on the day before that. The algorithm
 * of the paper from the same start as in the film, in fewer and larger steps to the same place. */
export function learned(wet, steps = 160, rho = 0.1) {
  const at = (i) => [wet[i - 1] ? 1 : -1, wet[i - 2] ? 1 : -1, 1],
    days = wet.map((_, i) => i).slice(2),
    l = new Belief(days.map(at), days.map((i) => +wet[i]), 1, [0, 0, 0], 1);
  while (l.t < steps) l.step(rho);
  return { l, next: at(wet.length) };
}
const Z = normals(N),
  /** What each of the 160 says about a day x. */
  say = ([m0, m1, m2, ...C], x) => Z.map((z) => chance([m0 + C[0] * z[0], m1 + C[1] * z[0] + C[2] * z[1], m2 + C[3] * z[0] + C[4] * z[1] + C[5] * z[2]], x));
/** The forecast for the day after the last one: what each of the 160 says, the surest rain first, their middle, and what most say. */
export function tomorrow(wet, ...o) {
  const { l, next } = learned(wet, ...o);
  return summed(say([...l.m, ...l.C], next));
}
function summed(all) {
  const p = [...all].sort((x, y) => y - x);
  return { p, middle: p.reduce((s, v) => s + v, 0) / N, from: p[MOST], to: p[LEAST] };
}
/** Why it says so: the same row, had only the last day been the other way round. */
export const instead = (wet) => tomorrow([...wet.slice(0, -1), +!wet.at(-1)]).middle;
/** The mornings that stand there before the reader has touched them: an example. */
export const EXAMPLE = [0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 0];

export class Rain {
  /** weather: weather.json; learned: forecast.json; now: the day of the reader */
  constructor(weather, learned, now = new Date()) {
    this.W = weather;
    this.L = learned;
    this.zero = Date.parse(weather.from);
    this.first = Math.round((Date.UTC(2015, 0, 1) - this.zero) / 864e5);
    const p = (this.known = this.rain(ONE)),
      { middle } = (this.now = summed(p));
    this.guess = this.rain(ONE, learned.grow[0]);
    this.hero = p.findIndex((v) => pc(v) === 62);
    // they lie as they come
    const mixed = Array.from({ length: N }, (_, i) => i).sort((i, j) => luck(i, 7) - luck(j, 7));
    this.mixed = [];
    mixed.forEach((i, k) => (this.mixed[i] = k));
    // the days on which the middle of the 160 was 60 to 70%
    this.like = Array.from({ length: 365 }, (_, d) => d).filter((d) => {
      const m = summed(this.rain(d)).middle;
      return m >= 0.6 && m < 0.7;
    });
    this.wet = this.like.filter((d) => this.rained(d));
    this.dry = this.like.filter((d) => !this.rained(d));
    const M = this.like.length;
    // windows: the 160, and on the reader's part of the table 14 mornings and 160 small ones; prints: the 45 days and the 60 days
    this.all = 2 * N + OWN;
    this.cards = new Cards(this.all + M + DAYS);
    this.panes = new Float32Array(EACH * (N + OWN));
    this.drops = new Float32Array(DROP * 4000);
    this.found = new Float32Array((KEYS + 1) * 1200);
    // a print for each of the 60 days, of the same weather
    const roll = dice(5);
    this.band = Array.from({ length: DAYS }, (_, k) => {
      const list = this.rained(ONE - DAYS + k) ? this.wet : this.dry;
      return this.like.indexOf(list[Math.floor(roll() * list.length)]);
    });
    this.start(now);
    this.length = END;
    this.chapters = [
      { name: 'One forecast', at: 0, still: MORE - 0.05 },
      { name: '160 forecasters', at: UP, still: DOWN - 0.05 },
      { name: 'The next morning', at: DOWN, still: WRONG - 0.4 },
      { name: '45 such days', at: OVER, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [SAID, MORE + 0.4, `A forecast says ${b('62%')} chance of rain.`],
      [GUESS, LAY + 0.4, `Here are ${b(N)} forecasters, all beginners.<br>At first they only guess.`],
      [SAME, LEARN + 0.6, `They all learn from the same ${b(DAYS)} days.`],
      [KNOW, DOWN + 0.5, `Now they agree much better, around ${b(pc(middle) + '%')}.`],
      [DRY, WRONG, this.rained(ONE) ? 'The next morning it rains.' : 'The next morning it stays dry.'],
      [WRONG, OVER + 0.5, 'Was the forecast wrong?<br>You cannot tell from one day.'],
      [THEM, SPLIT + 0.5, `On ${b(M)} days it said 60 to 70%.`],
      [WET, END, `It rained on ${b(this.wet.length)} of them.<br>That is ${b(Math.round((100 * this.wet.length) / M))} in 100.`],
    ];
    this.frame(1440, 900);
  }
  /* ---------- the forecasts ---------- */
  /** Two things of a day that anybody knows: did it rain, and how warm was it. */
  facts(t) {
    return [+this.W.wet[t] ? 1 : -1, (this.W.warm[t] - 16) / 7, 1];
  }
  /** The chance of rain on a day of 2015 that each of the 160 gives; learned: nine numbers, middle and spread. */
  rain(day, learned = this.L.year[day]) {
    return say(learned, this.facts(this.first + day - 1));
  }
  yes(day) {
    return this.rain(day).filter((v) => v > 0.5).length;
  }
  rained(day) {
    return +this.W.wet[this.first + day];
  }
  date(day) {
    const d = new Date(this.zero + (this.first + day) * 864e5);
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      flat = !tall && free[2] / free[3] > 2.2, // a low window
      see = (zoom) => [w / zoom, h / zoom];
    this.cols = tall ? 10 : 16;
    this.rows = N / this.cols;
    this.w = this.cols * CW - 8;
    this.h = this.rows * CH - 8;
    const { cols, rows } = this;
    // the one window lies near the middle; its neighbour changes places with it
    const at = tall ? 74 : 72,
      was = this.mixed.indexOf(at),
      own = this.mixed[this.hero];
    this.mixed[was] = own;
    this.mixed[this.hero] = at;
    this.slots = this.mixed.map((k) => [((k % cols) + 0.5 - cols / 2) * CW, (Math.floor(k / cols) + 0.5 - rows / 2) * CH]);
    const [x, y] = this.slots[this.hero];
    this.near = this.slots.map(([a, c], i) => i !== this.hero && Math.abs(a - x) < (tall ? 1.6 : 2.6) * CW && Math.abs(c - y) < (tall ? 2.6 : 1.6) * CH);
    /* the 60 days: small prints in rows between the sheet and the edge of the table where the reader sits */
    const bc = tall ? 15 : 30,
      cell = (this.w + 8) / bc,
      s = (cell - 4) / PANE.w,
      deep = cell * 0.79;
    this.strip = Array.from({ length: DAYS }, (_, k) => ({
      x: ((k % bc) + 0.5 - bc / 2) * cell + 1.2 * (luck(k, 3) - 0.5),
      y: this.h / 2 + 30 + (Math.floor(k / bc) + 0.5) * deep + 1.2 * (luck(k, 5) - 0.5),
      s, spin: 0.03 * (luck(k, 7) - 0.5),
    }));
    const foot = this.h / 2 + 30 + (DAYS / bc) * deep,
      all = { x: 0, y: (foot - this.h / 2) / 2, zoom: fill(free, this.w, this.h / 2 + foot), blur: 0 };

    /* the 45 days: they lie in lines, as the year runs; then the dry ones go over to lines of their own, and the wet ones close up */
    const M = this.like.length,
      R = tall ? 6 : flat ? 6 : 7, // so many in a line: a column, or a row on a phone
      long = tall ? CH + 2 : CW,
      wide = tall ? CW : CH + 2,
      L = Math.ceil(M / R),
      Lw = Math.ceil(this.wet.length / R),
      Ld = Math.ceil(this.dry.length / R),
      GAP = tall ? 60 : 44,
      total = (L + Ld) * long + GAP,
      place = (line, k, more = 0) => ((u, v) => (tall ? [v, u] : [u, v]))((line + 0.5) * long + more - total / 2, (k + 0.5 - R / 2) * wide),
      view = fill(free, tall ? R * wide : total, tall ? total + 60 : R * wide + 74);
    this.away = tall ? [0, foot + see(view)[1] / 2 + 80] : [this.w / 2 + see(view)[0] / 2 + 60, 0];
    const off = (p, j) => [p[0] + this.away[0] + 3 * (luck(j, 3) - 0.5), p[1] + this.away[1] + 3 * (luck(j, 5) - 0.5)];
    this.days1 = this.like.map((_, j) => off(place(Math.floor(j / R), j % R), j));
    this.lay({ R, L, Lw, place, off, GAP, edge: (h - 100 - free[1] - free[3] / 2) / view, wide: Math.min(0.32 * w / view, 420) });
    const top = this.away[1] - (tall ? total / 2 : (R * wide) / 2),
      left = (line, more) => place(line, 0, more)[0] + this.away[0] - PANE.w / 2 + 2;
    this.sides = [
      { n: this.wet.length, s: 'rain', x: left(0, 0), y: tall ? top - 9 : top - 14 },
      { n: this.dry.length, s: 'dry', x: left(L, GAP), y: tall ? top + L * long + GAP - 9 : top - 14 },
    ];
    this.big = tall ? 26 : 25;

    /* your turn: the 14 mornings, the chance for tomorrow, and what each of the 160 says, small */
    const sc = (this.small = tall ? 0.436 : flat ? 0.5 : 0.62),
      sCols = tall ? 16 : flat ? 20 : 16,
      sRows = N / sCols,
      wideY = tall ? 7 * CW : OWN * CW,
      sw = sCols * CW * sc,
      sh = sRows * CH * sc,
      row = tall ? 116 : 100, // a window and its day
      strip = tall ? 2 * row : row,
      head = tall ? 180 : 34,
      H = strip + head + sh,
      { two, less } = turnPart(w, h),
      zoom = settle(turnPart(w, h), free, wideY, H).zoom,
      // it lies further down on the table, where it is not seen from the 45 days
      mid = [this.away[0], this.away[1] + see(view)[1] / 2 + see(zoom)[1] / 2 + 60],
      turn = settle(turnPart(w, h), free, wideY, H, { x: mid[0], y: mid[1] }),
      top_ = mid[1] - H / 2;
    this.yours = { wide: wideY, x: mid[0], sc, sw, sh, y0: top_ + strip + head, H };
    this.type = { two: two / zoom, less: less / zoom };
    this.mornings = Array.from({ length: OWN }, (_, k) => (tall ? [mid[0] + ((k % 7) - 3) * CW, top_ + 33 + Math.floor(k / 7) * row] : [mid[0] + (k - (OWN - 1) / 2) * CW, top_ + 33]));
    this.minis = Array.from({ length: N }, (_, k) => [mid[0] + wideY / 2 - sw + (Math.floor(k / sRows) + 0.5) * CW * sc, this.yours.y0 + ((k % sRows) + 0.5) * CH * sc]);

    /* the camera: close to the one window; back over all; down to a few; over to the 45 days */
    const one = { x, y, zoom: tall ? fill(free, 92, 80) : fill(free, 108, 73), pitch: 15, yaw: -5, blur: 26, focus: [x, y, 0] },
      few = { x: x + (tall ? 0 : 0), y, zoom: tall ? fill(free, 1.45 * CW, 2.4 * CH) : fill(free, 2.35 * CW, 1.5 * CH), pitch: 16, yaw: 5, blur: 26, focus: [x, y, 0] },
      over = { x: this.away[0], y: this.away[1] + (tall ? 4 : 8), zoom: view, blur: 0 };
    this.shots = [[0, one], [UP, one], [UP + 1.7, all], [DOWN, all], [DOWN + 1.5, few], [OVER, few], [OVER + 1.6, over]];
    this.look = [[0, over], [RISE, over], [THERE, turn]];
    return free;
  }
  /** How the prints come and go: the 60 days from the left to the right, a few at a time, from a hand that goes along; the 45 days from two hands; and then
   * which goes where when the dry ones are put aside. */
  lay({ R, L, Lw, place, off, GAP, edge, wide }) {
    const roll = dice(12);
    let at = 0.05,
      k = 0;
    this.laid = [];
    while (k < DAYS) {
      const some = Math.min(DAYS - k, Math.round(roll.between(4, 7.4))),
        mid = this.strip[k + (some >> 1)],
        hand = [mid.x * 0.86 + roll.between(-30, 30), this.strip[DAYS - 1].y + roll.between(330, 380)];
      for (let j = 0; j < some; j++, k++) {
        const { x, y } = this.strip[k],
          move = dealt([x - hand[0], y - hand[1]], Math.floor(roll() * 3)),
          start = at + roll.between(0, 0.08);
        this.laid[k] = { start, move, lift: 0.8 * (j + 1) };
      }
      at += roll.between(0.1, 0.17);
    }
    const [ax, ay] = this.away;
    this.dealt = layOut(this.days1, { hands: [[ax + wide, ay + edge + 120], [ax - wide, ay + edge + 120]], every: 0.2, size: 8, seed: 9, start: 0.05 });
    /* the dry ones first, from the right to the left as they lie, one hand after the other; meanwhile the wet ones that lie far out fill the holes */
    const isWet = this.like.map((d) => this.rained(d)),
      line = (j) => Math.floor(j / R),
      to = [...this.days1],
      moves = [],
      dry = [...isWet.keys()].filter((j) => !isWet[j]).reverse(),
      holes = [...isWet.keys()].filter((j) => !isWet[j] && line(j) < Lw),
      out = [...isWet.keys()].filter((j) => isWet[j] && line(j) >= Lw);
    holes.length = out.length; // the last places stay empty
    dry.forEach((j, n) => {
      to[j] = off(place(L + Math.floor(n / R), n % R, GAP), j + 60);
      moves.push([j, 0.1 + 0.105 * n + 0.05 * (n % 2) * roll()]);
    });
    const from = 0.1 + 0.105 * dry.length;
    out.forEach((j, n) => {
      const h = holes.sort((a, c) => Math.hypot(this.days1[a][0] - this.days1[j][0], this.days1[a][1] - this.days1[j][1]) - Math.hypot(this.days1[c][0] - this.days1[j][0], this.days1[c][1] - this.days1[j][1])).shift();
      to[j] = off(this.days1[h].map((v, q) => v - this.away[q]), j + 90);
      moves.push([j, from - 0.1 + 0.11 * n + 0.04 * roll()]);
    });
    this.days2 = to;
    this.sorted = [];
    for (const [j, start] of moves) {
      const [x0, y0] = this.days1[j];
      this.sorted[j] = { start, ...pushed({ to: [to[j][0] - x0, to[j][1] - y0], turn: roll.between(-0.03, 0.03) }) };
    }
  }
  /** The weather of window i of the 160 at time t: { p, dark, take, at }. */
  weather(i, t) {
    const one = i === this.hero,
      own = one ? null : this.near[i] ? fine(i % NEAR) : small(i % TAKES),
      g = this.guess[i],
      k = this.known[i],
      learns = LEARN + (one ? 0.35 : 0.1 + 0.95 * luck(i, 1)),
      clears = MORNING + (one ? 0 : 0.05 + 0.45 * luck(i, 2)),
      dry = 0.1,
      is = +this.rained(ONE);
    let p = t < learns ? g : k,
      dark = mix(gloom(g), gloom(k), light(t, learns - 0.1, 1.1));
    if (one && t < LEARN) {
      // the sky changes only once the camera has left: from there it is the guess of a beginner, one of 160
      p = t < UP + 0.1 ? k : g;
      dark = mix(gloom(k), gloom(g), light(t, UP + 0.1, 0.9));
    }
    if (t >= clears && !is) {
      p = dry;
      dark = mix(dark, 0, light(t, clears + 0.75, 1.5));
    }
    if (one) return { p, dark, story: hero(), u: heroTime(t) };
    const from = { on: 0, u: own.wet.R[level(g)] },
      way1 = way(own, from, level(k));
    let at = along(from, way1, t - learns);
    if (t >= clears && !is) at = along(at, way(own, at, 0), t - clears);
    return { p, dark, story: storyOf(own, at.on), u: at.u };
  }
  /** Puts a window with its drops into the picture. */
  window(i, x, y, z, s, id, { p, dark, story, u }) {
    const { cards, panes, found } = this,
      mirror = luck(id, 8) < 0.5 ? -1 : 1;
    cards.set(i, { x, y, z, w: PANE.w * s, h: PANE.h * s, ink: 1, alpha: 1 });
    panes.set([x, y, z, p, id + 1, dark, 1, s], EACH * this.n++);
    if (!u) return;
    const n = dropsAt(story, u, found);
    if ((this.m + n) * DROP > this.drops.length) {
      const more = new Float32Array(2 * this.drops.length + n * DROP);
      more.set(this.drops);
      this.drops = more;
    }
    const D = this.drops;
    for (let k = 0; k < n; k++) {
      const a = k * (KEYS + 1),
        o = this.m++ * DROP;
      D[o] = x + s * mirror * found[a];
      D[o + 1] = y + s * found[a + 1];
      D[o + 2] = z;
      D[o + 3] = s;
      D[o + 4] = found[a + 2];
      D[o + 5] = found[a + 3];
      D[o + 6] = mirror * found[a + 4];
      D[o + 7] = found[a + 5];
      D[o + 8] = found[a + 6];
      D[o + 9] = id + 1;
      D[o + 10] = p;
      D[o + 11] = dark;
      D[o + 12] = x;
      D[o + 13] = y;
      D[o + 14] = 1;
    }
  }
  /** What is printed of day j of the 45: one window and its drops, for windows.mjs. */
  print(j) {
    const rains = this.rained(this.like[j]),
      own = small(j % TAKES);
    this.n = this.m = 0;
    this.window(0, 0, 0, 0, 1, 200 + j, { p: rains ? 0.93 : 0.1, dark: rains, story: own.wet, u: rains ? own.wet.R[2 + (j % 2)] : 0 });
    return this.drawn();
  }
  drawn() {
    const { n, m } = this;
    return { n, data: this.panes.subarray(0, EACH * n), drops: { n: m, data: this.drops.subarray(0, DROP * m) } };
  }
  at(t) {
    const { cards, like } = this,
      yours = t >= END,
      gone = t >= OVER + 1.6; // the 160 are out of sight
    this.n = this.m = 0;
    for (let i = 0; i < N; i++) {
      if (gone) cards.set(i, { alpha: 0 });
      else this.window(i, ...this.slots[i], 0, 1, i, this.weather(i, t));
    }
    for (let k = 0; k < N + OWN; k++) {
      if (!yours) {
        cards.set(N + k, { alpha: 0 });
        continue;
      }
      const o = this.hand.panes[k],
        own = small(k % TAKES),
        mini = k >= OWN;
      this.window(N + k, ...(mini ? this.minis[k - OWN] : this.mornings[k]), mini ? 0 : Math.max(0, this.hand.up[k][0]), mini ? this.small : 1, 300 + k, { p: o.p, dark: o.dark, story: storyOf(own, o.at.on), u: o.at.u });
    }
    /* the days */
    like.forEach((d, j) => {
      const i = this.all + j,
        lies = this.dealt[j],
        spin = 0.04 * (luck(j, 7) - 0.5);
      if (t < COUNT + lies.start) return cards.set(i, { alpha: 0 });
      const o = lies.at(t - COUNT),
        go = this.sorted[j],
        s = t - SPLIT - (go?.start ?? 0);
      if (go && s > 0) {
        const m = go.at(s);
        Object.assign(o, { x: this.days1[j][0] + m.x, y: this.days1[j][1] + m.y, spin: o.spin + m.spin, z: s < go.T ? 1 + 0.02 * j : 0 });
      }
      o.spin += spin;
      cards.set(i, { ...o, w: PANE.w, h: PANE.h, front: picture(0, j), ink: 1, alpha: 1 });
    });
    this.strip.forEach(({ x, y, s, spin }, k) => {
      const i = this.all + like.length + k,
        { start, move, lift } = this.laid[k],
        u = t - LAY - start;
      if (u < 0 || gone) return cards.set(i, { alpha: 0 });
      const o = move.at(u);
      cards.set(i, { ...o, x: o.x + x, y: o.y + y, z: o.z * s + (u < move.T ? lift * clamp(Math.hypot(o.x, o.y) / 130) : 0), spin: o.spin + spin, w: PANE.w * s, h: PANE.h * s, front: picture(0, this.band[k]), ink: 1, alpha: 1 });
    });
    const since = this.hand.time;
    return {
      cam: yours ? shot(this.look, since) : shot(this.shots, t), cards, floor: 1, words: this.words(t), windows: this.drawn(), white: this.white(t), live: yours && since < GIVE,
      say: yours ? { text: this.told(), alpha: word(since, THERE) * this.hand.word, key: this.aloud(), loud: this.aloud() } : saying(this.lines, t),
    };
  }
  /** White at the upper edge, where the name stands, and under the scene; more of it where a sentence of two lines comes over windows. */
  white(t) {
    const { tall } = this,
      foot = tall ? 142 : 132;
    if (t >= END) return [{ bottom: mix(foot, tall ? 218 : 160, light(this.hand.time, RISE, 0.7)), soft: 14 }, { top: tall ? 84 : 48, soft: 12 }];
    const two = light(t, DOWN + 0.5, 0.8) * (1 - light(t, OVER + 0.6, 0.6));
    return [{ bottom: foot + 46 * two, soft: 34 - 14 * two }, { top: tall ? 64 : 56, soft: 20 }];
  }
  words(t) {
    const out = [];
    if (t >= WET) for (const s of this.sides) out.push({ s: `${s.n} days: ${s.s}`, x: s.x, y: s.y, size: this.big, alpha: word(t, WET) });
    if (t >= END) this.labels(out, word(this.hand.time, THERE), this.hand.middle);
    return out;
  }
  labels(out, alpha, middle) {
    const { tall, yours: Y, hand } = this,
      { two, less } = this.type,
      left = Y.x - Y.wide / 2;
    this.mornings.forEach(([x, y], k) => {
      const d = this.day(k - OWN + 1);
      out.push({ s: k === OWN - 1 ? 'today' : `${WEEK[d.getDay()].slice(0, 3)} ${d.getDate()}`, x, y: y + 38 + less, size: less, align: 0.5, alpha, colour: this.keys && k === hand.pick ? 'blue' : 'ink2' });
    });
    // the number, and what it says; nothing of the days is sent or kept, and that is said until the first one is tapped
    const [x, y] = tall ? [left + 262, Y.y0 - 124] : [left + 4, Y.y0 + 0.5 * Y.sh + 28 + two];
    out.push(
      { s: `${pc(middle)}%`, x: left - (tall ? 3 : 0), y: tall ? Y.y0 - 62 : Y.y0 + 0.5 * Y.sh + 10, size: tall ? 118 : 150, alpha },
      { s: 'rain tomorrow', x, y, size: two, alpha },
      { s: this.why(), x, y: y + 1.6 * two, size: less, colour: 'ink2', alpha: alpha * hand.word },
    );
    if (!this.touched) out.push({ s: 'This stays on your device.', x, y: y + 1.6 * two + 1.5 * less, size: less, colour: 'ink2', alpha });
  }

  /* ---------- your turn: the reader's own days ---------- */
  /** now: the day of the reader; the row of mornings ends with it. */
  start(now = this.date0) {
    this.date0 = now;
    const f = (this.example ??= { ...tomorrow(EXAMPLE), instead: instead(EXAMPLE) }),
      rests = (p, k) => ({ p, dark: gloom(p), at: { on: 0, u: small(k % TAKES).wet.R[level(p)] }, way: [], wait: 0, to: p });
    // panes: the 14 mornings, then the 160; up: how high a tapped one is just now, and how fast
    this.hand = { wet: [...EXAMPLE], up: EXAMPLE.map(() => [0, 0]), f, told: f, middle: f.middle, word: 1, pick: OWN - 1, time: 0, panes: [...EXAMPLE.map((v) => (v ? 0.93 : 0.1)), ...f.p].map(rests) };
    this.touched = this.keys = false;
  }
  day(k) {
    const d = this.date0;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 12);
  }
  told() {
    if (this.hand.told === this.example) return 'Tap the mornings when it rained. See what it means for tomorrow.';
    const n = pc(this.hand.told.middle);
    return `Tomorrow: ${b(n + '%')} chance of rain. On 100 days like this, it rains on about ${b(n)}.`;
  }
  /** What the last day did: the forecast had it been the other way round. */
  why() {
    return `If ${this.hand.told.today ? 'today had been dry' : 'it had rained today'}: ${pc(this.hand.told.instead)}%.`;
  }
  /** Rain or none on morning k: there the weather changes at once. Everybody learns anew, and their windows follow, each in its time. */
  set(k) {
    const h = this.hand;
    h.wet[k] = +!h.wet[k];
    h.up[k][1] = 95; // the tap shakes it
    h.f = { ...tomorrow(h.wet), instead: instead(h.wet), today: h.wet[OWN - 1] };
    this.touched = true;
    this.turn(k, h.wet[k] ? 0.93 : 0.1, 0);
    h.f.p.forEach((p, i) => this.turn(OWN + i, p, 0.3 + 0.5 * luck(i, 2)));
  }
  turn(i, p, wait) {
    Object.assign(this.hand.panes[i], { to: p, wait });
  }
  /** One pane goes on for dt seconds. True while it changes. */
  goes(o, k, dt) {
    const own = small(k % TAKES);
    if (o.p !== o.to) {
      if ((o.wait -= dt) > 0) return true;
      // a piece that has begun is played to its end, then comes the new way
      const now = o.way[0],
        then = now ? { on: now.on, u: now.b } : o.at;
      o.p = o.to;
      o.way = [...(now ? [now] : []), ...way(own, then, level(o.p))];
      if (now) now.a = o.at.u;
    }
    let live = false;
    const dark = gloom(o.p);
    if (o.dark !== dark) {
      // the light goes after the drops when it clears
      o.dark = dark > o.dark ? Math.min(dark, o.dark + 1.6 * dt) : Math.max(dark, o.dark - (o.way.length ? 0.45 : 1.2) * dt);
      live = true;
    }
    for (let left = dt; o.way.length && left > 0; ) {
      const [q] = o.way,
        on = o.at.on === q.on && o.at.u >= q.a ? o.at.u : q.a,
        go = Math.min(left, q.b - on);
      live = true;
      left -= go;
      o.at = { on: q.on, u: on + go };
      if (on + go < q.b - 1e-9) break;
      o.at.u = q.b;
      o.way.shift();
    }
    return live;
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (h.time) this.start();
      return false;
    }
    let live = h.time < GIVE;
    if (live) h.time = calm.matches ? GIVE : Math.min(GIVE, h.time + dt);
    let turning = false;
    h.panes.forEach((o, k) => (turning = this.goes(o, k, calm.matches ? 99 : dt) || turning));
    h.up = h.up.map((v) => {
      if (!v[0] && !v[1]) return v;
      live = true;
      const n = calm.matches ? [0, 0] : spring(v, 0, dt, 3.2, 0.5);
      return Math.abs(n[0]) < 0.02 && Math.abs(n[1]) < 0.6 ? [0, 0] : n;
    });
    // the number is what the 160 say just now; the sentence comes once most have changed: the last panes may still dry meanwhile
    const said = h.panes.slice(OWN).reduce((s, o) => s + o.p, 0) / N,
      busy = turning && h.panes.filter((o) => o.p !== o.to).length > N / 10;
    h.middle = said;
    const goal = busy || h.told !== h.f ? 0 : 1;
    if (!busy && h.word === 0) h.told = h.f;
    if (h.word !== goal || h.told !== h.f) {
      h.word = calm.matches ? goal : clamp(h.word + (goal ? 4 : -5) * dt);
      live = true;
    }
    return live || turning;
  }
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    return this.mornings.findIndex(([a, c]) => Math.abs(x - a) < CW / 2 && y - c > -42 && y - c < 80);
  }
  hover(e, lens, t) {
    if (!this.here(t)) return '';
    return this.find(e, lens) >= 0 ? 'pointer' : '';
  }
  down(e, lens, t) {
    const k = this.here(t) ? this.find(e, lens) : -1;
    if (k < 0) return false;
    this.keys = false;
    this.set((this.hand.pick = k));
    return true;
  }
  /** The reader's days have come. */
  here(t) {
    return t >= END && this.hand.time >= GIVE;
  }
  tap(e, lens, t) {
    return t >= END;
  }
  key(e, t) {
    const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (t < END || !d) return false;
    const h = this.hand;
    h.pick = (h.pick + d + OWN) % OWN;
    this.keys = true;
    return true;
  }
  /** The morning that the keys have chosen changes. */
  go() {
    this.keys = true;
    this.set(this.hand.pick);
  }
  /** What is read aloud: with the keys also which morning is chosen. */
  aloud() {
    return ((this.keys ? this.name(this.hand.pick) + ' ' : '') + this.told() + (this.hand.told !== this.example ? ' ' + this.why() : '')).replace(/<\/?b>/g, '');
  }
  name(k) {
    const d = this.day(k - OWN + 1);
    return `${WEEK[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}: ${this.hand.wet[k] ? 'rain' : 'dry'}.`;
  }
  /** The card of the home sheet turns into the first window. */
  get door() {
    const [x, y] = this.slots[this.hero];
    return { x, y, w: PANE.w };
  }
}
