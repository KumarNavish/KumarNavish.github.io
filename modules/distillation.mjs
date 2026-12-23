/* The sentences. data/distillation.json, one entry for each of the 160: s: the sentence without its last word; w: the 48 likeliest words;
 * z: their scores, the first at 0; m: the share of all but the first four, for answers from stricter than strict (0.6) to free (2). */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Gap } from './gap.mjs';
import { Print } from './print.mjs';
import { ELSE, FACE, Sentences } from './sentences-film.mjs';

/** What stands on a slip: a word, or in red a number or that it is something else. */
const slip = (s) => (c, w, h) => {
  const number = /^[^%]*\d+%$/.test(s),
    lines = s === ELSE ? s.split(' ') : [s];
  let size = (number ? 0.76 : s === ELSE ? 0.31 : 0.5) * h;
  c.fillStyle = number || s === ELSE ? '#cf3517' : '#14182b';
  c.textAlign = 'center';
  c.font = `400 ${size}px Fraunces`;
  size *= Math.min(1, (0.86 * w) / Math.max(...lines.map((l) => c.measureText(l).width)));
  c.font = `400 ${size}px Fraunces`;
  lines.forEach((l, k) => c.fillText(l, w / 2, h / 2 + (0.31 + 1.08 * (k - (lines.length - 1) / 2)) * size));
};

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
    new Print(stage, gaps);
    film.measure = (s) => stage.letters.width(s);
    // the slips: every word is painted when it is drawn for the first time; the one that was not seen for the longest makes room for it
    const count = 72,
      set = stage.pictures(0, { width: 384, height: Math.round(384 / FACE), count }),
      layers = new Map();
    let fresh = false;
    film.pictures = (s) => {
      let k = layers.get(s);
      if (k === undefined) {
        k = layers.size;
        if (k === count) {
          const [oldest, layer] = layers.entries().next().value;
          layers.delete(oldest);
          k = layer;
        }
        set.set(k, slip(s));
        fresh = true;
      } else layers.delete(s);
      layers.set(s, k);
      return set.at(k);
    };
    film.dealt = () => {
      if (fresh) set.ready();
      fresh = false;
    };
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
