// The page around a film: going in from the sheet of the home page without a cut and out again, the address, and the player.
import { $, hash, setHash, still, toProject, arrived, toHome, goBack } from './frame.mjs';
import { stage } from './stage.mjs';
import { Player } from './film.mjs';
import { back, rest } from './home.mjs';
import { known } from './known.mjs';

/**
 * id: of the work; key: the letter of its elements;
 * stills: the sentences of the chapters, for browsers that cannot draw the film; their pictures are data/<id>/still-1.webp and so on;
 * load(stage): fetches the data, fills the stage's pictures and gives back the film (film.mjs says what that is). Besides, a film has
 *   door             { x, y, w, z }: place and width of its first thing (z: how high it lies, if it does not lie on the floor;
 *                    fade: when the card goes, two parts of the way), into which the card of the home sheet turns
 *   entered(player)  optional: the page's own controls
 */
export function filmPage({ id, key, load, stills = [] }) {
  const el = $(`#${id}-page`),
    part = (name) => document.getElementById(`${key}-${name}`),
    room = $('#room');
  let film, player, own, route;

  /** n: the chapter; from: what begin() of home.mjs gave, if the sheet is already on its way here. */
  function enter(n, from) {
    if (player.open) return player.go(n);
    if (el.hidden) toProject(el, false, () => true);
    if (film) {
      document.documentElement.classList.add('filming');
      room.className = 'stage film';
      room.style.translate = '';
      if (!room.contains(stage().canvas)) room.append(stage().canvas);
      stage().guest = own;
      film.onstage?.();
      // the window's size is told first: the door may depend on it
      film.frame(document.documentElement.clientWidth, innerHeight);
    }
    const start = film && from ? { ...from.from(film.door), titled: from.titled } : null;
    rest();
    player.start(n, start);
    arrived(el, !!from);
  }
  function leave() {
    if (!player.open) return;
    const { state, free } = player;
    part('about').close();
    player.stop();
    document.documentElement.classList.remove('filming');
    document.documentElement.classList.toggle('returning', !!film && !still.matches); // the words come after the film has gone
    toHome(el);
    if (film) back(id, state && { state, free, door: film.door });
  }
  /** To another film without the home page: what the next one needs to come from here. The picture stays until it does. */
  function pass() {
    const { state, free } = player;
    part('about').close();
    el.classList.add('off');
    setTimeout(() => (el.hidden = true), 260);
    player.stop();
    return film && state && !still.matches ? { from: () => ({ cam: state.cam, free, floor: 1, state, film: own }) } : null;
  }
  /* ---------- where the browser cannot draw the room: one picture and one sentence for each chapter ---------- */
  function plain() {
    let open = false;
    const list = document.createElement('ol');
    list.className = 'stills';
    list.innerHTML = stills.map((s, i) => `<li><img src="data/${id}/still-${i + 1}.webp" width="1080" height="525" alt=""><p>${s}</p></li>`).join('');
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
        if (n) this.go(n);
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
    if (!stage().gl) return plain();
    await document.fonts.load('20px Fraunces');
    stage().letters ?? stage().type('Fraunces');
    own = stage().own();
    film = await load(own);
    player = el.player = new Player(film, {
      el,
      own,
      say: part('say'),
      live: part('live'),
      bar: part('bar'),
      onchapter(k) {
        const u = `#${id}/${k + 1}`;
        if (hash() !== u) setHash(u, 1);
      },
      onend: () => known.learn(id),
      ondraw: (state, seen) => film.drawn?.(state, seen),
    });
    film.entered?.(player);
  }
  return { start, enter, leave, pass, isOpen: () => !!player?.open };
}
