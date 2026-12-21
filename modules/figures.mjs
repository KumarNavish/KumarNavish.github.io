import {gainTriangle,signedGraph,edges,posteriorExample,posteriorTarget} from './mechanisms.mjs';
// Figures. The paper pages each compute one exact example of their paper; the current work on the home page
// shows the designer's figures once their files exist (README.md, "Figures"). Ink draws, vermilion marks
// the result to read, and nothing moves unless the reader moves it.
const fmt=(x,n=3)=>Math.abs(x)<5*10**-(n+1)?(0).toFixed(n):x.toFixed(n);
const svg=(cls,label,body,w=300,h=210)=>`<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;

// Square-root natural-gradient VI: the fitted Gaussian moves to the target; its KL divergence, step by step.
function natural(el){
 const N=120,run=posteriorExample(N),{mean,h}=posteriorTarget;
 const X=x=>150+45*(x+.4),Y=y=>105-45*(y-.03);
 const ellipse=(m,r,cls)=>`<ellipse class="${cls}" cx="${X(m[0]).toFixed(1)}" cy="${Y(m[1]).toFixed(1)}" rx="${(45*r[0]).toFixed(1)}" ry="${(45*r[1]).toFixed(1)}"/>`;
 const target=[1,2].map(k=>ellipse(mean,h.map(v=>k/Math.sqrt(v)),'ink')).join('');
 const sx=t=>40+t*(246/N),sy=v=>14+(2-Math.log10(Math.max(v,1e-6)))*(178/8);
 const curve=run.loss.map((v,t)=>`${t?'L':'M'}${sx(t).toFixed(1)} ${sy(v).toFixed(1)}`).join('');
 const ticks=[2,-2,-6].map(e=>`<text x="34" y="${(sy(10**e)+4).toFixed(1)}" text-anchor="end">10${e<0?'⁻':''}${String(Math.abs(e)).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}</text><path class="rule" d="M38 ${sy(10**e).toFixed(1)}H286"/>`).join('');
 el.innerHTML=`<div class="plots">${svg('plane','The target posterior’s contours and the fitted Gaussian',`${target}<path class="pin-line" data-path d=""/><g data-fit></g>`)}
 ${svg('curve','KL divergence from the fitted Gaussian to the target at each step',`${ticks}<path class="ink" d="${curve}"/><path class="rule" d="M40 192H286"/><text x="286" y="206" text-anchor="end">step ${N}</text><text x="40" y="206">0</text><text x="44" y="10">KL</text><path class="mark-line" data-now d=""/><circle class="pin" r="3.5" data-dot/>`)}</div>
 <div class="controls"><label>Step <input type="range" min="0" max="${N}" value="12"></label><output aria-live="polite"></output></div>
 <figcaption>Algorithm 1 with exact derivatives on a two-dimensional Gaussian target: the fitted Gaussian (vermilion) and its KL divergence from the target.</figcaption>`;
 const input=el.querySelector('input'),out=el.querySelector('output');
 function draw(){
  const t=+input.value,s=run.path[t];
  el.querySelector('[data-fit]').innerHTML=ellipse(s.m,s.c,'pin-line')+`<circle class="pin" r="3" cx="${X(s.m[0]).toFixed(1)}" cy="${Y(s.m[1]).toFixed(1)}"/>`;
  el.querySelector('[data-path]').setAttribute('d',run.path.slice(0,t+1).map((p,i)=>`${i?'L':'M'}${X(p.m[0]).toFixed(1)} ${Y(p.m[1]).toFixed(1)}`).join(''));
  const dot=el.querySelector('[data-dot]');dot.setAttribute('cx',sx(t).toFixed(1));dot.setAttribute('cy',sy(run.loss[t]).toFixed(1));
  el.querySelector('[data-now]').setAttribute('d',`M${sx(t).toFixed(1)} 14V192`);
  out.textContent=`Step ${t}: KL = ${run.loss[t]<1e-3?run.loss[t].toExponential(1):fmt(run.loss[t])}`;
 }
 input.addEventListener('input',draw);draw();
 return ()=>input.removeEventListener('input',draw);
}

// A triangle whose closing edge turns by θ: the spectrum of its normalized gain Laplacian.
function gain(el){
 const P=[[150,34],[62,170],[238,170]];
 const ax=v=>30+v*120;
 el.innerHTML=`<div class="plots">${svg('graph','A triangle of three vertices; the edge from the third vertex back to the first turns by θ',`<path class="ink" d="M${P[0]}L${P[1]}L${P[2]}"/><path class="ink thick" d="M${P[2]}L${P[0]}"/>${P.map(([x,y],i)=>`<circle class="node" cx="${x}" cy="${y}" r="5"/><text x="${x+(i?0:0)}" y="${y+(i?22:-12)}" text-anchor="middle">${'123'[i]}</text>`).join('')}<text x="206" y="96" data-angle></text>`)}
 ${svg('axis','The three eigenvalues on the interval from 0 to 2',`<path class="ink" d="M30 120H270"/>${[0,.5,1,1.5,2].map(v=>`<path class="ink" d="M${ax(v)} 115V125"/><text x="${ax(v)}" y="144" text-anchor="middle">${v}</text>`).join('')}<text x="30" y="80">eigenvalues</text><g data-eig></g>`)}</div>
 <div class="controls"><label>Turn θ <input type="range" min="-180" max="180" step="5" value="120"></label><output aria-live="polite"></output></div>
 <figcaption>The eigenvalues are 1 − cos((θ + 2πk)/3), k = 0, 1, 2; the smallest (vermilion) is zero only when the loop closes, θ = 0.</figcaption>`;
 const input=el.querySelector('input'),out=el.querySelector('output');
 function draw(){
  const g=gainTriangle(+input.value);
  el.querySelector('[data-angle]').textContent=`θ = ${input.value}°`;
  el.querySelector('[data-eig]').innerHTML=g.eigenvalues.map((v,i)=>`<circle class="${i?'node':'pin'}" cx="${ax(v).toFixed(1)}" cy="120" r="${i?4.5:5.5}"/>`).join('');
  out.textContent=`θ = ${input.value}°: smallest eigenvalue ${fmt(g.eigenvalues[0])}`;
 }
 input.addEventListener('input',draw);draw();
 return ()=>input.removeEventListener('input',draw);
}

// Every signed graph on four vertices: flip an edge's sign; the smallest Laplacian eigenvalue bounds the
// frustration from below, and the fewest edges whose removal balances the graph are marked.
function signed(el){
 const P=[[60,36],[240,36],[240,176],[60,176]],names='ABCD',signs=[1,1,1,1,1,-1];
 el.innerHTML=`<div class="plots one">${svg('graph','The complete graph on four vertices A to D. Solid edges are positive, dashed edges negative.',`<g data-edges></g>${P.map(([x,y],i)=>`<circle class="node" cx="${x}" cy="${y}" r="5"/><text x="${x+(x<150?-14:14)}" y="${y+5}" text-anchor="middle">${names[i]}</text>`).join('')}`,300,212)}</div>
 <div class="controls"><span>Select an edge to flip its sign.</span><output aria-live="polite"></output></div>
 <figcaption>Dashed edges are negative. Vermilion marks the fewest edges whose removal balances the graph; their number ε is at least nλ₁/4 = λ₁.</figcaption>`;
 const host=el.querySelector('[data-edges]'),out=el.querySelector('output');
 function draw(focus){
  const g=signedGraph(signs);
  host.innerHTML=edges.map(([u,v],i)=>{const d=`M${P[u]}L${P[v]}`,s=signs[i]>0?'positive':'negative';
   return `<g role="button" tabindex="0" data-edge="${i}" aria-pressed="${signs[i]<0}" aria-label="Edge ${names[u]}–${names[v]}, ${s}${g.repair.includes(i)?', in the repair':''}"><path class="hit" d="${d}"/><path class="${g.repair.includes(i)?'pin-line':'ink'}${signs[i]<0?' dashed':''}" d="${d}"/></g>`;}).join('');
  out.textContent=`λ₁ = ${fmt(g.minimum)}, so ε ≥ ${g.lowerBound}; ε = ${g.frustration}`;
  if(focus!=null)host.querySelector(`[data-edge="${focus}"]`).focus();
 }
 const flip=e=>{const g=e.target.closest('[data-edge]');if(!g)return;if(e.type==='keydown'){if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();}const i=+g.dataset.edge;signs[i]*=-1;draw(i);};
 host.addEventListener('click',flip);host.addEventListener('keydown',flip);draw();
 return ()=>{host.removeEventListener('click',flip);host.removeEventListener('keydown',flip);};
}
const demos={natural,gain,signed};
export function mountDemo(el){return demos[el.dataset.demo]?.(el)??(()=>{});}

// The current work's figures are the designer's: hero/figure.mjs mounts the memory figure; the others are
// still images, hero/figures/<slug>.webp and <slug>-phone.webp. A slot stays hidden until its file arrives
// and is emptied again if it never does, so a missing file leaves no box.
export function mountSlots(root){
 let gone=false;const undo=[];
 for(const el of root.querySelectorAll('figure.slot[data-figure]')){
  const slug=el.dataset.figure,title=el.closest('.entry')?.querySelector('h4')?.textContent||'';
  if(slug==='memory'){
   import('../hero/figure.mjs').then(({mountFigure})=>{
    if(gone)return;const f=mountFigure(el);el.hidden=false;el.dataset.state='live';undo.push(()=>f?.dispose?.());return f?.ready;
   }).catch(()=>{el.replaceChildren();el.hidden=true;});
  }else{
   el.innerHTML=`<picture><source media="(max-width: 780px)" srcset="./hero/figures/${slug}-phone.webp"><img src="./hero/figures/${slug}.webp" alt="Figure: ${title}" decoding="async" fetchpriority="low"></picture>`;
   const img=el.querySelector('img');
   img.addEventListener('load',()=>{if(!gone){el.hidden=false;el.dataset.state='live';}},{once:true});
   img.addEventListener('error',()=>el.replaceChildren(),{once:true});
  }
 }
 return ()=>{gone=true;for(const f of undo)f();};
}
