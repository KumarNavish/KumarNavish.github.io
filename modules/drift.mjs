/* The pizza. data/drift/:
 *  photos.webp  160 px squares, 20 to a row: 260 of the 1,440 photos that the search looks through, the 30 pizzas the AI learned
 *               from, and one photo of each of the 20 dishes it learned later, in that order
 *  large.webp   three of them, 512 px: the first pizza, the one that we follow, a tart
 *  drift.json   names, kind[photo]: its name; left[lesson]: the 60 nearest to the stored average after 4, 8 ... 24 dishes;
 *               moved: the 60 nearest to the average that was moved with 20 kept photos, after the last lesson; kept: which 20 of the 30;
 *               way[k]: the photos that come into or go out of the 60 nearest between k and k + 1 hundredths of the straight way from
 *               one average to the other; at[lesson]: x, y of the 260 photos for the picture; radius: of the circle; step: the way of the pin.
 * Illustration: a small network trained for this page, one run, with the paper's procedure. */
import { $, load, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { pins } from './pin.mjs';
import { Pizza } from './drift-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'drift',
  key: 'r',
  stills: [
    'An AI saw 30 pizzas. It keeps one mark, not the photos.',
    'Search for pizza: of the 60 nearest photos, 22 are pizza.',
    'Each new dish changes how it sees everything. The mark stays, and now only 16 of the 60 are pizza.',
    'Keep 20 old photos: they show where the mark belongs now. 28 of the 60 are pizza.',
  ],
  async load(stage) {
    const image = async (f) => createImageBitmap(new Blob([await load(`drift/${f}.webp`)], { type: 'image/webp' })),
      [D, photos, large] = await Promise.all([loadJSON('drift/drift.json'), image('photos'), image('large')]),
      film = new Pizza(D),
      part = (img, s, k, row) => (c, w, h) => c.drawImage(img, (k % row) * s, Math.floor(k / row) * s, s, s, 0, 0, w, h);
    pins(stage);
    const small = stage.pictures(0, { width: 160, count: D.kind.length }),
      big = stage.pictures(1, { width: 512, count: 3 }),
      flag = stage.pictures(2, { width: 276, height: 120, count: 3 });
    D.kind.forEach((_, i) => small.set(i, part(photos, 160, i, 20)));
    for (let k = 0; k < 3; k++) big.set(k, part(large, 512, k, 3));
    ['pizza', 'old', 'new'].forEach((name, k) =>
      flag.set(k, (c, w, h) => {
        c.fillStyle = k ? '#3f5bc0' : '#cf3517';
        c.font = '400 92px Fraunces';
        c.textAlign = 'center';
        c.fillText(name, w / 2, h * 0.7);
      }),
    );
    for (const s of [small, big, flag]) s.ready();
    film.big = [0, 1, 2].map((k) => big.at(k));
    film.flag = [0, 1, 2].map((k) => flag.at(k));
    film.entered = (player) => {
      film.speak = () => {
        document.getElementById('r-live').textContent = film.told().replace(/<[^>]*>/g, '');
        player.wake(true);
      };
      $('#r-turn').onclick = () => film.pull(film.hand.q > 0.5 ? 0 : 1);
    };
    return film;
  },
});
