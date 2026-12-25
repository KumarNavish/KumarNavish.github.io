/* The birds. data/memory/, all from one program that learned 200 kinds of birds, ten at a time, while it practised old photos; four times:
 * `once`: as many old photos as new ones; `often`: 16 times as many; and both again with a new view at every look (`onceViews`, `oftenViews`).
 *  large/       our photos in their own proportions, for those shown large
 *  photos.bin   the JPEG files of 158 practised photos one after the other, 128 px square
 *  fresh.bin    the same of 120 photos of the same birds that it never practised, 112 px square
 *  memory.json  names[species]; for each of the 158: bytes (file size), shape (width by height), lab (species), slot; example: the photo of the film;
 *               old[120]: which of them stand on the sheet; fresh.bytes, fresh.shape: the 120 beside them, the same bird in the same place;
 *               birds: how many kinds it had learned; once[those], often, onceViews, oftenViews: { old, new: chance of the right species,
 *               right: 1 for each new photo that it named right }; moved: `often` after the small move of the camera; crops: three views it practised;
 *               meet: four photos and their chance before that bird was met;
 *               gap: how much larger the loss is on new photos than on practised ones, mean over the 20 lessons, for `once` and `often`
 *  trainings.json  266 other trainings: gap, and gain: how many more photos in 100 were right with new views */
import { load, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { BirdsFilm } from './birds-film.mjs';

/** The pictures: the 240 small ones, and large the one in front and the four new birds. */
export async function pictures(D) {
  const [old, fresh] = (await Promise.all(['photos', 'fresh'].map((n) => load(`memory/${n}.bin`)))).map((b) => new Uint8Array(b)),
    cut = (u, sizes) => {
      let o = 0;
      return sizes.map((n) => new Blob([u.subarray(o, (o += n))], { type: 'image/jpeg' }));
    },
    to = (blob, n) => createImageBitmap(blob, { resizeWidth: n, resizeHeight: n, resizeQuality: 'high' }),
    kept = cut(old, D.bytes);
  return Promise.all([
    Promise.all([...D.old.map((i) => kept[i]), ...cut(fresh, D.fresh.bytes)].map((b) => to(b, 128))),
    Promise.all([D.example, ...D.meet.map(([i]) => i)].map(async (i) => to(new Blob([await load(`memory/large/${i}.webp`)], { type: 'image/webp' }), 512))),
  ]);
}

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'memory',
  key: 'f',
  town: true,
  stills: [
    'This app names birds. The higher a block, the surer it is of the name. It learns new birds, and practises a few old photos, here on the left.',
    'After much practice it knows these by heart. Of 120 other photos of the same birds it names only 20. This step between the two is the cliff.',
    'A program learns from its mistakes. A block at its full height has almost nothing left to learn. So almost only new birds change the program now.',
    'With a new crop each time the program is unsure again, and learns again. Now it names 35 of the others.',
    'But after little practice, new crops harm: 26 instead of 33. The cliff between known and new photos tells. Low: leave the photo. High: crop it differently.',
    'In 226 of 266 trainings the cliff was right. The others are red.',
  ],
  async load() {
    const [D, trainings] = await Promise.all(['memory', 'trainings'].map((n) => loadJSON(`memory/${n}.json`))),
      film = new BirdsFilm(D, trainings).give(...(await pictures(D)));
    film.entered = (player) => {
      // what was pulled is told to those who do not see it
      let told = film.told();
      const live = document.getElementById('f-live'),
        test = document.getElementById('f-test');
      film.heard = () => {
        if (film.mode === 'turn') (test.value = film.chosen()), test.setAttribute('aria-valuetext', film.tell().replace('<br>', ' '));
        if (film.mode !== 'open' || !film.rests() || told === film.told()) return;
        live.textContent = told = film.told();
      };
      for (const [id, key] of [['f-practice', 'p'], ['f-cut', 'c']]) document.getElementById(id).onclick = () => (film.key({ key }), player.wake(true));
      test.oninput = () => (film.visit(+test.value), player.wake(true));
    };
    return film;
  },
});
