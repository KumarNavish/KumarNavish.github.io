/* The pizza. data/drift/:
 *  photos.webp  160 px squares, 20 to a row: the 260 of the 1,440 photos looked through that ever come near the pin, the 30 pizzas the AI learned
 *               from, and one photo of each of the 20 dishes it learned later, in that order
 *  large.webp   the first pizza, 512 px
 *  drift.json   names, kind[photo]: its name; left[lesson]: the 60 nearest to the stored average after 4, 8 ... 24 dishes;
 *               moved: the 60 nearest to the average that was moved with 20 kept photos, after the last lesson; kept: which 20 of the 30;
 *               at: x, y of the 260 photos before the new dishes and after them; table: the same two as they lie on the
 *               table, none over another (scripts/pizza-table.mjs); radius: of the circle; step: the way of the pin;
 *               hand: ten of the kept photos, for the visitor; along: how far each alone takes the pin on its way; start, by: how alike each
 *               of the 260 is to the pin at first, and what an old photo adds, in whole numbers (drift-film.mjs, closest); fresh: how many
 *               of the 60 are pizza when all 30 are shown again.
 * Illustration: a small network trained for this page, one run, with the paper's procedure. */
import { $, load, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { pins } from './pin.mjs';
import { Pizza } from './drift-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'drift',
  key: 'r',
  stills: [
    'An AI has seen 30 photos of pizza. The pin marks what it thinks pizza looks like.',
    'Search for pizza and you get the closest 60 photos. 22 of them are pizza.',
    'Then it learns 20 new dishes. All the photos move, but the pin stays where it was. Now only 16 of the 60 are pizza.',
    'Show it 20 old pizza photos again, and the pin moves to where the pizzas are. Now 28 of the 60 are pizza.',
  ],
  async load(stage) {
    const image = async (f) => createImageBitmap(new Blob([await load(`drift/${f}.webp`)], { type: 'image/webp' })),
      [D, photos, large] = await Promise.all([loadJSON('drift/drift.json'), image('photos'), image('large')]),
      film = new Pizza(D),
      part = (img, s, k, row) => (c, w, h) => c.drawImage(img, (k % row) * s, Math.floor(k / row) * s, s, s, 0, 0, w, h);
    pins(stage);
    const small = stage.pictures(0, { width: 160, count: D.kind.length }),
      big = stage.pictures(1, { width: 512, count: 1 }),
      flag = stage.pictures(2, { width: 276, height: 120, count: 1 });
    D.kind.forEach((_, i) => small.set(i, part(photos, 160, i, 20)));
    big.set(0, part(large, 512, 0, 1));
    flag.set(0, (c, w, h) => {
      c.fillStyle = '#cf3517';
      c.font = '400 92px Fraunces';
      c.textAlign = 'center';
      c.fillText('pizza', w / 2, h * 0.7);
    });
    for (const s of [small, big, flag]) s.ready();
    film.big = [big.at(0)];
    film.flag = flag.at(0);
    film.entered = (player) => {
      film.speak = () => {
        document.getElementById('r-live').textContent = film.told().replace(/<\/?b>/g, '');
        player.wake(true);
      };
      $('#r-turn').onclick = () => film.another();
    };
    return film;
  },
});
