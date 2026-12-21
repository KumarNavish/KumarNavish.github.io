// A small seeded generator so every property test replays the same cases.
export function rng(seed){
 let s=seed>>>0;
 const next=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
 const uniform=(a=0,b=1)=>a+(b-a)*next();
 const normal=()=>{const u=1-next(),v=next();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
 const int=(a,b)=>a+Math.floor(next()*(b-a+1));
 return {next,uniform,normal,int,vector:n=>Array.from({length:n},normal)};
}
