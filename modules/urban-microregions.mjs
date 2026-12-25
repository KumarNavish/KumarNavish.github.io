/* The page of the paper on delivery vehicles in the micro-regions of a city: Boston and its stops.
 * data/published.json, boston: x, y, k (0 busy city, 1 homes) and p (share of long stops) of 795 areas, read off Figure 1;
 * data/streets.bin: their streets, see published-maths.mjs. */
import { $, load, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { streets } from './published-maths.mjs';
import { CityFilm } from './town-city-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'urban-microregions',
  key: 'u',
  town: true,
  stills: [
    'A delivery van has 100 parcels for today. Will the day be long enough? Among quiet homes, it parks at the door. This stop takes one minute.',
    'In the busy city, no parking is free: over four minutes. Could a map warn us?',
    'The van can try a few areas of Boston. The higher a block, the more stops take long there. But Boston has 795 areas: too many to try.',
    'Look again at the busy area: many tall houses, and only three parking places. Such streets often have long stops, and a free map shows them.',
    'So the map alone sorts Boston into two kinds: quiet homes, here blue, and busy city, here red.',
    'A computer learned from planned times where stops take long, and guessed it elsewhere.',
    'In areas it had never seen, the map explained more than half of the differences: 55 of 100.',
    'So we can often expect slow areas, and plan fewer parcels there.',
  ],
  async load() {
    const [{ boston }, lines] = await Promise.all([loadJSON('published.json'), load('streets.bin')]),
      film = new CityFilm(boston, streets(lines));
    film.entered = (player) => {
      // where the van stands is told to those who do not see it
      let told = film.told();
      film.drawn = () => {
        if (film.mode === 'open' && !film.van.held && film.van.u >= 1 && told !== film.told()) $('#u-live').textContent = told = film.told();
      };
      $('#u-plan').onclick = () => (film.key({ key: 'm' }), player.wake(true));
    };
    return film;
  },
});
