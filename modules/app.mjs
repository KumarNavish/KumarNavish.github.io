import {mountComparisons} from './reading.mjs?v=9';
import {headline,project,projectPage} from './fieldnotes.mjs?v=11';
import {byId} from './content.mjs?v=8';
import {home,archive,detail,notFound} from './render.mjs?v=11';
import {chapter as findChapter,anchor} from './chapters.mjs?v=2';
const main=document.querySelector('main');
// origin: the list position a deep route was opened from, so Back returns to the same place:
// the link that was followed goes back to where it stood on the screen.
let dispose=()=>{},view='',sequence=0,origin=null,landing=null;
const isList=v=>v==='home'||v==='archive';
try{history.scrollRestoration='manual';origin=JSON.parse(sessionStorage.getItem('origin'));}catch{}
function save(){try{sessionStorage.setItem('origin',JSON.stringify(origin));}catch{}}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
 if(a.classList.contains('skip-link')){e.preventDefault();skip();return;}
 if(a.classList.contains('identity')){
  // Home is a fresh start. Only a return to a list restores its position.
  e.preventDefault();origin=null;save();
  if(location.hash==='#top')window.scrollTo({top:0,behavior:'instant'});else location.hash='top';
  return;
 }
 if(a.hasAttribute('data-back')&&origin){e.preventDefault();location.hash='#'+origin.hash;return;}
 if((a.dataset.work||a.dataset.project)&&isList(view)){
  origin={hash:location.hash.slice(1)||'top',y:scrollY,top:a.getBoundingClientRect().top,href:a.getAttribute('href')};save();
 }
});
window.addEventListener('pagehide',()=>{if(isList(view)&&origin)save();});
window.addEventListener('hashchange',()=>route());
function skip(){
 const target=view==='home'?document.querySelector('#research h2'):main.querySelector('h1')||main;
 if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
 target.focus({preventScroll:true});target.scrollIntoView({behavior:'instant'});
}
// #chapter/<slug> is a place on the home page: its question, scrolled to and focused, names the page.
// An unknown chapter is the top of the page.
const named=hash=>{const [kind,id]=hash.split('/');return kind==='chapter'?findChapter(id):null;};
function land(hash){
 const [kind]=hash.split('/'),c=named(hash);
 if(view==='home')document.title=c?`${c.question} — Navish Kumar`:headline;
 const target=c?document.getElementById(anchor(c.slug)):!hash||hash==='top'||kind==='chapter'?null:document.getElementById(hash)||main;
 if(!target){window.scrollTo({top:0,behavior:'instant'});return;}
 target.scrollIntoView({behavior:'instant'});
 if(c){const h2=target.querySelector('h2');if(target.querySelector('[data-chapter]:not([data-chapter-state=live])'))h2.tabIndex=-1;h2.focus({preventScroll:true});}
}
// The opening film belongs to hero/. Without it, the last sentence stands alone as the statement.
// Resolves once the section has its final height, so anchors and Back land in the right place.
function mountOpening(section){
 let stop=()=>{},gone=false;
 const ready=import('../hero/hero.mjs').then(({mountHero})=>{
  if(gone)return;
  const result=mountHero(section);section.dataset.heroState='live';
  stop=typeof result==='function'?result:()=>(result?.dispose||result?.destroy)?.call(result);
 }).catch(()=>{if(!gone)section.dataset.heroState='still';});
 return {ready,dispose(){gone=true;try{stop();}catch(error){console.error(error);}}};
}
// Each chapter's module owns the element after its question: mountChapter(host) returns {dispose, ready}.
// A module is fetched only when the reader comes within about half a screen of it. If it cannot load,
// the question stays and nothing else shows. Until a chapter is live its question is a Tab stop, so a
// keyboard reader who tabs past the film arrives at it (which brings the chapter near) and not beyond it.
function mountChapters(root){
 const live=new Map();
 const settle=h2=>{if(document.activeElement===h2)h2.addEventListener('blur',()=>h2.tabIndex=-1,{once:true});else h2.tabIndex=-1;};
 function mount(host){
  let stop=()=>{},gone=false;host.dataset.chapterState='loading';
  const h2=host.parentElement.querySelector('h2');
  const ready=import(`../chapters/${host.dataset.chapter}/chapter.mjs`).then(async ({mountChapter})=>{
   if(gone)return;
   const result=mountChapter(host);stop=()=>result?.dispose?.();
   await result?.ready;if(!gone){host.dataset.chapterState='live';settle(h2);}
  }).catch(error=>{
   if(gone)return;console.error(error);
   try{stop();}catch{}host.replaceChildren();host.dataset.chapterState='failed';settle(h2);
  });
  live.set(host,{ready,dispose(){gone=true;try{stop();}catch(error){console.error(error);}}});
 }
 const near=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){near.unobserve(e.target);mount(e.target.querySelector('[data-chapter]'));}
 },{rootMargin:'55% 0px'});
 for(const host of root.querySelectorAll('[data-chapter]')){
  const h2=host.parentElement.querySelector('h2');
  if(document.activeElement!==h2)h2.tabIndex=0;
  near.observe(host.parentElement);
 }
 return {dispose(){near.disconnect();for(const c of live.values())c.dispose();live.clear();}};
}
// Only the archive and the longer explanations use these sheets, so the home page never waits for them.
// They go before site.css, where they always were, so the cascade is unchanged.
const sheets={};
function styles(){
 return Promise.all(['worlds.css?v=research-8','narrative.css?v=research-8'].map(href=>sheets[href]??=new Promise(done=>{
  const link=Object.assign(document.createElement('link'),{rel:'stylesheet',href:'./'+href});
  link.onload=link.onerror=done;document.querySelector('link[href^="./site.css"]').before(link);
 })));
}
async function route(initial=false){
 let hash;try{hash=decodeURIComponent(location.hash.slice(1));}catch{hash='work/invalid';}
 const [kind,id]=hash.split('/');
 const deep=kind==='work'||kind==='project';
 const next=deep?kind+':'+id:['timeline','now','past','frontier'].includes(hash)?'archive':'home';
 // Same list, another anchor: land now, or, while the list is still being set up, let that land here instead.
 if(!initial&&next===view&&isList(next)){if(landing!==null)landing=hash;else land(hash);return;}
 const seq=++sequence;landing=hash;
 dispose();dispose=()=>{};
 const returning=!initial&&isList(next)&&!isList(view)&&origin?.hash===(hash||'top');
 view=next;document.body.dataset.view=deep?kind:next;
 let then=()=>{};
 if(kind==='work'){await styles();if(seq!==sequence)return;}
 if(kind==='project'){
  const p=project(id);document.body.dataset.work='';
  main.innerHTML=p?projectPage(p):notFound();document.title=p?`${p.name} — Navish Kumar`:'Not found — Navish Kumar';
  window.scrollTo({top:0,behavior:'instant'});main.querySelector('h1')?.focus({preventScroll:true});
  dispose=mountComparisons(main);return;
 }
 if(kind==='work'){
  const parts=hash.split('/'),w=byId[parts[1]],at=parts[2]==='at'&&Number.isFinite(+parts[3])?Math.max(0,Math.min(1,+parts[3])):null,chapter=parts[2]==='chapter'&&Number.isFinite(+parts[3])?Math.max(0,+parts[3]-1):null;
  main.innerHTML=w?detail(w):notFound();document.body.dataset.work=w?.id||'';document.title=w?`${w.title} — Navish Kumar`:'Work not found — Navish Kumar';window.scrollTo({top:0,behavior:'instant'});main.querySelector('h1')?.focus({preventScroll:true});if(!w)return;
  if(origin&&origin.hash!=='timeline')for(const a of main.querySelectorAll('[data-back]')){a.href='#'+origin.hash;a.lastChild.textContent=' Back';}
  const experience=main.querySelector('.experience');experience.className='experience scroll-experience';experience.innerHTML='<div id="demo-root"><p class="world-loading" role="status">Opening the explanation…</p></div>';
  try{const {mountScrollNarrative}=await import('./narrative/director.mjs?v=8');if(seq!==sequence)return;const n=mountScrollNarrative(w,experience.firstElementChild,{at,chapter,startExploring:parts[2]==='explore'});dispose=()=>n.dispose();}catch(error){experience.innerHTML='<p class="world-load-error">The interactive explanation could not load. The original sources and contribution remain available below.</p>';console.error(error);}
  return;
 }
 document.body.dataset.work='';
 if(next==='archive'){
  await styles();if(seq!==sequence)return;
  main.innerHTML=archive();document.title='Interactive archive · Navish Kumar';
  if(!returning)land(hash);
  try{const {mountJourney}=await import('./narrative/journey.mjs?v=8');if(seq!==sequence)return;dispose=mountJourney(main);}catch(error){console.error(error);}
 }else{
  if(!initial||!main.querySelector('#opening'))main.innerHTML=home();
  document.title=headline;
  // The chapters wait for the film to take its height and for the page to land, so none is fetched early.
  const film=mountOpening(main.querySelector('#opening'));let shelf=null;
  dispose=()=>{film.dispose();shelf?.dispose();};then=()=>{shelf=mountChapters(main);};
  await film.ready;if(seq!==sequence)return;
 }
 requestAnimationFrame(()=>{
  if(seq!==sequence)return;
  const to=landing;landing=null;
  if(!returning||to!==hash)land(to);
  else{
   const link=main.querySelector(`a[href="${CSS.escape(origin.href)}"]`),c=view==='home'&&named(hash);
   window.scrollTo({top:link&&origin.top!=null?link.getBoundingClientRect().top+scrollY-origin.top:origin.y,behavior:'instant'});
   if(c)document.title=`${c.question} — Navish Kumar`;
   link?.focus({preventScroll:true});
  }
  then();
 });
}
route(true);
