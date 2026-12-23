/* Do all these clocks agree? A watch goes round the world and is wrong when it is back; then the watches of all 160 round trips; the
 * clocks turn until the notes fit as well as they can, and what still does not fit is one number; and in the end two old notes are
 * corrected. A pure function of time. Every trip begins now, by the clock of Basel. Flying takes no time here.
 * The globe is heavy: a hand pushes it, and friction stops it. The watch stays with us, and the cities come to it. */
import { Cards, clamp, mix, picture } from './stage.mjs';
import { chance, glide, part, saying, shot } from './film.mjs';
import { Dials, between, height, turned } from './globe.mjs';
import { BLUE, Hour, PALE, RED, Round, white } from './round.mjs';
import { coast, crown, dice, dolly, reach, shove, spring, swing } from './nature.mjs';
import { sink } from './turn.mjs';
import { eight, fitted, hours, least, time, tripsOf } from './clocks.mjs';

const b = (s) => `<b>${s}</b>`,
  CW = 48, // a place in the sheet
  CH = 62,
  NEAR = 17, // the radius of the watch that we go with
  CLOCK = 13.5, // and of the clock of a city
  BESIDE = NEAR + CLOCK + 5,
  LEGS = [[3.85, 5.35], [8.07, 9.32], [9.75, 11.1], [11.95, 13.25]], // the globe is pushed four times; a city comes to the watch each time
  SET = [7.45, 9.42, 11.22, 13.38], // the watch is set, as the note says
  RED_ = 15.55, // it is turned over: so much is it wrong
  PULL = 17.6, // the camera goes back
  WIDE = 19.3,
  THREADS = 19.35, // the other threads are pulled
  LAND = 20.5, // the watches of all the trips are put down
  ASK = 24.85, // the clocks of the cities are set until the notes fit best
  KNOWS = 26.15, // what still does not fit
  FIX = [[29.7, 30.15], [32.45, 32.85]], // the two old notes: the hand pulls at the thread, and lets go
  END = 36.6,
  MID = [30, 16], // what the globe has on top in the end: both old threads are seen
  OLD = [0.4, 0.5], // and where on them their tags hang
  NEARBY = 19, // so many degrees before the city its tag hangs
  HINT = 2.4; // in your turn the red thread is pulled once
export const T = { LEGS, SET, RED: RED_, PULL, WIDE, THREADS, LAND, ASK, KNOWS, FIX, END };
export const number = (v) => (v < 5e-10 ? '0' : v < 0.0005 ? 'under 0.001' : v.toFixed(3));
const said = (h) => `${h < 0 ? '−' : '+'}${Math.abs(h) % 1 ? Math.floor(Math.abs(h)) + '½' : Math.abs(h)} h`;

/** A heavy thing that is pushed at a and stands still at z: how much of its way it has come. */
const PUSH = shove({ to: [1000, 0], push: 2.2 }),
  rolls = (t, a, z) => PUSH.at(part(t, a, z) * PUSH.T).done;
const TIGHT = swing({ swings: 4.2, loss: 0.3 }), // a thread that is pulled tight
  HANG = swing({ swings: 2.4, loss: 0.62 }), // a tag that swings out
  CLOCKS = swing({ swings: 5, loss: 0.55 }); // the hands of a clock that a finger sets
/** A watch is set from e0 hours wrong to e1, notch by notch, and turned over when that makes it right or wrong. at(t): how wrong it shows,
 * how far it is turned over (0: the dark side is up, 1: the light one). */
function anew(e0, e1) {
  const turns = !e0 !== !e1,
    run = crown(e1 - e0, 0.07),
    first = turns && e1 ? 0.26 : 0, // it is first turned to its light side, or last to its dark one
    over = turns ? (e1 ? 0 : run.T * 0.8) : 0;
  return {
    T: turns ? (e1 ? first + run.T : over + 0.34) : run.T,
    at(t) {
      const u = turns ? part(t, over, over + 0.34) ** 1.5 : 1;
      return { e: e0 + run.at(t - first), side: e1 ? u : turns ? 1 - u : 0 };
    },
  };
}

export class Trips extends Round {
  /** start: what time it is in Basel, in hours */
  constructor(start) {
    const N = super(eight()).N;
    this.trips = tripsOf(N);
    this.n = this.trips.length;
    this.hero = this.trips.findIndex((c) => c.join() === '0,1,3,7');
    this.old = N.links.map((_, k) => k).filter((k) => N.old[k] !== N.right[k]).sort((x, y) => Math.abs(N.old[y] - N.right[y]) - Math.abs(N.old[x] - N.right[x]));
    this.dials = new Dials(N.city.length + this.n);
    this.cards = new Cards(4);
    // the notes in the film: both old, one corrected, both; and how wrong every watch is with them
    const one = [...N.old];
    one[this.old[0]] = N.right[this.old[0]];
    this.stages = [N.old, one, N.right];
    this.errors = this.stages.map((h) => this.trips.map((c) => N.wrong(c, h)));
    this.fits = this.stages.map((h) => fitted(N, h));
    // everything that a tag can say, once in ink and the two old ones in red
    const all = new Set(N.links.flatMap((l, k) => Array.from({ length: 13 }, (_, i) => N.right[k] + i - 6)));
    for (const v of [...all]) all.add(-v);
    this.tags = [...[...all].sort((x, y) => x - y).map((v) => [said(v), false]), ...this.old.map((k) => [said(N.old[k]), true])];
    this.hand = {};
    this.fresh();
    this.length = END;
    this.chapters = [
      { name: 'One round trip', at: 0, still: 17.3 },
      { name: '160 round trips', at: PULL, still: 24.6 },
      { name: 'One number', at: ASK, still: 28.0 },
      { name: 'Your turn', at: END },
    ];
    this.depart(start ?? N.start);
    this.frame(1440, 900);
  }
  /** Your turn as it begins: the notes are right as in the film's last picture, and two of them are about to be old again. */
  fresh() {
    const { N } = this;
    Object.assign(this.hand, { h: [...N.old], q: [...N.right], pick: this.old[0], at: OLD[0], lon: MID[0], lat: MID[1], pull: 0, v: 0, last: undefined, time: 0, since: 0, runs: [], held: false, go: null, ready: false });
    this.touched = this.keys = false;
  }
  /** All trips begin at this time. */
  depart(start) {
    const { N } = this;
    N.start = start;
    this.lines = [
      [2.42, 3.85, `You leave Basel at ${b(time(start))}.`],
      [6.04, 7.95, 'In New York, a note says: six hours earlier.'],
      [14.1, 15.55, `Back home, your watch says ${b(time(start + this.errors[0][this.hero]))}.`],
      [16.15, 17.6, `Flying takes no time, so it is still ${b(time(start))}.<br>One note must be out of date.`],
      [23.4, 24.85, `There are ${b(this.n)} round trips.<br>After ${b(this.errors[0].filter(Boolean).length)} of them your watch is wrong.`],
      [26.88, 28.3, 'We set the clocks to fit all notes best.'],
      [28.3, 29.7, 'Now we correct the two old notes.'],
      [35.2, 36.58, 'One number shows how badly the notes disagree.<br>It is 0 only when everything fits.'],
    ];
  }
  /** Where the globe and the sheet lie, for a window of this size, and the shots. */
  frame(w, h) {
    const free = this.lay(w, h, 16 * CW, 10 * CH, 44),
      { tall, sheet } = this,
      { near } = this.lenses(),
      one = near(300, 146, tall ? 16 : 24, tall ? -14 : -6, { pitch: 38, yaw: 0, blur: 34 });
    this.one = one;
    this.shots = [[0, one], [PULL, one], [WIDE, this.end]];
    this.big = this.type * (tall ? 1.5 : 2);
    this.over_ = [sheet[0] + 8 * CW - 2, sheet[1] - 5 * CH - 14]; // where the number ends
    this.put();
    return free;
  }
  col = (k) => k % 16;
  row = (k) => Math.floor(k / 16);
  place(k) {
    return [this.sheet[0] + (this.col(k) - 7.5) * CW, this.sheet[1] + 5 * CH + (this.row(k) - 9.5) * CH];
  }
  /** Who is moved when. The watches come from under the globe, handful after handful, the farthest first; each is pushed and stops by friction. */
  put() {
    const { globe: g, tall } = this,
      roll = dice(23),
      from = tall ? [0, 0.45] : [0.5, 0],
      heaps = new Map();
    for (let k = 0; k < this.n; k++) {
      const key = tall ? Math.floor(this.col(k) / 4) + 4 * Math.floor(this.row(k) / 2) : Math.floor(this.col(k) / 2) + 8 * Math.floor((this.row(k) + 1 - (Math.floor(this.col(k) / 2) % 2)) / 4);
      heaps.set(key, [...(heaps.get(key) ?? []), k]);
    }
    const far = (l) => l.reduce((a, k) => a + (tall ? this.place(k)[1] : this.place(k)[0]), 0) / l.length,
      order = [...heaps.values()].map((l) => [far(l) + roll.between(-60, 60), l]).sort((a, c) => c[0] - a[0]),
      every = 1.7 / order.length;
    this.lands = [];
    order.forEach(([, some], j) => {
      const hand = [g.x + g.r * (from[0] + (tall ? roll.between(-0.4, 0.4) : 0)), g.y + g.r * (from[1] + (tall ? 0 : roll.between(-0.4, 0.4)))];
      const mid = [0, 1].map((i) => some.reduce((a, k) => a + this.place(k)[i], 0) / some.length),
        push = roll.between(1.6, 3.6);
      // in the hand they lie close together
      for (const k of some) {
        const [X, Y] = this.place(k),
          x = hand[0] + 0.5 * (X - mid[0]),
          y = hand[1] + 0.5 * (Y - mid[1]),
          m = shove({ to: [X - x, Y - y], push: push * roll.between(0.85, 1.15), turn: roll.between(-0.4, 0.4), spin: roll.between(-0.035, 0.035) }),
          at = LAND + 0.05 + every * j + roll.between(0, 0.05);
        this.lands[k] = { at, T: at + m.T, spin: m.at(m.T).spin, pose: (t) => ((o) => [x + o.x, y + o.y, o.spin])(m.at(t - at)) };
      }
    });
    // which watches are set anew after each correction, and when: a hand goes from one to the next
    this.anew = FIX.map(([, z], i) => {
      const who = this.walk(this.errors[i], this.errors[i + 1]),
        gap = 1.2 / who.length;
      return new Map(who.map((k, j) => [k, { at: z + 0.2 + gap * j, run: anew(this.errors[i][k], this.errors[i + 1][k]) }]));
    });
  }
  /** The watches that a change concerns, in the order of a hand that always takes the next one near by. */
  walk(was, will) {
    const left = this.trips.map((_, k) => k).filter((k) => was[k] !== will[k]),
      out = [];
    let [x, y] = this.place(144);
    while (left.length) {
      const d = left.map((k) => ((p) => Math.hypot(p[0] - x, p[1] - y) + 26 * chance(k, 3))(this.place(k))),
        [k] = left.splice(d.indexOf(Math.min(...d)), 1);
      [x, y] = this.place(k);
      out.push(k);
    }
    return out;
  }
  /** How watch k lies in the sheet at time t of the film: how wrong it shows, which side is up. */
  shows(k, t) {
    for (const i of [1, 0]) {
      const a = this.anew[i].get(k);
      if (a && t >= a.at) return a.run.at(t - a.at);
    }
    const e = this.errors[0][k];
    return { e, side: +!!e };
  }
  /** The same in your turn. */
  yours(k) {
    const { runs, time } = this.hand,
      r = runs[k];
    if (this.calm) {
      const e = this.N.wrong(this.trips[k], this.hand.h);
      return { e, side: +!!e };
    }
    return r ? r.run.at(time - r.at) : { e: 0, side: 0 };
  }
  /** How many watches lie in the sheet with their light side up. */
  bad(t) {
    return this.trips.filter((_, k) => t >= this.lands[k].at && this.shows(k, t).side > 0.5).length;
  }
  /** Hours of all notes at time t. */
  notes(t) {
    if (t >= END) return this.calm ? this.hand.h : this.hand.q;
    const { old, right } = this.N;
    return old.map((h, k) => {
      const i = this.old.indexOf(k);
      return i < 0 ? h : h + this.notch(i, t);
    });
  }
  /** By how many hours the old note i has been changed at time t: while the thread is pulled, notch by notch. */
  notch(i, t) {
    const k = this.old[i],
      c = crown(this.N.right[k] - this.N.old[k], 0.12);
    return c.at(t - FIX[i][0] - 0.1);
  }
  least(h) {
    const key = h.join();
    return this.seen?.[0] === key ? this.seen[1] : (this.seen = [key, least(this.N, h)])[1];
  }
  /** How the clocks of the cities are set when the notes fit best, and what still does not fit. */
  fit(h) {
    const key = h.join();
    return this.best?.[0] === key ? this.best[1] : (this.best = [key, fitted(this.N, h)])[1];
  }
  /** The clocks of the cities at time t of the film: { turn, rest }, set one after the other. */
  clocks(t) {
    const steps = [ASK, FIX[0][1] + 0.4, FIX[1][1] + 0.4],
      zero = this.N.city.map(() => 0),
      all = [{ turn: zero, rest: this.N.links.map(() => 0) }, ...this.fits],
      turn = zero.map((_, i) => steps.reduce((v, a, j) => v + (all[j + 1].turn[i] - all[j].turn[i]) * CLOCKS.at(t - a - 0.13 * i), 0)),
      rest = this.N.links.map((_, k) => steps.reduce((v, a, j) => mix(v, Math.abs(all[j + 1].rest[k]), part(t, a, a + 1.3)), 0));
    return { turn, rest };
  }
  /** What the globe has on top at time t. */
  middle(t, idle) {
    const { city } = this.N,
      home = [city[0].lon, city[0].lat],
      route = this.trips[this.hero];
    if (t < LAND) {
      let at = home;
      LEGS.forEach(([a, z], i) => {
        if (t >= a) at = this.fly(route[i], route[(i + 1) % 4], rolls(t, a + 0.12, z)).slice(0, 2);
      });
      return at;
    }
    if (t < END) return between(home, MID, rolls(t, LAND, LAND + 1.5));
    const h = this.hand,
      g = h.go;
    if (g?.to) return between(g.from, g.to, rolls(h.time, g.at, g.at + g.T));
    if (g) return [g.lon.at(h.time - g.at), g.lat.at(h.time - g.at)];
    return [h.lon, h.lat];
  }
  at(t, { idle = 0, calm = false } = {}) {
    this.idle = idle;
    this.calm = calm;
    const { N, dials, globe: g, trips, hero, hand, tall } = this,
      yours = t >= END,
      cam = shot(this.shots, t),
      [lon, lat] = this.middle(t, idle),
      m = turned(lon, lat),
      notes = this.notes(t),
      route = trips[hero],
      words = [],
      px = 1 / cam.zoom,
      back = dolly(part(t, PULL, WIDE)), // 0: with the one watch, 1: the whole globe
      set = yours ? this.fit(notes) : t >= ASK ? this.clocks(t) : null;
    /* the cities and their clocks */
    N.city.forEach((c, i) => {
      const own = N.start + c.h - 1 + (set ? set.turn[i] : 0),
        [x, y, z, n] = this.over(m, c.lon, c.lat, 0.014),
        r = CLOCK;
      dials.set(i, { x, y, z, r, ...this.lying(m, c.lon, c.lat), hour: Hour(own), minute: (own + 48) % 1, wrong: 0, off: 0, dark: 0, strap: 0, up: 1.2, shade: 0.8, alpha: 1 });
      const size = (tall ? mix(22, 17, back) : mix(32, 21, back)) * px,
        clear = clamp((n[2] - 0.3) * 6) * mix(clamp((n[2] - 0.93) * 30), 1, back);
      if (clear > 0) words.push({ s: c.n, x: x + (c.n === 'New York' ? 0.3 * r * back : 0), y: y + r * 1.12 + size * 1.1, z: z - 0.02 * r, size, align: 0.5, alpha: clear });
    });
    /* the threads */
    const flown = LEGS.map(([a, z]) => rolls(t, a + 0.12, z));
    let later = 0;
    g.turn = m;
    g.links = N.links.map((l, k) => {
      const j = route.findIndex((v, i) => this.link(v, route[(i + 1) % 4])[0] === k),
        there = j >= 0 && l.s === route[j],
        o = { colour: PALE, alpha: 1, width: 1.4, from: 0, to: 1, sway: 0 };
      if (j >= 0) {
        // the watch takes the thread with it, loose; there it is pulled tight
        const pale = part(t, THREADS, THREADS + 1);
        Object.assign(o, { colour: BLUE.map((v, i) => mix(v, PALE[i], pale)), alpha: +(flown[j] > 0.001), width: mix(2.6, 1.4, pale), sway: 0.06 * (1 - TIGHT.at(t - LEGS[j][1])) });
        [o.from, o.to] = there ? [0, flown[j]] : [1 - flown[j], 1];
      } else {
        const at = THREADS + 0.045 * later++ + 0.03 * chance(k);
        o.to = reach(t - at, 0.36, 0);
        o.alpha = +(o.to > 0.001);
        o.sway = 0.03 * (1 - TIGHT.at(t - at - 0.3));
      }
      // red as strong as what does not fit on this line
      if (set) {
        const red = clamp(Math.abs(set.rest[k]) / 1.2);
        o.colour = PALE.map((v, c) => mix(v, RED[c], red ** 0.8));
        o.width = mix(1.4, 3.2, red);
      }
      const i = this.old.indexOf(k);
      if (i >= 0 && t > ASK && !yours) {
        const on = part(t, KNOWS, KNOWS + 0.25) * (1 - part(t, FIX[i][1] + 0.3, FIX[i][1] + 1.2));
        o.colour = o.colour.map((v, c) => mix(v, RED[c], on));
        o.width = mix(o.width, 3, on);
      }
      if (yours && k === hand.pick) o.width = 3.4;
      return o;
    });
    /* the paper tags on the threads */
    for (let i = 0; i < 4; i++) this.cards.set(i, { alpha: 0 });
    this.tag = null;
    this.off = []; // so far each is pulled away
    g.pull = null;
    if (t < THREADS + 0.6)
      LEGS.forEach(([a, z], i) => {
        const [k, fwd] = this.link(route[i], route[(i + 1) % 4]),
          u = 1 - NEARBY / this.ways[k].long,
          hang = HANG.at(t - z) * (1 - part(t, THREADS, THREADS + 0.3) ** 2);
        if (t > z) this.slip(i, { k, u: fwd ? u : 1 - u, s: N.step(route[i], route[(i + 1) % 4]), hang, size: (tall ? 22 : 30) / this.one.zoom }, m, this.one.pitch);
      });
    else if (t > ASK && !yours)
      this.old.forEach((k, i) => {
        const [a, z] = FIX[i],
          pull = 24 * (N.right[k] - N.old[k]) * (t < z ? reach(t - a, z - a, 0) : 1 - TIGHT.at(t - z)),
          hang = HANG.at(t - KNOWS - 0.12 * i) * (1 - part(t, z + 0.9, z + 1.2) ** 2),
          s = Math.round(notes[k]);
        if (t > KNOWS) this.slip(i, { k, u: OLD[i], s, red: s === N.old[k], hang, pull: pull * (tall ? 0.7 : 1), size: (tall ? 17 : 21) / this.end.zoom }, m, 0);
        if (t >= a - 0.01 && t < z + TIGHT.T) g.pull = this.pulled;
      });
    if (yours) {
      const hint = this.touched || calm ? 0 : 26 * (idle < HINT + 0.4 ? reach(idle - HINT, 0.4, 0) : 1 - TIGHT.at(idle - HINT - 0.4));
      this.slip(0, { k: hand.pick, u: hand.at, s: hand.h[hand.pick], hang: calm ? 1 : hand.ready ? HANG.at(hand.time - hand.since) : 0, pull: hand.pull + hint, size: (tall ? 17 : 21) / this.end.zoom }, m, 0);
      g.pull = this.pulled;
    }
    // no name behind a tag
    for (const [a, c, z, half] of this.tagged())
      for (const w of words) if (w.z && Math.abs(w.x - a) < half * 2 && Math.abs(w.y - c - 0.02 * z) < half * 1.2) w.alpha = 0;
    /* the watch we go with; then it is put into its place, first of all */
    const w = N.city.length;
    if (t < END) {
      const walk = N.walk(route),
        e = this.errors[0][hero];
      let hour = walk[0],
        up = 0,
        out = 1;
      LEGS.forEach(([a, z], i) => {
        if (t < a) return;
        hour = walk[i] + (i === 0 || SET[i] ? crown(walk[i + 1] - walk[i], Math.abs(walk[i + 1] - walk[i]) > 9 ? 0.045 : 0.07).at(t - SET[i]) : 0);
        // a hand lifts it, holds it over the city that comes, and puts it down
        const lift = reach(t - a, 0.4, 0),
          down = part(t, z - 0.12, z);
        up = (0.05 + this.fly(route[i], route[(i + 1) % 4], flown[i])[2]) * lift * (1 - down * down);
        out = 1 - 0.75 * lift * (1 - reach(t - z + 0.45, 0.45, 0));
      });
      const red = anew(0, e).at(t - RED_),
        [X, Y] = this.place(hero),
        v = reach(t - THREADS - 0.62, 0.72, 0),
        [hx, hy, hz] = this.over(m, lon, lat, 0),
        lift = 4 * v * (1 - v),
        x = mix(hx + BESIDE * out, X, v),
        y = mix(hy, Y, v),
        z = mix(hz + (0.016 + up) * g.r, 1.2, v) + 40 * lift,
        shown = t < FIX[0][1] ? { e: t < RED_ ? 0 : e, side: red.side, wedge: red.e } : this.shows(hero, t);
      this.watch(w + hero, { x, y, z, spin: 0, up: mix(3 + up * g.r, 1.2, v) + 40 * lift, strap: mix(2.15, 1.55, v), ...shown, hour: t < RED_ ? hour : undefined });
    }
    for (let k = 0; k < this.n; k++) {
      if (k === hero && !yours) continue;
      const l = this.lands[k];
      if (t < l.at) dials.set(w + k, { alpha: 0 });
      else {
        const [x, y, spin] = yours || t >= l.T ? [...this.place(k), k === hero ? 0 : l.spin] : l.pose(t);
        this.watch(w + k, { x, y, z: 1.2 + (t < l.T ? 0.004 * k : 0), spin, up: 1.2, strap: 1.55, ...(yours ? this.yours(k) : this.shows(k, t)) });
      }
    }
    /* the one number, over the sheet */
    const h = yours ? notes : this.counted(t),
      least_ = this.least(h),
      shown = yours ? 1 : part(t, KNOWS, KNOWS + 0.25);
    if (shown > 0) {
      const s = number(least_),
        [x, y] = this.over_,
        colour = least_ < 5e-10 ? 'ink' : 'red',
        wide = [...s].reduce((a, c) => a + (c === '.' ? 0.3 : c === ' ' ? 0.25 : 0.6), 0) * this.big;
      words.push({ s, x, y, size: this.big, align: 1, colour, alpha: shown });
      words.push({ s: 'Does not fit:', x: x - wide - 0.3 * this.type, y, size: this.type, align: 1, colour, alpha: shown });
    }
    const say = yours ? { text: this.tell(), alpha: 1, key: this.aloud(), loud: this.aloud() } : saying(this.lines, t);
    return { cam, globe: g, dials, cards: this.cards, words, say, live: yours && !calm && !this.touched && idle < HINT + 2, layer: this.layer, white: sink(white(tall, back), this.low, glide(t, END - 0.6, END)) };
  }
  /** The notes for the number: it follows when the last watch is set anew. */
  counted(t) {
    const { old, right } = this.N,
      ends = this.anew.map((a) => Math.max(...[...a.values()].map((o) => o.at + o.run.T)));
    return old.map((h, k) => {
      const i = this.old.indexOf(k);
      return i < 0 ? h : mix(h, right[k], part(t, ends[i] + 0.02, ends[i] + 0.32));
    });
  }
  /** A watch lies there, or is being turned over about its strap. side: 0 dark, 1 light. */
  watch(i, { x, y, z, spin, up, strap, e, side, hour, wedge = e }) {
    const start = this.N.start,
      a = Math.PI * side - (side >= 0.5 ? Math.PI : 0),
      r = NEAR * Math.abs(Math.sin(a)),
      [c, s] = [Math.cos(spin), Math.sin(spin)];
    this.dials.set(i, {
      x, y, z: z + r, r: NEAR, ax: c * Math.cos(a), ay: s * Math.cos(a), az: Math.sin(a), bx: -s, by: c, bz: 0,
      strap, alpha: 1, hour: Hour(hour ?? start + e), minute: (((start + e) % 1) + 1) % 1, wrong: hour === undefined ? -wedge : 0, off: 0, dark: side >= 0.5 ? 0 : 1, up: up + r, shade: 1,
    });
  }
  /** Tag i, on thread k at u of its way: what its note says, how far it has swung out (0: seen from its edge), how far the hand pulls it, in pixels up the page. */
  slip(i, { k, u, s, red = false, hang, pull = 0, size }, m, pitch) {
    const w = this.ways[k],
      [x, y, z, n] = this.over(m, ...w.at(u), height(w, u) + 0.02),
      by = -pull / this.end.zoom,
      alpha = clamp(pitch ? (n[2] - 0.55) * 8 : (n[2] + 0.02) * 12) * +(Math.abs(hang) > 0.02),
      which = this.tags.findIndex(([text, r]) => text === said(s) && r === red);
    if (alpha > 0.5) this.off.push(by);
    this.pulled = { k, u, by: [0, by, 0] };
    if (pitch || i === 0 || red || !this.tag) this.tag = [x, y + by, z];
    this.cards.set(i, { x, y: y + by, z: z + 1.5, w: size * 3.8, h: size * 1.9, axis: Math.PI / 2, turn: ((90 * (1 - hang) + 0.8 * pitch) * Math.PI) / 180, shade: 0, alpha, front: picture(0, Math.max(0, which)), ink: 1 });
  }
  /** Where the tags lie: x, y, z, and half their width. */
  tagged() {
    return [0, 1, 2, 3].map((i) => this.cards.read(i)).filter((c) => c.alpha > 0.5).map((c, i) => [c.x, c.y - this.off[i], c.z, c.w / 2]);
  }

  /** The card of the home sheet, a watch, turns into the one that we go with. */
  get door() {
    const { x, y } = this.globe;
    return { x: x + BESIDE, y, z: this.top, w: 3.2 * NEAR };
  }
  /* ---------- your turn ---------- */
  /** How many watches are wrong with these notes. */
  wrong(h) {
    return this.trips.filter((c) => this.N.wrong(c, h)).length;
  }
  tell() {
    const { h, last } = this.hand,
      n = this.wrong(h);
    if (!n) return h.every((v, k) => v === this.N.right[k]) ? 'You found them. All 160 round trips work now.' : 'All 160 round trips work now.';
    if (last === undefined) return `Two notes are out of date. Pull the red lines until all ${b(160)} round trips work.`;
    const how = n < last ? 'Better' : n > last ? 'Worse' : 'No better';
    return `${how}: ${b(n)} trips end at the wrong time.${n === last ? '' : ` Before, it was ${b(last)}.`}`;
  }
  /** What is read aloud: with the keys also which line it is, and what its note says. */
  aloud() {
    const { pick, h } = this.hand,
      l = this.N.links[pick],
      s = h[pick],
      [A, B] = [this.N.city[l.s].n, this.N.city[l.t].n];
    return ((this.keys ? `${B}: ${s ? `${hours(s)} ${s > 0 ? 'ahead of' : 'behind'}` : 'the same time as'} ${A}. ` : '') + this.tell()).replace(/<\/?b>/g, '');
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (h.time) this.fresh();
      return false;
    }
    h.time += dt;
    if (this.calm) {
      h.q = [...h.h];
      h.pull = 0;
      return false;
    }
    // first the sentence to keep goes to its place; then two threads are old again, and the watches follow
    if (!h.ready && h.time < 1.1) return true;
    if (!h.ready) this.follow();
    let live = h.time - h.since < HANG.T || h.runs.some((r) => h.time < r.at + r.run.T);
    h.q = h.q.map((v, k) => {
      const d = h.h[k] - v;
      if (!d) return v;
      live = true;
      return Math.abs(d) < 0.01 ? h.h[k] : v + d * (1 - Math.exp(-dt * 12));
    });
    if (!h.held && (h.pull || h.v)) {
      [h.pull, h.v] = spring([h.pull, h.v], 0, dt, 4.2, 0.3);
      if (Math.abs(h.pull) < 0.2 && Math.abs(h.v) < 6) h.pull = h.v = 0;
      live = true;
    }
    if (h.go) {
      if (h.time > h.go.at + h.go.T) {
        [h.lon, h.lat] = this.middle(t, 0);
        h.go = null;
      }
      live = true;
    }
    return live;
  }
  /** Every watch that the notes now make wrong in another way is set anew, one after the other. */
  follow() {
    const h = this.hand;
    if (!h.ready) h.since = h.time;
    h.ready = true;
    const was = this.trips.map((_, k) => h.runs[k]?.to ?? 0),
      will = this.trips.map((c) => this.N.wrong(c, h.h)),
      who = this.walk(was, will),
      gap = Math.min(0.045, 1.2 / who.length);
    who.forEach((k, j) => {
      h.runs[k] = { at: h.time + 0.12 + gap * j, run: anew(Math.round(this.yours(k).e), will[k]), to: will[k] };
    });
  }
  /** The link under a point of the screen: [which, how far along it], or null. */
  find(e, lens) {
    const m = this.globe.turn,
      own = this.tag && lens.see(...this.tag);
    if (own && Math.abs(own[0] - e.clientX) < 44 && Math.abs(own[1] - e.clientY) < 24) return [this.hand.pick, this.hand.at];
    let best = null,
      far = e.pointerType === 'mouse' ? 16 : 26;
    this.ways.forEach((w, k) => {
      for (let u = 0.12; u < 0.89; u += 0.02) {
        const [x, y, z, n] = this.over(m, ...w.at(u), height(w, u));
        if (n[2] < 0.12) continue;
        const [a, c] = lens.see(x, y, z),
          d = Math.hypot(a - e.clientX, c - e.clientY);
        if (d < far) [far, best] = [d, [k, u]];
      }
    });
    return best ?? (this.onBall(e, lens) ? 'globe' : null);
  }
  /** Another thread: its tag swings out. */
  choose(k, u) {
    const h = this.hand;
    Object.assign(h, { pick: k, at: u, since: h.time, pull: 0, v: 0 });
  }
  hover(e, lens, t) {
    if (t < END) return '';
    const f = this.find(e, lens);
    // the line under the mouse shows its note
    if (e.pointerType === 'mouse' && Array.isArray(f) && f[0] !== this.hand.pick) this.choose(...f);
    return f === 'globe' ? 'grab' : f ? 'ns-resize' : '';
  }
  down(e, lens, t) {
    const f = t >= END && this.find(e, lens),
      h = this.hand;
    if (!f) return false;
    [h.lon, h.lat] = this.middle(t, 0);
    h.go = null;
    h.held = true;
    h.way = [];
    this.seize(e);
    h.ball = f === 'globe';
    if (!h.ball) {
      if (f[0] !== h.pick) this.choose(...f);
      else if (!h.pull) h.at = f[1];
      h.h0 = h.h[h.pick];
      this.touched = true;
      this.keys = false;
    }
    return true;
  }
  move(e, lens) {
    const h = this.hand,
      [x, y] = h.from;
    if (h.ball) {
      this.spin(e, lens);
      h.way.unshift([e.timeStamp, h.lon, h.lat]);
      h.way.length = Math.min(h.way.length, 12);
      this.touched ||= Math.hypot(e.clientX - x, e.clientY - y) > 4;
      return;
    }
    // every 22 pixels are an hour
    const d = (y - e.clientY) / 22,
      n = Math.round(d);
    h.pull = 110 * Math.tanh((y - e.clientY) / 110); // the farther, the harder it pulls back
    if (h.h0 + n !== h.h[h.pick]) this.set(h.h0 + n);
  }
  set(v) {
    const h = this.hand;
    h.last = this.wrong(h.h);
    // at most six hours either way: on the face of a clock no watch can be more wrong
    h.h[h.pick] = clamp(v, this.N.right[h.pick] - 6, this.N.right[h.pick] + 6);
    this.follow();
  }
  up(e) {
    const h = this.hand;
    h.held = false;
    if (!h.ball) return;
    // the globe is heavy: it goes on as fast as it was turned, and friction stops it
    const old = h.way.findLast(([t]) => e?.timeStamp - t < 100),
      dt = old ? (e.timeStamp - old[0]) / 1000 : 0;
    if (dt < 0.012 || this.calm) return;
    const v = [clamp((h.lon - old[1]) / dt, -400, 400), clamp((h.lat - old[2]) / dt, -400, 400)],
      all = Math.hypot(...v);
    if (all < 6) return;
    const go = (x, s, a, z) => ((c) => (c.back ? { T: 0, at: () => x } : c))(coast({ x, v: s, stop: (150 * Math.abs(s)) / all || 1, a, b: z })),
      [lon, lat] = [go(h.lon, v[0], -Infinity, Infinity), go(h.lat, v[1], -60, 70)];
    h.go = { at: h.time, lon, lat, T: Math.max(lon.T, lat.T) };
  }
  tap() {
    return false;
  }
  key(e, t) {
    if (t < END) return false;
    const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (d) {
      this.touched = this.keys = true;
      this.set(this.hand.h[this.hand.pick] + d);
    }
    return !!d;
  }
  next() {
    const h = this.hand,
      k = (h.pick + 1) % this.ways.length,
      to = this.ways[k].at(0.5),
      from = this.middle(END, 0);
    this.choose(k, 0.5);
    h.go = { at: h.time, from, to: [to[0], clamp(to[1], -40, 40)], T: 1.1 };
    this.touched = this.keys = true;
  }
}
