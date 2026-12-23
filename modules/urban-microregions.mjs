/* The page of the paper on delivery vehicles in the micro-regions of a city: Boston and its stops.
 * data/published.json, boston: x, y, k (0 busy city, 1 homes) and p (share of long stops) of 795 areas, read off Figure 1;
 * data/streets.bin: their streets, see published-maths.mjs. */
import { load, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { streets } from './published-maths.mjs';
import { City } from './city.mjs';
import { Deliveries } from './city-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'urban-microregions',
  key: 'u',
  stills: [
    'A van stops twice. At the first door the stop takes one minute. At the second no parking is free, and it takes over four.',
    'These are 795 small areas of Boston. Where are stops slow?',
    'A van has tried three areas. The red ones have more long stops. 792 areas are left.',
    'A free map already shows parking places, houses, flats and wide roads. A computer learned from planned times which things mean long stops.',
    'The map alone gives two groups: homes in blue, city in red. The planned times differ: a typical stop takes 95 seconds in blue and 147 in red.',
    'The planned times agree with the map in about two of three areas. Before a van drives, the map shows slow areas. Plan fewer stops there, or test a bike.',
  ],
  async load(stage) {
    const [{ boston }, lines] = await Promise.all([loadJSON('published.json'), load('streets.bin')]),
      film = new Deliveries(boston),
      lists = streets(lines);
    film.onstreets(lists);
    film.layer = new City(stage, lists);
    stage.add(film.layer);
    return film;
  },
});
