// The earlier papers: each "Why it holds" and its worked numbers against direct computation; the BibTeX entries,
// the CV and the cross-links.
import test from 'node:test';
import assert from 'node:assert/strict';
import {four} from '../modules/four-works.mjs';
import {works,byId,papers,applied,me} from '../modules/content.mjs';
import {page,publications,cv,reference} from '../modules/render.mjs';
import {masthead,contact,statement,background,stays} from '../modules/fieldnotes.mjs';
import {bibtex} from '../modules/cite.mjs';
import {eigenvaluesSymmetric} from '../modules/mechanisms.mjs';
import {rng} from './reference/random.mjs';
const read=works.filter(w=>w.kind!=='system');
const text=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s.replace(/\s+/g,' ')};
const count=(s,x)=>s.split(x).length-1;
const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`);
const squash=s=>s.replace(/\s+/g,'');
const says=(w,s)=>assert.ok(squash(text(w.why.example)).includes(squash(s)),`${w.id}: “${s}” not in “${text(w.why.example)}”`);

test('two papers say why their result holds, on their own page, with one displayed line',()=>{
 assert.deepEqual(works.filter(w=>w.why).map(w=>w.id),['natural-gradient','spectral-bounds']);
 for(const w of read)assert.equal(count(page(w),'Why it holds'),w.why?1:0,w.id);
 for(const w of works.filter(w=>w.why)){assert.equal(count(w.why.math,'<math display="block">'),1);assert.ok(page(w).includes(w.why.math));}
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

test('the CV, Related and the masthead’s current section',()=>{
 const c=cv();
 assert.equal(count(c,'<h1'),1);
 for(const w of papers)assert.ok(c.includes(reference(w)),w.id);
 for(const e of four)assert.ok(c.includes(e.title)&&c.includes(e.sentence),e.slug);
 assert.ok(c.includes(statement));
 for(const p of background)assert.ok(c.includes(p.place)&&c.includes(p.line)&&c.includes(p.years),p.id);
 for(const [years,place] of stays)assert.ok(c.includes(`<span class="meta">${years}</span><div><p>${place}</p>`),place);
 assert.deepEqual([...c.matchAll(/<h2[^>]*>([^<]+)</g)].map(m=>m[1]),['Research','Education','Current research','Publications','Applied','Research stays','Contact']);
 for(const w of applied)assert.ok(c.includes(w.title)&&c.includes(w.subtitle),w.id);
 const study=c.split('>Education</h2>')[1].split('</section>')[0];
 assert.ok(study.includes('University of Basel')&&study.includes('IIT Kharagpur'));assert.equal(count(study,'<li>'),2);
 // No citation counts, phone, birth or citizenship.
 assert.doesNotMatch(c,/[Cc]ited by|h-index|[Cc]itizen|[Nn]ationality|[Pp]hone|\btel:|\+\d{2}|[Bb]orn/);
 assert.ok(contact().includes('<a href="#cv">CV</a>'));
 assert.ok(masthead('papers').includes('href="#papers" aria-current="true"'));assert.equal(count(masthead('research'),'aria-current'),1);assert.equal(count(masthead(),'aria-current'),0);
 // The two papers on gain Laplacians name each other, and only they.
 assert.deepEqual(works.filter(w=>w.related).map(w=>[w.id,w.related]),[['gain-graphs','spectral-bounds'],['spectral-bounds','gain-graphs']]);
 for(const w of read)assert.equal(count(page(w),'class="related meta"'),w.related?1:0,w.id);
 assert.ok(me==='Navish Kumar');
});
