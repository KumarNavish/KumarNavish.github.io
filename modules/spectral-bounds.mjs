/* The page of the paper "Bounds for the extremal eigenvalues of gain Laplacian matrices": seven guests of a party, and how many are wrong. */
import { filmPage } from './film-page.mjs';
import { beats, Guests } from './town-guests.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'spectral-bounds',
  key: 'l',
  town: true,
  stills: beats,
  async load() {
    const film = new Guests(),
      { entered } = film;
    film.entered = (player) => entered.call(film, player, document.getElementById('l-live'));
    return film;
  },
});
