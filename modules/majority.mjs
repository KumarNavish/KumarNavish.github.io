/* The vote of four chatbots, a film made of pictures (reel.mjs). A marble is one answer: 80 of them, four for each of 20 children. Blue is right, red is wrong,
 * and an answer counts if three agree. The pictures are made from the places in tests/data/vote.json, which the tests count. */
import { $ } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Pictures } from './reel.mjs';

export const CHILDREN = 20,
  CHATBOTS = 4,
  AGREE = 3,
  RIGHT = 40; // so many of the 80 answers are right
/** The fewest answers that must be corrected so that `safe` children get the right amount and nobody a wrong one. A safe child needs three right answers;
 * each of the others needs two, or three wrong ones would meet. */
export const fewest = (safe) => Math.max(0, AGREE * safe + (CHATBOTS - AGREE + 1) * (CHILDREN - safe) - RIGHT);

/** The words of the film. at: here, in seconds, the video stands still while they are read; part: here a new part begins; tag: a few words on the picture, and where. */
export const film = {
  stills: [
    { at: 0.117, part: 'The question', say: 'How much medicine does Mia need?<br>Four chatbots answer.' },
    { at: 3.55, say: 'Blue is the right amount, red is wrong.<br>An answer counts only if three agree.' },
    { at: 6.75, part: '20 children', say: 'For 20 children, each chatbot<br>is right half the time.' },
    { at: 6.75, say: 'We want 13 children to be safe,<br>and nobody on a wrong amount.' },
    { at: 7.517, part: 'First check', say: 'Are there enough right answers?' },
    { at: 10.15, say: '13 times three is 39.<br>There are 40.' },
    { at: 10.917, part: 'Second check', say: 'Can the wrong ones be kept from winning?' },
    { at: 13.383, say: 'Two in each tray, never three.<br>All 40 fit.' },
    { at: 14.05, part: 'Both together', say: 'Both checks pass.<br>So is it safe?' },
    { at: 20.283, say: 'Three right ones leave only one place.<br>Two wrong ones do not fit.' },
    { at: 24.05, part: 'The answer', say: 'So at least 13 answers must be corrected,<br>however different the mistakes are.', tag: { text: '13 find no place', at: [0.275, 0.15] } },
    { at: 27.183, say: 'Now 13 children are safe,<br>and nobody gets a wrong amount.' },
    { at: 29.517, part: 'In pairs', say: 'What else is worth knowing?<br>How often each two chatbots agree.' },
    { at: 31.483, say: 'Counting how often each two agree<br>lets us promise much more.' },
  ],
  end: 32.95,
};
const answers = (n) => `${n || 'no'} answer${n === 1 ? '' : 's'}`,
  children = (n) => `${n || 'No'} child${n === 1 ? '' : 'ren'}`;
/** What stands on the paper beside the trays. */
const homeless = (safe) => (fewest(safe) ? `<b>${fewest(safe)}</b> marble${fewest(safe) === 1 ? ' finds' : 's find'}<br>no place` : 'Every marble<br>finds a place');
/** What "Your turn" says for a wish. */
export function told(safe) {
  const n = fewest(safe);
  if (!n) return 'No child must be safe. Then all 80 fit:<br>never three wrong ones in one tray.';
  const first = `${children(safe)} safe: ${n} ${n === 1 ? 'marble finds' : 'marbles find'} no place.`;
  return AGREE * safe > RIGHT ? `${first}<br>Right answers run short too. ${n} must be corrected.` : `${first}<br>So at least ${answers(n)} must be corrected.`;
}
const wish = (safe) => `wish-${String(safe).padStart(2, '0')}`;

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'majority',
  key: 'm',
  reel: true,
  stills: film.stills,
  load() {
    const hand = $('#m-wish'),
      f = new Pictures({ folder: 'data/majority/', ...film, turn: () => ({ picture: wish(+hand.value), say: told(+hand.value) }) });
    f.ahead = Array.from({ length: CHILDREN + 1 }, (_, n) => wish(n));
    f.entered = (player) => {
      f.hand = hand;
      const [count, wished] = hand.closest('.wish').querySelectorAll('output');
      hand.oninput = () => {
        wished.textContent = +hand.value ? `${children(+hand.value)} must be safe` : 'No child has to be safe';
        count.innerHTML = homeless(+hand.value);
        player.wake(true);
      };
    };
    return f;
  },
});
