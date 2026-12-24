// A film is a pure function of time: at(t) gives the whole picture, so it runs both ways, can be tested and photographed.
// This file has the tools for writing one (first half, no browser needed) and the player (second half).
import { clamp, fill, lens, mix, travel, camera, stage, keepUp, STRIDE, ALPHA, SHADE } from './stage.mjs';
import { dolly } from './nature.mjs';

/* ---------- time ---------- */
/** Slow in, slow out: 0 before a, 1 after b. */
export const glide = (t, a, b) => {
  const u = clamp((t - a) / (b - a || 1e-9));
  return u * u * u * (u * (6 * u - 15) + 10);
};
/** The same without the slowing: how much of a..b has passed. */
export const part = (t, a, b) => clamp((t - a) / (b - a || 1e-9));
/** In between a and b, coming and going over `soft` seconds. */
export const during = (t, a, b, soft = 0.4) => glide(t, a, a + soft) * (1 - glide(t, b - soft, b));
/** A number between 0 and 1 that belongs to thing i, always the same: neighbours never start together. */
export const chance = (i, k = 0) => (((i + 1) * 0.6180339887 + k * 0.7548776662) % 1 + 1) % 1;
/** The camera at time t, a heavy thing on wheels. shots: [[time, camera], ...]; between two it travels, two equal ones hold it: it stands still. */
export function shot(shots, t) {
  let k = 0;
  while (k < shots.length - 1 && shots[k + 1][0] <= t) k++;
  const [a, from] = shots[k],
    [b, to] = shots[k + 1] ?? shots[k];
  return travel(camera(from), camera(to), b > a ? dolly(part(t, a, b)) : 0);
}
/** The line that is on screen at time t. lines: [from, to, text or function of t, what is read aloud if that is another]. */
export function saying(lines, t) {
  const l = lines.find(([a, b]) => t >= a && t < b);
  return l ? { text: typeof l[2] === 'function' ? l[2](t) : l[2], alpha: during(t, l[0], l[1], 0.2), key: l[0], loud: l[3] } : null;
}
/** How long a sentence of so many words has to stand to be read without haste, in seconds. */
export const reading = (text) => 0.5 + 0.27 * text.replace(/<br>/g, ' ').replace(/<\/?b>/g, '').split(' ').length;
/** How fast the film's time runs at t. A sentence comes when all is still, and nothing moves for a good second from then on: in that second
 * the time runs slower, so much that the sentence can be read. */
export function pace(lines, t) {
  const l = lines.find(([a]) => t >= a + 0.2 && t < a + 1.2);
  if (!l) return 1;
  const text = typeof l[2] === 'function' ? l[2](t) : l[2];
  return 1 / (1 + Math.max(0, reading(text) - (l[1] - l[0])));
}
/** The chapter that is running at time t. */
export const chapterAt = (chapters, t) => Math.max(0, chapters.findLastIndex((c) => t >= c.at - 1e-6));

/** The part of the window that is free for the picture: below it is the white strip for the words and the line of time.
 * On a phone the question stands under the name in the end. */
export const freePart = (w, h) => {
  const tall = w < 0.8 * h,
    side = tall ? 16 : Math.max(w < 900 ? 24 : 72, (w - 1296) / 2),
    top = tall ? 92 : 72;
  return [side, top, w - 2 * side, h - top - (tall ? 176 : 168)];
};
/** The camera of "Your turn", straight from above over W x H with its middle at x, y. On a phone more lines stand under it then. */
export const settled = (free, tall, W, H, { x = 0, y = 0, ...o }) => {
  const more = tall ? 84 : 0,
    zoom = fill([free[0], free[1], free[2], free[3] - more], W, H);
  return { x, y: y + more / 2 / zoom, zoom, ...o };
};
/** The camera that looks this way (pitch, yaw) and has all the points [[x, y, z], ...] in a box of the screen, as large as they fit there.
 * ground: its middle stays on the floor. */
export function framed(way, points, [bx, by, bw, bh], w, h, free, ground) {
  const cam = { x: 0, y: 0, z: 0, zoom: 0.3, blur: 0, ...way };
  for (let n = 0; n < 14; n++) {
    const l = lens(cam, w, h, free),
      all = points.map((p) => l.see(...p)),
      [x0, x1, y0, y1] = [0, 1].flatMap((k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))]),
      dx = ((x0 + x1) / 2 - bx - bw / 2) / cam.zoom,
      dy = ((y0 + y1) / 2 - by - bh / 2) / cam.zoom;
    cam.x += l.R[0] * dx + l.N[0] * dy;
    cam.y += l.R[1] * dx + l.N[1] * dy;
    if (!ground) cam.z += l.R[2] * dx + l.N[2] * dy;
    cam.zoom *= Math.min(bw / (x1 - x0), bh / (y1 - y0));
  }
  return cam;
}
/** That strip: white, and over `soft` pixels above it the scene fades. */
const FOOT = { bottom: 132, soft: 36 }, // and once more words stand there
  LAST = { bottom: 160, soft: 10 },
  FOOT_TALL = { bottom: 142, soft: 34 },
  LAST_TALL = { bottom: 218, soft: 12 };

const strip = (a, b, u) => ({ bottom: mix(a.bottom, b.bottom, u), soft: mix(a.soft, b.soft, u) });

/** A film's picture as strong as `a`, on the way to another film. */
export function veiled(state, a) {
  const thin = (c) => {
    const data = c.data.slice();
    for (let i = ALPHA; i < data.length; i += STRIDE) {
      data[i] *= a;
      data[i + SHADE - ALPHA] *= glide(a, 0.5, 1); // no shadow is seen through a card
    }
    return { n: c.n, data };
  };
  return { ...state, come: a, cards: [state.cards ?? []].flat().map((c) => (a < 1 ? thin(c) : c)), words: state.words?.map((w) => ({ ...w, alpha: (w.alpha ?? 1) * a })) };
}

/** From one film to the next over the empty floor. was, will: the last camera and the first one; the next film lies `far` to the right of
 * the first. Gives the camera on this way in the first film's places, and from the middle on in the next one's. */
export function flight(was, will, u, far) {
  const a = camera(was),
    b = camera(will),
    e = glide(u, 0, 1),
    go = glide(u, 0, 0.88), // it is over the next thing before it goes down
    up = Math.sin(Math.PI * u) ** 2,
    high = Math.min(0.62, a.zoom, b.zoom),
    then = u >= 0.47,
    cam = { ...travel(a, { ...b, x: b.x + far }, e) };
  cam.x = mix(a.x, b.x + far, go) - (then ? far : 0);
  cam.y = mix(a.y, b.y, go);
  cam.z = mix(a.z, b.z, e);
  cam.zoom = Math.exp(mix(mix(Math.log(a.zoom), Math.log(b.zoom), e), Math.log(high), up));
  cam.pitch += (30 - cam.pitch) * up;
  const own = then ? b : a;
  cam.focus = own.focus && own.focus.map((v, k) => mix(v, [cam.x, cam.y, cam.z][k], up));
  return cam;
}
export const FAR = 24 * 160; // a whole number of dots

/* ---------- the question of a film, large in the place of its words ---------- */
export const TITLE = 2.4; // so long it stands at the start: the first words of a film come after it
export const KEEP = 3.4; // and so long the sentence to keep stands there after the film, before "Your turn"
export const title = {
  /** It comes from where the question was chosen (a rectangle on the screen), or is there. */
  fly(text, from) {
    this.put(text);
    const e = this.el;
    this.show(1);
    if (!from || still.matches) return;
    const own = e.getBoundingClientRect(),
      words = document.createRange();
    words.selectNodeContents(e);
    // its first letter starts on the first letter there
    const at = words.getBoundingClientRect(),
      size = from.size / parseFloat(getComputedStyle(e).fontSize),
      x = from.left - own.left - (at.left - own.left) * size,
      y = from.top - own.top - (at.top - own.top) * size;
    e.animate(
      [{ transform: `translate(${x}px,${y}px) scale(${size})`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }],
      { duration: 1250, easing: 'cubic-bezier(.5,0,.15,1)' },
    );
  },
  put(text) {
    this.el ??= document.getElementById('title');
    this.land();
    if (this.el && this.el.textContent !== text) this.el.textContent = text;
  },
  /** The sentence to keep goes up to its place in "Your turn": `to`, which shows itself when it is there. */
  rise(to) {
    const e = this.el,
      size = parseFloat(getComputedStyle(to).fontSize) / parseFloat(getComputedStyle(e).fontSize),
      own = e.getBoundingClientRect(),
      [a, b] = [e, to].map((el) => {
        const r = document.createRange();
        r.selectNodeContents(el);
        return r.getBoundingClientRect();
      });
    this.show(1);
    to.style.opacity = 0;
    to.closest('.film-page').toggleAttribute('data-rising', true); // the other words wait
    this.to = to;
    this.way = e.animate([{ transform: 'none' }, { transform: `translate(${b.left - own.left - (a.left - own.left) * size}px,${b.top - own.top - (a.top - own.top) * size}px) scale(${size})` }], { duration: 1100, easing: 'cubic-bezier(.5,0,.15,1)', fill: 'forwards' });
    this.way.onfinish = () => this.land();
  },
  land() {
    if (!this.way) return;
    this.way.cancel();
    this.way = null;
    this.to.style.opacity = '';
    this.to.closest('.film-page').toggleAttribute('data-rising', false);
    this.show(0);
  },
  show(a) {
    this.el ??= document.getElementById('title');
    if (this.a === a || !this.el) return;
    this.a = a;
    this.el.style.opacity = a;
  },
};

/* ---------- the player ---------- */
const still = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') ?? { matches: false };
/**
 * film: {
 *   length      seconds until "Your turn"
 *   asked       when its question goes up to the top, where it stands until the sentence to keep takes its place
 *   chapters    [{ name, at, still }]: at: when it starts; still: the moment that stands for it (none: its end). The last one is
 *               "Your turn" and starts at `length`.
 *   at(t, now)  the picture: { cam, cards, words, floor, say: { text, alpha, key }, live }. `now` = { idle: seconds at rest,
 *               calm: the visitor wants no motion, come: 0 to 1 while the camera comes in from the home page, else 1 }.
 *               live: true as long as the picture still moves although the time stands; later: seconds until it does so again
 *   frame(w, h) told once for each size of the window; returns the free part [x, y, w, h] in which the camera's middle lies
 *   tick(dt, t)  optional: moves on what the visitor has set going; true while it moves
 *   down, move, up, key   the visitor's hand (all may be missing): down(e, lens) true if it took hold of something
 *   tries       optional: [{ at, done }]: here the film stands still and the visitor tries the thing before the film goes on.
 *               at() is told `trying: k` meanwhile and gives the words; "Go on" ends it, and so does done() where it is given,
 *               or nine seconds in which nobody touches it. Then drop(k) is called: what the hand has moved goes back by itself
 * }
 * host: { el: the page, own: its room on the stage, say: the line of words, bar: the line at the lower edge, onchapter(n), onend() }
 *
 * The time of the player is KEEP seconds longer than the film: on its last picture before "Your turn" stands the sentence to keep.
 */
/** The film's own time at time t of the player: it waits while the sentence to keep is read. */
export const filmTime = (t, length) => (t < length ? t : t < length + KEEP - 1e-6 ? length - 1e-3 : length);
export class Player {
  constructor(film, host) {
    Object.assign(this, { film, host });
    this.chapters = film.chapters.map((c) => (c.at === film.length ? { ...c, at: this.end } : c));
    this.h1 = host.el.querySelector('h1');
    this.keep = host.el.querySelector('.keep');
    this.t = 0;
    this.playing = false;
    this.open = false;
    this.idle = 0;
    this.chapter = -1;
    this.trying = null;
    this.loop = this.loop.bind(this);
    this.bar();
    this.hands();
    addEventListener('resize', () => this.open && this.resize());
    document.addEventListener('visibilitychange', () => this.wake());
  }
  get end() {
    return this.film.length + KEEP;
  }
  /** The film stands still at try k for the visitor's hand, or (null) it goes on. */
  attempt(k) {
    if (k === this.trying) return;
    const was = this.trying;
    this.trying = k;
    this.touched = false;
    this.host.el.toggleAttribute('data-trying', k !== null);
    if (was !== null) this.film.drop?.(was);
    if (k === null) return;
    this.playing = false;
    this.idle = 0;
    this.rest = null;
    this.marks();
  }
  /** On with the film after a try. */
  onward() {
    const { at } = this.film.tries[this.trying];
    this.attempt(null);
    this.t = at + 1e-4;
    this.play(true);
  }
  /** The film's own time. */
  get ft() {
    return filmTime(this.t, this.film.length);
  }
  /** Opens at chapter n. from: { cam, free, floor } to come from, over `ms`; with film: from another film. */
  start(n = 0, from = null, ms = from?.film ? 2600 : 1900) {
    this.open = true;
    this.resize();
    this.from = still.matches ? null : from && { ...from, ms, at: performance.now() };
    if (n === 0 && !from?.titled) title.fly(this.h1.textContent);
    this.go(n, true);
    // the time starts on the way: the question is read meanwhile
    this.wait = this.from ? ms * 0.52 : 0;
  }
  stop() {
    this.attempt(null);
    this.open = this.playing = false;
    this.from = null;
    title.land();
    title.show(0);
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  resize() {
    const w = document.documentElement.clientWidth,
      h = innerHeight;
    stage().size(w, h);
    this.free = this.film.frame(w, h) ?? [0, 0, w, h];
    this.host.el.style.setProperty('--last', (this.host.el.querySelector('.foot')?.offsetHeight ?? 120) + 'px');
    this.wake(true);
  }
  play(on = !this.playing) {
    if (on && this.trying !== null) return this.onward();
    this.run_ = null;
    if (on && this.t >= this.end) this.t = 0;
    this.playing = on && !still.matches;
    this.wake(true);
    this.marks();
  }
  /** To a chapter: it plays from its start; without motion its picture stands. */
  go(n, first) {
    this.attempt(null);
    this.run_ = null;
    const c = this.chapters,
      k = clamp(n, 0, c.length - 1),
      stop = this.film.chapters[k + 1]?.at ?? this.end;
    if (still.matches) {
      this.t = k === c.length - 1 ? this.end : (c[k].still ?? stop - 0.01);
      if (!first) this.fade();
    } else if (first) this.t = c[k].at;
    // to another chapter the film itself runs there, forwards or backwards, quickly: there is no cut
    else this.run_ = { from: this.t, to: c[k].at, at: performance.now(), ms: 500 + 900 * (1 - Math.exp(-Math.abs(c[k].at - this.t) / 9)) };
    this.idle = 0;
    this.rest = null;
    this.playing = !still.matches && k < c.length - 1;
    this.wake(true);
    this.marks();
  }
  seek(t) {
    this.attempt(null);
    this.run_ = null;
    this.t = clamp(t, 0, this.end);
    this.wake(true);
    this.marks();
  }
  fade() {
    const c = stage().canvas;
    c.animate?.([{ opacity: 0.0 }, { opacity: 1 }], { duration: 350, easing: 'ease' });
  }
  wake(must) {
    this.must ||= must;
    if (this.open && !document.hidden) this.raf ||= requestAnimationFrame(this.loop);
    else this.last = 0;
  }
  loop(now) {
    this.raf = 0;
    if (!this.open || document.hidden) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    keepUp(this.last ? (now - this.last) / 1000 : 0);
    this.last = now;
    let live = false;
    const r = this.run_;
    if (r) {
      this.t = mix(r.from, r.to, glide(now, r.at, r.at + r.ms));
      if (now >= r.at + r.ms) {
        this.t = r.to; // exactly: a rounding error before the end it would never be your turn
        this.run_ = null;
        this.marks(); // the chapter may have changed a moment before the end
      }
      live = true;
    } else if (this.playing) {
      if (this.wait > 0) this.wait -= dt * 1000;
      else {
        const was = this.t;
        this.t = Math.min(this.end, was + dt * (was < this.film.length ? pace(this.film.lines ?? [], was) : 1));
        const k = this.film.tries?.findIndex((o) => was < o.at && this.t >= o.at) ?? -1;
        if (k >= 0) {
          this.t = this.film.tries[k].at;
          this.attempt(k);
        }
      }
      if (this.t >= this.end) {
        this.playing = false;
        this.idle = 0;
        this.marks();
        title.rise(this.keep);
      }
      live = true;
    } else this.idle = (now - (this.rest ??= now)) / 1000;
    if (this.trying !== null && !this.holds) {
      const o = this.film.tries[this.trying];
      if (this.touched ? o.done?.() : this.idle > 9) this.onward();
      live = true;
    }
    if (this.playing) this.rest = null;
    // an impatient hand: what is still being laid out for the visitor goes three times as fast for a moment
    const times = now < this.haste ? 3 : 1;
    if (times > 1 && this.rest) this.rest -= dt * 1000 * (times - 1);
    for (let i = 0; i < times; i++) if (this.film.tick?.(dt, this.ft)) live = true;
    if (this.draw(now)) live = true;
    clearTimeout(this.next);
    if (live) this.wake();
    else {
      this.last = 0;
      clearTimeout(this.sharp);
      this.sharp = setTimeout(() => !this.raf && this.open && keepUp(null) && this.draw(), 300);
      // nothing moves now; the film may say when something will
      if (this.later) this.next = setTimeout(() => this.wake(), this.later * 1000);
    }
  }
  draw(now = performance.now()) {
    const f = this.from,
      come = f ? part(now, f.at, f.at + f.ms) : 1;
    let state = { come: 1, ...this.film.at(this.ft, { idle: still.matches ? 0 : this.idle, calm: still.matches, come, trying: this.trying }) };
    this.later = still.matches ? 0 : state.later;
    let { cam } = state,
      free = this.free,
      live = state.live;
    if (f) {
      const u = glide(come, 0.1, 1);
      cam = f.film ? cam : travel(camera(f.cam), camera(cam), u);
      free = free.map((v, i) => mix(f.free[i], v, u));
      state.floor = mix(f.floor ?? 0, state.floor ?? 1, part(come, 0.08, 0.5));
      if (f.film) {
        const first = come < 0.47;
        cam = flight(f.cam, cam, come, FAR);
        stage().guest = first ? f.film : this.host.own;
        state = first ? { ...veiled(f.state, 1 - glide(come, 0.3, 0.46)), say: null } : { ...veiled(state, glide(come, 0.48, 0.66)), say: state.say };
        if (come >= 1) stage().guest = this.host.own;
      }
      if (state.say) state.say = { ...state.say, alpha: state.say.alpha * clamp(3 * u - 2) };
      live = true;
      if (come >= 1) this.from = null;
    }
    const { w, h } = stage();
    this.state = { ...state, cam };
    const last = glide(this.t, this.end - 0.6, this.end);
    this.seen = stage().show({ ...state, white: [state.white === undefined ? strip(...(w < 0.8 * h ? [FOOT_TALL, LAST_TALL] : [FOOT, LAST]), last) : state.white], cam }, free);
    // its question first, then its words, then the sentence to keep, which goes up to the top
    const named = this.t < TITLE && !this.run_ && !still.matches,
      kept = this.t >= this.film.length && this.t < this.end,
      over = this.t >= this.end;
    if (title.way && !over) title.land();
    if (kept && !this.run_) {
      title.put(this.keep.textContent);
      title.show(still.matches ? 1 : glide(this.t, this.film.length + 0.1, this.film.length + 0.6));
    } else if (named || (f && this.t < TITLE)) {
      if (!f) title.put(this.h1.textContent);
      title.show(1 - part(this.t, TITLE - 0.45, TITLE - 0.05));
    } else if (!title.way) title.show(0);
    this.say(this.run_ || named ? null : kept ? { text: '', alpha: 1, key: 'keep', loud: this.keep.textContent } : state.say);
    if (over && !this.ended) this.host.onend?.();
    this.ended = over;
    this.keep.closest('.film-page').toggleAttribute('data-asked', this.t >= (this.film.asked ?? Infinity) && !kept && !over);
    const n = chapterAt(this.chapters, this.t);
    if (n !== this.chapter) {
      this.chapter = n;
      this.host.onchapter?.(n);
      this.marks();
    }
    this.host.ondraw?.(state, this.seen);
    this.line();
    return live;
  }
  say(l) {
    const e = this.host.say;
    if (l?.text && this.told !== l.text) {
      this.told = l.text;
      e.innerHTML = l.text.replaceAll('<br>', ' <br>'); // on a phone the lines break where they fit
    }
    const a = l?.text ? (still.matches ? 1 : l.alpha) : 0;
    e.style.opacity = a.toFixed(3);
    // read aloud once for each line, not for every number that runs in it
    if (l && l.key !== this.spoken && l.alpha > 0.9) {
      this.spoken = l.key;
      this.host.live.textContent = l.loud ?? e.textContent;
    }
  }
  /* ---------- the line at the lower edge ---------- */
  bar() {
    const { chapters } = this,
      b = this.host.bar;
    b.innerHTML =
      '<button type="button" class="run"><svg viewBox="0 0 14 14" aria-hidden="true"><path class="go" d="M3 1.5v11L12.5 7z"/><path class="rest" d="M3 2h2.6v10H3zM8.4 2H11v10H8.4z"/></svg></button><ol>' +
      chapters.map((c, i) => `<li style="--long:${i < chapters.length - 1 ? chapters[i + 1].at - c.at : 5}"><button type="button">${c.name}</button><i></i></li>`).join('') +
      '</ol>';
    this.parts = [...b.querySelectorAll('li')];
    this.run = b.querySelector('.run');
    this.run.onclick = () => this.play();
    this.parts.forEach((li, i) => (li.querySelector('button').onclick = () => this.go(i)));
    const ol = b.querySelector('ol'),
      to = (e) => {
        const at = this.parts.findIndex((li) => e.clientX < li.getBoundingClientRect().right),
          k = at < 0 ? this.parts.length - 1 : at,
          r = this.parts[k].getBoundingClientRect();
        if (k === this.parts.length - 1) return this.seek(this.end);
        this.seek(mix(chapters[k].at, chapters[k + 1].at, clamp((e.clientX - r.left) / r.width)));
      };
    let held = false;
    ol.addEventListener('pointerdown', (e) => {
      if (e.target.tagName === 'BUTTON' || still.matches) return;
      held = true;
      this.playing = false;
      ol.setPointerCapture(e.pointerId);
      to(e);
    });
    ol.addEventListener('pointermove', (e) => held && to(e));
    for (const n of ['pointerup', 'pointercancel']) ol.addEventListener(n, () => (held = false));
  }
  line() {
    const { chapters } = this;
    this.parts.forEach((li, i) => {
      const a = chapters[i].at,
        b = chapters[i + 1]?.at,
        u = b === undefined ? +(this.t >= a) : clamp((this.t - a) / (b - a));
      li.style.setProperty('--done', u.toFixed(4));
    });
  }
  marks() {
    const n = chapterAt(this.chapters, this.t);
    this.parts.forEach((li, i) => {
      const b = li.querySelector('button');
      i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
    });
    this.run.dataset.on = this.playing ? 'rest' : 'go';
    this.run.setAttribute('aria-label', this.playing ? 'Pause' : this.t >= this.end ? 'Play again' : 'Play');
    this.host.el.toggleAttribute('data-playing', this.playing);
    this.host.el.toggleAttribute('data-end', this.t >= this.end);
  }
  /* ---------- hands ---------- */
  hands() {
    const { el } = this.host,
      own = (e) => e.target.closest('a,button,input,dialog,.bar');
    let held = null,
      from = null;
    // the names around the film show while the hand moves, and go when it rests
    const awake = () => {
      el.toggleAttribute('data-awake', true);
      clearTimeout(this.rests);
      this.rests = setTimeout(() => el.toggleAttribute('data-awake', false), 1800);
    };
    el.addEventListener('pointerdown', awake, { capture: true });
    el.addEventListener('pointermove', (e) => {
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) awake();
      if (held) this.film.move?.(e, this.seen);
      else if (!own(e)) el.style.cursor = this.film.hover?.(e, this.seen, this.ft) || '';
      this.wake(!!held);
    });
    el.addEventListener('pointerdown', (e) => {
      if (own(e) || e.button) return;
      from = [e.clientX, e.clientY];
      if (this.seen && this.film.down?.(e, this.seen, this.ft)) {
        held = this.holds = this.touched = true;
        from = null;
        this.haste = 0;
        this.playing = false;
        this.marks();
        el.setPointerCapture(e.pointerId);
        this.wake(true);
      } else if (this.t >= this.end && this.idle < 8 && !this.film.hover?.(e, this.seen, this.ft)) {
        this.haste = performance.now() + 1500;
        this.wake(true);
      }
    });
    const up = (e) => {
      if (held) this.film.up?.(e, this.seen);
      else if (from && e.type === 'pointerup' && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) {
        if (this.film.tap?.(e, this.seen, this.ft)) {
          this.touched = true;
          this.wake(true);
        }
        else if (this.t < this.end && this.trying === null) this.play();
      }
      held = from = null;
      this.holds = false;
      this.wake(); // a hand that stood still before it let go
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    addEventListener('keydown', (e) => {
      if (!this.open || document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input')) return;
      if (this.film.key?.(e, this.ft)) {
        this.touched = true;
        e.preventDefault();
        return this.wake(true);
      }
      const n = chapterAt(this.chapters, this.t);
      if (e.key === ' ' && !e.target.closest('button,a')) this.play();
      else if (e.key === 'ArrowRight') this.go(n + 1);
      else if (e.key === 'ArrowLeft') this.go(this.t - this.chapters[n].at > 1.2 && !still.matches ? n : n - 1);
      else return;
      e.preventDefault();
    });
  }
}
