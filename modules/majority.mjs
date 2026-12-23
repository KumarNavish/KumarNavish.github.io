/* The questions. data/majority.json: q: [question, five answers, the letter of the right one, why]; draws: the answers of three AIs, 32 each,
 * as letters; plans: for every wish (c: at least so many of 100 answered, a: at most so many of 100 wrong) the fewest answers that must
 * change (D, for each question on average), and a round before and after; first: the question of the film. */
import { $, loadJSON, still } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Votes } from './votes-film.mjs';

const INK = '#14182b',
  RED = '#cf3517',
  BLUE = '#3f5bc0';
const boxes = new Map();
/** A card with one word whose ink fills it, stretched a little if that makes it larger. */
const print = (word, ground, colour) => (c, w, h) => {
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.font = '100px Wall';
  let m = boxes.get(word);
  if (!m) {
    const b = c.measureText(word);
    boxes.set(word, (m = { l: b.actualBoundingBoxLeft, up: b.actualBoundingBoxAscent, w: b.actualBoundingBoxLeft + b.actualBoundingBoxRight, h: b.actualBoundingBoxAscent + b.actualBoundingBoxDescent }));
  }
  let sx = (w * 0.82) / m.w,
    sy = (h * 0.6) / m.h;
  sx = Math.min(sx, sy * 1.1);
  sy = Math.min(sy, sx * 1.6);
  c.save();
  c.translate((w - m.w * sx) / 2 + m.l * sx, (h - m.h * sy) / 2 + m.up * sy);
  c.scale(sx, sy);
  c.fillStyle = colour;
  c.fillText(word, 0, 0);
  c.restore();
};

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'majority',
  key: 'm',
  stills: [
    'You overtake the runner in second place. What place are you in? Two of three AIs say First. Both are wrong. You would now be second.',
    'We asked 160 questions. When all three AIs agree, 94 in 100 answers are right. When only two agree, 78 in 100 are right.',
    'We ask one AI three times. It says the same 98 in 100 times, but only 57 in 100 are right.',
    'Fix one of the two wrong answers, and the vote is right. After eight such fixes, 95 in 100 are right.',
  ],
  async load(stage) {
    const [D] = await Promise.all([loadJSON('majority.json'), document.fonts.load('40px Wall')]),
      film = new Votes(D),
      word = (q, a) => D.q[q][1][a],
      keys = new Set();
    for (let q = 0; q < film.n; q++) for (let k = 0; k < 96; k++) keys.add(q * 5 + film.draws[q * 96 + k]);
    film.plan.now.forEach((a, k) => keys.add(Math.floor(k / 3) * 5 + a));
    const colour = (q, a) => (a === film.gold[q] ? INK : RED),
      sets = [
        [0, { width: 160, height: 120 }, [...keys, ...Array.from(film.gold, (_, q) => -1 - q)], (q, a) => (a < 0 ? print(word(q, film.gold[q]), BLUE, '#fff') : print(word(q, a), colour(q, a), '#fff'))],
        [2, { width: 640, height: 480 }, new Set([0, 1, 2].map((j) => film.first * 5 + film.draws[(3 * film.first + j) * 32])), null],
      ],
      places = [];
    for (const [k, size, list, draw] of sets) {
      const two = draw ? 1 : 2,
        own = k === 2 ? ['same', 'other', 'fixed'] : [], // the visitor's cards, and the corrected one
        s = stage.pictures(k, { ...size, count: (list.size ?? list.length) * two + own.length }),
        at = (places[k] = new Map());
      let i = 0;
      for (const key of list) {
        // below 0: the right answer in blue
        const q = key < 0 ? -1 - key : Math.floor(key / 5),
          a = key < 0 ? -1 : key % 5;
        at.set(key, s.at(i));
        if (draw) s.set(i, draw(q, a));
        else {
          s.set(i, print(word(q, a), colour(q, a), '#fff'));
          s.set(i + 1, print(word(q, a), '#fff', INK));
        }
        i += two;
      }
      own.forEach((w) => {
        places[w] = s.at(i);
        s.set(i++, w === 'fixed' ? print(word(film.first, film.gold[film.first]), BLUE, '#fff') : print(w, '#fff', INK));
      });
      s.ready();
    }
    // the first question on paper, once for wide pictures and once for tall ones
    const paper = stage.pictures(1, { width: 1400, height: 480, count: 2 });
    for (const tall of [false, true])
      paper.set(+tall, (c, w, h) => {
        const { sheet, lines, size } = film.question(tall);
        c.save(); // the canvas is used for both
        c.scale(w / sheet.w, h / sheet.h);
        Object.assign(c, { fillStyle: INK, font: `${size}px Fraunces`, textAlign: 'center', textBaseline: 'alphabetic' });
        lines.forEach((l, k) => c.fillText(l, sheet.w / 2, sheet.h / 2 + (k - (lines.length - 1) / 2) * size * 1.22 + 0.34 * size));
        c.restore();
      });
    paper.ready();
    film.pictures = {
      word: (w) => places[w],
      said: (q, a) => (places[2].get(q * 5 + a) ?? places[0].get(q * 5 + a)),
      answer: (q, a) => places[2].get(q * 5 + a) + 1, // of the first question: not said yet if it is right
      question: (tall) => paper.at(+tall),
      fixed: (q) => (q === film.first ? places.fixed : places[0].get(-1 - q)),
      thin: (q) => places[0].get(-1 - q),
    };
    film.calm = still.matches;
    film.entered = (player) => {
      film.told = () => {
        document.getElementById('m-live').textContent = film.tell();
        player.wake(true);
      };
      $('#m-turn').onclick = () => film.next();
    };
    return film;
  },
});
