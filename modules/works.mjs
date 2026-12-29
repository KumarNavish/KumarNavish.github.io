// The four works. Each is one set of papers on a field of 60 by 50 centimetres. Of the first, only the test is told here, the rest by the film.
import { mesh } from './shape.mjs'; import CARDS from './prints.mjs'; import { kit, ready, print, sheet } from './kit.mjs'; import { life } from './life.mjs'; import { pictures } from './four.mjs'; import gaps from './gaps.mjs'; import vote from './vote.mjs'; import stored from './stored.mjs'; import trust from './trust.mjs';
export const BOX = [60, 50], STEPS = 6, PIECES = [gaps, vote, stored, trust];
const image = async (light, name) => { const i = new Image(); i.src = `data/${name}.webp`; await i.decode(); light.card(name, i); kit.made[name] = 1; };
export async function works(light) {
  kit.sun(light); const [points, birds, squares] = await Promise.all(['points', 'birds', 'squares'].map((n) => fetch(`data/${n}.json`).then((r) => r.json()))); PIECES.forEach((p) => p.load(points, light, birds)); pictures.load(squares, birds);
  const live = PIECES.map((p, r) => life(p).rest(r ? 0 : 4)), all = Object.keys(CARDS); let photos; const three = Promise.all(['three', 'small'].map((n) => image(light, n)));
  return { live, three, load: () => photos ??= Promise.all(['kept', 'others'].map((n) => image(light, n))),
    // for the film: a card by its middle, and a ruled sheet whose lines are filled one after the other
    print(name, x, y, k, z, turn) { kit.at(0, 0); const [w, h] = CARDS[name]; print(name, x, y, w * k, h * k, z, turn); mesh.print(''); }, sheet(...a) { kit.at(0, 0); sheet(...a); mesh.print(''); },
    draw(r, x, y, now) { const h = live[r].draw(x, y, now); mesh.print(''); return h; },
    warm() { for (const k of all) if (!kit.made[k]) { ready(k); return true; } return false; } };
}
