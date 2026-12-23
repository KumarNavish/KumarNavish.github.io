/* The film of the 160 questions, as a pure function of time. Every answer on screen is one that an AI gave, or one that has to change.
 * A place of the sheet holds the word of the majority: white on dark if it is right, on red if it is wrong, nothing if all three differ.
 * The answers of plans[k].old are answers that were given, put together from the 32 rounds in the way that needs the fewest changes. */
import { Cards, clamp, fill, flip, mix, picture, travel, camera } from './stage.mjs';
import { chance, freePart, glide, part, saying, settled, shot } from './film.mjs';

const CW = 96, // a place of the sheet, in units of the floor
  CH = 72,
  W = 88, // a card on it
  H = 66,
  N = 160,
  R = 32;
const b = (n) => `<b>${n}</b>`;
/** The answer that at least two of three give, or -1. */
export const verdict = (a, b_, c) => (a === b_ || a === c ? a : b_ === c ? b_ : -1);
const letters = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) - 65);

const AWAY = { ...new Cards(1).read(0), alpha: 0 };

/** A card goes: it gets smaller, never paler. */
const away = (o, u) => Object.assign(o, { w: o.w * (1 - u), h: o.h * (1 - u), alpha: u > 0.98 ? 0 : o.alpha });

/* ---------- the times ---------- */
const DEAL = 5.3, // the three answers are laid down
  JOIN = 8.9, // they become one
  PULL = 11.6, // up over all questions
  DROP = 11.8,
  FLY = 16.8, // low over the sheet, while the questions are asked again
  AGAIN = 17.4,
  EVERY = 1.0,
  ROUNDS = 6,
  SOME = 19.4, // only those that change their mind stay strong
  OTHERS = 22.6, // only the others
  RISE = 22.4, // up again
  SETTLE = 24.9, // the last round that is asked
  DIVE = 26.7, // down to one card
  SPLIT = 28.1, // it shows its three answers, then all do
  LIFT = 32.5, // the answers that must change come out
  TURN = 33.8,
  LAND = 35.2,
  MEET = 35.9, // three become one again
  MOVE = 37.9, // room for the visitor's hand
  END = 39.5;
export const T = { all: PULL, again: FLY, must: 25.2, end: END };
const SMALL = 0.48, // the size of one of three answers in its place, and where it lies
  SLOT = [[-0.26, -0.26], [0.26, -0.26], [0, 0.26]];

export class Votes {
  /** D: majority.json */
  constructor(D) {
    this.D = D;
    this.n = N;
    this.draws = letters(D.draws);
    this.gold = Uint8Array.from(D.q, (q) => q[2].charCodeAt(0) - 65);
    this.first = D.first;
    // the wishes: right in so many of 100, with an answer to at least 90 of 100 questions
    this.plans = D.plans
      .filter((p) => p.c === 90)
      .map((p) => {
        const old = letters(p.old),
          now = letters(p.new);
        return { right: 100 - p.a, old, now, D: p.D, changed: [...old.keys()].filter((k) => old[k] !== now[k]) };
      })
      .sort((x, y) => x.right - y.right);
    this.wish = this.plans.findIndex((p) => p.right === 95);
    this.plan = this.plans[this.wish];
    // one card for each place, three for the answers of one round, and 32 for the rounds of one question
    this.cards = new Cards(N);
    this.answers = new Cards(3 * N);
    this.times = new Cards(R);
    this.most = Math.max(...this.plans.map((p) => p.changed.length));
    this.lifted = new Cards(this.most);
    this.holder = new Cards(1);
    // no order in the questions: easy and hard ones lie everywhere
    this.rank = [...Array(N).keys()].sort((x, y) => chance(x, 7) - chance(y, 7));
    this.place = [];
    this.rank.forEach((q, k) => (this.place[q] = k));
    this.moving = [...Array(N).keys()].map((q) => new Set([...Array(R)].map((_, k) => this.round(q, k))).size > 1);
    this.hand = { x: this.wish, to: this.wish, from: this.wish, u: 1, pick: -1, near: 0 };
    this.length = END;
    this.chapters = [
      { name: 'Ask three AIs', at: 0, still: 11.2 },
      { name: '160 questions', at: T.all, still: 16.4 },
      { name: 'Ask again', at: T.again, still: 21.8 },
      { name: 'What must change', at: T.must, still: 37.8 },
      { name: 'Your turn', at: T.end },
    ];
    this.frame(1440, 900);
    const { wrong } = this.restless(),
      end = this.count(37.8);
    this.lines = [
      [2.8, 4.9, 'Take a second.'],
      [7.1, 9.0, 'Two of three say First.'],
      [9.7, 11.7, 'They agree. They are wrong.'],
      [12.1, 13.8, 'Ask them 160 questions.'],
      [14.1, 16.8, (t) => `${b(this.count(t).said)} answered, ${b(this.count(t).wrong)} wrong.`, `${this.count(16.4).said} answered, ${this.count(16.4).wrong} wrong.`],
      [17.1, 19.5, 'Ask again. Some change their mind.'],
      [19.9, 22.5, `Of their answers, ${b(Math.round(100 * wrong[1]))}\u00a0in\u00a0100 are wrong.`],
      [22.9, 25.0, `Of the others, only ${b(Math.round(100 * wrong[0]))}\u00a0in\u00a0100.`],
      [25.3, 27.2, '95 in 100 should be right.'],
      [27.6, 29.7, 'Each card is three answers.'],
      [30.1, 32.4, 'How many of all 480 must change?'],
      [33.1, 35.0, `At least ${b(Math.floor(this.plan.D * N + 1e-6))}.`],
      [35.6, 38.2, (t) => `Now ${b(this.count(t).wrong)} of ${this.count(t).said} are wrong.`, `Now ${end.wrong} of ${end.said} are wrong.`],
    ];
  }
  /** What the majority said about question q in round k. */
  round(q, k) {
    return verdict(...[0, 1, 2].map((j) => this.draws[(3 * q + j) * R + k]));
  }
  /** Of all answers that the majority gave in 32 rounds, how many are wrong: at the questions whose card never changes, and at those
   * where it changes at least once. A round in which all three differ has no answer and is not counted. */
  restless() {
    const n = [0, 0], // questions
      said = [0, 0],
      bad = [0, 0];
    for (let q = 0; q < N; q++) {
      const g = +this.moving[q];
      n[g]++;
      for (let k = 0; k < R; k++) {
        const v = this.round(q, k);
        said[g] += v >= 0;
        bad[g] += v >= 0 && v !== this.gold[q];
      }
    }
    return { n, said, bad, wrong: [0, 1].map((g) => bad[g] / said[g]) };
  }
  /** How far a card has stepped back, 0 to 1, while the film speaks of the others. */
  pale(q, t) {
    const from = this.moving[q] ? OTHERS + 0.3 : SOME, // never all at once
      to = this.moving[q] ? SETTLE + 0.1 : OTHERS - 0.3;
    return glide(t, from, from + 0.8) * (1 - glide(t, to, to + 0.8));
  }

  /* ---------- the place ---------- */
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      cols = tall ? 10 : 16,
      rows = N / cols,
      cell = tall ? 6 * cols + 4 : 4 * cols + 7;
    this.w = cols * CW - 8;
    this.h = rows * CH - 8;
    this.x = new Float64Array(N);
    this.y = new Float64Array(N);
    for (let q = 0; q < N; q++) {
      const k = (this.place[q] - this.place[this.first] + cell + N) % N;
      this.x[q] = ((k % cols) + 0.5 - cols / 2) * CW;
      this.y[q] = (Math.floor(k / cols) + 0.5 - rows / 2) * CH;
    }
    // the three answers to the first question: side by side, on a tall picture two above one
    this.three = tall ? [[0, 1.1], [-0.545, 0], [0.545, 0]] : [[1.09, 0], [-1.09, 0], [0, 0]];
    const free = (this.free = freePart(w, h)),
      x = this.x[this.first],
      y = this.y[this.first],
      ask = tall ? { x, y: y - 2, zoom: fill(free, 200, 256) } : { x, y: y - 36, zoom: fill(free, 330, 172) },
      read = tall ? { x, y: y - 74, zoom: fill(free, 190, 200) } : { x, y: y - 72, zoom: fill(free, 300, 130) },
      all = { zoom: fill(free, this.w, this.h), blur: 40 },
      one = { x, y, zoom: fill(free, tall ? 150 : 260, tall ? 170 : 128), blur: 60 },
      low = (u, o) => ({ x: mix(-0.24, 0.24, u) * this.w, y: 0.1 * this.h, zoom: fill(free, tall ? 420 : 700, 330), pitch: 48, yaw: mix(16, -12, u), blur: 26, ...o });
    this.track = tall ? { y: this.h / 2 + 116, size: 84, step: this.w / 5 } : { y: -this.h / 2 - 48, size: 62, step: 170 };
    const last = tall
      ? settled(free, tall, this.w, this.h + 200, { y: 84, blur: 40 })
      : { x: 0, y: -54, zoom: fill(free, this.w, this.h + 116), blur: 40 };
    this.shots = [
      [0, { ...read, zoom: read.zoom * 0.9, pitch: 46, yaw: 13, blur: 90, focus: [x, y, 190] }], // the title: the words are still soft
      [2.8, { ...read, pitch: 40, yaw: 9, blur: 26, focus: [x, y, 0] }],
      [DEAL - 0.4, { ...read, zoom: read.zoom * 1.04, pitch: 36, yaw: 6, blur: 26 }],
      [DEAL + 1.4, { ...ask, pitch: 32, yaw: 3, blur: 26 }],
      [PULL, { ...ask, zoom: ask.zoom * 1.05, pitch: 26, yaw: -3, blur: 26 }],
      [PULL + 3.2, all],
      [FLY, all],
      [FLY + 2.2, low(0)],
      [RISE, low(1)],
      [RISE + 2.2, all],
      [DIVE - 0.1, all],
      [DIVE + 1.6, { ...one, pitch: 34, yaw: 7 }],
      [SPLIT + 1.5, { ...one, zoom: one.zoom * 1.05, pitch: 31, yaw: 4 }],
      [SPLIT + 3.6, all],
      [LIFT - 0.5, all],
      [LIFT + 0.9, { ...all, blur: 110, focus: [0, 0, 150] }],
      [LAND, { ...all, blur: 110, focus: [0, 0, 150] }],
      [LAND + 1.1, all],
      [MOVE, all],
      [END, last],
    ];
    this.last = last;
    return free;
  }
  far(q) {
    return Math.hypot(this.x[q] - this.x[this.first], this.y[q] - this.y[this.first]);
  }

  /* ---------- what stands on the sheet ---------- */
  face(q, a) {
    return a < 0 ? -1 : (this.pictures?.said(q, a) ?? 0);
  }
  /** Card q shows verdict v at time t, on its way u from verdict old. */
  turned(q, old, v, u) {
    return { front: this.face(q, u < 0.5 ? old : v), v: u < 0.5 ? old : v, ...(old === v ? flip(0) : flip(u, W, 2, 0.14)) };
  }
  look(q, t) {
    const after = (k) => AGAIN + k * EVERY + (this.x[q] / this.w + 0.5) * 0.35 + 0.25 * chance(q, k),
      plan = this.plan;
    if (t < AGAIN) return this.turned(q, this.round(q, 0), this.round(q, 0), 0);
    for (let k = 0; k < ROUNDS; k++)
      if (t < after(k) + 0.85) return this.turned(q, this.round(q, k), t < after(k) ? this.round(q, k) : this.round(q, k + 1), part(t, after(k), after(k) + 0.85));
    const old = verdict(...plan.old.subarray(3 * q, 3 * q + 3)),
      now = verdict(...plan.now.subarray(3 * q, 3 * q + 3)),
      at = SETTLE + 0.4 * chance(q);
    if (t < LAND) return this.turned(q, this.round(q, ROUNDS), old, part(t, at, at + 0.85));
    if (t < END) return this.turned(q, t < this.meets(q) ? old : now, t < this.meets(q) ? old : now, 0);
    const { from, to, u } = this.hand,
      a = this.plans[from].now.subarray(3 * q, 3 * q + 3),
      z = this.plans[to].now.subarray(3 * q, 3 * q + 3);
    return this.turned(q, verdict(...a), verdict(...z), part(u, 0.3 * chance(q), 0.7 + 0.3 * chance(q)));
  }
  /** Of how many questions the majority on screen gives an answer, and of how many a wrong one. */
  count(t) {
    let said = 0,
      wrong = 0;
    for (let q = 0; q < N; q++) {
      if (t < this.joined(q) + 0.9) continue;
      const { v } = this.look(q, t);
      said += v >= 0;
      wrong += v >= 0 && v !== this.gold[q];
    }
    return { said, wrong };
  }
  parts(q) {
    return q === this.first ? SPLIT : SPLIT + 1.4 + this.far(q) / 1200 + 0.2 * chance(q);
  }
  meets(q) {
    return MEET + 0.6 + this.far(q) / 1500 + 0.2 * chance(q);
  }
  /** When the three answers to question q become one. */
  joined(q) {
    return q === this.first ? JOIN : DROP + 1.2 + this.far(q) / 760 + 0.3 * chance(q);
  }
  at(t) {
    const { first, gold, tall, cards, answers, lifted, times, hand } = this,
      yours = t >= END,
      near = yours ? glide(hand.near, 0, 1) : 0;

    for (let q = 0; q < N; q++) {
      const one = q === first,
        x = this.x[q],
        y = this.y[q],
        join = this.joined(q),
        now = this.look(q, t),
        u = part(t, join + 0.5, join + 1.3),
        o = { x, y, w: W, h: H, alpha: +(t >= join + 0.5), shade: 1, ink: 1, back: -1, front: now.front, z: now.z, turn: now.turn, bend: now.bend, spin: 0 };
      if (t < join + 1.3 && t >= join + 0.5) Object.assign(o, flip(u, W, 1, 0.12), { turn: flip(u, W, 1).turn + Math.PI });
      const pale = this.pale(q, t);
      if (pale > 0) {
        // its print goes, and comes back thin: what is right in blue
        o.ink = pale < 0.5 ? 1 - 2 * pale : 0.17 * (2 * pale - 1);
        if (pale >= 0.5 && now.v === gold[q]) o.front = this.pictures?.thin(q) ?? 0;
      }
      const apart = t > this.parts(q) && t < this.meets(q);
      if (apart) o.alpha = 0;
      if (near) {
        const at = 0.3 * (this.far(q) / this.w) * chance(q);
        if (q !== hand.pick) away(o, glide(hand.near, at, at + 0.45));
      }
      cards.set(q, o);
      // the three answers: first as they come, white; later in the colour of right and wrong
      for (let j = 0; j < 3; j++) {
        const k = 3 * q + j,
          s = { front: -1, back: -1, ink: 1, w: W, h: H, turn: 0, bend: 0, alpha: 0, shade: 1, spin: 0, x, y, z: 0.1 };
        if (apart) {
          const { old, now: then } = this.plan,
            changes = old[k] !== then[k],
            a = t < TURN ? old[k] : then[k],
            of = t < TURN ? old : then,
            v = verdict(...of.subarray(3 * q, 3 * q + 3)),
            out = glide(t, this.parts(q), this.parts(q) + 0.8) * (1 - glide(t, this.meets(q) - 0.7, this.meets(q))),
            size = mix(1, SMALL, out);
          Object.assign(s, { w: W * size, h: H * size, x: x + SLOT[j][0] * W * out, y: y + SLOT[j][1] * H * out });
          s.z = (a === v ? 0.6 + 0.1 * j : 0.1) + 10 * Math.sin(Math.PI * out);
          s.front = this.face(q, a);
          s.alpha = v < 0 ? clamp(out * 4 - 0.4) : 1;
          if (changes && t >= LIFT && t < LAND + 1) s.alpha = 0; // this one is on its way
          if (changes && t >= LAND + 1) s.front = this.pictures?.changed(q, a) ?? 0;
        } else if (t < join + 1.3) {
          const lay = one ? DEAL + 0.62 * [2, 0, 1][j] : DROP + this.far(q) / 760 + 0.3 * chance(q) + 0.12 * j,
            v = part(t, lay, lay + 0.6),
            a = this.draws[k * R],
            same = a === this.round(q, 0) || this.round(q, 0) < 0,
            wide = one ? 1 : SMALL,
            // the first question: two of three become one, the third stays until the camera leaves
            go = glide(t, one && !same ? PULL - 0.2 : join, one && !same ? PULL + 0.6 : join + 0.5),
            [sx, sy] = one ? this.three[j] : SLOT[j];
          Object.assign(s, { w: W * mix(wide, 1, go), h: H * mix(wide, 1, go), x: x + sx * W * (1 - go), y: y + (sy * H + (one ? 50 * (1 - glide(v, 0, 1)) : 0)) * (1 - go) });
          s.z = (one ? 70 : 50) * (1 - glide(v, 0, 1)) + (same ? 0.4 + 0.1 * j : 0.1);
          s.spin = (1 - glide(v, 0, 1)) * (j - 1) * 0.25;
          s.alpha = clamp(v * 3) * +(t < join + 0.6 || (one && !same));
          s.front = this.pictures?.answer(q, a) ?? 0;
        }
        if (one && !apart && this.draws[k * R] !== this.round(q, 0) && t < PULL + 0.6) {
          // the one that was right shows it while the majority turns red
          const a = this.draws[k * R],
            r = part(t, JOIN + 1.3, JOIN + 2.15),
            go = glide(t, PULL - 0.2, PULL + 0.6),
            v = part(t, DEAL + 0.62 * [2, 0, 1][j], DEAL + 0.62 * [2, 0, 1][j] + 0.6);
          Object.assign(s, { w: W, h: H, x: x + this.three[j][0] * W * (1 - go), y: y + this.three[j][1] * H * (1 - go) + 50 * (1 - glide(v, 0, 1)), alpha: clamp(v * 3), z: s.z });
          if (r > 0) Object.assign(s, flip(r, W, 2, 0.12), { front: r < 0.5 ? this.pictures?.answer(q, a) ?? 0 : this.face(q, a) });
        }
        answers.set(k, s);
      }
    }
    // the answers that must change
    const { from, to, u } = hand,
      [A, B] = [this.plans[yours ? from : this.wish], this.plans[yours ? to : this.wish]];
    for (let k = 0; k < this.most; k++) {
      const p = yours && u >= 0.5 ? B : A,
        key = (yours && u < 0.5 ? A : p).changed[k];
      if (key === undefined || t < LIFT) {
        lifted.set(k, AWAY);
        continue;
      }
      const q = Math.floor(key / 3),
        [sx, sy] = SLOT[key % 3],
        slot = [this.x[q] + sx * W, this.y[q] + sy * H];
      if (t >= MOVE) {
        // in the visitor's hand every place where an answer has changed is blue; two cards lie there if two have
        const nth = p.changed.slice(0, k).filter((o) => Math.floor(o / 3) === q).length,
          out = Math.abs(2 * u - 1),
          v = verdict(...p.now.subarray(3 * q, 3 * q + 3));
        lifted.set(k, { x: this.x[q] + 7 * nth, y: this.y[q] - 7 * nth, w: W, h: H, ...flip(0), z: (10 + 3 * nth) * out, ink: 1, back: -1, front: v < 0 ? -1 : (this.pictures?.changed(q, v) ?? 0), frame: v < 0 ? 1 : 0, alpha: out * glide(t, MOVE + 0.3, END) * +(near < 0.02), shade: 1 });
        continue;
      }
      const up = glide(t, LIFT + 0.07 * k, LIFT + 0.95 + 0.07 * k) * (1 - glide(t, LAND + 0.03 * k, LAND + 0.8 + 0.03 * k)),
        r = part(t, TURN + 0.1 * k, TURN + 0.9 + 0.1 * k),
        size = mix(SMALL, tall ? 1.5 : 1.3, up),
        pose = flip(r, W * size, 2, 0.1);
      lifted.set(k, {
        x: mix(slot[0], this.x[q] * 0.94, up),
        y: mix(slot[1], this.y[q] * 0.92, up),
        w: W * size,
        h: H * size,
        ...pose,
        z: pose.z + up * 150 + 0.8,
        front: r < 0.5 ? (this.pictures?.large(q, p.old[key]) ?? 0) : (this.pictures?.changed(q, p.now[key]) ?? 0),
        back: -1,
        ink: 1,
        frame: 0,
        alpha: t < LAND + 1 ? 1 : 0,
        shade: 1,
      });
    }
    // the frame that the visitor holds
    const [hx, hy, hs] = this.spot(hand.x),
      held = glide(t, END - 0.5, END) * (1 - near);
    this.holder.set(0, { x: hx, y: hy, z: 6, w: hs * 1.75, h: hs * 1.3, front: -1, back: -1, frame: 1, alpha: held, shade: 1, vx: 0.02, vy: 0.02, vw: 0.96, vh: 0.96 });
    this.rounds(near, times);
    const words = this.words(t, near),
      cam = near ? travel(camera(shot(this.shots, t)), camera(this.close()), near) : shot(this.shots, t);
    return {
      cam,
      cards: [answers, cards, lifted, times, this.holder],
      words,
      say: yours ? { text: this.say(), alpha: 1, key: this.touched || hand.close ? `${to} ${hand.close && hand.pick}` : 'yours', loud: this.touched || hand.close ? this.tell() : undefined } : saying(this.lines, t),
    };
  }

  /* ---------- your turn ---------- */
  /** One question near, with its 32 rounds under it. */
  close() {
    const q = Math.max(0, this.hand.pick);
    return this.tall ? settled(this.free, true, 4 * CW + 10, 700, { x: this.x[q], y: this.y[q] + 193, blur: 0 }) : { x: this.x[q], y: this.y[q] + 96, zoom: fill(this.free, 9 * CW, 500), blur: 0 };
  }
  rounds(near, times) {
    const { pick } = this.hand,
      cols = this.tall ? 4 : 8;
    for (let k = 0; k < R; k++) {
      if (!near) {
        times.set(k, AWAY);
        continue;
      }
      const u = glide(near, 0.25 + 0.4 * (k / R), 0.6 + 0.4 * (k / R)),
        x = this.x[pick] + ((k % cols) + 0.5 - cols / 2) * CW,
        y = this.y[pick] + (this.tall ? 74 : 84) + Math.floor(k / cols) * (this.tall ? 60 : CH);
      times.set(k, { x: mix(this.x[pick], x, u), y: mix(this.y[pick], y, u), z: 0.1 + 40 * Math.sin(Math.PI * u), w: W * (this.tall ? 0.8 : 1), h: H * (this.tall ? 0.8 : 1), alpha: clamp(u * 6), shade: 1, front: this.face(pick, this.round(pick, k)), ink: 1 });
    }
  }
  right(q) {
    let n = 0;
    for (let k = 0; k < R; k++) n += this.round(q, k) === this.gold[q];
    return n;
  }
  say() {
    const { to, pick, near } = this.hand,
      n = Math.floor(this.plans[to].D * N + 1e-6);
    if (near > 0.5) return `Asked ${R} times, they are right ${b(this.right(pick))} times.`;
    if (!this.touched) return 'How many should be right? Pull the frame.';
    return n ? `For ${this.plans[to].right} of 100, at least ${b(n)} must change.` : `For ${this.plans[to].right} of 100, no answer must change.`;
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      Object.assign(h, { x: this.wish, to: this.wish, from: this.wish, u: 1, aim: this.wish, pick: -1, near: 0, close: false });
      return false;
    }
    let live = false;
    if (h.u < 1) {
      h.u = Math.min(1, h.u + dt / 1.1);
      live = true;
    }
    if (h.u === 1 && h.aim !== undefined && h.aim !== h.to) {
      this.want(h.aim);
      live = true;
    }
    const goal = h.aim ?? h.to;
    if (!h.held && h.x !== goal) {
      const d = goal - h.x;
      h.x = Math.abs(d) < 0.004 ? goal : h.x + d * (1 - Math.exp(-dt * 9));
      live = true;
    }
    const n = clamp(h.near + ((h.close ? 1 : -1) * dt) / 1.5);
    if (n !== h.near) {
      h.near = n;
      live = true;
    }
    return live;
  }
  want(k) {
    const h = this.hand;
    h.aim = k;
    if (k === h.to || h.u < 1) return; // the cards that turn now come down first
    Object.assign(h, { from: h.to, to: k, u: 0 });
    this.touched = true;
    this.told?.();
  }
  /** Where wish k stands on the floor. */
  spot(k) {
    const { y, size, step } = this.track,
      last = this.plans.length - 1;
    return [this.tall ? (k - last / 2) * step : k * step - (last * step) / 2 + size * 2.6, y, size];
  }
  on(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      [x0, y0, size] = this.spot(0),
      k = Math.round((x - x0) / this.track.step);
    if (Math.abs(y - y0) < size * 0.8 && k >= 0 && k < this.plans.length) return { wish: k };
    for (let q = 0; q < N; q++) if (Math.abs(x - this.x[q]) < CW / 2 && Math.abs(y - this.y[q]) < CH / 2) return { q };
    return {};
  }
  hover(e, lens, t) {
    if (t < END) return '';
    if (this.hand.close) return 'pointer';
    const on = this.on(e, lens);
    return on.wish !== undefined ? 'grab' : on.q !== undefined ? 'pointer' : '';
  }
  down(e, lens, t) {
    if (t < END || this.hand.close || this.on(e, lens).wish === undefined) return false;
    this.hand.held = true;
    this.move(e, lens);
    return true;
  }
  move(e, lens) {
    const x = (lens.touch(e.clientX, e.clientY)[0] - this.spot(0)[0]) / this.track.step;
    this.hand.x = clamp(x, 0, this.plans.length - 1);
    this.want(Math.round(this.hand.x));
  }
  up() {
    this.hand.held = false;
    this.want(Math.round(this.hand.x));
  }
  tap(e, lens, t) {
    if (t < END) return false;
    if (this.hand.close) this.hand.close = false;
    else {
      const { q } = this.on(e, lens);
      if (q !== undefined) this.open(q);
    }
    return true;
  }
  open(q) {
    Object.assign(this.hand, { pick: q, close: true });
    this.told?.();
  }
  key(e, t) {
    if (t < END) return false;
    const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (d) this.want(clamp(this.hand.to + d, 0, this.plans.length - 1));
    else if (e.key === 'Escape' && this.hand.close) this.hand.close = false;
    else return false;
    return true;
  }
  tell() {
    const { to, pick, close } = this.hand,
      p = this.plans[to];
    if (close) return `${this.D.q[pick][0]} The right answer: ${this.D.q[pick][1][this.gold[pick]]}. Asked ${R} times, the majority is right ${this.right(pick)} times.`;
    const n = Math.floor(p.D * N + 1e-6);
    return `For ${p.right} of 100 to be right, ${n ? `at least ${n} of 480 answers` : 'no answer'} must change.`;
  }

  /* ---------- words on the floor ---------- */
  broken(s, most) {
    return s.split(/(?<=[.?!]) /).flatMap((part) => {
      const out = [''];
      for (const w of part.split(' ')) (out.at(-1) + w).length > most && out.at(-1) ? out.push(w) : (out[out.length - 1] += (out.at(-1) && ' ') + w);
      return out;
    });
  }
  words(t, near) {
    const out = [],
      { first, tall, D, hand } = this,
      ask = 1 - glide(t, PULL - 0.3, PULL + 0.9),
      put = (q, size, most, y, alpha, x = this.x[q], align = 0.5) => {
        const l = this.broken(D.q[q][0], most);
        l.forEach((s, k) => out.push({ s, x, y: this.y[q] + y - (l.length - 1 - k) * size * 1.22, size, align, alpha }));
      };
    if (ask > 0) put(first, tall ? 15.5 : 23, tall ? 24 : 23, tall ? -56 : -54, ask);
    if (near > 0) {
      const { pick } = hand,
        a = glide(near, 0.5, 1),
        size = tall ? 28 : 30;
      put(pick, size, tall ? 24 : 40, -H / 2 - 24, a);
    }
    const yours = glide(t, END - 0.5, END) * (1 - near);
    if (yours > 0) {
      const size = this.spot(0)[2],
        x = this.spot(0)[0];
      this.plans.forEach((p, k) => {
        const [X, y] = this.spot(k);
        out.push({ s: String(p.right), x: X, y: y + size * 0.36, size, align: 0.5, top: true, z: 8, colour: Math.round(hand.x) === k ? 'ink' : 'blue', alpha: yours * (Math.round(hand.x) === k ? 1 : 0.8) });
      });
      out.push(tall ? { s: 'right of 100', x: 0, y: this.track.y + size * 1.35, size: size * 0.62, align: 0.5, alpha: yours, colour: 'ink2' } : { s: 'Right of 100', x: x - size * 1.1, y: this.track.y + size * 0.36, size, align: 1, alpha: yours, colour: 'ink2' });
    }
    return out;
  }
  /** The card of the home sheet lands here, and goes: nobody has answered yet. */
  get door() {
    return { x: this.x[this.first], y: this.y[this.first], w: W };
  }
}
