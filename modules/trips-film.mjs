/* Do all these clocks agree? A watch goes round the world and is wrong when it is back; then all 160 round trips at once; the clocks turn
 * until the notes fit as well as they can, and what still does not fit is one number; and in the end two old notes are to be found. A
 * pure function of time. Every trip begins now, by the clock of Basel. Flying takes no time here. */
import { Cards, clamp, mix, picture } from './stage.mjs';
import { chance, glide, part, saying, shot } from './film.mjs';
import { Dials, between, height, turned } from './globe.mjs';
import { BLUE, Hour, PALE, RED, Round, large, soft, white } from './round.mjs';
import { eight, fitted, hours, least, time, tripsOf } from './clocks.mjs';

const b = (s) => `<b>${s}</b>`,
  CW = 48, // a place in the sheet
  CH = 62,
  NEAR = 17, // the radius of the watch that we go with
  CLOCK = 13.5,
  LEGS = [[3.6, 5.6], [7.0, 8.7], [9.4, 11.4], [12.0, 13.9]], // the four flights
  HOME = 15.7, // the red opens
  PULL = 17.6, // the camera goes back
  ALL = 19.4, // the first of all trips starts
  LAND = 22.0, // and lands
  ASK = 25.2, // the clocks of the cities turn until the notes fit best
  KNOWS = [27.4, 28.6], // the sheet makes room for the number
  FIX = [[30.3, 31.7], [32.2, 33.6]], // the two old notes are corrected
  GIVE = [34.5, 35.8], // and takes its place again
  END = 36.0,
  LESS = 0.6, // so small is the sheet beside the number
  BIG = 250; // and so large the number
export const number = (v) => (v < 5e-10 ? '0' : v < 0.0005 ? 'under 0.001' : v.toFixed(3));

export class Trips extends Round {
  /** start: what time it is in Basel, in hours */
  constructor(start) {
    const N = super(eight()).N;
    this.trips = tripsOf(N);
    this.n = this.trips.length;
    this.hero = this.trips.findIndex((c) => c.join() === '0,1,3,7');
    this.old = N.links.map((_, k) => k).filter((k) => N.old[k] !== N.right[k]).sort((x, y) => Math.abs(N.old[y] - N.right[y]) - Math.abs(N.old[x] - N.right[x]));
    this.dials = new Dials(N.city.length + this.n);
    this.cards = new Cards(1);
    this.hand = { h: [...N.old], q: [...N.right], pick: this.old[0], at: 0.3, lon: 30, lat: 18, pull: 0 };
    this.length = END;
    this.chapters = [
      { name: 'One round trip', at: 0, still: 17.2 },
      { name: '160 round trips', at: PULL, still: 24.5 },
      { name: 'One number', at: ASK, still: 29.4 },
      { name: 'Your turn', at: END },
    ];
    this.depart(start ?? N.start);
    this.frame(1440, 900);
  }
  /** All trips begin at this time. */
  depart(start) {
    const { N } = this;
    N.start = start;
    this.lines = [
      [2.5, 4.7, `In Basel it is ${b(time(start))}. You leave.`],
      [5.4, 7.9, 'New York: turn your watch six hours back.'],
      [8.3, 11.0, 'In every city a note says how many hours.'],
      [13.3, 15.5, `Home again. Your watch says ${b(time(start + N.wrong(this.trips[this.hero])))}.`],
      [15.6, 18.0, `It is still ${b(time(start))}. A note must be old.`],
      [19.4, 21.8, 'Now all 160 round trips at once.'],
      [22.8, 25.0, () => `After ${b(this.bad(25))} your watch is wrong.`],
      [25.2, 27.5, 'Turn the clocks until the notes fit best.'],
      [27.6, 30.0, `What does not fit: ${b(number(least(N, N.old)))}. Zero would be perfect.`],
      [30.2, 33.6, 'Now correct the two old notes.'],
      [33.8, 35.95, 'It is 0 only when everything fits.'],
    ];
  }
  /** Where the globe and the sheet lie, for a window of this size, and the shots. */
  frame(w, h) {
    const free = this.lay(w, h, 16 * CW, 10 * CH, 44),
      { tall } = this,
      { near, whole } = this.lenses();
    const [A, B, C, E] = LEGS,
      far = (o) => near(520, 250, 0, 0, { pitch: 40, blur: 34, ...o });
    this.shots = [
      [0, near(400, 195, 17, 4, { pitch: 42, yaw: 22, blur: 40 })],
      [A[0], near(236, 115, 17, 4, { pitch: 48, yaw: 11, blur: 46 })],
      [(A[0] + A[1]) / 2, far({ yaw: 6 })],
      [A[1], near(290, 140, 17, 6, { pitch: 42, yaw: 0, blur: 50 })],
      [B[0], near(300, 146, 17, 6, { pitch: 41, yaw: -2, blur: 50 })],
      [(B[0] + B[1]) / 2, far({ yaw: -6 })],
      [B[1], near(310, 150, 17, 6, { pitch: 40, yaw: -8 })],
      [C[0], near(316, 152, 17, 6, { pitch: 40, yaw: -8 })],
      [(C[0] + C[1]) / 2, far({ yaw: -4 })],
      [C[1], near(310, 150, 17, 6, { pitch: 40, yaw: 0 })],
      [E[0], near(310, 150, 17, 6, { pitch: 40, yaw: 1 })],
      [(E[0] + E[1]) / 2, far({ yaw: 6 })],
      [E[1], near(250, 122, 17, 4, { pitch: 36, yaw: 9, blur: 44 })],
      [PULL, near(226, 110, 17, 3, { pitch: 30, yaw: 5, blur: 44 })],
      [PULL + 2.9, whole(1.22, { pitch: 20, yaw: -4, blur: 14 })],
      [ALL + 1.9, whole(1.26, { pitch: 16, yaw: -5, blur: 10 })],
      [LAND + 1.9, this.end],
    ];
    return free;
  }
  /** Hours of all notes at time t. */
  notes(t) {
    if (t >= END) return this.hand.q;
    const { old, right } = this.N;
    return old.map((h, k) => {
      const i = this.old.indexOf(k);
      return i < 0 ? h : mix(h, right[k], glide(t, ...FIX[i]));
    });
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
  /** Of how many watches that have come back by time t the wedge is red. */
  bad(t) {
    const h = this.notes(t);
    return this.trips.filter((c, k) => part(t, ...this.landing(k)) > 0.6 && this.N.wrong(c, h)).length;
  }
  landing(k) {
    const at = LAND + 0.5 * (this.col(k) / 15) + 0.35 * (this.row(k) / 9) + 0.25 * chance(k);
    return [at, at + 1.3];
  }
  col = (k) => k % 16;
  row = (k) => Math.floor(k / 16);
  /** less: the size of the sheet, 1 or smaller, when it lies below the number. */
  place(k, less = 1) {
    return [this.sheet[0] + (this.col(k) - 7.5) * CW * less, this.sheet[1] + 5 * CH + (this.row(k) - 9.5) * CH * less];
  }
  /** How large the sheet is at time t. */
  less(t) {
    return mix(1, LESS, glide(t, ...KNOWS) * (1 - glide(t, ...GIVE)));
  }
  /** What the globe has on top at time t. */
  middle(t, idle) {
    const { city } = this.N,
      home = [city[0].lon, city[0].lat],
      route = this.trips[this.hero];
    if (t < PULL) {
      let at = home;
      LEGS.forEach(([a, z], i) => {
        if (t >= a) at = this.fly(route[i], route[(i + 1) % 4], glide(t, a, z)).slice(0, 2);
      });
      return at;
    }
    if (t >= END) return [this.hand.lon + (this.touched ? 0 : 9 * Math.sin(idle / 5)), this.hand.lat];
    const stops = [
      [PULL, home],
      [LAND + 1.5, [38, 24]],
      [ASK, [38, 24]],
      [ASK + 2.2, [58, 20]],
      [KNOWS[1] + 0.4, [70, 18]],
      [FIX[0][0] - 0.1, [84, 16]],
      [FIX[0][1], [84, 16]],
      [FIX[1][0] - 0.1, [-14, 16]],
      [FIX[1][1], [-14, 16]],
      [END, [30, 18]],
    ];
    let k = 0;
    while (stops[k + 1] && stops[k + 1][0] <= t) k++;
    const [a, p] = stops[k],
      [z, q] = stops[k + 1];
    return between(p, q, glide(t, a, z));
  }
  at(t, { idle = 0 } = {}) {
    this.idle = idle;
    const { N, dials, globe: g, trips, hero, hand, tall } = this,
      yours = t >= END,
      cam = shot(this.shots, t),
      [lon, lat] = this.middle(t, idle),
      m = turned(lon, lat),
      notes = this.notes(t),
      route = trips[hero],
      words = [],
      px = 1 / cam.zoom,
      back = glide(t, PULL - 0.2, PULL + 2.4), // 0: with the one watch, 1: the whole globe
      down = glide(t, LAND, LAND + 2),
      less = this.less(t),
      small = mix(1, 1.09, down) * less,
      set = yours ? 1 : glide(t, ASK + 0.3, ASK + 2.1), // the clocks turn
      best = set > 0 ? this.fit(notes) : null,
      large_ = mix(1, 1 + (yours ? 0.3 : 1.5 * (1 - glide(t, KNOWS[1], FIX[0][0]))), yours ? 1 : glide(t, ASK - 0.3, ASK + 0.9));
    /* the cities and their clocks */
    N.city.forEach((c, i) => {
      const stop = route.indexOf(i),
        come = i === 0 ? 1 : Math.max(stop > 0 ? glide(t, LEGS[stop - 1][1] - 1.1, LEGS[stop - 1][1] - 0.2) : 0, glide(t, PULL + 0.9 + 0.1 * i, PULL + 1.7 + 0.1 * i)),
        r = CLOCK * mix(1, 0.86, back) * come * (tall ? mix(1, 1.1, down) : 1) * large_,
        own = N.start + c.h - 1 + (best ? set * best.turn[i] : 0),
        [x, y, z, n] = this.over(m, c.lon, c.lat, 0.014);
      dials.set(i, { x, y, z, r, ...this.lying(m, c.lon, c.lat), hour: Hour(own), minute: (own + 48) % 1, wrong: 0, off: 0, dark: 0, strap: 0, up: 1.2, shade: 0.8, alpha: come > 0.02 ? 1 : 0 });
      const size = (tall ? mix(22, 17, back) : mix(32, 21, back)) * px,
        clear = clamp((n[2] - 0.3) * 6) * come * (back > 0.5 || i === 0 || n[2] > 0.9 ? 1 : 0);
      if (clear > 0) words.push({ s: c.n, x: x + (c.n === 'New York' && back > 0.5 ? 0.3 * r : 0), y: y + r * 1.12 + size * 1.1, z: z - 0.02 * r, size, align: 0.5, alpha: clear });
      if (stop > 0 && t < PULL) {
        const s = N.step(route[stop - 1], i),
          a = soft(t, LEGS[stop - 1][1] - 0.1, (LEGS[stop]?.[0] ?? 0) + 0.2);
        if (a > 0) words.push({ s: `${hours(s)} ${s < 0 ? 'back' : 'ahead'}`, x, y: y + r * 1.12 + size * 2.25, z: z - 0.02 * r, size: size * 0.86, align: 0.5, alpha: a, colour: 'blue' });
      }
    });
    /* the links */
    const flown = LEGS.map(([a, z]) => glide(t, a, z)),
      ends = glide(t, ASK, ASK + 1);
    g.turn = m;
    g.links = N.links.map((l, k) => {
      const j = route.findIndex((v, i) => this.link(v, route[(i + 1) % 4])[0] === k),
        there = j >= 0 && l.s === route[j],
        first = PULL + 0.7 + 1.3 * chance(k),
        grown = glide(t, first, first + 1.1),
        o = { colour: PALE, alpha: grown, width: 1.4, from: 0, to: grown };
      if (j >= 0 && t < first + 1.2) {
        Object.assign(o, { colour: BLUE.map((v, i) => mix(v, PALE[i], grown)), alpha: +(flown[j] > 0.001), width: mix(2.6, 1.4, grown) });
        [o.from, o.to] = there ? [0, flown[j]] : [1 - flown[j], 1];
      }
      const i = this.old.indexOf(k);
      // red as strong as what does not fit on this line
      if (best) {
        const red = clamp(Math.abs(best.rest[k]) / 1.2) * set;
        o.colour = PALE.map((v, c) => mix(v, RED[c], red ** 0.8));
        o.width = mix(1.4, 3.2, red);
      }
      if (i >= 0 && t > ASK && !yours) {
        const on = glide(t, FIX[i][0] - 1.1, FIX[i][0] - 0.3),
          good = glide(t, FIX[i][1] - 0.5, FIX[i][1] + 0.1),
          off = glide(t, FIX[i][1] + 0.6, FIX[i][1] + 1.3);
        o.colour = o.colour.map((v, c) => mix(mix(v, RED[c], on), mix(BLUE[c], PALE[c], off), good));
        o.width = Math.max(o.width, mix(1.4, 3, on * (1 - off)));
      }
      if (yours && k === hand.pick) o.width = 3.4;
      return o;
    });
    /* the notes that are corrected, as slips of paper on their links */
    let slip = null;
    if (t > ASK && !yours)
      this.old.forEach((k, i) => {
        const a = soft(t, FIX[i][0] - 0.7, FIX[i][1] + 0.9);
        if (a <= 0) return;
        const u = glide(t, ...FIX[i]);
        slip = { k, u: 0.5, a, s: Math.round(u > 0.5 ? N.right[k] : N.old[k]), bad: u <= 0.5 };
      });
    if (yours) slip = { k: hand.pick, u: hand.at, a: glide(t, END - 0.4, END), s: hand.h[hand.pick], bad: false, pull: hand.pull + (this.touched ? 0 : 5 * Math.sin(idle * 2.1) * clamp(idle)) };
    this.cards.set(0, { alpha: 0 });
    if (slip) this.slip(slip, m, px, words);
    // no name behind the slip
    if (slip) {
      const [a, c, z] = this.tag;
      for (const w of words) if (!w.top && this.N.city.some((v) => v.n === w.s) && Math.abs(w.x - a) < 58 * px && Math.abs(w.y - c - 0.02 * z) < 34 * px) w.alpha *= 1 - slip.a;
    }
    /* the watch we go with */
    const w = N.city.length,
      walk = N.walk(route);
    let hour = walk[0],
      up = 0,
      out = 1,
      land = 0;
    LEGS.forEach(([a, z], i) => {
      if (t < a) return;
      const u = glide(t, a, z);
      hour = mix(walk[i], walk[i + 1], glide(t, z - 0.05, z + 0.95));
      up = this.fly(route[i], route[(i + 1) % 4], u)[2] * glide(Math.min(u, 1 - u), 0, 0.12);
      out = 1 - glide(Math.min(u, 1 - u), 0, 0.2);
    });
    const e = N.wrong(route, notes),
      red = glide(t, HOME, HOME + 0.9),
      go = this.landing(hero),
      v = glide(t, PULL + 0.6, go[1]),
      [hx, hy, hz] = this.over(m, N.city[0].lon, N.city[0].lat, 0.02),
      [px_, py_] = this.place(hero, less),
      r1 = NEAR * mix(1, small, v),
      x0 = t < PULL ? g.x + (NEAR + CLOCK + 4) * out : hx + (NEAR + CLOCK + 4) * (1 - 0.35 * back),
      y0 = t < PULL ? g.y : hy,
      z0 = t < PULL ? this.top + (0.016 + up) * g.r : hz,
      lift = v * (1 - v) * 4;
    land = v;
    dials.set(w + hero, {
      x: mix(x0, px_, v), y: mix(y0, py_, v), z: mix(z0, 1.2, v) + 60 * lift, r: r1, ax: 1, ay: 0, az: 0, bx: 0, by: 1, bz: 0,
      strap: mix(2.15, 1.55, v), alpha: 1, hour: Hour(t < PULL ? hour : N.start + e), minute: N.start % 1, wrong: -e * red, off: 0, dark: 1 - red * (e ? 1 : 0),
      up: mix(3 + up * g.r, 1.2, v) + 60 * lift, shade: 1,
    });
    /* all the others */
    for (let k = 0; k < this.n; k++) if (k !== hero) this.trip(k, t, m, notes, w + k, small);
    if (e === 0 || t > PULL) {
      const wide = Math.min(1, Math.abs(e) * 3);
      dials.set(w + hero, { dark: t > PULL ? 1 - wide : 1 - red * wide });
    }
    /* the one number, large beside the globe; then it goes to its place over the sheet */
    const least_ = this.least(notes),
      shown = glide(t, KNOWS[0] + 0.75, KNOWS[1] + 0.25),
      gives = glide(t, ...GIVE);
    if (shown > 0 && !yours) {
      const X = this.sheet[0],
        Y = this.sheet[1] - 5 * CH + (1 - LESS) * 10 * CH - 58,
        to = tall ? 40 : 28,
        size = mix(BIG, to, gives);
      large(words, least_ < 5e-10 ? '0' : least_.toFixed(3), mix(X, X + 8 * CW - 2 - 0.3 * to, gives), mix(Y + 30 * (1 - shown), this.sheet[1] - 5 * CH - 16, gives), size, { alpha: shown, colour: least_ < 5e-10 ? 'ink' : 'red' });
    }
    /* the two numbers over the sheet, once the visitor has it */
    const given = glide(t, END - 0.5, END);
    if (given > 0) {
      const wrong = trips.filter((c) => N.wrong(c, notes)).length,
        y = this.sheet[1] - 5 * CH - 16,
        x = this.sheet[0] - 8 * CW + 2,
        size = tall ? 40 : 28;
      words.push({ s: wrong ? tall ? `${wrong} of 160 wrong` : `Wrong after ${wrong} of 160` : tall ? 'All 160 right' : 'Right after all 160', x, y, size, colour: wrong ? 'red' : 'ink', alpha: given });
      const line = `Does not fit: ${number(least_)}`;
      words.push({ s: yours ? line : line.slice(0, -2), x: x + 16 * CW - 4 - (yours ? 0 : 0.86 * size), y, size, align: 1, colour: wrong ? 'red' : 'ink', alpha: given });
    }
    const say = yours ? { text: this.tell(), alpha: 1, key: this.aloud(), loud: this.aloud() } : saying(this.lines, t);
    return { cam, globe: g, dials, cards: this.cards, words, say, live: yours && (!this.touched), layer: this.layer, white: white(tall, back) };
  }
  /** One of the other watches: it starts in its city, flies its round trip, and comes down in its place of the sheet. */
  trip(k, t, m, notes, i, small) {
    const { dials, N } = this,
      c = this.trips[k],
      from = ALL + 1.1 * chance(k, 1),
      go = this.landing(k),
      u = part(t, from, go[0] + 0.25);
    if (t < from) return dials.set(i, { alpha: 0 });
    const f = u * c.length,
      j = Math.min(c.length - 1, Math.floor(f)),
      h = N.walk(c, notes),
      v = glide(t, go[0], go[1]),
      e = N.wrong(c, notes);
    let x = 0,
      y = 0,
      z = 0,
      way_ = { ax: 1, ay: 0, az: 0, bx: 0, by: 1, bz: 0 };
    if (v < 1) {
      const [a, b_, up] = this.fly(c[j], c[(j + 1) % c.length], f - j);
      [x, y, z] = this.over(m, a, b_, up + 0.01 + 0.03 * chance(k, 2));
      const l = this.lying(m, a, b_),
        q = clamp(v * 2.5);
      if (q < 1) for (const d in l) way_[d] = mix(l[d], way_[d], q);
    }
    const [X, Y] = this.place(k, this.less(t)),
      red = glide(v, 0.55, 0.85) * (e ? 1 : 0),
      grown = glide(t, from, from + 0.35),
      lift = v * (1 - v) * 4;
    dials.set(i, {
      x: mix(x, X, v), y: mix(y, Y, v), z: mix(z, 1.2, v) + 70 * lift, r: NEAR * small * mix(0.46, 1, v) * grown, ...way_, strap: mix(1.7, 1.55, v), alpha: 1,
      hour: Hour(v > 0 ? N.start + e : mix(h[j], h[j + 1], glide(f - j, 0.7, 1))), minute: v > 0 ? (N.start + e + 24) % 1 : N.start % 1, wrong: -e * red, off: 0,
      dark: 1 - red * Math.min(1, Math.abs(e) * 3), up: mix(12, 1.2, v) + 70 * lift, shade: 1,
    });
  }
  /** A slip of paper on a link, with the hours of its note. */
  slip({ k, u, a, s, bad, pull = 0 }, m, px, words) {
    const w = this.ways[k],
      [x, y, z, n] = this.over(m, ...w.at(u), height(w, u) + 0.02),
      text = `${s < 0 ? '−' : '+'}${Math.abs(s)} h`,
      size = (this.tall ? 17 : 21) * px,
      alpha = a * clamp((n[2] + 0.05) * 8);
    this.tag = [x, y - pull * px, z];
    if (alpha <= 0) return;
    this.cards.set(0, { x, y: y - pull * px, z: z + 1, w: size * 3.8, h: size * 1.9, shade: 0, alpha, front: picture(0, +bad), ink: 1 });
    words.push({ s: text, x, y: y - pull * px + size * 0.34, z: z + 1, size, align: 0.5, alpha, colour: bad ? 'red' : 'ink', top: true });
  }

  /** The card of the home sheet, a watch, turns into the one that we go with. */
  get door() {
    const { x, y } = this.globe;
    return { x: x + NEAR + CLOCK + 4, y, z: this.top, w: 3.2 * NEAR };
  }
  /* ---------- your turn ---------- */
  /** How many watches are wrong with these notes. */
  wrong(h) {
    return this.trips.filter((c) => this.N.wrong(c, h)).length;
  }
  tell() {
    const { h, last } = this.hand,
      n = this.wrong(h);
    if (!n) return h.every((v, k) => v === this.N.right[k]) ? 'Found. All 160 watches agree.' : 'All 160 watches agree.';
    if (last === undefined) return `Two notes are old. Pull the red lines until all ${b(160)} watches are right.`;
    const how = n < last ? 'Better' : n > last ? 'Worse' : 'No better';
    return `${how}: ${b(n)} watches are wrong.${n === last ? '' : ` Before: ${b(last)}.`}`;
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
      h.h = [...this.N.old];
      h.q = [...this.N.right];
      Object.assign(h, { pick: this.old[0], at: 0.3, lon: 30, lat: 18, pull: 0, last: undefined });
      this.touched = this.keys = false;
      return false;
    }
    let live = false;
    h.q = h.q.map((v, k) => {
      const d = h.h[k] - v;
      if (!d) return v;
      live = true;
      return Math.abs(d) < 0.01 ? h.h[k] : v + d * (1 - Math.exp(-dt * 9));
    });
    if (!h.held && h.pull) {
      h.pull = Math.abs(h.pull) < 0.3 ? 0 : h.pull * Math.exp(-dt * 10);
      live = true;
    }
    return live;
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
  hover(e, lens, t) {
    if (t < END) return '';
    const f = this.find(e, lens);
    // the line under the mouse shows its note
    if (e.pointerType === 'mouse' && Array.isArray(f) && f[0] !== this.hand.pick) [this.hand.pick, this.hand.at] = f;
    return f === 'globe' ? 'grab' : f ? 'ns-resize' : '';
  }
  down(e, lens, t) {
    const f = t >= END && this.find(e, lens),
      h = this.hand;
    if (!f) return false;
    if (!this.touched) h.lon = this.middle(t, this.idle ?? 0)[0];
    h.held = true;
    this.seize(e);
    h.ball = f === 'globe';
    if (!h.ball) {
      [h.pick, h.at] = f;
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
      this.touched ||= Math.hypot(e.clientX - x, e.clientY - y) > 4;
      return;
    }
    // every 22 pixels are an hour
    const d = (y - e.clientY) / 22,
      n = Math.round(d);
    h.pull = clamp(y - e.clientY, -140, 140);
    if (h.h0 + n !== h.h[h.pick]) this.set(h.h0 + n);
  }
  set(v) {
    const h = this.hand;
    h.last = this.wrong(h.h);
    // at most six hours either way: on the face of a clock no watch can be more wrong
    h.h[h.pick] = clamp(v, this.N.right[h.pick] - 6, this.N.right[h.pick] + 6);
  }
  up() {
    this.hand.held = false;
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
      w = this.ways;
    h.pick = (h.pick + 1) % w.length;
    h.at = 0.5;
    [h.lon, h.lat] = w[h.pick].at(0.5);
    h.lat = clamp(h.lat, -40, 40);
    this.touched = this.keys = true;
  }
}
