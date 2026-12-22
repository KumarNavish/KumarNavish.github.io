import {headline,masthead,email,profiles} from './fieldnotes.mjs';
import {works,moved,me} from './content.mjs';
import {home,page,notFound,authors,cv,films} from './render.mjs';
import {mountDemo} from './figures.mjs';
import {mount,show,hide} from './player.mjs';
const main=document.querySelector('main'),site='https://kumarnavish.github.io/';
const meta={description:document.querySelector('meta[name=description]')?.content||''};
history.scrollRestoration='manual';
// view: what main shows. at: the address of home as the reader left it for a film or a page, y its scroll position,
// story: the film that is open.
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
 // From an object of the opening to its scene.
 if(a.closest('.objects')){
  e.preventDefault();at=a.hash.slice(1);history.pushState(null,'',a.hash);
  centre(row(at),calm.matches?'instant':'smooth');row(at).querySelector('.watch,.more').focus({preventScroll:true});return;
 }
 // From a film to its text or to the next one: that takes the film's place in the history, so Back returns to home.
 if(story&&/^#(read|work)\//.test(a.hash)){e.preventDefault();history.replaceState(null,'',a.hash);route();}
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
const calm=matchMedia('(prefers-reduced-motion:reduce)'),root=document.documentElement;
// The scene of a work comes to the middle of the screen, or its top to the top where it is taller.
const off=el=>{const r=el.getBoundingClientRect();return r.height>innerHeight?r.top:r.top+(r.height-innerHeight)/2;};
const centre=(el,behavior='instant')=>window.scrollBy({top:off(el),behavior});
async function settle(el,seq){
 el.classList.add('leaving');centre(el,calm.matches?'instant':'smooth');
 for(const end=performance.now()+1200;Math.abs(off(el))>1&&performance.now()<end&&seq===sequence;)await new Promise(requestAnimationFrame);
 if(seq===sequence)centre(el);
}
const filmed=works.filter(w=>films[w.id]).map(w=>w.id);
async function unfold(w,seq,back){
 if(!films[w.id]){history.replaceState(null,'','#read/'+w.id);route();return;}
 const el=row(w.id),s=story={slug:w.id,back},scene=el.matches('.scene');y=scrollY;
 // Where the scroll bar takes room, its room stays.
 root.style.scrollbarGutter=innerWidth>root.clientWidth?'stable':'';root.classList.add('locked');
 if(scene&&back)await settle(el,seq);
 if(seq!==sequence)return;
 y=scrollY;await film(w.id,s);el.classList.remove('leaving');
}
// Closed by the reader: the address goes back to home's, and route() does the rest.
const film=(slug,s)=>show(slug,{from:row(slug).querySelector('.film'),other:filmed.length>1&&filmed[(filmed.indexOf(slug)+1)%filmed.length],
 close(){if(story!==s||s.closed)return;s.closed=true;if(s.back)history.back();else{at=s.slug;history.replaceState(null,'','#'+s.slug);route();}}});
// Whatever closed it, the page is as it was left, with focus on the link that opened the film.
function fold(){
 const s=story;if(!s)return;story=null;hide();
 root.classList.remove('locked');root.style.scrollbarGutter='';main.querySelector('.leaving')?.classList.remove('leaving');window.scrollTo({top:y,behavior:'instant'});
 (opener?.isConnected&&opener.dataset.work===s.slug&&!opener.matches('.film')?opener:row(s.slug)?.querySelector('.watch'))?.focus({preventScroll:true});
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
 const on=told&&w&&next==='home'&&films[slug];if(!on)fold();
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
  return;
 }
 // The next experiment, on the same screen; the page under it goes along.
 if(on){story.slug=slug;centre(row(slug));y=scrollY;film(slug,story);return;}
 if(was!=='home'){
  dispose();document.body.dataset.view='home';
  if(!initial||!main.querySelector('#top'))main.innerHTML=home();
  // Where a film can open, a link's address is the film's.
  for(const a of main.querySelectorAll('[data-work]'))if(films[a.dataset.work])a.href='#work/'+a.dataset.work;
  dispose=mount(main);
  // Land once the words have their height, so nothing moves under the anchor.
  await document.fonts.ready;for(let i=0;i<2;i++)await new Promise(requestAnimationFrame);if(seq!==sequence)return;
 }
 if(w){
  if(was!=='home'){if(row(slug).matches('.scene'))centre(row(slug));else land(slug);}
  await unfold(w,seq,was==='home'&&!told);
  return;
 }
 // Back from a film or a page, home is where it was left; back to a row, its link has the focus.
 if(told&&hash===at)return;
 if(was!=='home'&&!initial&&hash===at)window.scrollTo({top:y,behavior:'instant'});else land(hash);
 if(was!=='home'&&!initial)row(hash)?.querySelector('.watch,.more')?.focus({preventScroll:true});
 at=hash;
}
route(true);
