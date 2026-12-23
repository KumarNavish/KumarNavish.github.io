/* The sentences. data/distillation.json, one entry for each of the 160: s: the sentence without its last word; w: the 48 likeliest words;
 * z: their scores, the first at 0; m: the share of all but the first four, for answers from stricter than strict (0.6) to free (2). */
import { $, loadJSON, still } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Gap } from './gap.mjs';
import { Print } from './print.mjs';
import { Sentences } from './sentences-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'distillation',
  key: 'd',
  stills: [
    'Who ate the last piece of … ? A big AI gives every word a chance. The larger the word, the likelier it finds it.',
    '160 pages of words are too much for a small AI. So send the four likeliest words, and one number for the rest.',
    'Ask for stricter answers, and that number no longer says how big the rest is. On only 3 of 160 pages does the small AI still know.',
    'Send one more number, and it knows on all 160.',
  ],
  async load(stage) {
    const gaps = (await loadJSON('distillation.json')).map((d) => new Gap(d)),
      film = new Sentences(gaps, gaps.findIndex((g) => g.s === 'Who ate the last piece of'));
    new Print(stage, gaps);
    film.calm = still.matches;
    film.entered = (player) => {
      film.told = () => {
        document.getElementById('d-live').textContent = film.tell();
        $('#d-turn').textContent = film.hand.second ? 'One number' : 'Two numbers';
        player.wake(true);
      };
      $('#d-turn').onclick = () => film.turn();
    };
    return film;
  },
});
