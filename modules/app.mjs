import {headline,masthead,beat,email,profiles} from './fieldnotes.mjs';
import {byRoute,me} from './content.mjs';
import {home,page,index,notFound,authors,cv} from './render.mjs';
import {mountDemo} from './figures.mjs';
import {mountPrints} from './prints.mjs';
const main=document.querySelector('main'),site='https://kumarnavish.github.io/';
const meta={description:document.querySelector('meta[name=description]')?.content||''};
// origin: the list position a page was opened from, so Back returns to the link that was followed.
let dispose=()=>{},view='',sequence=0,origin=null,landing=null;
const isList=v=>v==='home'||v==='index';
try{history.scrollRestoration='manual';origin=JSON.parse(sessionStorage.getItem('origin'));}catch{}
// Several links on a list can lead to one page; n tells them apart.
const same=href=>[...main.querySelectorAll(`a[href="${CSS.escape(href)}"]`)];
function save(){try{sessionStorage.setItem('origin',JSON.stringify(origin));}catch{}}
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
 if(a.matches('.identity,[data-name]')){
  // The name is home, a fresh start: only a return to a list restores its position.
  e.preventDefault();origin=null;save();
  const to=a.getAttribute('href');
  if(location.hash===to)window.scrollTo({top:0,behavior:'instant'});else location.hash=to;
  return;
 }
 // The navigation goes to the section itself, not back to a link followed earlier.
 if(a.closest('nav[aria-label=Primary]')){origin=null;save();}
 if(a.hasAttribute('data-back')&&origin){e.preventDefault();location.hash='#'+origin.hash;return;}
 // From a work, back to the print it was opened from.
 if(a.hasAttribute('data-return')&&origin&&origin.hash!=='timeline'&&origin.href===location.hash){e.preventDefault();location.hash='#'+origin.hash;return;}
 if(a.dataset.work&&isList(view)){
  const href=a.getAttribute('href');
  origin={hash:location.hash.slice(1)||'top',top:a.getBoundingClientRect().top,href,n:same(href).indexOf(a)};save();
 }
});
window.addEventListener('hashchange',()=>route());
function skip(){
 const target=main.querySelector('#research h2, .work-text h2')||main.querySelector('h1')||main;
 if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
 target.focus({preventScroll:true});target.scrollIntoView({behavior:'instant'});
}
// Earlier names of two sections.
const moved={about:'path',opening:'top'};
const aliases={now:'y2026',past:'y2025',frontier:'',timeline:''};
function land(hash){
 if(hash in aliases)hash=aliases[hash];
 const target=!hash||hash==='top'?null:document.getElementById(hash)||main;
 if(!target){window.scrollTo({top:0,behavior:'instant'});return;}
 target.scrollIntoView({behavior:'instant'});
}
// hero/ draws; this page starts it and stops it. load() brings the module and returns its start. ready resolves once
// the section has its final height, so anchors and Back land in the right place. Without the module the section
// stays as it is written.
function mountStage(section,load){
 let live=null,gone=false;
 const ready=load().then(start=>{
  if(gone)return;
  live=start(section);section.dataset.heroState='live';
  return document.fonts.ready;
 }).catch(error=>{if(!gone){console.error(error);section.dataset.heroState='still';}});
 return {ready,light(ids){live?.light?.(ids);},dispose(){gone=true;live?.dispose?live.dispose():live?.();}};
}
const line=()=>import('../hero/line.mjs').then(m=>m.mountLine);
// A phrase in the first screen's paragraph lights its pictures and places, under a pointer or keyboard focus.
function phrases(section,stage){
 for(const a of section.querySelectorAll('[data-light]')){
  const on=()=>stage.light(a.dataset.light.split(' ')),off=()=>stage.light(null);
  a.addEventListener('pointerenter',on);a.addEventListener('pointerleave',off);
  a.addEventListener('focus',on);a.addEventListener('blur',off);
 }
}
// A work's sentences are its film's, so they join the stage with the module that shows them. rest: one screen,
// the finished picture, the film only on Play.
const work=slug=>()=>import('../hero/films.mjs').then(({films,mountFilm})=>section=>{
 section.querySelector('.ns-stage').insertAdjacentHTML('beforeend',films[slug].captions.map(beat).join(''));
 return mountFilm(section,slug,{rest:true});
});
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
  ...(w.venue?{isPartOf:{'@type':'Periodical',name:w.venue}}:{}),...(doi?{sameAs:doi}:{}),url:site+'#'+hash,abstract:w.brief.join(' ')};
}
async function route(initial=false){
 let hash;try{hash=decodeURIComponent(location.hash.slice(1));}catch{hash='work/invalid';}
 // #chapter/<slug>, the earlier address of a current work, opens its page; an unknown one, Research.
 if(hash.startsWith('chapter/')){hash=byRoute[hash]?'work/'+hash.slice(8):'research';history.replaceState(history.state,'','#'+hash);}
 if(moved[hash]){hash=moved[hash];history.replaceState(history.state,'','#'+hash);}
 const [kind,id]=hash.split('/');
 const deep=kind==='work'||kind==='project';
 const next=deep?kind+':'+id:hash==='cv'?'cv':['timeline','now','past','frontier'].includes(hash)?'index':'home';
 // Same list, another anchor: land now, or, while the list is still being set up, let that land here instead.
 if(!initial&&next===view&&isList(next)){if(landing!==null)landing=hash;else land(hash);return;}
 const seq=++sequence;landing=hash;
 dispose();dispose=()=>{};
 const returning=!initial&&isList(next)&&!isList(view)&&origin?.hash===(hash||'top');
 view=next;document.body.dataset.view=deep?'page':next;
 // Home and the four works have one name and one navigation, inside their first screen. Every other route has the masthead.
 // It marks the section the route belongs to.
 const w=deep?byRoute[kind+'/'+id]:null;
 if(w?.work)document.body.dataset.view='film';
 document.querySelector('.site-header')?.remove();
 if(next!=='home'&&!w?.work)main.insertAdjacentHTML('beforebegin',masthead(next==='cv'?'path':{paper:'papers',system:'built'}[w?.kind]||'research'));
 if(next==='cv'){
  main.innerHTML=cv();main.querySelector('[data-print-page]').hidden=false;
  describe('CV · Navish Kumar','Navish Kumar, PhD researcher at the University of Basel: education, experience, publications and built work.','cv',null);
  window.scrollTo({top:0,behavior:'instant'});main.querySelector('h1')?.focus({preventScroll:true});
  return;
 }
 if(deep){
  main.innerHTML=w?page(w):notFound();
  if(w)describe(`${w.title} · Navish Kumar`,plain(w.kind==='paper'?`${w.title}. ${plain(authors(w))}. ${w.venue?w.venue+', ':''}${w.year}. ${w.finding}`:`${w.title}${w.work?'.':':'} ${w.finding}`),w.routes[0],article(w,w.routes[0]));
  else describe('Not found · Navish Kumar',meta.description,'',null);
  if(w&&origin&&origin.hash!=='timeline')for(const a of main.querySelectorAll('[data-back]'))a.textContent='Back';
  window.scrollTo({top:0,behavior:'instant'});main.querySelector('h1')?.focus({preventScroll:true});
  const demo=main.querySelector('[data-demo]');
  if(w?.work){const film=mountStage(main.querySelector('.night-sky'),work(id)),prints=mountPrints(main);dispose=()=>{film.dispose();prints();};}
  else if(demo)dispose=mountDemo(demo);
  return;
 }
 if(next==='index'){
  main.innerHTML=index();
  describe('All work · Navish Kumar','Papers, current work, systems and earlier questions by Navish Kumar, newest first.','timeline',null);
  if(!returning&&!aliases[hash])main.querySelector('h1')?.focus({preventScroll:true});
 }else{
  if(!initial||!main.querySelector('#top'))main.innerHTML=home();
  describe(headline,meta.description,'',null);
  const section=main.querySelector('#top'),stage=mountStage(section,line);phrases(section,stage);
  dispose=stage.dispose;
  // Land once the first screen has its height, so nothing moves under the anchor.
  await stage.ready;if(seq!==sequence)return;
 }
 requestAnimationFrame(()=>{
  if(seq!==sequence)return;
  const to=landing;landing=null;
  if(!returning||to!==hash)land(to);
  else{
   const links=same(origin.href),link=links[origin.n]||links[0];
   window.scrollTo({top:link?link.getBoundingClientRect().top+scrollY-origin.top:0,behavior:'instant'});
   link?.focus({preventScroll:true});
  }
 });
}
route(true);
