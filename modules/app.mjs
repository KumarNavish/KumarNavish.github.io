import {mountComparisons} from './reading.mjs?v=9';
import {headline,project,projectPage} from './fieldnotes.mjs?v=10';
import {byId} from './content.mjs?v=8';
import {home,archive,detail,notFound} from './render.mjs?v=10';
import {chapter as findChapter,chapterPage,chapterMissing} from './chapters.mjs?v=1';
const main=document.querySelector('main');
// origin: the list position a deep route was opened from, so Back returns to the same place.
let dispose=()=>{},view='',sequence=0,origin=null;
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
 if((a.dataset.work||a.dataset.project||a.dataset.chapter)&&isList(view)){
  origin={hash:location.hash.slice(1)||'top',y:scrollY,href:a.getAttribute('href')};save();
 }
});
window.addEventListener('pagehide',()=>{if(isList(view)&&origin)save();});
window.addEventListener('hashchange',()=>route());
function skip(){
 const target=view==='home'?document.getElementById('research'):main.querySelector('h1')||main;
 if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
 target.focus({preventScroll:true});target.scrollIntoView({behavior:'instant'});
}
function land(hash){
 if(!hash||hash==='top')window.scrollTo({top:0,behavior:'instant'});
 else (document.getElementById(hash)||main).scrollIntoView({behavior:'instant'});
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
// Each chapter's module owns its section: mountChapter(section) returns {dispose, ready}.
function mountChapter(section){
 let stop=()=>{},gone=false;section.dataset.chapterState='loading';
 const ready=import(`../chapters/${section.dataset.chapter}/chapter.mjs`).then(async ({mountChapter})=>{
  if(gone)return;
  const result=mountChapter(section);stop=()=>result?.dispose?.();
  await result?.ready;if(!gone)section.dataset.chapterState='live';
 }).catch(error=>{
  if(gone)return;console.error(error);section.dataset.chapterState='failed';
  if(!section.querySelector('.chapter-note'))section.insertAdjacentHTML('beforeend','<p class="chapter-note">This chapter could not load.</p>');
 });
 return {ready,dispose(){gone=true;try{stop();}catch(error){console.error(error);}}};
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
 const seq=++sequence;let hash;try{hash=decodeURIComponent(location.hash.slice(1));}catch{hash='work/invalid';}
 const [kind,id]=hash.split('/');
 const deep=kind==='work'||kind==='project'||kind==='chapter';
 const next=deep?kind+':'+id:['timeline','now','past','frontier'].includes(hash)?'archive':'home';
 if(!initial&&next===view&&isList(next)){land(hash);return;}
 dispose();dispose=()=>{};
 const returning=!initial&&isList(next)&&!isList(view)&&origin?.hash===(hash||'top');
 view=next;document.body.dataset.view=deep?kind:next;
 if(kind==='chapter'){
  const c=findChapter(id);document.body.dataset.work='';
  main.innerHTML=c?chapterPage(c):chapterMissing();document.title=c?`${c.question} — Navish Kumar`:'Not found — Navish Kumar';
  window.scrollTo({top:0,behavior:'instant'});main.querySelector('h1')?.focus({preventScroll:true});
  if(origin)for(const a of main.querySelectorAll('[data-back]'))a.href='#'+origin.hash;
  if(c?.published)dispose=mountChapter(main.querySelector('[data-chapter]')).dispose;
  return;
 }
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
  document.title=headline;const film=mountOpening(main.querySelector('#opening'));dispose=film.dispose;
  await film.ready;if(seq!==sequence)return;
 }
 requestAnimationFrame(()=>{
  if(seq!==sequence)return;
  if(!returning){land(hash);return;}
  window.scrollTo({top:origin.y,behavior:'instant'});
  main.querySelector(`a[href="${CSS.escape(origin.href)}"]`)?.focus({preventScroll:true});
 });
}
route(true);
