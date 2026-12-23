/* The rain. data/weather.json: every day of Seattle's weather from 2012 to 2015 (NOAA): wet, warm, snow.
 * data/forecast.json: what the algorithm of the paper (Belief in published-maths.mjs, 4,000 steps) has learned, middle and spread as nine
 * numbers: year[day of 2015] from the 60 days before it; grow[k], for 16 January, from the first k of its 60 days. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { windows } from './windows.mjs';
import { prepare, Rain } from './rain-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'natural-gradient',
  key: 'n',
  stills: [
    'One forecast says 62% rain.',
    '160 forecasters, all beginners, learn from the same 60 days. Then they are much closer: about 62%.',
    'Next morning, it stays dry. Was the forecast wrong? One day cannot tell.',
    'On 45 days the forecast said 60 to 70%. On 28 of them it rained: 62 in 100.',
  ],
  async load(stage) {
    const [weather, learned] = await Promise.all([loadJSON('weather.json'), loadJSON('forecast.json'), prepare()]),
      film = new Rain(weather, learned);
    const print = windows(stage),
      days = stage.pictures(0, { width: 264, height: 198, count: film.like.length }); // the 45 days as photos
    film.like.forEach((_, j) => print(stage.sets[0], j, film.print(j), 264, 198));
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
