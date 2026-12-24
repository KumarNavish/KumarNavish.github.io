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
    'Three AIs say how much fever syrup Mia needs. Red is a wrong amount. Two agree, so Mia gets that much.',
    'Tom’s two agree as well, but they are wrong. Ada’s are all different, so we ask a doctor.',
    'With the mistakes spread over more children, none of 20 gets a wrong amount. But only 15 get the right one, and spreading cannot do more.',
    'We want 18 right. These six mistakes are too many: no other child can take one more.',
    'Six corrections are enough. Fewer never are.',
    'Three real AIs and 160 questions. Each question keeps its own mistakes, and only which answers meet may change. At least eight answers must be corrected. Then, at best, the vote is good enough.',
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
