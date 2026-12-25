// Cuts the moving pictures of the home page from the films: data/loops/<id>.mp4 and <id>.webp (the picture that stands while it rests).
//   npm run serve &   then   NODE_PATH=<where playwright is> node scripts/loops.mjs [memory rain ...]
//   node scripts/loops.mjs strip memory     instead a sheet of 25 moments of the loop, in /tmp/strip-memory.jpg; with 0 20: of the film from second 0 to 20
// The loop of `majority` is not made here: its film is a video already (reel.mjs), and the loop is a piece of it.
//   KEEP=/tmp/pictures node scripts/loops.mjs memory     keeps every picture there: a run that was broken off goes on (empty it when the film has changed)
// It needs playwright and ffmpeg. A film is a pure function of time: what is drawn here is what the visitor sees in the film, only nearer.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { shot } from '../modules/film.mjs';
import { mix } from '../modules/stage.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'),
  SITE = process.env.SITE ?? 'http://127.0.0.1:8765',
  OUT = new URL('../data/loops/', import.meta.url).pathname,
  FPS = 30,
  TOWN_FPS = 24,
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
const LOOPS = {
  // the birds stand on the table of town.mjs: the marble goes to much practice and back, and the cliff rises and sinks. Each picture is a photograph (birds())
  memory: { birds: true, stills: [1, 2, 3, 6, 7, 10] },
};

/* The films on the table (town-film.mjs). Here every picture has rested and is a photograph. hand(film, u): puts the film's things where they are at u, from 0 to 1;
 * the loop goes from 0 to 1 and back; its third number counts the pictures, for models that move by step(). long: seconds there; stay: seconds at each end; still: 1, if the last picture stands while the loop rests; frames: so many pictures of light in each picture; top: how much of the stills is cut off above. */
const TOWNS = {
  // 160 versions of a weather program learn until most of them say rain
  'natural-gradient': { stills: [1, 3, 4, 5, 6, 7, 8, 9], size: [1200, 800], crf: 30, long: 2.4, stay: 0.7, frames: 20, hand: '(f, u) => { f.set.umbrella = [12.6, 0.9, 0.12, 0]; f.set.couple = [9.6, -1, 0.12, 0]; f.set.cam = { ...f.set.cam, at: [1.6, 3.1, 0], far: 41.5, shift: [0, 0.02] }; f.pose(u); }' },
  // Boston: from what the map alone lets one expect to what was planned, and back
  'urban-microregions': { stills: [1, 2, 3, 5, 6, 7, 8, 9], size: [1200, 800], quality: 66, crf: 33, long: 2.4, stay: 0.7, frames: 20, still: 1, hand: '(f, u) => { f.set.cam = { ...f.set.cam, at: [-0.1, -3.4, 0], far: 61.5, shift: [0, 0.03] }; f.pose(u); }' },
  // the update: every photo is pushed up and carried to another place, and the pin that says where pizza is stays
  drift: { top: 45, size: [1200, 800], wide: 1080, quality: 55, crf: 37, long: 2.4, stay: 0.7, frames: 20, hand: '(f, u) => { f.set.open = { ...f.set.open, at: [0.9, 5.3, 0], far: 38, shift: [0, 0.05] }; f.marble.x = Math.min(1, 1.5 * u) ** 2 * (3 - 2 * Math.min(1, 1.5 * u)); f.U = u; }' },
  // the clock of Sydney is turned back: the beads leave its one thread for the other, and none is lost
  'gain-graphs': { size: [1200, 800], crf: 27, long: 2.75, stay: 0.7, frames: 24, hand: '(f, u, i) => { f.now = 10 + 1 / 6; f.set.open = { ...f.set.open, at: [0.2, 3.3, 0], far: 39, shift: [0, 0] }; if (i > 5 && i % 4 === 0 && f.turn[4] > -1.99) f.sets(4, f.turn[4] - 0.2); if (i) f.step(1 / 24); }' },
  // three guests go, and the table comes down
  'spectral-bounds': { size: [1200, 800], crf: 27, long: 2.75, stay: 0.7, frames: 24, hand: '(f, u, i) => { f.set.open = { ...f.set.open, at: [0.7, 0.2, 1.7], far: 37, shift: [0, 0] }; const v = { 3: 3, 21: 5, 39: 4 }[i]; if (v) f.send(v); if (i) f.step(1 / 24); }' },
  // many small pulls add up
  'interaction-dynamics': { size: [1200, 800], crf: 27, long: 2.75, stay: 0.7, frames: 24, hand: '(f, u, i) => { f.set.open = { ...f.set.open, at: [0, 0.2, 3.5], far: 40.5, shift: [0, 0] }; const v = { 3: 0, 12: 2, 21: 3, 30: 5 }[i]; if (v !== undefined) f.hang(v); if (i) f.step(1 / 24); }' },
  // the chatbot becomes careful: the wood goes into few blocks, the others sink into the paper
  distillation: { size: [1200, 800], crf: 28, long: 1.9, stay: 0.6, frames: 24, hand: '(f, u) => { const g = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); }; f.marble.x = g(u); f.marble.slow = g(1.06 * u - 0.06); f.marble.turn = (g(u) * f.set.line[2]) / 0.42; }' },
};
/** A picture from the folder KEEP, or it is made and put there. */
async function kept(name, make) {
  if (!process.env.KEEP) return make();
  mkdirSync(process.env.KEEP, { recursive: true });
  const f = `${process.env.KEEP}/${name}`;
  if (!existsSync(f)) writeFileSync(f, await make());
  return readFileSync(f);
}
/** A film on the table, held still, without its words: `moment` takes a picture after some code was run with p, the player, and f, the film. */
async function table(id, w, h) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    page = await browser.newPage({ viewport: { width: w, height: h } });
  page.setDefaultTimeout(600000);
  await page.goto(`${SITE}/#${id}`);
  await page.waitForFunction((id) => document.getElementById(id + '-page')?.player?.open, id);
  await page.addStyleTag({ content: `#title, #${id}-page, #${id}-page *, .town p, :is(html, body, #room)::before, :is(html, body, #room)::after { visibility: hidden !important }` });
  await page.evaluate((id) => {
    const { player: all } = document.getElementById(id + '-page'),
      player = all.front ?? all; // the model before a film has its own
    cancelAnimationFrame(player.raf);
    player.wake = () => {};
    window.player = player;
  }, id);
  return {
    async moment(code, frames, clip, name) {
      const make = async () => {
        await page.evaluate(`{const p = player, f = p.film; p.settle(p.ft, ${frames}); f.town.gl.finish()}`);
        return page.screenshot({ type: 'png', clip });
      };
      await page.evaluate(`{const p = player, f = p.film; ${code}}`);
      return name ? kept(name, make) : make();
    },
    beats: await page.evaluate('player.film.beats?.filter((b) => b.say).map((b) => player.film.lines.find((l) => l[2] === b.say)[1] - 0.3)'),
    close: () => browser.close(),
  };
}
const save = (name, picture, wide = 'iw', quality = 78) => ffmpeg([picture], '-vf', `scale=${wide}:-1:flags=lanczos`, '-c:v', 'libwebp', '-quality', String(quality), '-frames:v', '1', name);
async function loop(id) {
  const { size, crf, wide = size[0], quality, long, stay, frames, hand, still = 0 } = TOWNS[id],
    t = await table(id, ...size),
    n = Math.round(long * TOWN_FPS),
    there = [];
  for (let i = 0; i <= n; i++) there.push(await t.moment(`p.opening = true; (${hand})(f, ${i / n}, ${i})`, frames, undefined, `${id}-${i}.png`));
  await t.close();
  const rest = Math.round(stay * TOWN_FPS),
    all = [...Array(rest).fill(there[0]), ...there, ...Array(rest).fill(there[n]), ...there.slice(1, -1).reverse()];
  await save(`${OUT}${id}.webp`, there[still * n], wide, quality);
  await ffmpeg(all, '-vf', `format=gbrp,scale=${wide}:-2:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', String(crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', `${OUT}${id}.mp4`);
  console.log(id, ...['mp4', 'webp'].map((e) => `${e} ${Math.round(statSync(`${OUT}${id}.${e}`).size / 1000)} KB`));
}
/** One still for each movement of such a film, for the birds only for those in LOOPS: node scripts/loops.mjs stills distillation */
async function stills(id) {
  const to = (k) => new URL(`../data/${id}/still-${k + 1}.webp`, import.meta.url).pathname;
  const t = await table(id, 1080, 675),
    at = (LOOPS[id] ?? TOWNS[id])?.stills?.map((k) => t.beats[k]) ?? t.beats;
  for (let k = 0; k < at.length; k++) await save(to(k), await t.moment(`p.opening = false; p.t = ${at[k]}; f.mode = 'film'`, 30, { x: 0, y: TOWNS[id]?.top ?? 0, width: 1080, height: 525 }));
  await t.close();
}

/** The film of a work, held still; the function that comes back draws one moment of it as a JPEG. */
async function open(id, w, h, as = [w, h]) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${SITE}/#${id}`);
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
    const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', ...(frames[0][0] === 0x89 ? ['-c:v', 'png', '-framerate', String(TOWN_FPS)] : ['-c:v', 'mjpeg', '-framerate', args.includes('25') ? '25' : String(FPS)]), '-i', '-', ...args], { stdio: ['pipe', 'inherit', 'inherit'] });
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
/** The loop of the birds: 5.2 seconds, 25 pictures each; the way back is the way there. */
async function birds(id) {
  const [w, h] = LARGE,
    browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    page = await browser.newPage({ viewport: { width: w, height: h } });
  page.setDefaultTimeout(120000);
  await page.goto(`${SITE}/#${id}`);
  await page.waitForFunction((id) => document.getElementById(id + '-page')?.player?.open, id);
  await page.evaluate(
    async ({ id, w, h }) => {
      const { goes, N } = await import('./modules/birds-film.mjs'),
        { player } = document.getElementById(id + '-page'),
        { film } = player,
        { little, often } = film.states,
        ease = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * u * (u * (6 * u - 15) + 10));
      player.stop();
      player.wake = () => {};
      film.frame(w, h);
      film.town.resize(w, h);
      window.moment = (u) => {
        film.mode = 'open';
        film.marble.x = ease(u / 0.72);
        for (let i = 0; i < 2 * N; i++) film.h[i] = goes(i, little[i], often[i], Math.max(0, (u - 0.12) / 0.88));
        const s = film.scene(0);
        s.cam = { ...s.cam, at: [0.1, 2.9, 0.3], far: 44, shift: [0, 0.02] };
        s.edge = [0.05, 0.1, 0.05, 0.08];
        film.town.frame(s, true);
        for (let k = 0; k < 16; k++) film.town.frame(s, false);
        return film.town.canvas.toDataURL('image/jpeg', 0.97).split(',')[1];
      };
    },
    { id, w, h },
  );
  const way = [];
  for (let k = 0; k <= 50; k++) way.push(await kept(`${id}-${k}.jpg`, async () => Buffer.from(await page.evaluate((u) => moment(u), k / 50), 'base64')));
  await browser.close();
  const hold = (p, n) => Array.from({ length: n }, () => p),
    all = [...hold(way[0], 6), ...way, ...hold(way.at(-1), 18), ...[...way].reverse(), ...hold(way[0], 6)],
    white = "lutrgb=r='val*1.012':g='val*1.012':b='val*1.012',drawbox=x=1388:y=590:w=52:h=130:color=white:t=fill"; // and the end of a pencil at the edge goes
  await ffmpeg(all, '-vf', `format=gbrp,${white},scale=${w}:-2:out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-r', '25', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '32', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', `${OUT}${id}.mp4`);
  await ffmpeg([way.at(-1)], '-vf', `format=gbrp,${white},scale=768:-1:flags=lanczos`, '-c:v', 'libwebp', '-compression_level', '6', '-quality', '36', '-frames:v', '1', `${OUT}${id}.webp`);
  console.log(id, ...['mp4', 'webp'].map((e) => `${e} ${Math.round(statSync(`${OUT}${id}.${e}`).size / 1000)} KB`));
}
async function cut(id) {
  if (LOOPS[id].birds) return birds(id);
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
else if (what === 'stills') await stills(...rest);
else {
  const ids = what ? [what, ...rest] : [...Object.keys(LOOPS), ...Object.keys(TOWNS)];
  await Promise.all([0, 1, 2].map(async () => {
    while (ids.length) await (TOWNS[ids[0]] ? loop : cut)(ids.shift());
  }));
}
