/* The vote of three AIs. data/majority.json: q: [question, five answers, the letter of the right one, why]; draws: the answers of three AIs, 32 each,
 * as letters; plans: for every wish (c: at least so many of 100 answered, a: at most so many of 100 wrong) the fewest answers that must
 * change (D, for each question on average), and a round before and after. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Vote } from './cups-film.mjs';
import { Glass } from './cups.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'majority',
  key: 'm',
  stills: [
    'Mia has a fever. Three AIs say how much syrup she needs. Two agree, so Mia gets that much.',
    'Tom’s two agree as well, but they are wrong. Ada’s are all different, so we ask a doctor.',
    'With the mistakes moved to other children, none of 20 gets a wrong amount. But only 15 get the right one.',
    'We want 18 right. These six wrong cups are too many: all other children have a wrong cup already.',
    'Six corrections are enough. Fewer never are.',
    'Three real AIs and 160 questions. To answer nine in ten, and 95 in 100 of these right, at least eight answers must be corrected.',
  ],
  async load(stage) {
    const film = new Vote(await loadJSON('majority.json'));
    stage.add(new Glass(stage));
    film.entered = (player) => {
      const { say } = player.host;
      say.onclick = (e) => {
        if (!e.target.closest('button')) return;
        film.correct();
        player.wake(true);
      };
      film.told_ = () => player.wake(true);
      $('#m-turn').onclick = () => {
        film.correct();
        player.wake(true);
      };
    };
    return film;
  },
});
