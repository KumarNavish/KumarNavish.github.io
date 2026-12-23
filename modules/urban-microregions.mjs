/* The page of the paper on delivery vehicles in the micro-regions of a city: Boston and its stops.
 * data/published.json, boston: x, y, k (0 city streets, 1 residential ones) and p (share of long stops) of 795 pieces, read off Figure 1;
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
    'A van brings parcels in Boston. In this piece of the city, 59 of 100 stops take longer than 2½ minutes: the red ones.',
    'Boston, in 795 pieces. The redder, the more stops are long.',
    'In order: few long stops mostly in residential streets, many mostly in big city streets.',
    '100 stops: 2h 38 in residential streets, 4h 05 in the city.',
  ],
  async load(stage) {
    const [{ boston }, lines] = await Promise.all([loadJSON('published.json'), load('streets.bin')]),
      film = new Deliveries(boston),
      lists = streets(lines);
    film.onstreets(lists);
    film.layer = new City(stage, film.order.map((j) => lists[j]));
    stage.add(film.layer);
    return film;
  },
});
