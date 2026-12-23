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
    'You fly from Basel to New York, São Paulo and back. In every city a note says how far to turn your watch. Back home, your watch is one hour wrong. So one of the three notes is old.',
    'Now the clocks may be set as one likes. Red shows how far a note is off. Turn a clock, and the red only moves to the next line. It is still one hour.',
    'Turn a clock: what one line loses, the other line gets.',
    'At best, each line keeps 20 minutes. One number says how much stays: 0.015. When the old note is corrected, it is 0.',
    'Eight cities have 160 round trips. The number is 0 exactly when all of them fit. We proved it for any cities, so nobody must check trips one by one.',
  ],
  async load(stage) {
    const film = new Trips();
    film.layer = new Globe(stage, await loadJSON('world.json'), film.ways);
    stage.add(film.layer);
    // every opening begins now, by the clock of Basel; and the paper tags: what a note can say
    film.onstage = () => {
      film.depart(basel());
      const set = stage.pictures(0, { width: 176, height: 128, count: film.tags.length });
      film.tags.forEach((text, i) =>
        set.set(i, (c, w, h) => {
          c.strokeStyle = '#3f5bc0';
          c.lineWidth = 5;
          c.beginPath();
          c.roundRect(3, 3, w - 6, h - 6, 12);
          c.stroke();
          c.font = '500 72px Fraunces, serif';
          c.textAlign = 'center';
          c.fillStyle = '#14182b';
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
