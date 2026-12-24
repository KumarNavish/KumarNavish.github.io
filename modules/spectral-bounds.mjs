/* The page of the paper "Bounds for the extremal eigenvalues of gain Laplacian matrices": seven guests of a party, and how many are wrong. */
import { $ } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { calls, others, seven } from './clocks.mjs';
import { Leave } from './leave-film.mjs';
import { Raised } from './raised.mjs';

/** A slip with the hours that somebody said. */
const slip = (text) => (c, w, h) => {
  c.fillStyle = '#fff';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#3f5bc0';
  c.font = `400 ${0.7 * h}px Fraunces`;
  c.textAlign = 'center';
  c.fillText(text, w / 2, 0.74 * h);
};
/** A name card. */
export const named = (name) => (c, w, h) => {
  c.fillStyle = '#e6ecfb';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#14182b';
  c.font = `400 ${0.52 * h}px Fraunces`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText(name, w / 2, 0.665 * h);
};

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'spectral-bounds',
  key: 'l',
  stills: [
    'A ring is gone, and a detective asks who came when. Ben came two hours after Anna, and Carla one hour after Ben. But Carla says: “I came six hours after Anna.” Someone must be wrong.',
    'Seven guests. When four are out, the rest agree. Were fewer enough? With 60 guests there are over a billion billion choices.',
    'One number says how much they disagree: 2.06. The more they disagree, the higher the table stands. At 0, all agree.',
    'Each guest who leaves lowers it by one step at most. After two steps it is still up. So at least three are wrong.',
    'Luis, Mei and Carla leave: the table is down. Fewer is impossible.',
    '160 other parties. Blue: the fewest who must leave, found by trying every choice. Red, our number, never says too many. So fewer is impossible.',
  ],
  async load(stage) {
    const film = new Leave();
    film.layer = new Raised(stage);
    stage.add(film.layer);
    film.onstage = () => {
      const all = [seven(), ...Array.from({ length: others }, (_, k) => calls(k))].flatMap((n) => n.city.map((c) => c.n)),
        cards = stage.pictures(0, { width: 312, height: 160, count: all.length }),
        slips = stage.pictures(1, { width: 232, height: 144, count: 3 });
      all.forEach((n, i) => cards.set(i, named(n)));
      film.sum.forEach((v, i) => slips.set(i, slip(`${Math.abs(v)} h`)));
      for (const set of [cards, slips]) set.ready();
    };
    film.entered = (player) => {
      $('#l-turn').onclick = () => {
        film.go();
        player.wake(true);
      };
    };
    return film;
  },
});
