/* A film on the table of town.mjs: the same thing that the visitor turns and pulls, moved by the time. First it lies there, at once usable, under its question;
 * "Show me why" starts the film; at the end stands the sentence to keep, and the thing is the visitor's again.
 *
 * WHAT A FILM HAS (extend TownFilm; the example is words-film in town-words.mjs)
 *   super(beats)          beats: [{ go, say, also, part }]: first the table moves for `go` seconds, then it lies still and becomes a photograph while `say` is read,
 *                         and then `also`, if there is a second sentence.
 *                         `wait: true`, without a sentence: after this movement the film stands still and the thing is the visitor's: this.mode is 'try', asks()
 *                         gives the words, and when done() says so, or nobody touches it for nine seconds, the film goes on
 *                         `part`: a new part of the film begins with this movement. It gives lines, chapters, length, and u(t, k): how far movement k is, 0 to 1
 *                         (part(k, a, b) of it: from a to b of its way, slow at both ends)
 *   open(canvas, tag)     once: makes this.town, its blocks and strips. Nothing before it needs a browser
 *   lay(w, h, tall)       where things lie, for a window of this size in CSS pixels
 *   scene(t)              the whole picture for town.frame, a pure function of the time from 0 to length while the hand has left everything at home.
 *                         this.mode is 'open', 'film', 'turn', or 'try' where the film waits for the hand
 *   tries                 optional: [{ at, done() }]: there the film stands still and the thing is the visitor's (Player of film.mjs)
 *   step(dt)              moves on what the hand has set going, and in the mode 'film' takes it all home; true while something moves
 *   tell()                the sentence in "Your turn"
 *   The hand. ray: { eye, d }, from the eye through the pointer; floor(ray, z): where it meets the height z. All may be left out.
 *   over(ray)             the pointer is here (null: gone); gives the cursor, or ''
 *   take(ray)             true if it takes hold of something; then pull(ray) for every move, and drop()
 *   press(ray)            a click without a move; true if it did something
 *   key(e)                true if the key was meant for it. Arrows belong to the thing that is pulled; with shift they turn the table
 *   label()               optional: { at: [x, y, z], html }: a small paper beside a thing, or null
 *   limits                { yaw: [-52, 32], pitch: [-14, 34], far: [0.55, 1.12] }: how far the visitor may turn the table
 * It is played by filmPage({ town: true, load: () => the film, ... }) of film-page.mjs. */
import { clamp, mix } from './stage.mjs';
import { glide, part, Player, reading, saying, title } from './film.mjs';
import { Town } from './town.mjs';

const still = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') ?? { matches: false },
  HOLD = 0.35, // a sentence stands so much longer than it takes to read it
  ASKEW = 26, // degrees: never further to a side than this
  FIRST = 0.9; // so long the question goes up and the hand's things go home, before the film begins
export { clamp, mix, glide, part };

export class TownFilm {
  constructor(beats) {
    this.beats = beats;
    this.lines = [];
    this.chapters = [];
    this.moves = [];
    this.tries = [];
    let t = FIRST;
    for (const { go = 0, say, also, part, hold = 0, wait } of beats) {
      if (part) this.chapters.push({ name: part, at: this.chapters.length ? t : 0 });
      this.moves.push([t, (t += go)]);
      for (const s of [say, also]) if (s) this.lines.push([t, (t += reading(s) + HOLD + hold), s]);
      if (wait) this.tries.push({ at: t - 0.02, done: () => this.done() });
      else this.chapters.at(-1).still ??= t - 0.3;
    }
    this.length = t;
    this.chapters.push({ name: 'Your turn', at: t });
    this.asked = 0;
    this.door = { x: 0, y: 0 };
    this.player = TownPlayer;
    this.mode = 'open';
    this.limits = { yaw: [-52, 32], pitch: [-14, 34], far: [0.55, 1.12] };
  }
  /** How far movement k is; a, b: this piece of it. */
  part(t, k, a = 0, b = 1) {
    const [p, q] = this.moves[k];
    return glide(t, mix(p, q, a), mix(p, q, b));
  }
  /** The same without the slowing. */
  plain(t, k, a = 0, b = 1) {
    const [p, q] = this.moves[k];
    return part(t, mix(p, q, a), mix(p, q, b));
  }
  /** Something of the film itself moves at t. */
  moving(t) {
    return this.moves.some(([a, b]) => t > a - 0.02 && t < b + 0.06);
  }
  frame(w, h) {
    this.lay?.(w, h, w < 0.8 * h);
    return [0, 0, w, h];
  }
  at(t, { trying = null } = {}) {
    const ask = trying !== null && this.asks();
    return { cam: { x: 0, y: 0, zoom: 1 }, t, say: ask ? { text: ask, alpha: 1, key: ask } : this.mode === 'open' ? null : t >= this.length ? { text: this.tell(), alpha: 1, key: 'turn' } : saying(this.lines, t) };
  }
  tell() {
    return '';
  }
  asks() {
    return '';
  }
  done() {
    return true;
  }
  step() {
    return false;
  }
}
/** Where a ray meets the height z over the table. */
export const floor = ({ eye, d }, z = 0) => [0, 1].map((i) => eye[i] + (d[i] * (z - eye[2])) / d[2]);

/** All tables of the site are drawn on this one canvas; it lies in the room of the work that is open. */
let canvas = null;
const surface = () => {
  if (canvas) return canvas;
  canvas = document.createElement('canvas');
  // the browser or the computer took the graphics card away: everything is made anew, at the same place
  canvas.addEventListener('webglcontextlost', () => {
    if (document.documentElement.hasAttribute('data-town')) location.reload();
    else addEventListener('town', () => location.reload(), { once: true });
  });
  return canvas;
};
/** Plays it. */
export class TownPlayer extends Player {
  constructor(film, host) {
    super(film, host);
    this.canvas = surface();
    this.tag = document.createElement('p');
    this.box = document.createElement('div');
    this.box.className = 'town';
    this.box.append(this.tag); // it comes into the room when the page opens: a work is made ready while another one is still seen
    film.open(this.canvas);
    this.scale = 1; // how fine it is drawn while it moves
    this.slow = 16;
    this.calm = 0; // so many frames nothing has moved
    this.turned = { yaw: 0, pitch: 0, far: 1 }; // where the hand wants the table,
    this.lies = { yaw: 0, pitch: 0, far: 1 }; // and where it is: it is heavy
    const b = (this.why = document.createElement('button'));
    b.type = 'button';
    b.className = 'why';
    b.textContent = 'Show me why';
    b.onclick = () => this.begin();
    host.el.querySelector('main').prepend(b);
  }
  /* ---------- before the film ---------- */
  set opening(on) {
    this.opens = on;
    this.host.el.toggleAttribute('data-opening', on);
    this.film.mode = on ? 'open' : this.t >= this.film.length ? 'turn' : 'film';
  }
  get opening() {
    return this.opens;
  }
  /** n: a part of the film; below 0: the thing itself, before the film. */
  start(n, from) {
    document.documentElement.toggleAttribute('data-town', true);
    for (const b of this.host.room.querySelectorAll('.town')) b.remove(); // of another work
    this.box.prepend(this.canvas);
    this.host.room.append(this.box);
    dispatchEvent(new Event('town'));
    this.opening = n < 0;
    super.start(Math.max(0, n), n < 0 ? from && { titled: from.titled } : { titled: true });
    if (n < 0) {
      this.playing = false;
      this.t = 0; // also for those who want no motion: the question stands at the start
      this.marks();
    } else this.wait = from ? 700 : 0;
  }
  begin() {
    this.opening = false;
    this.chapter = -1; // its address is the film's now
    if (!still.matches) title.rise(this.h1);
    this.back();
    if (still.matches) this.go(0);
    else this.play(true);
    this.host.bar.querySelector('button').focus({ preventScroll: true });
  }
  stop() {
    super.stop();
    document.documentElement.toggleAttribute('data-town', false);
  }
  go(n, first) {
    if (n < 0) return this.opening || this.start(n);
    if (!first) this.opening = false;
    super.go(n, first);
  }
  seek(t) {
    this.opening = false;
    super.seek(t);
  }
  play(on = !this.playing) {
    if (this.opening) return this.begin();
    if (on) this.back(); // the film has the camera again
    super.play(on);
  }
  /** The question stands alone at the start only. */
  get named() {
    return this.opening ? 1 : 0;
  }
  /* ---------- the picture ---------- */
  size(w, h) {
    this.w = w;
    this.h = h;
    this.full = Math.min(devicePixelRatio, 2, Math.sqrt(3.4e6 / (w * h)));
    this.fit(this.scale);
  }
  resize() {
    super.resize();
    this.changed = true;
  }
  fit(s) {
    const k = this.full * s;
    this.film.town.resize(Math.round(this.w * k), Math.round(this.h * k));
  }
  picture() {
    return this.box;
  }
  /** Is it quick enough? While it moves it may be drawn less fine. */
  steady(s) {
    if (s && this.calm === 0) {
      this.slow += 0.1 * (Math.min(200, 1000 * s) - this.slow);
      if (this.slow > 24 && this.scale > 0.45) {
        this.scale *= 0.75;
        this.slow = 16;
      }
    }
    return false;
  }
  back() {
    Object.assign(this.turned, { yaw: 0, pitch: 0, far: 1 });
  }
  /** The table goes to where the hand wants it. */
  turning(dt) {
    let moves = false;
    for (const n of ['yaw', 'pitch', 'far']) {
      const go = this.turned[n] - this.lies[n];
      if (!go) continue;
      if (Math.abs(go) < (n === 'far' ? 0.0005 : 0.015) || still.matches) this.lies[n] = this.turned[n];
      else this.lies[n] += go * (1 - Math.exp(-dt * 6.5));
      moves = true;
    }
    return moves;
  }
  go(n, first) {
    this.there = first; // whoever opens "Your turn" by its address finds the table set
    super.go(n, first);
  }
  loop(now) {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000) || 0.016,
      { film } = this;
    this.film.mode = this.opening ? 'open' : this.t >= this.end ? 'turn' : this.trying !== null ? 'try' : 'film';
    if (this.there && film.mode === 'turn') for (let i = 0; i < 240 && film.step(1 / 60); i++);
    this.there = false;
    this.hand = film.step(dt);
    this.hand = this.turning(dt) || this.hand;
    super.loop(now);
    if (this.open && (this.more || this.hand)) this.wake();
  }
  draw(now) {
    super.draw(now);
    return this.more || this.hand;
  }
  scene(t) {
    const s = this.film.scene(t),
      { cam } = s,
      { yaw, pitch, far } = this.lies;
    this.straight = cam.yaw;
    s.cam = { ...cam, yaw: cam.yaw + yaw, pitch: Math.max(14, cam.pitch + pitch), far: cam.far * far };
    return s;
  }
  show({ t }) {
    const { film } = this,
      { town } = film,
      s = this.scene(t),
      moved = this.changed || this.hand || t !== this.was_ ? this.changed || this.hand || film.moving(t) || film.moving(this.was_ ?? 0) || Math.abs(t - this.was_) > 0.2 : false;
    this.changed = false;
    this.was_ = t;
    this.calm = moved ? 0 : this.calm + 1;
    if (moved && this.scale < 1) this.fit(this.scale);
    if (this.calm === 1 && this.scale < 1) {
      // it rests: once more as fine as it can be, then it becomes a photograph
      this.fit(1);
      town.frame(s, true);
    }
    this.more = town.frame(s, moved);
    this.paper(s);
    return { ray: (e) => town.ray(s.cam, e.clientX / this.w, e.clientY / this.h) };
  }
  /** Draws the photograph at once: for tests, for the pictures of the home page. */
  settle(t = this.ft, frames = 96) {
    const s = this.scene(t),
      { town } = this.film;
    this.fit(1);
    town.frame(s, true);
    for (let i = 0; i < frames; i++) town.frame(s, false);
    this.paper(s);
  }
  paper(s) {
    const l = this.film.label?.() ?? null,
      { tag } = this;
    tag.classList.toggle('on', !!l);
    if (!l) return;
    if (tag.innerHTML !== l.html) tag.innerHTML = l.html;
    const [x, y] = this.film.town.place(s.cam, l.at);
    const under = this.opening ? title.el.getBoundingClientRect().bottom + 52 : 0; // never over the question
    tag.style.transform = `translate(${clamp(x * this.w, 90, this.w - 90)}px,${Math.max(under, y * this.h)}px) translate(-50%,-135%)`;
  }
  /* ---------- the hand ---------- */
  /** How far the visitor may turn the table from where the film has it: what is printed on it must stay easy to read. */
  get limits() {
    const { yaw, ...more } = this.film.limits,
      own = this.straight ?? 0;
    return { ...more, yaw: [Math.min(0, Math.max(yaw[0], -ASKEW - own)), Math.max(0, Math.min(yaw[1], ASKEW - own))] };
  }
  hands() {
    const { el } = this.host,
      own = (e) => e.target.closest('a,button,input,dialog,.bar'),
      pointers = new Map();
    let down = null;
    const awake = () => {
        el.toggleAttribute('data-awake', true);
        clearTimeout(this.rests);
        this.rests = setTimeout(() => el.toggleAttribute('data-awake', false), 1800);
      },
      free = () => this.opening || this.t >= this.end || this.trying !== null, // the thing is the visitor's
      used = (did) => (did && this.trying !== null && (this.touched = true), did); // and the film waits for what comes of it
    el.addEventListener('pointerdown', awake, { capture: true });
    el.addEventListener('pointerdown', (e) => {
      if (own(e) || e.button || !this.seen) return;
      const ray = this.seen.ray(e);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      el.setPointerCapture(e.pointerId);
      down = { x: e.clientX, y: e.clientY, was: { ...this.turned }, holds: pointers.size < 2 && free() && !!used(this.film.take?.(ray)), gone: false, spread: 0 };
      this.holds = true; // as long as a hand is on it, a try does not end
      this.wake(true);
    });
    el.addEventListener('pointermove', (e) => {
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) awake();
      if (!this.seen) return;
      const ray = this.seen.ray(e);
      if (!down) {
        const mine = !own(e) && free() && e.pointerType !== 'touch';
        el.style.cursor = this.film.over?.(mine ? ray : null) || '';
        return this.wake();
      }
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, [e.clientX, e.clientY]);
      const { yaw, pitch, far } = this.limits,
        { was } = down,
        dx = e.clientX - down.x,
        dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 6) down.gone = true;
      if (pointers.size > 1) {
        const [a, b] = [...pointers.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        down.spread ||= d;
        this.turned.far = clamp((was.far * down.spread) / d, ...far);
      } else if (down.holds) this.film.pull?.(ray);
      else if (down.gone) {
        if (this.playing) this.play(false);
        this.film.over?.(null);
        el.style.cursor = 'grabbing';
        this.turned.yaw = clamp(was.yaw - dx * 0.16, ...yaw);
        if (e.pointerType !== 'touch') this.turned.pitch = clamp(was.pitch + dy * 0.12, ...pitch);
      }
      this.wake(true);
    });
    const up = (e) => {
      pointers.delete(e.pointerId);
      this.holds = pointers.size > 0;
      if (!down) return;
      const { holds, gone } = down;
      down = null;
      el.style.cursor = '';
      if (holds) this.film.drop?.();
      if (e.type === 'pointerup' && !gone && !own(e)) {
        if (free()) used(this.film.press?.(this.seen.ray(e)));
        else this.play();
      }
      this.wake(true);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('dblclick', (e) => !own(e) && (this.back(), this.wake(true)));
    el.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      this.turned.far = clamp(this.turned.far * Math.exp(e.deltaY * 0.004), ...this.film.limits.far);
      this.wake(true);
    }, { passive: false }); // prettier-ignore
    addEventListener('keydown', (e) => {
      if (!this.open || document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input')) return;
      const k = e.key,
        { yaw, pitch, far } = this.limits,
        by = { ArrowLeft: ['yaw', -6, yaw], ArrowRight: ['yaw', 6, yaw], ArrowUp: ['pitch', 5, pitch], ArrowDown: ['pitch', -5, pitch] }[k],
        turn = (n, by, lim) => (this.turned[n] = clamp(n === 'far' ? this.turned.far * by : this.turned[n] + by, ...lim));
      if (by && e.shiftKey) (free() || this.play(false), turn(...by));
      else if (free() && used(this.film.key?.(e)));
      else if (k === '+' || k === '=') turn('far', 0.92, far);
      else if (k === '-') turn('far', 1 / 0.92, far);
      else if (k === '0' || k === 'Escape') this.back();
      else if (this.opening && by); // before the film they start nothing
      else if (k === ' ' && !e.target.closest('button,a')) this.play();
      else if (k === 'ArrowRight') this.go(this.chapter + 1);
      else if (k === 'ArrowLeft') this.go(this.t - this.chapters[this.chapter].at > 1.2 && !still.matches ? this.chapter : this.chapter - 1);
      else return;
      e.preventDefault();
      this.wake(true);
    });
  }
}
export { Town };
