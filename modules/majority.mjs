/* The vote of three chatbots. data/majority.json: q: [question, five answers, the letter of the right one, why]; draws: the answers of three chatbots, 32 each,
 * as letters; plans: for every wish (c: at least so many of 100 answered, a: at most so many of 100 wrong) the fewest answers that must
 * change (D, for each question on average), and a round before and after. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Vote } from './cups-film.mjs';
import { Glass } from './cups.mjs';
import { Strips } from './strips.mjs';

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'majority',
  key: 'm',
  stills: [
    'Mia has a fever. We ask three chatbots how much syrup she needs. One is wrong. The other two agree, so we take their answer.',
    'Tom gets a wrong amount, because two chatbots make the same mistake. For Ada all three differ, so we ask a doctor. Of 20 children, 8 get a wrong amount. When can you trust such a vote?',
    'The usual advice: take chatbots that make different mistakes. Now 15 are right. Five still need the doctor, who says that at least 18 must be right.',
    'One mistake does no harm, because the other two outvote it. With the same mistake twice, the wrong amount wins. So a right vote needs two right answers, and 18 children need 36. There are only 30, so six are missing. Moving mistakes makes no new right answer.',
    'So the doctor corrects six. Now 18 are right. Fewer corrections could never be enough.',
    'Now three real chatbots answer 160 quiz questions. Even at best, 15 votes are wrong. We allow 7. So at least 8 answers must be corrected. Before that, you cannot trust the vote.',
  ],
  async load(stage) {
    const film = new Vote(await loadJSON('majority.json'));
    new Strips(stage); // the question is paper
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
