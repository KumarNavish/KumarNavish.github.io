/* The film of the birds, as a pure function of time. Print strength = how sure the AI is of the right bird, exactly as measured;
 * between two measured moments a print develops or bleaches, and only the measured ones are counted. Red = what is missing to it, 1 less the sureness:
 * so much a photo can still teach, for an AI is corrected only as far as it is wrong. Red comes only where a photo is practised.
 * Two sheets lie on the table: photos that are practised, and other photos of the same birds in the same places. They lie as far apart as the gap:
 * how much surer the AI is of what it practises. A handle says how much it practises. How things move: nature.mjs.
 * In "Your turn" one photo lies there with a frame for the hand and a handle for the practice; the very small AI of learn.mjs has learned it, or
 * learns it while it is watched. data/memory is described in memory.mjs. */
import { Cards, clamp, fill, mix, picture } from './stage.mjs';
import { chance, freePart, glide, part, saying, shot } from './film.mjs';
import { coast, develop, drawn, layOut, letGo, reach, spring } from './nature.mjs';
import { dice, TOLD, SIDE, SIZES, viewAt, VIEWS } from './learn.mjs';
import { margins, settle, sink, turnPart } from './turn.mjs';
export { SIDE, SIZES, viewAt, VIEWS };

export const HEART = 0.9; // from here on the page says that it knows a view by heart
const CW = 96, // a cell of a sheet, in units of the floor
  CH = 72,
  W = 88, // a card on it, and its white border
  H = 66,
  BORDER = 3.2;
export const N = 120, // photos on each sheet
  LINE = 1.18, // a gap wider than this: new views help
  WIDEST = 6.15, // the picture of the other trainings: so far the gap goes there,
  GAINS = [-12.4, 29]; // and so many more photos in 100 are right with new views
const MEET = 2 * N, // where the new birds lie in the list of cards, then the tests, then the desk
  DESK = MEET + 4;
/** gap[i]: how wide the gap was in training i; gain[i]: how many more photos in 100 it had right with new views (below 0: fewer).
 * Is the gap right about it: past the line new views help, before it they hurt? */
export const judged = ({ gap, gain }) => gap.map((g, i) => g > LINE === gain[i] >= 0);
export const percent = (p) => (p < 0.01 ? 'under 1%' : p > 0.995 ? 'over 99%' : Math.round(100 * p) + '%');
/** The measured view that lies nearest to a frame of size z at x, y (0 to 1: how much of its way it has gone). */
export const nearest = ({ z, x, y }) => {
  const s = SIZES.reduce((a, v, k) => (Math.abs(v - z) < Math.abs(SIZES[a] - z) ? k : a), 0);
  return { s, row: s ? Math.round(clamp(y) * (SIDE - 1)) : 4, col: s ? Math.round(clamp(x) * (SIDE - 1)) : 4 };
};
const box = ({ z, x, y }) => [x * (1 - z), y * (1 - z), z, z];
// the small move of the camera that all photos make in the film: 6 parts in 100 nearer, into the lower right corner
export const STEP = { s: 2, row: 8, col: 8 },
  MOVED = { z: SIZES[STEP.s], x: 1, y: 1 };
const plain = (s) => s.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '');
/** The part of a white card that a photo covers: it keeps its proportions. */
const fits = (r) => {
  const w = W - 2 * BORDER,
    h = H - 2 * BORDER;
  return r > w / h ? [w / W, w / r / H] : [(h * r) / W, h / H];
};
/* A photo is learned beside 16 of ours, no two of one kind, and none of its own. */
export const CLASS = 17;
export function classmates(lab, seed, but = -1) {
  const roll = dice(seed),
    kinds = [...new Set(lab)].filter((k) => k !== but),
    from = (list) => list.splice(Math.floor(roll() * list.length), 1)[0];
  return Array.from({ length: CLASS - 1 }, () => {
    const kind = from(kinds);
    return from([...lab.keys()].filter((i) => lab[i] === kind));
  });
}

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.4,
  after = (t, more = 0) => +(t + READ + more).toFixed(2);
const PALE = 1.35, // the photo bleaches: the AI does not know it yet
  SOME = 1.65, // after a first look it is a pale print
  FIRST = 2.4, // A pale print means it is not sure.
  LEARN = after(FIRST), // it develops, look after look
  BACK = LEARN + 1.3, // the camera goes back over the empty table
  LAY = BACK + 1.79, // both sheets are laid out
  KNOWN = LAY + 2.31, // 66 of 120, in numbers
  RUN = KNOWN + 0.8, // 180 more kinds of birds are learned
  FEWER = RUN + 2.02, // At first 66 were right, now 33.
  RAIL = after(FEWER),
  TRY = RAIL + 0.2, // Let it practise more.
  PULL = 1.25, // so long the hand of the film pulls
  HEARTED = TRY + PULL + 0.12, // It knows the practised photos by heart.
  DOWN = after(HEARTED), // the camera goes down to one of them
  PUTS = DOWN + 1.5, // four new birds are put beside it
  RED = PUTS + 0.8, // and turn red
  TEACH = RED + 0.9, // Red: how much a photo can teach. Known by heart, almost nothing.
  ASK = after(TEACH, 0.2), // a frame on the old photo,
  SHIFT = ASK + 0.2, // and the view moves a little
  FADE = SHIFT + 0.75,
  LOST = FADE + 0.62, // It is less sure of this view.
  CLEAR = after(LOST), // the new birds are taken away
  UP = CLEAR + 0.3,
  ALL = UP + 1.35, // the same for all
  AGAIN = ALL + 0.55, // new views, time after time
  BETTER = AGAIN + 1.6, // 35, not 20.
  LESS = after(BETTER), // the hand pulls back
  HURT = LESS + 1.15, // After little practice they hurt.
  RULE = after(HURT), // a line is laid from sheet to sheet
  GAP = RULE + 0.45, // The gap: how much worse it does.
  WIDE = after(GAP), // and the hand pulls again
  WHEN = WIDE + 1.15, // Past the blue line: change the view.
  FAR = after(WHEN, 0.1), // the sheets are drawn aside, the blue line stays
  CLOSE = FAR + 0.64, // the camera goes to it
  JUDGE = CLOSE + 1.4, // 266 other trainings, each a dot at its gap, go up or down as far as new views helped
  PAST = JUDGE + 1.75, // new views helped in 177 of 201
  RIGHT = after(PAST), // The gap was right in 226.
  END = +after(RIGHT, 0.2).toFixed(1);
export const T = { PALE, LEARN, FIRST, BACK, LAY, KNOWN, RUN, FEWER, RAIL, TRY, HEARTED, DOWN, PUTS, RED, TEACH, ASK, SHIFT, FADE, LOST, CLEAR, UP, ALL, AGAIN, BETTER, LESS, HURT, RULE, GAP, WIDE, WHEN, FAR, CLOSE, JUDGE, PAST, RIGHT, END };
const WHOLE = [0, 0, 1, 1],
  LAST = TOLD.length - 1,
  WATCH = 3.4, // a photo is learned in at least so many seconds, so that it can be followed
  RISE = 0.9, // in the end the sentence to keep goes up first, then the camera goes over to the desk
  THERE = 3.2,
  AWAY = 0.36; // so long the hand takes to draw three prints away
/** Words come and go in a fifth of a second. */
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));
const count = (s) => s.right.split('1').length - 1;

export class Birds {
  /** D: memory.json; trainings: trainings.json; lesson: how sure the very small AI is of every view of the example, after each number of looks in TOLD, in 255 parts */
  constructor(D, lesson, trainings) {
    this.D = D;
    const { gap, gain } = trainings,
      right = judged(trainings);
    this.dots = gap.map((g, i) => ({ g, up: gain[i], right: right[i] }));
    const past = this.dots.filter((o) => o.g > LINE);
    this.hero = D.example;
    this.cards = new Cards(DESK + 6);
    this.fit = D.shape.map(fits);
    this.fitNew = D.fresh.shape.map(fits);
    for (let k = 0; k < 6; k++) this.cards.set(DESK + k, { alpha: 0 });
    this.crops = D.crops.map((all) => all.map(([x, y, w, h]) => [x / 128, y / 128, w / 128, h / 128]));
    this.moved = box(MOVED);
    this.u = this.u0 = 0; // how far the visitor has pulled the handle in the film
    this.stood = 0;
    this.first = { id: this.hero, shape: D.shape[this.hero], fit: this.fit[this.hero], at: LAST, grids: TOLD.map((_, k) => lesson.subarray(k * VIEWS, (k + 1) * VIEWS)) };
    this.hand = {};
    this.on = this.first;
    this.let();
    this.length = END;
    this.chapters = [
      { name: '200 birds', at: 0, still: RAIL - 0.05 },
      { name: 'Practice', at: RAIL, still: DOWN - 0.05 },
      { name: 'Why', at: DOWN, still: ASK - 0.05 },
      { name: 'A new view', at: ASK, still: LESS - 0.05 },
      { name: 'The gap', at: LESS, still: FAR - 0.05 },
      { name: '266 trainings', at: FAR, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    this.tries = [{ at: TRY, done: () => this.u > 0.985 && this.stood > 1.8 }];
    this.frame(1440, 900);
    const { once, often, onceViews, oftenViews } = D,
      n = [once[0], once.at(-1), often, oftenViews, onceViews].map(count);
    this.n = n;
    this.lines = [
      [FIRST, LEARN + 0.25, 'A pale print means<br>the AI is not sure.'],
      [FEWER, RAIL + 0.3, `At first, ${n[0]} other photos were right.<br>After 200 kinds of birds, only ${n[1]}.`],
      [HEARTED, DOWN + 0.3, `It knows the practised photos by heart.<br>That does not save the others: ${n[2]} are right.`],
      [TEACH, ASK + 0.25, 'Red shows how much a photo can teach.<br>Known by heart, it teaches almost nothing.'],
      [LOST, CLEAR + 0.3, 'A new view: the photo is cut differently.<br>The AI is less sure and learns again.'],
      [BETTER, LESS + 0.3, `With new views every time,<br>${n[3]} are right, not ${n[2]}.`],
      [HURT, RULE + 0.3, `After little practice, new views hurt:<br>only ${n[4]} are right, not ${n[1]}.`],
      [GAP, WIDE + 0.3, 'The gap: how much worse it does<br>on photos it never practised.'],
      [WHEN, FAR + 0.3, 'If the gap is large, past the blue line,<br>cut the photos differently.'],
      [PAST, RIGHT, `Past the line, new views helped<br>in ${past.filter((o) => o.up >= 0).length} of ${past.length} other trainings.`],
      [RIGHT, END, `So the gap tells us when:<br>it was right in ${right.filter(Boolean).length} of ${gap.length}.`],
    ];
  }

  /* ---------- the place ---------- */
  /** Where the sheets lie and how the shots are framed in a window of this size. */
  frame(w, h) {
    const tall = w < 0.8 * h,
      free = freePart(w, h);
    Object.assign(this, { tall, W: w, H: h, free, turn: turnPart(w, h), unit: tall ? 76 : 130 });
    const open = this.D.gap[1] * this.unit,
      over = tall ? 80 : h < 500 ? 24 : 36, // pixels for the words over and under the sheets
      under = tall ? 88 : h < 500 ? 62 : 84;
    let best = null;
    for (const cols of [10, 12, 15]) {
      const sw = cols * CW - 8,
        sh = (N / cols) * CH - 6,
        z = tall ? Math.min(free[2] / sw, (free[3] - over - under) / (2 * sh + open)) : Math.min(free[2] / (2 * sw + open), (free[3] - over - under) / sh);
      if (!best || z > best.z) best = { cols, sw, sh, z };
    }
    Object.assign(this, best);
    this.both = { x: 0, y: (under - over) / 2 / this.z, zoom: this.z, blur: 0 };
    // by hand: no card lies exactly in its row
    this.spin = Array.from({ length: N }, (_, i) => 0.088 * (chance(i, 7) - 0.5));
    this.spinNew = Array.from({ length: N }, (_, i) => 0.088 * (chance(i, 11) - 0.5));
    this.spin[N - 1] = 0.012;
    // the other trainings: the gap to the right, on the same table and as wide as between the sheets, and the same blue line; below lies the desk
    const [fx, fy, fw, fh] = free,
      [side, head, foot] = tall ? [40, 84, 60] : [152, h < 500 ? 26 : 44, h < 500 ? 24 : 38], // pixels for the words at the left, over and under them
      zoom = (fw - side) / (WIDEST * this.unit),
      up = (fh - head - foot) / zoom / (GAINS[1] - GAINS[0]);
    this.plot = { x: -open / 2, up, zoom, top: -GAINS[1] * up, low: -GAINS[0] * up, dot: (tall ? 6.5 : h < 700 ? 8 : 10) / zoom };
    this.tests = { x: -open / 2 + (fw / 2 - side) / zoom, y: this.plot.low + (foot - fh / 2) / zoom, zoom, blur: 0 };
    this.film();
    this.lay();
    return free;
  }
  /** Where photo k of a sheet lies when the gap is g wide. */
  spot(sheet, k, g) {
    const { cols, sw, sh, tall } = this,
      x = ((k % cols) + 0.5) * CW - 4 - sw / 2 + 6.4 * (chance(k + sheet * 131, 3) - 0.5),
      y = (Math.floor(k / cols) + 0.5) * CH - 3 - sh / 2 + 5.6 * (chance(k + sheet * 131, 5) - 0.5),
      far = (sheet ? 1 : -1) * ((tall ? sh : sw) + g * this.unit) * 0.5;
    return tall ? [x, y + far] : [x + far, y];
  }
  film() {
    const { free, tall, both, tests } = this,
      [x, y] = this.spot(0, N - 1, this.D.gap[0]),
      [X, Y] = this.spot(0, N - 1, this.D.gap[1]),
      // on a tall picture the number stands under the card, not beside it
      one = { x: x + (tall ? 0 : 27), y: y + (tall ? 7 : -7), zoom: fill(free, tall ? 136 : 204, 122), pitch: 44, yaw: 14, blur: tall ? 33 : 55, focus: [x, y + (tall ? 22 : 0), 0] },
      two = tall ? { x: X - 44, y: Y + 52, zoom: fill(free, 226, 300), pitch: 26, yaw: -4, blur: 14, focus: [X, Y + 40, 0] } : { x: X + 92, y: Y - 40, zoom: fill(free, 440, 214), pitch: 34, yaw: -7, blur: 26, focus: [X + 60, Y, 0] };
    this.shots = [[0, one], [BACK, one], [BACK + 1.75, both], [DOWN, both], [DOWN + 1.4, two], [UP, two], [UP + 1.4, both], [CLOSE, both], [CLOSE + 1.4, tests]];
    const zoom = this.desk().zoom,
      place = [0, this.plot.low + (1.2 * this.H) / tests.zoom + this.H / zoom];
    this.place_ = place;
    this.look_ = [[0, tests], [RISE, tests], [THERE, settle(this.turn, free, this.turn.box[2] / zoom, this.turn.box[3] / zoom, { x: place[0], y: place[1], blur: 0 })]];
  }
  /** All but the one print are laid out from the edge of the table where the visitor sits, by two hands. */
  lay() {
    const { free, both, tall } = this,
      edge = both.y + (this.H - 110 - free[1] - free[3] / 2) / both.zoom, // here the picture ends
      g = this.D.gap[0],
      ids = Array.from({ length: 2 * N }, (_, i) => i).filter((i) => i !== N - 1).sort((a, b) => chance(a * 7, 1) - chance(b * 7, 1)),
      wide = Math.min(0.28 * this.W, 460) / both.zoom,
      moves = layOut(ids.map((i) => this.spot(+(i >= N), i % N, g)), { hands: [[wide, edge + 130], [-wide, edge + 130]], every: tall ? 0.095 : 0.11, size: 16, seed: 8, start: -0.02 });
    this.laid = [];
    ids.forEach((i, k) => (this.laid[i] = moves[k]));
  }

  /* ---------- how strong the prints are ---------- */
  /** How far the handle is pulled: 0 a little practice, 1 sixteen times as much. */
  pulled(t, trying) {
    if (trying === 0) return this.u;
    if (t < TRY) return 0;
    if (t < LESS) return mix(this.u0, 1, glide(t, TRY, TRY + PULL));
    return t < WIDE ? 1 - glide(t, LESS, LESS + 1.08) : glide(t, WIDE, WIDE + 1.08);
  }
  /** Photo k of a sheet as it is known after all the birds, when the handle is at u; views: the AI has seen a new view each time. */
  known(sheet, k, u, views) {
    const { D } = this,
      key = sheet ? 'new' : 'old',
      e = glide(u, 0.1 + 0.4 * chance(k + sheet, 2), 0.5 + 0.4 * chance(k + sheet, 2));
    return views ? mix(D.onceViews[key][k], D.oftenViews[key][k], e) : mix(D.once.at(-1)[key][k], D.often[key][k], e);
  }
  /** { ink, rough, red, view, cut } of photo k at time t. */
  print(sheet, k, t, u) {
    const { D } = this,
      key = sheet ? 'new' : 'old',
      hero = !sheet && k === N - 1,
      o = { ink: 0, rough: 0, red: 0, view: WHOLE, cut: 0 },
      go = (d, T_) => {
        const a = develop(d, 0, 1, T_);
        o.rough = Math.max(o.rough, a.rough);
        return a.ink;
      };
    if (t < TRY) {
      o.ink = D.once[0][key][k];
      if (hero) {
        // first the photo as it is, then as the AI knows it, look after look
        o.ink = mix(1, D.first[0], go(t - PALE, 0.6));
        for (let j = 1; j < 4; j++) o.ink += (D.first[j] - D.first[j - 1]) * go(t - (j > 1 ? LEARN + 0.4 * (j - 2) : SOME), 0.75);
        o.ink += (D.once[0].old[k] - D.first[3]) * go(t - LAY - 0.8, 0.9);
      }
      for (let j = 1; j < D.once.length; j++) o.ink += (D.once[j][key][k] - D.once[j - 1][key][k]) * go(t - RUN - 0.27 * (j - 1) - 0.36 * chance(k + sheet * 7, 2), 0.55);
      return o;
    }
    o.ink = this.known(sheet, k, u, false);
    if (!sheet) {
      o.red = develop(t - RED - 0.25 * chance(k, 9), 0, 1, 0.6).ink;
      // the small move of the camera
      const at = hero ? SHIFT : ALL + 0.36 * chance(k, 6),
        way = t < at ? 0 : hero ? reach(t - at, 0.78, 0.09) : reach(t - at, 0.36, 0.06),
        tell = go(hero ? t - FADE : t - at - 0.2, hero ? 0.6 : 0.5);
      if (way && t < AGAIN + 2) {
        o.view = this.moved.map((v, q) => mix(WHOLE[q], v, way));
        o.cut = Math.max(0.72 * clamp(way), tell);
        o.ink = mix(o.ink, D.moved[k], tell);
        // then other views, time after time, and at last the whole photo
        [...this.crops, null].forEach((c, j) => {
          const a = AGAIN + 0.31 * j + 0.14 * chance(k, 4 + j),
            e = reach(t - a, 0.32, 0.03);
          if (t > a) o.view = o.view.map((v, q) => mix(v, (c?.[k] ?? WHOLE)[q], e));
        });
      }
    }
    if (t > AGAIN) {
      const e = go(t - AGAIN - 0.22 - 0.42 * chance(k + sheet, 8), 1.1);
      o.ink = mix(o.ink, this.known(sheet, k, u, true), e);
      if (e >= 1) o.rough = 0;
      if (!sheet) o.cut *= 1 - e;
    }
    return o;
  }

  at(t, { idle = Infinity, calm = false, trying = null } = {}) {
    const { cards, D } = this,
      yours = t >= END,
      since = (this.since = yours ? (calm ? Infinity : idle) : -1);
    this.trying_ = trying === 0;
    if (t < TRY - 0.01 && trying === null) this.u0 = 0;
    const u = this.pulled(t, trying),
      gap = mix(D.gap[0], D.gap[1], u),
      near = t < CLOSE; // the sheets are drawn aside then
    this.now = { t, u, gap };
    for (let i = 0; i < 2 * N; i++) {
      const sheet = +(i >= N),
        k = i % N,
        hero = i === N - 1,
        lies = hero ? { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, spin: 0 } : t < LAY + this.laid[i].start ? null : this.laid[i].at(t - LAY);
      if (!lies || !near) {
        cards.set(i, { alpha: 0 });
        continue;
      }
      const [x, y] = this.spot(sheet, k, gap),
        [x0, y0] = this.spot(sheet, k, D.gap[0]),
        [pw, ph] = sheet ? this.fitNew[k] : this.fit[D.old[k]],
        { view, ...p } = this.print(sheet, k, t, u);
      const o = { ...lies, len: lies.len ?? 0.5, x: hero ? x : lies.x + x - x0, y: hero ? y : lies.y + y - y0, spin: lies.spin + (sheet ? this.spinNew : this.spin)[k], w: W, h: H, pw, ph, front: sheet ? picture(1, k) : picture(0, D.old[k]), back: -1, shade: 1, alpha: 1, own: 1.7 * i, frame: 0, film: 1, ...p };
      [o.vx, o.vy, o.vw, o.vh] = view;
      if (t > FAR) {
        // two hands draw the sheets away from the line, the outer prints first
        const out = sheet ? 1 : -1,
          far = this.tall ? this.sh : this.sw,
          along = (out * (this.tall ? y : x)) / far, // 0 at the line, 1 at the outer edge
          go = drawn(this.tall ? [70 * (chance(i, 4) - 0.5), out * (far + 900)] : [out * (far + 700), 70 * (chance(i, 4) - 0.5)], 0.42, 0.3 * (chance(i, 12) - 0.5)).at(t - FAR - 0.12 * (1 - clamp(along)) - 0.05 * chance(i, 3));
        o.x += go.x;
        o.y += go.y;
        o.spin += go.spin;
      }
      if (hero) {
        o.frame = clamp((t - ASK) / 0.3) * (1 - clamp((t - UP) / 0.4));
        if (this.big?.hero) Object.assign(o, this.big.hero);
      }
      cards.set(i, o);
    }
    this.meet(t);
    this.desktop(yours);
    const a = this.ready;
    return {
      cam: shot(yours ? this.look_ : this.shots, yours ? since : t), cards, floor: 1,
      words: yours ? this.labels() : this.words(t, u, trying),
      strips: this.strips(t, u, yours),
      live: yours && (since < THERE + 0.3 || this.hand.time < this.stay),
      say: yours ? { text: this.means(), loud: plain(this.means()), alpha: a, key: this.touched ? this.means() : 'yours' } : trying === 0 ? { text: this.trial(), alpha: 1, key: this.trial() } : saying(this.lines, t),
      // close up, the prints come near the name of the page
      ...(t > DOWN && t < UP + 1.4 && { white: { top: 62 * glide(t, DOWN + 0.1, DOWN + 0.7) * (1 - glide(t, UP, UP + 0.8)) + 0.01, bottom: this.tall ? 142 : 132, soft: 36 } }),
      ...(yours && this.tall && { white: this.white(part(Math.min(since, 9), 0, 0.5)) }),
    };
  }
  white(u) {
    return sink({ ...margins(this.turn, this.H), top: 0, bottom: 142, soft: 34 }, margins(this.turn, this.H).bottom, u);
  }
  /** Four birds that it has not met: put down beside the old photo, red, and taken away again. */
  meet(t) {
    const { cards, D, tall } = this,
      [X, Y] = this.spot(0, N - 1, D.gap[1]);
    puts ??= [0, 1, 2, 3].map((k) => letGo({ w: W, h: H, z: 26 + 2 * k, lean: [[0.08, -0.06, 0.11, -0.1][k], 0.06], v: [[-50, 60, 30, -70][k], -430 + 30 * k, -100], whirl: [0.4 - 0.2 * k, 0.3, 0.2 * k - 0.3], slows: 5200 }));
    D.meet.forEach(([id, p], k) => {
      const i = MEET + k,
        move = puts[k],
        start = PUTS + 0.17 * k;
      if (t < start - 0.12 || t > CLEAR + 0.6) return cards.set(i, { alpha: 0 });
      const o = move.at(t - start),
        away = t > CLEAR + 0.03 * k ? drawn([[-30, 40, 10, -20][k], 640], 0.44, [0.05, -0.06, 0.08, -0.03][k]).at(t - CLEAR - 0.03 * k) : { x: 0, y: 0, spin: 0 },
        c = k % 2,
        r = k >> 1,
        [x, y] = tall ? [X - 100 + 101 * c, Y + 96 + 76 * r] : [X + 122 + 101 * c, Y - 75 + 75 * r],
        d = develop(t - RED - 0.09 * k, 1, p, 0.7),
        [pw, ph] = this.fit[id];
      cards.set(i, { ...o, x: x + o.x + away.x, y: y + o.y + away.y, spin: o.spin + away.spin + [0.02, -0.025, -0.012, 0.03][k], w: W, h: H, pw, ph, front: picture(0, id), back: -1, ...this.big?.['pick' + id], ink: d.ink, rough: d.rough, red: 1, film: 1, own: 3 * k, alpha: 1, shade: 1, cut: 0, frame: 0 });
    });
  }
  /* ---------- words, the handle, the blue line ---------- */
  /** The handle of the film: the line and how far it is pulled. */
  get rail() {
    const { tall, sw, sh, z, now } = this,
      q = (n) => n / z,
      g = (now?.gap ?? this.D.gap[0]) * this.unit;
    return tall
      ? { a: -sw / 2 + q(74), b: sw / 2 - q(150), y: -sh - this.D.gap[1] * this.unit * 0.5 - q(24), q }
      : { a: Math.min(-g / 2 - sw + q(78), -g / 2 - q(250)), b: -g / 2 - q(160), y: sh / 2 + q(this.H < 500 ? 36 : 46), q };
  }
  strips(t, u, yours) {
    const out = [];
    if (yours) this.track(out, this.desk().rail, this.hand.at / LAST, 1);
    else {
      const a = this.trying_ ? 1 : word(t, RAIL, DOWN + 0.2) + word(t, UP + 1.4, FAR + 0.15),
        r = this.rail;
      if (a > 0) this.track(out, { ...r, d: (this.tall ? 30 : 28) / this.z, thin: 2.4 / this.z }, u, a);
    }
    if (t > RULE && this.since < THERE) this.ruler(out, t);
    return out;
  }
  /** From sheet to sheet, as long as the gap; and a blue line down the table where the answer changes: its foot is seen under the sheets.
   * The same two lines then carry the picture of the other trainings: along the one goes the gap, and past the other new views should help. */
  ruler(out, t) {
    const { z, tall, plot: P, unit } = this,
      near = glide(t, CLOSE, CLOSE + 1.4), // the camera goes there
      a = tall ? (1 - near) * (Math.PI / 2) : 0,
      [c, d] = [Math.cos(a), Math.sin(a)],
      from = (-this.now.gap * unit) / 2,
      long = this.now.gap * unit,
      mark = LINE * unit,
      q = 1 / mix(z, P.zoom, near), // a pixel
      wid = 3.4 * q,
      rim = 5 * q * (1 - near),
      post = 24 * q * (1 - near),
      grown = Math.max(long, WIDEST * unit * reach(t - JUDGE, 0.6, 0)),
      fall = (1 - reach(t - RULE, 0.42, 0.02)) * 1300,
      flat = { thick: 1.2, shade: 0.6, alpha: 1 },
      // so far along the way of the gap, and so far across it
      line = (along, len, wid, colour, across = 0) => ({ x: (from + along) * c - across * d + (tall ? fall : 0), y: (from + along) * d + across * c + (tall ? 0 : fall), len, wid, colour, spin: a, ...flat }),
      s = [line(rim, (t < FAR ? Math.min(long, mark) - rim * (long > mark ? 1 : 2) : grown - 2 * rim), wid, 'ink')];
    if (post > 0.01) s.push(line(rim, wid, post, 'ink'));
    if (long > mark + rim && t < JUDGE) s.push({ ...line(mark, long - mark - rim, wid, 'blue'), alpha: 1 - near });
    if (post > 0.01) s.push(line(long - rim - wid, wid, post, long > mark + rim ? 'blue' : 'ink'));
    const tall_ = [P.low - P.top, (P.low + P.top) / 2],
      [high, off] = tall ? [this.sw, 0] : [this.sh + 22 / z, 11 / z];
    s.push(line(mark - 0.6 * wid, 1.2 * wid, mix(high, tall_[0], near), 'blue', mix(off, tall_[1], near)));
    out.push({ s });
    if (t < JUDGE) return;
    // every training starts on the level line at its gap and goes as far as new views helped (up) or hurt (down)
    const dots = [];
    for (const [i, { g, up, right }] of this.dots.entries()) {
      const u = t - JUDGE - 0.3 - (0.8 * g) / WIDEST - 0.1 * chance(i, 5);
      if (u <= 0) continue;
      const size = P.dot * clamp(u / 0.12);
      dots.push({ x: P.x + g * unit - size / 2, y: -up * P.up * reach(u, 0.5, 0.03), len: size, wid: size, colour: right ? 'blue' : 'red', ends: 1, thick: 0, shade: 0, alpha: 0.8 });
    }
    out.push({ s: dots });
  }
  track(out, { a, b, y, d, thin }, u, alpha) {
    out.push({
      s: [
        { x: a, y, len: b - a, wid: thin, colour: 'line', thick: 0, shade: 0, alpha },
        { x: a, y, len: Math.max(0.01, u * (b - a)), wid: thin, colour: 'blue', thick: 0, shade: 0, alpha },
        { x: mix(a, b, u) - d / 2, y, len: d, wid: d, colour: 'blue', ends: 1, thick: d * 0.14, alpha },
      ],
    });
  }
  words(t, u, trying) {
    const out = [],
      { D, tall, sw, sh, z, n } = this,
      q = (px) => px / z,
      [x, y] = this.spot(0, N - 1, D.gap[0]),
      late = t > LEARN + 0.6,
      one = late ? word(t, LEARN + 0.95, BACK + 0.2) : word(t, FIRST, LEARN + 0.2);
    if (one > 0) {
      const [a, b, align] = tall ? [x, y + H / 2 + 23, 0.5] : [x + W / 2 + 11, y + 3, 0];
      out.push({ s: percent(D.first[late ? 3 : 1]), x: a, y: b, size: 17, alpha: one, align }, { s: 'sure', x: a, y: b + 13, size: 10, alpha: one, align });
    }
    // the other trainings
    const shown = word(t, JUDGE);
    if (shown > 0) {
      const P = this.plot,
        p = (px) => px / P.zoom,
        size = p(tall ? 15 : this.H <= 760 ? 17 : 20),
        less = p(tall ? 13 : 15),
        end = P.x + WIDEST * this.unit,
        mark = P.x + LINE * this.unit,
        put = (s, x, y, o) => out.push({ s, x, y, size, alpha: shown, ...o });
      put('new views helped', end, P.top + p(tall ? 16 : 20), { align: 1 });
      put('new views hurt', end, P.low - p(4), { align: 1 });
      for (const n of [20, 10, 0, -10]) put(tall ? (n > 0 ? '+' : '') + n : n ? `${Math.abs(n)} ${n > 0 ? 'more' : 'fewer'} right in 100` : 'no change', P.x - p(tall ? 10 : 14), -n * P.up + 0.32 * less, { size: less, align: 1 });
      put('small gap', P.x, P.low + p(tall ? 20 : 24), { size: less });
      put('large gap', end, P.low + p(tall ? 20 : 24), { size: less, align: 1 });
      // over the part before the line, if there is room for it
      if (LINE * this.unit > 10.6 * size) put('each dot: one training', P.x, P.top - p(16));
      else put('each dot: one training', end, P.top - p(tall ? 34 : 16), { align: 1 });
      const y = P.top - p(tall ? 14 : 16);
      put('blue: the gap was right', tall ? P.x : mark + p(10), y - (tall ? p(20) : 0), { colour: 'blue' });
      put('red: it was wrong', tall ? P.x : mark + p(10) + 11.6 * size, y, { colour: 'red' });
      return out;
    }
    const on = trying === 0 ? 1 : word(t, KNOWN, DOWN + 0.2) + word(t, UP + 1.4, FAR + 0.15);
    if (on <= 0) return out;
    const g = this.now.gap * this.unit,
      size = q(tall ? 15 : this.W < 1200 || this.H <= 760 ? 18 : 21),
      large = q(tall ? 19 : this.W < 1200 || this.H <= 760 ? 25 : 30),
      names = ['Photos it keeps and practises', 'Other photos of the same birds'],
      // how many it names right: the old number goes, the new one comes; nothing is counted up
      told = trying === 0 ? (u < 0.02 ? n[1] : u > 0.985 ? n[2] : null) : null,
      counts = trying === 0 ? [[told, 1]] : [[n[0], word(t, KNOWN, RUN + 0.2)], [n[1], word(t, FEWER, TRY + 0.2)], [n[2], word(t, HEARTED, AGAIN + 0.2)], [n[3], word(t, BETTER, LESS + 0.2)], [n[4], word(t, HURT, WIDE + 0.2)], [n[3], word(t, WHEN)]];
    const under = tall ? sh + g / 2 : sh / 2,
      right = tall ? 0 : g / 2;
    if (tall) {
      out.push({ s: names[0], x: -sw / 2, y: this.rail.y - q(28), size, alpha: on }, { s: names[1], x: -sw / 2, y: under + q(20), size, alpha: on });
    } else names.forEach((s, k) => out.push({ s, x: k ? right : -g / 2 - sw, y: -sh / 2 - q(13), size, alpha: on }));
    for (const [c, a] of counts) if (c !== null && a > 0) out.push({ s: `${c} of ${N} right`, x: tall ? -sw / 2 : right + sw / 2, y: under + q(tall ? 44 : this.H < 500 ? 42 : 45), size: large, align: tall ? 0 : 0.5, alpha: a * on });
    // more birds are also more names to take for one another
    if (this.H >= 500) for (const [c, a] of [[D.birds[0], trying === 0 ? 0 : word(t, KNOWN, RUN + 0.2)], [D.birds.at(-1), trying === 0 ? 1 : word(t, FEWER)]]) if (a > 0) out.push({ s: `${c} names to choose from`, x: tall ? sw / 2 : right + sw / 2, y: under + q(tall ? 44 : 65), size: q(tall ? 13 : 15), align: tall ? 1 : 0.5, alpha: a * on });
    // what the mark in the gap says
    const told_ = word(t, WHEN, FAR + 0.15);
    if (told_ > 0) {
      const mark = LINE * this.unit,
        o = { size: tall ? q(13) : Math.min(q(15), mark / 4.9), alpha: told_, align: tall ? 0 : 0.5 };
      for (const [k, at, colour] of [['keep', mark / 2, 'ink'], ['change', (mark + g) / 2, 'blue']])
        [k, 'the view'].forEach((s, i) => out.push(tall ? { s: `${k} the view`, x: q(20), y: at - g / 2 + q(5), colour, ...o, alpha: i ? 0 : told_ } : { s, x: at - g / 2, y: q(i ? -11 : -28), colour, ...o }));
    }
    const r = this.rail,
      a = trying === 0 ? 1 : word(t, RAIL, DOWN + 0.2) + word(t, UP + 1.4, FAR + 0.15),
      less = q(tall ? 13 : 16);
    if (a > 0) out.push({ s: 'a little', x: r.a - q(24), y: r.y + 0.3 * less, size: less, align: 1, alpha: a }, { s: '16 times as much', x: r.b + q(26), y: r.y + 0.3 * less, size: less, alpha: a });
    return out;
  }
  trial() {
    const { u, n } = this;
    if (u > 0.985) return `It knows the practised photos by heart.<br>That does not save the others: ${n[2]} are right.`;
    return this.pulled_ ? 'The practised photos get stronger.<br>Do the others?' : 'Let it practise more.<br>Pull the blue handle to the right.';
  }

  /* ---------- the desk of your turn ---------- */
  /** Where the photo, its two prints and the handle lie: { zoom, photo, prints: [[x, y]], rail, size, big }. */
  desk(on = this.on) {
    const { tall, turn } = this,
      [, , w, h] = turn.box,
      ratio = on.shape,
      P = this.place_ ?? [0, 0];
    if (!tall && h < 240) {
      // a phone held sideways: all four beside each other
      const low = h - 52,
        small = (low * W) / H,
        zoom = small / W,
        each = Math.max(132, small + 18),
        wide = Math.min((h - 6) * ratio, w - 2 * each - 150),
        pw = wide + 6,
        rail = Math.min(200, w - pw - 2 * each - 44),
        left = -(pw + 2 * each + 44 + rail) / 2,
        at = (x, y) => [P[0] + x / zoom, P[1] + y / zoom],
        [x, y] = at(left + pw / 2, 0),
        [a, ry] = at(left + pw + 2 * each + 44, low / 2 - h / 2);
      return { zoom, under: true, photo: { x, y, w: pw / zoom, h: (wide / ratio + 6) / zoom, pw: wide / pw, ph: wide / ratio / (wide / ratio + 6) }, prints: [0, 1].map((k) => at(left + pw + 24 + k * each + small / 2, (low - h) / 2)), size: 16 / zoom, big: 19 / zoom, less: 13 / zoom, rail: { a, b: a + rail / zoom, y: ry, d: 28 / zoom, thin: 2.4 / zoom } };
    }
    const foot = tall ? 62 : 78, // the handle and its words
      high = h - foot,
      small = tall ? Math.min(0.4 * w, 0.25 * high * (W / H)) : Math.min(0.21 * w, ((high - 34) / 2) * (W / H), 290),
      zoom = small / W,
      low = (small * H) / W,
      gap = tall ? 20 : 52,
      text = tall ? 0 : 190,
      room = tall ? [w, high - low - 58 - gap] : [w - small - text - gap - 18, high],
      rim = 0.04 * Math.min(...room),
      wide = Math.min(room[0] - rim, (room[1] - rim) * ratio),
      pw = wide + rim,
      ph = wide / ratio + rim,
      all = tall ? w : pw + gap + small + 18 + text,
      left = -all / 2,
      top = -h / 2,
      row = Math.min((high - low) / 2, 0.62 * low + 12),
      at = (x, y) => [P[0] + x / zoom, P[1] + y / zoom],
      px = tall ? 0 : left + pw / 2,
      [x, y] = at(px, top + (tall ? room[1] / 2 : high / 2)),
      half = tall ? 0.42 * w : Math.max(pw, 420) / 2,
      [a, ry] = at(tall ? -half : left, top + high + (tall ? 22 : 34)),
      prints = [-1, 1].map((k) => (tall ? at((k * (w - small)) / 2, top + room[1] + gap + low / 2) : at(left + pw + gap + small / 2, top + high / 2 + k * row)));
    return { zoom, under: tall, photo: { x, y, w: pw / zoom, h: ph / zoom, pw: wide / pw, ph: wide / ratio / ph }, prints, size: turn.two / zoom, big: (tall ? 21 : 27) / zoom, less: turn.less / zoom, rail: { a, b: a + (2 * half) / zoom, y: ry, d: (tall ? 30 : 28) / zoom, thin: 2.4 / zoom } };
  }
  /** The three as they lie: what each card needs, without how it moves. */
  three() {
    const { hand, on } = this,
      { photo, prints } = this.desk(),
      [pw, ph] = on.fit,
      [vx, vy, vw, vh] = box(hand),
      pic = { front: on.id < 0 ? -1 : picture(0, on.id), back: -1, ...this.big?.[this.name()] },
      flat = { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, wash: 0, alpha: 1, shade: 1, edge: 1, red: 0 };
    return [
      { ...flat, ...pic, ...photo, spin: 0.004, ink: 1, rough: 0, film: 0, vx, vy, vw, vh, cut: 0.6, frame: 1 },
      ...prints.map(([x, y], k) => {
        const p = hand.shown[k],
          off = Math.abs(p - this.goal(k));
        return { ...flat, ...pic, x, y, w: W, h: H, pw, ph, spin: k ? -0.013 : 0.011, ...(k ? { vx, vy, vw, vh, cut: 1 } : { vx: 0, vy: 0, vw: 1, vh: 1, cut: 0 }), frame: k, ink: p, red: 1, rough: Math.min(1, 3 * off), own: 3 + 2 * k, film: 1 };
      }),
    ];
  }
  /** Under which name the large photo is kept. */
  name({ id } = this.on) {
    return id < 0 ? 'mine' : id === this.hero ? 'hero' : 'pick' + id;
  }
  /** How sure the AI is of the whole photo (0) and of the part in the frame (1), after as many looks as the handle says. */
  goal(k) {
    const { on, hand } = this,
      { s, row, col } = hand.now,
      g = on.grids[Math.min(Math.round(hand.at), on.grids.length - 1)];
    return g ? g[k ? viewAt(s, row, col) : 0] / 255 : 0;
  }
  get looks() {
    return TOLD[Math.round(this.hand.at)];
  }
  desktop(there) {
    const { cards, hand } = this;
    if (!there && !this.busy) return;
    this.busy = there;
    const three = there ? this.three() : [];
    for (let k = 0; k < 3; k++) {
      if (!there) {
        cards.set(DESK + k, { alpha: 0 });
        cards.set(DESK + 3 + k, { alpha: 0 });
        continue;
      }
      // the new ones are put down one after the other, when the hand has drawn the old ones away
      const o = three[k],
        put = hand.put?.[k];
      if (put && hand.time < put.start + put.move.T) {
        const m = put.move.at(hand.time - put.start);
        Object.assign(o, m, { x: o.x + m.x, y: o.y + m.y, spin: o.spin + m.spin });
        if (hand.time < put.start - put.move.ahead(put.far)) o.alpha = 0;
      }
      cards.set(DESK + k, o);
      const old = hand.old?.[k],
        go = old && drawn([[-30, 0, 24][k], hand.way], AWAY - 0.03 * k, [0.05, -0.04, 0.07][k]).at(hand.time - 0.03 * k);
      cards.set(DESK + 3 + k, go && hand.time < AWAY ? { ...old, x: old.x + go.x, y: old.y + go.y, spin: old.spin + go.spin } : { alpha: 0 });
    }
  }
  /** How far the words are there: all has come to rest. */
  get ready() {
    return Math.min(word(this.since, THERE), this.hand.put ? word(this.hand.time, this.stay) : 1);
  }
  /** When everything has been put down. */
  get stay() {
    return this.hand.put ? Math.max(...this.hand.put.map((p) => p.start + p.move.T)) : -1;
  }
  /** Three others come: `change` says which. The ones that lie there are drawn away to the edge of the table, the new ones put down from there. */
  exchange(change) {
    const old = this.three(),
      { hand } = this;
    change();
    const { photo, zoom } = this.desk(),
      far = this.H / 2 / zoom + photo.h / 2;
    takes ??= [
      letGo({ w: 210, h: 150, z: 30, lean: [0.05, 0.075], v: [40, -520, -120], whirl: [0.3, 0.2, 0.12], slows: 5200 }),
      letGo({ w: W, h: H, z: 26, lean: [-0.09, 0.07], v: [-60, -430, -100], whirl: [-0.6, 0.4, -0.3], slows: 5200 }),
      letGo({ w: W, h: H, z: 30, lean: [0.12, 0.04], v: [70, -380, -80], whirl: [0.5, -0.5, 0.4], slows: 5200 }),
    ];
    let start = AWAY - 0.08;
    const put = takes.map((move, k) => ({ move, far, start: (start = Math.max(start + 0.16, AWAY - 0.06 + move.ahead(far) + 0.17 * k)) }));
    Object.assign(hand, { old, put, way: far, time: 0, shown: [this.goal(0), this.goal(1)] });
  }
  /** A photo is there and will be learned. id: which of ours it is, or -1; front: its picture; shape: width by height. */
  bring({ id, shape }) {
    this.exchange(() => {
      this.on = { id, shape, fit: fits(shape), at: -1, grids: [] };
      this.let();
    });
  }
  /** What learn.mjs tells. */
  hear(now) {
    this.on.grids.push(now.grid);
  }
  get learning() {
    return this.on.at < LAST;
  }
  let() {
    const done = !this.learning;
    Object.assign(this.hand, { z: SIZES[done ? 3 : 4], x: 0.5, y: 0.5, now: { s: done ? 3 : 4, row: 4, col: 4 }, held: null, fly: null, v: { x: 0, y: 0, z: 0 }, at: done ? LAST : 0, old: null, put: null, time: 0 });
    this.touched = false;
    this.hand.shown = [this.goal(0), this.goal(1)];
  }
  /** The frame is at z, x, y. */
  place(o) {
    this.sorry = '';
    const h = this.hand,
      now = nearest(Object.assign(h, o));
    if (now.s === h.now.s && now.row === h.now.row && now.col === h.now.col) return;
    Object.assign(h, { now });
    this.touched = true;
  }
  /** It learns at a pace that can be watched (never ahead of what was really told), and the handle goes along. */
  lesson(dt) {
    const { on, hand } = this;
    if (!this.learning) return false;
    const heard = on.grids.length - 1;
    if (heard <= on.at) return false; // whoever teaches wakes the page
    on.at = Math.min(heard, Math.max(0, on.at) + (dt * LAST) / WATCH);
    hand.at = on.at;
    if (on.at === LAST) this.told?.();
    return true;
  }
  /** Moves on what was set going; true while something moves. */
  tick(dt, t) {
    const h = this.hand;
    this.stood += dt;
    if (this.slide_ && !this.pull) {
      // let go halfway, the handle goes to the nearer end: only there was it measured
      const to = +(this.u > 0.45);
      this.u = Math.abs(to - this.u) < 0.004 ? to : mix(this.u, to, 1 - Math.exp(-dt * 7));
      this.slide_ = this.u !== to;
      this.stood = 0;
      return true;
    }
    if (t < END) {
      if (this.touched || h.put || this.on !== this.first) {
        this.on = this.first;
        this.let();
      }
      return false;
    }
    let live = false;
    if (h.put && h.time < this.stay + 0.3) {
      h.time += dt;
      live = true;
    } else live = this.lesson(dt);
    // the prints follow what the AI says
    for (const k of [0, 1]) {
      const to = this.goal(k);
      if (h.shown[k] === to) continue;
      h.shown[k] = Math.abs(to - h.shown[k]) < 0.002 ? to : mix(h.shown[k], to, 1 - Math.exp(-dt * 9));
      live = true;
    }
    if (!this.learning && h.held?.grip !== 'rail' && h.at !== Math.round(h.at)) {
      const to = Math.round(h.at);
      h.at = Math.abs(to - h.at) < 0.01 ? to : mix(h.at, to, 1 - Math.exp(-dt * 14));
      live = true;
    }
    if (h.held) return live;
    // let go, the frame keeps its speed and is stopped by friction on a measured place; a small rest is drawn there as by a spring
    const { s, row, col } = h.now,
      to = { z: SIZES[s], x: s ? col / (SIDE - 1) : h.x, y: s ? row / (SIDE - 1) : h.y };
    if (h.fly) {
      h.fly.t += dt;
      this.place({ x: h.fly.x.at(h.fly.t), y: h.fly.y.at(h.fly.t) });
      if (h.fly.t >= Math.max(h.fly.x.T, h.fly.y.T)) h.fly = null;
      return true;
    }
    for (const key of ['z', 'x', 'y']) {
      if (h[key] === to[key] && !h.v[key]) continue;
      [h[key], h.v[key]] = spring([h[key], h.v[key]], to[key], dt);
      live = true;
    }
    return live;
  }
  /** Where a point of the screen lies on the large photo: 0 to 1 across it. */
  spot_(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      p = this.desk().photo,
      u = (x - p.x) / (p.w * p.pw) + 0.5,
      v = (y - p.y) / (p.h * p.ph) + 0.5;
    return Math.abs(u - 0.5) < 0.56 && Math.abs(v - 0.5) < 0.56 ? [u, v] : null;
  }
  /** Which part of the frame is under the pointer: [1 or -1, 1 or -1] for a corner, 'all' for its inside, or null. */
  grip(e, lens) {
    const at = this.spot_(e, lens);
    if (!at) return null;
    const [x, y, w] = box(this.hand),
      p = this.desk().photo,
      one = lens.see(p.x, p.y)[2],
      size = p.w * p.pw * one, // of the photo on the screen
      high = p.h * p.ph * one,
      near = e.pointerType === 'touch' ? 34 : 22;
    for (const a of [-1, 1])
      for (const b_ of [-1, 1]) if (Math.hypot((at[0] - x - (a > 0 ? w : 0)) * size, (at[1] - y - (b_ > 0 ? w : 0)) * high) < near) return [a, b_];
    return 'all';
  }
  /** The hand can take hold: all lies still. */
  free_(t) {
    return t >= END && !this.learning && this.ready > 0;
  }
  /** Is the pointer on the handle of this rail, which is pulled so far? */
  knob(e, lens, { a, b, y }, u) {
    const [x, v] = lens.see(mix(a, b, u), y);
    return Math.hypot(x - e.clientX, v - e.clientY) < (e.pointerType === 'touch' ? 30 : 24);
  }
  hover(e, lens, t) {
    if (this.trying_) return this.knob(e, lens, this.rail, this.u) ? 'ew-resize' : '';
    if (!this.free_(t)) return '';
    if (this.knob(e, lens, this.desk().rail, this.hand.at / LAST)) return 'ew-resize';
    const g = this.grip(e, lens);
    return g === 'all' ? 'grab' : g ? (g[0] === g[1] ? 'nwse-resize' : 'nesw-resize') : '';
  }
  down(e, lens, t) {
    if (this.trying_) {
      if (!this.knob(e, lens, this.rail, this.u)) return false;
      // the sheets move under the hand: what counts is how far the hand has gone
      this.pull = { x: e.clientX, u: this.u, long: (this.rail.b - this.rail.a) * this.z };
      this.pulled_ = this.slide_ = true;
      return true;
    }
    if (!this.free_(t)) return false;
    const h = this.hand;
    if (this.knob(e, lens, this.desk().rail, h.at / LAST)) {
      h.held = { grip: 'rail' };
      return true;
    }
    const g = this.grip(e, lens);
    if (!g) return false;
    Object.assign(h, { held: { grip: g, at: this.spot_(e, lens), box: box(h), way: [[e.timeStamp, h.x, h.y]] }, fly: null, v: { x: 0, y: 0, z: 0 } });
    return true;
  }
  move(e, lens) {
    if (this.pull) {
      this.u = clamp(this.pull.u + (e.clientX - this.pull.x) / this.pull.long);
      this.stood = 0;
      return;
    }
    const { hand } = this;
    if (!hand.held) return;
    if (hand.held.grip === 'rail') {
      const { a, b } = this.desk().rail,
        was = Math.round(hand.at);
      hand.at = LAST * clamp((lens.touch(e.clientX, e.clientY)[0] - a) / (b - a));
      if (Math.round(hand.at) !== was) this.touched = true;
      return;
    }
    // the frame goes with the finger, and never leaves the photo
    const p = this.desk().photo,
      { grip, at, box: [x, y, w], way } = hand.held,
      [px, py] = lens.touch(e.clientX, e.clientY),
      dx = (px - p.x) / (p.w * p.pw) + 0.5 - at[0],
      dy = (py - p.y) / (p.h * p.ph) + 0.5 - at[1];
    if (grip === 'all') {
      const room = 1 - w;
      this.place(room > 0.001 ? { x: clamp((x + dx) / room), y: clamp((y + dy) / room) } : {});
      way.push([e.timeStamp, hand.x, hand.y]);
      return;
    }
    // a corner is pulled; the one across from it stays
    const [a, b_] = grip,
      X = a > 0 ? x : x + w,
      Y = b_ > 0 ? y : y + w,
      z = clamp(w + (a * dx + b_ * dy) / 2, SIZES.at(-1), Math.min(a > 0 ? 1 - X : X, b_ > 0 ? 1 - Y : Y)),
      room = 1 - z;
    this.place({ z, x: room > 0.001 ? clamp((a > 0 ? X : X - z) / room) : 0.5, y: room > 0.001 ? clamp((b_ > 0 ? Y : Y - z) / room) : 0.5 });
  }
  up(e) {
    if (this.pull) return (this.pull = null);
    const h = this.hand;
    if (!h.held) return;
    const { grip, way } = h.held;
    h.held = null;
    // how fast it was in the last tenth of a second
    if (grip === 'all' && e?.timeStamp && h.now.s) {
      const old = way.find(([t]) => e.timeStamp - t < 100),
        dt = old ? (e.timeStamp - old[0]) / 1000 : 0,
        v = dt > 0.012 ? [(h.x - old[1]) / dt, (h.y - old[2]) / dt] : [0, 0],
        all = Math.hypot(...v),
        room = 1 - SIZES[h.now.s];
      // the less room there is, the larger a step of x: friction is the same on the photo
      if (all * room > 0.05) {
        const go = (x, s) => coast({ x, v: s, stop: (2.2 / room) * (Math.abs(s) / all), a: 0, b: 1, near: (q) => Math.round(q * (SIDE - 1)) / (SIDE - 1) });
        h.fly = { t: 0, x: go(h.x, v[0]), y: go(h.y, v[1]) };
        for (const k of ['x', 'y']) if (h.fly[k].back) h.fly[k] = { T: 0, at: () => h[k] };
      }
    }
    this.told?.();
  }
  /** After the try: the hand of the film goes on from where the visitor left the handle. */
  drop() {
    this.u0 = this.u;
    this.u = this.stood = 0;
    this.pull = null;
    this.pulled_ = this.slide_ = false;
  }
  tap(e, lens, t) {
    return t >= END;
  }
  key(e, t) {
    const by = { ArrowLeft: [0, 0, -1], ArrowRight: [0, 0, 1], ArrowUp: [0, -1, 0], ArrowDown: [0, 1, 0], '-': [1, 0, 0], '+': [-1, 0, 0], '=': [-1, 0, 0] }[e.key];
    if (this.trying_ && by?.[2]) {
      this.u = clamp(this.u + 0.5 * by[2]);
      this.pulled_ = this.slide_ = true;
      return true;
    }
    if (!this.free_(t) || e.target.id !== 'f-turn') return false;
    const h = this.hand,
      { s, row, col } = h.now,
      more = { p: 1, P: 1, o: -1, O: -1 }[e.key];
    if (more) {
      h.at = clamp(Math.round(h.at) + more, 0, LAST);
      this.touched = true;
    } else if (by) {
      // the arrows move the frame by one measured place, plus and minus change its size
      const k = clamp(s + by[0], 0, SIZES.length - 1);
      h.fly = null;
      this.place({ z: SIZES[k], x: clamp((col + by[2]) / (SIDE - 1)), y: clamp((row + by[1]) / (SIDE - 1)) });
    } else return false;
    this.told?.();
    return true;
  }
  /** What the large photo is called. */
  get called() {
    return this.on.id < 0 ? 'Your photo' : this.D.names[this.D.lab[this.on.id]];
  }
  /** The sentence for the hand: what to do, then what happened. */
  means() {
    if (this.sorry) return this.sorry;
    if (this.learning) return 'A small AI now learns this photo.<br>Watch how the red goes.';
    if (!this.touched) return 'Move the frame. The redder a view,<br>the more it can teach.';
    const [whole, view] = [this.goal(0), this.goal(1)];
    if (!this.looks) return 'It has never seen this photo.<br>Every view teaches it.';
    if (whole < HEART) return 'The photo itself still teaches.<br>No new view is needed yet.';
    if (view >= HEART) return 'This view is known by heart.<br>It teaches almost nothing.';
    return view >= 0.5 ? 'The AI half knows this view.<br>It still teaches a little.' : 'The AI is not sure of this view.<br>So it teaches again.';
  }
  /** What lies there, in words. */
  tell() {
    const { now } = this.hand;
    if (this.sorry || this.learning) return plain(this.means());
    return `${plain(this.means())} ${this.called}, practised ${this.looks} times. The whole photo: ${percent(this.goal(0))} sure. ${now.s ? `The frame, ${Math.round(100 * SIZES[now.s])}% of the photo, column ${now.col + 1} and row ${now.row + 1} of 9` : 'The frame, the whole photo'}: ${percent(this.goal(1))} sure.`;
  }
  /** Beside each print: what it is, and how sure the AI is of it; under the handle: how often the photo was practised. */
  labels() {
    const { prints, size, big, rail, zoom, under } = this.desk(),
      alpha = this.ready,
      n = this.looks,
      s = `practised ${n} times`,
      x = clamp(mix(rail.a, rail.b, this.hand.at / LAST), rail.a + 78 / zoom, rail.b - 78 / zoom);
    return [
      ...prints.flatMap(([x, y], k) => {
        const left = x + (under ? -W / 2 : W / 2 + 18 / zoom),
          top = under ? y + H / 2 + 1.25 * size : y - 0.1 * size;
        return [{ s: k ? 'Your view' : 'The photo', x: left, y: top, size, alpha }, { s: `${percent(this.goal(k))} sure`, x: left, y: top + 1.15 * big, size: big, alpha }];
      }),
      { s, x, y: rail.y + (under ? 34 : 36) / zoom, size, align: 0.5, alpha, colour: 'blue' },
    ];
  }
  /** The card of the home sheet turns into this one. */
  get door() {
    const [x, y] = this.spot(0, N - 1, this.D.gap[0]);
    return { x, y, w: W };
  }
}
let takes, puts; // how prints are put down
