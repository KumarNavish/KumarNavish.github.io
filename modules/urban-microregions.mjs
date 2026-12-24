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
    'A delivery van has 100 parcels for today. Will the day be long enough? Among quiet homes, it parks at the door. This stop takes one minute.',
    'In the busy city, no parking is free: over four minutes. Could a map have warned us?',
    'A van has tried 3 small areas of Boston. But 792 are left, too many to try.',
    'So look at the busy area again: many tall houses, and only three parking places. Streets like this often have long stops. And they are drawn on every map.',
    'So the map alone sorts Boston into two kinds: quiet homes and busy city. Then a computer learned from planned times where stops take long, and guessed it elsewhere.',
    'In areas it had never seen, the map explained more than half of the differences in time. So we can often expect slow areas before we drive, and plan fewer parcels there.',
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
