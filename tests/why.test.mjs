// "Why?": every reason on the site, and every worked number in it, checked against the reference mathematics,
// so the prose cannot drift from what it claims. Also the BibTeX entries, the CV, the pattern sentence and the
// cross-links.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapters,chapter,pattern} from '../modules/chapters.mjs';
import {works,byId,papers,relations,me} from '../modules/content.mjs';
import {research,page,publications,cv,reference} from '../modules/render.mjs';
import {masthead,about} from '../modules/fieldnotes.mjs';
import {bibtex} from '../modules/cite.mjs';
import {eigenvaluesSymmetric} from '../modules/mechanisms.mjs';
import {rng} from './reference/random.mjs';
import * as M from './reference/silent-memory.mjs';
import * as D from './reference/signed-drift.mjs';
import * as S from './reference/sparse-cache.mjs';
import * as V from './reference/majority.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const text=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s.replace(/\s+/g,' ')};
const count=(s,x)=>s.split(x).length-1;
const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const squash=s=>s.replace(/\s+/g,'');
const says=(w,s)=>assert.ok(squash(text(w.why.example)).includes(squash(s)),`${w.id}: “${s}” not in “${text(w.why.example)}”`);
const pct=x=>Math.round(100*x)+'%';

test('each reason: at most three sentences, one displayed line of mathematics, one worked number, no links',()=>{
 const withWhy=works.filter(w=>w.why).map(w=>w.id);
 assert.deepEqual(withWhy,[...chapters.map(c=>c.slug),'natural-gradient','spectral-bounds']);
 for(const id of withWhy){
  const y=byId[id].why,sentences=text(y.reason).split(/(?<=[.?!])\s+(?=[A-Z])/);
  assert.ok(sentences.length<=3,`${id}: ${sentences.length} sentences`);
  assert.equal(count(y.math,'<math display="block">'),1,id);
  assert.ok(!/display="block"/.test(y.reason+y.example),id);
  assert.ok(!/<a /.test(y.reason+y.math+y.example),id);
  assert.ok(text(y.example).split(/(?<=[.?!])\s+(?=[A-Z])/).length<=3,id);
 }
});

test('memory: the pull of an example is at most √2 (1 − p_y), and at loss 0.01 that is 0.0141, under 1% of √2',()=>{
 const w=byId['silent-memory'],loss=.01,b=M.gradientBounds(loss,10);
 says(w,Math.exp(-loss).toFixed(3));says(w,(-Math.expm1(-loss)).toFixed(5));says(w,b.upper.toFixed(4));says(w,'under 1%');
 assert.ok(b.upper/Math.SQRT2<.01);
 // The displayed identity and inequality, on random distributions: ‖p − e_y‖² = (1 − p_y)² + Σ_{j≠y} p_j² ≤ 2 (1 − p_y)².
 const r=rng(51);
 for(let k=0;k<2000;k++){
  const C=r.int(2,12),z=r.vector(C).map(x=>3*x),y=r.int(0,C-1),p=M.softmax(z),g=M.logitGradient(z,y);
  const lhs=M.norm(g)**2,mid=(1-p[y])**2+p.reduce((s,x,j)=>j===y?s:s+x*x,0);
  close(lhs,mid,1e-12);assert.ok(mid<=2*(1-p[y])**2+1e-15);
  close(p[y],Math.exp(-M.crossEntropy(z,y)),1e-12);
 }
 // The bound is reached: all wrong mass on one rival class.
 const z=[Math.log(Math.exp(-loss)),Math.log(-Math.expm1(-loss)),-800];close(M.norm(M.logitGradient(z,0)),b.upper,1e-12);
});

test('class means: pairs at 0 and 1, class at 2: weights −1 and 2 with no ridge (the figure), −1/4 and 5/4 with ridge 1/4',()=>{
 const w=byId['signed-drift'];
 const free=D.arrowWeights([[0],[1]],[.5,.5],0,[2]).weights;close(free[0],-1);close(free[1],2);says(w,'no ridge the weights are −1 and 2');
 close(D.ridgeDisplacement([[0],[1]],[[1],[0]],[.5,.5],1e-15,[2])[0],-1,1e-9);says(w,'moves down by one');
 const {weights}=D.arrowWeights([[0],[1]],[.5,.5],.25,[2]);
 close(weights[0],-1/4);close(weights[1],5/4);says(w,'−1/4 and 5/4');says(w,'ridge of 1/4');
 close(D.ridgeDisplacement([[0],[1]],[[1],[0]],[.5,.5],.25,[2])[0],-1/4);says(w,'down by a quarter');
 // The displayed weights: l_i = p_i (1 + u_iᵀ H⁻¹ (q − x̄)) sum to one, equal p_i at the centre, and some turn
 // negative far enough out in any direction the inputs vary.
 const r=rng(52);
 for(let k=0;k<500;k++){
  const n=r.int(2,7),d=r.int(1,3),X=Array.from({length:n},()=>r.vector(d)),p=Array(n).fill(1/n),lambda=r.uniform(.05,2),dir=r.vector(d);
  const xbar=X[0].map((_,c)=>X.reduce((s,x)=>s+x[c],0)/n);
  close(D.arrowWeights(X,p,lambda,dir).weights.reduce((a,b)=>a+b,0),1,1e-9);
  const varies=X.some(x=>Math.abs(D.dot(x.map((v,c)=>v-xbar[c]),dir))>1e-6);
  if(varies)assert.ok(D.arrowWeights(X,p,lambda,xbar.map((x,c)=>x+1e6*dir[c])).weights.some(l=>l<0));
 }
});

test('truncated distribution: the figure’s sky, 0.35, 0.30 and 0.05 kept, 0.30 over 600 tail tokens: exactly 30%, then 49.61% to 90.78% at twice the temperature',()=>{
 const w=byId['sparse-cache'],head=[.35,.30,.05],m=.30,d=600,h=Math.min(...head),share=(tail,a)=>S.temper([...head,...tail],a).slice(head.length).reduce((x,y)=>x+y,0);
 const even=S.uniformTail(m,d),packed=S.packedTail(m,h,d),p2=x=>(100*x).toFixed(2)+'%';
 assert.equal(packed.filter(x=>x>0).length,6);
 close(share(even,1),.3);close(share(packed,1),.3);says(w,'exactly 30%');
 const a=1/2,hi=share(even,a),lo=share(packed,a),b=S.oneMassBounds(m,h,d,a),Sa=S.powerSum(head,a);
 close(hi,S.massFrom(Sa,b.high));close(lo,S.massFrom(Sa,b.low));
 says(w,`${p2(hi)} if the 0.30 was spread evenly`);says(w,`${p2(lo)} if it sat on six tokens at the cap`);
 // Every tail with these totals lands between the two.
 const r=rng(53);
 for(let k=0;k<3000;k++){const raw=Array.from({length:d},()=>r.next()**3),t=raw.reduce((x,y)=>x+y,0),tail=raw.map(x=>x*m/t);if(Math.max(...tail)>h)continue;const s=share(tail,a);assert.ok(s>=lo-1e-12&&s<=hi+1e-12);}
});

test('majority: three voters at 0.6 have 1.8 right votes per question; the majority is right on 40% to 90% of questions',()=>{
 const w=byId['majority'],s=.6,{low,high}=V.twoOfThree([s,s,s]);
 close(low,.4,1e-12);close(high,.9,1e-12);close(Math.max(0,(3*s-1)/2),low,1e-12);close(Math.min(1,3*s/2),high,1e-12);
 says(w,(3*s).toFixed(1)+' right votes');says(w,pct(high));says(w,pct(low));
 // The two arrangements in the reason: pairs (0.9 of questions with two, 0.1 with none); triples on 0.4, singles on 0.6.
 close(2*.9,3*s,1e-12);close(3*.4+1*.6,3*s,1e-12);
 // The displayed range for equal accuracies, at every s.
 for(let k=0;k<=100;k++){const s=k/100,t=V.twoOfThree([s,s,s]);close(t.low,Math.max(0,(3*s-1)/2),1e-12);close(t.high,Math.min(1,3*s/2),1e-12);}
});

test('natural gradient: the one-dimensional flow ċ = c(1 − hc²)/2 settles at c² = 1/h, with error shrinking like e^−t whatever h is',()=>{
 const w=byId['natural-gradient'];says(w,'h = 4 it settles at 1/2');says(w,'h = 400 at 1/20');
 for(const [h,target] of [[4,1/2],[400,1/20]]){
  const f=c=>c*(1-h*c*c)/2;let c=target*1.7;const dt=1e-3/(h*target*target);
  for(let t=0;t<40;t+=dt)c+=dt*f(c);
  close(c,target,1e-9);close(c*c*h,1,1e-8);
  // Rate at the fixed point: f'(c*) = −1.
  const e=1e-7*target;close((f(target+e)-f(target-e))/(2*e),-1,1e-6);
 }
});

// Gain graphs: Hermitian L = D − A with unit gains, through the real symmetric embedding [[Re, −Im], [Im, Re]],
// whose spectrum is that of L with every eigenvalue twice.
function laplacian(n,edges){
 const re=Array.from({length:n},()=>Array(n).fill(0)),im=Array.from({length:n},()=>Array(n).fill(0));
 for(const [u,v,t] of edges){re[u][u]++;re[v][v]++;re[u][v]-=Math.cos(t);im[u][v]-=Math.sin(t);re[v][u]-=Math.cos(t);im[v][u]+=Math.sin(t);}
 return Array.from({length:2*n},(_,i)=>Array.from({length:2*n},(_,j)=>{const a=i%n,b=j%n,top=i<n,left=j<n;return top===left?re[a][b]:top?-im[a][b]:im[a][b];}));
}
const smallest=(n,edges)=>n?eigenvaluesSymmetric(laplacian(n,edges))[0]:0;
function balanced(n,edges){
 const phase=Array(n).fill(null),adj=Array.from({length:n},()=>[]);
 for(const [u,v,t] of edges){adj[u].push([v,t]);adj[v].push([u,-t]);}
 for(let s=0;s<n;s++){if(phase[s]!==null)continue;phase[s]=0;const q=[s];
  while(q.length){const u=q.pop();for(const [v,t] of adj[u]){const want=phase[u]-t;if(phase[v]===null){phase[v]=want;q.push(v);}else if(Math.abs(Math.sin((phase[v]-want)/2))>1e-9)return false;}}}
 return true;
}
const keep=(n,edges,mask)=>{const map=[];let k=0;for(let i=0;i<n;i++)map.push(mask>>i&1?null:k++);return [k,edges.filter(([u,v])=>map[u]!==null&&map[v]!==null).map(([u,v,t])=>[map[u],map[v],t])];};
const bits=x=>x.toString(2).split('1').length-1;
test('spectral bounds: deleting a vertex lowers λ_min by at most one, so λ_min ≤ ν ≤ ε; the triangle with product −1 reaches it',()=>{
 const w=byId['spectral-bounds'],tri=[[0,1,0],[1,2,0],[0,2,Math.PI]];
 const ev=eigenvaluesSymmetric(laplacian(3,tri));[1,1,1,1,4,4].forEach((x,i)=>close(ev[i],x,1e-9));
 says(w,'eigenvalues 1, 1 and 4');
 const r=rng(54);
 for(let k=0;k<250;k++){
  const n=r.int(3,6),edges=[];
  for(let u=0;u<n;u++)for(let v=u+1;v<n;v++)if(r.next()<.55)edges.push([u,v,r.next()<.5?(r.next()<.5?0:Math.PI):2*Math.PI*r.next()]);
  const lam=smallest(n,edges);
  let nu=n;for(let mask=0;mask<1<<n;mask++)if(bits(mask)<nu&&balanced(...keep(n,edges,mask)))nu=bits(mask);
  let eps=edges.length;for(let mask=0;mask<1<<edges.length;mask++)if(bits(mask)<eps&&balanced(n,edges.filter((_,i)=>!(mask>>i&1))))eps=bits(mask);
  assert.ok(lam<=nu+1e-9&&nu<=eps,`λ ${lam} ν ${nu} ε ${eps}`);
  for(let v=0;v<n;v++)assert.ok(smallest(...keep(n,edges,1<<v))>=lam-1-1e-9);
 }
});

test('BibTeX: one entry per published paper, balanced braces, the required fields, and the data it was built from',()=>{
 for(const w of papers){
  const b=bibtex(w);let depth=0;
  for(const c of b){depth+=c==='{'?1:c==='}'?-1:0;assert.ok(depth>=0,w.id);}
  assert.equal(depth,0,w.id);
  const [,type,key]=/^@(\w+)\{([\w]+),\n/.exec(b);assert.equal(type,w.bib.type);assert.equal(key,w.bib.key);
  const fields=Object.fromEntries([...b.matchAll(/^ {2}(\w+) = \{(.*)\},?$/gm)].map(m=>[m[1],m[2]]));
  for(const f of ['author','title','year',type==='article'?'journal':'booktitle'])assert.ok(fields[f],w.id+' '+f);
  const untex=s=>s.replace(/\{\\"o\}/g,'ö').replace(/\{\\o\}/g,'ø').replace(/--/g,'–').replace(/[{}]/g,'');
  assert.equal(untex(fields.title),w.title);
  assert.equal(fields.author.split(' and ').length,w.authors.length);
  assert.ok(untex(fields.author).includes('Kumar, Navish'));
  assert.equal(fields.year,w.bib.year);assert.ok(w.year.includes(w.bib.year)||w.bib.year===String(w.sort-1));
  if(w.bib.doi)assert.ok(w.links.some(([,u])=>u==='https://doi.org/'+w.bib.doi));
  if(w.bib.eprint)assert.ok(w.links.some(([,u])=>u==='https://arxiv.org/abs/'+w.bib.eprint));
  assert.ok(publications().includes(`data-cite="${w.id}"`)&&page(w).includes(`data-cite="${w.id}"`));
 }
 assert.match(bibtex(byId['spectral-bounds']),/author = \{\{Rajesh Kannan\}, M\. and Kumar, Navish and Pragada, Shivaramakrishna\}/);
 assert.match(bibtex(byId['spectral-bounds']),/volume = \{625\},\n {2}pages = \{212--240\}/);
});

test('home: “Why?” after each entry that has a reason, the pattern once after the current work; pages say “Why it holds”',()=>{
 const r=research();
 assert.equal(count(r,'<details class="why">'),works.filter(w=>w.why).length);
 assert.equal(count(html,'<p class="pattern">'),1);assert.ok(html.includes(pattern));
 assert.ok(r.indexOf('<p class="pattern">')>r.indexOf('id="majority"')&&r.indexOf('<p class="pattern">')<r.indexOf('id="earlier"'));
 for(const w of works){
  const body=page(w);
  assert.equal(count(body,'Why it holds'),w.why?1:0,w.id);
  if(w.why){assert.ok(body.indexOf('class="lead"')<body.indexOf('Why it holds')&&body.indexOf('Why it holds')<body.indexOf('In brief'),w.id);assert.ok(body.includes(w.why.math));}
 }
 // MathML: every formula on the site is MathML, displayed or inline; none is the old italic markup.
 for(const c of chapters){assert.ok(c.brief.filter(p=>p.math).every(p=>p.math.startsWith('<math display="block">')));assert.doesNotMatch(JSON.stringify(c),/<i>/);}
});

test('the CV, Related and the masthead’s current section',()=>{
 const c=cv();
 assert.equal(count(c,'<h1'),1);
 for(const w of papers)assert.ok(c.includes(reference(w)),w.id);
 for(const ch of chapters)assert.ok(c.includes(chapter(ch.slug).title)&&c.includes(ch.cv),ch.slug);
 assert.ok(chapters.every(ch=>ch.cv.split(/(?<=[.?!])\s+(?=[A-Z])/).length===1));
 assert.doesNotMatch(c,/[Cc]ited by|h-index|Education|Employment/);
 assert.ok(about().includes('<a href="#cv">CV</a>'));
 assert.ok(masthead('papers').includes('href="#papers" aria-current="true"'));assert.equal(count(masthead('research'),'aria-current'),1);assert.equal(count(masthead(),'aria-current'),0);
 for(const [a,b] of relations){assert.ok(page(byId[a]).includes(`<a href="#${byId[b].routes[0]}" data-work="${b}">`));assert.ok(page(byId[b]).includes(`<a href="#${byId[a].routes[0]}" data-work="${a}">`));}
 assert.equal(count(page(byId['majority']),'class="related"'),0);
 assert.ok(me==='Navish Kumar');
});
