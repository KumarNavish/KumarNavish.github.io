/* The small things of the page `majority` that lie on the paper beside its pictures: a groove, the marble in it, a slip of paper. Drawn with the table of town.mjs
 * on pure white, without its dots; scripts/desk-shot.mjs makes white transparent and saves them. Runs in the browser. */
import { SHADERS } from '../modules/town.mjs';
SHADERS.ground[1] = SHADERS.ground[1].replace('vec3(.60,.68,.93)', 'vec3(1)');
const { Town } = await import('../modules/town.mjs');
/** what: 'groove', 'marble' or 'slip'. px: pixels for a unit. Gives a PNG, w x h units. */
export function bit(what, w, h, px) {
  const c = document.createElement('canvas'),
    town = new Town(c),
    lens = 8,
    far = h / 2 / Math.tan((lens * Math.PI) / 360);
  town.resize(Math.round(w * px), Math.round(h * px));
  town.box = [-w, w, -3, 4, 1.5];
  town.rest = 192;
  const s = {
    cam: { at: [0, 0, 0], far, yaw: 0, pitch: 50, lens }, blur: 0, away: [0, 0, 99, 99], edge: [1e-4, 1e-4, 1e-4, 1e-4], blocks: [], meshes: [],
    strips: what === 'slip' ? [{ at: [0, 0, 0.05, 0.01], size: [w - 1.3, 2.5, 0.26, 0.1], text: town.none, seed: 0.37, bare: 1 }] : [],
    balls: what === 'marble' ? [{ at: [0, 0, 0.35], r: 0.42, roll: [0.8, 0, 0.6, 0.29, 0.88, -0.38, -0.53, 0.48, 0.7] }] : [],
    line: what === 'groove' ? [1 - w / 2, 0, w - 2, 0.17] : undefined,
  }; // prettier-ignore
  town.frame(s, true);
  for (let i = 0; i < town.rest; i++) town.frame(s, false);
  return c.toDataURL('image/png').split(',')[1];
}
