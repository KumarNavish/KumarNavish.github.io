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
    'The ball stands for all 160 copies. Further back, their answers spread more. Learning from 14 days moves the ball. Now 130 of 160 say rain.',
    'From another start they agree again. But nobody can try every start.',
    'Every place of the ball has a height. Low means that it fits the 14 days. With the usual measure of the spread, the ground bulges above a tight string, and the simple proof breaks.',
    'We measure the spread differently. Now the ground is a bowl, below the string.',
    'So we can make a promise for every round. 160 starts, one answer, and we know before how long it takes at most.',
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
