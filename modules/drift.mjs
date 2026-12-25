/* The town of food photos. data/drift/:
 *  near.webp, far.webp   the 1,440 photos that are searched, 128 px squares (20 to a row) and 64 px squares (32 to a row), and at the end of the first the 20 new dishes
 *  kept.webp             pizza photos the program learned from, 256 px squares, 6 to a row: the five that were kept, five more, and seven others
 *  drift.json            names, kind[photo]: its name; the photos lie in the order in which they ever came near to the pin; near: which of the later ones
 *                        are in near.webp too (all pizzas); found: the 60 closest to the pin before the new dishes (before) and after them: if the pin stays
 *                        (stay), if it moves as all other photos did (others), if five kept pizza photos show the way too (five); ways: how far the pin would
 *                        move in each case, and as each kept photo moved, measured, in the plane of the way of all others (first number) and the way of all
 *                        pizzas; table: x, y of all photos before and after, in hundredths (scripts/pizza-table.mjs) */
import { load, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { PizzaTown, beats } from './town-pizza.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'drift',
  key: 'r',
  town: true,
  stills: beats,
  async load() {
    const image = async (f) => createImageBitmap(new Blob([await load(`drift/${f}.webp`)], { type: 'image/webp' })),
      [D, near, far, kept] = await Promise.all([loadJSON('drift/drift.json'), image('near'), image('far'), image('kept')]),
      film = new PizzaTown(D, { near, far, kept });
    film.entered = (player) => {
      const hand = document.getElementById('r-turn');
      // one step of the handle is one place of the marble
      hand.oninput = () => {
        film.move(Math.sign(hand.value - film.goes));
        player.wake(true);
      };
      film.drawn = () => (hand.value = film.goes);
    };
    return film;
  },
});
