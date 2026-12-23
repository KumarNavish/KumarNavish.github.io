/* The page of the paper "Normalized Laplacians for gain graphs": clocks and round trips. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Globe } from './globe.mjs';
import { Trips } from './trips-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'gain-graphs',
  key: 'g',
  stills: [
    'You fly round the world and turn your watch in every city, as a note tells you. Home again it says 12:10, but it is 10:10. One of the notes is old.',
    'All 160 round trips at once: after 80 your watch is wrong.',
    'One number knows it without flying. It is 0 only when every trip agrees.',
  ],
  async load(stage) {
    const film = new Trips();
    film.layer = new Globe(stage, await loadJSON('world.json'), film.ways);
    stage.add(film.layer);
    // a slip of paper, for a note that is right and for one that is wrong
    film.onstage = () => {
      const set = stage.pictures(0, { width: 304, height: 152, count: 2 });
      ['#3f5bc0', '#cf3517'].forEach((colour, i) =>
        set.set(i, (c, w, h) => {
          c.strokeStyle = colour;
          c.lineWidth = 7;
          c.beginPath();
          c.roundRect(3, 3, w - 6, h - 6, 14);
          c.stroke();
        }),
      );
      set.ready();
    };
    film.entered = (player) => {
      $('#g-turn').onclick = () => {
        film.next();
        player.wake(true);
      };
    };
    return film;
  },
});
