/* Can a map tell how long a delivery takes? A van at two stops of one example area; 795 blank areas of Boston, and close to them a van that can try only a few (the
 * visitor puts it there); the same example beside another one, and the signs of both, counted; then the map alone sorts all 795, and beside them lies
 * what the planned times of the stops say. In the end the city under the visitor's hand.
 * A pure function of time; how things move: nature.mjs and van.mjs. The numbers of the areas are read off a figure; the two large areas are examples. */
import { Cards, clamp, fill, lens as eye, mix } from './stage.mjs';
import { chance, framed, freePart, glide, part, saying, shot } from './film.mjs';
import { dice, drawn, letGo, reach, shove, spring } from './nature.mjs';
import { margins, settle, sink, turnPart } from './turn.mjs';
import { Pieces, SIDE, bar } from './city.mjs';
import { area, outside } from './houses.mjs';
import { drive, road, trip } from './van.mjs';

const b = (s) => `<b>${s}</b>`,
  RED = [0.812, 0.208, 0.09],
  BLUE = [0.247, 0.357, 0.753],
  HERO = 676, // its streets are those of the example of a city area,
  HOME = 399, // and of the one with homes
  SIZE = 34, // how much larger an example lies on the table than an area of the city
  WIDE = 14.32, // an area, from side to side
  HIGH = 16.54 * 0.953,
  ROUTE = [[18, 165], [127, 87], [207, 182], [91, 288]], // where the van drives; 0 to 255 is 450 metres
  STOPS = [[56, 136], [96, 109], [183, 153]],
  VAN = 0.9,
  STANDS = [63, 262], // so many seconds it stands at the two stops
  LONG = 150, // longer than that is a long stop
  MEDIAN = [95, 147], // seconds of a typical stop: homes, city
  MOST = [231, 675], // areas in the middle of many homes, and in the middle of the busy city
  MIDDLE = 0.3, // an area with this share of long stops is neither blue nor red
  KNOWN = 0.62, // how blue or red the two kinds are
  LIES = -72, // on a wide window the city lies on its long side: so far the camera goes round it
  CARRY = 0.55, // so long a hand has something on the way
  READ = 1.4, // a sentence is there and all lies still
  after = (t, more = 0) => +(t + READ + more).toFixed(2);
/** So many seconds as minutes, and as hours for a round of 100 stops. */
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`,
  round = (s) => `${Math.floor(s / 3600)}h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}`;
/** The colour of a share of long stops: from blue over nearly white to red. */
export const shade = (p) => (p < MIDDLE ? (-KNOWN * (MIDDLE - p)) / MIDDLE : Math.min(1, (0.85 * (p - MIDDLE)) / 0.4));
const PLACES = [['Brighton', 49, 105], ['Charlestown', 319, 57], ['East Boston', 481, 33], ['South Boston', 469, 186], ['Dorchester', 445, 357], ['Hyde Park', 229, 651], ['West Roxbury', 43, 594]];

/* ---------- the way of the van in the example ---------- */
const onTile = (p) => p.map((v) => (v / 255 - 0.5) * SIDE),
  way = road(ROUTE.map(onTile)),
  along = (p) => {
    const [x, y] = onTile(p);
    let best = 0,
      far = Infinity;
    for (let s = 0; s < way.long; s += 0.02) {
      const [a, c] = way.at(s),
        d = Math.hypot(a - x, c - y);
      if (d < far) [far, best] = [d, s];
    }
    return best;
  },
  PLACE = STOPS.map(along),
  DOOR_FAR = 3.1, // from the first door to the second, along the street
  HOW = { go: 7, brake: 8, side: 12 },
  LEGS = [drive(way, PLACE[0], PLACE[1], HOW), drive(way, PLACE[1], PLACE[2], HOW)];

/* ---------- the times: one thing at a time ---------- */
const HALF = 2.4, // Drivers spend more than half their day ...
  GO = after(HALF),
  STAND = GO + LEGS[0].T, // it stands, and the driver walks to the door and back
  SHORT = STAND + 1.15, // This stop takes one minute.
  ON = after(SHORT),
  STAND2 = ON + LEGS[1].T,
  FULL = STAND2 + 2.5, // Here no place is free ...
  OUT = after(FULL), // over to the city
  AREAS = OUT + 2.0, // These are 795 areas ...
  TAKE = after(AREAS, 0.05), // close to some of them
  NEAR = TAKE + 1.5, // the van is put there
  TRY = NEAR + 0.62,
  EACH = 0.84,
  UP = TRY + 0.1 + 3 * EACH + 0.1, // and back over the whole city
  KNOW = UP + 1.5, // Three areas are known ...
  BACK = after(KNOW),
  MAP = BACK + 1.85, // A map already shows ...
  COUNT = after(MAP),
  LIGHT = 0.5,
  SIGNS = COUNT + 4 * LIGHT + 0.25, // A computer learned which mean long stops
  OVER = after(SIGNS),
  SORT = OVER + 1.8, // the map sorts them
  SORTED = SORT + 1.6,
  SLIPS = after(SORTED), // slow, quick
  TIMES = SLIPS + 0.3, // A typical stop is planned ...
  WIDER = after(TIMES, 0.1), // beside it the planned times
  LAY = WIDER + 1.8,
  REAL = LAY + 1.92, // The planned times agree in two of three areas
  LAST = after(REAL), // Before a van drives ...
  END = after(LAST, 0.4);
export const T = { HALF, GO, STAND, SHORT, ON, STAND2, FULL, OUT, AREAS, TAKE, NEAR, TRY, UP, KNOW, BACK, MAP, COUNT, SIGNS, OVER, SORT, SORTED, SLIPS, TIMES, WIDER, LAY, REAL, LAST, END };
const AWAY = 0.05, // your turn: the second city is drawn away,
  TURN = 0.45, // the camera goes over,
  LIFT = TURN + 1.4, // and one area is lifted out;
  READY = LIFT + 0.95;
/** Beside the way at s: the point `off` from its middle, on the far side of the street; and how a house stands there with its door to the street. */
const beside = (s, off) => {
    const [x, y] = way.at(s),
      [X, Y] = way.at(s + 0.1),
      l = Math.hypot(X - x, Y - y),
      n = [(Y - y) / l, -(X - x) / l];
    return { x: x + n[0] * off, y: y + n[1] * off, a: Math.atan2(-n[0], n[1]), n };
  },
  KERB = 0.44, // where the driver walks
  DOORS = [PLACE[1] + 0.85, PLACE[1] + 0.1 + DOOR_FAR],
  house = (s, o) => ({ ...o, ...(({ x, y, a }) => ({ x, y, a }))(beside(s, 0.5 + o.d / 2)) }),
  // the two houses that get a parcel, and the cars that stand before the second
  TARGETS = [house(DOORS[0], { sort: 'house', w: 0.95, d: 0.62, h: 0.42, roof: 0.26 }), house(DOORS[1], { sort: 'flat', w: 1.5, d: 0.85, h: 1.05, roof: 0 })],
  CARS = [-1.05, -0.5, 0.05, 0.6, 1.15, 1.7].flatMap((q, i) => [0.27, -0.27].map((off, j) => ({ sort: 'car', ...beside(DOORS[1] + q + 0.06 * chance(i, j), off), w: 0.42, d: 0.19, h: 0.13, roof: 0 }))),
  // where nothing else may stand, so that the street is seen
  CLEAR = [...Array.from({ length: 26 }, (_, i) => beside(PLACE[0] + (PLACE[2] - PLACE[0]) * (i / 25), -0.85)).map((o) => [o.x, o.y, 0.62]), ...Array.from({ length: 16 }, (_, i) => beside(PLACE[2] - i * 0.2, KERB)).map((o) => [o.x, o.y, 0.3]), ...TARGETS.map((o) => [o.x, o.y + 0.5, 1.25])],
  // the way from the van to the door, as points
  PATHS = [0, 1].map((k) => {
    const from = PLACE[k + 1] - 0.1,
      to = DOORS[k],
      row = Array.from({ length: 13 }, (_, i) => beside(mix(from, to, i / 12), KERB));
    return road([...(k ? [beside(from, 0.26)] : []), ...row, beside(to, 0.56)].map((o) => [o.x, o.y]).filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.01), 0.05);
  });
const van = trip(way, [[GO, LEGS[0]], [ON, LEGS[1]]], { size: 0.69 * VAN });
/** The driver's walk: out at `start`, standing at the door, and back, in units of the walk's length. */
const walk = (t, start, there, rest) => {
  const u = t - start;
  return u <= 0 ? null : u < there ? { u: glide(u, 0, there), box: true } : u < there + rest ? { u: 1, box: false } : u < 2 * there + rest ? { u: 1 - glide(u, there + rest, 2 * there + rest), box: false, back: true } : null;
};

const SORTS = [['lot', 'parking places'], ['house', 'houses'], ['flat', 'blocks of flats'], ['wide', 'wide roads']],
  put = [
    letGo({ w: 240, h: 262, z: 17, lean: [0.03, 0.05], v: [30, -70, -140], whirl: [0.2, 0.3, 0.1], rest: -0.012 }),
    letGo({ w: 240, h: 262, z: 20, lean: [-0.045, 0.03], v: [-40, -50, -110], whirl: [0.3, -0.2, -0.12], rest: 0.015 }),
  ];
/** The areas in handfuls of neighbours, about `size` each: first those that lie farthest that way, `from` [x, y] to see. */
function handfuls(X, Y, size, from, seed) {
  const roll = dice(seed),
    left = new Set(X.keys()),
    out = [];
  while (left.size) {
    let first = -1,
      most = -Infinity;
    for (const i of left) {
      const d = X[i] * from[0] + Y[i] * from[1];
      if (d > most) [most, first] = [d, i];
    }
    const near = (i) => Math.hypot(X[i] - X[first], Y[i] - Y[first]),
      some = [...left].sort((i, j) => near(i) - near(j)).slice(0, Math.round(size * roll.between(0.75, 1.25)));
    some.forEach((i) => left.delete(i));
    out.push(some);
  }
  return out;
}
/** One area on its way over the table, a little over what lies there: { start, at(t): [x, y, z, spin] }. */
const sent = (start, from, to, high, turn) => {
  const move = shove({ to: [to[0] - from[0], to[1] - from[1]], turn, spin: 0 });
  return { start, at: (t) => ((o) => [from[0] + o.x, from[1] + o.y, o.done >= 1 ? 0 : high * Math.min(1, 12 * (1 - o.done)), o.spin])(move.at(t - start)) };
};
/** A pose of nature.mjs as City draws it. */
const posed = ({ x, y, z, spin, axis, turn }) => ({ x, y, z, spin, tilt: [-Math.sin(turn) * Math.cos(axis), -Math.sin(turn) * Math.sin(axis)] });
/** Something taken up by a hand and put down elsewhere, u from 0 to 1. */
const carried = (u, [x, y], [X, Y], high = 20) => {
  const go = reach(clamp(u), 1, 0.01),
    up = 4 * clamp(go) * (1 - clamp(go));
  return { x: mix(x, X, go), y: mix(y, Y, go), z: high * up };
};

export class Deliveries {
  /** boston: { x, y, k: 0 city, 1 homes, p: share of long stops } of the areas */
  constructor(boston) {
    const n = (this.n = boston.p.length);
    this.B = boston;
    this.p = boston.p;
    this.pieces = new Pieces(n);
    this.second = new Pieces(n);
    this.slips = new Cards(12); // a slip of paper with what the van has found
    this.X = boston.x.map((x) => x - 252.8);
    this.Y = boston.y.map((y) => y - 337.4);
    this.kind = boston.k.map((k) => (k ? -KNOWN : KNOWN));
    this.order = [...boston.p.keys()].sort((i, j) => boston.p[i] - boston.p[j] || i - j); // for the keys: from the fewest long stops to the most
    // what the film's own hand tries after the visitor
    this.tests = [640, 588, 466, 662, 582, 605];
    this.mine = []; // the areas that the visitor's van has tried: [which, how far its colour has come]
    this.forget();
    this.hand = {};
    this.let();
    this.examples = null;
    this.length = END;
    this.chapters = [
      { name: 'Two stops', at: 0, still: OUT - 0.05 },
      { name: '795 areas', at: OUT, still: TAKE - 0.05 },
      { name: 'Try them all?', at: TAKE, still: BACK - 0.05 },
      { name: 'The map', at: BACK, still: OVER - 0.05 },
      { name: 'Sorted', at: OVER, still: WIDER - 0.05 },
      { name: 'Planned times', at: WIDER, still: END - 0.25 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [HALF, GO + 0.3, 'Drivers spend more than half their day<br>parking and walking to doors.'],
      [SHORT, ON + 0.3, 'This stop takes one minute.'],
      [FULL, OUT + 0.3, 'Here no parking is free.<br>This stop takes over four minutes.'],
      [AREAS, TAKE + 0.3, `Here are ${b(this.n)} small areas of Boston.<br>Where are stops slow?`],
      [KNOW, BACK + 0.3, () => `Red areas have more long stops.<br>${b(this.n - this.mine.length - 3)} are left. Try them all?`],
      [MAP, COUNT + 0.3, 'A free map already shows<br>parking, buildings and roads.'],
      [SIGNS, OVER + 0.3, 'A computer learned from planned times<br>which things mean long stops.'],
      [SORTED, TIMES + 0.1, 'The map alone gives two groups:<br>homes in blue, city in red.'],
      [TIMES + 0.1, WIDER + 0.3, 'The planned times differ:<br>a typical stop is slower in red.'],
      [REAL, LAST + 0.1, 'The planned times agree<br>in about two of three areas.'],
      [LAST + 0.1, END, 'Before a van drives, the map shows slow areas.<br>Plan fewer stops there, or test a bike.'],
    ];
    this.tries = [{ at: TRY, done: () => this.mine.length > 2 && this.hold.stood > 1.6 }];
    this.frame(1440, 900);
  }
  /** lists: the streets of the areas as in the file. */
  onstreets(lists) {
    this.examples = [area(lists[HOME], 'homes', 11), area(lists[HERO], 'city', 5, { free: CLEAR, put: TARGETS, taken: [TARGETS[1].x, TARGETS[1].y, 4.3] })];
    this.examples[1].bodies.push(...CARS);
  }
  close(x, y, most = Infinity) {
    let best = -1,
      far = most;
    for (let r = 0; r < this.n; r++) {
      const d = Math.hypot(x - this.X[r], y - this.Y[r]);
      if (d < far) [far, best] = [d, r];
    }
    return best;
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      last = turnPart(w, h),
      tw = WIDE * SIZE,
      th = HIGH * SIZE,
      yaw = tall ? 0 : LIES,
      turn = (yaw * Math.PI) / 180,
      // so far to the right and down as the camera sees it
      go = (this.go = ([x, y], right, down) => [x + right * Math.cos(turn) - down * Math.sin(turn), y + right * Math.sin(turn) + down * Math.cos(turn)]);
    this.turn = turn;
    // the two examples lie beside each other, with room for the counts between them, on a tall picture one over the other; far from them the city
    const under = tall ? 52 : 0, // four lines of words may stand under it there
      room = [free[0], free[1], free[2], free[3] - under],
      size = tall ? fill(room, tw + 30, 2 * th + 230) : Math.min((free[2] - 390) / (2.08 * tw), (free[3] - 20) / (th * 0.95)),
      gap = tall ? 230 : 350 / size,
      far = [-1500, 0];
    this.tile = tall ? [go(far, 0, -(th + gap) / 2), go(far, 0, (th + gap) / 2)] : [go(far, -(tw + gap) / 2, 0), go(far, (tw + gap) / 2, 0)];
    const [cx, cy] = this.tile[1],
      s = SIZE,
      mid = onTile([127, 132]),
      street = tall
        ? { x: cx + s * (mid[0] - 0.4), y: cy + s * mid[1], zoom: fill(free, 9 * s, 10 * s), pitch: 40, yaw: -24 }
        : { x: cx + s * mid[0], y: cy + s * mid[1], zoom: fill(free, 11.2 * s, 5.8 * s), pitch: 42, yaw: -8 },
      all = this.X.map((x, i) => [x, this.Y[i], 0]),
      // on its long side: how long it is there, or how deep, and the way to the second city, beside it or under it
      side = (LIES * Math.PI) / 180,
      to = tall ? [-Math.sin(side), Math.cos(side)] : [Math.cos(side), Math.sin(side)],
      far_ = all.map((p) => p[0] * to[0] + p[1] * to[1]),
      apart = Math.max(...far_) - Math.min(...far_) + (tall ? 0 : 40),
      see = (way, points, box) => framed({ yaw, ...way }, points, box, w, h, free, true),
      [fx, fy, fw, fh] = room;
    this.other = to.map((v) => v * apart);
    const city = see({ pitch: tall ? 0 : h < 700 ? 53 : 44 }, all, [fx, fy + 14, fw, fh - (tall ? 20 : 46)]),
      close = see({ pitch: tall ? 20 : 34 }, [-205, 0].flatMap((y) => [[tall ? -22 : 2, y, 0], [tall ? 118 : 110, y, 0]]), [fx, fy, fw, fh]),
      two = { ...(tall ? { x: far[0], y: under / 2 / size, pitch: 14 } : { x: far[0], y: far[1], pitch: 30 }), zoom: size, yaw },
      both = see({ pitch: tall ? 0 : 16, yaw: LIES }, [...all, ...all.map(([x, y]) => [x + this.other[0], y + this.other[1], 0])], [fx, fy + (tall ? 14 : 46), fw, fh - (tall ? 14 : 56)]);
    this.cams = { street, city, close, two, both };
    this.shots = [[0, street], [OUT, street], [AREAS - 0.05, city], [TAKE, city], [NEAR - 0.05, close], [UP, close], [KNOW - 0.05, city], [BACK, city], [MAP - 0.05, two], [OVER, two], [SORT - 0.05, city], [WIDER, city], [LAY - 0.05, both]];
    const over = eye(close, w, h, free);
    this.park = over.touch(fx + 0.5 * fw, fy + 0.82 * fh); // here the van stands before it tries
    // in the end the city, and beside it one area, large, with two rounds of 100 stops under it
    this.low = margins(last, h).bottom;
    const big = tall ? 13 : SIZE,
      pw = WIDE * big,
      ph = HIGH * big,
      W = tall ? 524 : 170 + 524 + 80 + pw,
      H = tall ? 692 + 24 + ph : 700;
    this.print = { size: big, x: tall ? -262 + pw / 2 : 262 + 80 + pw / 2, y: tall ? 346 + 24 + ph / 2 : -350 + ph / 2 + 4 };
    this.look = [[0, both], [TURN, both], [LIFT - 0.05, settle(last, free, W, H, { x: tall ? 9 : 9 + (W - 524) / 2 - 170, y: tall ? 9 + (H - 692) / 2 : 9 })]];
    const px = this.look[2][1].zoom;
    this.less = last.less / px;
    const
      two_ = (this.two = last.two / px),
      left = tall ? this.print.x + pw / 2 + 20 : this.print.x - pw / 2,
      top = tall ? this.print.y - 40 : this.print.y + ph / 2 + 24;
    this.rows = { left, top, step: tall ? 74 : 60, unit: (tall ? 262 - left : pw) / (100 * MEDIAN[1]), high: tall ? 14 : 12 };
    this.views = [['by the map', -252, -318], ['by planned times', -252, -318 + (tall ? 1.4 : 1.75) * two_]].map(([s, x, y]) => ({ s, x: x - (tall ? 6 : 170), y, w: 0.52 * two_ * s.length, h: two_ }));
    // words at places of the screen: the times of a typical stop, and what each of the two cities shows
    const at = (cam, px, py, size, o) => {
      const l = eye(cam, w, h, free),
        [x, y] = l.touch(px, py);
      return { x, y, size: size / l.see(x, y)[2], ...o };
    };
    const seen = eye(both, w, h, free);
    this.names = ['the map says', 'planned times'].map((s, k) => {
      const [x, y] = seen.see(k * this.other[0], k * this.other[1]);
      return tall ? at(both, fx, y - 124, 16, { s }) : at(both, x, Math.min(...all.map((p) => seen.see(...p)[1])) - 24, 22, { s, align: 0.5 });
    });
    this.deal();
    return free;
  }
  /** The second city is laid by hands, a handful of neighbours at a time. */
  deal() {
    const { X, Y, tall } = this,
      roll = dice(17),
      [ox, oy] = this.other;
    this.laid = [];
    handfuls(X, Y, 40, [0.2, -1], 3).forEach((some, k, all) => {
      const at = LAY + (1.1 * k) / all.length + roll.between(0, 0.03),
        mid = [X, Y].map((A) => some.reduce((a, i) => a + A[i], 0) / some.length),
        hand = tall ? [ox + 400, oy + mid[1] * 0.4] : this.go([ox + mid[0] * 0.35, oy + mid[1] * 0.35], k % 2 ? 90 : -90, 620);
      for (const r of some) this.laid[r] = sent(at + roll.between(0, 0.07), [hand[0] + 0.45 * (X[r] - mid[0]), hand[1] + 0.45 * (Y[r] - mid[1])], [ox + X[r], oy + Y[r]], roll.between(1.5, 4), roll.between(-0.9, 0.9));
    });
  }

  /* ---------- the picture ---------- */
  at(t, { idle = Infinity, calm = false, trying = null } = {}) {
    const yours = t >= END,
      since = (this.since = yours ? ((this.calm = calm) ? Infinity : idle) : -1),
      cam = shot(yours ? this.look : this.shots, yours ? since : t),
      { pieces, n, X, Y, hand } = this,
      s = { cam, tiles: [], bodies: [], vans: [], parcels: [], drivers: [], over: [], ends: [], prints: [], words: [] };
    if (t < TRY - 0.01 && trying === null && this.mine.length) this.forget();
    this.trying = trying === 0;
    /* the city */
    if (yours) s.prints.push(...this.taken(since));
    const lies = t > OUT,
      sorts = (r) => glide(t, SORT + 0.0021 * (X[r] + 262) + 0.1 * chance(r), SORT + 0.0021 * (X[r] + 262) + 0.1 * chance(r) + 0.35),
      own = this.tried(t), // the areas that the van has tried lie a little larger than the others
      view = yours ? hand.view : 0,
      near = this.near(t),
      more = mix(1.2, 0.3, near);
    for (let r = 0; r < n; r++) {
      const gone = !lies || s.prints.some((o) => o.i === r),
        k = yours ? 1 : t < SORT ? 0 : sorts(r),
        was = own.get(r) ?? 0;
      const up = (1 - k) * Math.min(1, 4 * Math.abs(was));
      pieces.set(r, X[r], Y[r], yours ? 2.6 * (hand.lift.get(r)?.[0] ?? 0) : up, 1 + more * up, mix(was, mix(this.kind[r], shade(this.p[r]), view), k), gone ? 0 : 1, 0, 0.45);
    }
    s.pieces = [pieces];
    s.blank = yours ? 0 : 1 - glide(t, SORT, SORT + 1.5);
    if (t > LAY && since < TURN) {
      const go = drawn(this.tall ? [900, 0] : this.go([0, 0], 1700, 0), 0.4, 0).at(yours ? since - AWAY : -1);
      for (let r = 0; r < n; r++) {
        const o = this.laid[r],
          at = t < o.start ? null : o.at(yours ? END + 9 : t);
        this.second.set(r, ...(at ? [at[0] + go.x, at[1], at[2], 1, shade(this.p[r]), 1, at[3], 0.45] : [0, 0, 0, 1, 0, 0, 0, 0]));
      }
      s.pieces.push(this.second);
    }
    if (!yours) {
      if (t < OUT + 1.9) this.example(s, 1, t);
      else if (t > BACK && t < SORT) [0, 1].forEach((k) => this.example(s, k, t));
      if (t > NEAR - 0.01) this.cityVan(s, t);
      this.labels(s, t);
    } else this.mineTurn(s, since);
    const strip = { top: this.tall ? 60 : 56, bottom: this.tall ? 142 : 146, soft: this.tall ? 40 : 40 };
    s.say = yours ? { text: this.tell(), alpha: Math.min(part(since, READY - 0.2, READY), hand.told), key: 'yours' + (this.answered ? hand.said + this.seen() : '') }
      : this.trying ? { text: this.trial(), alpha: 1, key: 'try' + this.mine.length } : saying(this.lines, t);
    return { ...s, cards: this.slips, layer: this.layer, live: yours && since < READY + 0.3, white: yours ? sink(strip, this.low, part(since, TURN, LIFT)) : strip };
  }
  /** An example area on the table with all that stands on it. */
  example(s, k, t) {
    const e = this.examples?.[k];
    if (!e) return;
    const [x, y] = this.tile[k],
      S = SIZE,
      // one sort of things is blue at a time
      lit = Object.fromEntries(SORTS.map(([sort], i) => [sort, t < COUNT ? 0 : glide(t, COUNT + i * LIGHT, COUNT + i * LIGHT + 0.22) * (1 - glide(t, COUNT + (i + 1) * LIGHT, COUNT + (i + 1) * LIGHT + 0.22))]));
    s.tiles.push({ i: k ? HERO : HOME, x, y, z: 0, size: S, spin: 0, tilt: [0, 0], known: 0 });
    const row = (o, on, kind) => s.bodies.push([x + S * o.x, y + S * o.y, (o.z ?? 0) * S, o.a, S * o.w, S * o.d, S * o.h, S * o.roof, on, S, kind, 1]);
    for (const o of e.bodies) {
      if (o.sort === 'car' && t > OUT + 2) continue; // they have driven on
      row(o, o.sort === 'lot' ? 0.3 + 0.7 * lit.lot : (lit[o.sort] ?? 0), { house: 0, flat: 1, car: 2, lot: 3 }[o.sort]);
    }
    if (lit.wide > 0) for (const w of e.wide) row({ ...w, z: 0.002, w: w.w * lit.wide, h: 0.004, roof: 0 }, 1, 4);
    if (k && t < OUT + 2) this.drive(s, t, x, y, S, row);
  }
  /** The van, the driver on foot, the way that was walked, and how long it stands. */
  drive(s, t, x, y, S, row) {
    const o = van.at(t);
    s.vans.push({ ...o, x: x + S * o.x, y: y + S * o.y, size: VAN * S });
    [[STAND + 0.1, 0.34, 0.16], [STAND2 + 0.1, 0.98, 0.2]].forEach(([start, there, rest], i) => {
      const way = PATHS[i],
        now = walk(t, start, there, rest),
        far = way.long * glide(t, start, start + there),
        N = i ? 24 : 6;
      for (let q = 0; q < N; q++) {
        const [a, z] = [(q / N) * way.long, Math.min(far, ((q + 1) / N) * way.long)];
        if (z <= a) break;
        const [p, c] = [way.at(a), way.at(z)];
        row({ x: (p[0] + c[0]) / 2, y: (p[1] + c[1]) / 2, z: 0.004, a: Math.atan2(c[1] - p[1], c[0] - p[0]), w: Math.hypot(c[0] - p[0], c[1] - p[1]) + 0.03, d: 0.075, h: 0.004, roof: 0 }, 1, 4);
      }
      if (now) {
        const [p, q] = way.at(now.u * way.long),
          [P, Q] = way.at(Math.min(way.long, now.u * way.long + 0.15)),
          step = 0.03 * Math.abs(Math.sin(now.u * way.long * 9)),
          at = { x: x + S * p, y: y + S * q, z: S * step, way: Math.atan2(Q - q, P - p), size: 0.5 * S };
        s.drivers.push(at);
        if (now.box) s.parcels.push({ ...at, x: at.x + 0.13 * S * Math.cos(at.way), y: at.y + 0.13 * S * Math.sin(at.way), z: at.z + 0.14 * S, size: 0.26 * S });
      }
      // the time, over the van; it stays where it was
      const all = STANDS[i],
        sec = Math.floor(all * part(t, start - 0.1, start + 2 * there + rest)),
        { x: u, y: v } = van.at(i ? STAND2 : STAND);
      if (t > start - 0.1) s.words.push({ s: clock(sec), x: x + S * (u - 1.25 * beside(PLACE[i + 1], 0).n[0]), y: y + S * (v - 1.25 * beside(PLACE[i + 1], 0).n[1]), z: S * 0.1, size: S * 0.56, align: 0.5, stand: true, top: true, colour: sec > LONG ? 'red' : 'blue', alpha: 1 - glide(t, OUT, OUT + 0.4) });
    });
  }

  /* ---------- the van tries a few areas ---------- */
  /** Which areas the film's own hand tries: three that the visitor has not. */
  own() {
    return this.tests.filter((r) => !this.mine.some(([q]) => q === r)).slice(0, 3);
  }
  /** What the van has found out until now: a colour for each area it tried. */
  tried(t) {
    const out = new Map(this.mine.map(([r, u]) => [r, u * shade(this.p[r])]));
    if (!this.trying && t < SORT + 3) this.own().forEach((r, i) => out.set(r, shade(this.p[r]) * glide(t, TRY + 0.1 + i * EACH + CARRY + 0.02, TRY + 0.1 + i * EACH + CARRY + 0.3)));
    return out;
  }
  /** Where the slip for area r lies: to its right, or under it where there is no room; all of it in the window. */
  slip(r, half, size) {
    const { tall, go, X, Y, cams } = this,
      c = go([0, 0], 1, 0),
      off = (X[r] - cams.close.x) * c[0] + (Y[r] - cams.close.y) * c[1],
      most = this.free[2] / 2 / cams.close.zoom - half,
      under = tall || off + 11 + half > most;
    return go([X[r], Y[r]], under ? clamp(off, -most, most) - off : 11 + half, under ? 9 + size : 0);
  }
  /** 1 while the camera is close to the areas that the van tries. */
  near(t) {
    return glide(t, TAKE, NEAR) * (1 - glide(t, UP, KNOW));
  }
  cityVan(s, t) {
    if (t > MAP - 0.06) return;
    const { park, hold } = this,
      size = 20;
    let o;
    if (this.trying) o = { x: hold.x ?? park[0], y: hold.y ?? park[1], z: hold.z };
    else if (t < TRY) o = carried(part(t, NEAR, NEAR + CARRY), this.go(park, 20, 110), park);
    else {
      const list = this.own(),
        i = Math.min(2, Math.max(0, Math.floor((t - TRY - 0.1) / EACH))),
        was = i ? this.spot(list[i - 1]) : (hold.last ?? park);
      o = carried(part(t, TRY + 0.1 + i * EACH, TRY + 0.1 + i * EACH + CARRY), was, this.spot(list[i]));
    }
    s.vans.push({ ...o, way: this.turn + 0.2, size });
  }
  /** The van stands beside the area it tries, so that this is seen. */
  spot(r) {
    return this.go([this.X[r], this.Y[r]], -20, 0);
  }
  forget() {
    this.mine = [];
    this.hold = { z: 0, stood: 0, held: false, to: -1 };
  }
  trial() {
    const n = this.mine.length;
    if (!n) return 'Put the van into an area<br>to find out how long stops take there.';
    return `The plan gives ${b(Math.round(100 * this.p[this.mine.at(-1)[0]]))} of 100 stops here<br>over 2½ minutes. ${b(this.n - n)} areas are left.`;
  }
  /** The film goes on: the van has arrived where it was going. */
  drop() {
    const { hold } = this;
    if (hold.to >= 0) this.arrive(hold.to);
    for (const o of this.mine) o[1] = 1;
    if (this.mine.length) hold.last = this.spot(this.mine.at(-1)[0]);
    hold.held = false;
  }
  arrive(r) {
    const { hold } = this;
    this.mine = [...this.mine.filter(([q]) => q !== r), [r, this.mine.find(([q]) => q === r)?.[1] ?? 0]];
    [hold.x, hold.y] = this.spot(r);
    Object.assign(hold, { to: -1, z: 0, stood: 0 });
  }

  /* ---------- the words on the table ---------- */
  labels(s, t) {
    const { tall } = this;
    const put = (at, right, down) => (([x, y]) => ({ x, y, stand: true }))(this.go(at, right, down));
    // the counts of both examples, face to face, between them
    if (t > COUNT - 0.1 && t < SORT && this.examples) {
      const size = (tall ? 14 : 20) / this.cams.two.zoom,
        mid = [0, 1].map((k) => (this.tile[0][k] + this.tile[1][k]) / 2);
      SORTS.forEach(([sort, name], i) => {
        const a = glide(t, COUNT + i * LIGHT, COUNT + i * LIGHT + 0.25),
          y = (i - 1.5) * size * (tall ? 1.7 : 3.4);
        s.words.push({ s: name, ...put(mid, 0, y + size * 0.3), size, align: 0.5, alpha: a, colour: 'ink' });
        this.examples.forEach((e, k) => s.words.push({ s: String(e.count[sort]), ...put(mid, (k ? 1 : -1) * size * (tall ? 6.6 : 5.6), y + size * 0.46), size: size * 1.5, align: 0.5, alpha: a, colour: 'blue' }));
      });
    }
    // what the van has found, beside each area it tried, as long as the camera is close
    const near = this.near(t);
    let k = 0;
    if (near > 0.5) for (const [r] of this.tried(t)) {
      const mine = this.mine.find(([q]) => q === r),
        i = this.own().indexOf(r),
        a = (2 * near - 1) * (mine ? mine[1] : glide(t, TRY + 0.1 + i * EACH + CARRY + 0.05, TRY + 0.1 + i * EACH + CARRY + 0.3)),
        size = (tall ? 17 : 30) / this.cams.close.zoom,
        half = 4.6 * size,
        [x, y] = this.slip(r, half, size);
      if (a <= 0 || k > 11) continue;
      this.slips.set(k++, { x, y, z: 1.2, w: 2 * half, h: size * 1.7, spin: this.turn, alpha: a });
      s.words.push({ s: `${Math.round(100 * this.p[r])} of 100 are long`, ...put([x, y], 0, size * 0.33), align: 0.5, z: 1.4, stand: false, spin: this.turn, size, top: true, alpha: a, colour: this.p[r] < MIDDLE ? 'blue' : 'red' });
    }
    // a typical stop in both kinds of areas: two slips on the map
    const typical = glide(t, SLIPS, SLIPS + 0.3) * (1 - glide(t, WIDER, WIDER + 0.3));
    if (typical > 0) MEDIAN.forEach((m, i) => {
      const text = `${i ? 'slow' : 'quick'}: ${m} seconds`,
        size = (tall ? 19 : 33) / this.cams.city.zoom,
        [x, y] = [this.X[MOST[i]], this.Y[MOST[i]]];
      this.slips.set(k++, { x, y, z: 1.2, w: 0.54 * size * text.length, h: size * 1.6, spin: this.turn, alpha: typical });
      s.words.push({ s: text, ...put([x, y], 0, size * 0.33), align: 0.5, z: 1.4, stand: false, spin: this.turn, size, top: true, alpha: typical, colour: i ? 'red' : 'blue' });
    });
    for (; k < 12; k++) this.slips.set(k, { alpha: 0 });
    if (t > LAY) this.names.forEach((o) => s.words.push({ ...o, stand: true, alpha: glide(t, REAL - 0.3, REAL - 0.05), colour: 'ink' }));
  }

  /* ---------- your turn ---------- */
  mineTurn(s, since) {
    const { hand, rows, tall, two, less } = this,
      ready = part(since, READY - 0.3, READY);
    if (ready <= 0) return;
    if (tall || this.look[2][1].zoom > 0.7) for (const [name, x, y] of PLACES.slice(tall ? 2 : 0)) s.words.push({ s: name, x: x - 252.8, y: y - 337.4, size: less, align: 0.5, alpha: ready, colour: 'ink' });
    this.views.forEach((v, i) => s.words.push({ s: v.s, x: v.x, y: v.y + 0.3 * two, size: two, alpha: ready, colour: hand.to === i ? 'ink' : 'blue' }));
    // 100 stops, one after the other, in both kinds of areas
    const city = this.B.k[hand.said] ? 0 : 1;
    ['among homes', 'in the busy city'].forEach((name, k) => {
      const y = rows.top + k * rows.step,
        a = ready * (k === city ? 1 : 0.3);
      s.words.push({ s: `100 stops ${name}: ${round(100 * MEDIAN[k])}`, x: rows.left, y: y + 0.3 * less, size: less, alpha: ready, colour: k === city ? (k ? 'red' : 'blue') : 'ink' });
      for (let i = 0; i < 100; i++) s.over.push(bar(rows.left + i * MEDIAN[k] * rows.unit, y + less * 0.95 + rows.high / 2, 0.01, MEDIAN[k] * rows.unit * (tall ? 0.72 : 0.78), rows.high, k ? RED : BLUE, a));
    });
  }
  /** The areas that are in a hand or lie large: [{ i, known, x, y, z, size, spin, tilt }]. */
  taken(since) {
    const { hand } = this,
      out = [],
      add = (r, u, down) => out.push({ ...this.held(r, u, down), known: mix(this.kind[r], shade(this.p[r]), hand.view) });
    if (since < LIFT) return out;
    if (!this.touched) add(HERO, clamp((since - LIFT) / CARRY), since - LIFT - CARRY);
    else for (const [r, o] of hand.big) add(r, o.u, o.to ? o.down : null);
    return out;
  }
  /** An area on the way from its place (u: 0) up to the eye and over; at u: 1 it is let go, `down` seconds ago (null: it goes back). */
  held(i, u, down) {
    const { x: X, y: Y, size } = this.print,
      take = put[i % 2];
    if (u >= 1 && down !== null) return { ...((o) => ({ ...o, x: X + o.x, y: Y + o.y }))(posed(take.at(down))), i, size };
    const to = down !== null ? posed(take.at(0)) : { x: 0, y: 0, z: 0, spin: 0.008, tilt: [0, 0] },
      go = reach(clamp(u), 1, 0.012),
      arc = 4 * go * (1 - go);
    return {
      i, x: mix(this.X[i], X + to.x, go), y: mix(this.Y[i], Y + to.y, go) - 22 * arc, z: Math.max(0.5, to.z * go + 60 * arc), size: size ** clamp(go),
      spin: to.spin * go + 0.1 * arc * (i % 2 ? 1 : -1), tilt: to.tilt.map((v, k) => v * go + [0.05, 0.07][k] * arc),
    };
  }
  seen() {
    return this.hand.to ? 'times' : 'map';
  }
  tell() {
    const { hand } = this,
      r = hand.said;
    if (!this.answered) return 'Tap an area of Boston.<br>Is a stop there quick or slow?';
    if (hand.to) return `The plan gives ${b(Math.round(100 * this.p[r]))} of 100 stops here<br>more than 2½ minutes.`;
    return `Map: ${this.B.k[r] ? 'homes' : 'city'}, so a typical stop takes ${b(MEDIAN[+!this.B.k[r]])} seconds.<br>Planned times: here ${b(Math.round(100 * this.p[r]))} of 100 stops are long.`;
  }
  /** pick: the area that was tapped; big: those on their way or large: u: how far, to: 1 there, 0 back, down: seconds since it was let go; said: the one
   * of which the sentence speaks, told: how strong it stands there; to: 0 the map, 1 the planned times, view: how far its colours have come; over, lift: under the mouse. */
  let() {
    Object.assign(this.hand, { pick: HERO, big: new Map(), said: HERO, told: 1, over: -1, lift: new Map(), to: 0, view: 0 });
    this.touched = this.answered = false;
  }
  tick(dt, t) {
    const { hand, hold } = this;
    if (this.trying) {
      let live = false;
      if (hold.to >= 0 && !hold.held) {
        hold.u = Math.min(1, hold.u + dt / CARRY);
        Object.assign(hold, carried(hold.u, hold.from, this.spot(hold.to), hold.high));
        if (hold.u >= 1) this.arrive(hold.to);
        live = true;
      }
      for (const o of this.mine) if (o[1] < 1) {
        o[1] = Math.min(1, o[1] + dt / 0.3);
        live = true;
      }
      hold.stood += dt;
      return live;
    }
    if (t < END) {
      if (this.touched || this.answered || hand.lift.size) this.let();
      return false;
    }
    let live = false;
    if (hand.view !== hand.to) {
      hand.view = clamp(hand.view + Math.sign(hand.to - hand.view) * dt * 2.6);
      if (this.calm) hand.view = hand.to;
      live = true;
    }
    // what lies under the mouse comes up a little, as if a finger went under it
    for (const [r, now] of hand.lift) {
      const to = +(r === hand.over),
        next = spring(now, to, dt, 5, 0.6);
      if (next[0] !== now[0]) live = true;
      next[0] || to ? hand.lift.set(r, next) : hand.lift.delete(r);
    }
    for (const [r, o] of hand.big) {
      if (o.to && o.u >= 1) {
        if (o.down < put[r % 2].T) live = true;
        o.down += dt;
        continue;
      }
      live = true;
      o.u += o.to ? dt / CARRY : -dt / 0.5;
      if (o.to) o.down = Math.max(0, (o.u - 1) * CARRY);
      else if (o.u <= 0) hand.big.delete(r);
    }
    // first the thing, then what is said of it
    const { pick } = hand,
      there = !this.touched || (hand.big.get(pick)?.u ?? 0) >= 0.8;
    if (hand.said !== pick) {
      hand.told = Math.max(0, hand.told - dt / 0.15);
      if (there && !hand.told) {
        hand.said = pick;
        this.answered = true;
      }
      live = true;
    } else if (hand.told < 1) {
      hand.told = Math.min(1, hand.told + dt / 0.22);
      live = true;
    }
    return live;
  }
  /** Area r is taken out of the map and put down large; the one that lay there goes back to its place. */
  choose(r) {
    const { hand } = this;
    if (r < 0) return;
    if (r === hand.pick) {
      this.answered = true;
      return;
    }
    if (!this.touched) hand.big.set(hand.pick, { u: 1, to: 1, down: 9 });
    for (const o of hand.big.values()) if (o.to) Object.assign(o, { to: 0, u: clamp(o.u) });
    // a hand that has one on the way back takes it again; else it begins a moment after the other has been lifted
    const o = hand.big.get(r) ?? { u: -0.18 };
    hand.big.delete(r);
    hand.big.set(r, Object.assign(o, { to: 1, down: 0 }));
    hand.pick = r;
    this.touched = true;
    if (this.calm) {
      hand.big = new Map([[r, { u: 1, to: 1, down: 9 }]]);
      Object.assign(hand, { said: r, told: 1 });
      this.answered = true;
    }
  }
  /** The colours of the city by the map (0) or by the planned times (1). */
  show(k) {
    if (this.hand.to !== k) this.hand.told = 0;
    this.hand.to = k;
    this.answered = true;
  }
  ready(t) {
    return t >= END && this.since >= READY;
  }
  /** Which of the two views is written under a point, or -1. */
  written([x, y]) {
    return this.views.findIndex((v) => x > v.x - 10 && x < v.x + v.w + 10 && Math.abs(y - v.y) < 0.85 * v.h);
  }
  hover(e, lens, t) {
    const p = lens.touch(e.clientX, e.clientY);
    if (this.trying) return this.grasp(p) ? 'grab' : '';
    if (!this.ready(t)) return '';
    const v = this.written(p),
      r = v < 0 ? this.close(p[0], p[1], 10) : -1,
      { hand } = this;
    hand.over = e.pointerType === 'mouse' ? r : -1;
    if (hand.over >= 0 && !hand.lift.has(r)) hand.lift.set(r, [0, 0]);
    return r < 0 && v < 0 ? '' : 'pointer';
  }
  tap(e, lens, t) {
    if (!this.ready(t)) return t >= END;
    const p = lens.touch(e.clientX, e.clientY),
      v = this.written(p);
    v < 0 ? this.choose(this.close(p[0], p[1], 14)) : this.show(v);
    return true;
  }
  key(e, t) {
    if (t < END) return false;
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key],
      v = { m: 0, r: 1 }[e.key];
    if (d) this.choose(this.order[clamp(this.order.indexOf(this.hand.pick) + d, 0, this.n - 1)]);
    if (v !== undefined) this.show(v);
    return !!d || v !== undefined;
  }
  /* ---------- the hand in the film: the van is taken and put into an area ---------- */
  grasp([x, y]) {
    const { hold, park } = this;
    return Math.hypot(x - (hold.x ?? park[0]), y - (hold.y ?? park[1])) < 14 ? 'van' : this.close(x, y, 9) >= 0 ? 'area' : '';
  }
  down(e, lens) {
    if (!this.trying) return false;
    const p = lens.touch(e.clientX, e.clientY),
      what = this.grasp(p),
      { hold, park } = this;
    if (!what) return false;
    if (hold.to >= 0) this.arrive(hold.to);
    hold.x ??= park[0];
    hold.y ??= park[1];
    hold.held = what;
    hold.at = p;
    return true;
  }
  move(e, lens) {
    const { hold } = this;
    if (!hold.held) return;
    hold.at = lens.touch(e.clientX, e.clientY);
    if (hold.held === 'van') Object.assign(hold, { x: hold.at[0], y: hold.at[1], z: 5 });
  }
  up() {
    const { hold } = this,
      r = this.close(hold.at[0], hold.at[1], 24);
    if (r >= 0) Object.assign(hold, { to: r, u: 0, from: [hold.x, hold.y], high: hold.held === 'van' ? 5 : 20 });
    else hold.z = 0;
    hold.held = false;
    hold.stood = 0;
  }
  /** The card of the home sheet, an area of the city, turns into the one where the van is. */
  get door() {
    return { x: this.tile[1][0], y: this.tile[1][1], w: SIDE * SIZE, fade: [0.6, 0.86] };
  }
}
