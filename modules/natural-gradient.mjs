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
    'Will it rain at the wedding tomorrow? One AI says 90%, but 160 copies of it disagree. How sure can we be?',
    'One ball moves them all. Further back, their answers spread more. They learn from the last 14 days. Now 130 of 160 say rain.',
    'From another start they agree again. But nobody can try every start.',
    'Under the ball lies a ground. The higher, the worse they fit the 14 days. Usually the spread is squared. Then a tight string cuts through the ground.',
    'We leave the spread as it is: a bowl. Every string stays above it.',
    'In a bowl, every round leads closer, so we can promise when the ball arrives. 160 other starts all keep their promise.',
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
