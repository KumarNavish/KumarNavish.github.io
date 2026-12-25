// The second number from the first note: a formula of 13 numbers, learned from 32 other sentences. It guesses what the rest is worth when the chatbot is careful.
import { K } from './maths.mjs';
const logit = (x) => Math.log(x / (1 - x)),
  LEARNS = 32,
  STIFF = 0.01;
/** What a note says, in 13 ways: the four chances and the rest at daring. */
export function ways(gap) {
  const p = [...gap.shares(2).subarray(0, K)],
    m = logit(gap.rest(2)),
    [a, b, c, d] = p.map(Math.log);
  return [1, m, a, b, c, d, Math.log(p.reduce((s, v) => s + v * v, 0)), m * m, a * a, d * d, a * d, a * m, d * m];
}
/** The 13 numbers that fit these sentences best. */
export function learn(gaps) {
  const X = gaps.map(ways),
    y = gaps.map((g) => logit(g.rest(1))),
    n = X[0].length,
    A = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i ? STIFF : 0)), X.reduce((s, r, k) => s + r[i] * y[k], 0)]);
  for (let i = 0; i < n; i++) {
    const p = A.reduce((b, r, k) => (k >= i && Math.abs(r[i]) > Math.abs(A[b][i]) ? k : b), i);
    [A[i], A[p]] = [A[p], A[i]];
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const f = A[k][i] / A[i][i];
      for (let j = i; j <= n; j++) A[k][j] -= f * A[i][j];
    }
  }
  return A.map((r, i) => r[n] / r[i]);
}
/** The guess for one sentence, learned from 32 others, evenly strewn over the list. */
export function guess(gaps, gap) {
  const others = gaps.filter((g) => g !== gap),
    w = learn(Array.from({ length: LEARNS }, (_, k) => others[Math.floor((k * others.length) / LEARNS)]));
  return 1 / (1 + Math.exp(-ways(gap).reduce((s, v, i) => s + v * w[i], 0)));
}
