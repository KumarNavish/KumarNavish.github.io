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
import { Pizza } from './drift-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'drift',
  key: 'r',
  stills: [
    'An AI has seen 30 photos of pizza. Similar photos lie close together, and the pin marks the middle of the pizzas: all it remembers.',
    'Then it learns 20 new dishes. They change how it sees every photo, but the pin stays at the old place. Of the 60 photos closest to it, 16 are pizza. Before, it was 22.',
    'Moved like all other photos, the pin finds only 11 pizzas. Pizza moved its own way.',
    'Five old pizza photos were kept. They hint where the pizzas went, and the pin goes most of the way towards them. Now 26 of the 60 are pizza. The pin that stayed found 16.',
    'Now 100 dishes. The AI sees a photo and must name the dish. If the pins stay, 14 of 100 are right. With one old photo per dish, 32 are right if each dish is on its own, and 35 if it borrows from the others. With five, it is 37 and 40. All old photos give 41, so five are almost as good.',
  ],
  async load(stage) {
    const image = async (f) => createImageBitmap(new Blob([await load(`drift/${f}.webp`)], { type: 'image/webp' })),
      [D, photos, large, saved] = await Promise.all([loadJSON('drift/drift.json'), image('photos'), image('large'), image('saved')]),
      film = new Pizza(D),
      part = (img, s, k, row) => (c, w, h) => c.drawImage(img, (k % row) * s, Math.floor(k / row) * s, s, s, 0, 0, w, h);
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
