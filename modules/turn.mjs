// "Your turn", the same for every film: where the thing lies, between the sentence to keep and the sentence for the hand, and how
// large the letters on the floor are there. film.css sets the words of the page to the same sizes (--two, --less).
import { fill, lens, mix } from './stage.mjs';

/** For a window of w x h: the free piece [x, y, w, h] for the thing, equally far from the line above and the sentence below, and the two
 * sizes of letters beside it, in pixels. */
export function turnPart(w, h) {
  const tall = w < 0.8 * h,
    small = w < 1200 || h <= 760,
    side = tall ? 16 : w < 1200 ? 40 : Math.max(72, (w - 1296) / 2),
    top = tall ? 108 : small ? 78 : 88,
    foot = tall ? 232 : small ? 178 : 188;
  return { box: [side, top, w - 2 * side, h - top - foot], two: tall ? 17 : small ? 19 : 21, less: tall ? 13 : 15 };
}
/** The camera straight from above that shows W x H with its middle at x, y in that box. free: the part of the window in whose middle the
 * camera looks (what frame() gives back). */
export function settle({ box }, free, W, H, { x = 0, y = 0, ...o } = {}) {
  const zoom = fill(box, W, H),
    off = (k) => (free[k] + free[k + 2] / 2 - box[k] - box[k + 2] / 2) / zoom;
  return { x: x + off(0), y: y + off(1), zoom, ...o };
}
/** The white over and under the scene: no picture comes near the words. */
export const margins = ({ box }, h) => ({ top: box[1] - 16, bottom: h - box[1] - box[3] - 16, soft: 14 });
/** The white under a film, that rises to `bottom` as your turn comes (u: 0 to 1). */
export const sink = (white, bottom, u) => ({ ...white, bottom: mix(white.bottom, bottom, u), soft: mix(white.soft, 14, u) });
/** The camera that shows all these points, as large as they fit into the box [x, y, w, h] of the window. */
export function fitting(cam, points, box, w, h, free) {
  let c = { x: 0, y: 0, zoom: 0.5, ...cam };
  for (let k = 0; k < 14; k++) {
    const l = lens(c, w, h, free),
      P = points.map((p) => l.see(...p)),
      [x, X, y, Y] = [0, 0, 1, 1].map((i, j) => Math[j % 2 ? 'max' : 'min'](...P.map((p) => p[i])));
    c = { ...c, x: c.x + ((x + X) / 2 - box[0] - box[2] / 2) / c.zoom, y: c.y + ((y + Y) / 2 - box[1] - box[3] / 2) / c.zoom / Math.cos((c.pitch * Math.PI) / 180) };
    c.zoom *= Math.min(box[2] / (X - x), box[3] / (Y - y));
  }
  return c;
}
