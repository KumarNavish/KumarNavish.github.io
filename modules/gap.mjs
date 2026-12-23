// One gap: its sentence, its strongest words, how much all the others are worth at every temperature, and what the small file still tells.
import { K, oneBounds, record, shareBounds, sigmoid } from './maths.mjs';
/** How many entries the model scores for every gap. */
export const V = 151936;
const FIRST = 0.6,
  STEP = 0.05,
  logit = (x) => Math.log(x / (1 - x));
export class Gap {
  /** s: the sentence before the gap; w: the strongest words; z: their scores, the first at 0; m: the share of all but four, from temperature 0.6 to 2. */
  constructor({ s, w, z, m }) {
    this.s = s;
    this.w = w;
    this.z = z;
    this.m = m;
    this.p = new Float64Array(w.length + 1);
    this.file = record([...this.shares(2).subarray(0, K)], this.rest(2), this.rest(1));
  }
  /** The share of everything but the four kept words. Measured every 0.05, in between on the line through the two nearest. */
  rest(T) {
    const x = (T - FIRST) / STEP,
      i = Math.min(this.m.length - 2, Math.max(0, Math.floor(x + 1e-9))),
      f = x - i;
    return Math.abs(f) < 1e-6 ? this.m[i] : Math.abs(f - 1) < 1e-6 ? this.m[i + 1] : sigmoid(logit(this.m[i]) * (1 - f) + logit(this.m[i + 1]) * f);
  }
  /** The shares of the words, and last what all that are not listed are worth together. */
  shares(T) {
    const p = this.p,
      n = this.w.length,
      m = this.rest(T);
    let s = 0,
      t = 1;
    for (let i = 0; i < n; i++) p[i] = Math.exp(this.z[i] / T);
    for (let i = 0; i < K; i++) s += p[i];
    for (let i = 0; i < n; i++) t -= p[i] *= (1 - m) / s;
    p[n] = Math.max(0, t);
    return p;
  }
  /** What the file allows for the rest at T, with one saved number or two. */
  allows(T, two) {
    return shareBounds(this.file, V - K, T, two);
  }
  /** The same at T from one number that was taken at another place of the dial: the four shares and the rest as they are at `from`. */
  guess(T, from) {
    const p = [...this.shares(from).subarray(0, K)],
      a = from / T,
      four = Math.log(p.reduce((s, v) => s + v ** a, 0));
    return oneBounds(Math.log(this.rest(from)), Math.log(Math.min(...p)), V - K, a).map((l) => sigmoid(l - four));
  }
  width(T, two) {
    const [a, b] = this.allows(T, two);
    return b - a;
  }
}
