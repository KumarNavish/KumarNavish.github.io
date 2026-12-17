/** Synthetic linear predictions. Distances in km, ascent in metres, time in minutes.
 * The two calibration trails constrain a sum of coefficients, not either one alone. */
export const walks = [
  { name:'Pines', km:2, rise:100 },
  { name:'Lake', km:4, rise:200 },
  { name:'Pass', km:2, rise:300 }
];
export const forecast = ({km, rise}, cost=10) => (15 - cost/2)*km + cost*rise/100;
export function compare(cost) {
  if (!Number.isFinite(cost) || cost < 0 || cost > 20) throw new RangeError('Outside the example');
  return walks.map(w=>({...w, original:forecast(w), updated:forecast(w,cost)}));
}
