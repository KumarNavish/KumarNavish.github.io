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
    'A van delivers parcels in Boston. In this area, 59 of 100 stops take longer than 2½ minutes. They are red.',
    'This is Boston in 795 small areas. Red areas have more long stops.',
    'Quick areas are mostly residential streets. Slow areas are mostly big city streets.',
    '100 typical residential stops take 2h 38. On big city streets they take 4h 05.',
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
