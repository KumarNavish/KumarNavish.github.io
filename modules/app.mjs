import {mountReading} from './reading.mjs?v=8';
import {headline} from './fieldnotes.mjs?v=8';
import {byId} from './content.mjs?v=8';
import {home,archive,detail,notFound} from './render.mjs?v=8';
const main=document.querySelector('main');let reading, lastOrigin='timeline';let dispose=()=>{},onHome=true,homeY=0,lastWork=null,sequence=0,currentRoute='';
try{homeY=Number(sessionStorage.getItem('timeline-y')||0);history.scrollRestoration='manual';}catch{}
function remember(){homeY=scrollY;try{sessionStorage.setItem('timeline-y',String(homeY));}catch{}}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
 if(a.matches('[href="#research"],[href="#top"]')&&location.hash===a.hash){
  e.preventDefault();showTop();return;
 }
 if(a.classList.contains('identity')){
  e.preventDefault();
  // Explicit Home is a fresh start. Only a return to an essay's origin restores its position.
  lastWork=null;
  location.hash='top';
  return;
 }
 if(a.dataset.note&&a.hash===location.hash){e.preventDefault();reading?.select(a.dataset.note);window.scrollTo({top:0,behavior:'instant'});return;}
 if(a.dataset.work&&onHome){
  remember();
  lastWork=a.dataset.work;
  lastOrigin=currentRoute==='archive'?'timeline':a.closest('.papers')?'papers':(location.hash.slice(1)||'top');
 }
 if(a.hasAttribute('data-back')){
  e.preventDefault();
  location.hash='#'+lastOrigin;
 }
});
window.addEventListener('pagehide',()=>{if(onHome)remember();});window.addEventListener('hashchange',()=>route());
function showTop(){
 reading?.select('replay');
 window.scrollTo({top:0,behavior:'instant'});
}
async function route(initial=false){
 const seq=++sequence;let hash;try{hash=decodeURIComponent(location.hash.slice(1));}catch{hash='work/invalid';}
 const library=['timeline','now','past','frontier'].includes(hash);
 const destination=library?'archive':'home';
 const move=()=>{
  if(!hash||['top','research','trails'].includes(hash)){showTop();return;}
  if(hash.startsWith('project/')){
   reading?.select(hash.slice(8));
   main.querySelector('.desk')?.scrollIntoView({behavior:'instant'});
  }else (document.getElementById(hash)||main).scrollIntoView({behavior:'instant'});
 };
 if(!hash.startsWith('work/')&&onHome&&currentRoute===destination&&!initial){move();return;}
 dispose();dispose=()=>{};
 if(hash.startsWith('work/')){
  onHome=false;const parts=hash.split('/'),w=byId[parts[1]],at=parts[2]==='at'&&Number.isFinite(+parts[3])?Math.max(0,Math.min(1,+parts[3])):null,chapter=parts[2]==='chapter'&&Number.isFinite(+parts[3])?Math.max(0,+parts[3]-1):null;
  main.innerHTML=w?detail(w):notFound();document.body.dataset.work=w?.id||'';document.title=w?`${w.title} — Navish Kumar`:'Work not found — Navish Kumar';window.scrollTo({top:0,behavior:'instant'});main.querySelector('h1')?.focus({preventScroll:true});currentRoute=w?.id||'invalid';if(!w)return;
  if(lastOrigin!=='timeline')for(const a of main.querySelectorAll('[data-back]')){a.href='#'+lastOrigin;a.lastChild.textContent=' Back to my work';}
  const experience=main.querySelector('.experience');experience.className='experience scroll-experience';experience.innerHTML='<div id="demo-root"><p class="world-loading" role="status">Opening the explanation…</p></div>';
  try{const {mountScrollNarrative}=await import('./narrative/director.mjs?v=8');if(seq!==sequence)return;const n=mountScrollNarrative(w,experience.firstElementChild,{at,chapter,startExploring:parts[2]==='explore'});dispose=()=>n.dispose();}catch(error){experience.innerHTML='<p class="world-load-error">The interactive explanation could not load. The original sources and contribution remain available below.</p>';console.error(error);}
 }else{
  const returning=!onHome&&lastWork&&lastOrigin===(hash||'top');
  onHome=true;document.body.dataset.work='';currentRoute=destination;
  if(library){
   main.innerHTML=archive();if(!returning)move();document.title='Interactive archive · Navish Kumar';
   try{const {mountJourney}=await import('./narrative/journey.mjs?v=8');if(seq!==sequence)return;dispose=mountJourney(main);}catch(error){console.error(error);}
  }else{
   if(!initial||!main.querySelector('.desk'))main.innerHTML=home();
   document.title=headline;reading=mountReading(main);dispose=()=>{reading.dispose();reading=null;};
  }
  requestAnimationFrame(()=>{if(seq!==sequence)return;if(returning){
    if(main.querySelector('.earlier [data-work="'+lastWork+'"]'))main.querySelector('.earlier').open=true;
    window.scrollTo({top:homeY,behavior:'instant'});
    const origin=[...main.querySelectorAll('[data-work]')].find(el=>el.dataset.work===lastWork&&el.offsetWidth>0);
    origin?.focus({preventScroll:true});
   }else if(hash)move();else window.scrollTo({top:0,behavior:'instant'});});
 }
}
route(true);
