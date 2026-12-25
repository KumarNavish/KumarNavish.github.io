/* A model on the table of town.mjs that lies before a film of the stage: the visitor has it in the hand at once, under the question; "Show me why" lets it fade
 * into the film. The model is a TownFilm (town-film.mjs) without movements of its own; its mode is always 'open'. For film-page.mjs the two are one player. */
import { still } from './frame.mjs';
import { title } from './film.mjs';
import { TownFilm, TownPlayer } from './town-film.mjs';

/** The model. See TownFilm for what it may have; besides, told(): what is read aloud when something was moved. */
export class Model extends TownFilm {
  constructor(beats = []) {
    super(beats);
  }
}
const FADES = 900,
  SKIP = 0.9; // the question has been read: the film starts a little later than at its question

class Hand extends TownPlayer {
  /** Its hands lie on a sheet of their own over the page, so that the film under it feels nothing. */
  hands() {
    const { host } = this,
      veil = (this.veil = document.createElement('div'));
    veil.className = 'veil';
    host.el.prepend(veil);
    this.host = { ...host, el: veil };
    super.hands();
    this.host = host;
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'dblclick', 'wheel']) veil.addEventListener(n, (e) => e.stopPropagation());
  }
  begin() {
    this.host.why();
  }
  loop(now) {
    super.loop(now);
    if (this.raf || !this.open) return;
    // it rests: what has changed is told to those who do not see it
    const s = this.film.told?.();
    if (s && this.heard !== undefined && s !== this.heard) this.host.live.textContent = s;
    this.heard = s ?? this.heard;
  }
}

export class Fronted {
  /** film: the player of the film; host: as for a player. */
  constructor(film, model, host) {
    Object.assign(this, { player: film, model });
    const bar = document.createElement('div'),
      say = document.createElement('p');
    this.front = new Hand(model, { ...host, bar, say, onend: undefined, ondraw: undefined, why: () => this.why() });
  }
  get open() {
    return this.front.open || this.player.open;
  }
  get film() {
    return this.player.film;
  }
  get state() {
    return this.front.open ? null : this.player.state;
  }
  get free() {
    return this.player.free;
  }
  get opening() {
    return this.front.open;
  }
  /** n: a part of the film; below 0: the model. */
  start(n, from) {
    const { front, player } = this;
    if (n >= 0) {
      front.box.remove();
      player.named = undefined; // nobody has read its question yet
      return player.start(n, from);
    }
    front.box.getAnimations().forEach((a) => a.cancel());
    front.start(n, from);
  }
  stop() {
    if (this.front.open) this.front.stop();
    else this.player.stop();
  }
  go(n) {
    if (n < 0) {
      if (this.front.open) return;
      this.player.stop();
      return this.start(n);
    }
    if (!this.front.open) return this.player.go(n);
    if (!n) return this.why();
    this.front.stop(); // another part was asked for: there at once
    this.start(n);
  }
  onward() {
    this.player.onward();
  }
  wake(must) {
    (this.front.open ? this.front : this.player).wake(must);
  }
  /** The model goes over into the film. */
  why() {
    const { front, player } = this,
      { box } = front;
    front.opening = false;
    title.show(0);
    if (!still.matches) title.el.animate({ opacity: [1, 0] }, 350);
    front.stop();
    player.named = 0;
    player.chapter = -1; // its address is the film's now
    player.start(0, { titled: true });
    if (!still.matches) {
      player.t = SKIP;
      player.wait = 0.55 * FADES;
      box.animate({ opacity: [1, 0] }, { duration: FADES, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => !front.open && box.remove(), () => {});
    } else box.remove();
    player.host.bar.querySelector('button').focus({ preventScroll: true });
  }
}
