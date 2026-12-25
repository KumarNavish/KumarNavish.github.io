/* The page of the paper "Normalized Laplacians for gain graphs": clocks and round trips. */
import { loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { basel } from './clocks.mjs';
import { beats, Clocks } from './town-clocks.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'gain-graphs',
  key: 'g',
  town: true,
  stills: beats,
  async load() {
    const film = new Clocks(await loadJSON('world.json'), basel()),
      { entered } = film;
    film.entered = (player) => entered.call(film, player, document.getElementById('g-live'));
    return film;
  },
});
