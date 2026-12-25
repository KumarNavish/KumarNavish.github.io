// Takes the photograph of the home page and its short films (desk.mjs): data/home/table.webp, phone.webp, and <id>.mp4, the piece of the wide picture in which
// one small thing moves.   npm run serve &   then   NODE_PATH=<where playwright is> node scripts/desk-shot.mjs wide tall memory drift ...
// dial: also the groove, the marble and the slip of paper of the page `majority` (dial.mjs).
// Needs playwright and ffmpeg. Where the films lie over the photograph stands in modules/pieces.mjs.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { statSync, writeFileSync } from 'node:fs';
import { PIECES } from '../modules/pieces.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'),
  SITE = process.env.SITE ?? 'http://127.0.0.1:8765',
  OUT = new URL('../data/home/', import.meta.url).pathname,
  WHITE = "lutrgb=r='val*1.012':g='val*1.012':b='val*1.012'", // what is nearly white becomes white before it is packed
  SIZE = { wide: [2400, 1500], tall: [1200, 1540] },
  FILM = [1920, 1200],
  FPS = 20,
  LONG = 1.7;
const ffmpeg = (pictures, ...args) =>
  new Promise((ok, no) => {
    const f = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', ...args], { stdio: ['pipe', 'inherit', 'inherit'] });
    f.on('close', (c) => (c ? no(Error('ffmpeg ' + c)) : ok()));
    for (const p of pictures) f.stdin.write(p);
    f.stdin.end();
  });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function table(set) {
  const page = await browser.newPage();
  page.setDefaultTimeout(1.2e6);
  page.on('pageerror', (e) => console.log(e.message));
  await page.goto(SITE + '/404.html');
  await page.addStyleTag({ url: '/site.css' });
  await page.evaluate(async (set) => {
    const { Table } = await import('/scripts/desk.mjs'),
      c = document.createElement('canvas');
    window.table = await Table.open(c, set);
    window.shot = (w, h, frames, clip) => {
      table.photo(w, h, frames, clip);
      if (!clip) return c.toDataURL('image/png').split(',')[1];
      const o = document.createElement('canvas');
      [o.width, o.height] = clip.slice(2);
      o.getContext('2d').drawImage(c, -clip[0], -clip[1]);
      return o.toDataURL('image/png').split(',')[1];
    };
  }, set);
  return page;
}
/** What lies on white becomes a picture without the white: laid on white it looks as before. Paper (warmer than white) stays whole. */
const lifted = "format=gbrap,geq=r='A(r)':g='A(g)':b='A(b)':a='if(W,255,255-min(min(r(X,Y),g(X,Y)),b(X,Y)))'".replace(/A\((.)\)/g, "if(W,$1(X,Y),clip(255*($1(X,Y)-min(min(r(X,Y),g(X,Y)),b(X,Y)))/max(255-min(min(r(X,Y),g(X,Y)),b(X,Y)),1),0,255))").replaceAll('W,', 'gt(r(X,Y),b(X,Y)+2),');
for (const what of process.argv.slice(2)) {
  if (what === 'dial') {
    for (const [name, w, h, px] of [['groove', 10, 1, 100], ['marble', 2.4, 1.6, 100], ['slip', 6, 3, 90]]) {
      const page = await browser.newPage();
      page.on('pageerror', (e) => console.log(e.message));
      await page.goto(SITE + '/404.html');
      const png = Buffer.from(await page.evaluate(async (a) => (await import('/scripts/dial.mjs')).bit(...a), [name, w, h, px]), 'base64'),
        to = new URL(`../data/majority/${name}.webp`, import.meta.url).pathname;
      await ffmpeg([png], '-vf', `format=gbrp,${WHITE},${lifted}`, '-c:v', 'libwebp', '-quality', '82', '-frames:v', '1', to);
      console.log(name, statSync(to).size);
      await page.close();
    }
  } else if (SIZE[what]) {
    const page = await table(what),
      raw = Buffer.from(await page.evaluate(([w, h]) => shot(w, h, 128), SIZE[what]), 'base64'),
      name = OUT + (what === 'wide' ? 'table' : 'phone') + '.webp';
    writeFileSync(`/tmp/desk-${what}.png`, raw);
    console.log(what, JSON.stringify(await page.evaluate('table.seen')));
    await ffmpeg([raw], '-vf', WHITE, '-c:v', 'libwebp', '-compression_level', '6', '-quality', what === 'wide' ? '76' : '66', '-frames:v', '1', name);
    console.log(name, statSync(name).size);
    await page.close();
  } else {
    const page = await table('wide'),
      clip = PIECES[what].map((v, i) => 2 * Math.round((v * FILM[i % 2]) / 200)),
      n = Math.round(LONG * FPS),
      all = [];
    for (let k = 0; k < n; k++) all.push(Buffer.from(await page.evaluate(([what, u, w, h, clip]) => (table.move(what, u), shot(w, h, 30, clip)), [what, k / (n - 1), ...FILM, clip]), 'base64'));
    writeFileSync(`/tmp/desk-${what}.png`, all[Math.round(n * 0.5)]);
    await ffmpeg(all, '-vf', `format=gbrp,${WHITE},scale=out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '25', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', `${OUT}${what}.mp4`); // prettier-ignore
    console.log(what, clip, statSync(`${OUT}${what}.mp4`).size);
    await page.close();
  }
}
await browser.close();
