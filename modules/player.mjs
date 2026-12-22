// The films. The opening's runs once from empty paper to its poster. An experiment fills the screen over the page and goes
// step by step; its first frame is its poster, so the video lies on that and shows once it has a picture. Where there is
// a game (game.mjs), it takes the film's place; an experiment without a film shows a picture for each step.
import {films,games,narrow,poster} from './render.mjs';
import {byId} from './content.mjs';
import {playable,ahead as bundle,open,sound} from './game.mjs';
const calm=matchMedia('(prefers-reduced-motion:reduce)'),small=matchMedia(narrow),kept=new Map();
const source=id=>films[id][small.matches?'phone':'src'];
// Held whole in memory: every step starts at once, on any server.
function load(url){
 if(!url)return Promise.resolve();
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
// A game is loaded once its scene has been in view for a second, unless the reader saves data, or once a link to it is
// under the pointer, the finger or the focus.
const wanted=new Set();
function prepare(id){if(!games.has(id)||wanted.has(id))return;wanted.add(id);(playable(id)?bundle(id):load(source(id))).catch(error=>{wanted.delete(id);console.warn(error);});}
for(const type of ['pointerover','touchstart','focusin'])document.addEventListener(type,e=>{const a=e.target.closest?.('[data-work],a[href^="#work/"]');if(a)prepare(a.dataset.work||a.hash.slice(6));},{passive:true});
// Mounts the films of home; returns what takes them away again.
export function mount(home){
 const gone=new AbortController(),near=new Set(),over=begin(home.querySelector('#top>.film'));let busy=false;
 // The film of a scene that comes near is loaded ahead, one at a time.
 const ahead=async()=>{if(busy)return;busy=true;for(let id;!gone.signal.aborted&&(id=[...near].pop());){near.delete(id);await load(source(id)).catch(console.warn);}busy=false;};
 const eye=new IntersectionObserver(list=>{for(const {isIntersecting,target:{id}} of list)near[isIntersecting?'add':'delete'](id);ahead();},{rootMargin:'50% 0px'}),timers=new Map();
 const stay=new IntersectionObserver(list=>{for(const {isIntersecting,target:{id}} of list){clearTimeout(timers.get(id));if(isIntersecting&&!navigator.connection?.saveData)timers.set(id,setTimeout(prepare,1000,id));}},{threshold:.5});
 for(const el of home.querySelectorAll('li:has(>.film)'))(games.has(el.id)?stay:eye).observe(el);
 return ()=>{gone.abort();eye.disconnect();stay.disconnect();timers.forEach(clearTimeout);over();};
}

let dialog,video,id='',steps=[],at=0,turn=0,run=0,game=null,leave=()=>{};
const $=s=>dialog.querySelector(s);
function build(){
 dialog=Object.assign(document.createElement('dialog'),{className:'scene player'});dialog.setAttribute('aria-labelledby','step');
 dialog.innerHTML=`<div class="film"></div>
 <div class="words" aria-live="polite" aria-atomic="true"><h2 class="huge" id="step"></h2><p class="sentence"></p></div>
 <div class="controls-of"><p class="where"><span class="number"></span><span class="ticks" aria-hidden="true"></span></p>
 <div class="do"><button type="button" class="watch" data-do="next">Next</button><button type="button" class="more" data-do="back">Back</button>
 <a class="watch" data-other>Next experiment</a><button type="button" class="more" data-do="again">Again</button><button type="button" class="more" data-do="replay">Play again</button><a class="more" data-details>Read the details</a></div></div>
 <button type="button" class="sound" data-do="sound" aria-label="Sound" aria-pressed="false"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="on" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg></button>
 <button type="button" class="more close" data-do="close">Close</button>`;
 document.body.append(dialog);video=reel($('.film'));
 const act={next:()=>!game&&at<steps.length-1&&step(at+1),back:()=>!game&&at&&step(at-1,true),again:()=>step(0,true),replay:()=>start(),close:()=>leave(),
  sound(){sound.on=!sound.on;$('.sound').setAttribute('aria-pressed',sound.on);sound.onchange?.(sound.on);}};
 dialog.addEventListener('click',e=>{if(e.target.closest('.stage'))return;const button=e.target.closest('button');if(button)act[button.dataset.do]();else if(!e.target.closest('a'))act.next();});
 // Before the stage sees it: Escape always leaves, every other key there is the game's.
 dialog.addEventListener('keydown',e=>{
  if(e.key!=='Escape'&&e.target.closest('.stage'))return;
  const on=e.target.closest('button,a'),what={Escape:'close',ArrowRight:'next',ArrowLeft:'back',' ':on?'':'next'}[e.key];
  if(!what||e.metaKey||e.ctrlKey||e.altKey)return;
  e.preventDefault();if(!e.repeat)act[what]();
 },true);
 dialog.addEventListener('cancel',e=>{e.preventDefault();leave();});
 // One turn of the wheel, however long it runs on, or one swipe, is one step.
 let last=0,y=null;
 dialog.addEventListener('wheel',e=>{const quiet=e.timeStamp-last>220;last=e.timeStamp;if(quiet&&e.deltaY>0&&!e.ctrlKey)act.next();},{passive:true});
 dialog.addEventListener('touchstart',e=>{y=e.touches.length===1?e.touches[0].clientY:null;},{passive:true});
 dialog.addEventListener('touchend',e=>{if(y!==null&&y-e.changedTouches[0].clientY>40)act.next();y=null;},{passive:true});
 // Turned to the other format, the step shows its end.
 small.addEventListener('change',async()=>{if(dialog.open&&!game&&source(id)&&await thread(video,id).catch(console.warn))finish(video,steps[at].until);});
}
// Over the rows of the page the words wait until the ground is white.
function words(title,line='',parts='.words',delay=0){
 $('#step').textContent=title;$('.words .sentence').textContent=line;
 for(const part of dialog.querySelectorAll(parts))part.animate({opacity:[0,1]},{duration:calm.matches?0:450,delay,fill:'backwards',easing:'ease-out'});
}
const two=n=>String(n).padStart(2,'0');
function step(k,cut,delay=0){
 const had=document.activeElement,last=k===steps.length-1;at=k;
 $('.number').innerHTML=`${two(k+1)} <i>of ${two(steps.length)}</i>`;
 $('.ticks').innerHTML=steps.map((_,i)=>`<i${i<=k?' class="on"':''}></i>`).join('');
 $('.do').dataset.at=last?'end':k?'middle':'start';
 // A control that left hands its focus on.
 if(had&&dialog.contains(had)&&!had.checkVisibility({visibilityProperty:true}))$(last?'[data-other]:not([hidden]),[data-do=again]':'[data-do=next]').focus();
 words(steps[k].title,steps[k].line,delay?'.words,.controls-of':'.words',delay);
 if(cut&&video.readyState)video.currentTime=k?steps[k-1].until:0;
 play();
}
// Plays to the end of the step. Whoever goes on before that sees the rest of the step before at four times the speed.
function play(){
 const mine=++run;if(!source(id)){still(mine);return;}
 if(!video.readyState||video.wanted!==source(id))return;
 const from=at?steps[at-1].until:0,to=Math.min(steps[at].until,video.duration-.02);
 if(calm.matches){finish(video,to);return;}
 const look=()=>{
  if(mine!==run)return;
  if(video.currentTime>=to){if(video.currentTime>to+.3)finish(video,to);else video.pause();return;}
  video.playbackRate=video.currentTime<from-.2?4:1;requestAnimationFrame(look);
 };
 video.play().then(look,()=>{});
}
// The picture of the step fades in over the one before.
async function still(mine){
 const img=Object.assign(new Image(),{className:'still',alt:'',src:steps[at].picture});
 try{await img.decode();}catch(error){console.warn(error);return;}
 if(mine!==run)return;
 $('.film').append(img);if(!calm.matches)await img.animate({opacity:[0,1]},{duration:600,easing:'ease-in-out'}).finished;
 while(img.previousElementSibling?.matches('.still'))img.previousElementSibling.remove();
}
// Plays the film from its first step, once its box has grown.
async function roll(grown){
 if(!source(id)){step(0,false,grown?300:0);for(const s of steps)new Image().src=s.picture;return;}
 const now=turn,reeled=thread(video,id).catch(error=>{console.warn(error);return false;});
 step(0,false,grown?300:0);
 const [on]=await Promise.all([reeled,grown]);if(on&&now===turn)play();
}
// A new game over the poster, which stays until the game is ready; if it does not come, the film.
async function start(grown){
 end();
 const stage=Object.assign(document.createElement('div'),{className:'stage',tabIndex:0});stage.setAttribute('role','application');stage.setAttribute('aria-labelledby','step');
 $('.film').after(stage);dialog.classList.add('game');$('.do').dataset.at='play';stage.focus({preventScroll:true});
 const mine=game=open(id,stage,{reduced:calm.matches,say:(title,line)=>words(title,line),done(line){$('.do').dataset.at='end';words(line,'','.words,.controls-of');}});
 try{await Promise.all([mine.ready,grown]);if(mine===game)dialog.classList.add('playing');}
 catch(error){
  if(mine!==game)return;
  const on=stage.contains(document.activeElement);console.warn(error);end();roll();if(on)$('[data-do=next]').focus();
 }
}
function end(){game?.dispose();game=null;dialog.classList.remove('game','playing');}
// from: the picture on the page, which the film grows out of. close: what the reader's leaving asks for.
export async function show(slug,{from,close,other}){
 if(!dialog)build();
 const now=++turn,plays=playable(slug);id=slug;leave=close;run++;end();
 video.pause();video.wanted='';delete video.dataset.ready;if(!plays)load(source(id)).catch(()=>{});
 const box=$('.film');box.querySelectorAll('picture,.still').forEach(e=>e.remove());if(!source(id)){video.removeAttribute('src');video.load();}box.insertAdjacentHTML('afterbegin',poster(id,true));
 await box.querySelector('img').decode().catch(()=>{});if(now!==turn)return;
 steps=films[id].steps;$('[data-details]').href='#read/'+id;$('[data-other]').hidden=!other;$('[data-do=again]').className=other?'more':'watch';if(other)$('[data-other]').href='#work/'+other;
 let grown;dialog.classList.toggle('game',plays);
 if(!dialog.open){
  dialog.showModal();
  const a=from.getBoundingClientRect(),b=box.getBoundingClientRect(),x=a.right-b.right,y=a.top-b.top,s=a.height/b.height;
  if(!calm.matches&&Math.abs(x)+Math.abs(y)+Math.abs(a.height-b.height)>2){
   grown=box.animate([{transform:`translate(${x}px,${y}px) scale(${s})`},{transform:'none'}],{duration:700,easing:'cubic-bezier(.3,0,.1,1)'}).finished;
   dialog.animate({backgroundColor:['transparent','#ffffff']},{duration:300});
  }
 }
 // Until the game speaks, the words of the page stay.
 if(plays){words(byId[id].title,'','.words',grown?300:0);start(grown);}else roll(grown);
}
export function hide(){turn++;run++;if(!dialog?.open)return;end();video.pause();dialog.close();}
