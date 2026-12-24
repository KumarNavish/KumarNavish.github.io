/* The film of the cups, as a pure function of time. A cup is one answer: how much syrup a child should get. Three AIs answer for twenty children; what
 * at least two of them say is given. The film shows how far one gets by moving their mistakes to other children, why no further, and how many answers
 * have to be corrected then: all of this is counted by vote.mjs. The children and the amounts are an example. At the end come three real AIs
 * and 160 questions, from data/majority.json. In "Your turn" the visitor sets the task, and the same counting answers. */
import { clamp, lens, mix } from './stage.mjs';
import { freePart, glide, part, saying, shot } from './film.mjs';
import { dice, reach, shove, STOP } from './nature.mjs';
import { turnPart } from './turn.mjs';
import { Cups, FULL, HIGH, level, Rails, WIDE, WRONG } from './cups.mjs';
import { count, lay, least, most, NOBODY, RIGHT, verdict } from './vote.mjs';

export const N = 20, // children
  NAMES = ['Mia', 'Ben', 'Eva', 'Leo', 'Ida', 'Sam', 'Zoe', 'Max', 'Lia', 'Jon', 'Tom', 'Ana', 'Kai', 'Eli', 'Amy', 'Noa', 'Ian', 'Joy', 'Rui', 'Ada'];
const [MIA, TOM, ADA] = [0, 10, 19],
  P = 27, // from child to child
  ROW = 66, // from AI to AI
  GIVEN = 2 * ROW + 92, // where the cup stands that the child gets
  BIG = 1.15, // and how large it is
  NAME = GIVEN + 30,
  BLOCK = 372, // on a tall window ten children stand before the other ten
  PITCH = 56,
  FLAT = 46, // the 160 cups are seen from higher up
  LANE = 20; // so far aside a cup passes the others of its row

/* ---------- the boards: rows[j][c] is what AI j says for child c ---------- */
/** At the start every AI is wrong ten times, mostly for the same children and by the same amount. */
export const START = (() => {
  const rows = [0, 1, 2].map(() => Array(N).fill(RIGHT)),
    same = [2, 0, 1, 2, 0, 1, 2]; // children 11 to 17
  rows[1][MIA] = 1;
  rows[0][TOM] = rows[2][TOM] = 2;
  same.forEach((v, k) => rows.forEach((r) => (r[11 + k] = v)));
  rows.forEach((r, j) => ((r[18] = (j + 1) % 3), (r[ADA] = j)));
  return rows;
})();
/** The moves along the rows from there to the best board, one after the other: [AI, from child, to child] for each cup. */
const both = (j, a, b) => [[j, a, b], [j, b, a]];
export const MOVES = [
  both(2, 10, 5),
  ...[1, 2, 3, 4].map((k) => [...both(1, 10 + k, k), ...both(2, 10 + k, 5 + k)]),
  [[1, 15, 16], [1, 16, 17], [1, 17, 15], [2, 15, 17], [2, 16, 15], [2, 17, 16]],
];
/** Each move in its part of the way of the handle, 0 to 1. The first one is made alone, up to FIRST. */
const FIRST = 0.4,
  SPAN = MOVES.map((_, k) => (!k ? [0, FIRST - 0.1] : k < 5 ? [FIRST + 0.09 * (k - 1), FIRST + 0.09 * (k - 1) + 0.17] : [0.66, 0.86])),
  TURNS = 0.1; // then the cup that is given changes
export const step = (rows, moves) => {
  const out = rows.map((r) => [...r]);
  for (const [j, a, b] of moves) out[j][b] = rows[j][a];
  return out;
};
/** The boards after no, one, two ... moves. */
export const BOARDS = MOVES.reduce((all, m) => [...all, step(all.at(-1), m)], [START]);
/** We want 18 children to get the right amount: for three more, two cups each must be corrected. The rest have one wrong cup already. */
export const WANT = 18;
export const FIXED = [[1, 15], [2, 15], [0, 16], [2, 16], [0, 17], [1, 17]];
export const END_BOARD = BOARDS.at(-1).map((r, j) => r.map((v, c) => (FIXED.some(([a, b]) => a === j && b === c) ? RIGHT : v)));
const given = (rows, c) => verdict(rows[0][c], rows[1][c], rows[2][c]);
const fullOf = (v) => (v === NOBODY ? 0 : v === RIGHT ? FULL : WRONG[v]);

/* ---------- the times ---------- */
const READ = 1.44,
  after = (t, long = READ) => +(t + long).toFixed(2);
const FILL = 1.3, // Mia's three cups are filled
  FEVER = 3.35, // Mia has a fever.
  GIVE = after(FEVER, 1.7),
  AGREE = GIVE + 1.1, // Two of them agree.
  OVER = after(AGREE), // the camera goes back to three children
  FILL2 = OVER + 1.2,
  GIVE2 = FILL2 + 1.2,
  TOMS = GIVE2 + 1.45, // Tom's two agree as well.
  FILL3 = after(TOMS),
  ADAS = FILL3 + 1.75, // Ada's three are all different.
  UP = after(ADAS), // into the rows, and the camera goes back
  COME = UP + 0.85, // the others come
  ALL = COME + 1.75, // The same for 20 children.
  RAILS = after(ALL),
  ADVICE = RAILS + 0.35, // People say: use AIs that make different mistakes.
  TRY = after(ADVICE, 1.5),
  MOVE = 3.7, // so long the hand of the film needs: first one mistake alone, slowly, then the others
  BEST = TRY + MOVE + 0.35, // The best that moving mistakes can do.
  IN = after(BEST, 1.7),
  WISH = IN + 1.4,
  MORE = WISH + 0.95, // One wrong AI is fine. But we want 18.
  OUT = after(MORE),
  SIX = OUT + 1.35, // These six are too many.
  FIX = after(SIX, 1.6),
  HOME = FIX + 1.5, // back to their places
  BACK = HOME + 0.75,
  DONE = BACK + 1.72, // Six corrections are enough.
  FAR = after(DONE),
  REAL = FAR + 1.55, // Three real AIs: each question keeps its mistakes.
  EIGHT = after(REAL, 2.6), // there is more to read over the cups
  LAST = EIGHT + 2.05, // At least eight.
  END = +after(LAST, 1.8).toFixed(1);
export const T = { FILL, FEVER, GIVE, AGREE, OVER, FILL2, GIVE2, TOMS, FILL3, ADAS, UP, COME, ALL, RAILS, ADVICE, TRY, BEST, IN, WISH, MORE, OUT, SIX, FIX, HOME, BACK, DONE, FAR, REAL, EIGHT, LAST, END };
const RISE = 0.9, // in the end the sentence to keep goes up first, then the camera goes over to the visitor's board
  THERE = 3;

/* ---------- how syrup and cups move ---------- */
const POUR = (v) => 0.3 + 0.75 * v; // seconds to fill a cup so far
/** Syrup is poured: it falls in, the level rises, the last of it falls after. */
function poured(t, v) {
  const long = POUR(v),
    top = 2.5 * HIGH;
  if (t <= 0) return { full: 0, from: 0, to: 0 };
  if (t > long + 0.4) return { full: v, from: 0, to: 0, tx: 0, ty: 0 };
  const head = Math.max(0, top - 4905 * t * t),
    u = clamp((t - 0.12) / long),
    full = v * u * (1 + 0.16 * (1 - u)) * (u < 0.06 ? u / 0.06 : 1),
    end = t - 0.12 - long + 0.1,
    tail = end > 0 ? top - 4905 * end * end : top,
    low = Math.max(head, level(full) - 0.4),
    stir = 0.05 * Math.sin(38 * t) * part(t, 0.1, 0.3) * (1 - part(t, long, long + 0.3));
  return { full, from: low, to: tail > low ? tail : low, tx: stir, ty: 0.6 * stir };
}
const NONE = { full: 0, red: 0, cross: 0, from: 0, to: 0, tx: 0, ty: 0 };
const holding = (v) => ({ ...NONE, full: fullOf(v), red: +(v >= 0), cross: +(v === NOBODY) });
const SINK = 0.4;
/** A cup that held `was` is emptied and gets `now`; null: it is empty. */
function changed(t, was, now) {
  if (t <= 0) return was === null ? NONE : holding(was);
  let u = t;
  if (was !== null) {
    if (t < SINK) {
      const k = 1 - (t / SINK) ** 1.6;
      return { ...holding(was), full: fullOf(was) * k, cross: +(was === NOBODY) * k };
    }
    u -= SINK;
  }
  if (now === NOBODY) return { ...NONE, cross: reach(u, 0.35, 0.1) };
  return { ...NONE, red: +(now >= 0), ...poured(u, fullOf(now)) };
}
/** How the syrup in a pushed cup leans: it lags behind, and swings a little when the cup stands. */
const swings = new Map();
function sway(T, top, push) {
  const key = `${T.toFixed(3)} ${push}`;
  if (!swings.has(key)) {
    const a = top / (push * STOP),
      out = [];
    let x = 0,
      v = 0;
    for (let k = 0; k < (T + 0.8) * 240; k++) {
      const t = k / 240,
        pull = t < a ? push : t < T ? -1 : 0;
      v += ((-0.055 * pull - x) * 420 - 13 * v) / 240;
      x += v / 240;
      out.push(x * (1 - glide(t, T + 0.35, T + 0.75)));
    }
    swings.set(key, out);
  }
  return swings.get(key);
}
/** A cup is pushed from a to b, starting at `start`. */
function moved(t, start, [ax, ay], [bx, by]) {
  if (t <= start) return { x: ax, y: ay };
  const to = [bx - ax, by - ay],
    far = Math.hypot(...to);
  if (far < 0.01) return { x: bx, y: by };
  const go = shove({ to, push: 3 });
  if (t >= start + go.T + 0.8) return { x: bx, y: by };
  const o = go.at(t - start),
    lean = sway(go.T, Math.sqrt((2 * far * STOP * 3) / 4), 3)[Math.floor((t - start) * 240)] ?? 0;
  return { x: ax + o.x, y: ay + o.y, tx: (lean * to[0]) / far, ty: (lean * to[1]) / far };
}
const bump = (e) => glide(e, 0, 0.22) * (1 - glide(e, 0.78, 1));

const cap = (n) => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n),
  big = (s) => s[0].toUpperCase() + s.slice(1);

export class Vote {
  /** D: majority.json */
  constructor(D) {
    this.real = this.asked(D);
    this.cups = new Cups(4 * N + 160 + 4 * N); // the board, the real answers, the visitor's board
    this.rails = new Rails(12);
    // no cup stands quite in its row
    const roll = dice(77);
    this.off = Array.from({ length: 4 * N }, () => [roll.between(-0.9, 0.9), roll.between(-1.3, 1.3)]);
    this.late = Array.from({ length: N }, () => roll());
    this.length = END;
    this.chapters = [
      { name: 'Three cups', at: 0, still: OVER - 0.05 },
      { name: 'Two can be wrong', at: OVER, still: UP - 0.05 },
      { name: 'Different mistakes', at: UP, still: IN - 0.05 },
      { name: 'Too many', at: IN, still: FIX - 0.05 },
      { name: 'Corrected', at: FIX, still: FAR - 0.05 },
      { name: 'Real AIs', at: FAR, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    const s = count(START);
    this.lines = [
      [FEVER, GIVE + 0.2, 'Three AIs say how much fever syrup<br>Mia needs. Red is a wrong amount.'],
      [AGREE, OVER + 0.3, 'Two agree, so Mia gets the right amount.'],
      [TOMS, FILL3 + 0.3, 'Tom’s two agree as well, but they are wrong.'],
      [ADAS, UP + 0.3, 'Ada’s are all different. We ask a doctor.'],
      [ALL, RAILS + 0.3, `Of 20 children, ${s.wrong} get a wrong amount now.`],
      [ADVICE, TRY + 0.5, 'People say: use AIs that make different mistakes.'],
      [BEST, IN + 0.3, 'Now 15 are right, and none wrong.<br>Spreading mistakes further cannot do more.'],
      [MORE, OUT + 0.3, 'One wrong AI is fine: the others outvote it.<br>But we want 18 right, not 15.'],
      [SIX, FIX + 0.3, 'These six mistakes are too many.<br>No other child can take one more.'],
      [DONE, FAR + 0.3, 'Six corrections are enough. Fewer never are.'],
      [REAL, EIGHT + 0.3, 'Here each question keeps its own mistakes.<br>Only which answers meet may change.'],
      [LAST, END, `At least ${cap(this.real.fixed.length)} answers must be corrected.<br>Then, at best, the vote is good enough.`],
    ];
    this.tries = [{ at: TRY, done: () => this.u > 0.985 && this.stood > 1.6 }];
    this.u = 0; // how far the visitor has moved the handle in the film
    this.u0 = 0;
    this.stood = 0;
    this.task = { w: 10, want: 15, fixed: false };
    this.clock = Infinity;
    this.frame(1440, 900);
  }
  /** One round of the real answers, put together from what the AIs said in the way that needs the fewest corrections: a column for each question. Those where
   * the vote is right come first, then the corrected ones, the wrong ones, and those where no two agree. */
  asked(D) {
    const plan = D.plans.find((p) => p.c === 90 && p.a === 5),
      columns = D.q.map(([, , gold], q) => {
        const old = [...plan.old.slice(3 * q, 3 * q + 3)],
          now = [...plan.new.slice(3 * q, 3 * q + 3)],
          wrong = [...new Set(old.filter((a) => a !== gold))],
          say = old.map((a) => (a === gold ? RIGHT : (wrong.indexOf(a) + q) % 3)),
          fix = [0, 1, 2].filter((j) => old[j] !== now[j]);
        return { q, say, fix, v: verdict(...say), all: say.filter((a) => a === RIGHT).length };
      }),
      kind = (c) => (c.fix.length ? 1 : c.v === RIGHT ? 0 : c.v === NOBODY ? 3 : 2);
    columns.sort((a, b) => kind(a) - kind(b) || b.all - a.all || a.q - b.q);
    const tally = (votes) => ({ right: votes.filter((v) => v === RIGHT).length, wrong: votes.filter((v) => v >= 0).length });
    return {
      columns, fixed: columns.flatMap((c, k) => c.fix.map((j) => [k, j])), D: plan.D,
      before: tally(columns.map((c) => c.v)), after: tally(columns.map((c) => verdict(...c.say.map((v, j) => (c.fix.includes(j) ? RIGHT : v))))),
    };
  }

  /* ---------- the place ---------- */
  /** Where the cup of AI j (3: the one that is given) for child c stands. */
  spot(j, c, exact) {
    const [dx, dy] = exact ? [0, 0] : this.off[j * N + c],
      y = j === 3 ? GIVEN : j * ROW;
    return this.tall ? [((c % 10) - 4.5) * P + dx, y + dy + BLOCK * Math.floor(c / 10)] : [(c - 9.5) * P + dx, y + dy];
  }
  /** At the start the three cups of a child stand side by side. */
  near(j, g) {
    const x = (g - 1) * 132;
    return j === 3 ? [x, 148] : [x + (j - 1) * 37, 66];
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h));
    this.turn = turnPart(w, h);
    /** The camera that shows all these points, as large as they fit into a box of the window. */
    const see = (points, box = [free[0], free[1] + 8, free[2], free[3] - (tall ? 34 : 32)], pitch = PITCH) => {
      const cam = { x: points[0][0], y: points[0][1], zoom: 1, pitch };
      for (let k = 0; k < 30; k++) {
        const l = lens(cam, w, h, free),
          p = points.map((q) => l.see(...q)),
          [x0, x1, y0, y1] = [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
        cam.x += ((x0 + x1) / 2 - box[0] - box[2] / 2) / cam.zoom;
        cam.y += ((y0 + y1) / 2 - box[1] - box[3] / 2) / cam.zoom / Math.cos((pitch * Math.PI) / 180);
        cam.zoom *= Math.min(box[2] / (x1 - x0), box[3] / (y1 - y0)) ** 0.8;
      }
      return cam;
    };
    const around = (x0, x1, y0, y1) => [[x0, y0, HIGH], [x1, y0, HIGH], [x0, y1, 0], [x1, y1, 0]],
      group = (g, wide) => around(this.near(0, g)[0] - wide, this.near(2, g)[0] + wide, 26, 188),
      half = tall ? 5 * P : 10 * P,
      deep = tall ? BLOCK : 0;
    this.half = half;
    this.railY = NAME + deep + (tall ? 38 : 46);
    this.railX = tall ? 92 : 130;
    const mia = see(group(0, tall ? 22 : 30)),
      board = see(around(-half - (tall ? 1 : 22), half + (tall ? 1 : 22), -12, this.railY + (tall ? 26 : 8))),
      three = tall ? null : see([...group(0, 20), ...group(2, 20)]),
      // where three more children should be helped: from the children with one wrong cup to the tray beside the rows
      close = see(around(tall ? -P : P, half + (tall ? 88 : 116), deep - 6, deep + NAME + (tall ? 44 : 20)));
    this.shown = board.zoom;
    this.fieldAt(free, tall, w);
    const f = this.fieldSize,
      field = see([[f.x - f.w / 2, f.y0, 20], [f.x + f.w / 2, f.y0, 20], [f.x - f.w / 2, f.y1, 0], [f.x + f.w / 2, f.y1, 0]], undefined, FLAT);
    this.fieldZoom = field.zoom;
    this.fieldLens = lens(field, w, h, free);
    this.shots = tall
      ? [[0, mia], [OVER, mia], [OVER + 1.3, see(group(1, 22))], [FILL3, see(group(1, 22))], [FILL3 + 1.1, see(group(2, 22))]]
      : [[0, mia], [OVER, mia], [OVER + 1.3, three], [FILL3, three]];
    this.shots.push([UP + 0.1, this.shots.at(-1)[1]], [UP + 1.5, board], [IN, board], [IN + 1.35, close], [BACK, close], [BACK + 1.35, board], [FAR, board], [FAR + 1.5, field]);
    // the visitor's board stands further on
    const { box } = this.turn;
    this.desk = f.x + f.w / 2 + 900;
    this.taskY = tall ? -78 : -76;
    const last = see(around(this.desk - half - (tall ? 1 : 24), this.desk + half + (tall ? 1 : 24), this.taskY - (tall ? 26 : 24), NAME + deep + (tall ? 58 : 48)), box);
    this.look = [[0, field], [RISE, field], [THERE, last]];
    this.mine = last;
    this.stand();
    return free;
  }
  fieldAt(free, tall, w) {
    const p = tall ? 32 : 30,
      b = tall ? 50 : 52,
      c = Math.cos((FLAT * Math.PI) / 180);
    let best = [0];
    for (let cols = 8; cols <= 40; cols++) {
      const rows = Math.ceil(160 / cols);
      if (160 % cols) continue;
      const z = Math.min(free[2] / (cols * p), free[3] / ((rows + 1) * b * c));
      if (z > best[0] + 1e-9) best = [z, cols, rows];
    }
    const [, cols, rows] = best,
      x = tall ? 900 : 1300;
    this.fieldSize = { x, w: cols * p, y0: tall ? -140 : -90, y1: rows * b + (tall ? 30 : -4) };
    this.cell = (k) => [x + ((k % cols) + 0.5 - cols / 2) * p + 1.6 * (((k * 7) % 5) / 4 - 0.5), (Math.floor(k / cols) + 0.5) * b + 1.8 * (((k * 3) % 7) / 6 - 0.5)];
  }

  /* ---------- the board of the film ---------- */
  /** The way of the handle, 0 to 1, at time t. */
  way(t, trying) {
    if (trying === 0) return this.u;
    if (t < TRY) return 0;
    const go = (a, b) => ((k) => k * k * (3 - 2 * k))(part(t - TRY - 0.1, a, b)); // slowly enough for the eyes to follow a cup
    return mix(this.u0, 1, FIRST * go(0, 0.48 * MOVE) + (1 - FIRST) * go(0.48 * MOVE, MOVE));
  }
  /** What the board says when the handle is at u. */
  told(u) {
    let k = 0;
    SPAN.forEach(([, b]) => (k += +(u >= b + TURNS / 2)));
    return count(BOARDS[k]);
  }
  board(t, u) {
    const { cups } = this,
      gone = t >= FAR + 1.5;
    if (gone) {
      for (let i = 0; i < 4 * N; i++) cups.set(i, { alpha: 0 });
      return;
    }
    const fill = [FILL, FILL2, FILL3],
      give = [GIVE, GIVE2, null];
    for (let c = 0; c < N; c++) {
      const g = [MIA, TOM, ADA].indexOf(c);
      for (let j = 0; j < 4; j++) {
        const i = j * N + c, // the cup that stands there at the start; it keeps its number
          home = this.spot(j, c),
          o = { alpha: 1, z: 0, tx: 0, ty: 0, cross: 0, ring: 0, from: 0, to: 0 };
        // it comes
        if (g >= 0) {
          const there = this.near(j, g),
            start = OVER + 0.5 + 0.12 * (g - 1) + 0.03 * j; // Tom's and Ada's cups come when the camera goes back
          if (g && t < start) o.alpha = 0;
          else Object.assign(o, g && t < UP ? moved(t, start, [there[0], there[1] + 420], there) : moved(t, UP + 0.1 + 0.05 * j, there, home));
        }
        else {
          const start = COME + 0.55 * this.late[c] + 0.03 * j,
            edge = this.edge + 60 * this.late[(c * 7) % N];
          if (t < start) o.alpha = 0;
          else Object.assign(o, moved(t, start, [home[0], home[1] + edge], home));
        }
        // what is in it
        if (j < 3) {
          Object.assign(o, g >= 0 && t < fill[g] + 3 ? changed(t - fill[g] - 0.14 * j, null, START[j][c]) : holding(START[j][c]), (({ tx, ty }) => (tx || ty ? { tx, ty } : {}))(o));
          if (u > 0) this.along(o, j, c, u);
          this.repair(o, j, c, t);
        } else {
          const v = given(START, c);
          if (g >= 0 && t < UP) Object.assign(o, v === NOBODY ? (({ cross }) => ({ ...NONE, cross }))(changed(t - FILL3 - 1.0, null, v)) : changed(t - give[g], null, v));
          else Object.assign(o, { ...holding(v), tx: o.tx, ty: o.ty });
          this.turns(o, c, u);
          if (t > HOME && c >= 15 && c < 18) Object.assign(o, changed(t - BACK - 0.06 * (17 - c), NOBODY, RIGHT));
        }
        cups.set(i, { ...o, size: j === 3 ? BIG : 1, line: 1 });
      }
    }
  }
  /** Along the row while the handle moves. */
  along(o, j, c, u) {
    let at = c;
    MOVES.forEach((moves, k) => {
      const m = moves.find(([r, a]) => r === j && a === at),
        [a, b] = SPAN[k];
      if (!m || u <= a) return;
      const e = glide(u, a, b),
        [x0, y0] = this.spot(j, m[1]),
        [x1, y1] = this.spot(j, m[2]),
        up = bump(part(u, a, b));
      o.x = mix(x0, x1, e);
      o.y = mix(y0, y1, e) + (this.tall ? 0 : up * LANE * Math.sign(x0 - x1));
      if (this.tall) o.z = 34 * up;
      if (!k && a === 0 && m[1] === TOM) o.ring = -up; // the first mistake that moves is marked
      at = u >= b ? m[2] : at;
      o.now = m[2];
    });
    o.now ??= c;
    if (u >= 1) [o.x, o.y] = this.spot(j, o.now);
  }
  /** The cup that is given, while the handle moves. */
  turns(o, c, u) {
    MOVES.forEach((moves, k) => {
      const [was, now] = [given(BOARDS[k], c), given(BOARDS[k + 1], c)],
        p = part(u, SPAN[k][1], SPAN[k][1] + TURNS);
      if (was === now || p <= 0) return;
      const down = 1 - part(p, 0, 0.45),
        up = part(p, 0.45, 1);
      Object.assign(o, down > 0 ? { full: fullOf(was) * down } : { ...holding(now), full: fullOf(now) * up, cross: up * (now === NOBODY) });
    });
  }
  /** The six cups that find no place: beside their rows, emptied, filled right, and back. */
  repair(o, j, c, t) {
    const k = t > OUT ? FIXED.findIndex(([r, d]) => r === j && d === (o.now ?? -1)) : -1;
    delete o.now;
    if (k < 0) return;
    const [, d] = FIXED[k],
      home = this.spot(j, d),
      two = FIXED.findIndex(([r]) => r === j) === k ? 1 : 0, // the one farther from the edge comes to stand nearer to it
      tray = [this.half + (this.tall ? 24 : 46) + 34 * (1 - two), home[1] + 4],
      at = FIX + 0.07 * k;
    const out = moved(t, OUT + 0.14 * two + 0.05 * j, home, tray),
      back = t > HOME ? moved(t, HOME + 0.12 * (1 - two) + 0.04 * j, tray, home) : null,
      go = back ?? out,
      lane = (p) => LANE * bump(clamp((p.x - home[0]) / (tray[0] - home[0])));
    Object.assign(o, t > FIX ? changed(t - at, BOARDS.at(-1)[j][d], RIGHT) : {}, go);
    o.y += lane(go);
    o.ring = -glide(t, SIX - 0.3, SIX - 0.05) * (1 - glide(t, at + 0.2, at + SINK));
  }

  /* ---------- the real answers ---------- */
  /** What the vote gives for each question; then the corrected answers turn eight wrong votes right. */
  field(t) {
    const { cups, real } = this,
      from = 4 * N,
      on = t >= FAR && t < END + 9;
    real.columns.forEach((c, k) => {
      if (!on) return cups.set(from + k, { alpha: 0 });
      const [x, y] = this.cell(k),
        f = real.fixed.findIndex(([a]) => a === k),
        at = EIGHT + 0.08 * f,
        v = f >= 0 && t > at ? changed(t - at, c.v, RIGHT) : holding(c.v);
      cups.set(from + k, { ...v, x, y, z: 0, size: 1, alpha: 1, line: 1, ring: f >= 0 ? glide(t, at, at + 0.3) : 0 });
    });
  }
  /** Over them: what they are, and how many are right and wrong. */
  count160(t, put) {
    const f = this.fieldSize,
      { tall } = this,
      size = (tall ? 18 : 25) / this.fieldZoom, // both find room side by side
      { right, wrong } = this.real[t < LAST - 0.3 ? 'before' : 'after'],
      alpha = glide(t, REAL - 0.3, REAL - 0.05) * (1 - glide(t, END + 0.3, END + 0.8)),
      y = f.y0 + 16,
      allowed = Math.floor(0.05 * (right + wrong)); // at least 95 in 100 of the answers should be right
    // what is wrong now, and under it what we allow
    const line = (tall ? 25 : 33) / this.fieldZoom / Math.cos((FLAT * Math.PI) / 180),
      x = tall ? f.x - f.w / 2 : f.x + f.w / 2,
      o = { align: tall ? 0 : 1 },
      l = this.fieldLens,
      [edge] = l.see(x, y),
      under = (y) => l.touch(edge, l.see(x, y)[1])[0]; // the lines end one under the other, though the floor runs away from us
    put('Three real AIs vote on 160 questions.', tall ? under(y - 2 * line) : f.x - f.w / 2, y - (tall ? 2 : 1) * line, size, { align: 0, alpha });
    put(`${wrong} of ${right + wrong} given answers are wrong.`, under(y - line), y - line, size, { ...o, colour: 'red', alpha: alpha * (1 - glide(t, EIGHT, EIGHT + 0.2) * (1 - glide(t, LAST - 0.3, LAST - 0.05))) });
    put(`We allow 5 in 100, that is ${allowed}.`, x, y, size, { ...o, alpha });
  }

  at(t, { idle = Infinity, calm = false, trying = null } = {}) {
    const yours = t >= END,
      since = (this.since = yours ? (calm ? Infinity : idle) : -1);
    this.trying_ = trying === 0;
    if (t < TRY - 0.01 && trying === null) this.u0 = 0;
    const u = this.way(t, trying);
    this.edge = 640;
    this.board(t, u);
    this.field(t);
    if (yours && calm) this.finish();
    this.table(yours);
    this.lead(t, u, trying, yours);
    const s = this.told(u);
    return {
      cam: shot(yours ? this.look : this.shots, yours ? Math.min(since, 9) : t),
      glass: { cups: this.cups, rails: this.rails },
      words: this.words(t, yours),
      say: yours
        ? { text: this.say(), alpha: part(since, THERE, THERE + 0.3), key: this.touched ? this.say() : 'yours', loud: this.say().replace(/<br>/g, ' ').replace(/ <button.*/, '') }
        : trying === 0
          ? { text: this.trial(s, u), alpha: 1, key: `try ${s.right} ${+(u > 0.985)}` }
          : saying(this.lines, t),
      live: yours && since < THERE + 0.4,
      ...(this.tall && { white: this.white(yours ? part(Math.min(since, 9), 0, 0.5) : 0) }),
    };
  }
  /** On a tall window the cups come close to the name of the page: white over them as well as under them. */
  white(u) {
    return { top: mix(50, 96, u), bottom: mix(142, 218, u), soft: mix(26, 12, u) };
  }
  trial(s, u) {
    if (!this.tried) return 'Pull the blue handle. Mistakes move to other<br>children. Each AI stays as good as it is.';
    return u > 0.985 ? `You moved the mistakes as well as possible.<br>${s.right} are right now, and none are wrong.` : `You only moved mistakes to other children.<br>Now ${s.right} are right and ${s.wrong} are wrong.`;
  }

  /* ---------- the lines and handles, and the words on the floor ---------- */
  /** The wish: a line under the names of so many children, with a handle at its end. Writes three rails from `at` on; returns where the handle is. */
  wish(at, n, alpha, r, desk = 0) {
    const { rails, tall, half } = this,
      y = NAME + 14,
      last = tall && n > 10 ? 1 : 0,
      line = (k, c, b) => rails.set(at + k, { ax: desk - half, ay: y + b * BLOCK, bx: desk - half + c * P, by: y + b * BLOCK, r: 0.8, knob: 0, tone: 2, alpha: c > 0 ? alpha : 0 });
    line(0, last ? 10 : n, 0);
    line(1, last ? n - 10 : 0, 1);
    const x = desk - half + (n - 10 * last) * P,
      Y = y + last * BLOCK;
    rails.set(at + 2, { ax: x, ay: Y, bx: x, by: Y, r, knob: 1, tone: 2, alpha });
    return [x, Y];
  }
  lead(t, u, trying, yours) {
    const { rails, railX: x, railY: y, tall } = this,
      a = yours ? 0 : trying === 0 ? 1 : glide(t, RAILS, RAILS + 0.3) * (1 - glide(t, BEST + 1.5, IN)),
      w = yours || t < WISH ? 0 : glide(t, WISH, WISH + 0.25) * (1 - glide(t, FAR, FAR + 0.3)),
      n = 15 + 3 * clamp(reach(t - WISH - 0.25, 0.65, 0.02)),
      m = this.marks,
      kx = mix(-x, x, u);
    rails.set(0, { ax: -x, ay: y, bx: x, by: y, r: 0.5, knob: 0, tone: 3, alpha: a });
    rails.set(1, { ax: -x, ay: y, bx: kx, by: y, r: 0.8, knob: 0, tone: 2, alpha: a });
    rails.set(2, { ax: kx, ay: y, bx: kx, by: y, r: tall ? 13 : 9, knob: 1, tone: 2, alpha: a });
    this.ends = { a, w, n: Math.round(n), at: this.wish(3, n, w, tall ? 8 : 5) };
    // the visitor's handles: the mistakes behind the cups of the AIs, the wish in front of the children
    const v = +yours,
      hand = tall ? 13 : 9;
    rails.set(6, { ax: m.x0, ay: m.y, bx: m.x1, by: m.y, r: 0.5, knob: 0, tone: 3, alpha: v });
    rails.set(7, { ax: m.x0, ay: m.y, bx: m.kx, by: m.y, r: 0.8, knob: 0, tone: 2, alpha: v });
    rails.set(8, { ax: m.kx, ay: m.y, bx: m.kx, by: m.y, r: hand, knob: 1, tone: 2, alpha: v });
    this.grip = this.wish(9, m.n, v, hand, this.desk);
  }
  words(t, yours) {
    const out = [],
      { tall } = this,
      px = yours ? this.mine.zoom : this.shown, // pixels to a unit where the board stands
      two = this.turn.two / px,
      less = (tall ? 12 : 15) / px,
      put = (s, x, y, size, o) => out.push({ s, x, y, size, align: 0.5, stand: true, ...o });
    if (!yours && t < FAR + 1.5) {
      const late = glide(t, COME + 1, COME + 1.35),
        go = glide(t, UP + 0.1, UP + 0.6);
      NAMES.forEach((s, c) => {
        const g = [MIA, TOM, ADA].indexOf(c),
          [x, y] = this.spot(3, c, true);
        if (g < 0) return put(s, x, y + 27, less, { alpha: late });
        const [nx, ny] = this.near(3, g);
        put(s, mix(nx, x, go), mix(ny + 36, y + 27, go), mix(tall ? 9 : 7.5, less, go), { alpha: g ? glide(t, OVER + 1.1, OVER + 1.4) : 1 });
      });
      for (let j = 0; j < 3; j++) {
        const [nx, ny] = this.near(j, 0);
        put(`AI ${j + 1}`, nx, ny - 20, tall ? 5.4 : 4, { z: HIGH, alpha: 1 - glide(t, OVER + 0.2, OVER + 0.6), colour: 'ink2' });
        if (!tall) put(`AI ${j + 1}`, -this.half - 8, j * ROW, less, { align: 1, z: 8, colour: 'ink2', alpha: late });
      }
      const { a, w, n, at } = this.ends;
      for (const [s, k] of [['same mistakes', -1], ['different mistakes', 1]])
        put(s, k * (this.railX + (tall ? 14 : 13)), this.railY + (tall ? 34 : 4), tall ? 14 / px : two, { align: (k > 0) === tall ? 1 : 0, alpha: a });
      put(`${n} should be right`, at[0] + (tall ? 0 : 10), at[1] + (tall ? 25 : 4.5), (tall ? 15 : 15) / px, { align: tall ? 1 : 0, alpha: w, colour: 'blue' });
    }
    if (t > FAR && (!yours || this.since < 1)) this.count160(yours ? END + this.since : t, put);
    if (yours) {
      const m = this.marks,
        { w, want: k } = this.task,
        [gx, gy] = this.grip,
        right = tall ? 26 : 15;
      NAMES.forEach((s, c) => {
        const [x, y] = this.spot(3, c, true);
        put(s, x + this.desk, y + 27, less);
      });
      if (!tall) for (let j = 0; j < 3; j++) put(`AI ${j + 1}`, this.desk - this.half - 8, j * ROW, less, { align: 1, z: 8, colour: 'ink2' });
      put(`Each AI is wrong for ${w} of 20`, clamp(m.kx, m.x0 + 75, m.x1 - 75), m.y - (tall ? 24 : 21), 1.12 * two, { colour: 'blue' });
      put(tall ? `${k} should be right` : `${k} should get the right amount`, clamp(gx, this.desk - this.half + 62, this.desk + this.half - (tall ? 66 : 62)), gy + right + (tall ? 8 : 12), two, { colour: 'blue' });
    }
    return out;
  }

  /* ---------- your turn ---------- */
  get marks() {
    const { hold, half } = this,
      now = (k) => (hold?.what === k ? hold.v : this.task[k]);
    return { x0: this.desk - half, x1: this.desk + half, y: this.taskY, kx: this.desk - half + (now('w') / N) * 2 * half, n: now('want') };
  }
  /** What the visitor's board should show. */
  goal() {
    const { w, want, fixed } = this.task,
      l = lay([w, w, w], N, want);
    return { rows: l.rows.map((r, j) => r.map((v, c) => (fixed && l.must[j][c] ? RIGHT : v))), must: l.must, need: least([w, w, w], N, want), most: most([w, w, w], N) };
  }
  /** At the start, and in another window: all stands where it belongs. */
  stand() {
    const g = (this.now = this.goal());
    this.own = [];
    for (let j = 0; j < 4; j++)
      for (let c = 0; c < N; c++) {
        const v = j < 3 ? g.rows[j][c] : given(g.rows, c),
          [x, y] = this.spot(j, c);
        this.own.push({ j, c, v, ring: j < 3 && g.must[j][c] && !this.task.fixed ? -1 : 0, x0: x, y0: y, x, y, move: -9, was: v, fill: -9, ring0: 0 });
      }
    this.clock = 99;
  }
  /** The task was changed: cups that say the same go over to where they are needed, the others are emptied and filled anew. */
  set(o) {
    const before = JSON.stringify(this.task);
    Object.assign(this.task, o);
    if (JSON.stringify(this.task) === before) return;
    this.touched = true;
    const g = (this.now = this.goal()),
      at = this.clock;
    for (let j = 0; j < 3; j++) {
      const mine = this.own.filter((q) => q.j === j).sort((a, b) => a.c - b.c),
        cells = new Set(Array(N).keys()),
        take = (q, c) => {
          cells.delete(c);
          mine.splice(mine.indexOf(q), 1);
          const v = g.rows[j][c],
            [x, y] = this.spot(j, c),
            p = this.pose(q, at);
          if (q.c !== c) Object.assign(q, { x0: p.x, y0: p.y, x, y, c, move: at });
          if (q.v !== v) Object.assign(q, { was: q.v, v, fill: at + 0.18 + 0.025 * c });
          const ring = g.must[j][c] && !this.task.fixed ? -1 : g.must[j][c] ? 1 : 0;
          Object.assign(q, { ring });
        };
      for (const q of [...mine]) if (g.rows[j][q.c] === q.v) take(q, q.c);
      for (const v of [RIGHT, 0, 1, 2])
        for (const q of mine.filter((q) => q.v === v)) {
          const c = [...cells].sort((a, b) => a - b).find((c) => g.rows[j][c] === v);
          if (c !== undefined) take(q, c);
        }
      for (const q of [...mine]) take(q, Math.min(...cells));
    }
    for (const q of this.own.filter((q) => q.j === 3)) {
      const v = given(g.rows, q.c);
      if (q.v !== v) Object.assign(q, { was: q.v, v, fill: at + 0.55 + 0.02 * q.c });
    }
    this.told_?.();
  }
  pose(q, at) {
    const u = at - q.move,
      far = Math.hypot(q.x - q.x0, q.y - q.y0),
      T = 0.42 + 0.0007 * far,
      e = glide(u, 0, T),
      up = far > 1 ? bump(part(u, 0, T)) : 0;
    return { x: mix(q.x0, q.x, e), y: mix(q.y0, q.y, e) + (this.tall ? 0 : up * LANE * Math.sign(q.x0 - q.x) * Math.min(1, far / P)), z: this.tall ? 34 * up : 0 };
  }
  table(on) {
    const from = 4 * N + 160;
    this.own.forEach((q, i) => {
      if (!on) return this.cups.set(from + i, { alpha: 0 });
      const p = this.pose(q, this.clock);
      this.cups.set(from + i, { ...NONE, ...changed(this.clock - q.fill, q.was, q.v), x: p.x + this.desk, y: p.y, z: p.z, size: q.j === 3 ? BIG : 1, line: 1, ring: q.ring, alpha: 1 });
    });
  }
  finish() {
    this.clock += 9;
  }
  say() {
    const { need, most: best } = this.now,
      { want, fixed } = this.task;
    if (!this.touched) return 'How many children should get the right amount?<br>Move the blue handles. Are different mistakes enough?';
    if (fixed && need) return `Now ${want} children get the right amount, and none a wrong one.<br>Fewer than ${cap(need)} ${need === 1 ? 'correction' : 'corrections'} can never do it.`;
    if (need) return `Different mistakes are not enough.<br>At least ${cap(need)} ${need === 1 ? 'cup' : 'cups'} must be corrected. <button type="button">Correct ${need === 1 ? 'it' : 'them'}</button>`;
    if (want === best) return best === N ? 'Different mistakes are enough<br>to help all 20 children.' : `Different mistakes are enough for ${want} children,<br>but not for one more.`;
    return `Different mistakes are enough for ${want} ${want === 1 ? 'child' : 'children'}.<br>${best === N ? 'Even all 20 are possible.' : `${best} are possible, but not one more.`}`;
  }
  /* ---------- the hand ---------- */
  /** Which handle is under the pointer. */
  under(e, l, t) {
    const wide = e.pointerType === 'touch' ? 30 : 24,
      near = (x, y) => (([a, b]) => Math.hypot(a - e.clientX, b - e.clientY) < wide)(l.see(x, y, 0));
    if (this.trying_) return near(mix(-this.railX, this.railX, this.u), this.railY) ? 'u' : null;
    if (t < END || this.since < THERE - 0.2) return null;
    const m = this.marks;
    return near(m.kx, m.y) ? 'w' : near(...this.grip) ? 'want' : null;
  }
  hover(e, l, t) {
    return this.under(e, l, t) ? 'ew-resize' : '';
  }
  down(e, l, t) {
    const what = this.under(e, l, t);
    if (!what) return false;
    this.hold = { what };
    this.move(e, l);
    return true;
  }
  move(e, l) {
    const { hold } = this;
    if (!hold) return;
    const [x, y] = l.touch(e.clientX, e.clientY, 0);
    if (hold.what === 'u') {
      this.u = clamp((x + this.railX) / (2 * this.railX));
      this.tried = true;
      this.stood = 0;
      return;
    }
    const m = this.marks;
    if (hold.what === 'w') hold.v = clamp((x - m.x0) / (m.x1 - m.x0)) * N;
    else if (this.tall) {
      const block = y > NAME + 60 ? 1 : 0;
      hold.v = clamp(10 * block + clamp((x - this.desk) / P + 5, block ? 0.6 : 0, 10), 0, N);
    } else hold.v = clamp((x - m.x0) / P, 0, N);
    this.set({ [hold.what]: Math.max(+(hold.what === 'want'), Math.round(hold.v)), fixed: false });
  }
  up() {
    this.hold = null;
  }
  key(e, t) {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key],
      up = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (this.trying_ && by) {
      this.u = clamp(this.u + 0.125 * by);
      this.tried = true;
      this.stood = 0;
      return true;
    }
    if (t < END || !e.target?.classList?.contains('turn') || !(by || up)) return false;
    const { w, want } = this.task;
    this.set(by ? { want: clamp(want + by, 1, N), fixed: false } : { w: clamp(w + up, 0, N), fixed: false });
    return true;
  }
  correct() {
    this.set({ fixed: true });
  }
  /** After the try: the hand of the film goes on from where the visitor left the handle. */
  drop() {
    this.u0 = this.u;
    this.u = 0;
    this.stood = 0;
    this.tried = false;
    this.hold = null;
  }
  tick(dt) {
    this.stood += dt;
    const before = this.clock;
    this.clock += dt;
    if (this.clock > 1e6) this.clock = 1e6;
    return this.own.some((q) => before - Math.max(q.move, q.fill) < 2.6);
  }
  /** Into this the card of the home page turns: the place of Mia's middle cup. */
  get door() {
    const [x, y] = this.near(1, 0);
    return { x, y: y + 22, w: 74, fade: [0.5, 0.8] };
  }
}
