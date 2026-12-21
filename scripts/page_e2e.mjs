// End-to-end check of the main page and its research routes in a real browser.
// Usage: node scripts/page_e2e.mjs [--url http://127.0.0.1:8765/] [--shots /tmp/review]
// Needs a static server at --url (npm run serve) and Playwright with Chromium.
// The opening runs on software WebGL2; a second browser without WebGL checks its SVG sky.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {beats,statement,headline} from '../modules/fieldnotes.mjs';
import {chapters,embargo} from '../modules/chapters.mjs';
// The opening's own score: the landing, the end and one hold per sentence (the last is the statement).
import {stops,end,rest} from '../hero/score.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const base=arg('url','http://127.0.0.1:8765/').replace(/\/?$/,'/'),shots=arg('shots',null);
const research=['replay','forgetting','influence','adaptation','time'];
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
// The lines in the order the opening shows them: the statement at the landing, the seven sentences, the statement again.
const lines=[statement,...beats];
const order=[0,...beats.map((_,i)=>i+1),0].join();
const question=stops[beats.length-1];
let failures=0;
function check(name,ok,detail=''){console.log(`${ok?'PASS':'FAIL'} ${name}${ok||!detail?'':' — '+detail}`);if(!ok)failures++;}

// Any request that fails, any page error and any console error is a failure.
function watch(page){
 const problems=[];
 page.on('pageerror',e=>problems.push('pageerror: '+e.message));
 page.on('response',r=>{if(r.status()>=400)problems.push(`HTTP ${r.status()} ${r.url()}`);});
 page.on('requestfailed',r=>problems.push(`failed ${r.failure()?.errorText} ${r.url()}`));
 page.on('console',m=>{if(m.type()==='error')problems.push('console: '+m.text());});
 return problems;
}
// Counts animation frames, WebGL draws (and draws on a canvas no longer in the page), every change to the
// opening's SVG (the drawing, and the sky without WebGL), and each time the opening is mounted or disposed.
function probe(){
 const p=window.__probe={contexts:[],stray:0,draws:0,frames:0,svg:0,mounts:0,disposals:0},shown=new WeakSet();
 new MutationObserver(list=>{for(const m of list){
  for(const n of m.addedNodes)if(n.classList?.contains('ns-field'))p.mounts++;
  for(const n of m.removedNodes)if(n.classList?.contains('ns-field'))p.disposals++;
  const el=m.target.nodeType===1?m.target:m.target.parentElement;
  if(el?.closest?.('.ns-field svg'))p.svg++;
 }}).observe(document,{subtree:true,childList:true,attributes:true,characterData:true});
 const get=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,...rest){const c=get.call(this,type,...rest);if(c&&!p.contexts.some(x=>x.canvas===this))p.contexts.push({type,canvas:this});return c;};
 const raf=window.requestAnimationFrame;window.requestAnimationFrame=function(f){p.frames++;return raf.call(window,f);};
 for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext])for(const m of ['drawArrays','drawElements'])if(C?.prototype[m]){const o=C.prototype[m];C.prototype[m]=function(...a){p.draws++;const c=this.canvas;if(c?.isConnected)shown.add(c);else if(shown.has(c))p.stray++;return o.apply(this,a);};}
}
const counters=page=>page.evaluate(()=>{const {frames,draws,stray,svg,mounts,disposals}=window.__probe;return {frames,draws,stray,svg,mounts,disposals};});
const quiet=async(page,ms=1200)=>{const a=await counters(page);await page.waitForTimeout(ms);const b=await counters(page);return {frames:b.frames-a.frames,draws:b.draws-a.draws,svg:b.svg-a.svg};};
// hero/README.md: the film is at time t when the page is scrolled to the section's offset plus
// (section height − stage height) · (t − rest) / (end − rest).
const offset=(page,t)=>page.evaluate(([t,rest,end])=>{
 const s=document.querySelector('#opening'),stage=s.querySelector('.ns-stage');
 return Math.round(s.getBoundingClientRect().top+scrollY+(s.offsetHeight-stage.offsetHeight)*(t-rest)/(end-rest));
},[t,rest,end]);
const at=async(page,t)=>{
 const y=await offset(page,t);
 await page.evaluate(async y=>{
  const heard=Math.abs(scrollY-y)>.5&&new Promise(r=>addEventListener('scroll',r,{once:true}));
  scrollTo({top:y,behavior:'instant'});await heard;
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 },y);
};
// What a reader sees of each line: its opacity, or nothing when hidden.
const shown=page=>page.locator('#opening :is(h1,[data-beat])').evaluateAll(els=>els.map(e=>{const s=getComputedStyle(e);return s.display==='none'||s.visibility==='hidden'?0:+s.opacity;}));
const settle=page=>page.evaluate(()=>new Promise(done=>{let y=scrollY,still=0;const t=setInterval(()=>{still=scrollY===y?still+1:0;y=scrollY;if(still>=5){clearInterval(t);done();}},100);}));
const ink=page=>page.evaluate(()=>document.querySelector('#opening .ns-field > svg:last-child')?.innerHTML||'');
const button=(page,name)=>page.locator('#opening .ns-controls').getByRole('button',{name,exact:true});
// Scroll the whole opening in small steps: each line appears in turn, never two at once.
async function sentences(page,size,label){
 const seen=[];let crowded=0;
 for(let i=0;i<=170;i++){
  await at(page,rest+(end-rest)*i/170);
  const o=await shown(page);
  if(o.filter(x=>x>.02).length>1)crowded++;
  const full=o.findIndex(x=>x>.98);if(full>=0&&seen.at(-1)!==full)seen.push(full);
 }
 check(`${size} ${label}: scrolling shows the statement, the seven sentences in order, then the statement`,seen.join()===order,seen.join());
 check(`${size} ${label}: never two lines at once`,!crowded,crowded+' frames with two');
}
const overflow=page=>page.evaluate(()=>{
 const clipped=el=>{for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(/hidden|clip|auto|scroll/.test(getComputedStyle(p).overflowX))return true;}return false;};
 const out=[...document.body.querySelectorAll('*')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+.5||r.left<-.5)&&!clipped(el)&&!el.closest('.visually-hidden,.skip-link');}).map(el=>el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:''));
 return {wide:document.documentElement.scrollWidth>innerWidth,out:out.slice(0,5)};
});
async function noOverflow(page,where){const o=await overflow(page);check(`${where}: nothing overflows horizontally`,!o.wide&&!o.out.length,JSON.stringify(o));}
async function home(page,hash=''){await page.goto(base+hash,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);}
async function shot(page,name){if(shots)await page.screenshot({path:`${shots}/${name}.jpg`,type:'jpeg',quality:82});}
const top=(page,sel)=>page.locator(sel).evaluate(el=>Math.round(el.getBoundingClientRect().top));
const visible=(page,sel)=>page.locator(sel).evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&r.bottom>0&&r.top<innerHeight;}));

const browser=await chromium.launch({args:GL});
const noGL=await chromium.launch({args:['--disable-gpu','--disable-webgl','--disable-webgl2']});
if(shots)mkdirSync(shots,{recursive:true});
for(const [width,height] of [[1440,900],[390,844]]){
 const size=`${width}x${height}`;
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
 await context.addInitScript(probe);
 const page=await context.newPage(),problems=watch(page);
 const images=[];page.on('request',r=>{if(/\.webp/.test(r.url()))images.push(r.url().split('/').pop());});
 await home(page);

 // The landing, before any scroll.
 check(`${size} the opening is live, its sky drawn with WebGL2`,await page.locator('#opening').getAttribute('data-hero-state')==='live'&&await page.evaluate(()=>window.__probe.contexts.filter(c=>c.canvas.isConnected).map(c=>c.type).join())==='webgl2');
 check(`${size} one plate picture downloads`,images.length===1&&images[0]===(width>height?'hill.webp':'hill-phone.webp'),images.join());
 const landing=await visible(page,'#opening :is([data-name],nav a,h1)');
 check(`${size} the landing shows the name, the three links and the statement`,landing.length===5&&landing.every(Boolean),JSON.stringify(landing));
 check(`${size} the landing offers the scroll cue, Auto-play and Skip`,(await visible(page,'#opening .ns-controls button:not([hidden])')).filter(Boolean).length>=3&&await button(page,'Scroll to start').isVisible()&&await button(page,'Auto-play').isVisible()&&await button(page,'Skip').isVisible());
 check(`${size} the statement is the only line at the landing`,(await shown(page)).join()===[1,0,0,0,0,0,0,0].join(),(await shown(page)).join());
 check(`${size} the page has one name, one navigation and one h1`,await page.locator('nav').count()===1&&await page.locator('.site-header').count()===0&&await page.locator('h1').count()===1&&(await page.locator('h1').textContent())===statement);
 check(`${size} the opening's text is the page's: the statement and seven sentences in order`,JSON.stringify(await page.locator('#opening :is(h1,[data-beat])').allTextContents())===JSON.stringify(lines));
 check(`${size} the home page loads no stylesheet that only deep routes use`,await page.locator('link[href*="worlds.css"],link[href*="narrative.css"]').count()===0);
 await shot(page,`home-landing-${width}`);
 await noOverflow(page,`${size} landing`);
 // At rest nothing runs.
 const rest0=await quiet(page);
 check(`${size} at rest the opening schedules no frames and draws nothing`,!rest0.frames&&!rest0.draws&&!rest0.svg,JSON.stringify(rest0));

 await sentences(page,size,'opening');
 for(const [i,t] of [[1,stops[1]],[4,stops[4]],[6,question]]){
  await at(page,t);await page.waitForTimeout(450);
  await shot(page,`home-film-${i+1}-${width}`);
  await noOverflow(page,`${size} film at sentence ${i+1}`);
 }
 // Settled at a hold, the film is at rest.
 const held=await quiet(page);
 check(`${size} at a hold the opening schedules no frames and draws nothing`,!held.frames&&!held.draws&&!held.svg,JSON.stringify(held));
 // The hand-off: the film's end, the opening leaving and Research arriving.
 await page.evaluate(()=>{const s=document.querySelector('#opening');scrollTo({top:s.offsetTop+s.offsetHeight-innerHeight*.55,behavior:'instant'});});
 await page.waitForTimeout(500);
 check(`${size} at the hand-off the statement closes the opening above Research`,(await shown(page))[0]===1&&(await visible(page,'#research-title'))[0],(await shown(page)).join());
 await shot(page,`home-handoff-${width}`);
 // Off screen: nothing.
 await page.evaluate(()=>document.querySelector('#about').scrollIntoView({behavior:'instant'}));
 await page.waitForTimeout(300);
 const away=await quiet(page);
 check(`${size} with the opening off screen nothing schedules frames or draws`,!away.frames&&!away.draws&&!away.svg,JSON.stringify(away));

 // Auto-play runs the film forward and Pause stops it; Skip goes to the statement.
 await home(page);
 await button(page,'Auto-play').click();
 await page.waitForTimeout(1600);
 const playing=await page.evaluate(()=>scrollY);
 check(`${size} Auto-play runs the film`,playing>0&&await button(page,'Pause').isVisible(),String(playing));
 await button(page,'Pause').click();
 const paused=await page.evaluate(()=>scrollY);await page.waitForTimeout(600);
 check(`${size} Pause stops it where it is`,await page.evaluate(()=>scrollY)===paused&&await button(page,'Auto-play').isVisible());
 await button(page,'Skip').click();await page.waitForTimeout(300);
 check(`${size} Skip lands on the statement at the film's end`,Math.abs(await page.evaluate(()=>scrollY)-await offset(page,end))<=1&&(await shown(page)).join()===[1,0,0,0,0,0,0,0].join()&&await button(page,'Replay').isVisible(),(await shown(page)).join());

 // The progress dashes: one Tab stop, Left and Right move between sentences.
 await home(page);
 await at(page,stops[2]);await settle(page);
 await button(page,'Auto-play').focus();
 const tabs=[];
 for(let i=0;i<4;i++){await page.keyboard.press('Tab');tabs.push(await page.evaluate(()=>document.activeElement.closest('.ns-dashes')?'dash':document.activeElement.textContent.trim()||document.activeElement.getAttribute('aria-label')));}
 check(`${size} the dashes are one Tab stop`,tabs.filter(x=>x==='dash').length===1,tabs.join(' | '));
 // Tabbing past the dashes reaches a link below the opening and scrolls there: come back.
 await at(page,stops[2]);await settle(page);
 const dash=page.locator('.ns-dashes button[tabindex="0"]');
 check(`${size} the current sentence's dash takes the Tab stop`,await dash.count()===1&&await dash.getAttribute('aria-current')==='step'&&await dash.getAttribute('aria-label')===['Examples','Pattern','New learning','Kept examples','Release','Chart','Choose','Statement'][2]);
 await dash.focus();
 await page.keyboard.press('ArrowRight');await page.waitForTimeout(250);
 const right=await page.evaluate(()=>({label:document.activeElement.getAttribute('aria-label'),y:scrollY}));
 check(`${size} Right moves to the next sentence and its dash`,right.label==='Kept examples'&&Math.abs(right.y-await offset(page,stops[3]))<=1&&(await shown(page))[4]===1,JSON.stringify(right));
 await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');await page.waitForTimeout(250);
 check(`${size} Left goes back`,await page.evaluate(()=>document.activeElement.getAttribute('aria-label'))==='Pattern'&&(await shown(page))[2]===1);

 // The question: three kept stars, moved by keyboard and by drag, and the line follows.
 await at(page,question);await settle(page);
 const handles=page.locator('#opening .ns-drag button');
 check(`${size} three kept stars at the question`,await page.locator('#opening .ns-drag:not([hidden])').count()===1&&await handles.count()===3&&(await shown(page))[7]===1);
 await page.evaluate(()=>document.activeElement?.blur());
 await shot(page,`home-question-${width}`);
 const first=handles.first(),v0=await first.getAttribute('aria-valuenow'),line0=await ink(page);
 await first.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.waitForTimeout(100);
 const v1=await first.getAttribute('aria-valuenow'),line1=await ink(page);
 check(`${size} the arrow keys move a kept star and the line changes`,v1!==v0&&line1!==line0,`${v0} → ${v1}`);
 await page.keyboard.press('Home');await page.waitForTimeout(80);
 check(`${size} Home moves it to the first available star`,await first.getAttribute('aria-valuenow')==='1');
 const second=handles.nth(1),box=await second.boundingBox(),d0=await second.getAttribute('aria-valuenow'),l0=await ink(page);
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
 for(let k=1;k<=8;k++)await page.mouse.move(box.x+box.width/2-k*9,box.y+box.height/2-k*5);
 await page.mouse.up();await page.waitForTimeout(100);
 const d1=await second.getAttribute('aria-valuenow');
 check(`${size} dragging a kept star moves it to another star and the line changes`,d1!==d0&&await ink(page)!==l0,`${d0} → ${d1}`);
 check(`${size} the drag leaves the page where it was`,Math.abs(await page.evaluate(()=>scrollY)-await offset(page,question))<=1);
 await noOverflow(page,`${size} question`);

 // In-page links from the opening's own header.
 for(const [name,id] of [['Research','research'],['Papers','papers'],['About','about']]){
  await home(page);
  await page.locator('#opening nav').getByRole('link',{name,exact:true}).click();
  await page.waitForTimeout(200);
  const y=await top(page,'#'+id),last=await page.evaluate(()=>Math.abs(scrollY+innerHeight-document.documentElement.scrollHeight)<2);
  check(`${size} ${name} in the opening lands on its section (top ${y}px)`,(y>=0&&y<120||last&&y<height)&&page.url().endsWith('#'+id));
  if(id!=='research')await shot(page,`home-${id}-${width}`);
  else{await page.evaluate(()=>scrollBy(0,-24));await shot(page,`home-research-${width}`);}
  await noOverflow(page,`${size} #${id}`);
 }
 await page.locator('#opening [data-name]').click();await page.waitForTimeout(200);
 check(`${size} the name returns to the landing`,await page.evaluate(()=>scrollY)===0&&(await shown(page))[0]===1);

 // An in-page link followed while the opening's module is still on its way: it still mounts once,
 // and the page ends at the anchor the reader asked for.
 for(const id of ['research','papers']){
  let release,asked;const held=new Promise(r=>release=r),requested=new Promise(r=>asked=r);
  await page.route('**/hero/hero.mjs*',async r=>{asked();await held;await r.continue();});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await requested;
  await page.evaluate(i=>{location.hash='#'+i;},id);
  await page.waitForTimeout(100);
  release();
  await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState);
  await page.unroute('**/hero/hero.mjs*');
  await page.waitForTimeout(300);
  const film=await page.locator('#opening').getAttribute('data-hero-state'),y=await top(page,'#'+id),fields=await page.locator('.ns-field').count();
  check(`${size} #${id} followed while the opening loads: ${film}, one sky, lands at top ${y}px`,film==='live'&&fields===1&&y>=0&&y<120);
 }

 // #research and #chapter/<slug> land on Research without error; an unknown chapter too.
 for(const hash of ['#research',...chapters.map(c=>'#chapter/'+c.slug),'#chapter/none']){
  await home(page,hash);
  const y=await top(page,'#research');
  check(`${size} ${hash} lands on Research`,y>=0&&y<120&&await page.title()===headline,`${y}`);
 }
 check(`${size} Research lists the four current questions as plain text, the review line once`,
  JSON.stringify(await page.locator('#research .questions.current li').allTextContents())===JSON.stringify(chapters.map(c=>c.question))&&
  await page.locator('#research a,#research button').count()===0&&
  await page.locator('main').evaluate((m,e)=>m.textContent.split(e).length===2,embargo));
 await page.evaluate(()=>document.querySelector('#papers').scrollIntoView({behavior:'instant'}));
 await page.evaluate(()=>{location.hash='#chapter/majority';});await page.waitForTimeout(250);
 check(`${size} #chapter/<slug> also lands from within the page`,Math.abs(await top(page,'#research'))<120);

 // Keyboard: the skip link passes the opening; Tab visits the opening's header and controls in order.
 await home(page);
 await page.keyboard.press('Tab');
 check(`${size} first Tab reaches the skip link`,await page.evaluate(()=>document.activeElement.classList.contains('skip-link')));
 await page.keyboard.press('Enter');
 check(`${size} the skip link moves focus past the opening, to Research`,await page.evaluate(()=>document.activeElement.id==='research-title'));
 await home(page);
 const tabOrder=[];
 for(let i=0;i<10;i++){
  await page.keyboard.press('Tab');
  tabOrder.push(await page.evaluate(()=>{const el=document.activeElement,s=getComputedStyle(el);return {text:(el.textContent||'').trim().slice(0,40),visible:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0&&el.matches(':focus-visible'),index:[...document.querySelectorAll('*')].indexOf(el)};}));
 }
 check(`${size} focus is visible on every stop`,tabOrder.every(o=>o.visible),JSON.stringify(tabOrder.filter(o=>!o.visible)));
 check(`${size} focus follows document order`,tabOrder.every((o,i)=>!i||o.index>tabOrder[i-1].index),tabOrder.map(o=>o.text).join(' | '));
 check(`${size} Tab order: skip link, name, Research, Papers, About, Auto-play, Skip, Scroll to start`,tabOrder.slice(0,8).map(o=>o.text).join('|')==='Skip to content|Navish Kumar|Research|Papers|About|Auto-play|Skip|Scroll to start',tabOrder.slice(0,8).map(o=>o.text).join('|'));

 // The older routes, each with the site masthead; Back returns to the list, the opening mounted once more.
 for(const id of research){
  await home(page,'#earlier');
  const link=page.locator(`#earlier a[href="#project/${id}"]`),q=(await link.textContent()).trim();
  await link.scrollIntoViewIfNeeded();
  const before=await page.evaluate(()=>scrollY),mounted=await counters(page);
  await link.click();
  await page.waitForFunction(i=>location.hash==='#project/'+i&&document.querySelector('.project h1'),id);
  check(`${size} ${id} opens its own page, its question focused`,(await page.locator('.project h1').textContent()).trim()===q&&await page.evaluate(()=>document.activeElement?.tagName==='H1'));
  check(`${size} #project/${id} has the masthead`,await page.locator('.site-header .identity').isVisible()&&await page.locator('nav').count()===1);
  if(id==='replay'){
   const gone=await counters(page);
   check(`${size} leaving home disposes the opening`,gone.disposals-mounted.disposals===1&&await page.locator('.ns-field,.ns-stage').count()===0,JSON.stringify(gone));
   const after=await quiet(page,800);
   check(`${size} nothing the opening owned keeps running once left`,!after.frames&&!after.draws&&!after.svg&&(await counters(page)).stray===0,JSON.stringify(after));
   await page.getByRole('button',{name:'Before update'}).click();
   await page.waitForTimeout(500);
   check(`${size} comparison switch changes state`,await page.locator('.example').getAttribute('data-state')==='0');
   if(width>height)await shot(page,`route-project-${width}`);
  }
  await noOverflow(page,`${size} #project/${id}`);
  await page.goBack();
  await page.waitForFunction(()=>location.hash==='#earlier'&&document.querySelector('#opening')?.dataset.heroState==='live');
  await page.waitForTimeout(200);
  const after=await page.evaluate(()=>scrollY),back=await counters(page);
  check(`${size} Back from ${id} returns to the list, on the link`,Math.abs(after-before)<4&&await page.evaluate(i=>document.activeElement?.getAttribute('href')==='#project/'+i,id),`scroll ${before} → ${after}`);
  check(`${size} Back from ${id} mounts the opening once, without the masthead`,back.mounts-mounted.mounts===1&&back.mounts-back.disposals===1&&await page.locator('.site-header').count()===0,JSON.stringify(back));
 }
 await at(page,stops[1]);await at(page,stops[4]);
 const one=await page.evaluate(()=>({stages:document.querySelectorAll('.ns-stage').length,canvases:document.querySelectorAll('canvas').length,stray:window.__probe.stray}));
 check(`${size} after five round trips one stage and one canvas remain, and nothing draws off the page`,one.stages===1&&one.canvases===1&&one.stray===0,JSON.stringify(one));
 // Arriving fresh, with no list position to return to.
 await page.goto(base+'#project/time',{waitUntil:'networkidle'});
 await page.evaluate(()=>sessionStorage.removeItem('origin'));await page.reload({waitUntil:'networkidle'});
 check(`${size} a deep route opened directly has the masthead`,await page.locator('.site-header').count()===1);
 await page.locator('.project [data-back]').click();
 await page.waitForFunction(()=>document.querySelector('#earlier'));
 await page.waitForTimeout(200);
 check(`${size} the page's own back link lands on the earlier questions`,Math.abs(await top(page,'#earlier'))<120&&await page.locator('.site-header').count()===0);

 await page.goto(base+'#work/natural-gradient',{waitUntil:'networkidle'});
 await page.waitForSelector('#demo-root[data-state]');
 check(`${size} the TMLR explanation still opens, with the masthead`,(await page.locator('.work-page h1').count())===1&&await page.locator('.site-header').count()===1);
 await noOverflow(page,`${size} #work/natural-gradient`);
 await page.goto(base+'#timeline',{waitUntil:'networkidle'});
 check(`${size} the archive still opens, styled, with the masthead`,await page.locator('.journey-row').count()===10&&await page.locator('.site-header').count()===1&&await page.evaluate(()=>['worlds.css','narrative.css'].every(f=>[...document.styleSheets].some(s=>s.href?.includes(f)&&s.cssRules.length))));
 await noOverflow(page,`${size} #timeline`);
 await page.goto(base+'#papers',{waitUntil:'networkidle'});await page.waitForTimeout(300);
 check(`${size} #papers opened directly lands on Papers without the masthead`,Math.abs(await top(page,'#papers'))<120&&await page.locator('.site-header').count()===0);
 check(`${size} no page errors, console errors or failed requests`,!problems.length,problems.join('; '));
 await context.close();

 // Reduced motion and missing WebGL: a still per sentence, every stop and the choice still work, nothing moves on its own.
 for(const [label,engine,options] of [['reduced motion',browser,{reducedMotion:'reduce'}],['without WebGL',noGL,{}]]){
  const ctx=await engine.newContext({viewport:{width,height},deviceScaleFactor:1,...options});
  await ctx.addInitScript(probe);
  const still=await ctx.newPage(),stillProblems=watch(still);
  await home(still);
  if(label==='without WebGL'){
   check(`${size} this browser really has no WebGL`,await still.evaluate(()=>!document.createElement('canvas').getContext('webgl2')&&!document.createElement('canvas').getContext('webgl')));
   check(`${size} without WebGL the sky is SVG`,await still.locator('#opening .ns-field canvas[hidden]').count()===1&&await still.locator('#opening .ns-field > svg').count()===2);
  }
  const pictures=new Set();
  for(const [i,t] of [rest,...stops].entries()){
   await at(still,t);await still.waitForTimeout(120);
   const o=await shown(still),want=i===stops.length?0:i;
   check(`${size} ${label}: stop ${i} shows its line alone`,o[want]===1&&o.filter(x=>x>0).length===1,o.join());
   pictures.add(await ink(still));
  }
  check(`${size} ${label}: the drawing differs across the stops`,pictures.size>=6,String(pictures.size));
  await sentences(still,size,label);
  await at(still,question);await settle(still);
  const h=still.locator('#opening .ns-drag button').first(),before=await ink(still);
  await h.focus();await still.keyboard.press('ArrowRight');await still.waitForTimeout(80);
  check(`${size} ${label}: a kept star moves by keyboard and the line changes`,await ink(still)!==before);
  await at(still,stops[2]);await settle(still);
  const idle=await quiet(still);
  check(`${size} ${label}: nothing animates while the reader is still`,!idle.frames&&!idle.draws&&!idle.svg,JSON.stringify(idle));
  if(options.reducedMotion)check(`${size} reduced motion is honoured`,await still.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
  await shot(still,`still-${label.replace(/ /g,'-')}-${width}`);
  await noOverflow(still,`${size} ${label}`);
  check(`${size} ${label}: no errors or failed requests`,!stillProblems.length,stillProblems.join('; '));
  await ctx.close();
 }

 // Without JavaScript the page reads: name, navigation, statement and the sentences as text.
 const plain=await browser.newContext({viewport:{width,height},javaScriptEnabled:false});
 const bare=await plain.newPage();
 await bare.goto(base,{waitUntil:'load'});
 const head=await visible(bare,'#opening :is([data-name],nav a,h1)');
 check(`${size} without JavaScript the landing shows the name, navigation and statement`,head.length===5&&head.every(Boolean),JSON.stringify(head));
 const said=await bare.locator('#opening [data-beat]').evaluateAll(els=>els.map(e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})));
 check(`${size} without JavaScript the sentences read as text under the landing (the question needs the film)`,said.join()===[true,true,true,true,true,true,false].join(),said.join());
 await bare.evaluate(()=>document.querySelector('#opening [data-beat]').scrollIntoView());
 await shot(bare,`nojs-sentences-${width}`);
 check(`${size} without JavaScript the earlier questions are links and the current ones text`,await bare.locator('#earlier .questions a[href^="#project/"]').count()===5&&await bare.locator('#research .current li').count()===4);
 await noOverflow(bare,`${size} without JavaScript`);
 await plain.close();
}
await browser.close();await noGL.close();
console.log(failures?`${failures} check(s) failed`:'All checks passed');
process.exit(failures?1:0);
