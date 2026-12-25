/* The film of the deliveries, on the table of its model (town-city.mjs): Boston in 795 six-sided blocks, the van, its flag, the marble.
 * THE ONE PICTURE: two areas that one has just seen from near, one of homes and one of the busy city, go back to their places; and from them all other blocks take
 * their colour and rise, those that look like the first a little, those like the second much. The map alone did that.
 * What leads there: the block of homes is lifted out and becomes a board with its streets, houses and parking places; there the van parks at the door. On the board
 * of the busy city it finds no place. Nobody can try all areas: the town lies flat and blank, and the van knows only where it has been.
 * Real: the streets, the kinds, the shares of long stops, their means, 55 in 100. Drawn: what stands on the boards (city-ways.mjs), which areas are kept back from
 * the computer, and what it says of them. A pure function of time; what the hand has moved is added and goes away. */
import { clamp, glide, mix } from './town-film.mjs';
import { BEGIN, beside, examples, HERO, HOME, LEGS, PATHS, PLACE, signs, ways } from './city-ways.mjs';
import { trip } from './van.mjs';
import { CityTown } from './town-city.mjs';
import { driver, stands, ways_ } from './town-city-toys.mjs';
import { dropped, EACH, goes, linear, rnd, tube, WOODS } from './town-pieces.mjs';

const b = (n) => `<b>${n}</b>`,
  HALF = 0.3336, // half of a block in the town,
  WIDE = 7.16, // and of a board: one unit of the map is one of the table
  THICK = 0.45,
  START = 666,
  TESTS = [640, 588, 466, 582, 605], // what the film's own van tries
  BLANK = linear('#fbf3e0'),
  KINDS = ['#e1412b', '#4d7be6'].map(linear), // city, homes
  EXPLAINED = 55, // in 100 of the differences between the areas
  TALL = 6; // the column that shows it
const [ONE, HOMES, CITY, FLAT, TRY, KNOW, BUSY, STREETS, IDEA, LEARN, TEST, LAST] = Array.from({ length: 12 }, (_, k) => k);
const SAID = [
  { go: 3.2, part: 'What it does', say: `A delivery van has ${b(100)} parcels for today.<br>Will the day be long enough?` },
  { go: 3.2, say: 'Among quiet homes, it parks at the door.<br>This stop takes one minute.' },
  { go: 4.6, part: 'The problem', say: 'In the busy city, no parking is free: over<br>four minutes. Could a map warn us?' },
  { go: 1.8, part: 'Try it', wait: true },
  { go: 0 },
  { go: 1.5, say: `Each try shows one small area.<br>Boston has ${b(795)}: too many to try.` },
  { go: 1.7, part: 'Why', say: `Look again: many tall houses,<br>and only ${b('three')} parking places.` },
  { go: 1, say: 'Such streets often have long stops,<br>and a free map shows them.' },
  { go: 2.8, part: 'The idea', say: 'So the map alone sorts Boston into two kinds:<br>quiet homes and busy city.' },
  { go: 1.6, say: 'A computer learned from planned times where<br>stops take long, and guessed it elsewhere.' },
  { go: 1.7, part: 'The test', say: 'In areas it had never seen, the map<br>explained more than half of the differences.' },
  { go: 1.3, say: 'So we can often expect slow areas,<br>and plan fewer parcels there.' },
];

export class CityFilm extends CityTown {
  /** boston, lists: as for the model */
  constructor(boston, lists) {
    super(boston, lists, SAID);
    this.examples = examples(lists);
    this.signs = signs(lists);
    this.trips = ways.map((w, k) => trip(w, [[0, LEGS[k]]], { size: 0.62 }));
    this.gone = new Float32Array(this.n); // so far the hand has every block from where the film has it,
    this.off = 0; // and the marble,
    this.away = [0, 0, 0]; // and the van
    this.was = 'open';
    this.mine = [START];
    // which areas the computer has not learned from: one in five
    this.kept = Array.from({ length: this.n }, (_, i) => rnd(i, 71) < 0.2 && i !== START);
    // what it says of them: so near to the truth that a little more than half of the difference is explained
    this.guess = boston.p.map((p, i) => clamp(mix(this.mean[boston.k[i]], p, 0.6)));
  }

  /* ---------- places ---------- */
  open(canvas) {
    super.open(canvas);
    const t = this.town;
    this.boards = [HOME, HERO].map((i, k) => {
      const list = this.lists[i],
        { groups, lots } = stands(k, this.examples[k], list, ((o) => [o.x, o.y])(beside(k, PLACE[k], 0)));
      return {
        groups: groups.map((g) => t.mesh(g)), lots: t.mesh(lots),
        streets: t.mesh(ways_(list, (kind) => linear(kind > 3 ? '#8ea3ea' : '#b3c2f3'))),
        lit: t.mesh(ways_(list, () => linear(k ? '#e1412b' : '#4d7be6'))),
        feet: t.mesh(this.feet(k)),
      }; // prettier-ignore
    });
    this.man = t.mesh(driver());
    const n = 101; // the parcels, and the one that the driver carries
    this.load = t.blocks({
      at: new Float32Array(Array.from({ length: n }, (_, i) => [0, 0, 0.08 * (rnd(i, 81) - 0.5), 0.25]).flat()),
      size: new Float32Array(Array.from({ length: n }, () => [0.068, 0.05, 0.08, 0.08]).flat()),
      look: new Float32Array(Array.from({ length: n }, (_, i) => [...linear(['#cf9c66', '#d8a873', '#c4905a'][i % 3]), 0]).flat()),
      near: n,
    });
    this.times = [t.stand(1.75, 1.15, [0.66, 0.3]), t.stand(1.95, 1.3, [0.74, 0.34])];
    this.seen_ = [t.stand(3, 1.45, [0.62, 0.42]), t.stand(3, 1.45, [0.62, 0.42])];
    this.shows_ = t.stand(4.2, 1.9, [0.74, 0.46]);
  }
  /** The way from the van to the door, as blue dots. */
  feet(k) {
    const o = [],
      way = PATHS[k];
    for (let s = 0.12; s < way.long; s += 0.17) {
      const [x, y] = way.at(s);
      tube(o, [[x, -y, 0.03, 0.045], [x, -y, 0.034, 0]], linear('#1f3fb4'), 0.4, 10); // prettier-ignore
    }
    return o;
  }
  /** Where a point of the map of board k lies on the table, when the board lies there. */
  on_(k, x, y) {
    const [X, Y] = this.sites[k];
    return [X + x, Y - y];
  }
  lay(w, h, tall) {
    const was = this.tall;
    super.lay(w, h, tall);
    if (was !== tall) {
      this.sites = tall ? [[0, -42], [0, -61]] : [[-9.2, -30], [9.2, -30]]; // prettier-ignore
      this.column = tall ? [7.9, -21.2] : [18.4, -10.6];
    }
    this.shots = this.cameras(w, h);
  }
  cameras(w, h) {
    const { set, tall } = this,
      low = !tall && h < 700,
      wide = (tall ? 1 : Math.max(1, (1.62 * h) / w)) * (low ? 1.18 : 1),
      t = (a, c) => (tall ? c : a),
      model = { ...set.cam, blur: 0.1, foot: t(0.09, 0.12), roof: t(0.12, 0.16), away: set.away, box: this.boxOf() },
      board = (k, [x, y], far, yaw, pitch, up, more) => {
        const [X, Y] = this.on_(k, x, y),
          [a, c] = this.sites[k];
        return { at: [X, Y, 0.8], far: far * wide, yaw, pitch, lens: 24, shift: [0, up + (low ? 0.05 : 0.02)], blur: 0.12, foot: t(low ? 0.4 : 0.36, 0.4), roof: t(0.1, 0.12), away: [a, c + 1, t(17, 15), t(19, 17)], box: [a - 16, a + 14, c - 13, c + 15, 4.5], ...more };
      },
      van = ((o) => [o.x, o.y])(beside(0, BEGIN[0], -0.45)),
      last = { ...model, foot: t(low ? 0.36 : 0.3, 0.36), shift: [0, set.cam.shift[1] + t(low ? 0.17 : 0.12, 0.085)], far: set.cam.far * t(low ? 1.24 : 1.08, 1.05) },
      both = t({ at: [0, this.sites[0][1], 0.5], far: 51 * wide, yaw: 6, pitch: 38, lens: 24, shift: [0, 0.12], blur: 0.1, foot: 0.32, roof: 0.1, away: [0, this.sites[0][1] + 1, 24, 15], box: [-24, 22, this.sites[0][1] - 13, this.sites[0][1] + 15, 4.5] }, board(1, [0, 0], 78, -8, 44, 0.08)),
      col = this.column;
    return [
      model,
      board(0, van, t(13, 19), t(20, 16), t(33, 36), t(0.12, 0.1), { blur: 0.16 }),
      board(0, [1.6, 1.2], t(25, 41), t(15, 12), t(40, 42), t(0.15, 0.12)),
      board(1, [-0.4, 1.2], t(33, 48), t(12, 10), t(42, 46), t(0.15, 0.12)),
      last,
      last,
      last,
      board(1, [t(-2, 0), 0.8], t(40, 76), t(-10, -10), t(41, 44), t(0.12, 0.08)),
      both,
      last,
      last,
      { ...last, at: t([col[0] - 5.4, col[1] + 1.2, 1.6], [col[0] - 3.4, col[1] + 6, 1]), far: t(42, 78) * wide, yaw: t(9, 7), pitch: t(30, 38), away: t([5, -3, 30, 23], [0, -8, 18, 28]) },
      last,
    ];
  }
  boxOf() {
    const [w, d] = this.tall ? [13.5, 18] : [18, 13.5];
    return [-w - 4, w + 3, this.tall ? -22 : -d - 1, d + 4, 4.9];
  }
  camera(t) {
    const { shots } = this;
    let k = 0;
    while (k < this.moves.length - 1 && t >= this.moves[k + 1][0]) k++;
    const [p, q] = this.goesFrom(k),
      e = this.part(t, k, p, q),
      [a, z] = [shots[k], shots[k + 1]],
      cam = { lens: 24 };
    for (const n of ['yaw', 'pitch', 'blur', 'foot', 'roof']) cam[n] = mix(a[n], z[n], e);
    cam.far = a.far * (z.far / a.far) ** e;
    for (const n of ['at', 'shift', 'away', 'box']) cam[n] = a[n].map((v, i) => mix(v, z[n][i], e));
    return cam;
  }
  /** In which part of movement k the camera goes. */
  goesFrom(k) {
    return { [ONE]: [0.12, 0.82], [HOMES]: [0.2, 0.62], [CITY]: [0, 0.4], [BUSY]: [0, 0.6], [STREETS]: [0, 0.7], [IDEA]: [0.08, 0.6], [TEST]: [0, 0.6], [LAST]: [0, 0.7] }[k] ?? [0, 1];
  }

  /* ---------- the moments ---------- */
  /** How far area k (0 homes, 1 city) is on its way from the town to its place as a board, before the film turns back. */
  grown(k, t) {
    return (k ? this.plain(t, CITY, 0, 0.38) : this.plain(t, ONE, 0.16, 0.66)) * (1 - this.plain(t, IDEA, 0.1, 0.44));
  }
  /** How high (0 to 1) block i is at time t, how much colour it has, and how much of it is known. */
  high(i, t) {
    const { p, k } = this.B,
      m = this.mean[k[i]],
      { kept, guess } = this,
      flat = this.plain(t, FLAT, 0.08, 0.7);
    if (t < this.moves[FLAT][0]) return p[i];
    if (t < this.moves[IDEA][0]) {
      const q = i === START ? this.plain(t, FLAT, 0.78, 1) : TESTS.slice(0, 3).includes(i) ? this.plain(t, KNOW, 0.26 * TESTS.indexOf(i) + 0.24, 0.26 * TESTS.indexOf(i) + 0.44) : 0;
      return q > 0 ? p[i] * dropped(clamp(q)) : goes(i, p[i], 0, flat);
    }
    const from = i === START || TESTS.slice(0, 3).includes(i) ? p[i] : 0;
    if (t < this.moves[LEARN][0]) return goes(i, from, m, this.wave(i, t));
    if (t < this.moves[LAST][0]) return kept[i] ? goes(i, m, guess[i], this.plain(t, LEARN, 0.62, 1)) : goes(i, m, p[i], this.plain(t, LEARN, 0.05, 0.66));
    return goes(i, kept[i] ? guess[i] : p[i], m, this.plain(t, LAST, 0, 0.75));
  }
  paint(i, t) {
    if (t < this.moves[IDEA][0]) return 1 - clamp(this.plain(t, FLAT, 0.05, 0.5) * 1.6 - 0.6 * rnd(i, 73));
    if (t < this.moves[LEARN][0]) return clamp(3 * this.wave(i, t));
    if (!this.kept[i]) return 1;
    return 1 - clamp(4 * this.plain(t, LEARN, 0, 0.4)) * (1 - clamp(4 * this.plain(t, LEARN, 0.62, 1) - 2 * rnd(i, 75)));
  }
  /** The kinds spread from the two areas that one has seen: the near ones first. */
  wave(i, t) {
    const far = Math.min(...[HOME, HERO].map((j) => Math.hypot(this.spots[i][0] - this.spots[j][0], this.spots[i][1] - this.spots[j][1])));
    return clamp((this.plain(t, IDEA, 0.42, 1) - 0.42 * Math.min(1, far / 17)) / 0.58);
  }
  /** Where the van is: { x, y, z, turn }, and how far its flag and pole are up in the air. */
  where(t) {
    const { spots } = this,
      top = (i, t) => this.tall_(i, t),
      over = (a, z, u, up) => [0, 1, 2].map((j) => mix(a[j], z[j], j === 2 ? glide(u, 0, 1) : glide(u, 0, 1)) + (j === 2 ? up * Math.sin(Math.PI * u) : 0)), // prettier-ignore
      own = this.tall ? 0.45 : 0.35,
      a = (k, s) => ((o) => ({ at: [...this.on_(k, o.x, o.y), THICK + 0.012], turn: -o.way }))(this.trips[k].at(s));
    const p = (...x) => this.plain(t, ...x);
    if (t < this.moves[HOMES][0]) {
      // onto the block of homes, and with it to the front
      const hop = p(ONE, 0, 0.18),
        z = a(0, 0),
        [x, y] = spots[START],
        c = this.block(0, t),
        g = glide(this.grown(0, t), 0.1, 1),
        rides = [mix(c.at[0], z.at[0], g), mix(c.at[1], z.at[1], g), c.at[2] + c.high + 0.01];
      return { at: hop < 1 ? over([x, y, top(START, t)], rides, hop, 1.6) : rides, turn: mix(own, z.turn, g), flag: hop * 3 };
    }
    if (t < this.moves[CITY][0]) return { ...a(0, clamp((p(HOMES, 0.42, 0.66) * LEGS[0].T))), flag: 9 }; // prettier-ignore
    if (p(CITY, 0.44) <= 0) return { ...this.leaves(a(0, 9), a(1, 0), p(CITY, 0.24, 0.44), 5), flag: 9 };
    if (t < this.moves[FLAT][0]) return { ...a(1, p(CITY, 0.44, 0.72) * LEGS[1].T), flag: 9 };
    const stop = (i, t) => ({ at: [...spots[i], top(i, t)], turn: own });
    if (t < this.moves[KNOW][0]) return { ...this.leaves(a(1, 9), stop(START, t), p(FLAT, 0.35, 0.75), 6), flag: 3 * (1 - p(FLAT, 0.8, 1)) }; // prettier-ignore
    const list = [START, ...TESTS.slice(0, 3)],
      n = clamp(p(KNOW, 0, 0.78) * 3, 0, 2.999),
      k = Math.floor(n),
      u = p(KNOW, 0.78) > 0 ? 1 : clamp((n - k) / 0.75);
    if (t < this.moves[LAST][0]) return { ...this.leaves(stop(list[k], t), stop(list[k + 1], t), u, 1.2), flag: 0, on: u < 1 ? list[k] : list[k + 1] };
    const v = p(LAST, 0.3, 0.75);
    return { ...this.leaves(stop(list[3], t), stop(HERO, t), v, 2), flag: 0, on: v < 1 ? list[3] : HERO };
  }
  leaves(a, z, u, up) {
    const e = glide(u, 0, 1),
      by = Math.atan2(Math.sin(z.turn - a.turn), Math.cos(z.turn - a.turn));
    return { at: a.at.map((v, j) => mix(v, z.at[j], e) + (j === 2 ? up * Math.sin(Math.PI * e) : 0)), turn: a.turn + by * e };
  }
  tall_(i, t) {
    if (t === undefined || this.mode !== 'film') return super.tall_(i);
    return 0.1 + 3.3 * Math.max(0, this.high(i, t) + this.gone[i]);
  }
  /** Area k on its way: { at: [x, y, z], high, half, turn, big } */
  block(k, t) {
    const i = [HOME, HERO][k],
      u = this.grown(k, t),
      e = glide(u, 0.14, 1),
      [x, y] = this.spots[i],
      [X, Y] = this.sites[k],
      a = this.turn + Math.PI / 2;
    return {
      i, u, at: [mix(x, X, e), mix(y, Y, e), 3.2 * Math.sin(Math.PI * Math.min(1, u)) ** 0.8 * (u < 1 ? 1 : 0)],
      high: mix(this.tall_(i, t), THICK, e), half: HALF * (WIDE / HALF) ** e, turn: a + (Math.PI / 2 - a) * e, big: e,
    }; // prettier-ignore
  }
  now(t) {
    const p = (...a) => this.part(t, ...a),
      f = (...a) => this.plain(t, ...a);
    return {
      marble: clamp(1 - p(FLAT, 0.05, 0.7) + p(LEARN, 0.02, 0.6) - p(LAST, 0, 0.7) + this.off),
      stands: [f(ONE, 0.66, 1), f(CITY, 0.3, 0.6)], // the houses come
      gone: f(IDEA, 0, 0.16),
      load: f(HOMES, 0, 0.36),
      walk: [f(HOMES, 0.66, 0.94), f(CITY, 0.72, 0.95)],
      time: [f(HOMES, 0.9, 1), f(CITY, 0.9, 1)],
      hops: f(BUSY, 0.5, 1),
      seen: [f(BUSY, 0.62, 0.86), f(BUSY, 0.74, 1)],
      lit: f(STREETS, 0.45, 1),
      column: f(TEST, 0.35, 1) * (t < this.moves[LAST][0] ? 1 : 1 - f(LAST, 0, 0.3)),
    };
  }

  /* ---------- the picture ---------- */
  scene(t) {
    const { mode, town, set, B, tall } = this;
    if (mode === 'open') return super.scene();
    this.T = t = Math.min(t, this.length);
    const trying = mode === 'try',
      turn = mode === 'turn',
      cam = this.camera(t),
      now = this.now(t),
      blocks = [],
      meshes = [];
    if (turn) return { ...super.scene(), cam, edge: tall ? [0.03, cam.foot, 0.03, cam.roof] : [0.04, cam.foot, 0.04, cam.roof] }; // the model again, with room for the sentence
    const lifted = [0, 1].map((k) => this.block(k, t));
    // the town
    for (let i = 0; i < this.n; i++) {
      const k = B.k[i],
        o = i === HOME ? lifted[0] : i === HERO ? lifted[1] : null,
        c = this.paint(i, t),
        dip = 0.34 + 0.1 * rnd(i, 2),
        big = o && o.u > 0 ? o : null,
        lit = big ? now.lit : 0;
      const colour = BLANK.map((v, j) => mix(v, KINDS[k][j], big ? clamp(mix(c, 0, big.big) + lit) : c));
      const [x, y] = this.spots[i];
      town.pieces.set([...(big ? big.at : [x, y, this.up[i]]), big ? big.turn : this.turn + 0.03 * (rnd(i, 7) - 0.5) + Math.PI / 2, big ? big.half : HALF, big ? big.high : this.tall_(i, t), rnd(i, 9), i, ...colour, big ? 1 - clamp(4 * big.big) : 1, ...WOODS[Math.floor(rnd(i, 1) * WOODS.length)], big ? mix(dip, 0.16, big.big) : dip], EACH * i);
    }
    let n = this.n;
    set.kinds.forEach(([x, y], k) => town.pieces.set([x, y, 0, 0.1, HALF, 0.34, 0.3 + 0.3 * k, -1, ...KINDS[k], 0, ...WOODS[k], 0.24], EACH * n++));
    town.tops.grid[3] = Math.PI / 2;
    // what stands on the two boards: it falls from above, a handful at a time, and is lifted off again
    this.boards.forEach((o, k) => {
      const { u } = lifted[k];
      if (u <= 0) return;
      const [x, y] = this.sites[k],
        put = (shape, z) => meshes.push({ shape, at: [x, y, 0, THICK + z] }),
        flat = glide(u, 0.97, 1);
      if (u >= 1) {
        put(o.streets, -0.03 * (1 - flat));
        if (now.lit > 0) put(o.lit, 0.03 * now.lit - 0.026);
      }
      const come = now.stands[k],
        fall = (j, n) => 13 * (1 - dropped(clamp((come - (0.6 * j) / n) / 0.4))),
        off = (j) => 24 * clamp(now.gone * 1.4 - 0.08 * j) ** 2,
        n = o.groups.length + 1;
      if (come > 0 && now.gone < 1) {
        put(o.lots, fall(0, n) + off(0));
        o.groups.forEach((g, j) => {
          const hop = k ? clamp((now.hops - 0.12 * j) / 0.4) : 0;
          put(g, fall(j + 1, n) + off(j + 1) + 0.35 * Math.sin(Math.PI * hop));
        });
      }
      // the driver goes to the door and back, and leaves his way in dots
      const way = PATHS[k],
        w = now.walk[k],
        there = k ? 0.44 : 0.4,
        s = w < there ? glide(w, 0, there) : w < 1 - there ? 1 : 1 - glide(w, 1 - there, 1);
      if (w > 0 && now.gone <= 0) {
        if (w >= there) put(o.feet, 0);
        if (w < 1) {
          const [a, c] = way.at(s * way.long),
            [A, C] = way.at(Math.min(way.long, s * way.long + 0.12)),
            q = Math.atan2(-(C - c), A - a) + (w > 1 - there ? Math.PI : 0),
            [X, Y] = this.on_(k, a, c),
            z = THICK + 0.02 + 0.04 * Math.abs(Math.sin(s * way.long * 9));
          meshes.push({ shape: this.man, at: [X, Y, q, z] });
          this.held = w < there ? [X + 0.17 * Math.cos(q), Y + 0.17 * Math.sin(q), z + 0.14, 0] : null;
        } else this.held = null;
      } else if (k === 0 || lifted[0].u <= 0) this.held = null;
      if (now.time[k] > 0 && now.gone < 1) {
        const [a, c] = this.on_(k, ...((o) => [o.x, o.y])(beside(k, PLACE[k] + (k ? -2.3 : 1.5), k ? -1.3 : -1.25)));
        this.times[k].say(k ? ['4:22', 'minutes'] : ['1:03', 'minutes']);
        this.times[k].at(a, c, THICK + 5 * (1 - dropped(now.time[k])) + off(2), 0.12);
        blocks.push(this.times[k].block);
      }
    });
    // the 100 parcels go into the van
    const v = this.where(t),
      [vx, vy, vz] = v.at.map((q, j) => q + this.away[j]);
    if (t < this.moves[CITY][0] && now.stands[0] > 0.5) {
      const { lift } = this.load,
        heap = ((o) => this.on_(0, o.x, o.y))(beside(0, BEGIN[0] - 0.05, -1.05)),
        come = clamp((now.stands[0] - 0.5) / 0.5);
      for (let i = 0; i < 100; i++) {
        const u = clamp((now.load - (0.78 * (99 - i)) / 99) / 0.22),
          e = glide(u, 0, 1),
          x = heap[0] + ((i % 5) - 2) * 0.152,
          y = heap[1] + ((Math.floor(i / 5) % 5) - 2) * 0.116,
          z = THICK + Math.floor(i / 25) * 0.083 + 9 * (1 - dropped(clamp(come * 1.5 - 0.5 * Math.floor(i / 25) / 3)));
        lift.set(u >= 1 ? [vx, vy, vz + 0.15, 0] : [mix(x, vx, e), mix(y, vy, e), mix(z, vz + 0.2, e) + 1.1 * Math.sin(Math.PI * u), 0], 4 * i);
      }
      lift.set(this.held ?? [vx, vy, vz + 0.15, 0], 400);
      blocks.push({ of: this.load, t: [0, 0, 0, 0] });
    } else if (this.held) {
      const { lift } = this.load;
      for (let i = 0; i < 101; i++) lift.set(i === 100 ? this.held : [vx, vy, vz + 0.15, 0], 4 * i);
      blocks.push({ of: this.load, t: [0, 0, 0, 0] });
    }
    // what one sees on the board of the busy city, counted
    const { count } = this.examples[1];
    [[count.flat, 'tall houses'], ['only ' + count.lot, 'parking places']].forEach((said, j) => {
      const u = now.seen[j];
      if (u <= 0 || now.gone >= 1) return;
      const [x, y] = this.sites[1];
      this.seen_[j].say(said.map(String));
      this.seen_[j].at(x + (tall ? [-3.6, 1.2][j] : [-9.4, -9.1][j]), y + (tall ? [-9.6, -10.4][j] : [-1.2, -4.4][j]), 5 * (1 - dropped(u)) + 24 * now.gone ** 2, -0.12);
      blocks.push(this.seen_[j].block);
    });
    // the van, in the town with its flag
    let on = v.on ?? START,
      at = [vx, vy, vz],
      way = v.turn,
      up = v.flag;
    if (trying) {
      const o = this.stands();
      ((at = [o.x, o.y, o.z]), (on = this.on), (up = 0), (way = tall ? 0.45 : 0.35));
      this.at_ = o;
    }
    meshes.push({ shape: this.shape, at: [at[0], at[1], way, at[2]] });
    if (up < 3) {
      const planned = trying || t < this.moves[IDEA][0] || now.marble > 0.5,
        long = Math.round(100 * (planned ? B.p[on] : this.mean[B.k[on]])),
        z = at[2] + 14 * (up / 3) ** 2;
      this.flag.say([`${planned ? 'planned' : 'expected'}: ${long}`, 'of 100 take long']);
      this.flag.at(at[0] - 0.1 + 1.52 * Math.cos(0.32), at[1] + 0.3 + 1.52 * Math.sin(0.32), z + 1.2, 0.32);
      blocks.push(this.flag.block);
      meshes.push({ shape: this.pole, at: [at[0] - 0.12, at[1] + 0.32, 0, z] });
    }
    // how much of the differences the map explained: a column of 100, and 55 of them blue
    if (now.column > 0) {
      const [x, y] = this.column,
        u = dropped(clamp(now.column / 0.45)),
        w = dropped(clamp((now.column - 0.3) / 0.45)),
        h = (TALL * EXPLAINED) / 100,
        q = dropped(clamp((now.column - 0.65) / 0.35));
      town.pieces.set([x, y, 14 * (1 - u), 0.2, 1.35, h, 0.4, -1, ...KINDS[1], 0, ...WOODS[1], 99], EACH * n++);
      town.pieces.set([x, y, h + 0.01 + 14 * (1 - w), 0.2, 1.35, TALL - h, 0.7, -1, ...WOODS[0], 0, ...WOODS[0], 0], EACH * n++);
      this.shows_.say([`${EXPLAINED} of 100`, 'explained by the map']);
      this.shows_.at(x - (tall ? 0.4 : 1.6), y - (tall ? 2.6 : 2.9), 14 * (1 - q), 0.1);
      blocks.push(this.shows_.block);
    }
    town.count = n;
    town.box = cam.box;
    if (set.parcel) meshes.push({ shape: this.parcel, at: set.parcel });
    this.marble.x = trying ? 0 : now.marble;
    return {
      cam, blur: cam.blur, blocks, strips: [], meshes, print: this.printed, printAt: set.paper, line: set.line, balls: [this.glass(tall ? 0.74 : 0.5)],
      away: cam.away, edge: tall ? [0.03, cam.foot, 0.03, cam.roof] : [0.04, cam.foot, 0.04, cam.roof],
    }; // prettier-ignore
  }

  /* ---------- the hand ---------- */
  enters(mode, was) {
    const { B } = this;
    if (mode === 'film') {
      const t = was === 'try' ? this.tries[0].at : 0,
        o = this.stands();
      this.gone.fill(0);
      this.off = was === 'turn' ? 0 : was === 'open' ? this.marble.x - 1 : 0;
      this.away = [0, 0, 0];
      if (was !== 'turn') {
        for (let i = 0; i < this.n; i++) this.gone[i] = this.h[i] - this.high(i, t);
        const v = this.where(t).at;
        this.away = [o.x - v[0], o.y - v[1], o.z - v[2]];
      }
      this.up.fill(0);
    } else if (mode === 'try') {
      this.mine = [START];
      this.stood = 0;
      this.on = START;
      Object.assign(this.van, { u: 1, held: false });
      for (let i = 0; i < this.n; i++) this.h[i] = i === START ? B.p[i] : 0;
    } else if (mode === 'turn') {
      this.on = HERO;
      this.touched_ = false;
      Object.assign(this.van, { u: 1, held: false });
      Object.assign(this.marble, { x: 0, to: null, held: null, v: 0 });
      for (let i = 0; i < this.n; i++) this.h[i] = this.mean[B.k[i]];
    } else {
      this.on = START;
      Object.assign(this.van, { u: 1, held: false });
      Object.assign(this.marble, { x: 1, to: null, held: null, v: 0 });
      this.h.set(B.p);
    }
    this.v.fill(0);
    this.was = mode;
  }
  aims(i) {
    if (this.mode !== 'try') return super.aims(i);
    return this.mine.includes(i) && !(i === this.on && this.van.u < 1) ? this.B.p[i] : 0;
  }
  step(dt) {
    const { mode, was } = this;
    if (mode !== was) this.enters(mode, was);
    if (mode === 'film') {
      const less = Math.exp(-dt * 5),
        ease = (v) => (Math.abs(v) < 0.002 ? 0 : v * less);
      let moved = false;
      this.over_ = -1;
      if (this.off) ((moved = true), (this.off = ease(this.off)));
      if (this.away.some(Boolean)) ((moved = true), (this.away = this.away.map(ease)));
      for (let i = 0; i < this.n; i++) if (this.gone[i]) ((moved = true), (this.gone[i] = ease(this.gone[i])));
      return moved;
    }
    let moved = super.step(dt);
    if (mode === 'try') this.stood = moved ? 0 : this.stood + dt;
    return moved;
  }
  under(ray) {
    const w = super.under(ray);
    return this.mode === 'try' && w === 'marble' ? null : w;
  }
  go(i) {
    super.go(i);
    this.touched_ = true;
    if (this.mode === 'try' && !this.mine.includes(this.on)) this.mine.push(this.on);
  }
  asks() {
    const { on, mine, van } = this;
    if (mine.length < 2) return 'Put the van into another area, to learn<br>how long stops take there.';
    if (van.held || van.u < 1) return 'How long do stops take there?';
    return `Here ${b(Math.round(100 * this.B.p[on]))} of 100 stops take long.<br>${b(this.n - mine.length)} areas are left.`;
  }
  done() {
    return this.mine.length > 3 && this.stood > 2;
  }
  tell() {
    const { on, B } = this,
      [wide, small] = this.signs[on];
    if (!this.touched_ && this.marble.x < 0.02) return 'Put the van anywhere. The map says<br>what to expect. The marble shows the plan.';
    const long = Math.round(100 * (this.marble.x > 0.5 ? B.p[on] : this.mean[B.k[on]]));
    return `${B.k[on] ? 'Quiet homes' : 'Busy city'}: ${wide} wide road${wide === 1 ? '' : 's'}, ${small} small.<br>${this.marble.x > 0.5 ? 'As planned' : 'From the map'}, ${b(long)} of 100 stops take long.`;
  }
  told() {
    return this.mode === 'open' ? super.told() : this.tell().replace('<br>', ' ').replace(/<\/?b>/g, '');
  }
  key(e) {
    if (this.mode === 'try' && !/^Arrow(Up|Down)$/.test(e.key)) return false;
    return super.key(e);
  }
}
