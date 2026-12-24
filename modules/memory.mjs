/* The birds. data/memory/, all from one program that learned 200 kinds of birds, ten at a time, while it practised old photos; four times:
 * `once`: as many old photos as new ones; `often`: 16 times as many; and both again with a new view at every look (`onceViews`, `oftenViews`).
 *  large/       our photos in their own proportions, for the one shown large
 *  photos.bin   the JPEG files of 158 practised photos one after the other, 128 px square
 *  fresh.bin    the same of 120 photos of the same birds that it never practised, 112 px square
 *  lesson.bin   how sure the very small program of learn.mjs is of the example: 12 x 568 bytes, see TOLD and VIEWS there
 *  memory.json  names[species]; for each of the 158: bytes (file size), shape (width by height), lab (species), slot; example: the photo of the film;
 *               old[120]: which of them lie on the sheet; fresh.bytes, fresh.shape: the 120 beside them, the same bird in the same place;
 *               birds: how many kinds it had learned; once[those], often, onceViews, oftenViews: { old, new: chance of the right species,
 *               right: 1 for each new photo that it named right }; moved: `often` after the small move of the camera; crops: three views it practised;
 *               first: the example after 0, 5, 11 and 22 lots of new photos; meet: four photos and their chance before that bird was met;
 *               gap: how much larger the loss is on new photos than on practised ones, mean over the 20 lessons, for `once` and `often`
 *  trainings.json  266 other trainings: gap, and gain: how many more photos in 100 were right with new views */
import { $, load, loadJSON } from './frame.mjs';
import { filmPage } from './film-page.mjs';
import { Birds, classmates } from './birds-film.mjs';
import { PIX, seedOf, teach } from './learn.mjs';
import { Strips } from './strips.mjs';
import { Phone } from './phone.mjs';
import { ripples } from './ripple.mjs';

/* The visitor's photo is read, shrunk and learned here; it is neither sent nor kept. */
const canvas = (w, h) => new OffscreenCanvas(w, h).getContext('2d', { alpha: false, willReadFrequently: true });
/** A file as a picture, turned the way it was taken. */
async function open(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    // some kinds of photo are only opened by the page itself
    const pic = new Image(),
      url = URL.createObjectURL(file);
    try {
      pic.src = url;
      await pic.decode();
      return pic;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}
/** Halved until it is small, so that no fine pattern turns into stripes. From a very long photo only its middle is taken. */
function small(pic) {
  const w = pic.naturalWidth ?? pic.width,
    h = pic.naturalHeight ?? pic.height;
  if (!w || !h) throw Error('empty');
  let a = Math.min(w, 2.2 * h),
    b = Math.min(h, 1.8 * w),
    from = pic,
    x = (w - a) / 2,
    y = (h - b) / 2;
  const shape = a / b;
  for (let size = Math.min(2048, Math.max(a, b)); ; size = Math.max(512, size / 2)) {
    const c = canvas(Math.max(1, Math.round(shape > 1 ? size : size * shape)), Math.max(1, Math.round(shape > 1 ? size / shape : size)));
    c.fillStyle = '#fff';
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(from, x, y, a, b, 0, 0, c.canvas.width, c.canvas.height);
    if (from === pic) pic.close?.();
    [from, x, y, a, b] = [c.canvas, 0, 0, c.canvas.width, c.canvas.height];
    if (size <= 512) return { pic: from, shape };
  }
}
/** Its red, green and blue, as the AIs get them. */
function pixels(pic) {
  const c = canvas(PIX, PIX);
  c.imageSmoothingQuality = 'high';
  c.drawImage(pic, 0, 0, PIX, PIX);
  return c.getImageData(0, 0, PIX, PIX).data.filter((_, i) => i % 4 < 3);
}

export const { start, enter, leave, pass, isOpen } = filmPage({
  id: 'memory',
  key: 'f',
  stills: [
    'This app names birds. You show a photo, it says the name. When it is wrong, its memory changes a little. So it learns.',
    'It cannot store every old photo, so it keeps a few and practises them. New birds change the same memory. Of 120 other photos of the old birds, 66 were right. After 200 kinds of birds, only 33 are.',
    'It practises 16 times as much. Now the kept photos are perfect, but only 20 of the other photos are right.',
    'It knows the kept photo by heart, so it makes hardly any mistake here. Hardly a mistake, hardly a change: only the new birds, in red, change its memory now.',
    'So we move the frame to make a new cut of the old photo, and it teaches again. With a new cut each time, 35 others are right instead of 20. Too early, new cuts only confuse the app. The gap between the two sheets tells us: small, leave the photo; wide, cut it differently.',
    '266 other trainings, each with its two sheets and its own gap. In 226 of them the gap told us rightly if new cuts help. The other 40 are red.',
  ],
  async load(stage) {
    const bytes = (x) => new Uint8Array(x),
      [D, trainings, old, fresh, lesson] = await Promise.all([loadJSON('memory/memory.json'), loadJSON('memory/trainings.json'), ...['photos', 'fresh', 'lesson'].map((n) => load(`memory/${n}.bin`).then(bytes))]),
      film = new Birds(D, lesson, trainings),
      whole = async (i) => createImageBitmap(new Blob([await load(`memory/large/${i}.webp`)], { type: 'image/webp' })),
      cut = (u, sizes) => {
        let o = 0;
        return sizes.map((n) => new Blob([u.subarray(o, (o += n))], { type: 'image/jpeg' }));
      },
      files = cut(old, D.bytes),
      sets = [stage.pictures(0, { width: 128, count: files.length }), stage.pictures(1, { width: 112, count: D.fresh.bytes.length })],
      large = [film.hero, ...D.meet.map(([i]) => i), D.old[118]],
      big = stage.pictures(2, { width: 512, count: large.length + 3 }); // then the other photo of the same bird; the two last ones: the photo of "Your turn", the one that comes and the one that goes
    await Promise.all([
      ...[files, cut(fresh, D.fresh.bytes)].map(async (list, k) => (await Promise.all(list.map((f) => createImageBitmap(f)))).forEach((p, i) => sets[k].set(i, p))),
      ...large.map(async (i, k) => big.set(k, await whole(i))),
      createImageBitmap(cut(fresh, D.fresh.bytes)[118]).then((p) => big.set(large.length, p)),
    ]);
    for (const s of [...sets, big]) s.ready();
    film.big = Object.fromEntries([...large.map((i, k) => [!k ? 'hero' : k > D.meet.length ? 'first' : 'pick' + i, { front: big.at(k) }]), ['other', { front: big.at(large.length) }]]);
    // the two sheets as they are seen from far away in the other trainings: a few of their photos, as strong as they are printed
    const minis = stage.pictures(3, { width: 256, count: 2 }),
      FEW = [...D.old.keys()].filter((i) => i % 7 === 3 && D.often.old[i] > 0.9).slice(0, 12);
    await Promise.all(
      [D.old.map((i) => files[i]), cut(fresh, D.fresh.bytes)].map(async (list, k) => {
        const prints = await Promise.all(FEW.map((i) => createImageBitmap(list[i])));
        minis.set(k, (o, w, h) =>
          prints.forEach((p, i) => {
            const at = [((i % 4) + 0.05) * (w / 4), (Math.floor(i / 4) + 0.05) * (h / 3), 0.9 * (w / 4), 0.9 * (h / 3)];
            o.globalAlpha = 1;
            o.fillStyle = '#e3eaf8';
            o.fillRect(...at);
            o.globalAlpha = D.often[k ? 'new' : 'old'][FEW[i]];
            o.drawImage(p, ...at);
            o.globalAlpha = 1;
          }),
        );
      }),
    );
    minis.ready();
    film.sheets = [minis.at(0), minis.at(1)];
    ripples(stage);
    new Strips(stage);
    new Phone(stage);
    // the same by keyboard and for screen readers
    film.entered = (player) => {
      film.player = player;
      choice(film, player, files, big, large.length + 1, whole);
    };
    return film;
  },
});

/** Another photo: the visitor's, chosen, dropped on the page, pasted or taken with a phone, or one of ours. It is learned here. */
function choice(film, player, files, big, places, whole) {
  const page = $('#memory-page'),
    file = $('#f-file'),
    { D } = film;
  let stop = null,
    turn = 0,
    place = 0;
  film.told = () => {
    document.getElementById('f-live').textContent = film.tell();
    player.wake(true);
  };
  page.querySelector('.say').after($('#f-own'));
  /** id: which of ours, or -1 for the visitor's. */
  const show = async (id, get) => {
      const now = ++turn;
      if (player.t < player.end) player.seek(player.end);
      try {
        const { pic, shape, mine } = await get(),
          seed = seedOf(mine),
          ids = classmates(D.lab, seed, D.lab[id]),
          all = [mine, ...(await Promise.all(ids.map((i) => createImageBitmap(files[i])))).map(pixels)],
          rgb = new Uint8Array(all.length * mine.length);
        if (now !== turn) return; // another one has come meanwhile
        all.forEach((p, k) => rgb.set(p, k * mine.length));
        stop?.();
        place = 1 - place;
        big.set(places + place, pic);
        big.ready();
        const front = big.at(places + place),
          { hero, ...fixed } = film.big;
        film.sorry = '';
        film.bring({ id, shape });
        film.big = { ...fixed, hero, [film.name()]: { front } };
        const { on } = film;
        stop = teach(rgb, seed, (told) => {
          if (film.on !== on) return;
          film.hear(told);
          player.wake();
        });
        film.told();
      } catch (e) {
        console.info('Not opened:', e.message);
        if (now !== turn) return;
        film.sorry = 'This one does not open here. Try a JPEG.';
        film.told();
      }
    },
    take = (f) =>
      f &&
      show(-1, async () => {
        const { pic, shape } = small(await open(f));
        return { pic, shape, mine: pixels(pic) };
      });
  let next = film.hero;
  $('#f-other').onclick = () => {
    // a step that comes past all photos, each time to another bird
    next = (next + 35) % files.length;
    const i = next;
    show(i, async () => ({ pic: await whole(i), shape: D.shape[i], mine: pixels(await createImageBitmap(files[i])) }));
  };
  $('#f-choose').onclick = () => file.click();
  file.onchange = () => {
    take(file.files[0]);
    file.value = '';
  };
  page.addEventListener('dragover', (e) => e.preventDefault());
  page.addEventListener('drop', (e) => {
    e.preventDefault();
    take(e.dataTransfer.files[0]);
  });
  document.addEventListener('paste', (e) => player.open && take([...e.clipboardData.files].find((f) => f.type.startsWith('image/'))));
}
