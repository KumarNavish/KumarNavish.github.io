/* The page of the paper "Normalized Laplacians for gain graphs": clocks and round trips. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Globe } from './globe.mjs';
import { basel } from './clocks.mjs';
import { Phone } from './phone.mjs';
import { SHARE, Trips } from './trips-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'gain-graphs',
  key: 'g',
  stills: [
    'You fly round the world with a watch. A note tells you how to set it: New York is six hours behind Basel, so you turn the watch six hours back.',
    'The next flight says two hours later, the flight home five hours later. But back home, your watch is one hour wrong. How can we know if all notes fit?',
    'Here are the three cities and their notes. The wrong hour lies on one line. When we turn the clock of São Paulo, the hour only moves to the next line.',
    'Because what one line loses, the next gets, the hour can never leave the circle. It only goes round and round.',
    'So all clocks settle as well as they can. What stays, per note, is one number: here it is 0.015. When the wrong note is corrected, nothing red stays, and the number is 0.',
    'All eight cities make 160 round trips, and the number is 0 only when all of them fit. We proved it for all cities linked by notes. A phone that joins photos to one wide picture has the same problem: the number is 0 when all turns fit.',
  ],
  async load(stage) {
    const film = new Trips();
    film.layer = new Globe(stage, await loadJSON('world.json'), film.ways);
    stage.add(film.layer);
    new Phone(stage);
    // the wide view that a phone puts together: a photo that this site has already, cut into three
    const view = createImageBitmap(await (await fetch('data/memory/large/157.webp')).blob());
    // every opening begins now, by the clock of Basel; and the paper tags: what a note can say
    film.onstage = () => {
      film.depart(basel());
      const set = stage.pictures(0, { width: 176, height: 156, count: film.tags.length });
      film.tags.forEach((text, i) =>
        set.set(i, (c, w, h) => {
          c.strokeStyle = '#3f5bc0';
          c.lineWidth = 5;
          c.beginPath();
          c.roundRect(3, 3, w - 6, h - 6, 12);
          c.stroke();
          c.textAlign = 'center';
          c.fillStyle = '#14182b';
          const [much, way] = text.split('|');
          c.font = '500 72px Fraunces, serif';
          c.fillText(much, w / 2, way ? 74 : h / 2 + 25);
          c.font = '500 44px Fraunces, serif';
          c.fillText(way, w / 2, 124);
        }),
      );
      set.ready();
      const photos = stage.pictures(1, { width: 512, height: 568, count: 4 });
      view.then((v) => {
        for (let i = 0; i < 3; i++) photos.set(i, (c, w, h) => c.drawImage(v, ((i * (1 - SHARE)) / 2) * v.width, 0.03 * v.height, SHARE * v.width, 0.62 * v.width, 0, 0, w, h));
        photos.set(3, (c, w, h) => {
          c.fillStyle = '#3f5bc0';
          c.fillRect(0, 0, w, h);
        });
        photos.ready();
      });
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
