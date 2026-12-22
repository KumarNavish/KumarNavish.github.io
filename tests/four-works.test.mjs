// The four works: what their pages hold, every number and formula in the copy against its mathematics, and the
// wording rules that hold while the works are under review.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {four,status} from '../modules/four-works.mjs';
import {byId} from '../modules/content.mjs';
import {home,page,cv} from '../modules/render.mjs';
import * as M from './reference/silent-memory.mjs';
import * as D from './reference/signed-drift.mjs';
import * as S from './reference/sparse-cache.mjs';
import * as V from './reference/majority.mjs';
const count=(s,x)=>s.split(x).length-1;
const text=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s.replace(/\s+/g,' ')};
const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const says=(slug,s)=>assert.ok(text(page(byId[slug])).includes(s),`${slug}: “${s}”`);

// The nth displayed formula of a work, as its symbols read from left to right.
const formula=(slug,i,s)=>assert.equal(text(page(byId[slug]).split('<div class="formula">')[i+1].split('</div>')[0]).replace(/\s/g,''),s,slug);

test('each work: its film’s stage, then short labelled blocks, where the proof stops, the way back and the next',()=>{
 assert.deepEqual(four.map(f=>f.slug),['majority','sparse-cache','silent-memory','signed-drift']);
 assert.deepEqual(four.map(f=>f.field),['Language models','Language models','Continual learning','Continual learning']);
 assert.equal(status,'Under review, 2026. The main theorems are machine-checked in Lean\u00a04.');
 for(const [i,f] of four.entries()){
  const body=page(byId[f.slug]),next=four[(i+1)%4];
  assert.ok(body.startsWith(`<section class="night-sky" data-film="${f.slug}"`),f.slug);
  assert.ok(body.includes('<div class="ns-stage')&&body.includes('<div class="ns-plate"')&&body.includes('<a href="#top" data-name>Navish Kumar</a>')&&body.includes('<a href="#research" aria-current="true">Research</a>'));
  assert.equal(count(body,'<h1'),1);assert.ok(body.includes(`tabindex="-1"><span class="field">${f.field}</span> ${f.title}</h1>`));
  assert.ok(f.blocks.length>=3&&f.blocks.length<=4,f.slug);
  assert.deepEqual([...body.matchAll(/<h2 id="[^"]+" class="label">([^<]+)<\/h2>/g)].map(m=>m[1]),[...f.blocks.map(b=>b.label),'Proved, and where it stops']);
  for(const b of f.blocks)assert.ok(b.body.filter(x=>x.math).length<=1,b.label);
  const stop=body.indexOf(f.stops),back=body.indexOf('<a href="#research" data-return>Back to the four</a>');
  assert.ok(stop>0&&back>stop&&body.indexOf(`href="#work/${next.slug}"`)>back,f.slug);
  // No figure but the film: the only pictures are its plate and the next work's print.
  assert.doesNotMatch(body,/<figure|<svg|data-figure|undefined|null|NaN|\[object/);assert.equal(count(body,'<img'),2);
 }
});
test('the titles and sentences are the same on home and in the CV',()=>{
 for(const f of four)for(const [name,s] of [['home',home()],['cv',cv()]])assert.ok(s.includes(f.title)&&s.includes(f.sentence),f.slug+' '+name);
});
test('formulas are MathML and well formed; no symbol is left as plain underscore or caret text',()=>{
 for(const f of four){
  const body=page(byId[f.slug]),stack=[];
  for(const [,end,tag] of body.matchAll(/<(\/?)(m[a-z]+)\b[^>]*>/g))end?assert.equal(stack.pop(),tag,f.slug):stack.push(tag);
  assert.equal(stack.length,0,f.slug);
  assert.equal(count(body,'class="formula"'),f.blocks.flatMap(b=>b.body).filter(b=>b.math).length);
  assert.doesNotMatch(text(body),/[_^]/,f.slug);
 }
});

test('memory: the push p − e_y lies between √(C/(C − 1))·(1 − e^−ℓ) and √2·(1 − e^−ℓ), both reached, and vanishes with the loss',()=>{
 formula('silent-memory',0,'CC−1(1−e−ℓ)≤‖p−ey‖≤2(1−e−ℓ).');
 const push=(p,y)=>Math.hypot(...p.map((x,j)=>x-(j===y)));
 let seed=5;const r=()=>(seed=(seed*48271)%2147483647)/2147483647;
 for(let k=0;k<4000;k++){
  const C=2+k%9,z=Array.from({length:C},()=>Math.exp(12*r()-6)),s=z.reduce((a,b)=>a+b),p=z.map(x=>x/s),l=-Math.log(p[0]),miss=1-Math.exp(-l),n=push(p,0);
  assert.ok(n>=Math.sqrt(C/(C-1))*miss-1e-12&&n<=Math.SQRT2*miss+1e-12);
  const b=M.gradientBounds(l,C);close(b.lower,Math.sqrt(C/(C-1))*miss);close(b.upper,Math.SQRT2*miss);
 }
 for(const C of [2,3,10]){const q=.7,rest=(1-q)/(C-1);
  close(push([q,...Array(C-1).fill(rest)],0),Math.sqrt(C/(C-1))*(1-q));close(push([q,1-q,...Array(C-2).fill(0)],0),Math.SQRT2*(1-q));}
 close(M.gradientBounds(0,10).upper,0);
});
test('memory: the condition for changing the copy reads (β² − β₀²)·V > c, as the model’s own losses do',()=>{
 formula('silent-memory',1,'(β2−β02)·V>c.');
 // The model's own losses, compared without the formula: the stored copy at β against the changed copy.
 const P={Rstar:.2,sigma:1.3,ustar:.8,vhat:[.5,-.7,.4],kappa:1.1,lambda:.9,gamma:.6,Vview:0};
 for(const s of [.05,.3,1,3]){
  const beta0=M.shrink(P.lambda,s),c=M.viewCost(P,s),V=M.V(P),{u,v}=M.freshState(P,s),changed=M.probeLoss(P,u,v);
  for(let k=0;k<=200;k++){
   const beta=k/200,kept=M.storedState(P,beta),gain=M.probeLoss(P,kept.u,kept.v)-changed;
   close(gain,(beta**2-beta0**2)*V-c,1e-12);if(beta<=beta0)assert.ok(gain<=1e-12);
  }
 }
});
test('class averages: h/(h + 2)² is largest at two arrows, and the direct weight h/(h + 2) only climbs',()=>{
 says('signed-drift','largest at exactly two arrows per class.');formula('signed-drift',0,'hh+2.');formula('signed-drift',1,'h(h+2)2,');
 const hs=Array.from({length:50},(_,i)=>i+1),f=hs.map(h=>D.ownLeverage(h,2));
 assert.deepEqual(hs.filter((_,i)=>f[i]===Math.max(...f)),[2]);close(f[1],1/8);
 for(const h of hs){close(D.ownLeverage(h,2),h/(h+2)**2);assert.ok(D.ownWeight(h+1,2)>D.ownWeight(h,2)&&D.ownWeight(h,2)<1);}
});
test('cached distribution: the two ends of the one-number interval meet at a = 1 and part elsewhere',()=>{
 says('sparse-cache','that interval closes only at a=1.');says('sparse-cache','In her left half it sat on two words, in her right half on a hundred thousand.');
 formula('sparse-cache',0,'d1−amaand⌊m/h⌋ha+(m−⌊m/h⌋h)a:');
 const ends=(m,h,d,a)=>{const k=Math.floor(m/h);return [d**(1-a)*m**a,k*h**a+(m-k*h)**a];};
 for(const [m,h,d] of [[.3,.15,1e5],[.3,.07,40],[.12,.05,9]]){
  const [even,packed]=ends(m,h,d,1);close(even,m);close(packed,m);
  for(const a of [.25,.5,.8,1.3,2,3]){const [e,p]=ends(m,h,d,a),b=S.oneMassBounds(m,h,d,a);assert.ok(Math.abs(e-p)>1e-6);close(Math.min(e,p),b.low);close(Math.max(e,p),b.high);}
 }
 // The two teachers: 0.30 on two words, or on a hundred thousand. Same record, different remainders away from it.
 const top=[.2,.18,.17,.15],share=(tail,a)=>{const s=S.powerSum(tail,a);return S.massFrom(S.powerSum(top,a),s);};
 const two=[.15,.15],many=Array(1e5).fill(.3/1e5);
 close(share(two,1),.3);close(share(many,1),.3,1e-9);assert.ok(Math.abs(share(two,.5)-share(many,.5))>.5);
});
test('majority: three voters each right six times in ten give a majority right between 0.4 and 0.9, exactly',()=>{
 says('majority','Three voters, each right with probability 0.6. Nothing about any one of them fixes the vote: it is right anywhere from 40% to 90% of the time.');
 assert.ok(text(home()).includes('Each is right six times in ten. Together they are right nine times, or four,'));
 // One variable per pattern of right and wrong; each voter's marginal is 0.6.
 const patterns=Array.from({length:8},(_,k)=>[0,1,2].map(j=>k>>j&1)),wins=patterns.map(p=>+(p[0]+p[1]+p[2]>=2));
 const rows=[{a:Array(8).fill(1),op:'=',b:1},...[0,1,2].map(j=>({a:patterns.map(p=>p[j]),op:'=',b:.6}))];
 const lo=V.linprog(wins,rows).value,hi=-V.linprog(wins.map(x=>-x),rows).value;
 close(lo,.4,1e-9);close(hi,.9,1e-9);
 // The title: a majority worse than every voter in it.
 assert.ok(lo<.6);
});
test('majority: at saturation, wrong votes that agree and wrong votes that do not differ by (h − 1)·α·c',()=>{
 formula('majority',0,'(h−1)·α·c.');
 const I={p:[[[0,1,0]]],gold:[0],m:3};
 for(const [m,c,alpha] of [[2,.9,.1],[3,.8,.2],[6,1,.05]])close(V.saturationPrivate({...I,m},c,alpha)-V.saturationFull({...I,m},c,alpha),(m-1)*alpha*c);
});

// Phrases that must not appear anywhere in this public repository while the works are under review, kept as
// digests so that this file does not publish them.
const sealed=new Set(['89d5fa2d9e9fca91', 'fb4c7cc106f22c13', 'c6c690cb6c3b4c89', 'a37fb1ad48b6a86e', 'e2e0005d975f35da']);
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>/^(\.git|node_modules)$/.test(e.name)?[]:e.isDirectory()?walk(new URL(e.name+'/',dir)):/\.(mjs|js|css|html|md|json|yml|txt|xml|svg)$/.test(e.name)?[new URL(e.name,dir)]:[]);
const phrases=s=>{const w=s.toLowerCase().replace(/<[^>]+>/g,' ').match(/[a-z]+/g)||[];return w.flatMap((_,i)=>[2,3,5].map(n=>w.slice(i,i+n).join(' ')));};
test('no sealed phrase in any text file, and no em dash in the works’ pages or on home’s Research',()=>{
 assert.ok(phrases('a reliable sentence').every(p=>!sealed.has(digest(p))));
 const files=walk(new URL('../',import.meta.url));assert.ok(files.length>30);
 for(const f of files)for(const p of new Set(phrases(readFileSync(f,'utf8'))))assert.ok(!sealed.has(digest(p)),f.pathname);
 for(const e of four)assert.ok(!page(byId[e.slug]).includes('—'),e.slug);
 assert.ok(!home().split('id="research"')[1].split('</section>')[0].includes('—'));
});
