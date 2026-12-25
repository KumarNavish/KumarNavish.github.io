// Opens every work as a visitor does and says whether the middle of the picture is dark or empty: at the opening, in the middle of the film, at the end after the
// visitor has used it, on the home page after going back, and at the next work after it. All in one page, one after the other, as somebody who reads everything.
//   npm run serve &   then   NODE_PATH=<where playwright is> node scripts/pictures.mjs [900x560] [memory drift ...]
// SHOTS=/tmp/x keeps the pictures there. It ends with 1 if a picture is bad, or if more pictures are drawn by the graphics card at once than are needed.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright'),
  SITE = process.env.SITE ?? 'http://127.0.0.1:8765',
  SHOTS = process.env.SHOTS,
  args = process.argv.slice(2),
  size = args.find((a) => /^\d+x\d+$/.test(a)) ?? '900x560',
  [width, height] = size.split('x').map(Number),
  some = args.filter((a) => a !== size),
  MOST = 2; // the stage and one table

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 600 }),
  page = await context.newPage(),
  eye = await context.newPage(); // looks at the pictures
let bad = 0;
page.setDefaultTimeout(90000);
page.on('pageerror', (e) => (bad++, console.log('ERROR', e.message.slice(0, 300))));
page.on('console', (m) => /context|lost|INVALID|not loaded/i.test(m.text()) && !/GPU stall/.test(m.text()) && console.log('  browser:', m.text().slice(0, 200)));
// every drawing surface of the graphics card is counted while it lives
await page.addInitScript(() => {
  const own = HTMLCanvasElement.prototype.getContext;
  window.drawn = new Set();
  HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
    const c = own.call(this, kind, ...a);
    if (c && /webgl/.test(kind)) window.drawn.add(c);
    return c;
  };
  window.living = () => [...window.drawn].filter((c) => !c.isContextLost()).length;
});
/** Of the middle of the window: how much is dark, how much is not white, and how bright it is. */
const look = async (name) => {
  const png = await page.screenshot({ type: 'png' });
  if (SHOTS) (mkdirSync(SHOTS, { recursive: true }), writeFileSync(`${SHOTS}/${name}.png`, png));
  const r = await eye.evaluate(async (b64) => {
    const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()),
      [w, h] = [Math.round(i.width * 0.6), Math.round(i.height * 0.44)],
      c = new OffscreenCanvas(w, h).getContext('2d');
    c.drawImage(i, -Math.round(i.width * 0.2), -Math.round(i.height * 0.22));
    const d = c.getImageData(0, 0, w, h).data;
    let dark = 0,
      ink = 0,
      sum = 0;
    for (let k = 0; k < d.length; k += 4) {
      const v = (d[k] + d[k + 1] + d[k + 2]) / 3;
      sum += v;
      if (v < 24) dark++;
      if (v < 244) ink++;
    }
    const n = d.length / 4;
    return { dark: dark / n, ink: ink / n, mean: sum / n };
  }, png.toString('base64'));
  const say = r.dark > 0.25 ? 'DARK' : r.ink < 0.01 ? 'EMPTY' : 'good',
    living = await page.evaluate('living()');
  if (say !== 'good' || living > MOST) bad++;
  console.log(`  ${name.padEnd(34)} ${say.padEnd(5)} dark ${(100 * r.dark).toFixed(1)}  things ${(100 * r.ink).toFixed(0)}  bright ${r.mean.toFixed(0)}  surfaces ${living}${living > MOST ? ' TOO MANY' : ''}`);
};
const player = (id, code, ...a) => page.evaluate(([id, code, a]) => new Function('p', 'a', code)(document.getElementById(id + '-page').player, a), [id, code, a]);

await page.goto(SITE + '/');
await page.waitForTimeout(1200);
const all = await page.$$eval('.film-page', (e) => e.map((p) => p.id.slice(0, -5))),
  ids = some.length ? some : all;
console.log(size);
for (const [k, id] of ids.entries()) {
  await page.evaluate((id) => document.querySelector(`.room[data-id="${id}"] .ask`).click(), id);
  await page.waitForFunction((id) => document.getElementById(id + '-page')?.player?.open, id);
  await page.waitForTimeout(3500);
  await look(`${k + 1}-${id}-opening`);
  await page.click(`#${id}-page .why`);
  await page.waitForTimeout(1800);
  const chapters = await player(id, 'return (p.player ?? p).chapters.length');
  for (let i = 0; i < Math.ceil(chapters / 2) - 1; i++) (await page.keyboard.press('ArrowRight'), await page.waitForTimeout(500));
  await page.waitForTimeout(2500);
  await look(`${k + 1}-${id}-middle`);
  // to the end by the line of time, as by its address
  await page.click(`#${id}-page .bar li:last-child button`, { force: true });
  await page.waitForTimeout(5000);
  await look(`${k + 1}-${id}-end`);
  // and use it there: a pull over the middle, a click, keys
  await page.mouse.move(width * 0.5, height * 0.45);
  await page.mouse.down();
  await page.mouse.move(width * 0.56, height * 0.46, { steps: 5 });
  await page.mouse.up();
  await page.mouse.click(width * 0.45, height * 0.5);
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(4000);
  await look(`${k + 1}-${id}-used`);
  await page.click(`#${id}-page header a`, { force: true });
  await page.waitForTimeout(2500);
  await look(`${k + 1}-${id}-home`);
}
await browser.close();
console.log(bad ? `${bad} bad` : 'all good');
process.exitCode = +!!bad;
