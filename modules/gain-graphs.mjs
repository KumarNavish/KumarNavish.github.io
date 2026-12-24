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
    'You fly from Basel to New York, São Paulo and back. A note says how far two clocks are apart: New York is six hours earlier than Basel, and São Paulo two hours later than New York. Back home, your watch is one hour wrong.',
    'Now the clocks show the real time. One of the three notes is an hour off: this hour is red. When we turn one clock, the red hour only moves to the next line.',
    'Turn a clock: what one line loses, the other line gets.',
    'At best, each line keeps 20 minutes of red. One number says how much must stay. Zero means that all notes fit. Here it is 0.015. When the wrong note is corrected, it is 0.',
    'Eight cities have 160 round trips. The number is 0 exactly when all of them fit. We proved it for any cities joined by notes, so nobody must check trips one by one.',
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
