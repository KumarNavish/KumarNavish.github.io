/* The photograph on the home page: one table with the four works on it, as if they had just been left there. Made of the films' own things (the birds as sure as
 * measured after much practice, the words as high as their chance, the pizza photos as they stand round the pin, four answers for each child), in one light.
 * Runs in the browser, for scripts/desk-shot.mjs only: the page shows the picture. */
import { load, loadJSON } from '../modules/frame.mjs';
import { SHADERS } from '../modules/town.mjs';

const MOST = 28; // marbles
for (const p of Object.values(SHADERS)) for (const k of [0, 1]) p[k] = p[k].replace('uBalls[6]', `uBalls[${MOST}]`).replace('uGlasses[6]', `uGlasses[${MOST}]`);
SHADERS.mesh[1] = SHADERS.mesh[1].replace('lit(vP,n,e,vC.a,false,', 'lit(vP,n,e,vC.a,vC.a<.35,'); // their coloured shadows fall on the trays, too
// the marbles of the vote are of one colour
SHADERS.ball[1] = SHADERS.ball[1].replace('ink*.3)', 'ink*.3*step(.15,uGlass.g))');

// and deep up to their rim
SHADERS.ball[1] = SHADERS.ball[1].replace('len*1.05)', '(uGlass.g<.15?.62+.62*len:1.05*len))');

const { PhotoTown, linear, pencil, rnd, NUMBERS } = await import('../modules/town-birds.mjs'),
  { spot, states, middle, N, FULL } = await import('../modules/birds-film.mjs'),
  { pictures } = await import('../modules/memory.mjs'),
  { WordTown } = await import('../modules/town-words.mjs'),
  { PizzaTown } = await import('../modules/town-pizza.mjs'),
  { Gap } = await import('../modules/gap.mjs');

class Desk extends PhotoTown {
  things(view, more, moving) {
    const b = this.scene.balls;
    this.values.uBalls = Array.from({ length: MOST }, (_, i) => (b[i] ? [...b[i].at, b[i].r] : [0, 0, -99, 0.01])).flat();
    this.values.uGlasses = Array.from({ length: MOST }, (_, i) => b[i]?.tint ?? [0.05, 0.2, 0.86]).flat();
    const { gl, clip } = this;
    if (clip) (gl.enable(gl.SCISSOR_TEST), gl.scissor(...clip));
    super.things(view, more, moving);
    gl.disable(gl.SCISSOR_TEST);
  }
}
const WOODS = ['#ecca96', '#e4ba80', '#dcab6b', '#f1d8ae', '#d3a062', '#e8c692'].map(linear),
  hyp = Math.hypot,
  turned = (a, [x, y], [ox, oy], k = 1) => [ox + k * (Math.cos(a) * x - Math.sin(a) * y), oy + k * (Math.sin(a) * x + Math.cos(a) * y)];

// the glass, and the light that comes through it
const BLUE = { glass: [-1.1, -0.45, 0.42], tint: [0.2, 0.36, 0.95] },
  RED = { glass: [0.62, -1.2, -0.95], tint: [0.95, 0.3, 0.38] };

/* ---------- a tray with four hollows ---------- */
export const TRAY = { side: 2.9, high: 0.56, hollow: 0.66, r: 0.56, deep: 0.3 };
function tray(colour) {
  const { side, high, hollow, deep } = TRAY,
    half = side / 2,
    corner = 0.42,
    round = 0.13,
    ball = (hollow * hollow + deep * deep) / (2 * deep), // the hollow is a piece of a ball
    H = (x, y) => {
      let z = high;
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const d = hyp(x - a * half * 0.48, y - b * half * 0.48);
        if (d < hollow + 0.06) z = Math.min(z, high - Math.max(0, Math.sqrt(Math.max(0, ball * ball - d * d)) - (ball - deep)));
      }
      return z;
    },
    out = (w, inset) => {
      // the outline, a little further in
      const h = half - inset,
        c = Math.max(0.02, corner - inset),
        [a, b] = [Math.cos(w), Math.sin(w)],
        e = [Math.sign(a) * Math.abs(a) ** 0.5, Math.sign(b) * Math.abs(b) ** 0.5],
        q = [clampTo(e[0] * 1.6 * h, h - c), clampTo(e[1] * 1.6 * h, h - c)],
        l = hyp(a, b);
      return [q[0] + (c * a) / l, q[1] + (c * b) / l, a / l, b / l];
    },
    M = 160,
    rows = [],
    G = 74;
  // the side and its round edge
  for (const [inset, z, n] of [[0.05, 0, 0], [0, 0.05, 0], [0, high - round, 0], ...[1, 2, 3, 4, 5].map((k) => [round * (1 - Math.cos((k / 5) * Math.PI / 2)), high - round + round * Math.sin((k / 5) * Math.PI / 2), k / 5])]) // prettier-ignore
    rows.push(Array.from({ length: M + 1 }, (_, i) => {
      const [x, y, a, b] = out((i / M) * 2 * Math.PI + 0.001, inset),
        c = Math.cos((n * Math.PI) / 2),
        s = Math.sin((n * Math.PI) / 2);
      return [x, y, z, a * c, b * c, s];
    })); // prettier-ignore
  const o = [],
    put = (p) => o.push(...p, ...colour, 0.3),
    quad = (a, b, c, d) => [a, b, c, a, c, d].forEach(put);
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < M; i++) quad(rows[r][i], rows[r][i + 1], rows[r + 1][i + 1], rows[r + 1][i]);
  // the top: rings from the edge to the middle
  const ring = (k) => Array.from({ length: M + 1 }, (_, i) => {
      const [x, y] = out((i / M) * 2 * Math.PI + 0.001, round).map((v) => v * (1 - k / G)),
        e = 0.012,
        n = [H(x - e, y) - H(x + e, y), H(x, y - e) - H(x, y + e), 2 * e],
        l = hyp(...n);
      return [x, y, H(x, y), ...n.map((v) => v / l)];
    }); // prettier-ignore
  let was = ring(0);
  for (let k = 1; k <= G; k++) {
    const now = ring(k);
    for (let i = 0; i < M; i++) quad(was[i], was[i + 1], now[i + 1], now[i]);
    was = now;
  }
  return o;
}
const clampTo = (v, m) => Math.max(-m, Math.min(m, v));

/* ---------- the table ---------- */
/** Where the things lie, for a wide window and for a phone. */
const SETS = {
  wide: {
    birds: { at: [10.4, 8.1], turn: -0.42, cols: 10 },
    words: { at: [-12, 0.6], turn: 0.1, many: 5600, strip: [-0.4, -2.6] },
    pizza: { at: [10.4, -6.6] },
    trays: { at: [-2.8, -8.3], turn: 0.14 },
    bird: N + 74,
    marble: 9,
    pencil: [-14.6, -7.6, 0.3, 0],
    cam: { at: [0.6, 0, 0], far: 56, yaw: -3, pitch: 29, lens: 27, shift: [0, -0.2] },
    blur: 0.24,
    away: [0, 3, 38, 32],
    edge: [0.05, 0.04, 0.05, 0.1],
  },
  tall: {
    birds: { at: [1.4, 14.2], turn: -0.36, cols: 10 },
    words: { at: [-4.4, 1.6], turn: 0.1, many: 420, strip: null },
    pizza: { at: [4.2, -7], out: 5.2 },
    trays: { at: [-4.7, -8], turn: 0.12, all: [[-1.7, 1.9, 0.05, 'bbbr'], [2, 1.6, -0.08, 'brbb'], [-1.6, -1.9, 0.02, 'rrb.']], loose: [1.5, -1.5] },
    bird: N + 74,
    marble: 1,
    cam: { at: [0.1, 2, 0], far: 78, yaw: -3, pitch: 41, lens: 24, shift: [0, 0] },
    blur: 0.24,
    away: [0, 3, 22, 34],
    edge: [0.03, 0.06, 0.03, 0.03],
  },
};
const soft = (a, b, u) => ((u = Math.max(0, Math.min(1, (u - a) / (b - a)))), u * u * u * (u * (6 * u - 15) + 10)),
  /** Pushed up, held for a moment, let go; it springs once. 0 at u = 0 and at u = 1, 1 at the top. */
  goes = (u) => (u < 0.56 ? soft(0.02, 0.4, u) : u < 0.76 ? 1 - ((u - 0.56) / 0.2) ** 2 : 0.07 * Math.sin((Math.PI * Math.min(1, (u - 0.76) / 0.18))));
/** The short films over the photograph: in each one small thing moves and lies there as before. */
const MOVES = {
  /** One of the birds that were never practised is known for a moment. */
  memory: (t, u) => (t.photos[t.set.bird].h = t.photos[t.set.bird].low + 1.5 * goes(u)),
  /** The word becomes likelier. */
  distillation(t, u) {
    const { of } = t.letters;
    of.sizes[4 * 2 + 2] = of.sizes[4 * 2 + 3] = t.score + 1.1 * goes(u);
    of.scored();
  },
  /** The pin is set again. */
  drift: (t, u) => (t.up = 1.1 * goes(u)),
  /** An answer is taken up and put back. */
  majority: (t, u) => (t.marbles[t.set.marble].at[2] = TRAY.high - TRAY.deep + TRAY.r + 1.1 * goes(u)),
};

export class Table {
  static async open(canvas, name, changes = {}) {
    const t = new Table();
    t.set = { ...SETS[name] };
    for (const [k, v] of Object.entries(changes)) t.set[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...t.set[k], ...v } : v;
    const image = async (f) => createImageBitmap(new Blob([await load(`drift/${f}.webp`)], { type: 'image/webp' })),
      [D, gaps, P, near, far, kept] = await Promise.all([loadJSON('memory/memory.json'), loadJSON('distillation.json'), loadJSON('drift/drift.json'), image('near'), image('far'), image('kept')]),
      photos = await pictures(D);
    await Promise.all(['400', '500', '600'].map((w) => document.fonts.load(w + ' 40px Fraunces')));
    const town = (t.town = new Desk(canvas, 2 * N + 8));
    town.shadow = town.depth(4096, 1);
    town.rest = 128;
    [town.small, town.large] = [[128, photos[0]], [512, photos[1]]].map(([size, list]) => {
      const a = town.album(size, list.length);
      list.forEach((p, i) => a.put(i, p));
      a.ready();
      return a;
    });
    t.birds(D);
    t.words(gaps.map((d) => new Gap(d)));
    t.pizza(P, { near, far, kept });
    t.trays();
    t.pencil = town.mesh(pencil());
    t.photos[t.set.bird].low = t.photos[t.set.bird].h;
    t.score = t.letters.of.sizes[4 * 2 + 2];
    t.up = 0;
    return t;
  }
  /** Moment u, 0 to 1, of the film of a work. */
  move(id, u) {
    MOVES[id](this, u);
  }
  birds(D) {
    const { at, turn, cols } = this.set.birds,
      s = states(D).often,
      shapes = [...D.old.map((i) => D.shape[i]), ...D.fresh.shape];
    this.photos = Array.from({ length: 2 * N }, (_, i) => {
      const [x, y, a] = spot(i, cols),
        [X, Y] = turned(turn, [x, y - (N / cols) * 0.435], at);
      return { x: X, y: Y, turn: a + turn, h: 0.045 + FULL * Math.max(0, s[i]), i, wood: WOODS[Math.floor(rnd(i, 1) * 6)], piece: middle(shapes[i]) };
    });
  }
  words(gaps) {
    const film = new WordTown(gaps),
      { at, turn, many } = this.set.words,
      { town } = this;
    film.build(town);
    film.lay(1440, 900, false);
    const s = film.scene(0),
      home = film.set.town,
      { plan } = film,
      cut = (a) => a.slice(0, 4 * many),
      place = cut(plan.at);
    for (let i = 0; i < many; i++) {
      const [x, y] = turned(turn, [place[4 * i] - home, place[4 * i + 1] - 2.15], at);
      place.set([x, y, place[4 * i + 2] + turn], 4 * i);
    }
    this.letters = { ...s.blocks[0], only: undefined, pour: undefined, of: town.blocks({ at: place, size: cut(plan.size), look: cut(plan.look), near: Math.min(many, 3000), fine: 400 }) };
    this.strip = film.strips[0];
    this.wordFilm = film;
  }
  pizza(P, pics) {
    const film = new PizzaTown(P, pics);
    film.build(this.town);
    film.lay(1440, 900, false);
    film.set.pin = this.set.pizza.at;
    film.place(0);
    this.pizzaFilm = film;
    // of the town only those near to the ring lie here
    this.dishes = [];
    film.seat.forEach((l, g) => {
      const { lift } = film.groups[g].of;
      l.forEach((i, j) => {
        const [x, y] = [P.table[0][2 * i] / 100, P.table[0][2 * i + 1] / 100],
          d = hyp(x, y),
          out = this.set.pizza.out ?? 6.3;
        if (d > out + 1.1 * rnd(i, 44)) lift[4 * j] = 1e4;
        else this.dishes.push({ g, j, i, d });
      });
    });
        for (let k = 1; k < 10; k++) film.paper(k, 1e4, 0, 0, 0);
  }
  trays() {
    const { at, turn } = this.set.trays,
      { side, high, r, deep } = TRAY,
      p = side * 0.24;
    // four answers for each child, as they are in the film: b is right, r is wrong
    const all = this.set.trays.all ?? [[-3.6, 1.9, 0.05, 'bbbr'], [0.1, 2.2, -0.08, 'rbbr'], [-3.9, -1.7, -0.06, 'brbb'], [0, -1.5, 0.1, 'rrb.'], [3.6, -0.3, -0.3, 'bbbb']]; // prettier-ignore
    this.woods = [];
    this.marbles = [];
    all.forEach(([x, y, a, s], k) => {
      const [X, Y] = turned(turn, [x, y], at);
      this.woods.push({ shape: this.town.mesh(tray(WOODS[[3, 0, 3, 5, 0][k % 5]])), at: [X, Y, a + turn, 0] });
      [...s].forEach((c, j) => {
        if (c === '.') return;
        const [mx, my] = turned(a + turn, [(j % 2 ? 1 : -1) * p, (j < 2 ? 1 : -1) * p], [X, Y]);
        this.marbles.push({ at: [mx, my, high - deep + r], r, ...(c === 'b' ? BLUE : RED) });
      });
    });
    const [x, y] = turned(turn, this.set.trays.loose ?? [2.2, -2.6], at);
    this.marbles.push({ at: [x, y, r], r, ...RED });
  }
  scene() {
    const { town, set } = this,
      cards = town.cards;
    this.photos.forEach(({ x, y, turn, h, i, wood, piece }, k) => {
      cards.set([x, y, turn, 0, 0.99, 0.77, h, 0, ...wood, rnd(i, 9), i, 0.045, 0, 0, ...piece], NUMBERS * k);
    });
    town.count = this.photos.length;
    this.pizzaFilm.paper(0, this.pizzaFilm.set.pin[0] + 0.8, this.pizzaFilm.set.pin[1] - 0.03, 1.72 + this.up, 0.06);
    this.pizzaFilm.papers.of.placed();
    const { strip, pizzaFilm: f } = this,
      [px, py] = f.set.pin,
      a = set.words.turn,
      [sx, sy] = turned(a, set.words.strip ?? [-1.2, -2.7], set.words.at),
      [ax, ay, aw, ad] = set.away;
    town.box = set.box ?? [ax - 0.75 * aw, ax + 0.75 * aw, -15, 24, 4.4];
    this.points = { memory: [set.birds.at[0], set.birds.at[1], 1.5], distillation: [...set.words.at, 1], drift: [px, py, 1], majority: [...set.trays.at, 0.5] };
    return {
      cam: set.cam, blur: set.blur, away: set.away, edge: set.edge,
      blocks: [this.letters, ...f.groups, f.papers],
      strips: set.words.strip === null ? [] : [{ at: [sx, sy, a, 0.012], size: [strip.length, 1.34, 0.13, 0.09], text: strip.text, seed: strip.seed, bare: 0 }],
      meshes: [{ shape: f.pins.red, at: [px, py, 0, this.up] }, { shape: f.ring, at: [px, py, 0, 0.66] }, ...(set.pencil ? [{ shape: this.pencil, at: set.pencil }] : []), ...this.woods],
      balls: this.marbles, panes: [],
    }; // prettier-ignore
  }
  photo(w, h, frames, clip) {
    const { town } = this,
      s = this.scene();
    town.clip = clip && [clip[0], h - clip[1] - clip[3], clip[2], clip[3]];
    town.resize(w, h);
    town.frame(s, true);
    for (let i = 0; i < frames; i++) town.frame(s, false);
    town.gl.finish();
    this.seen = Object.fromEntries(Object.entries(this.points).map(([k, p]) => [k, town.place(s.cam, p)]));
  }
}
