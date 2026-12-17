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

// A fourth path is a deliberately weak test. It has the same slope as the first two.
export const meadow={name:'Meadow',km:3,rise:150};
export function audit(cost, route='pass'){
 const rows=compare(cost);
 if(route==='meadow')rows[2]={...meadow,original:forecast(meadow),updated:forecast(meadow,cost)};
 else if(route!=='pass')throw new RangeError('Unknown test route');
 const {original,updated}=rows[2];
 return {rows,original,updated,gap:updated-original,first:Math.min(original,updated)};
}
export function positions(trial,fraction){
 const u=Math.min(1,Math.max(0,fraction));
 const elapsed=u*trial.first;
 return {elapsed,walker:elapsed/trial.original,prediction:elapsed/trial.updated};
}
