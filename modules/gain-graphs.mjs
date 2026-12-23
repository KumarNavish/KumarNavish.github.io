/* The page of the paper "Normalized Laplacians for gain graphs": clocks and round trips. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Globe } from './globe.mjs';
import { basel } from './clocks.mjs';
import { Trips } from './trips-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'gain-graphs',
  key: 'g',
  stills: [
    'You fly around the world. In every city a note says how far to turn your watch. Back home, your watch is two hours wrong. One note must be out of date.',
    'There are 160 round trips. After 80 of them your watch is wrong.',
    'Set the clocks to fit all notes best. One number shows how badly the notes disagree: 0.022. It is 0 only when everything fits.',
  ],
  async load(stage) {
    const film = new Trips();
    film.layer = new Globe(stage, await loadJSON('world.json'), film.ways);
    stage.add(film.layer);
    // every opening begins now, by the clock of Basel; and the paper tags: what a note can say, in ink and in red
    film.onstage = () => {
      film.depart(basel());
      const set = stage.pictures(0, { width: 256, height: 128, count: film.tags.length });
      film.tags.forEach(([text, red], i) =>
        set.set(i, (c, w, h) => {
          c.strokeStyle = red ? '#cf3517' : '#3f5bc0';
          c.lineWidth = 6;
          c.beginPath();
          c.roundRect(3, 3, w - 6, h - 6, 12);
          c.stroke();
          c.font = '500 72px Fraunces, serif';
          c.textAlign = 'center';
          c.fillStyle = red ? '#cf3517' : '#14182b';
          c.fillText(text, w / 2, h / 2 + 25);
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
