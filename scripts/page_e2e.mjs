// End-to-end check of the page in a real browser.
// Usage: node scripts/page_e2e.mjs [--url http://127.0.0.1:8765/] [--shots /tmp/review] [--table /tmp/stand-in]
// --only names the parts to run, --size the width: --only game,closing --size 390.
// Needs a static server at --url (npm run serve) and Playwright with Chromium.
// --table names a folder that takes the place of table/: its films.mjs and films are served instead, and the page is
// built with them. Without films only the page of words is checked.
import {createRequire} from 'node:module';
import {mkdirSync,existsSync,readFileSync} from 'node:fs';
import {resolve,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {headline} from '../modules/fieldnotes.mjs';
import {four} from '../modules/four-works.mjs';
import {bibtex} from '../modules/cite.mjs';
import {works,papers,byId,moved} from '../modules/content.mjs';
import {films} from '../modules/render.mjs';
import {html,games} from './build.mjs';
const fake=readFileSync(new URL('./fake_game.mjs',import.meta.url),'utf8');
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const base=arg('url','http://127.0.0.1:8765/').replace(/\/?$/,'/'),shots=arg('shots',null);
if(shots)mkdirSync(shots,{recursive:true});
const table=arg('table',null);
if(table){for(const id in films)delete films[id];Object.assign(films,(await import(pathToFileURL(resolve(table,'films.mjs')))).films);}
const slugs=works.filter(w=>w.kind!=='system').map(w=>w.id),filmed=slugs.filter(id=>films[id]),has=filmed.length>0;
let failures=0;
function check(name,ok,detail=''){console.log(`${ok?'PASS':'FAIL'} ${name}${ok||!detail?'':' — '+(typeof detail==='string'?detail:JSON.stringify(detail))}`);if(!ok)failures++;}

const played='silent-memory',withGame=html([played]),withFilms=html([]),withAll=html(),kept={...films};
for(const id in films)delete films[id];
const inWords=html([]);Object.assign(films,kept);
const type={mjs:'text/javascript',mp4:'video/mp4',webm:'video/webm',webp:'image/webp'};
// One page with its own problems list: any failed request, page error or console error is a failure.
async function open(browser,{size:[width,height],plain=!has,game,...options}){
 const context=await browser.newContext({viewport:{width,height},...options}),page=await context.newPage(),problems=[];
 if(plain||table){
  await page.route('**/table/**',r=>{
   const f=basename(new URL(r.request().url()).pathname);
   return r.fulfill(plain?{contentType:type.mjs,body:'export const films={};'}:{contentType:type[f.split('.').pop()],body:readFileSync(resolve(table,f))});
  });
 }
 // The films are checked without the games, a game with a stand-in: its script, or what else its request meets.
 await page.route(url=>url.href.split('#')[0]===base,r=>r.fulfill({contentType:'text/html',body:plain?inWords:game==='real'?withAll:game?withGame:withFilms}));
 if(game&&game!=='real')await page.route('**/table/play.mjs',game===true?r=>r.fulfill({contentType:type.mjs,body:fake}):game);
 page.on('pageerror',e=>problems.push('pageerror: '+e.message));
 page.on('response',r=>{if(r.status()>=400)problems.push(`HTTP ${r.status()} ${r.url()}`);});
 page.on('requestfailed',r=>/ERR_ABORTED/.test(r.failure()?.errorText)||problems.push(`failed ${r.url()}`));
 page.on('console',m=>{if(m.type()==='error')problems.push('console: '+m.text());});
 page.go=async(hash='')=>{await page.goto('about:blank');await page.goto(base+(hash&&'#'+hash),{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);};
 page.done=async name=>{check(`${name}: no page errors, console errors or failed requests`,!problems.length,problems.join('; '));await context.close();};
 return page;
}
// The opening at rest: its film has gone and its poster stands, with the four links.
const resting=page=>page.waitForFunction(()=>!document.querySelector('#top video')&&document.querySelector('#top img')?.checkVisibility({visibilityProperty:true}),null,{timeout:40000}).then(()=>true,()=>false);
const poster=page=>page.locator('#top img').evaluate(e=>e.checkVisibility({visibilityProperty:true}));
const top=(page,sel)=>page.locator(sel).evaluate(e=>Math.round(e.getBoundingClientRect().top));
const landed=async(page,id)=>{const y=await top(page,'#'+id);return y>=0&&y<120||await page.evaluate(()=>Math.abs(scrollY+innerHeight-document.documentElement.scrollHeight)<2);};
async function noOverflow(page,where){
 const o=await page.evaluate(()=>({wide:document.documentElement.scrollWidth-innerWidth,out:[...document.querySelectorAll('main *,footer *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+.5||r.left<-.5)&&!e.closest('svg,.visually-hidden,math');}).map(e=>e.tagName+'.'+e.className).slice(0,5)}));
 check(`${where}: nothing overflows horizontally`,o.wide<=0&&!o.out.length,o);
}
async function shot(page,name){
 if(!shots)return;
 // Lazy pictures load as the reader reaches them.
 await page.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=innerHeight/2){scrollTo(0,y);await new Promise(r=>setTimeout(r,40));}scrollTo(0,0);});
 await page.waitForTimeout(200);await page.screenshot({path:`${shots}/${name}.png`,fullPage:true});
}

const player=page=>page.evaluate(()=>{const d=document.querySelector('.player'),v=d?.querySelector('video'),b=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round);};
 return {open:!!d?.open,hash:location.hash.slice(1),y:Math.round(scrollY),on:document.activeElement?.className+' '+(document.activeElement?.dataset.work||''),inside:!!d?.contains(document.activeElement),
  ...(d&&{title:d.querySelector('h2').textContent,number:d.querySelector('.number').textContent,film:b(d.querySelector('.film')),t:v.currentTime,paused:v.paused,ready:'ready' in v.dataset,can:[...d.querySelectorAll('.do>*')].filter(e=>e.checkVisibility({visibilityProperty:true})).map(e=>e.textContent)})};});
const opened=page=>page.waitForSelector('.player[open]',{timeout:15000});
const shut=async page=>{await page.waitForFunction(()=>!document.querySelector('.player[open]')&&!document.documentElement.classList.contains('locked'),null,{timeout:15000});await page.waitForTimeout(60);};
// At rest within reach of a step's end.
const rest=(page,{until,picture})=>page.waitForFunction(([u,p])=>{if(p){const l=document.querySelectorAll('.player .still');return l.length===1&&l[0].getAttribute('src')===p&&+getComputedStyle(l[0]).opacity===1;}const v=document.querySelector('.player video');return v.paused&&Math.abs(v.currentTime-Math.min(u,v.duration))<.3;},[until,picture],{timeout:40000}).then(()=>true,()=>false);

const parts={
 async layout(browser,size,name){
  const page=await open(browser,{size});await page.go();
  const g=await page.evaluate(()=>{const b=e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top+scrollY,w:r.width,h:r.height};};
   return {h1:[...document.querySelectorAll('h1')].map(h=>h.textContent),navs:document.querySelectorAll('nav').length,title:document.title,top:b(document.querySelector('#top')),
    scenes:[...document.querySelectorAll('.scene:not(.bare)')].map(s=>({id:s.id,box:b(s),film:b(s.querySelector('.film')),words:[...s.querySelectorAll('.words>*')].map(e=>{const r=document.createRange();r.selectNodeContents(e);return b(r);}),control:s.querySelector('.watch')&&b(s.querySelector('.watch')),ratio:s.querySelector('img').naturalWidth/s.querySelector('img').naturalHeight,huge:parseFloat(getComputedStyle(s.querySelector('h1,h2')).fontSize)})),
    rows:[...document.querySelectorAll('.row:not(.bare) .film')].map(e=>b(e).w/e.closest('.part').offsetWidth),
    small:[...document.querySelectorAll('nav a,.identity,.watch,.more,.links a,summary,.email a')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.textContent)};});
  const [w,h]=size,upright=w<=h;
  check(`${name} home: one h1, one navigation, its title`,g.h1.join()==='Navish Kumar'&&g.navs===1&&g.title===headline,g);
  check(`${name} the opening is one screen`,Math.abs(g.top.h-h)<=(upright?40:1),g.top.h);
  for(const s of g.scenes){
   check(`${name} ${s.id}: ${upright?'the words above the square film':'a screen high, the words left of the object'}, large`,upright
    ?s.film.w>=w*.7&&Math.abs(s.film.w/s.film.h-1)<.01&&s.words.every(t=>t.y+t.h<=s.film.y+s.film.h*.09)&&s.huge>=w*.09
    :Math.abs(s.box.h-Math.min(h,1000))<1&&Math.abs(s.film.w/s.film.h-16/9)<.01&&s.words.every(t=>t.x+t.w<=w*.441)&&s.huge>w*.045,s);
   check(`${name} ${s.id}: the picture has the format of its frame`,s.id!=='top'&&!s.ratio||Math.abs(s.ratio-s.film.w/s.film.h)<.02,s.ratio);
  }
  if(!upright)check(`${name} a paper's film takes 45% of the row`,g.rows.every(r=>Math.abs(r-.45)<.02),g.rows);
  check(`${name} every control is 44 px high`,!g.small.length,g.small);
  await noOverflow(page,name+' home');if(films.opening)await resting(page);await shot(page,'home-'+w);
  for(const h of ['read/natural-gradient','read/silent-memory','cv']){await page.go(h);await noOverflow(page,`${name} #${h}`);await shot(page,h.replace('/','-')+'-'+w);}
  await page.done(name+' layout');
 },
 // One experiment from its picture to its end: the picture stays, every step plays to its rest, every control works.
 async experiment(browser,size,name){
  if(!has)return;
  const page=await open(browser,{size}),id=four.map(f=>f.slug).find(id=>films[id]?.src)||filmed[0],{steps}=films[id],last=steps.length-1;
  await page.go();
  const at=page.locator(`#${id} .film`);await at.scrollIntoViewIfNeeded();await page.evaluate(()=>scrollBy(0,-60));
  await at.click({position:{x:size[0]*.6,y:120}});await opened(page);
  if(size[0]>size[1])check(`${name} the scene fills the screen and its film stays where the poster was`,await page.evaluate(id=>{const a=document.querySelector('#'+id+' .film').getBoundingClientRect(),b=document.querySelector('.player .film').getBoundingClientRect();return ['left','top','width'].every(k=>Math.abs(a[k]-b[k])<1.5);},id));
  let s=await player(page);
  check(`${name} #work/${id}: step 1 of ${steps.length}, focus inside, on the way from the poster`,s.hash==='work/'+id&&s.title===steps[0].title&&s.number===`01 of ${String(last+1).padStart(2,'0')}`&&s.inside&&s.can.join()==='Next',s);
  check(`${name} the film plays to the end of step 1 and rests`,await rest(page,steps[0])&&(await player(page)).ready,await player(page));
  if(shots)await page.screenshot({path:`${shots}/step-${size[0]}.png`});
  // On: the button, a click anywhere, space or the arrow, the wheel.
  const on=[()=>page.locator('[data-do=next]').click(),()=>page.mouse.click(size[0]*.7,size[1]*.45),()=>page.keyboard.press('ArrowRight'),async()=>{for(let i=0;i<6;i++){await page.mouse.wheel(0,40);}}];
  for(let k=1;k<=last;k++){
   await on[(k-1)%on.length]();await page.waitForTimeout(60);s=await player(page);
   check(`${name} way ${(k-1)%on.length+1} on leads to step ${k+1}, one step`,s.title===steps[k].title,s);
   check(`${name} step ${k+1} rests at its end`,await rest(page,steps[k]),await player(page));
  }
  s=await player(page);
  check(`${name} at the end: the next experiment, again, the details`,s.can.join()===(filmed.length>1?'Next experiment,':'')+'Again,Read the details'&&s.inside,s);
  check(`${name} the first of them is the filled button`,await page.evaluate(()=>[...document.querySelectorAll('.player .do>*')].filter(e=>e.checkVisibility({visibilityProperty:true})).map(e=>e.matches('.watch')).join())===(filmed.length>1?'true,false,false':'true,false'));
  await page.locator('[data-do=again]').click();await page.waitForTimeout(80);s=await player(page);
  check(`${name} Again starts at step 1, second 0`,s.title===steps[0].title&&s.t<steps[0].until&&s.inside,s);
  // Ahead of the film: the words go on at once, the film catches up.
  await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
  check(`${name} two steps at once end at the rest of the third`,await rest(page,steps[Math.min(2,last)]));
  await page.keyboard.press('ArrowLeft');await page.waitForTimeout(80);s=await player(page);const k=Math.min(2,last)-1;
  check(`${name} Back plays the step before from its start`,s.title===steps[k].title&&s.t<steps[k].until-.05,s);
  // Tab stays inside.
  let inside=true;for(let i=0;i<6;i++){await page.keyboard.press('Tab');inside=inside&&await page.evaluate(()=>document.activeElement===document.body||!!document.activeElement.closest('.player'));}
  check(`${name} Tab never reaches the page under the film`,inside);
  if(filmed.length>1){
   while((await player(page)).title!==steps[last].title)await page.keyboard.press('ArrowRight');
   await page.locator('[data-other]').click();const other=filmed[(filmed.indexOf(id)+1)%filmed.length];
   await page.waitForFunction(t=>document.querySelector('.player h2').textContent===t,films[other].steps[0].title);s=await player(page);
   check(`${name} the next experiment opens on the same screen`,s.open&&s.hash==='work/'+other&&s.title===films[other].steps[0].title,s);
   check(`${name} and plays its first step`,await rest(page,films[other].steps[0]));
   await page.locator('.close').click();await shut(page);s=await player(page);
   check(`${name} closing it leads to its own scene`,s.hash===''&&s.on==='watch '+other&&await page.evaluate(id=>{const r=document.getElementById(id).getBoundingClientRect();return r.top<innerHeight/2&&r.bottom>innerHeight/2;},other),s);
  }
  await page.done(name+' experiment');
  const calm=await open(browser,{size,reducedMotion:'reduce'});await calm.go('work/'+id);await opened(calm);
  const stood=await rest(calm,steps[0]);await calm.locator('[data-do=next]').click();
  check(`${name} reduced motion: each step shows its rest and nothing plays`,stood&&await rest(calm,steps[1])&&await calm.evaluate(()=>document.querySelector('.player video').played.length)===0);
  await calm.done(name+' reduced motion');
 },
 // An experiment in pictures: where its game cannot run, and where it has none.
 async pictures(browser,size,name){
  if(table)return;
  for(const id of slugs.filter(id=>films[id]&&!films[id].src)){
   const {steps}=films[id],page=await open(browser,{size,game:'real'});
   await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...o){return kind==='webgl2'?null:get.call(this,kind,...o);};});
   await page.go();const link=page.locator(`#${id} .watch`);await link.scrollIntoViewIfNeeded();await link.click();await opened(page);
   for(const [k,step] of steps.entries()){
    if(k)await page.keyboard.press('ArrowRight');const there=await rest(page,step);await page.waitForTimeout(500);const s=await player(page);
    check(`${name} pictures ${id}: step ${k+1} shows its picture and its words`,there&&s.title===step.title&&s.inside&&s.can[0]===(k<steps.length-1?'Next':'Next experiment'),s);
    if(shots)await page.screenshot({path:`${shots}/picture-${id}-${k+1}-${size[0]}.png`});
   }
   await page.keyboard.press('ArrowLeft');check(`${name} pictures ${id}: Back shows the one before`,await rest(page,steps.at(-2)));
   await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowRight');check(`${name} pictures ${id}: in haste the last one asked for stays`,await rest(page,steps.at(-1)));
   await page.locator('[data-do=again]').click();check(`${name} pictures ${id}: Again shows the first`,await rest(page,steps[0]));
   await page.keyboard.press('Escape');await shut(page);await page.done(`${name} pictures ${id}`);
   const calm=await open(browser,{size,reducedMotion:'reduce'});await calm.go();
   check(`${name} pictures ${id}: without a game its link says See`,/^See the experiment/.test(await calm.locator(`#${id} .watch`).textContent()));
   await calm.addInitScript(()=>{const a=Element.prototype.animate;Element.prototype.animate=function(...o){if(this.matches('.still'))window.faded=true;return a.apply(this,o);};});
   await calm.go('work/'+id);await opened(calm);const first=await rest(calm,steps[0]);await calm.locator('[data-do=next]').click();
   check(`${name} pictures ${id}: reduced motion, no fade`,first&&await rest(calm,steps[1])&&!await calm.evaluate(()=>window.faded));
   await calm.done(`${name} pictures ${id}, reduced motion`);
  }
 },
 // Every film opens from its scene or row, by address, and closes in each way.
 async closing(browser,size,name){
  if(!has)return;
  const page=await open(browser,{size}),ways=['Close','Escape','back'];
  for(const [i,id] of filmed.entries()){
   await page.go();const at=page.locator(`#${id} .watch`);await at.scrollIntoViewIfNeeded();const y0=(await player(page)).y;
   await at.click();await opened(page);const y=(await player(page)).y,way=ways[i%3];
   if(way==='Close')await page.locator('.close').click();else if(way==='Escape')await page.keyboard.press('Escape');else await page.goBack();
   await shut(page);const e=await player(page);
   check(`${name} ${way} closes ${id}, with focus on its control and the page in place`,e.hash===''&&e.y===y&&e.on==='watch '+id&&(byId[id].work||y===y0),{y0,y,...e});
   await page.go('work/'+id);await opened(page);const s=await player(page),title=await page.title();await page.keyboard.press('Escape');await shut(page);const r=await player(page);
   check(`${name} #work/${id} opens over its place and closes to it`,s.title===films[id].steps[0].title&&title.startsWith(byId[id].title)&&r.hash===id&&r.y===s.y&&r.on==='watch '+id,{title,...r});
  }
  const id=filmed[0];await page.go();await page.locator(`#${id} .watch`).click();await opened(page);const y=(await player(page)).y;
  while((await player(page)).can.includes('Next'))await page.keyboard.press('ArrowRight');
  await page.locator('[data-details]').click();await page.waitForSelector('.page');
  const read=await page.evaluate(()=>({hash:location.hash,steps:document.querySelectorAll('.steps li').length,open:!!document.querySelector('.player[open]'),locked:document.documentElement.className,focus:document.activeElement.tagName,y:scrollY}));
  check(`${name} “Read the details” shows the text with the steps`,read.hash==='#read/'+id&&read.steps===films[id].steps.length&&!read.open&&!read.locked&&read.focus==='H1'&&read.y===0,read);
  await page.goBack();await page.waitForSelector('#top');await page.waitForTimeout(200);const b=await player(page);
  check(`${name} the browser's Back returns to home where it was`,Math.abs(b.y-y)<2&&!b.open,{y,...b});
  await page.goForward();await page.waitForSelector('.page');await page.locator('.back a').click();await page.waitForSelector('#top');await page.waitForTimeout(200);
  const e=await player(page);check(`${name} the text's Back leads to the scene`,e.hash===id&&e.on==='watch '+id&&await landed(page,id),e);
  await page.done(name+' closing');
 },
 // White paper, the film once, its poster; or the poster at once.
 async opening(browser,size,name){
  if(!films.opening)return;
  const page=await open(browser,{size});
  await page.addInitScript(()=>{window.seen=[];const look=()=>{const i=document.querySelector('#top img'),v=document.querySelector('#top video');if(i){const s=(i.checkVisibility({visibilityProperty:true})?'poster':'paper')+(v&&'ready' in v.dataset?'+film':'');if(s!==seen.at(-1))seen.push(s);}requestAnimationFrame(look);};look();});
  await page.go();const words=await page.locator('#top h1').isVisible();await resting(page);const seen=await page.evaluate(()=>window.seen.join());
  check(`${name} the opening: paper, the film once, the poster, never the poster first`,words&&/^paper,paper\+film,(poster\+film,)?poster$/.test(seen),seen);
  for(const f of four){
   await page.evaluate(()=>scrollTo(0,0));const link=page.locator(`#top a[href="#${f.slug}"]`),frame=await page.locator('#top .film').boundingBox(),b=await link.boundingBox();
   await link.hover();await page.waitForTimeout(600);
   const l=await link.evaluate(e=>({name:e.getAttribute('aria-label'),seen:getComputedStyle(e,'::before').opacity}));
   check(`${name} the object of ${f.slug}: a link inside the picture, named, with its label`,b.x>=frame.x&&b.x+b.width<=frame.x+frame.width+1&&b.width>=44&&b.height>=44&&l.name.endsWith(f.title)&&+l.seen===1,{b,l});
   await link.click();await page.waitForTimeout(1200);
   check(`${name} and it leads to the scene, without opening the film`,await landed(page,f.slug)&&page.url().endsWith('#'+f.slug)&&!(await player(page)).open&&(await player(page)).on.endsWith(f.slug));
  }
  await page.goBack();await page.go('read/majority');await page.locator('.identity').click();await page.waitForSelector('#top');
  check(`${name} back on home the poster stands at once`,await poster(page)&&await page.locator('#top video').count()===0);
  await page.done(name+' opening');
  const slow=await open(browser,{size});await slow.route('**/opening*.mp4',()=>{});await slow.goto(base);await slow.waitForTimeout(800);
  const before=await poster(slow);await slow.waitForTimeout(2600);
  check(`${name} a film that is late leaves the poster after 2.5 s`,!before&&await poster(slow));await slow.done(name+' slow');
  const calm=await open(browser,{size,reducedMotion:'reduce'});await calm.goto(base);
  check(`${name} reduced motion: the poster from the start, no film`,await poster(calm)&&await calm.locator('#top video').count()===0);await calm.done(name+' opening, reduced motion');
 },
 // A game in place of a film, with the stand-in of fake_game.mjs.
 async game(browser,size,name){
  if(!films[played])return;
  const [w,h]=size,film=films[played].steps,phone=w<700,tap=phone?{hasTouch:true}:{};
  const state=page=>page.evaluate(()=>{const d=document.querySelector('.player'),s=d.querySelector('.stage'),b=e=>{const r=e?.getBoundingClientRect();return r&&[r.left,r.top,r.width,r.height].map(Math.round);};
   return {open:d.open,title:d.querySelector('h2').textContent,line:d.querySelector('.sentence').textContent,stage:b(s),film:b(d.querySelector('.film')),stages:document.querySelectorAll('.stage').length,canvases:document.querySelectorAll('canvas').length,
    shown:s&&+getComputedStyle(s).opacity,poster:+getComputedStyle(d.querySelector('.film')).opacity,inStage:!!s?.contains(document.activeElement),at:document.activeElement.textContent,played:d.querySelector('video').played.length,selected:getSelection().toString(),fake:window.fake&&{...fake,host:0},
    can:[...d.querySelectorAll('button,.do a')].filter(e=>e.checkVisibility({visibilityProperty:true})).map(e=>e.getAttribute('aria-label')||e.textContent).join()};});
  const playing=page=>page.waitForFunction(()=>{const s=document.querySelector('.playing .stage'),f=document.querySelector('.player .film');return s&&+getComputedStyle(s).opacity===1&&+getComputedStyle(f).opacity===0;},null,{timeout:15000});
  const page=await open(browser,{size,game:true,...tap}),asked=[];page.on('request',r=>/play\.mjs/.test(r.url())&&asked.push(r.url()));
  await page.go();const early=asked.length;
  const at=page.locator(`#${played} .watch`);await at.scrollIntoViewIfNeeded();await at.click();
  await page.waitForFunction(()=>window.fake?.opened&&document.querySelector('.player .stage canvas'));let s=await state(page);
  check(`${name} game: not loaded with the page; the poster stands until it is ready`,early===0&&asked.length===1&&s.shown===0&&s.poster===1,{early,asked,s});
  await playing(page);s=await state(page);
  check(`${name} game: its words, its canvas, no steps and no film`,s.title==='Take the square.'&&s.line==='Put it where you like.'&&s.can==='Sound,Close'&&s.played===0&&s.canvases===1&&s.inStage&&s.fake.reduced===false&&s.fake.quiet===false,s);
  check(`${name} game: the stage is ${phone?'the square of the film':'the whole scene'}`,phone?s.stage.join()===s.film.join():s.stage.join()===[0,0,w,h].join(),s);
  if(shots)await page.screenshot({path:`${shots}/game-${w}.png`});
  // A drag right across the words is the game's: no step, no selection.
  const [x0,y0,sw,sh]=s.stage;await page.mouse.move(x0+sw*.8,y0+sh*.4);await page.mouse.down();await page.mouse.move(x0+sw*.2,y0+sh*.55,{steps:5});await page.mouse.up();
  await page.waitForTimeout(60);s=await state(page);
  check(`${name} game: a drag is the game's, say changes the words`,s.title==='Now somewhere else.'&&s.line==='It never lies the same way twice.'&&s.fake.moves>4&&!s.selected&&s.can==='Sound,Close',s);
  await page.mouse.wheel(0,200);await page.locator('.sound').click();
  check(`${name} game: the sound control turns it on, the wheel does nothing`,await page.locator('.sound').getAttribute('aria-pressed')==='true'&&(await state(page)).fake.sound.join()==='true'&&(await state(page)).title==='Now somewhere else.');
  if(phone)await page.touchscreen.tap(x0+sw*.6,y0+sh*.5);else await page.mouse.click(w*.75,h*.5);
  await page.waitForTimeout(600);s=await state(page);
  check(`${name} game: done shows the ending and the ways on`,s.title==='It was only a square.'&&s.line===''&&s.can===(filmed.length>1?'Next experiment,':'')+'Play again,Read the details,Sound,Close',s);
  if(shots)await page.screenshot({path:`${shots}/game-done-${w}.png`});
  await page.locator('[data-do=replay]').click();await playing(page);s=await state(page);
  check(`${name} game: Play again is a new game on a new stage`,s.fake.opened===2&&s.fake.disposed===1&&s.stages===1&&s.canvases===1&&s.title==='Take the square.'&&s.can==='Sound,Close'&&s.inStage&&s.fake.quiet===true,s);
  // The keys are the game's in the stage; Escape is the page's.
  for(const k of ['ArrowRight','ArrowLeft',' ','Enter'])await page.keyboard.press(k);s=await state(page);
  check(`${name} game: arrows, space and Enter reach the game alone`,s.fake.keys.join()==='ArrowRight,ArrowLeft, ,Enter'&&s.title==='Now somewhere else.',s);
  await page.keyboard.press('Escape');await shut(page);
  const after=await page.evaluate(()=>{const had=fake.moves;dispatchEvent(new PointerEvent('pointermove',{clientX:5,clientY:5}));fake.host.say('Too late.','');return {still:fake.moves===had,title:document.querySelector('.player h2').textContent,stages:document.querySelectorAll('.stage,canvas').length,...fake,host:0};});
  check(`${name} game: Escape disposes; nothing is left behind`,after.still&&after.disposed===2&&!after.stages&&after.title!=='Too late.'&&(await player(page)).on==='watch '+played,after);
  await at.click();await playing(page);await page.goBack();await shut(page);
  check(`${name} game: Back disposes`,(await page.evaluate(()=>fake.disposed))===3&&await page.locator('canvas').count()===0);
  if(filmed.length>1){
   await at.click();await playing(page);await page.keyboard.press('Enter');await page.keyboard.press('Enter');await page.locator('[data-other]').click();
   const other=filmed[(filmed.indexOf(played)+1)%filmed.length];await page.waitForFunction(t=>document.querySelector('.player h2').textContent===t,films[other].steps[0].title);s=await state(page);
   check(`${name} game: the next project disposes and plays its film`,s.fake.disposed===4&&!s.stages&&s.poster===1&&await rest(page,films[other].steps[0]),s);
  }
  await page.done(name+' game');
  // Words of one to four lines, at every screen: they never move the stage or lie on its object, and the ending fits under it.
  if(phone){
   const page=await open(browser,{size,game:true});await page.go('work/'+played);await playing(page);
   for(const [w,h] of [[360,640],[390,664],[390,844],[430,932],[844,390],[820,1180],[1024,768],[1920,1080]]){
    await page.setViewportSize({width:w,height:h});const seen=[];
    for(const [title,line,end] of [['Four of ten.',''],['Now you may move them.','Press the cloth to step through twenty whole seconds.'],['Three of them vote. Each is right six times in ten.','How often will their vote be right?'],['Here is a title that takes all of the four lines it may.','And one line.'],['You never made one of them any better.','',true]])
     seen.push(await page.evaluate(([title,line,end])=>{end?fake.host.done(title):fake.host.say(title,line);const b=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round);},r=document.createRange();r.selectNodeContents(document.querySelector('.player .words'));
      return {stage:b(document.querySelector('.stage')),words:b(r),controls:end?b(document.querySelector('.player .do')):null};},[title,line,end]));
    const upright=w<=h,object=w/2-Math.min(w,h*16/9)*.03,s0=seen[0].stage;
    check(`${w}x${h} game: the words stay clear of the stage, which stays`,seen.every(s=>s.stage.join()===s0.join()&&(upright?s.words[3]<=s0[1]&&s.words[1]>=50:s.words[2]<=object&&s.words[1]>=0)&&(!s.controls||(upright?s.controls[1]>=s0[3]:s.controls[1]>=s.words[3])&&s.controls[3]<=h)),seen);
    if(shots)await page.screenshot({path:`${shots}/room-${w}x${h}.png`});
   }
   await page.done(name+' game, every screen');
  }
  // What fails gives the film.
  const broken={'its file is missing':[r=>r.abort()],'its file is broken':[r=>r.fulfill({contentType:type.mjs,body:'throw Error("x")'})],
   'it is never ready':[r=>r.fulfill({contentType:type.mjs,body:fake.replace('setTimeout(()=>{draw();ok();},400)','0')})],
   'WebGL2 is missing':[true,()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...o){return kind==='webgl2'?null:get.call(this,kind,...o);};}]};
  for(const [why,[game,init]] of Object.entries(broken)){
   const page=await open(browser,{size,game});if(init)await page.addInitScript(init);await page.go('work/'+played);await opened(page);
   const plays=await rest(page,film[0]),s=await state(page);await page.keyboard.press('ArrowRight');
   check(`${name} game: the film plays where ${why}`,plays&&!s.stages&&s.title===film[0].title&&s.can==='Next,Close'&&s.poster===1&&await rest(page,film[1]),s);
   await page.context().close();
  }
  const calm=await open(browser,{size,game:true,reducedMotion:'reduce'});await calm.go('work/'+played);await playing(calm);
  check(`${name} game: it knows of reduced motion`,(await state(calm)).fake.reduced===true);await calm.done(name+' game, reduced motion');
 },
 // The real bundle: each game opens, draws, says nothing in the console and goes.
 async play(browser,size,name){
  if(table)return;
  for(const id of games){
   const page=await open(browser,{size,game:'real'}),asked=[];page.on('request',r=>{const f=/\/table\/(play.*|portrait\.gray)$/.exec(new URL(r.url()).pathname);if(f)asked.push(f[1]);});
   await page.go();const early=asked.length,link=page.locator(`#${id} .watch`),can=await page.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl2');c?.getExtension('WEBGL_lose_context')?.loseContext();return !!c;});
   check(`${name} play ${id}: nothing of it comes with the page, its link says Play`,!early&&/^Play the experiment/.test(await link.textContent()),asked);
   await link.focus();for(let i=0;i<60&&new Set(asked).size<(films[id].src?4:5);i++)await page.waitForTimeout(250);const before=[...new Set(asked)];
   await link.press('Enter');await opened(page);
   if(!can){
    console.log(`NOTE ${name} play ${id}: no WebGL2 in this browser, so the game was NOT checked, only its film`);
    check(`${name} play ${id}: without WebGL2 its film or its pictures show`,await rest(page,films[id].steps[0]));
   }else{
    const on=await page.waitForFunction(()=>{const f=document.querySelector('.player .film');return document.querySelector('.playing .stage canvas')&&+getComputedStyle(f).opacity===0;},null,{timeout:20000}).then(()=>true,()=>false);
    check(`${name} play ${id}: the game opens`,on);
    if(on){
     const picture=(await page.locator('.stage canvas').screenshot()).toString('base64');
     const drawn=await page.evaluate(async data=>{const b=await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob()),c=new OffscreenCanvas(b.width,b.height).getContext('2d');c.drawImage(b,0,0);const d=c.getImageData(0,0,b.width,b.height).data;let n=0,all=0;for(let i=0;i<d.length;i+=68){all++;if(Math.min(d[i],d[i+1],d[i+2])<200)n++;}return n/all;},picture);
     check(`${name} play ${id}: its canvas is not blank`,drawn>.01,drawn);
     check(`${name} play ${id}: all it needs was loaded when its link had the focus`,[...new Set(asked)].every(f=>before.includes(f)),{before,asked});
     if(shots)await page.screenshot({path:`${shots}/play-${id}-${size[0]}.png`});
    }
    await page.keyboard.press('Escape');await shut(page);
    check(`${name} play ${id}: Escape disposes`,await page.locator('.stage,canvas').count()===0);
   }
   await page.done(`${name} play ${id}`);
  }
 },
 async addresses(browser,size,name){
  const page=await open(browser,{size});
  for(const [old,now] of moved){await page.go(old);check(`${name} #${old} still opens, at #${now}`,page.url().endsWith('#'+now)&&await landed(page,now),page.url());}
  for(const f of four){await page.go('chapter/'+f.slug);check(`${name} #chapter/${f.slug} opens its film or its text`,page.url().endsWith(films[f.slug]?'#work/'+f.slug:'#read/'+f.slug)&&await page.locator(films[f.slug]?'.player[open]':'.page').count()===1);}
  for(const from of ['','read/gain-graphs'])for(const id of ['research','papers','applied','background','contact']){
   await page.go(from);await page.locator(`nav a[href="#${id}"]`).click();await page.waitForSelector('#top');await page.waitForTimeout(150);
   check(`${name} ${id} in the navigation${from?' of a page':''} lands`,await landed(page,id));
  }
  await page.go('read/gain-graphs');await page.locator('.identity').click();await page.waitForSelector('#top');await page.waitForTimeout(150);
  check(`${name} the name goes home, to the top`,await page.evaluate(()=>scrollY)===0);
  for(const h of ['work/nothing','read/nothing','read/safepin']){await page.go(h);check(`${name} #${h} says it is not there`,/couldn’t find/.test(await page.locator('h1').textContent())&&await page.locator('h1').count()===1);}
  await page.done(name+' addresses');
 },
 async texts(browser,size,name){
  const page=await open(browser,{size});
  for(const id of slugs){
   const w=byId[id];await page.go('read/'+id);await page.waitForSelector('.page');
   const f=await page.evaluate(()=>({h1:[...document.querySelectorAll('h1')].map(h=>h.textContent).join(),focus:document.activeElement.tagName,current:document.querySelector('[aria-current]')?.textContent,doc:document.title,og:document.querySelector('meta[property="og:title"]').content,desc:document.querySelector('meta[name=description]').content,ld:document.getElementById('route-data')?.textContent,still:[...document.querySelectorAll('.page>.film img')].map(i=>i.naturalWidth>0),ground:getComputedStyle(document.body).backgroundColor,
    levels:[...document.querySelectorAll('h1,h2,h3')].map(h=>+h.tagName[1]),wide:[...document.querySelectorAll('.formula math')].filter(m=>m.scrollWidth>m.clientWidth+1).length}));
   check(`${name} #read/${id}: its title, its film's first frame, white ground, formulas that fit, one h1 with the focus`,f.h1===w.title&&f.focus==='H1'&&f.still.join()===(films[id]?'true':'')&&f.ground==='rgb(255, 255, 255)'&&!f.wide&&f.levels[0]===1&&f.current===(w.work?'Research':'Papers'),f);
   check(`${name} #read/${id}: its own metadata`,f.doc===`${w.title} · Navish Kumar`&&f.og===f.doc&&f.desc.length>40&&(!!w.work||JSON.parse(f.ld)['@type']==='ScholarlyArticle'),f);
   await noOverflow(page,`${name} #read/${id}`);
  }
  // The paper figures compute.
  const out=()=>page.locator('.demo output').textContent();
  await page.go('read/natural-gradient');let was=await out();await page.locator('.demo input').fill('60');
  check(`${name} natural gradient: moving the step changes the KL`,await out()!==was&&/Step 60: KL = /.test(await out()));
  await page.go('read/gain-graphs');await page.locator('.demo input').fill('0');
  check(`${name} gain graphs: closing the loop takes the smallest eigenvalue to zero`,/smallest eigenvalue 0\.000$/.test(await out()));
  await page.go('read/spectral-bounds');was=await out();await page.locator('[data-edge="5"]').focus();await page.keyboard.press('Enter');
  check(`${name} spectral bounds: an edge flips by keyboard, balances the graph and keeps focus`,/ε = 1$/.test(was)&&/ε = 0$/.test(await out())&&await page.evaluate(()=>document.activeElement.dataset.edge)==='5');
  await page.go('cv');
  const c=await page.evaluate(()=>({h1:document.querySelector('h1').textContent,refs:document.querySelectorAll('.cv-refs li').length,title:document.title,current:document.querySelector('[aria-current]').textContent,print:!document.querySelector('[data-print-page]').hidden}));
  check(`${name} #cv: the publications, its title, Background marked`,c.h1==='Navish Kumar'&&c.refs===papers.length&&c.title==='CV · Navish Kumar'&&c.current==='Background'&&c.print,c);
  await page.emulateMedia({media:'print'});
  check(`${name} printed, the CV hides the masthead and the footer`,await page.evaluate(()=>['.masthead','footer','.cv-print'].every(s=>getComputedStyle(document.querySelector(s)).display==='none')));
  if(shots&&size[0]===1440)await page.pdf({path:`${shots}/cv.pdf`,format:'A4',printBackground:true});
  await page.done(name+' texts');
 },
 async reading(browser,size,name){
  const page=await open(browser,{size,permissions:['clipboard-read','clipboard-write']});await page.go();if(films.opening)await resting(page);
  const stops=[],objects=films.opening?four.map(()=>''):[];
  for(let i=0;i<10+objects.length;i++){await page.keyboard.press('Tab');stops.push(await page.evaluate(()=>{const e=document.activeElement,s=getComputedStyle(e);return {text:e.textContent.replace(/:.*/,''),ring:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0,at:[...document.querySelectorAll('*')].indexOf(e)};}));}
  check(`${name} Tab: skip link, sections, the objects, then one stop for each work`,stops.map(s=>s.text).join('|')===['Skip to content','Research','Papers','Applied','Background','Contact',...objects,...four.map(f=>films[f.slug]?`${films[f.slug].src?'Watch':'See'} the experiment`:'Read the details')].join('|'),stops.map(s=>s.text));
  check(`${name} focus is visible and follows the document`,stops.every((s,i)=>s.ring&&(!i||s.at>stops[i-1].at)));
  await page.go();await page.keyboard.press('Tab');await page.keyboard.press('Enter');
  check(`${name} the skip link passes the opening`,await page.evaluate(()=>document.activeElement.textContent)===four[0].title);
  for(const w of papers){
   await page.locator(`#papers [data-cite="${w.id}"] summary`).click();await page.waitForTimeout(120);
   check(`${name} Cite copies the BibTeX entry of ${w.id} and says so`,await page.evaluate(()=>navigator.clipboard.readText())===bibtex(w)&&await page.locator('[role=status]').textContent()===`BibTeX for ${w.title} copied.`);
  }
  await page.done(name+' reading');
  const bare=await open(browser,{size});await bare.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));await bare.go('papers');
  const d=bare.locator('.cite').first();await d.locator('summary').click();await bare.waitForTimeout(120);
  check(`${name} without a clipboard, Cite shows the entry selected`,await d.evaluate(e=>e.open&&getSelection().toString()===e.querySelector('pre').textContent));
  await bare.done(name+' without a clipboard');
 },
 async without(browser,size,name){
  // No films: the words stand alone, and a work's address gives its text.
  const page=await open(browser,{size,plain:true});await page.go();
  check(`${name} without films no picture, no hole and no promise of one`,await page.evaluate(()=>!document.querySelector('main :is(img,.film,.watch)')&&[...document.querySelectorAll('#research .scene')].every(e=>e.offsetHeight-e.querySelector('.words').offsetHeight<=250)));
  await noOverflow(page,name+' without films');await shot(page,'words-'+size[0]);
  const at=page.locator('#natural-gradient .more');await at.scrollIntoViewIfNeeded();const y=await page.evaluate(()=>scrollY);await at.click();await page.waitForSelector('.page');
  check(`${name} without films the control gives the text`,page.url().endsWith('#read/natural-gradient')&&await page.locator('.steps').count()===0);
  await page.goBack();await page.waitForSelector('#top');await page.waitForTimeout(150);
  check(`${name} and Back returns to the same place`,Math.abs(await page.evaluate(()=>scrollY)-y)<2);
  await page.go('work/majority');await page.waitForSelector('.page');check(`${name} a work's address without films gives the text`,page.url().endsWith('#read/majority'));
  await page.done(name+' without films');
  // No JavaScript: everything reads, and the control leads to the text at the end of the page.
  const plain=await open(browser,{size,javaScriptEnabled:false});await plain.goto(base,{waitUntil:'load'});
  const seen=await plain.evaluate(()=>['#top h1','#research h2','#papers h3','#papers .cite','#applied h3','#background h3','#contact a','noscript .page'].map(s=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).length));
  check(`${name} without JavaScript every section reads`,seen.join()===[1,4,5,5,2,3,5,0].join(),seen);
  if(has)check(`${name} without JavaScript the posters stand`,await plain.locator('.scene .film img').evaluateAll(l=>l.filter(e=>e.checkVisibility({visibilityProperty:true})).length)===Object.keys(films).filter(id=>id==='opening'||byId[id].work).length);
  await plain.locator('#majority :is(.watch,.more)').click();
  check(`${name} without JavaScript the control leads to the text`,await plain.evaluate(()=>{const e=document.getElementById('read/majority');return e.checkVisibility()&&Math.abs(e.getBoundingClientRect().top)<innerHeight;}));
  await noOverflow(plain,name+' without JavaScript');await plain.done(name+' without JavaScript');
 }
};
const some=arg('only',null)?.split(','),width=arg('size',null),only=(part,size)=>(!some||some.includes(part))&&(!width||+width===size[0]);
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),jobs=[];
for(const size of [[1440,900],[820,1180],[390,844]])for(const [part,run] of Object.entries(parts))if((size[0]!==820||part==='layout')&&only(part,size))
 jobs.push(()=>run(browser,size,size.join('x')).catch(e=>check(`${size.join('x')} ${part} ran to its end`,false,e.message)));
await Promise.all(Array.from({length:6},async()=>{while(jobs.length)await jobs.shift()();}));
await browser.close();
if(!has)console.log('No films yet: only the page of words was checked.');
console.log(failures?`${failures} check(s) failed`:'All checks passed');
process.exit(failures?1:0);
