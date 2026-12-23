/* The page of the paper "Bounds for the extremal eigenvalues of gain Laplacian matrices": seven guests of a party, and how many are wrong. */
import { $ } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { calls, others, seven } from './clocks.mjs';
import { Leave, seatOf } from './leave-film.mjs';
import { Lines } from './lines.mjs';

/** A round of three as a small card: the seven seats, and lines between three of them. kind: 0 not known yet, 1 it does not add up, 2 it does. */
export const small = (trip, kind) => (c, w, h) => {
  const P = [0, 1, 2, 3, 4, 5, 6].map((v) => [w / 2 + seatOf(v)[0] * 0.36 * w, h / 2 + seatOf(v)[1] * 0.36 * h]),
    line = ['#3f5bc0', '#cf3517', '#fff'][kind];
  c.fillStyle = kind === 2 ? '#14182b' : '#fff';
  c.fillRect(0, 0, w, h);
  c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle = line;
  c.lineWidth = kind === 1 ? w / 26 : w / 38;
  c.beginPath();
  trip.forEach((p, k) => c[k ? 'lineTo' : 'moveTo'](...P[p]));
  c.closePath();
  if (kind === 1) {
    c.globalAlpha = 0.16;
    c.fill();
    c.globalAlpha = 1;
  }
  c.stroke();
  P.forEach((p, v) => {
    const on = trip.includes(v);
    c.beginPath();
    c.arc(...p, on ? w / 24 : w / 44, 0, 7);
    c.fillStyle = on ? line : '#a8b5e0';
    c.fill();
  });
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
    'Anna: “Ben came two hours after me.” Ben: “Carla came one hour after me.” Carla: “Anna came six hours before me.” But 2 and 1 are not 6.',
    'Seven guests: of 35 such rounds, 28 do not add up.',
    'One number measures the trouble: 2.06. 0 would mean: everybody agrees. Without one guest it falls by 1 at most. So at least 3 guests are wrong.',
    'Luis, Mei and Carla leave. Now it is 0: the other four agree.',
  ],
  async load(stage) {
    const film = new Leave();
    film.layer = new Lines(stage);
    stage.add(film.layer);
    film.onstage = () => {
      const all = [seven(), ...Array.from({ length: others }, (_, k) => calls(k))].flatMap((n) => n.city.map((c) => c.n)),
        cards = stage.pictures(0, { width: 312, height: 160, count: all.length }),
        rounds = stage.pictures(1, { width: 208, height: 160, count: 3 * film.n });
      all.forEach((n, i) => cards.set(i, named(n)));
      film.rounds.forEach((r, i) => [0, 1, 2].forEach((k) => rounds.set(3 * i + k, small(r, k))));
      cards.ready();
      rounds.ready();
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
