/* Can a map tell where a delivery will take long? A van with 100 parcels stops among quiet homes, and then in the busy city: two example areas. Then 795 blank
 * areas of Boston, and close to them a van that can try only a few (the visitor puts it there); then the busy area again, large: what makes it slow lights up
 * and is counted, and beside it the same things in the quiet one. The map alone sorts all 795; then they show their planned times; and an area that is filled
 * shows how much of the differences the map explained in areas that a computer had not seen. In the end the city under the visitor's hand.
 * A pure function of time; how things move: nature.mjs and van.mjs. The numbers of the areas are read off a figure; the two large areas are examples. */
import { Cards, clamp, fill, lens as eye, mix } from './stage.mjs';
import { chance, framed, freePart, glide, part, saying, shot } from './film.mjs';
import { dice, drawn, letGo, reach, shove, spring } from './nature.mjs';
import { margins, settle, sink, turnPart } from './turn.mjs';
import { Pieces, SIDE, bar } from './city.mjs';
import { area, outside, pieces } from './houses.mjs';
import { drive, road, trip } from './van.mjs';

const b = (s) => `<b>${s}</b>`,
  RED = [0.812, 0.208, 0.09],
  BLUE = [0.247, 0.357, 0.753],
  HERO = 676, // its streets are those of the example of a city area,
  HOME = 399, // and of the one with homes
  SIZE = 34, // how much larger an example lies on the table than an area of the city
  WIDE = 14.32, // an area, from side to side
  HIGH = 16.54 * 0.953,
  // where the van drives among homes and in the city: the streets it takes, where it starts and where it stands; 0 to 255 is 450 metres
  ROUTES = [[[110, 161], [190, 140], [233, 128]], [[18, 165], [127, 87], [207, 182], [91, 288]]],
  FROM = [[125, 157], [40, 149]],
  STOPS = [[160, 148], [183, 153]],
  VAN = 0.9,
  STANDS = [63, 262], // so many seconds it stands at the two stops
  LONG = 150, // longer than that is a long stop
  MEDIAN = [95, 147], // seconds of a typical stop: homes, city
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
  ways = ROUTES.map((l) => road(l.map(onTile))),
  along = (k, p) => {
    const [x, y] = onTile(p);
    let best = 0,
      far = Infinity;
    for (let s = 0; s < ways[k].long; s += 0.02) {
      const [a, c] = ways[k].at(s),
        d = Math.hypot(a - x, c - y);
      if (d < far) [far, best] = [d, s];
    }
    return best;
  },
  BEGIN = FROM.map((p, k) => along(k, p)),
  PLACE = STOPS.map((p, k) => along(k, p)),
  DOOR = along(1, [96, 109]) + 3.2, // the door in the city, that the van must pass
  CLOSE = along(1, [56, 136]),
  HOW = { go: 7, brake: 8, side: 12 },
  LEGS = ways.map((w, k) => drive(w, BEGIN[k], PLACE[k], HOW));

/* ---------- the times: one thing at a time ---------- */
const SAID = 2.4, // A delivery van has 100 parcels for today.
  LOAD = after(SAID), // they go into the van
  LOADS = 1.25,
  WAY = LOAD + LOADS, // the camera goes up a little, over the streets
  GO = WAY + 1,
  STAND = GO + LEGS[0].T, // it stands, and the driver walks to the door and back
  SHORT = STAND + 1.05, // Among quiet homes, it parks at the door.
  ON = after(SHORT), // over to the busy city
  COME = ON + 1.85, // there the van comes in
  STAND2 = COME + LEGS[1].T,
  FULL = STAND2 + 2.4, // No parking is free. Could a map have warned us?
  OUT = after(FULL), // over to Boston, close to some of its areas
  NEAR = OUT + 1.8, // the van is put there
  TRY = NEAR + 0.6,
  EACH = 0.7,
  UP = TRY + 0.1 + 3 * EACH + 0.05, // and back over the whole city
  KNOW = UP + 1.4, // Three areas are known ...
  BACK = after(KNOW), // to the busy area again
  COUNT = BACK + 1.6, // what makes it slow lights up
  LIGHT = 0.45,
  SIGNS = COUNT + 2 * LIGHT + 0.1, // So look at the busy area again.
  CAUSE = after(SIGNS, 0.1), // Streets like this often have long stops.
  BEAT = after(CAUSE, 0.1), // beside it the quiet area
  COUNT2 = BEAT + 1.68, // the same things light up there
  TOLD = COUNT2 + 2 * LIGHT + 0.05, // and both show their colour and their time
  OVER = TOLD + 0.95,
  SORT = OVER + 1.55, // the map sorts all of them
  SORTED = SORT + 1.55,
  TIMES = after(SORTED), // they show their planned times
  LEARN = TIMES + 0.95, // Then a computer learned from the planned times.
  WIDER = after(LEARN), // beside them an area
  LAY = WIDER + 1.45,
  FILL = LAY + 0.5, // that is filled as far as the map explained
  FILLS = 0.9,
  REAL = FILL + FILLS + 0.1, // In areas it had never seen ...
  LAST = after(REAL), // So we can often expect slow areas ...
  END = +after(LAST, 0.15).toFixed(2);
const EXPLAINED = 55; // in 100 of the differences between the areas
export const T = { SAID, LOAD, WAY, GO, STAND, SHORT, ON, COME, STAND2, FULL, OUT, NEAR, TRY, UP, KNOW, BACK, COUNT, SIGNS, CAUSE, BEAT, COUNT2, TOLD, OVER, SORT, SORTED, TIMES, LEARN, WIDER, LAY, FILL, REAL, LAST, END };
/** Below which line of an area so large a share of it lies. */
const below = (share) => {
  const rows = Array.from({ length: 1601 }, (_, i) => -8 + i / 100),
    wide = rows.map((y) => Math.max(0, Math.min(WIDE, 2 * (WIDE / 2 - (Math.abs(y) / 0.953) * 0.8660254) * 2))),
    all = wide.reduce((a, b) => a + b);
  let sum = 0;
  for (let i = rows.length - 1; i >= 0; i--) if ((sum += wide[i]) >= share * all) return rows[i];
  return -9;
};
const AWAY = 0.05, // your turn: the filled area is drawn away,
  TURN = 0.45, // the camera goes over,
  SECOND = 1.1, // so long the map stands alone, then the planned time comes beside it
  LIFT = TURN + 1.4, // and one area is lifted out;
  READY = LIFT + 0.95;
/** Beside way k at s: the point `off` from its middle, on the far side of the street; and how a house stands there with its door to the street. */
const beside = (k, s, off) => {
    const [x, y] = ways[k].at(s),
      [X, Y] = ways[k].at(s + 0.1),
      l = Math.hypot(X - x, Y - y),
      n = [(Y - y) / l, -(X - x) / l];
    return { x: x + n[0] * off, y: y + n[1] * off, a: Math.atan2(-n[0], n[1]), n };
  },
  KERB = 0.44, // where the driver walks
  DOORS = [PLACE[0] + 0.8, DOOR],
  house = (k, s, o) => ({ ...o, ...(({ x, y, a }) => ({ x, y, a }))(beside(k, s, 0.5 + o.d / 2)) }),
  // the two houses that get a parcel, and the cars that stand before the second
  TARGETS = [house(0, DOORS[0], { sort: 'house', w: 0.95, d: 0.62, h: 0.42, roof: 0.26 }), house(1, DOORS[1], { sort: 'flat', w: 1.5, d: 0.85, h: 1.05, roof: 0 })],
  CARS = [-1.05, -0.5, 0.05, 0.6, 1.15, 1.7].flatMap((q, i) => [0.27, -0.27].map((off, j) => ({ sort: 'car', ...beside(1, DOORS[1] + q + 0.06 * chance(i, j), off), w: 0.42, d: 0.19, h: 0.13, roof: 0 }))),
  // where nothing else may stand, so that the street is seen
  CLEAR = [0, 1].map((k) => {
    const [a, z] = k ? [CLOSE, PLACE[1]] : [BEGIN[0] - 0.5, PLACE[0] + 1.6];
    return [...Array.from({ length: 26 }, (_, i) => beside(k, mix(a, z, i / 25), -0.85)).map((o) => [o.x, o.y, k ? 0.62 : 0.8]), ...Array.from({ length: 16 }, (_, i) => beside(k, k ? z - i * 0.2 : z - 0.4 + i * 0.1, KERB)).map((o) => [o.x, o.y, 0.3]), [TARGETS[k].x, TARGETS[k].y + 0.5, 1.25]];
  }),
  // the way from the van to the door, as points
  PATHS = [0, 1].map((k) => {
    const from = PLACE[k] - 0.1,
      to = DOORS[k],
      row = Array.from({ length: 13 }, (_, i) => beside(k, mix(from, to, i / 12), KERB));
    return road([...(k ? [beside(k, from, 0.26)] : []), ...row, beside(k, to, 0.56)].map((o) => [o.x, o.y]).filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.01), 0.05);
  });
const vans = ways.map((w, k) => trip(w, [[k ? COME : GO, LEGS[k]]], { size: 0.69 * VAN }));
/** The driver's walk: out at `start`, standing at the door, and back, in units of the walk's length. */
const walk = (t, start, there, rest) => {
  const u = t - start;
  return u <= 0 ? null : u < there ? { u: glide(u, 0, there), box: true } : u < there + rest ? { u: 1, box: false } : u < 2 * there + rest ? { u: 1 - glide(u, there + rest, 2 * there + rest), box: false, back: true } : null;
};

const SORTS = [['lot', 'parking places'], ['flat', 'tall houses']],
  /** The 100 parcels: where each lies beside the van, and when it goes. */
  PARCELS = (() => {
    const { x, y, a } = beside(0, BEGIN[0] - 0.1, -1.02),
      [p, q, r] = [0.152, 0.112, 0.081]; // how long, deep and high one is, with a little room
    return Array.from({ length: 100 }, (_, i) => {
      const [u, v, z] = [(i % 5) - 2, (Math.floor(i / 5) % 5) - 2, Math.floor(i / 25)],
        [X, Y] = [u * p + 0.01 * (chance(i % 25) - 0.5), v * q + 0.01 * (chance(i % 25, 1) - 0.5)];
      return { x: x + X * Math.cos(a) - Y * Math.sin(a), y: y + X * Math.sin(a) + Y * Math.cos(a), z: z * r, way: a + 0.06 * (chance(i, 2) - 0.5), size: 0.136, go: (0.8 * (99 - i)) / 99 };
    });
  })(),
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
    this.slips = new Cards(12); // a slip of paper with what the van has found
    for (let k = 0; k < 12; k++) this.slips.set(k, { alpha: 0 });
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
    this.asked = OUT;
    this.chapters = [
      { name: 'What it does', at: 0, still: ON - 0.05 },
      { name: 'The problem', at: ON, still: OUT - 0.05 },
      { name: 'Try it', at: OUT, still: BACK - 0.05 },
      { name: 'Why', at: BACK, still: BEAT - 0.05 },
      { name: 'The idea', at: OVER, still: WIDER - 0.05 },
      { name: 'The test', at: WIDER, still: END - 0.25 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [SAID, LOAD + 0.3, `A delivery van has ${b(100)} parcels for today.<br>Will the day be long enough?`],
      [SHORT, ON + 0.3, 'Among quiet homes, it parks at the door.<br>This stop takes one minute.'],
      [FULL, OUT + 0.3, 'In the busy city, no parking is free: over<br>four minutes. Could a map have warned us?'],
      [KNOW, BACK + 0.3, () => `Now we know ${b(this.mine.length + 3)} small areas of Boston.<br>But ${b(this.n - this.mine.length - 3)} are left, too many to try.`],
      [SIGNS, CAUSE + 0.1, 'So look at the busy area again: many tall<br>houses, and only three parking places.'],
      [CAUSE + 0.1, BEAT + 0.3, 'Streets like this often have long stops.<br>And they are drawn on every map.'],
      [SORTED, TIMES + 0.3, 'So the map alone sorts Boston into two kinds:<br>quiet homes and busy city.'],
      [LEARN, WIDER + 0.3, 'Then a computer learned from planned times<br>where stops take long, and guessed it elsewhere.'],
      [REAL, LAST + 0.1, 'In areas it had never seen, the map explained<br>more than half of the differences in time.'],
      [LAST + 0.1, END, 'So we can often expect slow areas before we<br>drive, and plan fewer parcels there.'],
    ];
    this.tries = [{ at: TRY, done: () => this.mine.length > 2 && this.hold.stood > 1.6 }];
    this.frame(1440, 900);
  }
  /** lists: the streets of the areas as in the file. */
  onstreets(lists) {
    this.examples = [area(lists[HOME], 'homes', 11, { free: CLEAR[0], put: [TARGETS[0]], taken: [TARGETS[0].x, TARGETS[0].y, 2.2] }), area(lists[HERO], 'city', 5, { free: CLEAR[1], put: [TARGETS[1]], taken: [TARGETS[1].x, TARGETS[1].y, 4.3] })];
    this.examples[1].bodies.push(...CARS);
    // how many wide and small streets the map of an area shows
    this.signs = lists.map((l) => {
      const seen = [new Set(), new Set()];
      for (const [x, y, X, Y, , kind, line] of pieces(l)) for (let u = 0; u <= 1; u += 0.1) if (outside(mix(x, X, u), mix(y, Y, u)) < -0.3) seen[+(kind < 4)].add(line);
      return seen.map((o) => o.size);
    });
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
      far = [-820, 0];
    this.tile = tall ? [go(far, 0, -(th + gap) / 2), go(far, 0, (th + gap) / 2)] : [go(far, -(tw + gap) / 2, 0), go(far, (tw + gap) / 2, 0)];
    const [cx, cy] = this.tile[1],
      s = SIZE,
      [home, street] = [[150, 144], [127, 132]].map((p, k) => {
        const mid = onTile(p),
          [X, Y] = this.tile[k];
        return tall
          ? { x: X + s * (mid[0] - 0.4 * k), y: Y + s * mid[1], zoom: fill(free, (k ? 9 : 6.6) * s, (k ? 10 : 7) * s), pitch: 40, yaw: k ? -24 : -20 }
          : { x: X + s * mid[0], y: Y + s * mid[1], zoom: fill(free, (k ? 11.2 : 8.4) * s, (k ? 5.8 : 4.4) * s), pitch: 42, yaw: k ? -8 : -17 };
      }),
      // the van with its parcels
      [vx, vy] = ((o) => [this.tile[0][0] + s * o.x, this.tile[0][1] + s * o.y])(beside(0, BEGIN[0], -0.42)),
      start = { x: vx, y: vy, z: 4, zoom: tall ? fill(free, 2.7 * s, 2.7 * s) : fill(free, 4.4 * s, 2.25 * s), pitch: 46, yaw: -27 },
      all = this.X.map((x, i) => [x, this.Y[i], 0]),
      // on its long side: how long it is there, or how deep, and the way to the second city, beside it or under it
      side = (LIES * Math.PI) / 180,
      to = tall ? [-Math.sin(side), Math.cos(side)] : [Math.cos(side), Math.sin(side)],
      far_ = all.map((p) => p[0] * to[0] + p[1] * to[1]),
      big_ = (this.big = tall ? 17 : 21), // the area that is filled
      apart = Math.max(...far_) + ((tall ? HIGH : WIDE) * big_) / 2 + (tall ? 26 : 50),
      see = (way, points, box) => framed({ yaw, ...way }, points, box, w, h, free, true),
      [fx, fy, fw, fh] = room;
    this.other = to.map((v) => v * apart);
    const city = see({ pitch: tall ? 0 : h < 700 ? 53 : 44 }, all, [fx, fy + 14, fw, fh - (tall ? 20 : 46)]),
      close = see({ pitch: tall ? 20 : 34 }, [-205, 0].flatMap((y) => [[tall ? -22 : 2, y, 0], [tall ? 118 : 110, y, 0]]), [fx, fy, fw, fh]),
      two = { ...(tall ? { x: far[0], y: under / 2 / size, pitch: 14 } : { x: far[0], y: far[1], pitch: 30 }), zoom: size, yaw },
      both = see({ pitch: tall ? 0 : 16, yaw: LIES }, [...all, ...[-0.5, 0.5].flatMap((u) => [-0.5, 0.5].map((v) => [...go(this.other, tall ? 0 : 0, 0), 0].map((c, k) => (k === 2 ? 0 : c + big_ * 8 * (k ? v : u) * 2))))], [fx, fy + (tall ? 14 : 46), fw, fh - (tall ? 14 : 56)]);
    // the slow area alone, large; what is counted stands to its left, on a tall picture under it
    const hex = [0, 1, 2, 3, 4, 5].map((k) => [cx + (tw / Math.sqrt(3)) * Math.sin((k * Math.PI) / 3), cy + (tw / Math.sqrt(3)) * 0.953 * Math.cos((k * Math.PI) / 3), 0]),
      room_ = tall ? 0 : Math.min(270, 0.22 * fw),
      alone = see({ pitch: tall ? 30 : 41, yaw: tall ? -20 : -14 }, hex, tall ? [fx, fy + 4, fw, fh - 120] : [fx + room_, fy + 6, fw - room_, fh - 24]);
    this.start = { x: vx, y: vy };
    this.cams = { start, home, street, city, close, alone, two, both };
    const look = eye(alone, w, h, free),
      less_ = tall ? 18 : 28;
    this.counts = SORTS.map((_, i) => {
      const [x, y] = look.touch(tall ? fx + 0.24 * fw : fx, tall ? fy + fh - 84 + 32 * i : fy + fh / 2 + (i - 0.5) * 84);
      return { x, y, size: less_ / look.see(x, y)[2] };
    });
    this.shots = [[0, start], [WAY, start], [GO - 0.05, home], [ON, home], [COME + 0.2, street], [OUT, street], [NEAR - 0.05, close], [UP, close], [KNOW - 0.05, city], [BACK, city], [COUNT - 0.05, alone], [BEAT, alone], [COUNT2 - 0.05, two], [OVER, two], [SORT - 0.05, city], [WIDER, city], [LAY + 0.3, both]];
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
    return free;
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
      view = yours ? hand.view : glide(t, TIMES + 0.0012 * (X[0] + 262), LEARN - 0.1),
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
    // an area, pushed onto the table and filled
    if (t > LAY && since < TURN) {
      const [x, y] = this.other,
        come = 1 - reach(t - LAY, 0.45, 0),
        spin = (LIES * Math.PI) / 180, // as the camera looks at both
        [cos, sin] = [Math.cos(spin), Math.sin(spin)],
        off = [900 * come * cos, 900 * come * sin],
        go = drawn([1700 * cos, 1700 * sin], 0.4, 0).at(yours ? since - AWAY : -1),
        share = (EXPLAINED / 100) * (yours ? 1 : glide(t, FILL, FILL + FILLS)),
        o = { x: x + off[0] + go.x, y: y + off[1] + go.y };
      s.prints.push({ i: HOME, plain: true, fill: below(share), known: 0, ...o, z: 0.3, size: this.big, spin, tilt: [0, 0] });
      const size = this.big * (this.tall ? 1.3 : 1.25),
        put = (text, down, colour, big = 1) => s.words.push({ s: text, x: o.x - down * sin, y: o.y + down * cos, z: 0.5, size: size * big, spin, align: 0.5, top: true, colour, alpha: glide(t, REAL - 0.3, REAL - 0.05) });
      put(`${EXPLAINED} of 100`, 2.6 * this.big, 'white', 1.35);
      put('explained by the map', 4.35 * this.big, 'white', 0.92);
      put('not explained', -3.2 * this.big, 'ink', 0.92);
    }
    if (!yours) {
      if (t < OUT + 1.7) [0, 1].filter((k) => (k ? t > ON : t < COME)).forEach((k) => this.example(s, k, t));
      else if (t > BACK && t < SORT) [0, 1].forEach((k) => this.example(s, k, t));
      if (t > NEAR - 0.01) this.cityVan(s, t);
      this.labels(s, t);
    } else this.mineTurn(s, since);
    const strip = { top: this.tall ? 82 : 58, bottom: this.tall ? 224 : 176, soft: 26 };
    s.say = yours ? { text: this.tell(), alpha: Math.min(part(since, READY - 0.2, READY), hand.told), key: 'yours' + (this.answered ? hand.said + this.seen() + (hand.time > SECOND) : '') }
      : this.trying ? { text: this.trial(), alpha: 1, key: 'try' + this.mine.length } : saying(this.lines, t);
    return { ...s, cards: this.slips, layer: this.layer, live: yours && since < READY + 0.3, white: yours ? sink(strip, this.low, part(since, TURN, LIFT)) : strip };
  }
  /** An example area on the table with all that stands on it. */
  example(s, k, t) {
    const e = this.examples?.[k];
    if (!e) return;
    const [x, y] = this.tile[k],
      S = SIZE,
      // one sort of things after the other turns blue
      from = k ? COUNT : COUNT2,
      lit = Object.fromEntries(SORTS.map(([sort], i) => [sort, glide(t, from + i * LIGHT, from + i * LIGHT + 0.25)]));
    s.tiles.push({ i: k ? HERO : HOME, x, y, z: 0, size: S, spin: 0, tilt: [0, 0], known: (k ? KNOWN : -KNOWN) * glide(t, TOLD + 0.2 * (1 - k), TOLD + 0.45 + 0.2 * (1 - k)) });
    const row = (o, on, kind) => s.bodies.push([x + S * o.x, y + S * o.y, (o.z ?? 0) * S, o.a, S * o.w, S * o.d, S * o.h, S * o.roof, on, S, kind, 1]);
    for (const o of e.bodies) {
      row(o, o.sort === 'lot' ? 0.3 + 0.7 * lit.lot : (lit[o.sort] ?? 0), { house: 0, flat: 1, car: 2, lot: 3 }[o.sort]);
    }
    this.drive(s, k, t < BACK ? t : OUT - 0.01, x, y, S, row, t);
  }
  /** The van in area k, the driver on foot, the way that was walked, and how long it stands. */
  drive(s, k, t, x, y, S, row, now_) {
    const o = vans[k].at(t);
    // the parcels, until they are in it
    if (!k && t < GO) for (const q of PARCELS) {
      const u = clamp((t - LOAD - q.go) / 0.42),
        g = reach(u, 1, 0);
      if (u < 1) s.parcels.push({ x: x + S * mix(q.x, o.x, g), y: y + S * mix(q.y, o.y, g), z: S * (mix(q.z, 0.2, g) + 1.5 * g * (1 - g)), way: q.way, size: S * q.size });
    }
    s.vans.push({ ...o, x: x + S * o.x, y: y + S * o.y, size: VAN * S });
    const [start, there, rest] = k ? [STAND2 + 0.1, 0.98, 0.2] : [STAND + 0.1, 0.34, 0.16],
      way = PATHS[k],
      now = walk(t, start, there, rest),
      far = way.long * glide(t, start, start + there),
      N = k ? 24 : 6;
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
    // the time, over the van; it stays where it was. In the large area it stands on the other side, where no house is
    const off = now_ < BACK ? -1.25 : 1.5,
      sec = Math.floor(STANDS[k] * part(t, start - 0.1, start + 2 * there + rest)),
      { x: u, y: v } = vans[k].at(k ? STAND2 : STAND),
      { n } = beside(k, PLACE[k], 0);
    if (t > start - 0.1 && (now_ < OUT + 0.5 || (k && now_ > BACK && now_ < BEAT + 0.4))) s.words.push({ s: clock(sec), x: x + S * (u + off * n[0]), y: y + S * (v + off * n[1]), z: S * 0.1, size: S * (k ? 0.56 : 0.46), align: 0.5, stand: true, top: true, colour: sec > LONG ? 'red' : 'blue', alpha: now_ < BACK ? 1 - glide(now_, OUT, OUT + 0.4) : glide(now_, BACK + 0.6, COUNT) * (1 - glide(now_, BEAT, BEAT + 0.4)) });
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
    return glide(t, OUT + 1, NEAR) * (1 - glide(t, UP, KNOW));
  }
  cityVan(s, t) {
    if (t > COUNT - 0.06) return;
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
    if (!n) return 'This is Boston. Put the van into an area,<br>to learn how long stops take there.';
    return `Here ${b(Math.round(100 * this.p[this.mine.at(-1)[0]]))} of 100 stops are long.<br>${b(this.n - n)} areas are left.`;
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
    // what is counted in the slow area, beside it
    if (t > COUNT - 0.1 && t < COUNT2 && this.examples)
      SORTS.forEach(([sort, name], i) => s.words.push({ s: `${this.examples[1].count[sort]} ${name}`, ...this.counts[i], stand: true, top: true, colour: 'blue', alpha: glide(t, COUNT + i * LIGHT, COUNT + i * LIGHT + 0.25) * (1 - glide(t, BEAT, BEAT + 0.3)) }));
    // the counts of both examples, face to face, between them
    if (t > COUNT2 - 0.1 && t < SORT && this.examples) {
      const size = (tall ? 15 : 22) / this.cams.two.zoom,
        mid = [0, 1].map((k) => (this.tile[0][k] + this.tile[1][k]) / 2);
      [...SORTS, ['time', 'one stop']].forEach(([sort, name], i) => {
        const a = (i < 2 ? glide(t, COUNT2 + i * LIGHT, COUNT2 + i * LIGHT + 0.25) : glide(t, TOLD + 0.2, TOLD + 0.45)) * (1 - glide(t, OVER, OVER + 0.4)),
          y = (i - 1) * size * (tall ? 1.8 : 3.4);
        s.words.push({ s: name, ...put(mid, 0, y + size * 0.3), size, align: 0.5, alpha: a, colour: 'ink' });
        this.examples.forEach((e, k) => s.words.push({ s: i < 2 ? String(e.count[sort]) : clock(STANDS[k]), ...put(mid, (k ? 1 : -1) * size * (tall ? 6.6 : 5.6), y + size * 0.46), size: size * (i < 2 ? 1.5 : 1.3), align: 0.5, alpha: a, colour: i < 2 || !k ? 'blue' : 'red' }));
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
    for (; k < 12; k++) this.slips.set(k, { alpha: 0 });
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
    const [wide, small] = this.signs?.[r] ?? [0, 0],
      map = `The map says ${this.B.k[r] ? 'quiet homes' : 'busy city'}: ${b(wide)} wide road${wide === 1 ? '' : 's'}, ${b(small)} small.`,
      plan = `${b(Math.round(100 * this.p[r]))} of 100 stops here are long.`;
    return hand.to || hand.time > SECOND ? `${map}<br>Planned times: ${plan}` : `${map}<br>`;
  }
  /** pick: the area that was tapped; big: those on their way or large: u: how far, to: 1 there, 0 back, down: seconds since it was let go; said: the one
   * of which the sentence speaks, told: how strong it stands there; to: 0 the map, 1 the planned times, view: how far its colours have come; over, lift: under the mouse. */
  let() {
    Object.assign(this.hand, { pick: HERO, big: new Map(), said: HERO, told: 1, over: -1, lift: new Map(), to: 0, view: 0, time: 0 });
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
    if (this.answered && hand.time <= SECOND) {
      hand.time += dt;
      live = true;
    }
    if (hand.said !== pick) {
      hand.told = Math.max(0, hand.told - dt / 0.15);
      if (there && !hand.told) {
        hand.said = pick;
        hand.time = 0;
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
    return { ...this.start, w: 5 * SIZE, fade: [0.6, 0.86] };
  }
}
