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
    'A chatbot writes one word after another. Every word gets a chance to come next: “week” comes 12 times in 100. 150,000 words get a chance, most a tiny one. Storing them all would be too much.',
    'Large chatbots do not fit on a phone. So a small one learns from a note. This note keeps four words, and one number for the rest. Is that enough to learn from?',
    'Two large chatbots leave the same note. But one rest is ten pieces, one is 150,000 crumbs. Set to careful, the rest is 61 in 100, or almost nothing.',
    'Careful is like picking twice, and speaking only if both picks are the same word. A crumb vanishes, because two picks almost never hit the same one.',
    'The small chatbot misses how many words share the rest. So it must guess: 0 to 61. So we note a second number: the rest when careful. Now it knows: 17.',
    'In 160 real sentences, what must be guessed shrinks from 69 to 15 in 100.',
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
