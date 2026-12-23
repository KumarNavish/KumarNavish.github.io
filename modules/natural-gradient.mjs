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
    'Where the ball stands decides the 160 answers. Further back, they are spread wider. They learn from the last 14 days. Now 130 of 160 say rain.',
    'From another start they agree again. But nobody can try every start.',
    'Every place of the ball has a height. Low means that it fits the 14 days. Usually the spread is squared. Then the ground bulges above a tight string, and we cannot promise how long it takes.',
    'We do not square it. Now the ground is a bowl, below every string.',
    'In a bowl, every round leads closer. 160 starts, one answer, and we know before how long it takes at most.',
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
