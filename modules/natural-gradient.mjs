/* The 160 forecasters. data/weather.json: every day of Seattle's weather from 2012 to 2015 (NOAA): wet, warm, snow.
 * data/natural-gradient/starts.json: 160 starts and their runs, written by scripts/rain-starts.mjs. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { windows } from './windows.mjs';
import { grounds } from './ground.mjs';
import { prepare, Rain, WEEKS } from './rain-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'natural-gradient',
  key: 'n',
  stills: [
    'Will it rain at the wedding tomorrow? This weather program says 90%. How sure is it? We ask 160 versions: the more they agree, the surer it is.',
    'They disagree. So all 160 learn from the last 14 days, and change a little every round. After 50 rounds, 100 say rain. How long must they learn at most?',
    'After 220 rounds almost nothing changes. Another start ends almost the same: 134 say rain. But nobody can try every start.',
    'All 160 are now one ball. The better they fit the 14 days, the lower it lies. On the first ground, higher does not mean steeper. So the ball creeps, and we cannot promise an end. Then we only measure the spread of answers differently, and the same ground becomes a bowl. In a bowl, higher means steeper. So each round takes at least a fixed share of the height.',
    'So before it starts, we can promise: from here, at most 4,817 rounds. It needed 220. We proved such a promise for a fast method that works well in practice.',
    'From many other starts, the promise held. So we know before we start when to stop.',
  ],
  async load(stage) {
    const [weather, starts] = await Promise.all([loadJSON('weather.json'), loadJSON('natural-gradient/starts.json'), prepare()]),
      film = new Rain(weather, starts);
    grounds(stage, film.ground);
    const print = windows(stage),
      days = stage.pictures(0, { width: 264, height: 198, count: WEEKS }); // the 14 days as photos
    for (let k = 0; k < WEEKS; k++) print(stage.sets[0], k, film.print(k), 264, 198);
    days.ready();
    film.entered = (player) => {
      $('#n-turn').onclick = () => {
        film.go();
        player.wake(true);
      };
    };
    return film;
  },
});
