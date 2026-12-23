/* The questions. data/majority.json: q: [question, five answers, the letter of the right one, why]; draws: the answers of three AIs, 32 each,
 * as letters; plans: for every wish (c: at least so many of 100 answered, a: at most so many of 100 wrong) the fewest answers that must
 * change (D, for each question on average), and a round before and after; first: the question of the film. */
import { $, loadJSON } from './frame.mjs';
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
    'You overtake the runner in second place. What place are you in? Two of three AIs say First. They agree, and they are wrong.',
    '160 questions: the majority answers 148 and is wrong in 18.',
    'Asked again, some change their mind. Of their answers, 31 in 100 are wrong. Of the others, only 3 in 100.',
    'For 95 in 100 to be right, at least 8 of all 480 answers must change.',
  ],
  async load(stage) {
    const [D] = await Promise.all([loadJSON('majority.json'), document.fonts.load('40px Wall')]),
      film = new Votes(D),
      word = (q, a) => D.q[q][1][a],
      keys = new Set(),
      large = new Set(film.plans.flatMap((p) => p.changed.flatMap((k) => [p.old, p.now].map((s) => Math.floor(k / 3) * 5 + s[k]))));
    for (let q = 0; q < film.n; q++) for (let k = 0; k < 96; k++) keys.add(q * 5 + film.draws[q * 96 + k]);
    for (const p of film.plans) p.now.forEach((a, k) => keys.add(Math.floor(k / 3) * 5 + a));
    const colour = (q, a) => (a === film.gold[q] ? INK : RED),
      sets = [
        [0, { width: 160, height: 120 }, [...keys, ...Array.from(film.gold, (_, q) => -1 - q)], (q, a) => (a < 0 ? print(word(q, film.gold[q]), BLUE, '#fff') : print(word(q, a), colour(q, a), '#fff'))],
        [1, { width: 128, height: 96 }, keys, (q, a) => print(word(q, a), '#fff', INK)],
        [2, { width: 256, height: 192 }, large, null],
        [3, { width: 640, height: 480 }, new Set([0, 1, 2].map((j) => film.first * 5 + film.draws[(3 * film.first + j) * 32])), null],
      ],
      places = [];
    for (const [k, size, list, draw] of sets) {
      const two = draw ? 1 : 2,
        s = stage.pictures(k, { ...size, count: (list.size ?? list.length) * two }),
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
          s.set(i + 1, k === 2 ? print(word(q, a), BLUE, '#fff') : print(word(q, a), '#fff', INK));
        }
        i += two;
      }
      s.ready();
    }
    film.pictures = {
      said: (q, a) => (places[3].get(q * 5 + a) ?? places[0].get(q * 5 + a)),
      answer: (q, a) => (places[3].has(q * 5 + a) ? places[3].get(q * 5 + a) + 1 : places[1].get(q * 5 + a)),
      thin: (q) => places[0].get(-1 - q),
      large: (q, a) => places[2].get(q * 5 + a),
      changed: (q, a) => places[2].get(q * 5 + a) + 1,
    };
    film.entered = (player) => {
      film.told = () => {
        document.getElementById('m-live').textContent = film.tell();
        player.wake(true);
      };
      // the same with the keyboard: one question after the other, near
      $('#m-turn').onclick = () => (film.hand.close ? (film.hand.close = false) : film.open((film.hand.pick + 1) % film.n), film.told());
    };
    return film;
  },
});
