/* The page of the paper on who answers hate, and who posts it. data/published.json: words: [topic, how often those write about it who answer hate, and those who post it], read off
 * Figure 6 of the group's 2018 preprint. */
import { loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Beam, beats } from './town-beam.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'interaction-dynamics',
  key: 'w',
  town: true,
  stills: beats,
  async load() {
    const film = new Beam((await loadJSON('published.json')).words),
      { entered } = film;
    film.entered = (player) => entered.call(film, player, document.getElementById('w-live'));
    return film;
  },
});
