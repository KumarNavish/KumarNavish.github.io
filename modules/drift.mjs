/* The pizza. data/drift/:
 *  photos.webp  160 px squares, 20 to a row: the 260 of the 1,440 photos looked through that ever come near the pin, the 30 pizzas the AI learned
 *               from, and one photo of each of the 20 dishes it learned later, in that order
 *  large.webp   three of them, 512 px: the first pizza, the one that we follow, a tart
 *  drift.json   names, kind[photo]: its name; left[lesson]: the 60 nearest to the stored average after 4, 8 ... 24 dishes;
 *               moved: the 60 nearest to the average that was moved with 20 kept photos, after the last lesson; kept: which 20 of the 30;
 *               at[lesson]: x, y of the 260 photos for the picture; radius: of the circle; step: the way of the pin;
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
    'An AI has seen 30 pizzas. It puts a pin: its idea of pizza.',
    'Search for pizza: of the 60 closest photos, 22 are pizza.',
    'It learns new dishes. Everything moves, only the pin stays behind. Now only 16 of the 60 are pizza.',
    'Show it 20 old photos again: the pin finds its place. 28 of the 60 are pizza, more than the first 22: the AI sees better now.',
  ],
  async load(stage) {
    const image = async (f) => createImageBitmap(new Blob([await load(`drift/${f}.webp`)], { type: 'image/webp' })),
      [D, photos, large] = await Promise.all([loadJSON('drift/drift.json'), image('photos'), image('large')]),
      film = new Pizza(D),
      part = (img, s, k, row) => (c, w, h) => c.drawImage(img, (k % row) * s, Math.floor(k / row) * s, s, s, 0, 0, w, h);
    pins(stage);
    const small = stage.pictures(0, { width: 160, count: D.kind.length }),
      big = stage.pictures(1, { width: 512, count: 3 }),
      flag = stage.pictures(2, { width: 276, height: 120, count: 2 });
    D.kind.forEach((_, i) => small.set(i, part(photos, 160, i, 20)));
    for (let k = 0; k < 3; k++) big.set(k, part(large, 512, k, 3));
    flag.set(0, (c, w, h) => {
      c.fillStyle = '#cf3517';
      c.font = '400 92px Fraunces';
      c.textAlign = 'center';
      c.fillText('pizza', w / 2, h * 0.7);
    });
    flag.set(1, (c, w, h) => {
      c.fillStyle = '#3f5bc0';
      c.fillRect(0, 0, w, h);
    });
    for (const s of [small, big, flag]) s.ready();
    film.big = [0, 1, 2].map((k) => big.at(k));
    film.flag = [flag.at(0), flag.at(1)];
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
