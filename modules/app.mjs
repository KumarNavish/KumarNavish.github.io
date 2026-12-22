import {headline,masthead,email,profiles} from './fieldnotes.mjs';
import {works,moved,me} from './content.mjs';
import {home,page,notFound,authors,cv} from './render.mjs';
import {mountDemo} from './figures.mjs';
const main=document.querySelector('main'),site='https://kumarnavish.github.io/';
const meta={description:document.querySelector('meta[name=description]')?.content||''};
history.scrollRestoration='manual';
// view: what main shows. at: the address of home as the reader left it for a story or a page, y its scroll position.
let dispose=()=>{},view='',sequence=0,at='',y=0,story=null,opener=null;
// One polite live region for what a click did that the eye sees elsewhere (a copied citation).
const status=Object.assign(document.createElement('p'),{className:'visually-hidden'});
status.setAttribute('role','status');document.body.append(status);
const say=text=>{status.textContent='';setTimeout(()=>{status.textContent=text;},50);};
// "Cite" copies the BibTeX entry. Where the clipboard is unavailable, the entry opens, selected, to copy by hand.
function copy(details){
 const pre=details.querySelector('pre'),summary=details.querySelector('summary'),name=pre.getAttribute('aria-label');
 const shown=()=>{
  details.open=true;const range=document.createRange();range.selectNodeContents(pre);
  getSelection().removeAllRanges();getSelection().addRange(range);pre.focus({preventScroll:true});
  say(`${name}, shown and selected to copy.`);
 };
 if(!navigator.clipboard?.writeText){shown();return;}
 navigator.clipboard.writeText(pre.textContent).then(()=>{
  say(`${name} copied.`);summary.dataset.copied='';
  clearTimeout(details.timer);details.timer=setTimeout(()=>delete summary.dataset.copied,2400);
 },shown);
}
document.addEventListener('click',e=>{
 const cite=e.target.closest('details.cite>summary');
 if(cite&&!cite.parentElement.open){e.preventDefault();copy(cite.parentElement);return;}
 if(e.target.closest('[data-print-page]')){window.print();return;}
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
 if(a.classList.contains('skip-link')){e.preventDefault();skip();return;}
 if(a.dataset.work)opener=a;
 // From a story to its text: the text takes the story's place in the history, so Back returns to home.
 if(story&&a.hash.startsWith('#read/')){e.preventDefault();history.replaceState(null,'',a.hash);route();}
});
window.addEventListener('hashchange',()=>route());
function skip(){
 const target=main.querySelector('#research h2')||main.querySelector('h1')||main;
 if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
 target.focus({preventScroll:true});target.scrollIntoView({behavior:'instant'});
}
const row=slug=>document.getElementById(slug);
function land(hash){
 const target=hash&&hash!=='top'?row(hash):null;
 if(target)target.scrollIntoView({behavior:'instant'});else window.scrollTo({top:0,behavior:'instant'});
}
// canvas/ draws the opening and the sketches, each sketch from when it first comes near the screen. Without a module the
// words and the stills stand.
function mountCanvas(){
 const live=[];let gone=false,near;
 const use=(module,start)=>module.then(m=>{if(!gone)start(m);}).catch(error=>console.warn(error));
 use(import('../canvas/opening.mjs'),m=>live.push(m.mountOpening(row('top'))));
 use(import('../canvas/sketch.mjs'),m=>{
  near=new IntersectionObserver(list=>{for(const {isIntersecting,target} of list)if(isIntersecting){near.unobserve(target);live.push(m.mountSketch(target,target.dataset.sketch));}},{rootMargin:'400px 0px'});
  for(const el of main.querySelectorAll('[data-sketch]'))near.observe(el);
 });
 return ()=>{gone=true;near?.disconnect();for(const x of live)x?.dispose?.();};
}
// Words that outgrow their sketch differ from it by whole cells of the 24 px grid on both sides, so that the sketch in
// their middle, and what follows, still stand on it.
const snap=new ResizeObserver(list=>{for(const {target,contentRect:{height}} of list){
 const over=(height-target.previousElementSibling.offsetHeight)%48;target.style.paddingBottom=target.style.paddingTop='';
 if(over)target.style.paddingBlock=`${(48-over)%48/2}px`;
}});
// The stories: canvas/story.mjs, or null while it is missing.
const stories=()=>import('../canvas/story.mjs').catch(error=>{console.warn(error);return null;});
async function unfold(w,seq,back){
 const m=await stories();if(seq!==sequence)return;
 const instead=()=>{history.replaceState(null,'','#read/'+w.id);route();};
 if(!m?.stories?.[w.id]){instead();return;}
 const under=[...document.body.children].filter(e=>e!==status);
 const s=story={slug:w.id,under};
 y=scrollY;for(const e of under)e.inert=true;document.activeElement?.blur();document.documentElement.classList.add('unfolding');
 // Closed by the reader: the address goes back to home's, and route() does the rest.
 const onClose=()=>{if(story!==s||s.closed)return;s.closed=true;if(back)history.back();else{at=w.id;history.replaceState(null,'','#'+w.id);route();}};
 try{
  s.live=m.openStory(w.id,{from:row(w.id).querySelector('.sketch'),onClose});
  await s.live.ready;
 }catch(error){console.error(error);if(story===s)instead();return;}
 // The rest of the page is inert; focus belongs in the story.
 if(story===s&&document.activeElement===document.body)document.querySelector('body>:not([inert]) :is(button,a[href],[tabindex])')?.focus();
}
// Escape closes a story that has not taken the key itself.
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!story?.closed)story?.live?.close();});
// Whatever closed it, the page is as it was left, with focus on the link that opened the story.
function fold(){
 const s=story;if(!s)return;story=null;
 if(!s.closed){s.closed=true;s.live?.close?.();}
 for(const e of s.under)e.inert=false;
 document.documentElement.classList.remove('unfolding');window.scrollTo({top:y,behavior:'instant'});
 (opener?.isConnected&&opener.dataset.work===s.slug&&!opener.matches('.open')?opener:row(s.slug)?.querySelector('.watch'))?.focus({preventScroll:true});
}
// Title, description, Open Graph and structured data follow the route.
function describe(title,description,hash,data){
 document.title=title;
 const set=(sel,value)=>{const el=document.querySelector(sel);if(el)el.setAttribute('content',value);};
 set('meta[name=description]',description);set('meta[property="og:title"]',title);set('meta[property="og:description"]',description);
 set('meta[property="og:url"]',site+(hash?'#'+hash:''));
 let ld=document.getElementById('route-data');
 if(!data){ld?.remove();return;}
 if(!ld){ld=Object.assign(document.createElement('script'),{type:'application/ld+json',id:'route-data'});document.head.append(ld);}
 ld.textContent=JSON.stringify(data);
}
// Site copy only; repeated until nothing is left to strip.
const plain=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s};
function article(w,hash){
 if(w.kind!=='paper')return null;
 const doi=w.links.find(([l])=>l==='DOI')?.[1];
 return {'@context':'https://schema.org','@type':'ScholarlyArticle',headline:w.title,name:w.title,datePublished:String(w.sort),
  author:w.authors.map(name=>({'@type':'Person',name,...(name===me?{url:site,email:'mailto:'+email,sameAs:profiles.map(p=>p[1])}:{})})),
  isPartOf:{'@type':'Periodical',name:w.venue},...(doi?{sameAs:doi}:{}),url:site+'#'+hash,abstract:w.brief.join(' ')};
}
async function route(initial=false){
 let hash;try{hash=decodeURIComponent(location.hash.slice(1));}catch{hash='work/invalid';}
 // An earlier address becomes the one that answers for it. #chapter/<slug> was a current work's.
 const now=moved.get(hash)||hash.replace(/^chapter\//,'work/');
 if(now!==hash){hash=now;history.replaceState(null,'','#'+hash);}
 const [kind,slug]=hash.split('/'),w=/^(work|read)$/.test(kind)?works.find(w=>w.id===slug&&w.kind!=='system'):null;
 const next=w?kind==='read'?hash:'home':slug!==undefined?'lost':hash==='cv'?'cv':'home',seq=++sequence,was=view,told=!!story;
 fold();
 if(was==='home'&&next!=='home'&&!told)y=scrollY;
 view=next;
 if(w)describe(`${w.title} · Navish Kumar`,plain(w.kind==='paper'?`${w.title}. ${plain(authors(w))}. ${w.venue}, ${w.year}. ${w.finding}`:`${w.title}. ${w.finding}`),hash,article(w,hash));
 else if(next==='cv')describe('CV · Navish Kumar','Navish Kumar, PhD researcher at the University of Basel: education, current research, publications and applied work.','cv',null);
 else describe(next==='lost'?'Not found · Navish Kumar':headline,meta.description,'',null);
 if(next!=='home'){
  dispose();document.body.dataset.view=next==='cv'?'cv':'page';
  main.innerHTML=masthead(next==='cv'?'background':w&&(w.work?'research':'papers'))+(next==='cv'?cv():w?page(w):notFound());
  const demo=main.querySelector('[data-demo]'),print=main.querySelector('[data-print-page]');
  dispose=demo?mountDemo(demo):()=>{};if(print)print.hidden=false;
  window.scrollTo({top:0,behavior:'instant'});main.querySelector('h1').focus({preventScroll:true});
  if(w)tell(w,seq);
  return;
 }
 if(was!=='home'){
  dispose();document.body.dataset.view='home';
  if(!initial||!main.querySelector('#top'))main.innerHTML=home();
  // Where stories can open, a link's address is the story's.
  for(const a of main.querySelectorAll('[data-work]'))a.href='#work/'+a.dataset.work;
  for(const el of main.querySelectorAll('.words'))snap.observe(el);
  dispose=mountCanvas();
  // Land once the words have their height, so nothing moves under the anchor.
  await document.fonts.ready;for(let i=0;i<2;i++)await new Promise(requestAnimationFrame);if(seq!==sequence)return;
 }
 if(w){
  if(was!=='home')land(slug);
  await unfold(w,seq,was==='home'&&!told);
  return;
 }
 // Back from a story or a page, home is where it was left; back to a row, its link has the focus.
 if(told&&hash===at)return;
 if(was!=='home'&&!initial&&hash===at)window.scrollTo({top:y,behavior:'instant'});else land(hash);
 if(was!=='home'&&!initial)row(hash)?.querySelector('.watch')?.focus({preventScroll:true});
 at=hash;
}
// A work's text lists the sentences of its story, where there is one.
async function tell(w,seq){
 const steps=(await stories())?.stories?.[w.id]?.steps;if(!steps||seq!==sequence)return;
 const section=document.createElement('section');section.setAttribute('aria-labelledby','steps');
 section.innerHTML=`<h2 id="steps" class="field">Step by step</h2><div><ol class="steps"></ol><a class="watch" href="#work/${w.id}">Watch it unfold</a></div>`;
 section.querySelector('ol').append(...steps.map(s=>Object.assign(document.createElement('li'),{textContent:s})));
 main.querySelector('.page>header').after(section);
}
route(true);
