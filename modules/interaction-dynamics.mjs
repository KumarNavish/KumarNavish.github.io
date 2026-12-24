/* The page of the paper on who answers hate, and who posts it. data/published.json: words: [topic, how often those write about it who answer hate, and those who post it], read off
 * Figure 6 of the group's 2018 preprint. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { folk } from './folk.mjs';
import { WIDE, Words } from './words-film.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'interaction-dynamics',
  key: 'w',
  stills: [
    'Someone posts hate about other people. We keep the words covered. The network can delete the post. Or people can answer it.',
    'On Twitter we found 1,239 people who answered, and 548 who posted hate. Here is somebody new. Can their writing tell which side this person is on?',
    'This person writes about religion. Nobody can know from this: both sides write about religion, those who answer only 1.2 times as often.',
    'We hang it on a beam. It hardly pulls, because both sides write about it. But a person writes about many topics, and many small pulls add up.',
    'All together, they lean to one side. So a program weighs all the words that a person has written.',
    'Of 100 new people, half from each side, it told the right side for 78. A coin would get 50 right. So it gives a hint, never a verdict. It could help to find people who may answer, and to support them. That was not tested yet.',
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
