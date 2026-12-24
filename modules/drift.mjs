/* The pizza. data/drift/:
 *  photos.webp  160 px squares, 20 to a row: the 200 of the 1,440 photos looked through that lie on the table, the 30 pizzas the AI learned from,
 *               and one photo of each of the 20 dishes it learned later, in that order
 *  large.webp   the first pizza, 512 px; saved.webp: the five saved ones, 360 px
 *  drift.json   names, kind[photo]: its name; radius: of the circle; found: the 60 closest to the pin before the new dishes (before) and after them: if the
 *               pin stays (stay), if it moves as all other photos did (others), if five saved pizza photos show the way too (five);
 *               ways: how far the pin would move in each case, and as each saved photo moved, measured, in the plane of the way of all others
 *               (first number) and the way of all 30 pizzas; saved: which of the 30 are the five; table: x, y of the 200 before and after the new
 *               dishes, as they lie on the table (scripts/pizza-table.mjs);
 *               dishes: right answers in 100 in the test with 100 dishes, for so many old photos for each dish (all: about 59), means of ten runs.
 * The photos and the counts of pizzas: a small network trained for this page, one run, with the paper's procedure. dishes: the paper. */
import { $, load, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { pins } from './pin.mjs';
import { Phone } from './phone.mjs';
import { Pizza } from './drift-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'drift',
  key: 'r',
  stills: [
    'You type pizza, and the app finds your pizza photos. It keeps similar photos close together and remembers one place for pizza, the red pin. Of the 60 photos closest to the pin, 22 are pizza. By luck it would be two or three.',
    'An update teaches the app 20 new dishes. Now it sees every photo a little differently, and every photo moves. But the remembered place stays. Now only 16 of the 60 closest photos are pizza.',
    'Moved like all other photos, the pin finds only 11 pizzas. So pizza did not move like the rest.',
    'Most old photos are deleted, but a few pizza photos were kept. Each shows where it went. One alone can mislead, because each photo also moves its own way.',
    'So we trust one photo a little, and five photos much more. With five old photos, the search finds 26 pizzas instead of 16.',
    'A test with 100 dishes. Left alone, 14 in 100 answers are right. Moved like all others, 29. With five old photos of each dish, 40. So a few old photos are enough to find the places again.',
  ],
  async load(stage) {
    const image = async (f) => createImageBitmap(new Blob([await load(`drift/${f}.webp`)], { type: 'image/webp' })),
      [D, photos, large, saved] = await Promise.all([loadJSON('drift/drift.json'), image('photos'), image('large'), image('saved')]),
      film = new Pizza(D),
      part = (img, s, k, row) => (c, w, h) => c.drawImage(img, (k % row) * s, Math.floor(k / row) * s, s, s, 0, 0, w, h);
    new Phone(stage);
    pins(stage);
    const small = stage.pictures(0, { width: 160, count: D.kind.length }),
      big = stage.pictures(1, { width: 512, count: 6 }),
      flag = stage.pictures(2, { width: 276, height: 120, count: 1 });
    D.kind.forEach((_, i) => small.set(i, part(photos, 160, i, 20)));
    big.set(0, part(large, 512, 0, 1));
    for (let k = 0; k < 5; k++) big.set(1 + k, part(saved, 360, k, 5));
    flag.set(0, (c, w, h) => {
      c.fillStyle = '#cf3517';
      c.font = '400 92px Fraunces';
      c.textAlign = 'center';
      c.fillText('pizza', w / 2, h * 0.7);
    });
    for (const s of [small, big, flag]) s.ready();
    film.big = Array.from({ length: 6 }, (_, k) => big.at(k));
    film.flag = flag.at(0);
    film.entered = (player) => {
      film.speak = () => {
        document.getElementById('r-live').textContent = film.told().replace(/<br>/g, ' ').replace(/<\/?b>/g, '');
        player.wake(true);
      };
      $('#r-turn').onclick = () => film.another();
    };
    return film;
  },
});
