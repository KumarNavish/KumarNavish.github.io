/* The page of the paper on who answers hate. data/published.json: words: [topic, how often those write about it who answer hate, and those who post it], read off
 * Figure 6 of the group's 2018 preprint. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { folk } from './folk.mjs';
import { WIDE, Words } from './words-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'interaction-dynamics',
  key: 'w',
  stills: [
    'Someone posts hate about others. We keep the words covered. The network can delete the post. Or somebody can answer.',
    'We compared 1,239 people who answered hate, in blue, with 548 people who posted it, in red. Somebody new writes about religion. Both groups do, and those who answer only 1.2 times as often.',
    'Words hang on a beam. The more one group writes about a topic, the further out the word hangs on its side. Swearing pulls to those who post hate. Religion, leader, law and government pull to those who answer. No word decides alone. All together, they show a side.',
    'A program weighs the words of 100 people and is right about 78 of them. It is wrong about the pale ones. So it gives a hint, never a verdict.',
    'Now a network can look for people who are likely to answer hate.',
  ],
  async load(stage) {
    const { words } = await loadJSON('published.json'),
      film = new Words(words, (s) => stage.letters.width(s)),
      tags = stage.pictures(0, { width: 96 * WIDE, height: 96, count: 2 * film.n }),
      notes = stage.pictures(1, { width: 512, height: 384, count: 5 });
    for (let k = 0; k < 2 * film.n; k++) tags.set(k, (c, w, h) => film.paintWord(k, c, w, h));
    for (let k = 0; k < 5; k++) notes.set(k, (c, w, h) => film.paintNote(k, c, w, h));
    tags.ready();
    notes.ready();
    folk(stage);
    film.entered = (player) => {
      $('#w-turn').onclick = () => {
        film.press();
        player.wake(true);
      };
    };
    return film;
  },
});
