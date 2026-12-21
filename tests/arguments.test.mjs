// The four arguments: their structure, every worked number in the copy against its mathematics, and the
// wording rules that hold while the works are under review.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {essays,status} from '../modules/arguments.mjs';
import {byId} from '../modules/content.mjs';
import {home,page} from '../modules/render.mjs';
import * as M from './reference/silent-memory.mjs';
import * as D from './reference/signed-drift.mjs';
import * as S from './reference/sparse-cache.mjs';
import * as V from './reference/majority.mjs';
const count=(s,x)=>s.split(x).length-1;
const text=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s.replace(/\s+/g,' ')};
const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const says=(slug,s)=>assert.ok(text(page(byId[slug])).includes(s),`${slug}: “${s}”`);

test('each argument: kicker, proposition, numbered moves, where the proof stops, status, a way back',()=>{
 assert.deepEqual(essays.map(e=>[e.slug,e.moves.length]),[['silent-memory',7],['signed-drift',7],['sparse-cache',7],['majority',6]]);
 for(const e of essays){
  const body=page(byId[e.slug]);
  assert.ok(body.includes(`<p class="label">${e.kicker}</p><h1 tabindex="-1">${e.title}</h1>`),e.slug);
  assert.equal(count(body,'<h1'),1);
  assert.deepEqual([...body.matchAll(/<h2 id="[^"]+">([^<]+)<\/h2>/g)].map(m=>m[1]),[...e.moves.map(m=>m.title),'Proved, and where it stops']);
  assert.deepEqual([...body.matchAll(/class="label number" aria-hidden="true">(\d)</g)].map(m=>+m[1]),e.moves.map((_,i)=>i+1));
  const stop=body.indexOf(e.stops);
  assert.ok(stop>0&&body.indexOf(status,stop)>stop&&body.indexOf('<a href="#research" data-return>',stop)>stop,e.slug);
  assert.doesNotMatch(body,/undefined|null|NaN|\[object/);
 }
});
test('figure slots: kind and caption as hero/figure.mjs expects them, hidden until it draws them',()=>{
 const kinds=essays.map(e=>e.moves.flatMap(m=>m.body.filter(b=>b.figure).map(b=>b.figure)));
 assert.deepEqual(kinds,[['voice','price','dial','trigger'],['weights','trust'],['band'],['coupling']]);
 for(const e of essays)for(const b of e.moves.flatMap(m=>m.body).filter(b=>b.figure))
  assert.ok(page(byId[e.slug]).includes(`<figure data-figure="${b.figure}" hidden><figcaption>${b.caption}</figcaption></figure>`),b.figure);
 assert.doesNotMatch(home(),/data-figure/);
});
test('formulas are MathML and well formed; no symbol is left as plain underscore or caret text',()=>{
 for(const e of essays){
  const body=page(byId[e.slug]),stack=[];
  for(const [,end,tag] of body.matchAll(/<(\/?)(m[a-z]+)\b[^>]*>/g))end?assert.equal(stack.pop(),tag,e.slug):stack.push(tag);
  assert.equal(stack.length,0,e.slug);
  assert.equal(count(body,'class="formula"'),e.moves.flatMap(m=>m.body).filter(b=>b.math).length);
  assert.doesNotMatch(text(body),/[_^]/,e.slug);
 }
});

test('memory: at loss 0.01 a stored example pulls with under a hundredth of the most it could',()=>{
 says('silent-memory','At loss 0.01 a stored example pulls with under a hundredth of its full strength.');
 const upper=Math.SQRT2*(1-Math.exp(-.01));
 assert.ok(upper/Math.SQRT2<.01);close(M.gradientBounds(.01,10).upper,upper);
 // Full strength is √2, approached as the loss grows; the lower bound never passes the upper.
 close(M.gradientBounds(50,10).upper,Math.SQRT2);
 for(let C=2;C<50;C++)assert.ok(M.gradientBounds(.01,C).lower<=upper+1e-15);
});
test('class averages: arrows at 0 and 1, a query at 2, ridge 1/4: the weights are −1/4 and 5/4 and sum to one',()=>{
 says('signed-drift','ridge 1/4: the weights are −1/4 and 5/4.');
 const {weights}=D.arrowWeights([[0],[1]],[.5,.5],.25,[2]);
 close(weights[0],-1/4);close(weights[1],5/4);close(weights[0]+weights[1],1);
});
test('class averages: h/(h + 2)² is largest at two arrows, and the direct weight h/(h + 2) only climbs',()=>{
 says('signed-drift','largest at exactly two arrows per class');
 const hs=Array.from({length:50},(_,i)=>i+1),f=hs.map(h=>D.ownLeverage(h,2));
 assert.deepEqual(hs.filter((_,i)=>f[i]===Math.max(...f)),[2]);close(f[1],1/8);
 for(const h of hs){close(D.ownLeverage(h,2),h/(h+2)**2);assert.ok(D.ownWeight(h+1,2)>D.ownWeight(h,2)&&D.ownWeight(h,2)<1);}
});
test('class averages: the error of an average, and the factor of n between equal errors per arrow',()=>{
 const error=(n,b,S,K)=>b*b+S/n+(n-1)*K/n;
 for(const n of [2,5,20]){
  // Each arrow's error e_i = b + z_i with Var z_i = S and Cov(z_i, z_j) = K, averaged directly.
  const [b,S,K]=[.3,1.7,.4];let sum=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++)sum+=i===j?S:K;
  close(error(n,b,S,K),b*b+sum/n**2);close(error(1,b,S,K),b*b+S);
  close(error(n,0,1,1)/error(n,0,1,0),n);
 }
});
test('cached distribution: the two ends of the one-number interval meet at a = 1 and part elsewhere',()=>{
 says('sparse-cache','the width is zero only at a=1.');says('sparse-cache','a remainder of 0.30');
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
test('cached distribution: under the min-p condition no tail word passes, whatever the tail',()=>{
 for(const m of [.02,.1,.3])for(const h of [.03,.1])for(const eta of [.05,.2])for(const a of [.5,1,2]){
  const pmax=.5,largest=Math.min(m,h);
  assert.equal(largest<pmax*eta**(1/a),largest**a<eta*pmax**a);
 }
});
test('majority: three voters each right six times in ten give a majority right between 0.4 and 0.9, exactly',()=>{
 says('majority','Each model is right 60% of the time. How often is the majority right? Anywhere from 40% to 90%.');
 // One variable per pattern of right and wrong; each voter's marginal is 0.6.
 const patterns=Array.from({length:8},(_,k)=>[0,1,2].map(j=>k>>j&1)),wins=patterns.map(p=>+(p[0]+p[1]+p[2]>=2));
 const rows=[{a:Array(8).fill(1),op:'=',b:1},...[0,1,2].map(j=>({a:patterns.map(p=>p[j]),op:'=',b:.6}))];
 const lo=V.linprog(wins,rows).value,hi=-V.linprog(wins.map(x=>-x),rows).value;
 close(lo,.4,1e-9);close(hi,.9,1e-9);
});
test('majority: at saturation, wrong votes that agree and wrong votes that do not differ by (h − 1)·α·c',()=>{
 const I={p:[[[0,1,0]]],gold:[0],m:3};
 for(const [m,c,alpha] of [[2,.9,.1],[3,.8,.2],[6,1,.05]])close(V.saturationPrivate({...I,m},c,alpha)-V.saturationFull({...I,m},c,alpha),(m-1)*alpha*c);
});

// Phrases that must not appear anywhere in this public repository while the works are under review, kept as
// digests so that this file does not publish them.
const sealed=new Set(['89d5fa2d9e9fca91', 'fb4c7cc106f22c13', 'c6c690cb6c3b4c89', 'a37fb1ad48b6a86e', 'e2e0005d975f35da']);
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>/^(\.git|node_modules)$/.test(e.name)?[]:e.isDirectory()?walk(new URL(e.name+'/',dir)):/\.(mjs|js|css|html|md|json|yml|txt|xml|svg)$/.test(e.name)?[new URL(e.name,dir)]:[]);
const phrases=s=>{const w=s.toLowerCase().replace(/<[^>]+>/g,' ').match(/[a-z]+/g)||[];return w.flatMap((_,i)=>[2,3,5].map(n=>w.slice(i,i+n).join(' ')));};
test('no sealed phrase in any text file, and no em dash in the arguments or on home’s Research',()=>{
 assert.ok(phrases('a reliable sentence').every(p=>!sealed.has(digest(p))));
 const files=walk(new URL('../',import.meta.url));assert.ok(files.length>30);
 for(const f of files)for(const p of new Set(phrases(readFileSync(f,'utf8'))))assert.ok(!sealed.has(digest(p)),f.pathname);
 for(const e of essays)assert.ok(!page(byId[e.slug]).includes('—'),e.slug);
 assert.ok(!home().split('id="research"')[1].split('</section>')[0].includes('—'));
});
