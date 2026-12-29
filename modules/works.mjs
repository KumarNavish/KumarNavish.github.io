// The table: four works from top to bottom, six steps from left to right. Each sheet is 60 by 50 centimetres. The first work is told by the film, the other three are alive.
import { mesh, ease } from './shape.mjs'; import CARDS from './prints.mjs'; import { kit, ready, print, paper, novel, sheet, mix, part, clamp, YELLOW } from './kit.mjs'; import { life } from './life.mjs'; import gaps from './gaps.mjs'; import vote from './vote.mjs'; import stored from './stored.mjs'; import trust from './trust.mjs';
export const BOX = [60, 50], STEPS = 6, PIECES = [gaps, vote, stored, trust];
const WORDS = ['The', 'dog', 'ran', 'after', 'the', 'cat'], FOUR = [.316, .141, .14, .034], card = (n, x, y, turn = 0) => { const [w, h] = CARDS[n]; print(n, x + w / 2, y + h / 2, w, h, .1, turn); };
const words = [
  () => WORDS.forEach((w, i) => novel(w, 1 + (i % 3) * 20.4, i < 3 ? 26 : .5, 17.6, 23.5, 2.2)),
  () => { card('length', 0, 38); const s = (x, k) => sheet(x, 0, 23.2 * 1.1, 31.2 * 1.1, 1.75 * 1.1, 1.6 * 1.1, k); s(2.5, () => 1); s(32, () => .035); },
  () => { sheet(20, 0, 37.1, 49.9, 2.8, 2.56, (i) => (i ? 0 : .96)); let y = 49.5; FOUR.forEach((p) => { const a = Math.sqrt(p) * 1.75 * 1.6 / Math.sqrt(.0343); y -= a; paper(YELLOW, 17 - a / 2, y + a / 2, a, a, .12); y -= 1; }); },
  () => { card('length', 0, 34, -.02); card('sum', 0, 5, .012); }, null,
  () => novel('a novel', 12, 1, 36.1, 48.2, 6.07),
];
export async function table(light) {
  kit.sun(light); const [points, birds] = await Promise.all(['points', 'birds'].map((n) => fetch(`data/${n}.json`).then((r) => r.json()))); PIECES.forEach((p) => p.load(points, light, birds));
  const still = PIECES.map((p, r) => Array.from({ length: STEPS }, (_, c) => (r || c === 4 ? Object.assign(life(p).rest(c), { still: true }) : null))), live = PIECES.map((p, r) => life(p).rest(r ? 0 : 4)); let photos;
  const all = [...Object.keys(CARDS), ...[...WORDS, 'a novel'].map((w) => `book ${w}`)];
  return { live, load: () => photos ??= Promise.all(['kept', 'others'].map(async (n) => { const i = new Image(); i.src = `data/${n}.webp`; await i.decode(); light.card(n, i); kit.made[n] = 1; })),
    // for the film: a card by its middle, and a ruled sheet whose lines are filled one after the other
    print(name, x, y, k, z, turn) { kit.at(0, 0); const [w, h] = CARDS[name]; print(name, x, y, w * k, h * k, z, turn); mesh.print(''); }, sheet(...a) { kit.at(0, 0); sheet(...a); mesh.print(''); },
    draw(r, c, x, y, now, alive) { let h; if (!r && c !== 4) { kit.at(x, y); words[c](); } else h = (alive ? live[r] : still[r][c]).draw(x, y, now); mesh.print(''); return h; },
    warm() { for (const k of all) if (!kit.made[k]) { ready(k); return true; } return false; } };
}
