/* The film of the pizza, as a pure function of time. A pin stands for what the AI remembers of pizza, a circle round it holds the
 * 60 of 1,440 photos that are nearest to it, exactly as measured before and after it learned 20 new dishes. The places are laid out for the eye: who
 * is in the circle is exact, nearer to the pin means more alike as far as there is room, and nothing else is meant.
 * In the end the pin stands at its old place again, and the visitor shows the AI old photos: with each the pin moves by the average way
 * that the photos shown have moved, and the 60 closest are counted anew.
 * How things move: nature.mjs. data/drift is described in drift.mjs. */
import { Cards, clamp, fill, lens, mix, picture } from './stage.mjs';
import { chance, freePart, saying, shot } from './film.mjs';
import { develop, drawn, layOut, reach, slide, spring, tremble } from './nature.mjs';
import { margins, settle, turnPart } from './turn.mjs';
import { PIN } from './pin.mjs';

const SIZE = 56,
  BORDER = 0.945, // the part of a card that its photo covers
  ALL = 260, // on the table; after them the pizzas it learns from, and the new dishes
  TAUGHT = 30,
  NEW = 20,
  FLAG = ALL + TAUGHT + NEW,
  TAU = 2 * Math.PI;
const b = (n) => `<b>${n}</b>`;
/** The same pushed by a hand: it goes on for at least so long, loses the same speed in every moment and stands. How far, 0 to 1. */
const slid = (t, T) => 1 - (1 - clamp(t / T)) ** 2;

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.4,
  TWICE = 1.8, // two short sentences
  after = (t, long = READ) => +(t + long).toFixed(2);
const SEEN = 2.4, // An AI has seen 30 pizzas.
  WIDER = after(SEEN),
  LAY = WIDER + 1.4, // a hand lays down the others
  SET = LAY + 1.6, // the pin is pushed in
  STUCK = SET + 0.26,
  IDEA = STUCK + 0.6, // It puts a pin: its idea of pizza.
  AWAY = after(IDEA), // the photos are taken away
  UP = AWAY + 0.75, // one heavy move back
  DISHES = UP + 1.4, // all dishes are laid
  ALIKE = DISHES + 2.75, // Photos that look alike lie close together.
  ROUND = after(ALIKE), // a thread at the pin draws the circle
  PALE = ROUND + 1.05,
  COUNT = PALE + 0.85, // Search for pizza ... 22 of them
  LEARN = after(COUNT, TWICE), // Now it learns new dishes.
  PUSH = after(LEARN), // five handfuls are pushed in
  EVERY = 0.54,
  MOVED = PUSH + 3.05, // Everything has moved. Only the pin stays behind.
  ROUND2 = after(MOVED),
  PALE2 = ROUND2 + 1.05,
  COUNT2 = PALE2 + 0.85, // Now only 16
  AGAIN = after(COUNT2, TWICE), // 20 old photos are laid on top
  TIE = AGAIN + 0.95, // threads from them to the pin
  PULL = TIE + 0.95, // they pull it out
  STAND = PULL + 0.62,
  CLEAR = STAND + 0.34, // the photos are taken away again
  ROUND3 = CLEAR + 0.45,
  PALE3 = ROUND3 + 0.95,
  COUNT3 = PALE3 + 0.85,
  END = +after(COUNT3, TWICE).toFixed(1);
export const T = { SEEN, WIDER, LAY, SET, STUCK, IDEA, AWAY, UP, DISHES, ALIKE, ROUND, PALE, COUNT, LEARN, PUSH, MOVED, ROUND2, PALE2, COUNT2, AGAIN, TIE, PULL, STAND, CLEAR, ROUND3, PALE3, COUNT3, END };

/* ---------- a circle drawn with a thread ---------- */
const FIRST_ANGLE = -0.9;
/** A thread is held at the pin and at its end; the end goes round once and leaves the line. u: seconds. Returns { arc, end, radius }. */
function rounds(u, T_ = 1.0) {
  if (u <= 0) return null;
  const out = clamp(u / 0.2),
    r = 1 - (1 - out) ** 2, // it is pulled out
    go = reach(u - 0.18, T_ - 0.28, 0),
    back = clamp((u - T_ + 0.1) / 0.1);
  return { arc: [FIRST_ANGLE, FIRST_ANGLE + TAU * go], hand: back < 1 ? r * (1 - back * back) : 0, at: FIRST_ANGLE + TAU * go };
}
/** The line is a thread too: it is pulled off by its first end, faster and faster. */
const pulled = (u, T_ = 0.4) => clamp(u / T_) ** 2;
/** The pin on its way from one place to the other: pulled out, carried low, pushed in. u: seconds, T_: how long. [part of the way, height]. */
function carried(u, T_ = 0.62) {
  const v = clamp(u / T_);
  if (v <= 0 || v >= 1) return [+(v >= 1), 0];
  const go = reach(v - 0.16, 0.76, 0.02),
    out = clamp(v / 0.22),
    down = clamp((v - 0.76) / 0.24);
  return [go, 40 * (1 - (1 - out) ** 2) * (1 - down * down)];
}
const shaken = tremble({ swings: 9, T: 0.55 });

export class Pizza {
  /** D: drift.json */
  constructor(D) {
    this.D = D;
    this.R = D.radius;
    this.pizza = D.kind.map((k) => D.names[k] === 'Pizza');
    this.cards = new Cards(FLAG + 1);
    this.sets = [D.left[0], D.left.at(-1), D.moved].map((l) => new Set(l));
    this.left = D.left.map((l) => l.filter((i) => this.pizza[i]).length);
    this.again = D.moved.filter((i) => this.pizza[i]).length;
    this.facing = [FLAG]; // it turns with the camera, always towards us
    this.old = D.hand.photos; // those of the 30 that the visitor can show it
    this.kept = new Map(D.kept.map((k, n) => [k, n]));
    this.over = this.old.map(() => [0, 0]); // how far a photo under the hand is lifted, and how fast that changes
    this.length = END;
    this.chapters = [
      { name: 'Its idea of pizza', at: 0, still: AWAY - 0.05 },
      { name: 'Search for pizza', at: AWAY, still: LEARN - 0.1 },
      { name: 'It learns new dishes', at: LEARN, still: AGAIN - 0.05 },
      { name: 'Show it old photos', at: AGAIN, still: END - 0.05 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [SEEN, WIDER + 0.6, 'An AI has seen 30 photos of pizza.'],
      [IDEA, AWAY + 0.4, 'The pin marks what it thinks pizza looks like.'],
      [ALIKE, ROUND + 0.5, 'Photos that look alike to it lie close together.'],
      [COUNT, LEARN - 0.02, `Search for pizza and you get the closest 60.<br>${b(this.left[0])} of them are pizza.`],
      [LEARN, PUSH + 0.5, 'Then it learns 20 new dishes.'],
      [MOVED, ROUND2 + 0.4, 'All the photos have moved.<br>The pin has stayed where it was.'],
      [COUNT2, AGAIN + 0.5, `Now only ${b(this.left.at(-1))} of the 60 are pizza.<br>We show it 20 old pizza photos again.`],
      [COUNT3, END, `The pin moves to where the pizzas are.<br>Now ${b(this.again)} of the 60 are pizza.`],
    ];
    this.table();
    this.frame(1440, 900);
  }

  /* ---------- where the photos lie ---------- */
  /** Where the new dishes come in, and what they do to the photos. The places before and after: scripts/pizza-table.mjs. */
  table() {
    const spots = (this.spots = this.D.table.map((all) => Array.from({ length: ALL }, (_, i) => [all[2 * i], all[2 * i + 1]])));
    // where the handfuls of new dishes come in and how they come to lie, one over the other
    this.enter = [-60, 210, -215, 90, 330].map((y) => [-540, y - 40]);
    this.dish = Array.from({ length: NEW }, (_, n) => {
      const [x, y] = this.enter[Math.floor(n / 4)],
        k = n % 4;
      return [x + [-14, 26, -22, 18][k] + 10 * (chance(n, 3) - 0.5), y + [-47, -14, 17, 46][k] + 8 * (chance(n, 4) - 0.5)];
    });
    // what each handful does to each photo: it goes on a part of its way, the near ones first
    this.pushes = spots[0].map((p, i) => {
      const w = this.enter.map(([, y]) => Math.exp(-(((p[1] - y) / (150 + 0.3 * (p[0] + 600))) ** 2)) + 0.02),
        most = Math.max(...w),
        some = w.map((v) => (v < 0.34 * most ? 0 : v)),
        all = some.reduce((a, v) => a + v),
        total = Math.hypot(spots[1][i][0] - p[0], spots[1][i][1] - p[1]);
      return some.map((v, j) => {
        const far = Math.hypot(p[0] - this.enter[j][0], p[1] - this.enter[j][1]);
        return { part: v / all, start: PUSH + 0.16 + j * EVERY + far / 3600 + 0.035 * chance(i, j), T: Math.max(0.2, Math.sqrt((2 * total * v) / all / 2300)) * (0.85 + 0.5 * chance(i, 13 + j)), side: j < 4 ? 9 * (chance(i, 11 + j) - 0.5) : 0, spin: j < 4 ? 0.1 * (chance(i, 17 + j) - 0.5) : 0 };
      });
    });
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      turn = turnPart(w, h),
      // on a tall picture everything is turned: what lies to the right there lies above here
      at = (this.turn = tall ? (x, y) => [y, -x] : (x, y) => [x, y]),
      { D } = this;
    this.place = this.spots.map((all) => all.map((p) => at(...p)));
    this.step = at(...D.step);
    this.dishes = this.dish.map((p) => at(...p));
    // where the pin can stand so that exactly 60 places lie in the circle
    const last = this.place.at(-1);
    this.stands = Array.from({ length: 121 }, (_, k) => k / 100).filter((q) => last.filter((p) => this.within(p, q)).length === D.moved.length);
    this.tray = this.old.map((_, k) => {
      const [col, row] = [k % 5, Math.floor(k / 5)];
      return tall ? [(col - 2) * 130, 372 + row * 124] : [-412 - row * 116, (col - 2) * 122];
    });
    // a photo that is shown lies as far on the way of the pin as it alone takes it there, one beside the other across that way
    this.middle = this.old.map((_, k) => at(D.hand.along[k] * D.step[0], [-72, 104, -200, 136, -136, 72, -104, 168, 200, -168][k]));
    // the pizzas it learns from: round the place of the pin
    const round = (n, r0, from) => {
      const r = r0 * Math.sqrt(n + from),
        a = 2.45 + n * 2.39996;
      return [r * Math.cos(a), r * Math.sin(a)];
    };
    this.taught = Array.from({ length: TAUGHT }, (_, k) => round(k, 39, 1.6));
    // twenty of them come back: their middle is where the pin belongs now
    const again = Array.from({ length: D.kept.length }, (_, n) => round(n, 45, 1.9)),
      mean = [0, 1].map((k) => again.reduce((s, p) => s + p[k], 0) / again.length);
    this.back = again.map((p) => p.map((v, k) => v - mean[k] + this.step[k]));
    const [x0, y0] = this.taught[0],
      near = { x: 4, y: 6, zoom: tall ? fill(free, 440, 420) : fill(free, 540, 372), pitch: 43, yaw: 5, blur: 40, focus: [0, 0, 0] },
      one = { x: x0 + 1, y: y0 - 2, zoom: fill(free, 86, 74), pitch: 45, yaw: 14, blur: 62, focus: [x0, y0, 0] },
      // the circle, every photo in it, and at one side the room for the photos that the visitor can show
      all = settle(turn, free, ...(tall ? [650, 1060, { y: 27, blur: 12 }] : [1090, 668, { x: -42, blur: 12 }]));
    this.white = margins(turn, h);
    this.white.bottom += 22; // two lines of words stand under the film
    this.shots = [[0, one], [WIDER, one], [WIDER + 1.35, near], [UP, near], [UP + 1.38, all]];
    this.lay(w, h, near, all);
    if (this.time) this.now = this.after(this.shown);
    else this.reset();
    return free;
  }
  /** Everything that a hand lays down comes from the edge of the table where the visitor sits: there the picture ends. */
  lay(w, h, near, all) {
    const edge = (cam, u, more) => {
        const [x, y] = lens(cam, w, h, this.free).touch(w * u, h - 110);
        return [x, y + more];
      },
      two = (cam, more) => [edge(cam, 0.72, more), edge(cam, 0.28, more)];
    this.first = layOut(this.taught.slice(1), { hands: two(near, 60), every: 0.29, size: 7, seed: 3 });
    this.laid = layOut(this.place[0], { hands: two(all, 130), every: 0.112, size: 15, seed: 8 });
    this.second = layOut(this.back, { hands: two(all, 130).slice(0, 1), every: 0.2, size: 7, seed: 5 });
    this.shelf = layOut(this.tray, { hands: [this.tall ? edge(all, 0.5, 160) : edge(all, 0.12, 160)], every: 0.24, size: 4, seed: 6 });
    this.gone = this.tall ? [0, 900] : [-1000, 0]; // the edge over which the visitor's side of the table is cleared
  }
  /** Does a place lie in the circle when the pin has gone the part q of its way? */
  within([x, y], q) {
    return Math.hypot(x - q * this.step[0], y - q * this.step[1]) <= this.R;
  }

  /* ---------- the film ---------- */
  /** Where photo i lies at time t: { x, y, z, spin, ... }, or null before it is laid. */
  spot(i, t) {
    const own = this.laid[i],
      lies = 0.05 * (chance(i, 9) - 0.5);
    if (t <= DISHES + own.start) return null;
    if (t < PUSH) {
      const o = own.at(t - DISHES);
      o.spin += lies;
      return o;
    }
    const [a, z] = this.place.map((p) => p[i]),
      dx = z[0] - a[0],
      dy = z[1] - a[1],
      long = Math.hypot(dx, dy) || 1;
    let go = 0,
      side = 0,
      spin = 0,
      moves = false;
    for (const p of this.pushes[i]) {
      const u = slid(t - p.start, p.T),
        next = p.side ? slid(t - p.start - EVERY, p.T) : 0;
      if (!p.part) continue;
      go += p.part * u;
      side += p.side * (u - next); // a neighbour pushes it a little to the side, the next one back
      spin += p.spin * (u - next);
      moves ||= (u > 0 && u < 1) || (next > 0 && next < 1);
    }
    const rest = own.at(Infinity).spin;
    return { x: a[0] + dx * go - (dy / long) * side, y: a[1] + dy * go + (dx / long) * side, z: moves ? 0.5 + 2.5 * chance(i, 5) : 0, spin: rest + lies + spin, axis: 0, turn: 0, bend: 0, curl: 0 };
  }
  /** Print strength of photo i when the 60 closest are those of `set`: pizzas in full colour, the rest pale, and all paler outside. */
  strength(i, near) {
    return near ? (this.pizza[i] ? 1 : 0.42) : this.pizza[i] ? 0.4 : 0.17;
  }
  ink(i, t) {
    let was = 1,
      out = { ink: 1, rough: 0 };
    [PALE, PALE2, PALE3].forEach((at, k) => {
      const to = this.strength(i, this.sets[k].has(i)),
        from = at + 0.22 * chance(i, 6);
      if (t > from) out = develop(t - from, was, to, 0.62);
      was = to;
    });
    return out;
  }
  /** The pin: { q: how far on its way, z, lean }. */
  pinAt(t) {
    if (t < SET) return null;
    const pull = clamp((t - TIE - 0.62) / (PULL - TIE - 0.62)),
      [q, up] = carried(t - PULL),
      // it is pushed down from above, and stands at once
      z = t < STUCK ? 330 * (1 - ((t - SET) / (STUCK - SET)) ** 1.6) : up,
      shake = 0.085 * shaken.at(t - STUCK) + 0.085 * shaken.at(t - STAND),
      lean = t < STAND ? 0.13 * pull * pull * (1 - clamp((t - PULL - 0.35) / 0.2)) : 0,
      [sx, sy] = this.step,
      far = Math.hypot(sx, sy);
    return { q, z, lean: [(lean * sx) / far + shake * (t < PULL ? 0.8 : 1), (lean * sy) / far + shake * 0.45] };
  }
  /** The circle and the hand that draws it, at time t: { arc, hand, at }. */
  circleAt(t) {
    const parts = [[ROUND, PUSH], [ROUND2, PULL + 0.02], [ROUND3, Infinity]],
      k = parts.findLastIndex(([a]) => t >= a);
    if (k < 0) return null;
    const [from, off] = parts[k],
      c = rounds(t - from, 1);
    if (c && t > off) {
      const u = pulled(t - off);
      if (u >= 1) return null;
      c.arc = [c.arc[0] + TAU * u, c.arc[1]];
    }
    return c;
  }
  at(t, { calm = false } = {}) {
    const { cards, tall, step, big } = this,
      yours = t >= END;
    if (yours && calm) this.finish();
    const cam = shot(this.shots, t),
      pin = yours ? this.pinNow() : this.pinAt(t),
      ties = yours ? this.threads(pin) : this.pulls(t, pin),
      circle = yours ? this.circleNow() : this.circleAt(t),
      x = pin ? pin.q * step[0] : 0,
      y = pin ? pin.q * step[1] : 0,
      flat = { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, w: SIZE, h: SIZE, pw: BORDER, ph: BORDER, shade: 1, alpha: 1, ink: 1, rough: 0 };
    for (let i = 0; i < ALL; i++) {
      const o = yours ? this.lies(i) : this.spot(i, t);
      cards.set(i, o ? { ...flat, ...o, front: picture(0, i), own: 1.7 * i, ...(yours ? this.inkNow(i) : this.ink(i, t)) } : { alpha: 0 });
    }
    for (let k = 0; k < TAUGHT; k++) {
      const front = k || !big ? picture(0, ALL + k) : big[0],
        n = this.kept.get(k),
        [px, py] = this.taught[k],
        lies = 0.13 * (chance(k, 3) - 0.5);
      let o = null;
      if (yours) o = this.shown_(k);
      else if (t < UP) {
        // the first one lies there; the others are laid round it; two hands draw them all away
        const group = (py > 20 ? 0 : 0.13) + (px > 0 ? 0 : 0.07) + 0.05 * chance(k, 2),
          u = t - AWAY - group;
        if (!k) o = { x: px, y: py, spin: lies };
        else if (t > LAY + this.first[k - 1].start) o = this.first[k - 1].at(t - LAY);
        if (o && k) o.spin += lies;
        if (o && u > 0) {
          const g = drawn([-0.45 * px + (px > 0 ? 120 : -120), 640], 0.5, 0.5 * (chance(k, 7) - 0.5)).at(u);
          o = { ...o, x: o.x + g.x, y: o.y + g.y, spin: o.spin + g.spin, z: 0.5 + 3 * chance(k, 4), alpha: +(u < 0.5) };
        }
      } else if (n !== undefined && t > AGAIN + this.second[n].start && t < ROUND3) {
        // twenty of them come back, round the place where the pin belongs now
        o = this.second[n].at(t - AGAIN);
        o.z += 0.6 + 0.03 * n;
        o.spin += lies;
        const u = t - CLEAR - 0.05 * chance(k, 8);
        if (u > 0) {
          const g = drawn([-0.4 * (o.x - x), (this.tall ? 1100 : 760)], 0.4, 0.5 * (chance(k, 7) - 0.5)).at(u);
          o = { ...o, x: o.x + g.x, y: o.y + g.y, spin: o.spin + g.spin, alpha: +(u < 0.4) };
        }
      }
      cards.set(ALL + k, o ? { ...flat, ...o, front } : { alpha: 0 });
    }
    for (let n = 0; n < NEW; n++) {
      const j = Math.floor(n / 4),
        [px, py] = this.dishes[n],
        go = yours ? this.cleared(px, py, 0) : [0, 0],
        u = slid(t - PUSH - j * EVERY - 0.01 * (n % 4), 0.4) - 1,
        far = u * (430 + 40 * chance(n, 2));
      cards.set(ALL + TAUGHT + n, {
        ...flat, x: px + (tall ? 0 : far) + go[0], y: py - (tall ? far : 0) + go[1], z: 0.7 + 0.8 * (n % 4) + (n % 3) * 0.1, spin: 0.22 * (chance(n, 5) - 0.5) - 0.3 * u * (chance(n, 6) - 0.5),
        alpha: +(t > PUSH && !(yours && (!this.fresh || this.time > 0.9))), front: picture(0, ALL + TAUGHT + n), own: n, ...develop(t - PALE2 - 0.2 * chance(n), 1, 0.17, 0.6),
      });
    }
    // the small flag stands at the pin and always faces us; far away it is larger, so that it can always be read
    const lean = (cam.pitch * Math.PI) / 180,
      larger = (1 + (1.6 / cam.zoom) ** 4) ** 0.25,
      above = 1 - clamp(cam.pitch / 40), // beside its head; seen from above over it, so that it never hides where the pin can go
      head = pin && [x + pin.lean[0] * PIN.high, y + pin.lean[1] * PIN.high];
    cards.set(FLAG, pin ? { x: head[0] + (tall ? -35 : 35 * (1 - above)) * larger, y: head[1] - 2 * Math.cos(lean) - (tall ? 0 : 23 * larger * above), z: pin.z + PIN.high - 24 * Math.sin(lean) - 3, w: 48 * larger, h: 21 * larger, axis: Math.PI / 2, turn: lean, spin: 0, front: this.flag ?? -1, ink: 1, pw: 1, ph: 1, alpha: 1, shade: 0.5 } : { alpha: 0 });
    const say = yours ? { text: this.told(), alpha: this.ready, key: this.ready ? 'yours' + this.shown : 'wait', loud: this.told().replace(/<\/?b>/g, '') } : saying(this.lines, t);
    return {
      cam, cards, floor: 1, white: this.white, say,
      ...(pin && { pin: { x, y, z: pin.z, lean: pin.lean, big: larger } }),
      ...(circle && { circle: [x, y, this.R, ...circle.arc], ...(circle.hand > 0 && { hand: [x + this.R * circle.hand * Math.cos(circle.at), y + this.R * circle.hand * Math.sin(circle.at)] }) }),
      ...(ties.length && { ties }),
      live: yours && this.time < this.stay,
    };
  }
  /** The threads from the twenty photos to the pin: each is drawn from its photo, hangs loose, and tightens. */
  pulls(t, pin) {
    if (t <= TIE || t >= CLEAR) return [];
    return this.back.map((p, n) => {
      const from = TIE + 0.12 * chance(n, 3),
        x = pin.q * this.step[0],
        y = pin.q * this.step[1];
      return this.tie(p, [x, y], clamp((t - from) / 0.3), clamp((t - from - 0.38) / 0.2), n, clamp((t - STAND - 0.12) / 0.18));
    }).filter(Boolean);
  }
  /** One thread from a photo to the pin. out: how far it is drawn out, tight: how tight it is, off: how far it is pulled back. */
  tie([x, y], [X, Y], out, tight, n, off = 0) {
    const go = (1 - (1 - out) ** 2) * (1 - off * off);
    return go > 0.01 ? [x, y, mix(x, X, go), mix(y, Y, go), (n % 2 ? 1 : -1) * (0.09 + 0.05 * chance(n, 5)) * out * (1 - tight) ** 2] : null;
  }

  /* ---------- your turn ---------- */
  /** What the film leaves, before the hand has cleared the table: nothing has been shown yet. */
  reset() {
    this.shown = []; // which of the old photos, in the order in which they were shown
    this.time = 0; // seconds since the last change
    this.fresh = true; // the table is being cleared and the photos are laid out
    this.photos = this.tray.map((p) => ({ at: p, to: p, t: 9, out: false }));
    this.over.forEach((o) => o.fill(0));
    this.hover_ = -1;
    this.now = this.after(this.shown);
    this.from = { q: 1, at: this.place.at(-1), inks: Array.from({ length: ALL }, (_, i) => this.strength(i, this.sets[2].has(i))), arc: [0, TAU] };
  }
  /** Which 60 are closest when these old photos have been shown. All in whole numbers, so nothing depends on the computer. */
  closest(shown) {
    const { start, by } = this.D.hand,
      n = Math.max(1, shown.length),
      near = start.map((s, i) => n * s + shown.reduce((sum, k) => sum + by[k][i], 0));
    return near.map((_, i) => i).sort((i, j) => near[j] - near[i] || i - j).slice(0, this.D.moved.length);
  }
  /** Then: { q: where the pin stands, count: of pizzas in the circle, at: the place of every photo, near }. The photos that come into the
   * circle change places with those that leave it. */
  after(shown) {
    const { along } = this.D.hand,
      way = shown.length ? shown.reduce((s, k) => s + along[k], 0) / shown.length : 0,
      q = this.stands.reduce((a, b) => (Math.abs(b - way) < Math.abs(a - way) ? b : a)),
      near = new Set(this.closest(shown)),
      spots = this.place.at(-1),
      at = [...spots],
      go = [],
      come = [];
    spots.forEach((p, i) => this.within(p, q) !== near.has(i) && (near.has(i) ? come : go).push(i));
    // the shortest ways first
    const pairs = come.flatMap((i) => go.map((j) => [Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1]), i, j])).sort((a, b) => a[0] - b[0]),
      done = new Set();
    for (const [, i, j] of pairs) {
      if (done.has(i) || done.has(j)) continue;
      done.add(i).add(j);
      [at[i], at[j]] = [spots[j], spots[i]];
    }
    return { q, at, near, count: [...near].filter((i) => this.pizza[i]).length };
  }
  /** When what happens, in seconds since the last change: the line is pulled off, the pin moves, the photos change places, the circle is drawn, they answer. */
  get when() {
    const pin = this.fresh ? 0.25 : 0.82;
    return { off: 0, pin, stands: pin + 0.62, swap: pin + 0.3, round: this.fresh ? 1.25 : pin + 0.75, pale: this.fresh ? 2.2 : pin + 1.5, said: this.fresh ? 2.95 : pin + 2.1 };
  }
  get stay() {
    return this.when.said + 0.25;
  }
  /** How far the words are there: all has come to rest. */
  get ready() {
    return clamp((this.time - this.when.said) / 0.2);
  }
  pinNow() {
    const { pin, stands } = this.when,
      { q: a } = this.from,
      { q } = this.now,
      stays = a === q,
      [go, up] = stays ? [1, 0] : carried(this.time - pin),
      way = Math.sign(q - a),
      tight = stays ? 0 : 0.1 * clamp((this.time - pin + 0.14) / 0.14) ** 2 * (1 - clamp((this.time - pin - 0.3) / 0.25)),
      shake = stays ? 0 : 0.085 * shaken.at(this.time - stands),
      left = (1 - clamp(this.time / 0.1)) ** 2, // it was taken away from it on its way: it is set down there first
      [lx, ly, lz] = this.from.pin ?? [0, 0, 0],
      [sx, sy] = this.step,
      far = Math.hypot(sx, sy);
    return { q: mix(a, q, go), z: up + lz * left, lean: [(tight * way * sx) / far + shake + lx * left, (tight * way * sy) / far + 0.45 * shake + ly * left] };
  }
  circleNow() {
    const { round } = this.when,
      { arc } = this.from;
    if (this.time >= round) return rounds(this.time - round, 0.85);
    const u = pulled(this.time, 0.3);
    return arc && u < 1 ? { arc: [mix(arc[0], arc[1], u), arc[1]], hand: 0, at: 0 } : null;
  }
  inkNow(i) {
    return develop(this.time - this.when.pale - 0.14 * chance(i, 6), this.from.inks[i], this.strength(i, this.now.near.has(i)), 0.46);
  }
  /** How far something at x, y has been drawn aside: where the old photos are laid out the table is cleared. */
  cleared(x, y, i) {
    if (this.tall ? y < 338 : x > -338) return [0, 0];
    const u = this.fresh ? clamp((this.time - 0.05 - 0.12 * chance(i, 8)) / 0.5) ** 2 : 1;
    return [this.gone[0] * u, this.gone[1] * u];
  }
  /** Where photo i lies now. */
  lies(i) {
    const at = (p) => ((g) => [p[0] + g[0], p[1] + g[1]])(this.cleared(p[0], p[1], i)),
      a = this.from.at[i],
      z = this.now.at[i],
      seen = (x, y) => +(Math.abs(x) < 1100 && Math.abs(y) < 1000), // beyond that it lies far outside the window
      spin = this.laid[i].at(Infinity).spin + 0.05 * (chance(i, 9) - 0.5);
    if (a[0] === z[0] && a[1] === z[1]) {
      const [x, y] = at(z);
      return { x, y, spin, alpha: seen(x, y), z: x === z[0] && y === z[1] ? 0 : 0.5 + 2 * chance(i, 5) };
    }
    const [A, Z] = [a[2] ? a : at(a), at(z)],
      u = slid(this.time - this.when.swap - 0.2 * chance(i), Math.min(0.62, Math.sqrt((2 * Math.hypot(Z[0] - A[0], Z[1] - A[1])) / 2600)));
    return { x: mix(A[0], Z[0], u), y: mix(A[1], Z[1], u), z: u > 0 && u < 1 ? 0.41 + 0.15 * chance(i, 5) : 0, spin, alpha: seen(mix(A[0], Z[0], u), mix(A[1], Z[1], u)) };
  }
  /** Old photo k of the 30: in the visitor's tray, or on its way over the table; { x, y, z, spin, ... } or null. */
  shown_(k) {
    const n = this.old.indexOf(k);
    if (n < 0) return null;
    const { at, to, t } = this.photos[n],
      size = { w: this.tall ? 112 : 100, h: this.tall ? 112 : 100 },
      lies = 0.03 * (chance(n, 3) - 0.5);
    if (this.fresh) {
      const own = this.shelf[n],
        s = this.time - 0.5;
      if (s <= own.start) return null;
      const o = own.at(s);
      return { ...o, ...size, z: o.z + 0.6, spin: o.spin + lies };
    }
    const go = slide({ to: [to[0] - at[0], to[1] - at[1]] }),
      o = go.at(t),
      up = this.over[n][0];
    return { x: at[0] + o.x, y: at[1] + o.y, z: 0.6 + 0.05 * n + (t < go.T ? 2 : 0), spin: lies + 0.09 * (chance(n, 4) - 0.5) * Math.sin(Math.PI * clamp(t / (go.T || 1))), ...size, axis: 0, curl: 0.3 * up, len: 0.5 };
  }
  /** Seconds that a photo needs over the table. */
  far(n) {
    const { at, to } = this.photos[n];
    return slide({ to: [to[0] - at[0], to[1] - at[1]] }).T;
  }
  /** The threads from the photos that are shown to the pin. */
  threads(pin) {
    const X = pin.q * this.step[0],
      Y = pin.q * this.step[1];
    return this.photos.map((p, n) => {
      const u = p.t - this.far(n);
      if (p.out ? u <= 0 : p.t > 0.15 || !p.tied) return null;
      const o = this.shown_(this.old[n]);
      return this.tie([o.x, o.y], [X, Y], p.out ? clamp(u / 0.18) : 1, p.out ? clamp((u - 0.16) / 0.12) : 1, n, p.out ? 0 : clamp(p.t / 0.15));
    }).filter(Boolean);
  }
  told() {
    const n = this.shown.length,
      { count } = this.now;
    if (!n) return 'The AI now finds fewer pizzas. How many old photos does it need?';
    return `With ${b(n)} old photo${n > 1 ? 's' : ''}, ${b(count)} of the 60 are pizza. ${count < this.left[0] ? 'That is not enough yet' : 'That is enough'}: at first it was ${b(this.left[0])}.`;
  }
  /** Shows the AI old photo n, or takes it back. */
  show(n) {
    this.change(this.shown.includes(n) ? this.shown.filter((k) => k !== n) : [...this.shown, n]);
  }
  /** These are shown now. From where everything is just then it goes to where it belongs. */
  change(shown) {
    if (this.fresh) this.finish();
    const pin = this.pinNow(),
      line = this.circleNow(),
      from = { q: pin.q, pin: [...pin.lean, pin.z], at: this.now.at.map((_, i) => this.resting(i)), inks: this.now.at.map((_, i) => this.inkNow(i).ink), arc: line?.arc };
    this.photos.forEach((p, n) => {
      const out = shown.includes(n);
      if (out === p.out) return;
      const o = this.shown_(this.old[n]);
      Object.assign(p, { at: [o.x, o.y], to: out ? this.middle[n] : this.tray[n], tied: p.out && p.t > this.far(n), t: 0, out });
      this.over[n].fill(0);
    });
    this.shown = shown;
    this.from = from;
    this.now = this.after(shown);
    this.time = 0;
    this.speak?.();
  }
  /** The place on the whole table, as if nothing had been cleared, from which photo i goes on. */
  resting(i) {
    const o = this.lies(i),
      z = this.now.at[i],
      [gx, gy] = this.cleared(...z, i);
    if (Math.abs(o.x - z[0] - gx) + Math.abs(o.y - z[1] - gy) < 0.01) return z;
    const a = this.from.at[i];
    return this.time <= this.when.swap ? a : [o.x, o.y, true]; // true: it is there on the screen
  }
  /** All that is on its way is there. */
  finish() {
    this.time = Math.max(this.time, 9);
    this.fresh = false;
    this.photos.forEach((p) => (p.t = Math.max(p.t, 9)));
  }
  tick(dt, t) {
    if (t < END) {
      if (this.time || !this.fresh) this.reset();
      return false;
    }
    let live = this.time < this.stay;
    if (live) this.time += dt;
    else if (this.fresh) this.finish();
    for (const p of this.photos) p.t += dt;
    this.over.forEach((o, n) => {
      const to = +(n === this.hover_ && !this.photos[n].out);
      if (o[0] === to && !o[1]) return;
      [o[0], o[1]] = spring(o, to, dt, 3.2, 0.75);
      live = true;
    });
    return live;
  }
  /** The old photo under the pointer, or -1: those on top first. */
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    return this.photos.findLastIndex(({ to: [a, c], out }) => Math.abs(x - a) < (out ? 50 : 58) && Math.abs(y - c) < (out ? 50 : 61));
  }
  hover(e, lens, t) {
    if (t < END || this.fresh) return '';
    const n = this.find(e, lens);
    this.hover_ = e.pointerType === 'mouse' ? n : -1;
    return n < 0 ? '' : 'pointer';
  }
  tap(e, lens, t) {
    if (t < END) return false;
    const n = this.find(e, lens);
    if (n >= 0) this.show(n);
    return true;
  }
  key(e, t) {
    if (t < END) return false;
    if (e.key === 'ArrowUp') this.another();
    else if (e.key === 'ArrowDown' && this.shown.length) this.show(this.shown.at(-1));
    else return e.key === 'ArrowDown';
    return true;
  }
  /** Shows it one more; after the last one it begins anew. */
  another() {
    const n = this.old.findIndex((_, k) => !this.shown.includes(k));
    this.change(n >= 0 ? [...this.shown, n] : []);
  }

  /** The card of the home sheet turns into the first pizza. */
  get door() {
    const [x, y] = this.taught[0];
    return { x, y, w: SIZE };
  }
}
