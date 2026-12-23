/* How many cities must you leave out until all clocks agree? Seven cities, a note between any two, eight of them wrong. A round trip that
 * does not agree; then cities are left out, one, two at a time, 29 tries for nothing; the number that knew it before; the three that must
 * go; and in the end the cities in the visitor's hand. A pure function of time. Flying takes no time here. */
import { Cards, clamp, flip, mix, picture } from './stage.mjs';
import { chance, glide, part, saying, shot } from './film.mjs';
import { Dials, between, onGlobe, turn, turned } from './globe.mjs';
import { BLUE, Hour, PALE, RED, Round, large, soft, white } from './round.mjs';
import { START, leaving, seven } from './clocks.mjs';
import { cyclesOf } from './published-maths.mjs';

const CW = 85.3, // a place in the sheet
  CH = 56.4,
  W = 80,
  H = 51,
  NEAR = 17,
  CLOCK = 13.5,
  FW = 128, // a place in the first sheet, of 29: larger
  FH = 86,
  LEGS = [[3.6, 5.2], [6.0, 7.5], [8.3, 10.2]],
  RED_ = 10.7, // the red opens
  PULL = 12.4,
  TRY = 15.8, // the first city is left out
  TRY2 = 19.0, // and now two at a time
  DONE = 21.7,
  SWEEP = 23.9, // the sheet is emptied
  KNEW = 25.0, // the number stands there alone
  MUST = 27.2, // and becomes 3
  GO = 29.4, // three cities go
  DEAL = 31.2, // and all other ways come
  END = 35.7,
  BIG = 330;
const b = (s) => `<b>${s}</b>`,
  names = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]);

export class Leave extends Round {
  constructor() {
    const N = super(seven()).N,
      r = leaving(N);
    Object.assign(this, { sheetOf: r.ways, must: r.must, number: r.least });
    this.n = r.ways.length;
    this.none = r.ways.filter((w) => w.out < r.must).length; // ways that need no trying
    this.fit = r.ways.filter((w) => w.fits).length;
    this.first = r.ways.findIndex((w) => w.fits);
    this.trip = [0, 2, 5];
    const loops = cyclesOf(7, N.links.map((l) => [l.s, l.t])).filter((c) => c.length === 3);
    this.order = [...this.sheetOf.keys()].filter((k) => k !== this.first && k >= this.none); // dealt after the first that agrees
    this.dials = new Dials(N.city.length + 1);
    this.cards = new Cards(this.n);
    this.hand = { way: this.first, was: this.first, u: 1, lon: 62, lat: 14 };
    this.length = END;
    this.chapters = [
      { name: 'One round trip', at: 0, still: 12.0 },
      { name: 'Leave cities out', at: PULL, still: 23.3 },
      { name: 'One number', at: SWEEP, still: 28.8 },
      { name: 'Three must go', at: GO - 0.4, still: 34.6 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [2.5, 3.9, 'Leave Basel at 10:10.'],
      [4.9, 8.1, 'In every city a note turns your watch.'],
      [9.5, 10.9, 'Back in Basel, it says 13:10.'],
      [10.9, 12.6, 'Three hours wrong.'],
      [13.0, 15.5, 'How many cities must you leave out?'],
      [15.8, 18.8, 'Leave out one: the clocks still disagree.'],
      [19.0, 21.5, 'Leave out two: they still disagree.'],
      [21.7, 24.0, (t) => `${b(this.none)} tries. All for nothing.`],
      [25.0, 27.1, 'One number knew it before.'],
      [27.3, 29.4, `More than 2 must go: at least ${b(this.must)}.`],
      [29.6, 32.0, 'Without these three, all clocks agree.'],
      [32.6, 35.5, `Of all ${b(this.n)} ways, only ${b(this.fit)} agree.`],
    ];
    // when each of the 29 is tried: the first ones slowly, then faster and faster
    this.tries = Array.from({ length: this.none + 1 }, (_, k) => {
      if (!k) return PULL + 1.2;
      const one = N.city.length;
      return k <= one ? mix(TRY, TRY2, 1 - (1 - (k - 1) / one) ** 1.0 * (1 - 0.35 * ((k - 1) / one) * (1 - (k - 1) / one))) : mix(TRY2, DONE, 1 - (1 - (k - 1 - one) / (this.none - 1 - one)) ** 1.25 * 1);
    });
    /* for every way one round trip of three that shows that it does not agree: one that is in sight on the globe when it is tried,
     * and wide on a flat map */
    const wide = (c) => {
        const [p, q, s] = c.map((v) => N.city[v]);
        return Math.abs((q.lon - p.lon) * (s.lat - p.lat) - (s.lon - p.lon) * (q.lat - p.lat)) / 1e5;
      },
      sight = (c, k) => {
        const m = turned(...this.middle(this.tries[k] ?? END - 0.01, 0));
        return +(Math.min(...c.map((v) => turn(m, onGlobe(N.city[v].lon, N.city[v].lat))[2])) > 0.1);
      };
    this.proof = r.ways.map((w, k) => loops.filter((c) => !c.some((v) => (w.gone >> v) & 1) && N.wrong(c)).sort((p, q) => sight(q, k) + wide(q) - sight(p, k) - wide(p))[0]);
    this.frame(1440, 900);
  }
  frame(w, h) {
    const free = this.lay(w, h, 9 * CW, 11 * CH, 44),
      { near } = this.lenses(),
      [A, B, C] = LEGS,
      far = (o) => near(470, 226, 0, 0, { pitch: 38, blur: 32, ...o });
    this.shots = [
      [0, near(400, 195, 17, 4, { pitch: 41, yaw: -21, blur: 40 })],
      [A[0], near(236, 115, 17, 4, { pitch: 47, yaw: -11, blur: 46 })],
      [(A[0] + A[1]) / 2, far({ yaw: -4 })],
      [A[1], near(290, 140, 17, 6, { pitch: 42, yaw: 0 })],
      [B[0], near(300, 146, 17, 6, { pitch: 41, yaw: 1 })],
      [(B[0] + B[1]) / 2, far({ yaw: 4 })],
      [B[1], near(300, 146, 17, 6, { pitch: 40, yaw: 7 })],
      [C[0], near(306, 148, 17, 6, { pitch: 40, yaw: 8 })],
      [(C[0] + C[1]) / 2, far({ yaw: 2 })],
      [C[1], near(250, 122, 17, 4, { pitch: 36, yaw: -7, blur: 44 })],
      [PULL, near(226, 110, 17, 3, { pitch: 30, yaw: -5, blur: 44 })],
      [PULL + 3.2, this.end],
    ];
    return free;
  }
  /** The card of the home sheet, as dark as the watch, turns into it. */
  get door() {
    const { x, y } = this.globe;
    return { x: x + NEAR + CLOCK + 4, y, z: this.top, w: 3.2 * NEAR };
  }
  place(k) {
    return [this.sheet[0] + ((k % 9) - 4) * CW, this.sheet[1] + (Math.floor(k / 9) - 5) * CH];
  }
  /** The places of the 29 that are tried first. */
  early(k) {
    return [this.sheet[0] + ((k % 6) - 2.5) * FW, this.sheet[1] + (Math.floor(k / 6) - 2) * FH];
  }
  /** Which way is on the globe at time t, the one before, and how far it has changed. */
  now(t) {
    const { hand, tries, none, first } = this;
    if (t >= END) return [hand.way, hand.was, hand.u];
    if (t >= GO) return [first, 0, glide(t, GO, GO + 1.5)];
    if (t >= DONE + 0.8) return [0, none - 1, glide(t, DONE + 0.8, DONE + 1.6)];
    const k = Math.max(0, tries.findLastIndex((a, i) => i < none && t >= a)),
      long = Math.min(0.5, 0.6 * (tries[k + 1] - tries[k]));
    return [k, Math.max(0, k - 1), k ? glide(t, tries[k], tries[k] + long) : 1];
  }
  /** What the globe has on top at time t. */
  middle(t, idle) {
    const { city } = this.N,
      home = [city[0].lon, city[0].lat],
      { trip } = this;
    if (t < PULL) {
      let at = home;
      LEGS.forEach(([a, z], i) => {
        if (t >= a) at = this.fly(trip[i], trip[(i + 1) % 3], glide(t, a, z)).slice(0, 2);
      });
      return at;
    }
    if (t >= END) return [this.hand.lon + (this.touched ? 0 : 12 * Math.sin(idle / 5)), this.hand.lat];
    const stops = [[PULL, home], [PULL + 3, [-4, 16]], [TRY2, [-4, 16]], [DONE + 0.4, [76, 12]], [SWEEP, [76, 12]], [KNEW + 2, [-8, 12]], [GO + 1, [-8, 12]], [END, [62, 14]]];
    let k = 0;
    while (stops[k + 1] && stops[k + 1][0] <= t) k++;
    return between(stops[k][1], stops[k + 1][1], glide(t, stops[k][0], stops[k + 1][0]));
  }
  at(t, { idle = 0 } = {}) {
    this.idle = idle;
    const { N, dials, globe: g, trip, tall, sheetOf } = this,
      yours = t >= END,
      cam = shot(this.shots, t),
      m = turned(...this.middle(t, idle)),
      px = 1 / cam.zoom,
      words = [],
      back = glide(t, PULL - 0.2, PULL + 2.6),
      down = glide(t, PULL, PULL + 3),
      [k, old, u] = this.now(t),
      gone = (v) => mix((sheetOf[old].gone >> v) & 1, (sheetOf[k].gone >> v) & 1, u);
    /* the cities */
    N.city.forEach((c, i) => {
      const stop = trip.indexOf(i),
        come = i === 0 ? 1 : Math.max(stop > 0 ? glide(t, LEGS[stop - 1][1] - 0.9, LEGS[stop - 1][1] - 0.1) : 0, glide(t, PULL + 0.7 + 0.1 * i, PULL + 1.5 + 0.1 * i)),
        out = gone(i),
        r = CLOCK * mix(1, tall ? 0.95 : 0.9, back) * come * (1 - 0.62 * out),
        [x, y, z, n] = this.over(m, c.lon, c.lat, 0.014);
      dials.set(i, { x, y, z, r, ...this.lying(m, c.lon, c.lat), hour: Hour(START + c.h - 1), minute: (START + c.h - 1 + 24) % 1, up: 1.2, shade: 0.8 * (1 - out), alpha: come > 0.02 ? 1 - 0.45 * out : 0 });
      const size = (tall ? mix(22, 17, back) : mix(32, 21, back)) * px,
        clear = clamp((n[2] - 0.3) * 6) * come * (back > 0.5 || i === 0 || n[2] > 0.9 ? 1 : 0) * (1 - 0.62 * out);
      if (clear > 0) words.push({ s: c.n, x, y: y + r * 1.12 + size * 1.1, z: z - 0.02 * r, size, align: 0.5, alpha: clear, colour: out > 0.5 ? 'blue' : 'ink' });
      if (stop > 0 && t < PULL) {
        const h = N.step(trip[stop - 1], i),
          a = soft(t, LEGS[stop - 1][1] - 0.1, (LEGS[stop]?.[0] ?? 0) + 0.2),
          whole = Math.floor(h);
        if (a > 0) words.push({ s: `${whole}${h % 1 ? '½' : ''} hours ahead`, x, y: y + r * 1.12 + size * 2.25, z: z - 0.02 * r, size: size * 0.86, align: 0.5, alpha: a, colour: 'blue' });
      }
    });
    /* the links: pale, in red a round trip that does not agree, in blue when all agree */
    const flown = LEGS.map(([a, z]) => glide(t, a, z)),
      e = N.wrong(trip),
      red = glide(t, RED_, RED_ + 0.9),
      proof = (w, p, q) => {
        const c = this.proof[w];
        return c && c.includes(p) && c.includes(q) ? 1 : 0;
      },
      good = (w) => +!!sheetOf[w].fits,
      shows = yours ? 1 : glide(t, TRY - 1.4, TRY - 0.5) * (1 - glide(t, SWEEP, SWEEP + 0.8)) + glide(t, GO - 0.2, GO + 0.6);
    g.turn = m;
    g.links = N.links.map((l, i) => {
      const j = trip.findIndex((v, i_) => this.link(v, trip[(i_ + 1) % 3])[0] === i),
        there = j >= 0 && l.s === trip[j],
        first = PULL + 0.5 + 1.3 * chance(i),
        grown = glide(t, first, first + 1.1),
        o = { colour: PALE, alpha: grown, width: 1.4, from: 0, to: grown };
      if (j >= 0 && t < first + 1.2) {
        Object.assign(o, { colour: mix3(mix3(BLUE, RED, red), PALE, grown), alpha: +(flown[j] > 0.001), width: mix(2.8, 1.4, grown) });
        [o.from, o.to] = there ? [0, flown[j]] : [1 - flown[j], 1];
      }
      if (t > TRY - 1.4) {
        const bad = mix(proof(old, l.s, l.t), proof(k, l.s, l.t), u) * shows,
          fine = mix(good(old), good(k), u);
        o.colour = mix3(mix3(PALE, BLUE, fine), RED, bad);
        o.width = mix(mix(1.4, 2.6, fine), 3, bad);
      }
      o.alpha *= 1 - Math.max(gone(l.s), gone(l.t));
      return o;
    });
    /* the watch */
    const w = N.city.length;
    if (t < PULL + 1.6) {
      const walk = N.walk(trip);
      let hour = walk[0],
        up = 0,
        out = 1;
      LEGS.forEach(([a, z], i) => {
        if (t < a) return;
        const v = glide(t, a, z);
        hour = mix(walk[i], walk[i + 1], glide(t, z - 0.05, z + 0.9));
        up = this.fly(trip[i], trip[(i + 1) % 3], v)[2] * glide(Math.min(v, 1 - v), 0, 0.12);
        out = 1 - glide(Math.min(v, 1 - v), 0, 0.2);
      });
      const [hx, hy, hz] = this.over(m, N.city[0].lon, N.city[0].lat, 0.02),
        away = glide(t, PULL, PULL + 1.5);
      dials.set(w, {
        x: (t < PULL ? g.x : hx) + (NEAR + CLOCK + 4) * out, y: t < PULL ? g.y : hy, z: t < PULL ? this.top + (0.016 + up) * g.r : hz, r: NEAR * (1 - away), strap: 2.15, alpha: away < 0.98 ? 1 : 0,
        hour: Hour(hour), minute: START % 1 + ((hour - START) % 1), wrong: -e * red, dark: 1 - red, up: 3 + up * g.r, shade: 1,
      });
    } else dials.set(w, { alpha: 0 });
    /* the sheet */
    for (let i = 0; i < this.n; i++) this.card(i, t, yours);
    /* the number alone where the sheet was; it says how many must go, and that goes to its place over the sheet */
    const come = glide(t, KNEW - 0.2, KNEW + 0.7),
      then = glide(t, MUST + 0.1, MUST + 1.0),
      away = glide(t, GO + 1.0, GO + 2.2);
    if (come > 0 && away < 1) {
      const [X, Y] = this.sheet,
        to = tall ? 38 : 28,
        base = Y + 0.33 * BIG,
        y = mix(base, Y - 5.5 * CH - 15, away),
        x = mix(X, X + 4.5 * CW - 100, away);
      if (then < 1) large(words, this.number.toFixed(2), X, base + 40 * (1 - come) - 0.5 * BIG * then, BIG, { alpha: come * (1 - glide(then, 0, 0.6)) });
      if (then > 0) {
        const alpha = glide(then, 0.35, 1) * (1 - glide(away, 0.6, 1));
        words.push({ s: `${this.must}`, x, y: y + 0.4 * BIG * (1 - then), size: mix(BIG * 1.15, to, away), align: 0.5, alpha });
        words.push({ s: 'at least', x: X, y: base - 0.88 * BIG + 0.4 * BIG * (1 - then), size: 58, align: 0.5, alpha: alpha * (1 - glide(away, 0, 0.12)) });
      }
    }
    if (yours || t > DEAL) {
      const a = glide(t, DEAL + 1.2, DEAL + 2),
        size = tall ? 38 : 28,
        y = this.sheet[1] - 5.5 * CH - 15,
        x = this.sheet[0] - 4.5 * CW + 3;
      words.push({ s: `${this.fit} of ${this.n} ways agree`, x, y, size, alpha: a * glide(t, END - 0.9, END) });
      words.push({ s: `${this.number.toFixed(2)}: at least ${this.must} must go`, x: x + 9 * CW - 6, y, size, align: 1, alpha: glide(t, DEAL + 0.2, DEAL + 1) });
    }
    const say = yours ? { text: this.touched ? this.tell() : 'Tap a city: out, or back in.', alpha: 1, key: 'yours' + (this.touched ? this.hand.way : '') } : saying(this.lines, t);
    return { cam, globe: g, dials, cards: this.cards, words, say, live: yours && !this.touched, layer: this.layer, white: white(tall, back) };
  }
  /** Card i of the sheet: one way to leave cities out, as a small map. */
  card(i, t, yours) {
    const { globe: g, none, first, tries } = this,
      [X, Y] = this.place(i),
      o = { x: X, y: Y, z: 0, w: W, h: H, turn: 0, bend: 0, spin: 0, front: picture(0, i), back: picture(0, this.n), alpha: 1, ink: 1, frame: 0, vx: 0, vy: 0, vw: 1, vh: 1, shade: 1 };
    if (yours) {
      if (i === this.hand.way) o.z = 9 * this.hand.u;
      else if (i === this.hand.was) o.z = 9 * (1 - this.hand.u);
      if (i === this.hand.way) o.frame = this.hand.u;
      return this.cards.set(i, o);
    }
    // how it comes: from the globe, over which it was tried, to its place
    const from = i < none ? (i ? tries[i] + Math.min(0.35, 0.4 * (tries[i + 1] - tries[i])) : tries[0] + 0.9) : i === first ? GO + 1.3 : 0,
      long = i < none ? 1.0 : 1.5,
      [SX, SY] = i < none ? this.early(i) : [X, Y],
      large_ = i < none ? FW / CW : 1;
    if (from) {
      const u = glide(t, from, from + long);
      if (t < from) return this.cards.set(i, { alpha: 0 });
      const lift = 4 * u * (1 - u);
      Object.assign(o, { x: mix(g.x, SX, u), y: mix(g.y, SY, u), z: mix(this.top + 10, 0, u) + 60 * lift, w: W * large_ * mix(0.5, 1, clamp(u * 2.5)), h: H * large_ * mix(0.5, 1, clamp(u * 2.5)), alpha: clamp((t - from) / 0.15), spin: 0.25 * Math.sin(Math.PI * u) * (chance(i) - 0.5), bend: 0.16 * Math.sin(2 * Math.PI * u) });
      if (i < none) {
        // the sweep: one wind from the left takes them all
        const a = SWEEP + 0.35 * ((SX - this.sheet[0]) / (6 * FW) + 0.5) + 0.12 * chance(i),
          s = part(t, a, a + 1.3),
          v = s * s;
        if (s > 0) Object.assign(o, { x: SX + v * 1500, y: SY - v * 260 * (chance(i, 1) - 0.2), z: 240 * v + 26 * Math.sin(Math.PI * Math.min(1, s * 1.5)), turn: -2.2 * v, axis: 0, spin: (chance(i, 2) - 0.5) * 1.6 * v, bend: -0.35 * Math.sin(Math.PI * s), alpha: 1 - glide(s, 0.7, 1) });
        // and it stays gone until the others are dealt, when it comes back quietly: it did not agree
        const c = DEAL + 0.9 + 0.8 * chance(i);
        if (t > c) Object.assign(o, { ...flip(part(t, c, c + 0.8), W, 1, 0.1), x: X, y: Y, w: W, h: H, bend: 0, spin: 0, alpha: 1 }), (o.turn += Math.PI);
      }
      return this.cards.set(i, o);
    }
    // the rest is dealt in a wave from the first one that agrees
    const [fx, fy] = this.place(first),
      a = DEAL + Math.hypot(X - fx, Y - fy) / 900 + 0.25 * chance(i),
      u = part(t, a, a + 0.8);
    if (u <= 0) return this.cards.set(i, { alpha: 0 });
    Object.assign(o, flip(u, W, 1, 0.1));
    o.turn += Math.PI;
    this.cards.set(i, o);
  }

  /* ---------- your turn ---------- */
  tell() {
    const { way } = this.hand,
      w = this.sheetOf[way],
      out = this.N.city.filter((_, v) => (w.gone >> v) & 1).map((c) => c.n);
    return `${out.length ? 'Without ' + names(out) : 'With all seven cities'}: the clocks ${w.fits ? 'agree' : 'disagree'}.`;
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      Object.assign(h, { way: this.first, was: this.first, u: 1, time: 1, lon: 62, lat: 14 });
      this.touched = false;
      return false;
    }
    if (h.u >= 1) return false;
    h.time = Math.min(1, h.time + dt / 0.6);
    h.u = glide(h.time, 0, 1);
    return true;
  }
  choose(k) {
    const h = this.hand;
    if (k < 0 || k === h.way) return;
    Object.assign(h, { was: h.way, way: k, u: 0, time: 0 });
    this.touched = true;
  }
  /** Leaves a city out or puts it back, as long as a round trip is left. */
  switch(v) {
    this.choose(this.sheetOf.findIndex((w) => w.gone === (this.sheetOf[this.hand.way].gone ^ (1 << v))));
  }
  city(e, lens) {
    let best = -1,
      far = e.pointerType === 'mouse' ? 26 : 34;
    this.N.city.forEach((c, v) => {
      const [x, y, z, n] = this.over(this.globe.turn, c.lon, c.lat, 0.014),
        [a, q] = lens.see(x, y + 6, z),
        d = Math.hypot(a - e.clientX, q - e.clientY);
      if (n[2] > 0.1 && d < far) [far, best] = [d, v];
    });
    return best;
  }
  cardAt(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    for (let i = 0; i < this.n; i++) {
      const [X, Y] = this.place(i);
      if (Math.abs(x - X) < CW / 2 && Math.abs(y - Y) < CH / 2) return i;
    }
    return -1;
  }
  hover(e, lens, t) {
    if (t < END) return '';
    return this.city(e, lens) >= 0 || this.cardAt(e, lens) >= 0 ? 'pointer' : this.onBall(e, lens) ? 'grab' : '';
  }
  down(e, lens, t) {
    if (t < END || !this.onBall(e, lens)) return false;
    if (!this.touched) [this.hand.lon] = this.middle(t, this.idle ?? 0);
    this.seize(e);
    this.hand.far = 0;
    this.hand.city = this.city(e, lens);
    return true;
  }
  move(e, lens) {
    const h = this.hand;
    h.far = Math.max(h.far, Math.hypot(e.clientX - h.from[0], e.clientY - h.from[1]));
    if (h.far > 6) {
      this.spin(e, lens);
      this.touched = true;
    }
  }
  up() {
    if (this.hand.far <= 6 && this.hand.city >= 0) this.switch(this.hand.city);
  }
  tap(e, lens, t) {
    if (t < END) return false;
    this.choose(this.cardAt(e, lens));
    return true;
  }
  key(e, t) {
    if (t < END || !/^[1-7]$/.test(e.key)) return false;
    this.switch(+e.key - 1);
    return true;
  }
}
const mix3 = (a, c, u) => a.map((v, i) => mix(v, c[i], u));

