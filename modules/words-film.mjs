/* The film of the words, as a pure function of time. Topics on paper slips; three in the film, then eight more that the visitor pushes to a side.
 * A slip is sent over the table like a curling stone and draws a ribbon behind it: to the left as long as those write about it who answer hate, to the
 * right as long as those who post it. There the ribbon is tight and the slip stands. So it is sent to the one side, and then to the other, where it is
 * written about more; there it stays. Lengths are exact, one scale for all. The numbers are read off a figure of the group's earlier preprint. */
import { Cards, clamp, fill, picture } from './stage.mjs';
import { freePart, saying, shot } from './film.mjs';
import { settle, turnPart } from './turn.mjs';
import { brought, develop, spring, stone } from './nature.mjs';

const HIGH = 1.42, // of a slip, and the white beside its word, in heights of the letters
  BESIDE = 1.16,
  ROW = 60,
  BAR = 12,
  EXAMPLES = ['Swearing', 'Government', 'Law'],
  /* how the others lie: the two sides mixed */
  MIXED = ['Religion', 'Envy', 'Ridicule', 'Terrorism', 'Pride', 'Hate', 'Leader', 'Negative emotion'];
/* ---------- the times ---------- */
/* One thing at a time: the camera, or a slip, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.42,
  after = (t, more = 0) => +(t + READ + more).toFixed(2),
  PUSH = { stop: 1250, force: 4200 }, // how a slip is slowed, and how a hand or a thread moves it
  WAIT = 0.25, // so long it stands on the first side
  DYE = 0.5, // the word takes the colour of its side
  TRIP = 2.8, // longer than any of the three needs for both ways and the colour
  FIRST = 2.4, // Who writes more about this?
  BACK = after(FIRST), // the camera goes back, until both sides are seen
  GO1 = BACK + 1.75,
  SAID1 = GO1 + TRIP, // People who post hate.
  PUT2 = after(SAID1), // the second slip is put down
  ASK2 = PUT2 + 0.85, // And about this?
  GO2 = after(ASK2),
  SAID2 = GO2 + TRIP, // People who answer them.
  PUT3 = after(SAID2),
  GO3 = PUT3 + 0.9,
  SAID3 = GO3 + TRIP, // And about law, too.
  OUT = after(SAID3), // the camera sees the whole table
  PUTS = OUT + 1.65, // the eight that are left
  LAST = PUTS + 1.9, // Both write about everything ...
  END = +after(LAST, 0.3).toFixed(1);
export const T = { FIRST, BACK, GO1, SAID1, PUT2, ASK2, GO2, SAID2, PUT3, GO3, SAID3, OUT, PUTS, LAST, END };
/** Words come and go in a fifth of a second. */
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));
const MIDDLE = 36; // let go nearer to the middle than that, a slip has no side

export class Topics {
  /** words: [topic, how often those write about it who answer, and those who post]; wide(s): the width of s in letters' heights */
  constructor(words, wide = (s) => 0.53 * s.length) {
    this.words = [...words].sort((a, b) => b[1] / b[2] - a[1] / a[2]);
    this.n = words.length;
    this.side = this.words.map(([, a, b]) => Math.log2(b / a)); // below 0: those who answer
    this.long = this.words.map(([s]) => wide(s));
    this.ex = EXAMPLES.map((s) => this.words.findIndex(([w]) => w === s));
    this.cards = new Cards(2 * this.n);
    this.bars = new Cards(2 * this.n);
    this.rows = [...EXAMPLES, ...MIXED].map((s) => this.words.findIndex(([w]) => w === s));
    this.row = this.words.map((_, i) => this.rows.indexOf(i));
    this.reset();
    this.length = END;
    this.chapters = [
      { name: 'One topic', at: 0, still: PUT2 - 0.05 },
      { name: 'Two more', at: PUT2, still: OUT - 0.05 },
      { name: 'Eight are left', at: OUT, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [FIRST, BACK + 0.6, 'Who writes more about this topic?'],
      [SAID1, PUT2 + 0.6, 'People who post hate do.'],
      [ASK2, GO2 + 0.6, 'And about this one?'],
      [SAID2, PUT3 + 0.6, 'Here it is the people who answer them.'],
      [SAID3, OUT + 0.6, 'They also write more about law.'],
      [LAST, END, 'Both groups write about all 11 topics,<br>but not equally often.'],
    ];
    this.frame(1440, 900);
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      last = turnPart(w, h);
    this.size = 29; // of the letters
    this.high = HIGH * this.size;
    this.wide = this.long.map((l) => (l + BESIDE) * this.size);
    this.half = tall ? 330 : 610;
    // the scale of the ribbons: every slip stands with its middle at the end of its ribbon, and has room there
    this.unit = Math.min(...this.words.flatMap(([, a, b], i) => [a, b].map((v) => (this.half - Math.max(this.wide[i] / 2, tall ? 58 : 66)) / v)));
    const row = tall ? 75 : ROW,
      top = -((this.n - 1) / 2) * row;
    this.top = top - (tall ? 68 : 58);
    this.ends = this.words.map(([, a, b]) => [-a * this.unit, b * this.unit]); // where it stands on each side
    this.x = this.ends.map((e, i) => e[+(this.side[i] > 0)]);
    this.at0 = this.row.map((k) => top + k * row);
    const y0 = this.at0[this.ex[0]],
      foot = -top + this.high / 2 + BAR,
      all = settle(last, free, 2 * this.half, foot - this.top + 34, { y: (this.top - 34 + foot) / 2 }),
      near = { x: 0, y: y0 + 12, zoom: fill(free, tall ? 300 : 400, tall ? 200 : 150), pitch: 40, yaw: 9, blur: 40, focus: [0, y0, 0] },
      three = { x: 0, y: y0 + (tall ? 60 : 42), zoom: fill(free, tall ? 2 * this.half : 1150, 300), pitch: tall ? 0 : 24, focus: [0, y0 + row, 0], blur: tall ? 0 : 12 };
    this.shots = [[0, near], [BACK, near], [BACK + 1.55, three], [OUT, three], [OUT + 1.55, all]];
    this.all = all;
    this.type = last.two / all.zoom; // the names of the two sides
    this.names = last.two / three.zoom;
    this.far = (free[1] + free[3] + 170 - free[1] - free[3] / 2) / three.zoom; // from here the hand brings them
    return free;
  }
  /** A slip's two ways: from x0, where it is let go with the speed v, to the side k; if it is written about more on the other one, it stands for a moment
   * and is drawn over to that. The other ribbon is drawn out as well, if the slip was not there. { T, x(t), ribbons(t), tone(t) } */
  way(i, k, x0 = 0, v = 0) {
    const right = +(this.side[i] > 0),
      ends = this.ends[i],
      one = stone({ ...PUSH, x: x0, v, to: ends[k] }),
      two = k === right ? null : stone({ ...PUSH, x: ends[k], to: ends[right] }),
      free = k === right ? stone({ ...PUSH, to: Math.abs(ends[1 - right]) }) : null,
      next = one.T + WAIT,
      done = next + (two ?? free).T;
    return {
      T: done + DYE,
      stands: two ? done : one.T,
      x: (t) => (two && t > next ? two.at(t - next) : one.at(t)),
      ribbons(t) {
        const out = [0, 0];
        out[k] = clamp(one.at(t) * (k ? 1 : -1), 0, Math.abs(ends[k]));
        if (t > next) out[1 - k] = two ? clamp(two.at(t - next) * (k ? -1 : 1), 0, Math.abs(ends[1 - k])) : free.at(t - next);
        return out;
      },
      tone: (t) => develop(t - done, 0, 1, DYE),
    };
  }
  /** When slip i is put down in the film, and when it is sent off. */
  when(i) {
    const k = this.ex.indexOf(i);
    return k < 0 ? [PUTS + [0, 0.17, 0.3, 0.52, 0.64, 0.83, 0.95, 1.13][this.row[i] - 3], Infinity] : [[-9, PUT2, PUT3][k], [GO1, GO2, GO3][k]];
  }
  /** Slip i in the film at time t: { x, y, z ... as it lies, ribbons: [left, right], tone }. */
  film(i, t) {
    const [come, go] = this.when(i),
      lies = come < 0 ? { x: 0, y: 0, z: 0, spin: 0.012 } : brought({ w: this.wide[i], h: this.high, seed: i, far: this.far }).at(t - come),
      o = { ...lies, y: lies.y + this.at0[i], alpha: +(t >= come), ribbons: [0, 0], tone: null };
    if (t < go) return o;
    this.trips ??= [];
    const way = (this.trips[i] ??= Object.assign(this.way(i, 1 - +(this.side[i] > 0)), { of: this.unit }));
    if (way.of !== this.unit) {
      this.trips = [];
      return this.film(i, t);
    }
    return this.sent(o, i, way, t - go);
  }
  /** It turns a little on its way, as a stone does. */
  sent(o, i, way, t) {
    const x = way.x(t),
      gone = way.x(0) === this.x[i] ? 1 : clamp((x - way.x(0)) / (this.x[i] - way.x(0)), -1, 1);
    return Object.assign(o, { x, spin: o.spin + ((i % 2 ? 0.016 : -0.02) - o.spin) * Math.abs(gone), ribbons: way.ribbons(t), tone: way.tone(t) });
  }
  at(t) {
    const { cards, bars, hand, tall } = this,
      out = [],
      yours = t >= END,
      rest = [];
    this.words.forEach(([, ...n], i) => {
      const p = this.film(i, t),
        put = yours && this.put.get(i);
      if (put) {
        this.sent(p, i, put.way, put.for);
        const left = put.way.stands ? (1 - clamp(put.for / put.way.stands)) ** 2 : 0;
        p.y += (put.y - p.y) * left;
      }
      if (yours && i === hand.pick) {
        // in the hand, or drawn back from there to where it lay
        if (hand.held || hand.home) {
          Object.assign(p, { x: hand.x, y: hand.y });
          if (!this.has(i)) p.ribbons = this.ends[i].map((e, k) => clamp(hand.x * (k ? 1 : -1), 0, Math.abs(e)));
        }
        p.z = hop(hand.hop);
      }
      // the word in ink, and over it the same slip in the colour of its side
      const tone = p.tone?.ink ?? 0,
        slip = { x: p.x, y: p.y, w: this.wide[i], h: this.high, spin: p.spin, axis: p.turn ? p.axis : Math.PI / 2, turn: p.turn ?? 0, bend: p.bend ?? 0 };
      cards.set(i, { ...slip, z: p.z, front: picture(0, i), alpha: p.alpha, shade: 1, ink: 1 });
      cards.set(i + this.n, { ...slip, z: p.z + 0.01, front: picture(0, i + this.n), alpha: p.alpha * tone, shade: 0, edge: 0 });
      for (const k of [0, 1]) {
        const w = p.ribbons[k];
        bars.set(i + k * this.n, { x: (k ? 1 : -1) * (w / 2), y: this.at0[i] + this.high / 2 + BAR / 2 + 1, z: 0.05, w, h: BAR, front: picture(0, 2 * this.n + k), alpha: +(w > 0.5), shade: 0, edge: 0, ink: k === +(this.side[i] > 0) ? 1 : 1 - 0.6 * tone });
      }
      // how much more often: under the longer ribbon, and later over it, beside the slip
      const one = this.ex.indexOf(i),
        k = +(this.side[i] > 0),
        far = (k ? 1 : -1) * n[k] * this.unit,
        y = this.at0[i] + this.high / 2 + BAR / 2 + 1,
        size = tall ? 21 : 22,
        told = one < 0 ? 0 : word(t, [SAID1, SAID2, SAID3][one], [PUT2, PUT3, OUT][one] + 0.2);
      if (told > 0) out.push({ s: `${this.times(i)} times as often`, x: far, y: y + 34, size: tall ? 28 : 27, align: k, colour: 'ink2', alpha: told });
      rest.push(put ? word(put.for, put.way.T) : one < 0 ? 0 : word(t, LAST));
      if (rest[i] > 0) out.push({ s: `${this.times(i)}×`, x: far + (k ? -1 : 1) * (this.wide[i] / 2 + 8), y: this.at0[i] + size * 0.34, size, align: k, colour: 'ink2', alpha: rest[i] });
    });
    // whose ribbons they are
    for (const [size, x, alpha] of [[this.names, tall ? this.half : 555, word(t, BACK + 1.55, OUT + 0.2)], [this.type, this.half, word(t, LAST)]])
      if (alpha > 0)
        out.push(
          { s: tall ? 'They answer hate' : 'People who answer hate', x: -x, y: this.top, size, colour: 'blue', alpha },
          { s: tall ? 'They post hate' : 'People who post hate', x, y: this.top, size, align: 1, colour: 'red', alpha },
        );
    return {
      cam: shot(this.shots, t), cards: [bars, cards], words: out, floor: 1,
      middle: [0, this.top - (tall ? -34 : 14), -this.top - (tall ? 30 : 14), 1],
      say: yours ? { text: this.told(), alpha: 1, key: 'yours' } : saying(this.lines, t),
    };
  }
  /** How many times as often the side that leads writes about topic i. */
  times(i) {
    return (2 ** Math.abs(this.side[i])).toFixed(1);
  }

  /** Draws the picture of a strip on a canvas: first all words in ink, then all in the colours of their sides; last the two colours. */
  paint(k, c, w, h) {
    if (k >= 2 * this.n) {
      c.fillStyle = k > 2 * this.n ? '#cf3517' : '#3f5bc0';
      return c.fillRect(0, 0, w, h);
    }
    const i = k % this.n,
      px = h / HIGH;
    c.fillStyle = k < this.n ? '#14182b' : this.side[i] < 0 ? '#3f5bc0' : '#cf3517';
    c.font = `400 ${px}px Fraunces`;
    c.setTransform(w / ((this.long[i] + BESIDE) * px), 0, 0, 1, 0, 0);
    c.fillText(this.words[i][0], (BESIDE / 2) * px, h / 2 + 0.33 * px);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ---------- your turn ---------- */
  reset() {
    this.put = new Map(); // the slips that the visitor has sent off: { for: seconds since then, y: from what height, way }
    this.hand = { pick: -1, x: 0, y: 0, hop: 1 };
    this.again = false; // a slip was taken after all had their side
  }
  /** Has slip i got its side? */
  has(i) {
    return this.ex.includes(i) || this.put.has(i);
  }
  /** It is still on its way. */
  going(i) {
    const p = this.put.get(i);
    return !!p && p.for < p.way.T;
  }
  /** Which topics those who post write about more often. */
  get theirs() {
    return this.words.filter((_, i) => this.side[i] > 0).map(([w]) => w);
  }
  told() {
    const { pick } = this.hand,
      open = this.n - EXAMPLES.length - this.put.size,
      all = open === 0 && !this.again && ![...this.put.keys()].some((i) => this.going(i));
    if (all) return `People who post hate write more about <b>${this.theirs.length}</b> topics, all insults or bad feelings.`;
    if (pick >= 0 && (!this.has(pick) || this.going(pick))) return `${this.words[pick][0]}: who writes more about it?`;
    if (pick >= 0) return `${this.words[pick][0]}: people who ${this.side[pick] < 0 ? 'answer hate' : 'post hate'} write about it <b>${this.times(pick)}</b> times as often.`;
    return 'Who writes more about each topic? Push the word to that side.';
  }
  /** Slip i is let go at x, y with the speed v towards a side; it glides there, and if it belongs to the other one it is drawn over. */
  push(i, x = 0, y = this.at0[i], v = 0) {
    this.put.set(i, { for: 0, y, way: this.way(i, +(x + 0.15 * v > 0), x, v) });
    this.hand = { pick: i, x, y, hop: 1 };
    this.again = false;
  }
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    return this.words.findIndex((_, i) => Math.abs(x - (this.has(i) ? this.x[i] : 0)) < Math.max(60, this.wide[i] / 2 + 6) && Math.abs(y - this.at0[i]) < this.high / 2 + 8);
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (this.put.size || h.pick >= 0) this.reset();
      return false;
    }
    let live = false;
    for (const [i, p] of this.put)
      if (p.for < p.way.T + 0.25) {
        const was = this.going(i);
        p.for += dt;
        if (was && !this.going(i)) this.speak?.();
        live = true;
      }
    if (h.hop < 1) {
      h.hop += dt;
      live = true;
    }
    if (h.home) {
      // drawn back by its ribbon to where it lay
      for (const [k, to] of h.home.to.entries()) {
        const key = 'xy'[k],
          [q, v] = spring([h[key] / 100, h.home.v[k] / 100], to / 100, dt, 2.6, 0.78);
        [h[key], h.home.v[k]] = [100 * q, 100 * v];
      }
      if (h.x === h.home.to[0] && h.y === h.home.to[1]) h.home = null;
      live = true;
    }
    return live;
  }
  hover(e, lens, t) {
    return t >= END && this.find(e, lens) >= 0 ? 'grab' : '';
  }
  down(e, lens, t) {
    const i = t >= END ? this.find(e, lens) : -1;
    if (i < 0) return false;
    if (this.going(i)) this.put.get(i).for = this.put.get(i).way.T;
    const x = this.has(i) ? this.x[i] : 0,
      y = this.at0[i],
      [a, b] = lens.touch(e.clientX, e.clientY);
    this.hand = { pick: i, held: { dx: x - a, dy: y - b, x, y, way: [[e.timeStamp, x, y]] }, x, y, hop: 1 };
    this.again = true;
    this.speak?.();
    return true;
  }
  move(e, lens) {
    const h = this.hand,
      [a, b] = lens.touch(e.clientX, e.clientY),
      x = a + h.held.dx,
      [low, high] = this.ends[h.pick],
      tight = clamp(x, low, high); // the ribbon is only so long: then it pulls
    h.x = tight + 0.08 * (x - tight);
    h.y = h.held.y + 0.4 * clamp(b + h.held.dy - h.held.y, -60, 60);
    h.held.way.push([e.timeStamp, x, h.y]);
  }
  up(e) {
    const h = this.hand,
      { way, x, y } = h.held,
      now = way.at(-1),
      old = way.find(([t]) => (e?.timeStamp ?? now[0]) - t < 100),
      s = old ? ((e?.timeStamp ?? now[0]) - old[0]) / 1000 : 0,
      v = s > 0.012 ? clamp((now[1] - old[1]) / s, -2600, 2600) : 0,
      moved = Math.hypot(h.x - x, h.y - y) > 4;
    h.held = null;
    if (!this.has(h.pick) && Math.abs(h.x + 0.15 * v) > MIDDLE && moved) this.push(h.pick, h.x, h.y, v);
    else if (moved) h.home = { to: [x, y], v: [v, 0] };
    else h.hop = 0; // only touched
  }
  tap(e, lens, t) {
    return t >= END;
  }
  /** By keyboard: up and down take a word, left and right push it. */
  key(e, t) {
    if (t < END) return false;
    const { pick } = this.hand,
      d = { ArrowDown: 1, ArrowUp: -1 }[e.key],
      s = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (s && pick >= 0 && !this.has(pick)) {
      this.push(pick, 0, this.at0[pick], 500 * s);
      return true;
    }
    if (!d) return false;
    this.choose(this.rows[(this.rows.indexOf(pick) + d + this.n) % this.n]);
    return true;
  }
  /** The next word that has no side yet; then all, one after the other. */
  another() {
    const open = this.rows.find((i) => !this.has(i) && i !== this.hand.pick) ?? this.rows.find((i) => !this.has(i));
    this.choose(open ?? (this.hand.pick + 1) % this.n);
  }
  choose(i) {
    this.again = true;
    this.hand = { pick: i, x: 0, y: 0, hop: 0 };
    this.speak?.();
  }
  /** The card of the home sheet turns into the first slip. */
  get door() {
    return { x: 0, y: this.at0[this.ex[0]], w: this.wide[this.ex[0]] };
  }
}
/** A finger flicks it: up and down again by its weight, and once more, hardly. */
const hop = (t) => {
  const fall = (u, v) => Math.max(0, v * u - 4905 * u * u),
    one = 420 / 4905;
  return t < one ? fall(t, 420) : fall(t - one, 110);
};
