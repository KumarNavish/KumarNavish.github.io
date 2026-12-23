/* The note. data/distillation.json, one entry for each of the 160 sentences: s: the sentence without its last word; w: the 48 likeliest words;
 * z: their scores, the first at 0; m: the share of all but the first four, for answers from stricter than strict (0.6) to free (2). */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Gap } from './gap.mjs';
import { Notes } from './notes-film.mjs';
import { Strips } from './strips.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'distillation',
  key: 'd',
  stills: [
    'A large AI gives every next word a chance. A small AI learns from a note: four words, and one number for all others.',
    'Two different large AIs can leave the same note. When both are set to careful, other words are still common in one and almost gone in the other.',
    'Careful means: every chance is multiplied by itself. Ten large pieces are still large. 150,000 hairs are almost nothing.',
    'A second number, taken at careful, tells how many words share the red strip.',
    'In 160 real sentences, a second number shrinks the doubt from 69 to 15 in 100.',
  ],
  async load(stage) {
    const gaps = (await loadJSON('distillation.json')).map((d) => new Gap(d)),
      film = new Notes(gaps, gaps.findIndex((g) => g.s === 'She called her mother every'));
    new Strips(stage);
    film.measure = (s) => stage.letters.width(s);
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
