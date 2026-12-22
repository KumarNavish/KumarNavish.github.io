// The films. The opening's runs once from empty paper to its poster. An experiment fills the screen over the page and goes
// step by step; its first frame is its poster, so the video lies on that and shows once it has a picture.
import {films,narrow,poster} from './render.mjs';
const calm=matchMedia('(prefers-reduced-motion:reduce)'),small=matchMedia(narrow),kept=new Map();
const source=id=>films[id][small.matches?'phone':'src'];
// Held whole in memory: every step starts at once, on any server.
function load(url){
 if(!kept.has(url)){
  const film=fetch(url).then(r=>{if(!r.ok)throw Error(`${r.status} ${url}`);return r.blob();}).then(b=>URL.createObjectURL(b));
  kept.set(url,film);film.catch(()=>kept.delete(url));
 }
 return kept.get(url);
}
function reel(box){
 const video=Object.assign(document.createElement('video'),{muted:true,playsInline:true,preload:'auto',disablePictureInPicture:true});
 video.setAttribute('aria-hidden','true');video.onplaying=video.onseeked=()=>{video.dataset.ready='';};
 box.append(video);return video;
}
// Puts a film on the reel; false if another took its place meanwhile.
async function thread(video,id){
 const url=video.wanted=source(id);video.pause();delete video.dataset.ready;
 const src=await load(url);if(video.wanted!==url)return false;
 await new Promise((ok,no)=>{video.onloadedmetadata=ok;video.onerror=()=>no(video.error);video.src=src;});
 return video.wanted===url;
}
const finish=(video,time)=>{video.pause();video.currentTime=Math.min(time,video.duration-.02);};

// Plays the opening's film where the page still waits for it (build.mjs); too late, refused or broken, it leaves the poster.
function begin(box){
 const root=document.documentElement;if(!box||!root.classList.contains('waiting')){root.classList.remove('waiting');return ()=>{};}
 const video=reel(box),waits=()=>root.classList.contains('waiting'),over=()=>{video.onerror=null;video.removeAttribute('src');video.remove();root.classList.remove('waiting');box.classList.remove('plays');};
 video.oncanplaythrough=()=>{video.oncanplaythrough=null;if(waits())video.play().then(()=>waits()?box.classList.add('plays'):over(),over);else over();};
 video.onended=async()=>{await box.querySelector('img').decode().catch(()=>{});over();};video.onerror=over;video.src=source('opening');
 return over;
}
// Mounts the films of home; returns what takes them away again.
export function mount(home){
 const gone=new AbortController(),near=new Set(),over=begin(home.querySelector('#top>.film'));let busy=false;
 // The film of a scene that comes near is loaded ahead, one at a time.
 const ahead=async()=>{if(busy)return;busy=true;for(let id;!gone.signal.aborted&&(id=[...near].pop());){near.delete(id);await load(source(id)).catch(console.warn);}busy=false;};
 const eye=new IntersectionObserver(list=>{for(const {isIntersecting,target:{id}} of list)near[isIntersecting?'add':'delete'](id);ahead();},{rootMargin:'50% 0px'});
 for(const el of home.querySelectorAll('li:has(>.film)'))eye.observe(el);
 return ()=>{gone.abort();eye.disconnect();over();};
}

let dialog,video,id='',steps=[],at=0,turn=0,run=0,leave=()=>{};
const $=s=>dialog.querySelector(s);
function build(){
 dialog=Object.assign(document.createElement('dialog'),{className:'scene player'});dialog.setAttribute('aria-labelledby','step');
 dialog.innerHTML=`<div class="film"></div>
 <div class="words" aria-live="polite" aria-atomic="true"><h2 class="huge" id="step"></h2><p class="sentence"></p></div>
 <div class="controls-of"><p class="where"><span class="number"></span><span class="ticks" aria-hidden="true"></span></p>
 <div class="do"><button type="button" class="watch" data-do="next">Next</button><button type="button" class="more" data-do="back">Back</button>
 <a class="watch" data-other>Next experiment</a><button type="button" class="more" data-do="again">Again</button><a class="more" data-details>Read the details</a></div></div>
 <button type="button" class="more close" data-do="close">Close</button>`;
 document.body.append(dialog);video=reel($('.film'));
 const act={next:()=>at<steps.length-1&&step(at+1),back:()=>at&&step(at-1,true),again:()=>step(0,true),close:()=>leave()};
 dialog.addEventListener('click',e=>{const button=e.target.closest('button');if(button)act[button.dataset.do]();else if(!e.target.closest('a'))act.next();});
 dialog.addEventListener('keydown',e=>{
  const on=e.target.closest('button,a'),what={Escape:'close',ArrowRight:'next',ArrowLeft:'back',' ':on?'':'next'}[e.key];
  if(!what||e.metaKey||e.ctrlKey||e.altKey)return;
  e.preventDefault();if(!e.repeat)act[what]();
 });
 dialog.addEventListener('cancel',e=>{e.preventDefault();leave();});
 // One turn of the wheel, however long it runs on, or one swipe, is one step.
 let last=0,y=null;
 dialog.addEventListener('wheel',e=>{const quiet=e.timeStamp-last>220;last=e.timeStamp;if(quiet&&e.deltaY>0&&!e.ctrlKey)act.next();},{passive:true});
 dialog.addEventListener('touchstart',e=>{y=e.touches.length===1?e.touches[0].clientY:null;},{passive:true});
 dialog.addEventListener('touchend',e=>{if(y!==null&&y-e.changedTouches[0].clientY>40)act.next();y=null;},{passive:true});
 // Turned to the other format, the step shows its end.
 small.addEventListener('change',async()=>{if(dialog.open&&await thread(video,id).catch(console.warn))finish(video,steps[at].until);});
}
const two=n=>String(n).padStart(2,'0');
function step(k,cut,delay=0){
 const had=document.activeElement,last=k===steps.length-1;at=k;
 $('#step').textContent=steps[k].title;$('.words .sentence').textContent=steps[k].line;
 $('.number').innerHTML=`${two(k+1)} <i>of ${two(steps.length)}</i>`;
 $('.ticks').innerHTML=steps.map((_,i)=>`<i${i<=k?' class="on"':''}></i>`).join('');
 $('.do').dataset.at=last?'end':k?'middle':'start';
 // A control that left hands its focus on.
 if(had&&dialog.contains(had)&&!had.checkVisibility({visibilityProperty:true}))$(last?'[data-other]:not([hidden]),[data-do=again]':'[data-do=next]').focus();
 for(const part of dialog.querySelectorAll(delay?'.words,.controls-of':'.words'))part.animate({opacity:[0,1]},{duration:calm.matches?0:450,delay,fill:'backwards',easing:'ease-out'});
 if(cut&&video.readyState)video.currentTime=k?steps[k-1].until:0;
 play();
}
// Plays to the end of the step. Whoever goes on before that sees the rest of the step before at four times the speed.
function play(){
 const mine=++run;if(!video.readyState||video.wanted!==source(id))return;
 const from=at?steps[at-1].until:0,to=Math.min(steps[at].until,video.duration-.02);
 if(calm.matches){finish(video,to);return;}
 const look=()=>{
  if(mine!==run)return;
  if(video.currentTime>=to){if(video.currentTime>to+.3)finish(video,to);else video.pause();return;}
  video.playbackRate=video.currentTime<from-.2?4:1;requestAnimationFrame(look);
 };
 video.play().then(look,()=>{});
}
// from: the picture on the page, which the film grows out of. close: what the reader's leaving asks for.
export async function show(slug,{from,close,other}){
 if(!dialog)build();
 const now=++turn;id=slug;leave=close;run++;
 const reeled=thread(video,id).catch(error=>{console.warn(error);return false;});
 const box=$('.film');box.querySelector('picture')?.remove();box.insertAdjacentHTML('afterbegin',poster(id,true));
 await box.querySelector('img').decode().catch(()=>{});if(now!==turn)return;
 steps=films[id].steps;$('[data-details]').href='#read/'+id;$('[data-other]').hidden=!other;$('[data-do=again]').className=other?'more':'watch';if(other)$('[data-other]').href='#work/'+other;
 let grown;
 if(!dialog.open){
  dialog.showModal();
  const a=from.getBoundingClientRect(),b=box.getBoundingClientRect(),x=a.right-b.right,y=a.top-b.top,s=a.height/b.height;
  if(!calm.matches&&Math.abs(x)+Math.abs(y)+Math.abs(a.height-b.height)>2){
   grown=box.animate([{transform:`translate(${x}px,${y}px) scale(${s})`},{transform:'none'}],{duration:700,easing:'cubic-bezier(.3,0,.1,1)'}).finished;
   dialog.animate({backgroundColor:['transparent','#ffffff']},{duration:300});
  }
 }
 // Over the rows of the page the words wait until the ground is white.
 step(0,false,grown?300:0);
 const [on]=await Promise.all([reeled,grown]);if(on&&now===turn)play();
}
export function hide(){turn++;run++;if(!dialog?.open)return;video.pause();dialog.close();}
