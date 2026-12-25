// The page around a film: going in from its moving picture on the home page without a cut and out again, the address, and the player.
import { $, hash, setHash, still, toProject, arrived, toHome, goBack } from './frame.mjs';
import { stage } from './stage.mjs';
import { Player } from './film.mjs';
import { rest } from './home.mjs';
import { back } from './rooms.mjs';
import { known } from './known.mjs';

/** Can this browser draw at all? Asked once, and the surface is given back. */
let can;
const draws = () => {
  if (can === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2');
    can = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return can;
};
/**
 * id: of the work; key: the letter of its elements;
 * stills: the sentences of the chapters, for browsers that cannot draw the film; their pictures are data/<id>/still-1.webp and so on;
 * reel: true for a film made of pictures: it needs no stage, load() is then told the room it stands in;
 * town: true for a film on the table of town.mjs (town-film.mjs says what that is)
 * front(): optional: the model that lies before a film of the stage (front.mjs says what that is)
 * load(stage): fetches the data, fills the stage's pictures and gives back the film (film.mjs says what that is). Besides, a film has
 *   door             { x, y, w, z }: place and width of its first thing (z: how high it lies, if it does not lie on the floor);
 *                    over it the camera comes in
 *   player           optional: what plays it, if it is not drawn on the stage but made of pictures (Reel of reel.mjs)
 *   entered(player)  optional: the page's own controls
 */
export function filmPage({ id, key, load, front, stills = [], reel = false, town = false }) {
  const el = $(`#${id}-page`),
    part = (name) => document.getElementById(`${key}-${name}`),
    room = $('#room');
  let film, player, own, route;
  reel ||= town; // neither needs the stage

  /** n: the chapter, or -1: the model before the film; from: what begin() of rooms.mjs gave, if its picture is already growing. */
  function enter(n, from) {
    if (player.open) return player.go(n);
    if (el.hidden) toProject(el, false, () => true);
    if (film) {
      document.documentElement.classList.add('filming');
      room.className = 'stage film';
      room.style.translate = '';
      room.toggleAttribute('data-reel', reel);
      room.toggleAttribute('data-town', town || !!player.front);
      if (!room.contains(stage().canvas)) room.append(stage().canvas);
      if (!reel) stage().guest = own;
      film.onstage?.();
    }
    // the window's size is told first: the door may depend on it
    const free = film?.frame(document.documentElement.clientWidth, innerHeight),
      start = film && from ? { ...from.from({ door: film.door, at: (...a) => film.at(...a), free }), titled: from.titled } : null;
    if (!film) from?.stop?.();
    rest();
    player.start(n, start);
    arrived(el, !!from);
  }
  function leave() {
    if (!player.open) return;
    part('about').close();
    player.stop();
    document.documentElement.classList.remove('filming');
    document.documentElement.classList.toggle('returning', !!film && !still.matches); // the words come after the film has gone
    toHome(el);
    back(id, !!film);
  }
  /** To another film without the home page: what the next one needs to come from here. The picture stays until it does. */
  function pass() {
    const { state, free } = player;
    part('about').close();
    el.classList.add('off');
    setTimeout(() => (el.hidden = true), 260);
    player.stop();
    return film && !reel && state && !still.matches ? { from: () => ({ cam: state.cam, free, floor: 1, state, film: own }) } : null;
  }
  /* ---------- where the browser cannot draw the room: one picture and one sentence for each chapter ---------- */
  function plain() {
    let open = false;
    const list = document.createElement('ol');
    list.className = 'stills';
    list.innerHTML = stills.map((s, i) => `<li><img src="data/${id}/still-${i + 1}.webp" width="1080" height="525" alt=""><p>${s.say ?? s} ${s.also ?? ''}</p></li>`).join('');
    part('say').remove();
    el.querySelector('.foot').before(list, el.querySelector('.keep'));
    el.setAttribute('data-plain', '');
    player = {
      get open() {
        return open;
      },
      go: (n) => list.children[n]?.scrollIntoView(),
      start(n) {
        open = true;
        if (n > 0) this.go(n);
      },
      stop: () => (open = false),
      state: null,
    };
  }
  async function start(f) {
    route = f;
    part('back').onclick = goBack(() => route());
    const about = part('about');
    part('open').onclick = () => about.showModal();
    part('on').onclick = () => player.onward?.();
    about.onclick = (e) => e.target === about && about.close(); // beside it
    if (!reel) {
      if (!stage().gl) return plain();
      await document.fonts.load('20px Fraunces');
      stage().letters ?? stage().type('Fraunces');
      own = stage().own();
    }
    if (town) {
      if (!draws()) return plain();
      await Promise.all(['400', '600'].map((w) => document.fonts.load(w + ' 40px Fraunces')));
    }
    film = await load(own ?? room);
    const host = {
      el,
      own,
      room,
      say: part('say'),
      live: part('live'),
      bar: part('bar'),
      onchapter(k) {
        const u = player.opening ? `#${id}` : `#${id}/${k + 1}`;
        if (hash() !== u) setHash(u, 1);
      },
      onend: () => known.learn(id),
      ondraw: (state, seen) => film.drawn?.(state, seen),
    };
    player = el.player = new (film.player ?? Player)(film, host);
    film.entered?.(player);
    if (front) {
      const [{ Fronted }, model] = await Promise.all([import('./front.mjs'), front(), ...['400', '500', '600'].map((w) => document.fonts.load(w + ' 40px Fraunces'))]);
      player = el.player = new Fronted(player, model, host);
      model.entered?.(player.front);
    }
  }
  return { start, enter, leave, pass, isOpen: () => !!player?.open };
}
