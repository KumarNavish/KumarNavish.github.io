/* The birds. data/memory/:
 *  large/       the kept photos in their own proportions, for the one shown large
 *  photos.bin   the JPEG files of the 158 photos one after the other, 128 px square
 *  memory.json  names[species]; bytes[photo]: file sizes; example: the photo of the film; shape[photo]: its width by its height;
 *               lab[photo]: species; slot[photo]: its place, eight to a species; looks: at which of 24 moments was measured;
 *               same[0 and looks][photo], new[...][photo]: chance of the right species for the two ways of learning, `new` for the
 *               part of the photo it looked at; box[looks][photo]: that part [x, y, width, height, mirrored 0 or 1] of 128
 *  grid.bin     packed with gzip: when all was learned, the same chance in 255 parts for 2 ways x 158 photos x 568 views: the whole
 *               photo, then 9 x 9 places (row, column) for each of seven sizes of the frame, see SIZES in birds-film.mjs. All from one run. */
import { $, load, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Birds } from './birds-film.mjs';

/** The back of a card: the name of the bird, as large as it fits. */
const back = (name) => (c, w, h) => {
  c.fillStyle = '#14182b';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let size = h * 0.2;
  const set = () => (c.font = `400 ${size}px Fraunces`),
    words = name.split(' ');
  set();
  let lines = [name];
  if (words.length > 1 && c.measureText(name).width > w * 0.84) {
    // two lines, as equal as they can be
    const cut = words.slice(1).map((_, k) => [words.slice(0, k + 1).join(' '), words.slice(k + 1).join(' ')]);
    lines = cut.sort((a, b) => Math.max(...a.map((s) => c.measureText(s).width)) - Math.max(...b.map((s) => c.measureText(s).width)))[0];
  }
  size *= Math.min(1, (w * 0.84) / Math.max(...lines.map((s) => c.measureText(s).width)));
  set();
  lines.forEach((s, k) => c.fillText(s, w / 2, h / 2 + (k - (lines.length - 1) / 2) * size * 1.12));
};

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'memory',
  key: 'f',
  stills: [
    'An AI learns birds from flashcards. Each look makes it surer. The stronger the colour, the surer it is.',
    'Soon it is sure about 155 of 158.',
    'Move the camera a little, and it is unsure about 117 of 158. It had learned the photo, not the bird.',
    'If it gets a new view each time, it is unsure about 15 after the same move.',
  ],
  async load(stage) {
    const [D, u, grid, large] = await Promise.all([
      loadJSON('memory/memory.json'),
      load('memory/photos.bin').then((x) => new Uint8Array(x)),
      load('memory/grid.bin').then((x) => new Uint8Array(x)),
      loadJSON('memory/memory.json').then((d) => load(`memory/large/${d.example}.webp`)),
    ]);
    const film = new Birds(D, grid),
      small = stage.pictures(0, { width: 128, count: film.n }),
      names = stage.pictures(1, { width: 192, height: 144, count: film.n + 2 }),
      big = stage.pictures(2, { width: 512, count: 3 }),
      name = stage.pictures(3, { width: 1024, height: 768, count: 3 });
    let o = 0;
    const files = D.bytes.slice(0, film.n).map((n) => u.subarray(o, (o += n)));
    (await Promise.all(files.map((f) => createImageBitmap(new Blob([f], { type: 'image/jpeg' }))))).forEach((p, i) => small.set(i, p));
    D.lab.forEach((l, i) => names.set(i, back(D.names[l])));
    // two colours for the maps
    film.dye = Object.fromEntries(['#14182b', '#3f5bc0'].map((colour, k) => {
      names.set(film.n + k, (c, w, h) => ((c.fillStyle = colour), c.fillRect(0, 0, w, h)));
      return [k ? 'blue' : 'ink', names.at(film.n + k)];
    }));
    big.set(0, await createImageBitmap(new Blob([large], { type: 'image/webp' })));
    name.set(0, back(D.names[D.lab[film.hero]]));
    for (const s of [small, names, big, name]) s.ready();
    film.big = { hero: { front: big.at(0), back: name.at(0) } };
    // another bird taken: its large photo comes while its card is on the way; the two last ones stay
    let turn = 0;
    film.fetch = async (i) => {
      if (i === film.hero || film.big['pick' + i]) return;
      try {
        const pic = await createImageBitmap(new Blob([await load(`memory/large/${i}.webp`)], { type: 'image/webp' })),
          k = 1 + (turn++ % 2);
        for (const old of Object.keys(film.big)) if (film.big[old].front === big.at(k)) delete film.big[old];
        big.set(k, pic);
        name.set(k, back(D.names[D.lab[i]]));
        big.ready();
        name.ready();
        film.big['pick' + i] = { front: big.at(k), back: name.at(k) };
        film.player.wake(true);
      } catch (e) {
        console.warn('Not loaded:', e.message);
      }
    };
    // the same by keyboard and for screen readers
    film.entered = (player) => {
      film.player = player;
      film.told = () => {
        document.getElementById('f-live').textContent = film.tell();
        player.wake(true);
      };
      $('#f-turn').onclick = () => film.choose((film.hand.pick + 1) % film.n);
    };
    return film;
  },
});
