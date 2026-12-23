/* The film of the pizza, as a pure function of time. A pin stands for what the AI remembers of pizza, a circle round it holds the
 * 60 of 1,440 photos that are nearest to it, exactly as measured after each lesson. The places are laid out for the eye: who is in
 * the circle is exact, nearer to the pin means more alike as far as there is room, and nothing else is meant.
 * In the end the pin stands at its old place again, and the visitor shows the AI old photos: with each the pin moves by the average way
 * that the photos shown have moved, and the 60 closest are counted anew.
 * data/drift is described in drift.mjs. */
import { Cards, clamp, fill, flip, mix, picture } from './stage.mjs';
import { chance, during, freePart, glide, part, saying, settled, shot } from './film.mjs';
import { PIN } from './pin.mjs';

const SIZE = 56,
  BORDER = 0.945, // the part of a card that its photo covers
  ALL = 260, // on the floor; after them the pizzas it learns from, and the new dishes
  TAUGHT = 30,
  NEW = 20,
  FLAG = ALL + TAUGHT + NEW,
  FLOWN = ALL + TAUGHT, // in your turn: a shown photo on its way to the pin
  SHOWN = FLOWN + 10, // the blue border of one that was shown
  MOVES = 2.1; // so long the pin and the photos move after a photo is shown
const b = (n) => `<b>${n}</b>`;

/* ---------- the times ---------- */
const FALL = 2.5, // the other pizzas come; until then the title stands
  SET = 5.5, // the pin is set
  GO = 7.8, // the photos go
  LAND = 8.8, // all dishes come
  OPEN = 10.6, // the circle opens
  LEARN = 15.8, // the camera goes near to one pizza
  WAVES = [18.1, 19.4, 20.7, 22, 23.5], // four new dishes come, and with them every photo moves
  LAST = WAVES[4],
  BACK = 26.9, // and the camera goes up again
  KEEP = 29.2, // the old photos come back
  PULL = 31.2, // the pin is pulled out
  STAND = 32.9, // and stands again
  END = 36.5;
export const T = { learn: LEARN, keep: KEEP, end: END };

export class Pizza {
  /** D: drift.json */
  constructor(D) {
    this.D = D;
    this.R = D.radius;
    this.pizza = D.kind.map((k) => D.names[k] === 'Pizza');
    this.tart = D.kind.map((k) => D.names[k] === 'Tart');
    this.inside0 = new Set(D.left[0]);
    this.cards = new Cards(FLAG + 1);
    this.lessons = D.at.length; // six, four dishes each
    this.left = D.left.map((l) => l.filter((i) => this.pizza[i]).length);
    this.again = D.moved.filter((i) => this.pizza[i]).length;
    this.old = D.hand.photos; // those of the 30 that the visitor can show it
    this.hero = 20; // the pizza that the eye follows: inside until the last four dishes come, then outside
    this.guest = 225; // a tart that is inside after them
    this.kept = new Map(D.kept.map((k, n) => [k, n]));
    this.over = new Float32Array(this.old.length); // how far a photo under the hand is lifted
    this.length = END;
    this.chapters = [
      { name: 'Its idea of pizza', at: 0, still: 7.6 },
      { name: 'Search for pizza', at: 8.3, still: 15 },
      { name: 'It learns new dishes', at: LEARN, still: 26.6 },
      { name: 'Show it old photos', at: KEEP, still: 35.7 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [2.6, 5.1, 'An AI has seen 30 pizzas.'],
      [5.4, 8.0, 'It puts a pin: its idea of pizza.'],
      [8.4, 10.7, 'Photos that look alike lie close together.'],
      [10.9, 13.1, 'Search for pizza: the 60 closest.'],
      [13.3, 15.3, `${b(this.left[0])} of the 60 are pizza.`],
      [15.5, 17.9, 'Tarts look like pizza to it, too.'],
      [18.2, 20.9, 'Now it learns new dishes. Everything moves.'],
      [21.1, 23.3, 'Only the pin stays behind.'],
      [24.6, 27.0, 'This pizza is out. A tart is in.'],
      [27.3, 29.4, `Now only ${b(this.left.at(-1))} of the 60 are pizza.`],
      [29.5, 31.6, 'Show it 20 old photos again.'],
      [31.8, 34.1, `The pin finds its place: ${b(this.again)} of 60.`],
      [34.3, 36.5, `More than the first ${b(this.left[0])}: the AI sees better.`],
    ];
    this.frame(1440, 900);
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      // on a tall picture everything is turned: what lies to the right there lies above here
      at = (this.turn = tall ? (x, y) => [y, -x] : (x, y) => [x, y]),
      { D } = this;
    this.place = D.at.map((all) => Array.from({ length: ALL }, (_, i) => at(all[2 * i], all[2 * i + 1])));
    this.step = at(...D.step);
    // where the pin can stand so that exactly 60 places lie in the circle
    const last = this.place.at(-1);
    this.stands = Array.from({ length: 121 }, (_, k) => k / 100).filter((q) => last.filter((p) => this.within(p, q)).length === D.moved.length);
    this.tray = this.old.map((_, k) => {
      const [col, row] = [k % 5, Math.floor(k / 5)];
      return tall ? [(col - 2) * 130, 372 + row * 124] : [-412 - row * 116, (col - 2) * 122];
    });
    this.piles = Array.from({ length: 4 }, (_, k) => at(438, -224 + k * 70));
    // the pizzas it learns from: round the place of the pin
    this.taught = Array.from({ length: TAUGHT }, (_, k) => {
      const r = 39 * Math.sqrt(k + 1.6),
        a = 2.45 + k * 2.39996;
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    const [x0, y0] = this.taught[0],
      near = (x, y, W, H, [fx, fy], o) => {
        const [X, Y] = at(x, y);
        return { x: X, y: Y, zoom: tall ? fill(free, H, W) : fill(free, W, H), pitch: tall ? 24 : 33, blur: 15, focus: [fx, fy, 0], ...o };
      },
      hero = (k) => this.place[k][this.hero],
      over = { zoom: fill(free, 668, 668), blur: 12 }, // the circle and every photo in it
      both = tall ? settled(free, tall, 650, 1060, { y: 27, blur: 12 }) : { x: -42, y: 0, zoom: fill(free, 1090, 668), blur: 12 }, // and the photos that the visitor can show
      half = { ...over, x: this.step[0] / 2, y: this.step[1] / 2, zoom: tall ? fill(free, 668, 850) : over.zoom },
      again = { ...half, pitch: tall ? 14 : 24, zoom: half.zoom * (tall ? 1 : 1.12) };
    this.shots = [
      [0, { x: x0, y: y0 - 2, zoom: fill(free, 78, 70), pitch: 47, yaw: 17, blur: 62, focus: [x0, y0, 0] }],
      [2.6, { x: x0 + 2, y: y0 - 2, zoom: fill(free, 92, 78), pitch: 45, yaw: 14, blur: 62, focus: [x0, y0, 0] }],
      [SET + 0.4, { x: 4, y: -14, zoom: tall ? fill(free, 320, 420) : fill(free, 520, 330), pitch: 43, yaw: 5, blur: 40, focus: [0, 0, 0] }],
      [GO, { x: 4, y: -14, zoom: tall ? fill(free, 300, 400) : fill(free, 480, 310), pitch: 41, yaw: 1, blur: 40, focus: [0, 0, 0] }],
      [OPEN + 0.5, over],
      [LEARN, over],
      [WAVES[0] + 0.1, near(150, -112, 640, 330, hero(0), { yaw: tall ? 0 : -8 })],
      [WAVES[3] + 1.2, near(196, -118, 590, 300, hero(4), { yaw: tall ? 0 : -3 })],
      // with it over the line
      [LAST + 1.9, near(170, tall ? -116 : -128, 470, tall ? 304 : 292, hero(5), { yaw: tall ? 0 : 3, blur: 13 })],
      [BACK - 0.2, near(170, tall ? -116 : -130, 458, tall ? 300 : 286, hero(5), { yaw: tall ? 0 : 5, blur: 13 })],
      [BACK + 2, over],
      [KEEP, over],
      [KEEP + 2.2, again],
      [STAND - 0.4, again],
      [END - 0.6, both],
    ];
    if (this.come) Object.assign(this, { now: (this.now = this.after(this.shown)), from: { q: this.now.q, at: this.now.at } });
    else this.reset();
    return free;
  }
  /** When photo i starts on its way after lesson j; the one we follow never first, so that the others are seen to move too. */
  leaves(i, j) {
    return WAVES[j] + 0.42 + (i === this.hero ? 0.12 : 0.22 * chance(i));
  }
  /** Where photo i lies at time t: it goes from one measured place to the next. */
  spot(i, t) {
    let k = 0,
      u = 0;
    for (let j = 0; j < this.lessons - 1; j++) {
      const from = this.leaves(i, j),
        long = j === 4 && i === this.hero ? 1.5 : 1.1;
      if (t > from) {
        k = j;
        u = glide(t, from, from + long);
      }
    }
    const a = this.place[k][i],
      z = this.place[k + 1][i];
    return [mix(a[0], z[0], u), mix(a[1], z[1], u), u > 0 && u < 1 ? 16 * u * (1 - u) * (0.4 + chance(i, 2)) : 0];
  }
  /** Does a place lie in the circle when the pin has gone the part q of its way? */
  within([x, y], q) {
    return Math.hypot(x - q * this.step[0], y - q * this.step[1]) <= this.R;
  }
  /** The pin: how far on its way to the new place, and how high above the floor. */
  pinAt(t) {
    if (t >= END) {
      const u = this.since;
      return [mix(this.from.q, this.now.q, glide(u, 0.35, 1.15)), this.from.q === this.now.q ? 0 : 46 * glide(u, 0.2, 0.6) * (1 - glide(u, 0.9, 1.3))];
    }
    if (t < PULL) return [0, 760 * (1 - glide(t, SET, SET + 0.85)) ** 1.6];
    return [glide(t, PULL + 0.35, STAND - 0.25), 88 * glide(t, PULL, PULL + 0.75) * (1 - glide(t, STAND - 0.6, STAND))];
  }
  at(t) {
    const { cards, tall, R, step } = this,
      [q, z] = this.pinAt(t),
      x = q * step[0],
      y = q * step[1],
      open = glide(t, OPEN, OPEN + 1.5),
      cam = shot(this.shots, t),
      follow = glide(t, LEARN + 0.6, LEARN + 2) * (1 - glide(t, BACK, BACK + 1.4)),
      back = glide(t, KEEP + 0.3, KEEP + 1.6) * (1 - glide(t, STAND - 0.2, STAND + 0.9));
    let one;
    const tarts = during(t, 15.3, 18.3, 0.7), // what else looks like pizza to it
      yours = t >= END;
    for (let i = 0; i < ALL; i++) {
      const [px, py, up] = yours ? this.lies(i) : this.spot(i, t),
        r = Math.hypot(px, py),
        late = LAND + r / 620 + 0.22 * chance(i, 1),
        down = part(t, late, late + 0.8);
      cards.set(i, {
        x: px, y: py, z: up + 260 * (1 - glide(down, -0.6, 1)), w: SIZE, h: SIZE, spin: 0, axis: Math.PI / 2, turn: -0.5 * (1 - glide(down, 0, 1)),
        alpha: clamp(down * 5), front: picture(0, i), pw: BORDER, ph: BORDER, shade: 1,
        ink: this.ink(i, open, clamp(0.5 + (R - Math.hypot(px - x, py - y)) / 16)) * (1 - 0.6 * back) * (i === this.hero ? 1 : 1 - 0.5 * follow),
      });
      if (yours) cards.set(i, { alpha: 1 - this.come * this.under(px, py) });
      if (i === this.guest) {
        const seen = glide(t, LAST + 0.2, LAST + 1.2) * (1 - glide(t, BACK + 0.4, BACK + 1.8));
        cards.set(i, { ink: mix(cards.get(i, 'ink'), 1, seen), z: cards.get(i, 'z') + 5 * seen, ...(this.big && { front: this.big[2] }) });
      }
      if (tarts && this.tart[i] && open === 1 && this.inside0.has(i)) cards.set(i, { ink: mix(cards.get(i, 'ink'), 1, tarts), z: cards.get(i, 'z') + 6 * tarts });
      if (i !== this.hero) continue;
      // the one the eye follows, a little above the others, tied to the pin
      one = [px, py, r];
      cards.set(i, { frame: follow, z: cards.get(i, 'z') + 7 * follow, ink: mix(cards.get(i, 'ink'), 1, follow), ...(this.big && { front: this.big[1] }) });
    }
    for (let k = 0; k < TAUGHT; k++) {
      const [px, py] = this.taught[k],
        n = this.kept.get(k),
        from = FALL + 2.6 * Math.sqrt(k / TAUGHT) + 0.15 * chance(k),
        u = k ? part(t, from, from + 0.85) : 1,
        off = GO + 0.5 * (Math.hypot(px, py) / 215) + 0.25 * chance(k),
        v = glide(t, off, off + 0.95);
      let o = { x: px, y: py, z: 330 * (1 - glide(u, -0.6, 1)) + 300 * v, alpha: clamp(u * 6) * (1 - glide(v, 0.25, 1)), turn: -0.55 * (1 - glide(u, 0, 1)) };
      if (t > KEEP) {
        // twenty of them come back, round the place where the pin belongs now
        if (n === undefined) o.alpha = 0;
        else {
          const at = KEEP + 0.2 + 0.06 * n,
            w = part(t, at, at + 0.85),
            go = STAND - 0.25 + 0.03 * n,
            f = glide(t, go, go + 0.9),
            r = 34 * Math.sqrt(n + 1.9),
            a = 2.45 + n * 2.39996;
          o = { x: step[0] + r * Math.cos(a), y: step[1] + r * Math.sin(a), z: 3 + 300 * (1 - glide(w, -0.6, 1)) + 300 * f, alpha: clamp(w * 6) * (1 - glide(f, 0.25, 1)), turn: -0.55 * (1 - glide(w, 0, 1)) };
        }
      }
      cards.set(ALL + k, { ...o, w: SIZE, h: SIZE, axis: Math.PI / 2, spin: (chance(k, 3) - 0.5) * 0.24, front: k || !this.big ? picture(0, ALL + k) : this.big[0], pw: BORDER, ph: BORDER, ink: 1, shade: 1 - v });
    }
    for (let n = 0; n < NEW; n++) {
      // four at a time from beyond the edge, each on the pile of its row
      const k = n % 4,
        at = WAVES[Math.floor(n / 4)] - 0.55 + 0.1 * k,
        u = glide(t, at, at + 1),
        gone = glide(t, BACK + 0.1 * k, BACK + 1.4 + 0.1 * k),
        [px, py] = this.piles[k],
        far = 420 * (1 - u) + 500 * gone;
      cards.set(ALL + TAUGHT + n, {
        x: px + (tall ? 0 : far), y: py - (tall ? far : 0), z: 12 + 1.5 * Math.floor(n / 4) + 90 * (1 - u) + 60 * gone, w: 64, h: 64, spin: (chance(n, 5) - 0.5) * 0.2, axis: Math.PI / 2, turn: 0,
        alpha: clamp(u * 8) * (1 - gone), front: picture(0, ALL + TAUGHT + n), pw: BORDER, ph: BORDER, ink: 1,
      });
    }
    // the small flag stands at the pin and always faces us
    const there = clamp((t - SET) * 6),
      lean = (cam.pitch * Math.PI) / 180;
    // far away they are larger, so that they can always be read
    const big = (1 + (1.6 / cam.zoom) ** 4) ** 0.25;
    const way = glide(t, END - 0.7, END);
    // beside its head; in your turn above it, so that it never hides where the pin can go
    const side = (tall ? -35 : 35 * (1 - way)) * big,
      rise = tall ? 0 : 23 * big * way;
    cards.set(FLAG, { x: x + side, y: y - 2 * Math.cos(lean) - rise, z: z + PIN.high - 24 * Math.sin(lean) - 3, w: 48 * big, h: 21 * big, axis: Math.PI / 2, turn: lean, spin: 0, front: this.flag?.[0] ?? -1, ink: 1, pw: 1, ph: 1, alpha: there, shade: 0.5 });
    if (yours) this.shelf(x, y);
    return {
      cam, cards, floor: 1,
      ...(way > 0 && { white: { top: way * (tall ? 82 : 70), bottom: tall ? 142 + 88 * way : 132 + 30 * way, soft: 34 - 20 * way } }),
      pin: { x, y, z, alpha: there, big },
      tie: follow > 0 && [x, y, one[0], one[1], follow, glide(one[2], R - 14, R + 14)],
      circle: open > 0 && [x, y, Math.max(1, R * open), clamp(open * 4)],
      old: way > 0 && [0, 0, x, y, way * glide(Math.hypot(x, y), 8, 30)],
      say: yours ? { text: this.told(), alpha: 1, key: 'yours', loud: this.told().replace(/<\/?b>/g, '') } : saying(this.lines, t),
    };
  }
  /** Print strength: pizzas in full colour, the rest pale; and all a little stronger inside the circle. */
  ink(i, open, inside) {
    return mix(1, this.pizza[i] ? mix(0.82, 1, inside) : mix(0.2, 0.42, inside), glide(open, 0.1, 0.9));
  }

  /* ---------- your turn ---------- */
  /** Back to where the pin was left behind: nothing has been shown yet. */
  reset() {
    this.shown = []; // which of the old photos, in the order in which they were shown
    this.fly = this.old.map(() => 1); // 0 to 1: how far each is on its way to the pin
    this.now = null;
    this.from = { q: 1, at: null }; // the pin goes back from where the film left it
    this.since = 0; // seconds since the last change
    this.come = 0; // how far the old photos have come
    this.hover_ = -1;
    this.over.fill(0);
    this.now = this.after(this.shown);
  }
  /** Which 60 are closest when these old photos have been shown. All in whole numbers, so nothing depends on the computer. */
  closest(shown) {
    const { start, by } = this.D.hand,
      n = Math.max(1, shown.length),
      near = start.map((s, i) => n * s + shown.reduce((sum, k) => sum + by[k][i], 0));
    return near.map((_, i) => i).sort((i, j) => near[j] - near[i] || i - j).slice(0, this.D.moved.length);
  }
  /** Then: { q: where the pin stands, count: of pizzas in the circle, at: the place of every photo }. The photos that come into the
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
    return { q, at, count: [...near].filter((i) => this.pizza[i]).length };
  }
  /** Where photo i lies now, and how high. */
  lies(i) {
    const to = this.now.at[i],
      from = this.from.at?.[i] ?? this.place.at(-1)[i];
    if (from[0] === to[0] && from[1] === to[1]) return [...to, 0];
    const late = 0.75 + 0.35 * chance(i),
      u = glide(this.since, late, late + 0.95);
    return [mix(from[0], to[0], u), mix(from[1], to[1], u), 60 * u * (1 - u) * (0.6 + chance(i, 2))];
  }
  /** 1 where the old photos are laid out, and beyond: there the others make room. */
  under(x, y) {
    const [a, c] = this.tray[0],
      far = this.tall ? c - y : x - a;
    return 1 - glide(far, 70, 105);
  }
  /** The old photos beside the circle; one that has been shown has a blue border. */
  shelf(x, y) {
    const { cards, come } = this,
      size = this.tall ? 112 : 100;
    this.old.forEach((k, n) => {
      const [tx, ty] = this.tray[n],
        u = glide(come, 0.06 * n, 0.06 * n + 0.45),
        on = this.shown.includes(n),
        f = this.fly[n],
        front = picture(0, ALL + k),
        v = glide(f, 0, 0.9);
      cards.set(ALL + k, { x: tx, y: ty, z: 1 + 260 * (1 - u) + 14 * this.over[n], w: size, h: size, spin: 0, turn: 0, front, alpha: clamp(3 * u), ink: 1, shade: 1 });
      cards.set(SHOWN + n, { x: tx, y: ty, z: 0.5 + 14 * this.over[n], w: size + 13, h: size + 13, spin: 0, turn: 0, front: this.flag?.[1] ?? -1, pw: 1, ph: 1, ink: 1, alpha: on ? glide(f, 0, 0.3) : 0, shade: 0 });
      // the same photo flies to the pin, and is gone
      cards.set(FLOWN + n, { x: mix(tx, x, v), y: mix(ty, y, v), z: 20 + 300 * v * (1 - v), w: mix(size, 44, v), h: mix(size, 44, v), spin: 0, turn: 0, front, alpha: on && f < 1 ? 1 - glide(f, 0.75, 1) : 0, ink: 1, shade: 1, frame: 1 });
    });
  }
  told() {
    const n = this.shown.length,
      { count } = this.now;
    if (!n) return 'It has forgotten. Show it old pizzas: how few are enough?';
    return `${b(n)} old photo${n > 1 ? 's' : ''}: ${b(count)} of the 60 are pizza. ${count < this.left[0] ? 'Not enough' : 'Enough'}: at first it was ${b(this.left[0])}.`;
  }
  /** Shows the AI old photo n, or takes it back. */
  show(n) {
    const [q] = this.pinAt(END),
      at = this.now.at.map((_, i) => this.lies(i).slice(0, 2)),
      on = this.shown.includes(n);
    this.shown = on ? this.shown.filter((k) => k !== n) : [...this.shown, n];
    this.fly[n] = on ? 1 : 0;
    this.come = 1;
    this.settle({ q, at });
  }
  /** From there everything goes to where it belongs now. */
  settle(from) {
    this.from = from;
    this.now = this.after(this.shown);
    this.since = 0;
    this.speak?.();
  }
  tick(dt, t) {
    if (t < END) {
      if (this.come) this.reset();
      return false;
    }
    let live = false;
    const to = (v, end, by) => {
      if (v !== end) live = true;
      return Math.min(end, v + by);
    };
    this.come = to(this.come, 1, dt / 1.5);
    this.since = to(this.since, MOVES, dt);
    this.fly = this.fly.map((f) => to(f, 1, dt / 0.9));
    this.over.forEach((v, n) => {
      const end = +(n === this.hover_);
      if (v === end) return;
      const w = v + (end - v) * (1 - Math.exp(-dt * 12));
      this.over[n] = Math.abs(end - w) < 0.01 ? end : w;
      live = true;
    });
    return live;
  }
  /** The old photo under the pointer, or -1. */
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    return this.tray.findIndex(([a, c]) => Math.abs(x - a) < 58 && Math.abs(y - c) < 61);
  }
  hover(e, lens, t) {
    if (t < END) return '';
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
    if (n >= 0) return this.show(n);
    const [q] = this.pinAt(END);
    this.shown = [];
    this.settle({ q, at: this.now.at });
  }

  /** The card of the home sheet turns into the first pizza. */
  get door() {
    const [x, y] = this.taught[0];
    return { x, y, w: SIZE };
  }
}
