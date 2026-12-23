/* The words. data/published.json: words: [topic, how often those write about it who answer hate, and those who post it], read off
 * Figure 6 of the group's 2018 preprint. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { middle } from './pin.mjs';
import { Topics } from './words-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'interaction-dynamics',
  key: 'w',
  stills: [
    'Swearing: people who post hate write more about it, 1.6 times as often.',
    'Government: people who answer them write more about it, 1.6 times as often. About law, 1.5 times.',
    'Both write about everything, but not equally much. Of 11 topics, 5 are more frequent where hate is posted: swearing, envy, hate, negative emotion and ridicule.',
  ],
  async load(stage) {
    const { words } = await loadJSON('published.json'),
      film = new Topics(words, (s) => stage.letters.width(s));
    middle(stage);
    const strips = stage.pictures(0, { width: 1024, height: 168, count: 2 * film.n + 2 });
    for (let k = 0; k < 2 * film.n + 2; k++) strips.set(k, (c, w, h) => film.paint(k, c, w, h));
    strips.ready();
    film.entered = (player) => {
      film.speak = () => {
        document.getElementById('w-live').textContent = film.told().replace(/<\/?b>/g, '');
        player.wake(true);
      };
      $('#w-turn').onclick = () => film.another();
    };
    return film;
  },
});
