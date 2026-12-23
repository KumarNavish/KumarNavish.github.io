/* The rain. data/weather.json: every day of Seattle's weather from 2012 to 2015 (NOAA): wet, warm, snow.
 * data/forecast.json: what the algorithm of the paper (Belief in published-maths.mjs, 4,000 steps) has learned, middle and spread as nine
 * numbers: year[day of 2015] from the 60 days before it; grow[k], for 14 March, from the first k of its 60 days. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { windows } from './windows.mjs';
import { Rain } from './rain-film.mjs';

/** A day on the band: rain or none. */
const tile = (wet) => (c, w, h) => {
  c.fillStyle = wet ? '#3f5bc0' : '#cdd6f1';
  c.fillRect(0, 0, w, h);
  if (wet) {
    c.strokeStyle = '#fff';
    c.lineWidth = w * 0.045;
    c.beginPath();
    for (const [x, y] of [[0.3, 0.18], [0.68, 0.1], [0.5, 0.42], [0.22, 0.6], [0.76, 0.58]]) {
      c.moveTo(x * w, y * h);
      c.lineTo(x * w - 0.03 * w, (y + 0.24) * h);
    }
    c.stroke();
  } else {
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(w / 2, h * 0.4, w * 0.27, 0, 7);
    c.fill();
  }
};

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'natural-gradient',
  key: 'n',
  stills: [
    'Will it rain tomorrow? One forecast says 62%.',
    'Here are 160 forecasts. Each learns from the same 60 days.',
    'Still they do not all agree: 105 of 160 say rain. Next morning, it rained.',
    'On 25 March, 159 of 160 said rain. On 15 May, only 70 did. The more they agree, the surer the forecast.',
  ],
  async load(stage) {
    const [weather, learned] = await Promise.all([loadJSON('weather.json'), loadJSON('forecast.json')]),
      film = new Rain(weather, learned);
    windows(stage);
    const days = stage.pictures(0, { width: 64, height: 96, count: 2 });
    days.set(0, tile(false));
    days.set(1, tile(true));
    days.ready();
    film.entered = (player) => {
      film.speak = () => {
        document.getElementById('n-live').textContent = film.told().replace(/<[^>]*>/g, '');
        player.wake(true);
      };
      $('#n-turn').onclick = () => film.go(1);
    };
    return film;
  },
});
