// Cuts the moving pictures of the home page from the films: data/loops/<id>.mp4 and <id>.webp (the picture that stands while it rests).
//   npm run serve &   then   NODE_PATH=<where playwright is> node scripts/loops.mjs [memory drift ...]
//   node scripts/loops.mjs strip memory     instead a sheet of 25 moments of the loop, in /tmp/strip-memory.jpg; with 0 20: of the film from second 0 to 20
// It needs playwright and ffmpeg. A film is a pure function of time: what is drawn here is what the visitor sees in the film, only nearer.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { shot } from '../modules/film.mjs';
import { mix } from '../modules/stage.mjs';
import { T as BIRDS } from '../modules/birds-film.mjs';
import { T as PIZZA } from '../modules/drift-film.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'),
  SITE = process.env.SITE ?? 'http://127.0.0.1:8765',
  OUT = new URL('../data/loops/', import.meta.url).pathname,
  FPS = 30,
  LARGE = [1440, 960],
  SMALL = [960, 576],
  PAPER = [1440, 864]; // the place of a paper, drawn large

/**
 * t       [[second of the loop, second of the film], ...]: straight in between, so that the rests for reading can be left out
 * cam     [[second of the loop, camera], ...] of our own; or
 * zoom, x, y   the film's camera, so much nearer, with this point of its picture (0 to 1) in the middle
 * as      the film is laid out for a window of this size (an upright one: as on a phone); then with cam
 * words   which words of the floor stay (all, if left out)
 * back    the loop plays back to its start; else its end dissolves into it
 * wide    how many pixels the file is wide, if not as drawn; crf: how strongly it is packed
 * still   the second that stands while it rests
 */
const NEAR = { x: 64, y: 1558, zoom: 6.2, pitch: 34, yaw: 6, blur: 16 },
  PINNED = { x: -20, y: 14, zoom: 1.75, pitch: 44, yaw: 8, blur: 24 },
  MEMORY = [[0, BIRDS.PUTS - 0.05], [0.3, BIRDS.PUTS + 0.05], [1.2, BIRDS.ONLY - 0.05], [1.4, BIRDS.PUSH - 0.35], [4.2, BIRDS.ASK - 0.15], [5.2, BIRDS.ASK - 0.05]],
  DRIFT = [[0, PIZZA.COUNT], [0.4, PIZZA.PUSH - 0.1], [3.7, PIZZA.MOVED - 0.1], [3.8, PIZZA.ROUND2 + 0.05], [5.1, PIZZA.PALE2 + 0.62], [5.7, PIZZA.COUNT2]];
const LOOPS = {
  // new birds are learned, and with each one the old photo fades. The camera stands where three prints lie in the film (y: see `alone`)
  memory: { size: LARGE, crf: 27, still: 0.72, words: [], t: MEMORY, cam: [[0, NEAR]] },
  // new dishes are pushed in, and the pizzas move away from the pin that says where pizza is
  drift: { size: LARGE, wide: 1120, crf: 34, still: 0, t: DRIFT, cam: [[0, PINNED]] },
  // one mistake is outvoted; then a second chatbot makes the same one, and the wrong amount wins
  majority: { size: LARGE, still: 4.6, t: [[0, 25.6], [1.1, 26.16], [3.6, 28.55], [5.6, 28.7]], cam: [[0, { x: 0, y: 584, zoom: 6.3, pitch: 56 }], [5.6, { x: 0, y: 584, zoom: 6.3, pitch: 56 }]], words: ['chatbot 1', 'chatbot 2', 'chatbot 3', 'Mia'] },
  // every word has a chance to come next; one is picked, and flies into the sentence
  distillation: { size: LARGE, as: [560, 860], crf: 24, still: 4.6, t: [[0, 3.7], [1.8, 5.5], [2.4, 6.88], [3.5, 7.95], [5.6, 7.96]], cam: [[0, { x: 20, y: -300, zoom: 1.36, pitch: 20 }], [5.6, { x: 20, y: -300, zoom: 1.36, pitch: 20 }]] },
  // one window with rain that says 90%, and all around it copies of the same forecast that say something else
  'natural-gradient': { size: PAPER, wide: 1120, crf: 30, back: true, still: 3.4, t: [[0, 0.1], [1.3, 1.5], [2.2, 3.82], [3.45, 3.88]], cam: [[0, { x: 48, y: 863, zoom: 12.4, pitch: 15, yaw: -5, blur: 20 }], [1.2, { x: 48, y: 863, zoom: 12.4, pitch: 15, yaw: -5, blur: 20 }], [3.2, { x: 48, y: 880, zoom: 3.5, pitch: 12, yaw: -5, blur: 10 }], [3.45, { x: 48, y: 880, zoom: 3.5, pitch: 12, yaw: -5, blur: 10 }]] },
  // no parking is free: the van must pass all the cars, and the driver walks back while the time runs
  'urban-microregions': { size: PAPER, wide: 1120, crf: 22, still: 5.2, t: [[0, 12.2], [2.6, 14.76], [5, 17.12], [6.2, 17.14]], cam: [[0, { x: -612, y: -400, zoom: 4.5, pitch: 42, yaw: -8 }], [6.2, { x: -612, y: -400, zoom: 4.5, pitch: 42, yaw: -8 }]] },
  // Basel, New York, São Paulo and home again: the watch is an hour wrong
  'gain-graphs': { size: [1440, 864], wide: 1120, crf: 30, still: 6.6, t: [[0, 3.75], [1.7, 5.5], [1.9, 7.52], [2.8, 8.3], [3.9, 9.4], [4.4, 11.1], [5.5, 12.2], [6.6, 13.5], [7.4, 13.6]], zoom: 1.45, x: 0.47, y: 0.45, words: ['Basel', 'New York', 'São Paulo'] },
  // the ring is taken; what the seven say does not fit together
  'spectral-bounds': { size: [1440, 864], wide: 1120, crf: 26, still: 6.4, t: [[0, 1.5], [1, 2.42], [1.3, 5.35], [2.6, 6.95], [2.9, 8.95], [4, 10.75], [4.3, 12.4], [6.3, 14.85], [7, 14.95]], zoom: 1.42, y: 0.43 },
  // a hateful post, covered, and people who answer it
  'interaction-dynamics': { size: [1440, 864], wide: 1120, crf: 26, still: 4.8, t: [[0, 3.65], [2.1, 5.8], [2.3, 45.1], [4.1, 46.9], [5.4, 47]], zoom: 1.08, y: 0.44 },
};

/** The film of a work, held still; the function that comes back draws one moment of it as a JPEG. */
async function open(id, w, h, as = [w, h]) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${SITE}/#${id}/1`);
  await page.waitForFunction((id) => document.getElementById(id + '-page')?.player?.open, id, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(
    async ({ id, w, h, as }) => {
      const { stage } = await import('./modules/stage.mjs'),
        { player } = document.getElementById(id + '-page'),
        { film } = player,
        c = new OffscreenCanvas(w, h).getContext('2d');
      player.stop();
      player.wake = () => {};
      film.onstage?.();
      const s = stage();
      s.soft = 1;
      s.size(w, h, 1);
      const free = film.frame(...as);
      window.moment = async (t, { zoom = 1, x = 0.5, y = 0.5, cam, words }) => {
        film.tick?.(1 / 30, t);
        const q = film.at(t, { idle: 0, calm: false, come: 1, trying: null });
        window.seen = q.cam;
        if (words) q.words = q.words?.filter((o) => words.includes(o.s));
        const f = cam ? [0, 0, w, h] : [w / 2 + (free[0] + free[2] / 2 - x * w) * zoom, h / 2 + (free[1] + free[3] / 2 - y * h) * zoom, 0, 0];
        q.cam = cam ?? { ...q.cam, zoom: q.cam.zoom * zoom };
        s.show({ come: 1, ...q, white: null }, f);
        c.fillStyle = '#fff';
        c.fillRect(0, 0, w, h);
        c.drawImage(s.canvas, 0, 0);
        const b = new Uint8Array(await (await c.canvas.convertToBlob({ type: 'image/jpeg', quality: 0.97 })).arrayBuffer());
        let o = '';
        for (let i = 0; i < b.length; i += 8192) o += String.fromCharCode(...b.subarray(i, i + 8192));
        return btoa(o);
      };
    },
    { id, w, h, as },
  );
  return { seen: () => page.evaluate(() => window.seen), moment: async (t, o) => Buffer.from(await page.evaluate(([t, o]) => moment(t, o), [t, o]), 'base64'), close: () => browser.close() };
}
/** What is drawn `s` seconds after the start of a loop. */
const draw = (film, { t, cam, ...o }, s) => {
  const at = t.findIndex(([a], i) => i && a >= s),
    k = at < 0 ? t.length - 1 : at,
    [[a, from], [b, to]] = [t[k - 1], t[k]];
  return film.moment(mix(from, to, (s - a) / (b - a)), { ...o, cam: cam && shot(cam, s) });
};
/** Pictures (JPEG) go into ffmpeg one after the other. */
const ffmpeg = (frames, ...args) =>
  new Promise((done, fail) => {
    const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', ...args], { stdio: ['pipe', 'inherit', 'inherit'] });
    p.on('close', (c) => (c ? fail(Error('ffmpeg ' + c)) : done()));
    p.stdin.on('error', () => {});
    p.stdin.end(Buffer.concat(frames));
  });

/** A sheet of moments, to choose from. */
async function strip(id, a, b, n = 25) {
  const o = LOOPS[id],
    film = await open(id, ...o.size, o.as),
    long = o.t.at(-1)[0],
    all = [];
  for (let i = 0; i < n; i++) {
    all.push(await (b === undefined ? draw(film, o, (long * i) / (n - 1)) : film.moment(+a + ((b - a) * i) / (n - 1), {})));
    if (b !== undefined && i % 6 === 0) console.log(id, (+a + ((b - a) * i) / (n - 1)).toFixed(2), JSON.stringify(await film.seen()));
  }
  await film.close();
  await ffmpeg(all, '-vf', `scale=384:-1,tile=5x${Math.ceil(n / 5)}:padding=4:color=gray`, '-frames:v', '1', `/tmp/strip-${id}.jpg`);
}
async function cut(id) {
  const { still, back, wide, crf = 22, ...o } = LOOPS[id],
    film = await open(id, ...o.size, o.as),
    n = Math.round(o.t.at(-1)[0] * FPS),
    all = [];
  for (let i = 0; i <= n; i++) all.push(await draw(film, o, i / FPS));
  const stands = await draw(film, o, still);
  await film.close();
  const one = 0.6, // so long it dissolves
    long = back ? [...all, ...all.slice(1, -1).reverse()] : all,
    // the last moments lie over the first ones and go: the loop starts where they are gone
    // white stays white: what is nearly so becomes so, before it is packed
    ends = `lutrgb=r='val*1.012':g='val*1.012':b='val*1.012',scale=${wide ?? o.size[0]}:-2:flags=lanczos+accurate_rnd+full_chroma_int:out_range=tv:out_color_matrix=bt709,format=yuv420p`,
    end = back ? ['-vf', `format=gbrp,${ends}`] : ['-filter_complex', `[0]format=gbrp,split[a][b];[a]trim=0:${one},setpts=PTS-STARTPTS[c];[b]trim=${one},setpts=PTS-STARTPTS[d];[d][c]xfade=duration=${one}:offset=${((n + 1) / FPS - 2 * one).toFixed(3)},${ends}`];
  await ffmpeg(long, ...end, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', `${OUT}${id}.mp4`);
  await ffmpeg([stands], '-vf', `scale='min(1120,iw)':-1:flags=lanczos`, '-c:v', 'libwebp', '-quality', '74', '-frames:v', '1', `${OUT}${id}.webp`);
  console.log(id, ...['mp4', 'webp'].map((e) => `${e} ${Math.round(statSync(`${OUT}${id}.${e}`).size / 1000)} KB`));
}

mkdirSync(OUT, { recursive: true });
const [what, ...rest] = process.argv.slice(2);
if (what === 'strip') await strip(...rest);
else {
  const ids = what ? [what, ...rest] : Object.keys(LOOPS);
  await Promise.all([0, 1, 2].map(async () => {
    while (ids.length) await cut(ids.shift());
  }));
}
