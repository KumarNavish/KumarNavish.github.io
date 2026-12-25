/* The note of a chatbot. data/distillation.json, one entry for each of the 160 sentences: s: the sentence without its last word; w: the 48 likeliest words;
 * z: their scores, the first at 0; m: the share of all but the first four, for answers from stricter than strict (0.6) to free (2). */
import { loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Gap } from './gap.mjs';
import { WordTown, beats } from './town-words.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'distillation',
  key: 'd',
  town: true,
  stills: beats,
  load: async () => {
    const film = new WordTown((await loadJSON('distillation.json')).map((d) => new Gap(d)));
    film.entered = (player) => {
      const hand = document.getElementById('d-turn');
      hand.oninput = () => {
        film.marble.goal = undefined;
        film.marble.x = hand.value / 100;
        player.wake(true);
      };
    };
    return film;
  },
});
