/* The page of the paper "Bounds for the extremal eigenvalues of gain Laplacian matrices": seven guests of a party, and how many are wrong. */
import { $ } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { calls, others, seven } from './clocks.mjs';
import { Leave } from './leave-film.mjs';
import { Raised } from './raised.mjs';
import { folk } from './folk.mjs';

/** A slip with the hours that somebody said. */
const slip = (text) => (c, w, h) => {
  c.fillStyle = '#fff';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#3f5bc0';
  c.font = `400 ${0.7 * h}px Fraunces`;
  c.textAlign = 'center';
  c.fillText(text, w / 2, 0.74 * h);
};
/** A name card. */
export const named = (name) => (c, w, h) => {
  c.fillStyle = '#e6ecfb';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#14182b';
  c.font = `400 ${0.52 * h}px Fraunces`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText(name, w / 2, 0.665 * h);
};

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'spectral-bounds',
  key: 'l',
  stills: [
    'At a party, a ring is gone. A detective asks seven guests when they came. Anna says: “Ben came two hours after me.” Ben says: “Carla came one hour after me.”',
    'But Carla says: “I came six hours after Anna.” Two and one make three, not six. So someone is wrong, and all seven talk. At least how many of them are wrong?',
    'When four are out, the rest agree. Would fewer have been enough? We cannot try it all: with 60 guests there are a billion billion ways.',
    'So we lift the table. Its height shows how much they disagree, per guest. Between Mei and each guest is one line, and it adds one step for that guest at most. So without Mei, the height per guest sinks by one step at most.',
    'Two are out, and it still stands. So at least three guests must be wrong. Without Mei, Luis and Carla the table is down, and the rest agree.',
    'For 40 other parties we tried every way. No table stands higher than its blocks, which show how many had to leave. The height is quickly calculated, even for thousands. So we often know when to stop searching.',
  ],
  async load(stage) {
    const film = new Leave();
    film.layer = new Raised(stage);
    stage.add(film.layer);
    folk(stage, { of: 'guests', behind: true });
    film.onstage = () => {
      const all = [seven(), ...Array.from({ length: others }, (_, k) => calls(k))].flatMap((n) => n.city.map((c) => c.n)),
        cards = stage.pictures(0, { width: 312, height: 160, count: all.length }),
        slips = stage.pictures(1, { width: 232, height: 144, count: 3 });
      all.forEach((n, i) => cards.set(i, named(n)));
      film.sum.forEach((v, i) => slips.set(i, slip(`${Math.abs(v)} h`)));
      for (const set of [cards, slips]) set.ready();
    };
    film.entered = (player) => {
      $('#l-turn').onclick = () => {
        film.go();
        player.wake(true);
      };
    };
    return film;
  },
});
