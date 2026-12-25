/* A film whose thing is in the visitor's hand before it, once in the middle of it, and after it: the clocks, the guests, the beam. One picture is drawn from one list
 * of numbers, its state, and there are two who may say what they are: the hand and the film.
 *   told_(t)     the state at the time t of the film, a pure function of t
 *   held_()      the state as the hand has it now; both have the same names
 *   draw(state, cam, t)   what town.frame draws
 *   moves_(dt)   the hand's own things move on; true while they do
 *   home()       the hand's things lie as at the opening ('open'), or as they lie in "Your turn" ('turn')
 *   takes_over(state)   the hand gets them as the film has left them, for the try
 *   set.open, set.turn   cameras; cams: where the camera is after each movement, ways: which part of the movement it takes
 * Where one takes over from the other, one state goes over into the other, so nothing jumps. */
import { clamp, mix, TownFilm } from './town-film.mjs';
import { lines, sheet } from './things.mjs';

const calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') ?? { matches: false };
export const soft = (u) => ((u = clamp(u)), u * u * (3 - 2 * u)),
  hop = (u) => Math.sin(Math.PI * clamp(u)),
  /** It falls from this height and springs up once, a little. */
  fallen = (u, from) => ((u = clamp(u)), u < 0.7 ? from * (1 - (u / 0.7) ** 2) : 0.016 * from * Math.sin(((u - 0.7) / 0.3) * Math.PI));
/** From state a to state b: numbers go straight, words and whatever else change in the middle. */
export function between(a, b, u) {
  if (u <= 0 || a === b) return a;
  if (u >= 1) return b;
  if (typeof a === 'number' && typeof b === 'number') return mix(a, b, u);
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length ? a.map((v, i) => between(v, b[i], u)) : u < 0.5 ? a : b;
  if (a && b && typeof a === 'object' && typeof b === 'object') return Object.fromEntries(Object.keys(a).map((k) => [k, between(a[k], b[k], u)]));
  return u < 0.5 ? a : b;
}
export const RED = '#c2341f',
  BLUE = '#2f4cae',
  INK = '#1b2a63';

export class Tale extends TownFilm {
  constructor(beats) {
    super(beats);
    this.own = 0; // how much of the picture is still the hand's while the film runs
    this.in = 0; // how far "Your turn" has come
    this.used = false; // the hand has moved something
    this.was = 'open';
    this.seen_ = new Map(); // papers with words on them
    this.held = this.held ?? null;
  }
  /* ---------- papers ---------- */
  /** A paper with one or more lines: [[words, height of the letters, colour, weight], ...]. The same words are painted once. */
  paper(list, w = 768, h = 384) {
    const key = JSON.stringify([list, w]);
    if (!this.seen_.has(key)) {
      const c = sheet(w, h),
        g = c.getContext('2d'),
        all = list.reduce((s, l) => s + l[1], 0) * 1.12;
      g.fillStyle = '#fffdf7';
      g.fillRect(0, 0, w, h);
      let y = (h - all) / 2;
      for (const [text, size, colour = INK, weight = 500] of list) {
        g.fillStyle = colour;
        lines(g, text, w / 2, y + size * 0.56, w * 0.9, size, weight);
        y += size * 1.12;
      }
      this.seen_.set(key, this.town.picture(c));
    }
    return this.seen_.get(key);
  }
  /** A paper that is turned round and then says something else: u from 0 to 1. Gives what it shows, and how far it is turned. */
  turns_(a, b, u) {
    const v = soft(u);
    return { says: v < 0.5 ? a : b, yaw: Math.PI * (v < 0.5 ? v : v - 1), up: 0.35 * hop(v) };
  }
  /* ---------- the camera ---------- */
  camera(t) {
    const { set, cams, ways = {} } = this;
    if (this.mode === 'open') return set.open;
    if (this.mode === 'turn') return between(cams.at(-1), set.turn ?? set.open, soft(this.in));
    const k = this.moves.findIndex(([, b]) => t < b);
    if (k < 0) return cams.at(-1);
    return between(k ? cams[k - 1] : set.open, cams[k], this.part(t, k, ...(ways[k] ?? [0, 1])));
  }
  /* ---------- who has it ---------- */
  step(dt) {
    let moves = false;
    const { mode } = this;
    if (mode !== this.was) {
      if (mode === 'film') this.own = this.was === 'turn' || this.used ? 1 : 0;
      if (mode === 'open') (this.home(), (this.used = false), (this.own = 0));
      if (mode === 'turn') (this.home(), (this.used = false), (this.in = +(this.was === 'open'))); // who comes straight here is there at once
      if (mode === 'try') (this.takes_over(this.told_(this.tries[0].at)), (this.own = 1), (this.used = true));
      this.was = mode;
      moves = true;
    }
    if (mode === 'film') {
      if (this.own) {
        this.own = calm.matches ? 0 : Math.max(0, this.own - dt / 0.85);
        if (!this.own) (this.home('open'), (this.used = false));
        moves = true;
      }
      return moves;
    }
    if (mode === 'turn' && this.in < 1) ((this.in = calm.matches ? 1 : Math.min(1, this.in + dt / 1.9)), (moves = true));
    return this.moves_(dt) || moves;
  }
  /** What the picture is now. */
  state(t) {
    const { mode } = this;
    if (mode === 'open' || mode === 'try') return this.held_();
    if (mode === 'turn') return this.in >= 1 ? this.held_() : between(this.told_(this.length), this.held_(), soft(this.in * 1.15));
    return this.own ? between(this.told_(t), this.held_(), soft(this.own)) : this.told_(t);
  }
  scene(t) {
    const cam = this.camera(t);
    return this.draw(this.state(t), cam, t);
  }
  /** What was moved is told to those who do not see it. */
  entered(player, live) {
    let last;
    this.drawn = () => {
      if (player.playing || this.mode === 'film') return (last = undefined);
      if (player.hand) return;
      const s = this.told();
      if (last !== undefined && s !== last) live.textContent = s;
      last = s;
    };
  }
}
export { clamp, mix };
