/* The 160 versions of a weather program. data/weather.json: every day of Seattle's weather from 2012 to 2015 (NOAA): wet, warm, snow.
 * data/natural-gradient/starts.json: 160 starts and their runs, written by scripts/rain-starts.mjs. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { RainFilm } from './town-rain-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'natural-gradient',
  key: 'n',
  town: true,
  stills: [
    'Will it rain at the wedding tomorrow? This weather program says 90%. We ask 160 versions of it: the more they agree, the surer it is. Now 40 say rain.',
    'So all 160 learn from the last 14 days, a little every round. After 50 rounds, 100 say rain. How long must they learn at most?',
    'After 220 rounds almost nothing changes. From another start, 134 say rain: almost the same. But nobody can try every start.',
    'Ten of them, side by side. However long they learn, how much they differ stays between these two brass wires.',
    'So every round takes at least a fixed share of what is still wrong. That is the red block. Each step of the stair is lower than the one before.',
    'So before they start, we can promise: at most 4,817 rounds.',
    'They needed 220. We proved such a promise for a fast method that works well.',
    'From 160 other starts, the promise held, too. Before we start, we know when we may stop.',
  ],
  async load() {
    const film = new RainFilm(...(await Promise.all([loadJSON('weather.json'), loadJSON('natural-gradient/starts.json')])));
    film.entered = (player) => {
      // what was pulled is told to those who do not see it
      let told = film.told();
      film.heard = () => {
        if (film.mode === 'open' && film.rests() && told !== film.told()) $('#n-live').textContent = told = film.told();
      };
      $('#n-learn').onclick = () => (film.let(), player.wake(true));
      $('#n-turn').onclick = () => (film.another(), player.wake(true));
    };
    return film;
  },
});
