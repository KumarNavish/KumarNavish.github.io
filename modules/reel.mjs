/* A film made of pictures: one video of a real table, that stops at marks as long as a sentence needs to be read. It needs no WebGL. Where the video does not
 * come, the still pictures of the marks follow each other. Everything else (question, words, line of time, keys) is the player of film.mjs. */
import { clamp, mix } from './stage.mjs';
import { freePart, glide, part, Player, reading, saying, title, TITLE } from './film.mjs';
import { still } from './frame.mjs';

const REST = 0.2, // a sentence stands so much longer than it takes to read it
  SOFT = 0.25; // so long the sharper still comes over the video, and goes
export const SHAPE = 1.6, // the video is so much wider than high
  // what matters in it lies in this part, from its upper left corner; around it there is only white paper
  ACTION = [0.19, 0.045, 0.81, 0.9];

/** The times of the player, from the list of the film. stills: [{ at, say, part, tag }]: the video stops at second `at` while `say` is read; `part`: a new
 * part of the film begins with the way to it. end: where the video ends. Each piece: { a, z, from, to, k }: from a to z of the film the video goes
 * from `from` to `to`; k: the still that stands there, if it stands. */
export function plan(stills, end) {
  const pieces = [],
    lines = [],
    chapters = [];
  let t = TITLE,
    was = stills[0].at;
  pieces.push({ a: 0, z: t, from: was, to: was, k: 0 });
  stills.forEach((s, k) => {
    if (s.part) chapters.push({ name: s.part, at: k ? t : 0 });
    if (s.at > was) pieces.push({ a: t, z: (t += s.at - was), from: was, to: s.at });
    const a = t;
    t += reading(s.say) + REST;
    pieces.push({ a, z: t, from: s.at, to: s.at, k });
    lines.push([a, t, s.say]);
    chapters.at(-1).still ??= a + 0.5 * (t - a);
    was = s.at;
  });
  if (end > was) pieces.push({ a: t, z: (t += end - was), from: was, to: end });
  return { pieces, lines, length: t, chapters: [...chapters, { name: 'Your turn', at: t }] };
}

/** What the window shows: the piece of it [x, y, w, h] in which the action must lie, and the place of the whole picture. */
export function placed([x, y, w, h]) {
  const [a, b, c, d] = ACTION,
    wide = Math.min(w / (c - a), (h / (d - b)) * SHAPE),
    high = wide / SHAPE;
  return { x: x + w / 2 - ((a + c) / 2) * wide, y: y + h / 2 - ((b + d) / 2) * high, w: wide, h: high };
}
/** The free piece in "Your turn": over the handle and the sentence. */
export const turnBox = (w, h) => {
  const tall = w < 0.8 * h;
  return tall ? [12, 112, w - 24, h - 112 - 296] : [24, 78, w - 48, h - 78 - 226];
};

/** The same when the page opens: the thing is the visitor's before the film; the marble and the button lie under it. */
export const openBox = (w, h) => {
  const tall = w < 0.8 * h;
  return tall ? [8, 150, w - 16, h - 150 - 250] : [24, w <= 1100 ? 112 : 84, w - 48, h - (w <= 1100 ? 112 : 84) - 158];
};
/** The film of a list. folder: where reel.mp4 and the stills lie; turn(): { picture, say }: what "Your turn" shows. */
export class Pictures {
  constructor({ folder, stills, end, turn }) {
    Object.assign(this, { folder, stills, turn, door: { x: 0, y: 0 }, player: Reel }, plan(stills, end));
    this.asked = 0; // the question has been read before it begins
  }
  frame(w, h) {
    this.places = [placed(freePart(w, h)), placed(turnBox(w, h)), placed(openBox(w, h))];
    return freePart(w, h);
  }
  at(t) {
    const { pieces } = this,
      yours = t >= this.length,
      n = pieces.findIndex((p) => t < p.z),
      p = n < 0 ? pieces.at(-1) : pieces[n],
      moves = p.k === undefined,
      near = (step) => pieces.at(clamp((n < 0 ? pieces.length : n) + step, 0, pieces.length - 1)).k,
      own = yours ? this.turn() : null,
      tag = !moves && this.stills[p.k].tag,
      // two sentences over one picture: it stays
      stays = (step) => near(step) !== undefined && this.stills[near(step)].at === this.stills[p.k].at;
    return {
      cam: { x: 0, y: 0, zoom: 1 },
      v: mix(p.from, p.to, part(t, p.a, p.z)),
      moves,
      piece: p,
      // the still that stands over the video, and how strongly
      over: moves ? null : { k: p.k, a: (n === 0 || stays(-1) ? 1 : part(t, p.a, p.a + SOFT)) * (stays(1) ? 1 : 1 - part(t, p.z - SOFT, p.z)) },
      // where there is no video: from one still to the next
      slides: moves ? { from: near(-1) ?? 0, to: near(1) ?? this.stills.length - 1, u: glide(t, p.a, Math.min(p.z, p.a + 0.9)) } : { from: p.k, to: p.k, u: 1 },
      tag: tag ? { ...tag, alpha: glide(t, p.a + 0.1, p.a + 0.5) * (1 - glide(t, p.z - 0.3, p.z)) } : null,
      picture: own?.picture ?? null,
      say: yours ? { text: own.say, alpha: 1, key: own.say } : saying(this.lines, t),
    };
  }
}

/** Plays it. In the room lies one element with the video, two stills over it, the picture of "Your turn" and one label. */
export class Reel extends Player {
  constructor(film, host) {
    super(film, host);
    const box = (this.box = document.createElement('div'));
    box.className = 'reel';
    box.innerHTML = '<video muted playsinline disablepictureinpicture preload="auto" tabindex="-1"></video><img alt=""><img alt=""><img alt="" class="yours"><p></p>';
    [this.video, this.under, this.upper, this.yours, this.tag] = box.children;
    this.video.muted = true;
    host.room.append(box);
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', className: 'why', textContent: 'Show me why', onclick: () => this.begin() });
    host.el.querySelector('main').prepend(b);
    // without a hand on it, the arrows move the marble
    film.key = (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key];
      if (!by || !film.hand || !(this.opening || this.t >= this.end)) return false;
      film.hand.value = +film.hand.value + by;
      film.hand.oninput();
      return true;
    };
    film.tap = () => this.opening; // a click beside the marble starts nothing
    this.pics = new Map();
    this.stuck = 0;
    if (!still.matches) this.video.src = film.folder + 'reel.mp4';
    for (const e of ['seeked', 'canplay']) this.video.addEventListener(e, () => this.open && this.wake(true));
    // a server that cannot send a part of a file lets nobody jump in it: then all of it is fetched first
    this.video.addEventListener('loadedmetadata', async () => {
      const { seekable, src } = this.video;
      if (src.startsWith('blob:') || (seekable.length && seekable.end(0) > 0)) return;
      const all = await fetch(src).then((r) => r.blob(), () => null);
      if (all) this.video.src = URL.createObjectURL(all);
    });
    this.video.addEventListener('error', () => ((this.broken = true), this.wake(true)));
  }
  /** Puts a picture into an element once it is there; true if it is the one that shows. */
  load(name) {
    let p = this.pics.get(name);
    if (!p) {
      p = new Image();
      p.onload = () => this.open && this.wake(true);
      p.src = this.film.folder + name + '.webp';
      this.pics.set(name, p);
    }
    return p.complete && p.naturalWidth > 0;
  }
  put(e, name, alpha) {
    const here = name !== null && this.load(name);
    if (here && e.dataset.name !== name) {
      e.src = this.pics.get(name).src;
      e.dataset.name = name;
    }
    const a = here ? alpha : 0;
    if (e.shown !== a) e.style.opacity = e.shown = a;
    return here;
  }
  /** The page opens with the thing itself: nothing plays until the visitor asks why. */
  set opening(on) {
    this.opens = on;
    this.host.el.toggleAttribute('data-opening', on);
  }
  get opening() {
    return this.opens;
  }
  /** Its question stands there as long as it lies open. */
  get named() {
    return this.opening ? 1 : 0;
  }
  /** n: a part of the film; below 0: the thing itself, before the film. */
  start(n, from) {
    this.box.classList.remove('turning');
    document.documentElement.toggleAttribute('data-town', true);
    this.opening = n < 0;
    super.start(Math.max(0, n), n < 0 ? from && { titled: from.titled } : { titled: true });
    if (n < 0) {
      this.playing = false;
      this.t = 0; // also for those who want no motion
      this.marks();
    } else this.wait = from && !still.matches ? 700 : 0;
  }
  begin() {
    this.opening = false;
    this.chapter = -1; // its address is the film's now
    if (still.matches) this.go(0);
    else {
      title.rise(this.h1);
      this.t = TITLE - 1.1; // so long the question goes up and the first picture comes
      this.play(true);
    }
    this.host.bar.querySelector('button').focus({ preventScroll: true });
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
  play(on) {
    if (this.opening) return this.begin();
    super.play(on);
  }
  stop() {
    super.stop();
    this.video.pause();
    document.documentElement.toggleAttribute('data-town', false);
  }
  size() {}
  steady() {
    return false;
  }
  picture() {
    return this.box;
  }
  resize() {
    super.resize();
    const [a, ...more] = this.film.places;
    this.box.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px`;
    [this.small, this.large] = more.map((b) => `translate(${b.x - a.x}px,${b.y - a.y}px) scale(${b.w / a.w})`);
    this.lies = null;
  }
  show(s) {
    const { video, film } = this,
      picture = this.opening ? film.turn().picture : s.picture,
      going = this.playing && !this.run_ && !(this.wait > 0),
      ready = video.readyState > 1 && !this.broken;
    if (going && s.moves && ready && !video.seeking) {
      this.stuck = 0;
      if (video.paused) {
        if (Math.abs(video.currentTime - s.v) > 0.06) video.currentTime = s.v;
        video.play().catch(() => (this.broken = true)); // it may not play by itself here: then the stills do it
      } else {
        // the video has its own clock: the film follows it
        const late = video.currentTime - s.v;
        if (Math.abs(late) > 0.5) video.currentTime = s.v;
        else if (Math.abs(late) > 0.05) this.t = clamp(this.t + late, s.piece.a, s.piece.z);
      }
    } else {
      if (!video.paused) video.pause();
      if (ready && !video.seeking && Math.abs(video.currentTime - s.v) > 0.015) video.currentTime = s.v;
    }
    // the video is there if it can show this moment; a slow one is waited for a little, then the stills go on without it
    const now = performance.now();
    if (going && s.moves && !ready && !this.broken && !still.matches) {
      this.stuck ||= now;
      if (now - this.stuck < 4000) this.t = s.piece.a;
    }
    const slides = still.matches || !ready;
    if (slides) {
      const { from, to, u } = s.slides;
      this.put(this.under, `still-${from + 1}`, 1);
      this.put(this.upper, `still-${to + 1}`, u);
    } else {
      this.put(this.under, null, 0);
      this.put(this.upper, s.over && `still-${s.over.k + 1}`, still.matches ? 1 : (s.over?.a ?? 0));
    }
    video.style.visibility = slides ? 'hidden' : '';
    // the next ones are fetched before they are wanted
    const k = s.over?.k ?? s.slides.to;
    for (const j of [k + 1, k + 2]) if (film.stills[j]) this.load(`still-${j + 1}`);
    if (film.stills.length - k < 3 || picture) film.ahead?.forEach((name) => this.load(name));
    this.put(this.yours, picture ?? this.yours.dataset.name ?? null, picture ? 1 : 0);
    const lies = this.opening ? 'large' : picture ? 'small' : 'none';
    if (this.lies !== lies) {
      this.box.classList.toggle('turning', !!this.lies);
      this.lies = lies;
      this.box.style.transform = this[lies] ?? 'none';
    }
    const { tag } = this;
    if (s.tag) {
      if (tag.textContent !== s.tag.text) tag.textContent = s.tag.text;
      tag.style.left = `${100 * s.tag.at[0]}%`;
      tag.style.top = `${100 * s.tag.at[1]}%`;
    }
    tag.style.opacity = s.tag?.alpha ?? 0;
    return null;
  }
}
