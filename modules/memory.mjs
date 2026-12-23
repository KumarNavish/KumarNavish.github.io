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
import { Birds, classmates, PUT } from './birds-film.mjs';
import { PIX, seedOf, teach } from './learn.mjs';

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
    'An AI learns birds from flashcards. It gets surer each time it looks. A stronger colour means that it is surer.',
    'Soon it is sure about 155 of 158 photos.',
    'Move the camera a little, and it is unsure about 117 of 158. It had learned the photos, not the birds.',
    'Another AI saw a new view of each bird every time. After the same move it is unsure about only 15.',
  ],
  async load(stage) {
    const [D, u, grid, large] = await Promise.all([
      loadJSON('memory/memory.json'),
      load('memory/photos.bin').then((x) => new Uint8Array(x)),
      load('memory/grid.bin').then((x) => new Uint8Array(x)),
      loadJSON('memory/memory.json').then((d) => load(`memory/large/${d.example}.webp`)),
    ]);
    const film = new Birds(D, grid),
      cards = stage.pictures(0, { width: 128, count: film.n }),
      names = stage.pictures(1, { width: 192, height: 144, count: film.n }),
      big = stage.pictures(2, { width: 512, count: 5 }), // the two last ones: the visitor's, the one that comes and the one that goes
      name = stage.pictures(3, { width: 1024, height: 768, count: 3 });
    let o = 0;
    const files = D.bytes.slice(0, film.n).map((n) => new Blob([u.subarray(o, (o += n))], { type: 'image/jpeg' }));
    (await Promise.all(files.map((f) => createImageBitmap(f)))).forEach((p, i) => cards.set(i, p));
    D.lab.forEach((l, i) => names.set(i, back(D.names[l])));
    big.set(0, await createImageBitmap(new Blob([large], { type: 'image/webp' })));
    name.set(0, back(D.names[D.lab[film.hero]]));
    for (const s of [cards, names, big, name]) s.ready();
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
      own(film, player, files, big);
      film.told = () => {
        document.getElementById('f-live').textContent = film.tell();
        player.wake(true);
      };
      $('#f-turn').onclick = () => !film.learning && film.choose((film.hand.pick + 1) % film.on.n);
    };
    return film;
  },
});

/** The visitor puts in a photo: chosen, dropped on the page, pasted, or taken with a phone. */
function own(film, player, files, big) {
  const page = $('#memory-page'),
    line = $('#f-own'),
    file = $('#f-file'),
    birds = $('#f-birds'),
    choose = $('#f-choose');
  let stop = null,
    turn = 0,
    place = 3;
  page.querySelector('.say').after(line);
  const say = (text) => {
      film.sorry = text;
      birds.hidden = !film.own;
      line.querySelector('span').hidden ||= !!film.own; // it has been read by then
      film.told();
    },
    take = async (f) => {
      if (!f) return;
      const now = ++turn;
      if (player.t < player.end) player.seek(player.end);
      try {
        const { pic, shape } = small(await open(f)),
          mine = pixels(pic),
          seed = seedOf(mine),
          ids = classmates(film.D.lab, seed),
          all = [mine, ...(await Promise.all(ids.map((i) => createImageBitmap(files[i])))).map(pixels)],
          rgb = new Uint8Array(all.length * mine.length);
        if (now !== turn) return; // another one has come meanwhile
        all.forEach((p, k) => rgb.set(p, k * mine.length));
        stop?.();
        place = 7 - place;
        big.set(place, pic);
        big.ready();
        const front = big.at(place);
        film.bring({ front: [front, ...ids], ids, shape });
        film.big.mine = { front, back: -1 };
        const { own } = film;
        stop = teach(rgb, seed, (k, told) => {
          if (film.own !== own) return;
          film.hear(k, told);
          player.wake();
        });
        say('');
      } catch (e) {
        console.info('Not opened:', e.message);
        if (now === turn) say('This one does not open here. Try a JPEG.');
      }
    };
  choose.onclick = () => file.click();
  // before a photo is in, words of the sentence open it; when the sentence says something else, so does the row
  page.querySelector('.say').onclick = (e) => e.target.closest('button') && file.click();
  film.drawn = (state) => {
    choose.hidden = !film.own && !!state.say?.text.includes(PUT);
    choose.textContent = film.own ? 'Another photo' : 'Choose a photo';
  };
  file.onchange = () => {
    take(file.files[0]);
    file.value = '';
  };
  birds.onclick = () => {
    turn++;
    stop?.();
    film.dismiss();
    say('');
    choose.focus();
  };
  page.addEventListener('dragover', (e) => e.preventDefault());
  page.addEventListener('drop', (e) => {
    e.preventDefault();
    take(e.dataTransfer.files[0]);
  });
  document.addEventListener('paste', (e) => player.open && take([...e.clipboardData.files].find((f) => f.type.startsWith('image/'))));
}
