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
    'A small AI learns from a large one. Storing how likely all 150,000 words are costs too much. So it gets a note: four words, and one number for all others.',
    'Two large AIs can leave the same note. You can set an AI to daring or careful. Careful means: it mostly says the likely words. Other words then come 61 times in 100 in one of the two, and almost never in the other. The small AI cannot know which.',
    'Careful helps large pieces. Tiny ones almost vanish.',
    'One more number tells them apart. For a real AI, one number allows 0 to 61 times in 100 for other words when careful. The second number tells it: 17.',
    'Between the two settings, some guessing remains. In 160 real sentences, a second number shrinks it from 69 to 15 in 100, on average. The small AI then copies the large one better.',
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
