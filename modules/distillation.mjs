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
    'Who ate the last piece of … ? A big AI gives every word a chance. The larger the word, the likelier. Then it draws one.',
    'Careful, it draws almost always pizza, cake or pie. Daring, almost any word can come.',
    'A small AI on your phone learns this page from the big one: four words, and one number for all others.',
    'From that it cannot know how much is red when the dial is turned back. One more number, and both pages are the same, for all 160 sentences.',
  ],
  async load(stage) {
    const gaps = (await loadJSON('distillation.json')).map((d) => new Gap(d)),
      film = new Sentences(gaps, gaps.findIndex((g) => g.s === 'Who ate the last piece of'));
    const print = new Print(stage, gaps);
    // where a word of a page is printed: before the letters are there, or if it is not in the list, somewhere on the page
    film.cell = (o, k) => (k < 0 ? undefined : print.places(o.i, o.T).slice(4 * k, 4 * k + 4));
    film.measure = (s) => stage.letters.width(s);
    film.calm = still.matches;
    film.entered = (player) => {
      film.told = () => {
        document.getElementById('d-live').textContent = film.tell();
        player.wake(true);
      };
      $('#d-turn').onclick = () => film.other();
    };
    return film;
  },
});
