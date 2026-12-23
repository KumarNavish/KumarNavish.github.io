/* The page of the paper "Bounds for the extremal eigenvalues of gain Laplacian matrices": cities that are left out. */
import { $, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Globe } from './globe.mjs';
import { Leave } from './leave-film.mjs';

/** One way to leave cities out, as a small card: seven dots, empty where a city is left out. Where the clocks disagree one round trip
 * that shows it, in red; where all agree every note that is left, on dark. */
export const small = (film, i) => (c, w, h) => {
  const way = film.sheetOf[i],
    trip = film.proof[i],
    at = ({ lon, lat }) => [w / 2 + ((lon - 38) / 285) * w, h / 2 - ((lat - 7) / 130) * h],
    P = film.N.city.map(at),
    out = (v) => (way.gone >> v) & 1,
    line = (v) => v.forEach((p, k) => c[k ? 'lineTo' : 'moveTo'](...P[p]));
  c.fillStyle = way.fits ? '#14182b' : '#e9eefb';
  c.fillRect(0, 0, w, h);
  c.lineJoin = 'round';
  c.strokeStyle = way.fits ? '#fff' : '#cf3517';
  c.lineWidth = way.fits ? w / 70 : w / 30;
  c.beginPath();
  if (way.fits) for (const l of film.N.links) !out(l.s) && !out(l.t) && line([l.s, l.t]);
  else {
    line(trip);
    c.closePath();
  }
  c.stroke();
  P.forEach((p, v) => {
    c.beginPath();
    c.arc(...p, out(v) ? w / 30 : w / 25, 0, 7);
    c.fillStyle = way.fits ? (out(v) ? '#14182b' : '#fff') : out(v) ? '#fff' : trip.includes(v) ? '#cf3517' : '#14182b';
    c.fill();
    if (!out(v)) return;
    c.lineWidth = w / 75;
    c.strokeStyle = way.fits ? '#8b9ad6' : '#3f5bc0';
    c.stroke();
  });
};

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'spectral-bounds',
  key: 'l',
  stills: [
    'Back in Basel, your watch is three hours wrong. How many cities must you leave out?',
    'Leave out one or two: 29 tries, all for nothing.',
    'One number knew it before: 2.06. So at least 3 must go.',
    'Of all 99 ways, only 8 agree: the dark ones.',
  ],
  async load(stage) {
    const film = new Leave();
    film.layer = new Globe(stage, await loadJSON('world.json'), film.ways);
    stage.add(film.layer);
    film.onstage = () => {
      const set = stage.pictures(0, { width: 256, height: 164, count: film.n + 1 });
      film.sheetOf.forEach((_, i) => set.set(i, small(film, i)));
      set.set(film.n, () => {});
      set.ready();
    };
    film.entered = (player) => {
      $('#l-turn').onclick = () => {
        film.city1 = ((film.city1 ?? -1) + 1) % 7;
        film.switch(film.city1);
        player.wake(true);
      };
    };
    return film;
  },
});
