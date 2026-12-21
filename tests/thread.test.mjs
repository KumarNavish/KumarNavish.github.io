// The opening film claims its thread is the curve g(t) minimising
//   E[g] = ∫ tau|g'|² + beta|g''|² dt   over [first pin, last pin],
// subject to g(t_i) = p_i at every active pin. These checks test that claim from the
// definition alone, with their own quadrature and derivatives, against hero/model.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {solve} from '../hero/model.mjs';

// Deterministic generator so every failure can be replayed exactly.
function random(seed){let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,1|s)+0x6d2b79f5>>>0,s^=s+Math.imul(s^s>>>7,61|s),(s^s>>>14)>>>0)/4294967296);}
function pinsFrom(seed,n=6,span=420){
 const r=random(seed),t=[0];
 for(let i=1;i<n;i++)t.push(t[i-1]+span/n*(.35+1.3*r()));
 return t.map(t=>({t,x:200*r()-100,y:160*r()-80}));
}
// 8-point Gauss–Legendre on [-1,1].
const G=[[.1834346424956498,.3626837833783620],[.5255324099163290,.3137066458778873],[.7966664774136267,.2223810344533745],[.9602898564975363,.1012285362903763]];
// Integrate f over [a,b] split into `pieces` panels; the integrand is smooth on each panel.
function integrate(f,a,b,pieces=24){
 let s=0;const h=(b-a)/pieces;
 for(let k=0;k<pieces;k++){const m=a+(k+.5)*h;for(const [x,w] of G)s+=w*(f(m-x*h/2)+f(m+x*h/2))*h/2;}
 return s;
}
// Energy of a curve c(t)->{x,y}. Derivatives by central differences inside each pin interval,
// where the minimiser is analytic; panels never straddle a pin.
function energy(curve,knots,tau,beta){
 let total=0;
 for(let i=0;i+1<knots.length;i++){
  const a=knots[i],b=knots[i+1],d=(b-a)*2e-4;
  total+=integrate(t=>{
   const l=curve(t-d),c=curve(t),r=curve(t+d);
   const x1=(r.x-l.x)/(2*d),y1=(r.y-l.y)/(2*d),x2=(r.x-2*c.x+l.x)/(d*d),y2=(r.y-2*c.y+l.y)/(d*d);
   return tau*(x1*x1+y1*y1)+beta*(x2*x2+y2*y2);
  },a,b);
 }
 return total;
}
// Smooth (C∞) perturbations that vanish at every pin. Two families:
// a global one, Π(t−t_i) times a random trigonometric series, which leaves slopes free at the pins;
// and local bumps sin²(kπu) inside one interval, which also fix the slope there.
function perturbation(pins,seed){
 const r=random(seed),t0=pins[0].t,L=pins.at(-1).t-t0,c=Array.from({length:10},()=>2*r()-1);
 if(seed%2){
  const scale=pins.reduce((s,p)=>s*L/pins.length,1);
  return t=>{let w=1;for(const p of pins)w*=(t-p.t);w/=scale;let ux=0,uy=0;for(let k=0;k<5;k++){ux+=c[k]*Math.cos(k*Math.PI*(t-t0)/L);uy+=c[k+5]*Math.sin((k+1)*Math.PI*(t-t0)/L);}return {x:w*ux,y:w*uy};};
 }
 const i=Math.floor(r()*(pins.length-1)),a=pins[i].t,b=pins[i+1].t,k=1+Math.floor(r()*3);
 return t=>{if(t<=a||t>=b)return {x:0,y:0};const s=Math.sin(k*Math.PI*(t-a)/(b-a))**2;return {x:c[0]*s*30,y:c[1]*s*30};};
}
const add=(f,phi,e)=>t=>{const a=f(t),b=phi(t);return {x:a.x+e*b.x,y:a.y+e*b.y};};
const cases=[[1,625],[1,1],[1,4e4],[0,1]];

test('the thread passes through every pin',()=>{
 for(const [tau,beta] of cases)for(let seed=1;seed<=40;seed++){
  const pins=pinsFrom(seed,2+seed%9),g=solve(pins,tau,beta);
  for(const p of pins){const q=g(p.t);assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<1e-9,`seed ${seed} tau ${tau} beta ${beta} pin t=${p.t}: expected (${p.x}, ${p.y}), got (${q.x}, ${q.y})`);}
 }
});

test('no smooth perturbation that vanishes at the pins lowers the energy',()=>{
 for(const [tau,beta] of cases)for(let seed=1;seed<=12;seed++){
  const pins=pinsFrom(seed,3+seed%4),knots=pins.map(p=>p.t),g=solve(pins,tau,beta),E=energy(g,knots,tau,beta);
  for(let j=0;j<6;j++){
   const phi=perturbation(pins,seed*31+j),Ephi=energy(phi,knots,tau,beta);
   // First variation must vanish: 2∫(tau g'φ' + beta g''φ'') relative to the size of both.
   const cross=(energy(add(g,phi,1),knots,tau,beta)-energy(add(g,phi,-1),knots,tau,beta))/4;
   assert.ok(Math.abs(cross)<1e-5*Math.sqrt(E*Ephi)+1e-9,`seed ${seed} tau ${tau} beta ${beta} perturbation ${j}: first variation ${cross}, energies ${E} and ${Ephi}`);
   for(const e of [1,-1,.1,-.1,.01,-.01]){
    const s=e*Math.sqrt(E/Ephi),Ep=energy(add(g,phi,s),knots,tau,beta);
    assert.ok(Ep>=E*(1-1e-9),`seed ${seed} tau ${tau} beta ${beta} perturbation ${j} step ${s}: energy ${E} became ${Ep}`);
   }
  }
 }
});

test('the same pins always give the same thread, and the pins are left untouched',()=>{
 const pins=pinsFrom(7,7),copy=JSON.stringify(pins),a=solve(pins),b=solve(JSON.parse(copy));
 assert.equal(JSON.stringify(pins),copy);
 for(let t=pins[0].t;t<=pins.at(-1).t;t+=1.7){const p=a(t),q=b(t);assert.ok(Object.is(p.x,q.x)&&Object.is(p.y,q.y),`t=${t}: ${JSON.stringify(p)} vs ${JSON.stringify(q)}`);}
});

test('three collinear pins give a straight segment',()=>{
 const d={x:.8,y:-.6};
 for(const [tau,beta] of cases)for(const s of [[0,40,170],[0,120,130],[10,11,300]]){
  // Spacing in t proportional to distance along the line: the curve is the line, traversed uniformly.
  const pins=s.map(v=>({t:v,x:5+v*d.x,y:-3+v*d.y})),g=solve(pins,tau,beta);
  for(let t=s[0];t<=s[2];t+=(s[2]-s[0])/97){const q=g(t);assert.ok(Math.hypot(q.x-5-t*d.x,q.y+3-t*d.y)<1e-9,`tau ${tau} beta ${beta} spacing ${s} at t=${t}: expected (${5+t*d.x}, ${-3+t*d.y}), got (${q.x}, ${q.y})`);}
  // Any other spacing in t: the curve still never leaves the line.
  const uneven=[{t:0,x:5,y:-3},{t:60,x:5+170*d.x,y:-3+170*d.y},{t:200,x:5+40*d.x,y:-3+40*d.y}],h=solve(uneven,tau,beta);
  for(let t=0;t<=200;t+=1.3){const q=h(t),off=(q.x-5)*d.y-(q.y+3)*d.x;assert.ok(Math.abs(off)<1e-9,`tau ${tau} beta ${beta} at t=${t}: distance from the line ${off}`);}
 }
});

test('moving one pin moves the thread continuously',()=>{
 const pins=pinsFrom(11,6),g=solve(pins),grid=Array.from({length:400},(_,i)=>pins[0].t+(pins.at(-1).t-pins[0].t)*i/399);
 const gap=(f)=>Math.max(...grid.map(t=>{const a=g(t),b=f(t);return Math.hypot(a.x-b.x,a.y-b.y);}));
 for(const i of [0,2,5]){
  const shift=e=>solve(pins.map((p,j)=>j===i?{...p,x:p.x+e,y:p.y-e}:p));
  const big=gap(shift(1)),small=gap(shift(1e-3)),tiny=gap(shift(1e-6));
  assert.ok(Number.isFinite(big)&&big>0,`pin ${i}: a 1-unit move changed the thread by ${big}`);
  assert.ok(Math.abs(small/big-1e-3)<1e-6&&Math.abs(tiny/big-1e-6)<1e-6,`pin ${i}: changes ${big}, ${small}, ${tiny} are not proportional to the move`);
  // Sliding the pin along t is continuous too.
  const slide=e=>solve(pins.map((p,j)=>j===i?{...p,t:p.t+e}:p));
  if(i===2){const a=gap(slide(1e-3)),b=gap(slide(1e-6));assert.ok(a<1&&b<a*2e-3,`pin ${i} slid in t: ${a} then ${b}`);}
 }
});
