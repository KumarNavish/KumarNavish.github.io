/* The film of the pizza, as a pure function of time. A pin stands for what the AI remembers of pizza, a circle round it holds the
 * 60 of 1,440 photos that are nearest to it, exactly as measured after each lesson. The places are laid out for the eye: who is in
 * the circle is exact, nearer to the pin means more alike as far as there is room, and nothing else is meant.
 * data/drift is described in drift.mjs. */
import { Cards, clamp, fill, mix, picture } from './stage.mjs';
import { chance, freePart, glide, part, saying, shot } from './film.mjs';
import { PIN } from './pin.mjs';

const SIZE = 56,
  BORDER = 0.945, // the part of a card that its photo covers
  ALL = 260, // on the floor; after them the pizzas it learns from, and the new dishes
  TAUGHT = 30,
  NEW = 20,
  FLAG = ALL + TAUGHT + NEW;
const b = (n) => `<b>${n}</b>`;

/* ---------- the times ---------- */
const FALL = 2.5, // the other pizzas come; until then the title stands
  SET = 5.5, // the pin is set
  GO = 7.8, // the photos go
  LAND = 8.8, // all dishes come
  OPEN = 10.6, // the circle opens
  LEARN = 14.1, // the camera goes near to one pizza
  WAVES = [16.5, 17.85, 19.2, 20.55, 22.2], // four new dishes come, and with them every photo moves
  LAST = WAVES[4],
  BACK = 25.7, // and the camera goes up again
  KEEP = 28.4, // the old photos come back
  PULL = 31, // the pin is pulled out
  STAND = 33.1, // and stands again
  END = 35.8;
export const T = { learn: LEARN, keep: KEEP, end: END };

export class Pizza {
  /** D: drift.json */
  constructor(D) {
    this.D = D;
    this.R = D.radius;
    this.pizza = D.kind.map((k) => D.names[k] === 'Pizza');
    this.cards = new Cards(FLAG + 3);
    this.lessons = D.at.length; // six, four dishes each
    // which photos are in the circle while the pin goes from its old place to the new one, in hundredths of the way
    const now = new Set(D.left.at(-1));
    this.inside = [new Set(now)];
    for (const change of D.way) {
      for (const i of change) now.has(i) ? now.delete(i) : now.add(i);
      this.inside.push(new Set(now));
    }
    this.left = D.left.map((l) => l.filter((i) => this.pizza[i]).length);
    this.found = this.inside.map((s) => [...s].filter((i) => this.pizza[i]).length);
    this.hero = 20; // the pizza that the eye follows: inside until the last four dishes come, then outside
    this.guest = 225; // a tart that is inside after them
    this.kept = new Map(D.kept.map((k, n) => [k, n]));
    this.hand = { q: 1, held: false };
    this.length = END;
    this.chapters = [
      { name: 'Its idea of pizza', at: 0, still: 7.6 },
      { name: 'Search for pizza', at: 8.5, still: 13.6 },
      { name: 'It learns new dishes', at: LEARN, still: 25.4 },
      { name: 'Keep a few photos', at: KEEP, still: 35 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [2.7, 5.2, 'An AI saw 30 pizzas.'],
      [5.6, 8.6, 'It keeps one mark, not the photos.'],
      [9.6, 12.0, 'Search for pizza: the 60 nearest.'],
      [12.2, 14.4, `${b(this.left[0])} of them are pizza.`],
      [14.8, 16.7, 'Follow this one.'],
      [16.9, 20.2, 'Each new dish changes how it sees everything.'],
      [20.4, 22.7, 'The photos move. The pin stays.'],
      [23.4, 26.1, 'This pizza is out. A tart is in.'],
      [26.5, 28.7, `Now only ${b(this.left.at(-1))} of the 60 are pizza.`],
      [29.0, 31.5, 'Keep 20 old photos, and look again.'],
      [31.7, 33.5, 'They show where the pin belongs now.'],
      [33.7, 36.0, `${b(this.found.at(-1))} of the 60 are pizza.`],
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
      both = { ...over, x: this.step[0] / 2, y: this.step[1] / 2, zoom: tall ? fill(free, 668, 850) : over.zoom },
      again = { ...both, pitch: tall ? 14 : 24, zoom: both.zoom * (tall ? 1 : 1.12) };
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
  /** The pin: how far on its way to the new place, and how high above the floor. */
  pinAt(t) {
    if (t >= END) return [this.hand.q, this.hand.held ? 0 : 0];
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
    for (let i = 0; i < ALL; i++) {
      const [px, py, up] = this.spot(i, t),
        r = Math.hypot(px, py),
        late = LAND + r / 620 + 0.22 * chance(i, 1),
        down = part(t, late, late + 0.8);
      cards.set(i, {
        x: px, y: py, z: up + 260 * (1 - glide(down, -0.6, 1)), w: SIZE, h: SIZE, spin: 0, axis: Math.PI / 2, turn: -0.5 * (1 - glide(down, 0, 1)),
        alpha: clamp(down * 5), front: picture(0, i), pw: BORDER, ph: BORDER, shade: 1,
        ink: this.ink(i, open, clamp(0.5 + (R - Math.hypot(px - x, py - y)) / 16)) * (1 - 0.6 * back) * (i === this.hero ? 1 : 1 - 0.5 * follow),
      });
      if (i === this.guest) {
        const seen = glide(t, LAST + 0.2, LAST + 1.2) * (1 - glide(t, BACK + 0.4, BACK + 1.8));
        cards.set(i, { ink: mix(cards.get(i, 'ink'), 1, seen), z: cards.get(i, 'z') + 5 * seen, ...(this.big && { front: this.big[2] }) });
      }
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
    const yours = t >= END,
      way = yours ? 1 : glide(t, END - 0.7, END);
    // beside its head; in your turn above it, so that it never hides where the pin can go
    const side = (tall ? -35 : 35 * (1 - way)) * big,
      rise = tall ? 0 : 23 * big * way;
    cards.set(FLAG, { x: x + side, y: y - 2 * Math.cos(lean) - rise, z: z + PIN.high - 24 * Math.sin(lean) - 3, w: 48 * big, h: 21 * big, axis: Math.PI / 2, turn: lean, spin: 0, front: this.flag?.[0] ?? -1, ink: 1, pw: 1, ph: 1, alpha: there, shade: 0.5 });
    for (let k = 0; k < 2; k++) cards.set(FLAG + 1 + k, { x: k * step[0], y: k * step[1] + 24 * big, z: 14, w: 38 * big, h: 19 * big, front: this.flag?.[1 + k] ?? -1, ink: 1, pw: 1, ph: 1, alpha: way, shade: 0.4 });
    return {
      cam, cards, floor: 1,
      ...(way > 0 && { white: { top: way * (tall ? 82 : 70), bottom: tall ? 142 + 88 * way : 132 + 30 * way, soft: 34 - 20 * way } }),
      pin: { x, y, z, alpha: there, big },
      tie: follow > 0 && [x, y, one[0], one[1], follow, glide(one[2], R - 14, R + 14)],
      circle: open > 0 && [x, y, Math.max(1, R * open), clamp(open * 4)],
      old: way > 0 && [0, 0, step[0], step[1], way],
      say: yours ? { text: this.told(), alpha: 1, key: 'yours', loud: this.told() .replace(/<[^>]*>/g, '') } : saying(this.lines, t),
    };
  }
  /** Print strength: pizzas in full colour, the rest pale; and all a little stronger inside the circle. */
  ink(i, open, inside) {
    return mix(1, this.pizza[i] ? mix(0.82, 1, inside) : mix(0.2, 0.42, inside), glide(open, 0.1, 0.9));
  }

  /* ---------- your turn ---------- */
  told() {
    const { q } = this.hand,
      n = b(this.found[Math.round(100 * q)]);
    if (!this.touched) return `Pull the pin. ${n} of the 60 are pizza.`;
    return `${q === 0 ? 'Its old place: ' : q === 1 ? 'Its new place: ' : ''}${n} of the 60 are pizza.`;
  }
  tick(dt, t) {
    if (t < END) this.hand.q = 1;
    return false;
  }
  near(e, lens, t) {
    if (t < END) return false;
    const { q } = this.hand,
      [x, y] = lens.see(q * this.step[0], q * this.step[1], PIN.high);
    return Math.hypot(e.clientX - x, e.clientY - y) < 110;
  }
  hover(e, lens, t) {
    return this.near(e, lens, t) ? 'grab' : '';
  }
  down(e, lens, t) {
    if (!this.near(e, lens, t)) return false;
    Object.assign(this.hand, { held: true, from: lens.touch(e.clientX, e.clientY, PIN.high), q0: this.hand.q });
    return true;
  }
  move(e, lens) {
    const h = this.hand,
      [x, y] = lens.touch(e.clientX, e.clientY, PIN.high),
      [X, Y] = this.step,
      q = clamp(h.q0 + ((x - h.from[0]) * X + (y - h.from[1]) * Y) / (X * X + Y * Y));
    h.q = q < 0.03 ? 0 : q > 0.97 ? 1 : q;
    if (Math.abs(h.q - h.q0) > 0.02) this.touched = true;
  }
  up() {
    this.hand.held = false;
    this.speak?.();
  }
  tap(e, lens, t) {
    return t >= END;
  }
  key(e, t) {
    const d = { ArrowUp: 0.1, ArrowDown: -0.1 }[e.key];
    if (t < END || !d) return false;
    this.pull(clamp(Math.round(10 * (this.hand.q + d)) / 10));
    return true;
  }
  pull(q) {
    this.hand.q = q;
    this.touched = true;
    this.speak?.();
  }

  /** The card of the home sheet turns into the first pizza. */
  get door() {
    const [x, y] = this.taught[0];
    return { x, y, w: SIZE };
  }
}
