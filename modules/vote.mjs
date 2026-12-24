/* The counting behind the film of the cups. A board has n children (columns) and three chatbots (rows). A cup is RIGHT or holds one of three wrong amounts,
 * 0, 1 or 2. What two of three cups say is given; if no two say the same, a doctor is asked. A mistake may be moved along its row to any other
 * child: how often each chatbot is wrong, and by which amounts, stays the same.
 *
 * A child who gets the right amount has at most one wrong cup; any other child has at most three. So if `want` of n children should get it, and chatbot j is
 * wrong w[j] times, at most n - want of its mistakes find a place at the others, and of all that are left only one for each of the `want`. */
export const RIGHT = -1;
export const NOBODY = -2;
/** What is given: the amount that at least two of three cups hold, or NOBODY. */
export const verdict = (a, b, c) => (a === b || a === c ? a : b === c ? b : NOBODY);
/** The fewest wrong cups that must be corrected so that `want` of n children get the right amount and none a wrong one, however the mistakes are moved. */
export function least(w, n, want) {
  const left = w.reduce((s, m) => s + Math.max(0, m - (n - want)), 0);
  return Math.max(0, left - want);
}
/** How many children can get the right amount, and none a wrong one, if mistakes are only moved. */
export function most(w, n) {
  let r = n;
  while (r > 0 && least(w, n, r) > 0) r--;
  return r;
}
/** The amounts of chatbot j's mistakes, in a fixed order: the first cups of three chatbots always differ. */
export const amount = (j, c) => (c + j) % 3;
/** The best way to lay the mistakes for `want` children: { rows: [3][n] of RIGHT or an amount, must: [3][n], true for a cup that has to be corrected }.
 * From the left the children who get the right amount, then the others. */
export function lay(w, n, want) {
  const goal = Math.max(want, most(w, n)),
    others = n - goal,
    rows = w.map(() => Array(n).fill(RIGHT)),
    must = w.map(() => Array(n).fill(false)),
    left = w.map((m, j) => {
      const own = Array.from({ length: m }, (_, c) => amount(j, c));
      for (let k = 0; k < others && own.length; k++) rows[j][goal + k] = own.shift();
      return own;
    });
  let extra = least(w, n, goal);
  const keep = left.map((l) => l.length), // so many of its mistakes stay with the children on the left
    over = left.map(() => 0);
  // the ones too many are taken from the rows in turn, the longest first
  for (let k = 0; k < extra; k++) {
    const j = [2, 1, 0].reduce((a, b) => (keep[b] > keep[a] ? b : a));
    keep[j]--;
    over[j]++;
  }
  // they stand with the children next to the others: two there, and one that may stay
  let col = goal - 1;
  for (; extra > 0; col--) {
    const j = [0, 1, 2].reduce((a, b) => (keep[b] > 0 && (keep[a] <= 0 || over[b] < over[a] || (over[b] === over[a] && keep[b] > keep[a])) ? b : a)),
      seen = [];
    for (const i of [j, ...[0, 1, 2].filter((i) => i !== j)]) {
      if (i === j ? keep[i] <= 0 : over[i] <= 0) continue;
      const own = left[i],
        k = Math.max(0, own.findIndex((v) => !seen.includes(v)));
      rows[i][col] = own.splice(k, 1)[0];
      seen.push(rows[i][col]);
      if (i === j) keep[i]--;
      else {
        must[i][col] = true;
        over[i]--;
        extra--;
      }
    }
  }
  // all others have one place each: the second chatbot's first, then the third's, then the first's, as in the film
  let c = 0;
  for (const j of [1, 2, 0]) while (left[j].length) rows[j][c++] = left[j].shift();
  return { rows, must, goal };
}
/** How many children get the right amount, a wrong one, and how many go to the doctor. */
export function count(rows) {
  const out = { right: 0, wrong: 0, doctor: 0 };
  rows[0].forEach((_, c) => {
    const v = verdict(rows[0][c], rows[1][c], rows[2][c]);
    out[v === RIGHT ? 'right' : v === NOBODY ? 'doctor' : 'wrong']++;
  });
  return out;
}
