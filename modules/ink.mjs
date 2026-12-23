// The colours of all prints. Ink that fades goes through blue, never through grey: every strength has its own colour, always
// lighter than the next one. Red and blue fade through their tints.
export const INK = '#14182b',
  RED = '#cf3517',
  BLUE = '#3f5bc0',
  CORNER = '#a9b6e0';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  STOPS = ['#ffffff', '#d5dcf3', '#8f9dd3', '#3a4a86', INK].map(rgb),
  AT = [0, 1 / 8, 1 / 3, 2 / 3, 1];
const ink = (a) => {
  const i = a >= 1 ? 4 : Math.max(1, AT.findIndex((t) => t > a)),
    f = Math.min(1, Math.max(0, (a - AT[i - 1]) / (AT[i] - AT[i - 1])));
  return STOPS[i].map((v, j) => STOPS[i - 1][j] + f * (v - STOPS[i - 1][j]));
};
const thin = (h) => (a) => rgb(h).map((v) => 255 + Math.min(1, Math.max(0, a)) * (v - 255));
const css = (f) => {
  const made = [];
  return (a) => {
    const k = Math.round(Math.min(1, Math.max(0, a)) * 255);
    return (made[k] ??= `rgb(${f(k / 255).map(Math.round)})`);
  };
};
/** Opaque colours of strength a on white paper. */
export const inkAt = css(ink),
  redAt = css(thin(RED)),
  blueAt = css(thin(BLUE));
/** Dark ink for the press: 0xAABBGGRR. */
export const inkBits = (a) => {
  const [r, g, b] = ink(a).map(Math.round);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
};
