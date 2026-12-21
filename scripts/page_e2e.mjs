// End-to-end check of the main page and its research routes in a real browser.
// Usage: node scripts/page_e2e.mjs [--url http://127.0.0.1:8765/] [--shots /tmp/review]
// Needs a static server at --url (npm run serve) and Playwright with Chromium.
// The film runs on software WebGL2; a second browser without WebGL checks the stills.
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync} from 'node:fs';
import {beats} from '../modules/fieldnotes.mjs';
import {chapters,embargo} from '../modules/chapters.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const base=arg('url','http://127.0.0.1:8765/').replace(/\/?$/,'/'),shots=arg('shots',null);
const research=['replay','forgetting','influence','adaptation','time'];
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const ends=[4.5,10.9,13.7,16.9,20.7,24];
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
// Records which canvases get which context, and every draw on a canvas no longer in the page.
function probe(){
 const p=window.__probe={contexts:[],stray:0,draws:0,frames:0},shown=new WeakSet();
 const get=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,...rest){const c=get.call(this,type,...rest);if(c&&!p.contexts.some(x=>x.canvas===this))p.contexts.push({type,canvas:this});return c;};
 const raf=window.requestAnimationFrame;window.requestAnimationFrame=function(f){p.frames++;return raf.call(window,f);};
 for(const C of [window.WebGL2RenderingContext,window.CanvasRenderingContext2D])for(const m of ['drawArrays','drawElements','fillRect','stroke'])if(C?.prototype[m]){const o=C.prototype[m];C.prototype[m]=function(...a){p.draws++;const c=this.canvas;if(c?.isConnected)shown.add(c);else if(shown.has(c))p.stray++;return o.apply(this,a);};}
}
// The film's clock follows the scroll: put the opening at film time t and let it draw.
const at=(page,t)=>page.evaluate(async t=>{
 const s=document.querySelector('#opening'),stage=s.querySelector('.at-stage'),top=s.getBoundingClientRect().top+scrollY;
 const y=Math.round(top+Math.max(0,Math.min(1,(t-.84)/(24-.84)))*(s.offsetHeight-stage.clientHeight));
 const heard=Math.abs(scrollY-y)>.5&&new Promise(r=>addEventListener('scroll',r,{once:true}));
 scrollTo({top:y,behavior:'instant'});await heard;
 // Three frames: under reduced motion the page's .01ms transitions start one frame late.
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
},t);
const opacities=page=>page.locator('#opening [data-beat]').evaluateAll(els=>els.map(e=>+getComputedStyle(e).opacity));
const stage=page=>page.screenshot({type:'png'});
const filmContext=page=>page.evaluate(()=>window.__probe.contexts.filter(c=>c.canvas.isConnected&&c.canvas.closest('#opening')).map(c=>c.type).join());
// Scroll the whole opening in small steps: each sentence appears in turn, never two at once.
async function sentences(page,size,label){
 const seen=[];let crowded=0;
 for(let i=0;i<=150;i++){
  await at(page,.84+(24-.84)*i/150);
  const o=await opacities(page);
  if(o.filter(x=>x>.02).length>1)crowded++;
  const full=o.findIndex(x=>x>.98);if(full>=0&&seen.at(-1)!==full)seen.push(full);
 }
 check(`${size} ${label}: scrolling shows the six sentences in turn`,seen.join()==='0,1,2,3,4,5',seen.join());
 check(`${size} ${label}: never two sentences at once`,!crowded,crowded+' frames with two');
}
const overflow=page=>page.evaluate(()=>{
 const clipped=el=>{for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(/hidden|clip|auto|scroll/.test(getComputedStyle(p).overflowX))return true;}return false;};
 const out=[...document.body.querySelectorAll('*')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+.5||r.left<-.5)&&!clipped(el)&&!el.closest('.visually-hidden,.skip-link');}).map(el=>el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:''));
 return {wide:document.documentElement.scrollWidth>innerWidth,out:out.slice(0,5)};
});
async function noOverflow(page,where){const o=await overflow(page);check(`${where}: nothing overflows horizontally`,!o.wide&&!o.out.length,JSON.stringify(o));}
async function home(page,hash=''){await page.goto(base+hash,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState);await page.evaluate(()=>document.fonts.ready);}
async function shot(page,name){if(shots)await page.screenshot({path:`${shots}/${name}.jpg`,type:'jpeg',quality:82});}

// Chapters. A published chapter mounts its own module; an unpublished one is listed but not linked,
// and its route shows the question alone. Before the real chapters land, a stand-in module
// (scripts/fixtures/chapter-double.mjs) is served for one unpublished chapter, published for this check only.
async function chapterChecks(width,height){
 const size=`${width}x${height}`,pending=chapters.find(c=>!c.published);
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
 await context.addInitScript(probe);
 if(pending){
  const list=readFileSync(new URL('../modules/chapters.mjs',import.meta.url),'utf8').replace(`slug:'${pending.slug}',question:'${pending.question.replace(/'/g,"\\'")}',published:false`,m=>m.replace('published:false','published:true'));
  await context.route('**/modules/chapters.mjs*',r=>r.fulfill({contentType:'text/javascript',body:list}));
  // The page is built ahead of time, so its list is published the same way.
  const door=`<li><a href="#chapter/${pending.slug}" data-chapter="${pending.slug}">${pending.question}</a></li>`;
  await context.route(url=>url.pathname==='/'||url.pathname.endsWith('/index.html'),async r=>{const res=await r.fetch();r.fulfill({response:res,body:(await res.text()).replace(/<li><span class="pending">.*?<\/span><\/span><\/li>/,door)});});
  await context.route(`**/chapters/${pending.slug}/chapter.mjs`,r=>r.fulfill({contentType:'text/javascript',body:readFileSync(new URL('./fixtures/chapter-double.mjs',import.meta.url),'utf8')}));
 }
 const page=await context.newPage(),problems=watch(page);
 const state=()=>page.evaluate(()=>document.querySelector('[data-chapter]')?.dataset.chapterState||'');
 const counters=()=>page.evaluate(()=>({...window.__probe,contexts:undefined,double:{...window.__chapterDouble}}));
 const live=chapters.filter(c=>c.published||c===pending);
 await home(page,'#research');await page.waitForTimeout(100);
 check(`${size} Research lists the four questions in order`,JSON.stringify(await page.locator('#research .chapters li').evaluateAll(els=>els.map(e=>e.firstElementChild.firstChild.textContent.trim())))===JSON.stringify(chapters.map(c=>c.question)));
 check(`${size} only published chapters are linked`,await page.locator('#research .chapters a').count()===live.length);
 for(const c of live){
  await home(page,'#research');await page.waitForTimeout(100);
  const link=page.locator(`#research a[href="#chapter/${c.slug}"]`);
  await link.scrollIntoViewIfNeeded();
  const before=await page.evaluate(()=>scrollY);
  await link.click();
  await page.waitForFunction(()=>['live','failed'].includes(document.querySelector('[data-chapter]')?.dataset.chapterState),null,{timeout:20000});
  const label=`${size} chapter ${c.slug}${c===pending?' (stand-in)':''}`;
  check(`${label} mounts`,await state()==='live',await state());
  check(`${label} has one h1, the question`,await page.locator('h1').count()===1&&(await page.locator('h1').textContent()).trim()===c.question);
  check(`${label} names the page after its question`,await page.title()===`${c.question} — Navish Kumar`);
  check(`${label} ends with the review line`,(await page.locator('.chapter-end .chapter-note').textContent()).trim()===embargo);
  check(`${label} starts at the top`,await page.evaluate(()=>scrollY)===0);
  await shot(page,`chapter-${c.slug}-${width}`);
  await noOverflow(page,label);
  // Leave for a page that draws nothing: the chapter is disposed, and nothing it owned keeps running.
  await page.evaluate(()=>{location.hash='#project/replay';});
  await page.waitForSelector('.project h1');await page.waitForTimeout(200);
  const a=await counters();await page.waitForTimeout(700);const b=await counters();
  check(`${label} stops drawing once left`,b.frames===a.frames&&b.draws===a.draws&&b.stray===0,JSON.stringify({a,b}));
  if(c===pending)check(`${label} is disposed once on leaving`,b.double.mounts===1&&b.double.disposals===1,JSON.stringify(b.double));
  // Returning remounts it, once.
  await page.goBack();
  await page.waitForFunction(()=>document.querySelector('[data-chapter]')?.dataset.chapterState==='live');
  check(`${label} remounts on return`,await page.locator('[data-chapter] canvas').count()<=1&&(c!==pending||(await counters()).double.mounts===2));
  await page.locator('.chapter-page [data-back]').click();
  await page.waitForFunction(()=>location.hash==='#research'&&document.querySelector('#opening'));
  await page.waitForTimeout(150);
  const after=await page.evaluate(()=>scrollY);
  check(`${label} back returns to the list and its link`,Math.abs(after-before)<4&&await page.evaluate(s=>document.activeElement?.getAttribute('href')==='#chapter/'+s,c.slug),`scroll ${before} → ${after}`);
  const end=await counters();
  check(`${label} leaves nothing drawing off the page`,end.stray===0&&(c!==pending||end.double.disposals===2),JSON.stringify(end));
 }
 for(const c of chapters.filter(c=>!live.includes(c))){
  await page.goto(base+'#chapter/'+c.slug,{waitUntil:'networkidle'});
  check(`${size} unpublished ${c.slug} shows its question alone`,(await page.locator('h1').textContent()).trim()===c.question&&await page.locator('[data-chapter-state]').count()===0&&await page.evaluate(()=>document.activeElement?.tagName==='H1'));
 }
 await page.goto(base+'#chapter/none',{waitUntil:'networkidle'});
 check(`${size} an unknown chapter says so`,(await page.locator('h1').textContent()).includes('couldn’t find that chapter')&&await page.title()==='Not found — Navish Kumar');
 check(`${size} chapters: no page errors, console errors or failed requests`,!problems.length,problems.join('; '));
 await context.close();
}

const browser=await chromium.launch({args:GL});
const noGL=await chromium.launch({args:['--disable-gpu','--disable-webgl','--disable-webgl2']});
if(shots)mkdirSync(shots,{recursive:true});
for(const [width,height] of [[1440,900],[390,844]]){
 const size=`${width}x${height}`;
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
 await context.addInitScript(probe);
 const page=await context.newPage(),problems=watch(page);
 await home(page);
 check(`${size} the home page loads no stylesheet that only deep routes use`,await page.locator('link[href*="worlds.css"],link[href*="narrative.css"]').count()===0);
 const state=await page.locator('#opening').getAttribute('data-hero-state');
 check(`${size} the film is live`,state==='live',state);
 check(`${size} the film draws with WebGL2`,await filmContext(page)==='webgl2',await filmContext(page));
 check(`${size} six sentences in order`,JSON.stringify(await page.locator('#opening [data-beat]').allTextContents())===JSON.stringify(beats));
 check(`${size} one h1`,await page.locator('h1').count()===1);
 await shot(page,`top-${width}`);
 await noOverflow(page,`${size} home`);
 await sentences(page,size,'film');
 await noOverflow(page,`${size} home after the film`);

 await home(page);
 await page.getByRole('button',{name:'Skip',exact:true}).click();
 await page.waitForTimeout(300);
 check(`${size} Skip lands on the closing sentence`,(await opacities(page)).join()==='0,0,0,0,0,1',(await opacities(page)).join());
 await shot(page,`skip-${width}`);

 // The interaction beat: from the film's own controls the kept pins are one key away, and the arrows move one.
 await home(page);
 await at(page,ends[4]);
 // A scroll that lands just short of a beat's end makes the film glide on to it (after 240 ms).
 // Where it lands depends on when the first scroll cut the greeting short, so wait until the page is still.
 await page.evaluate(()=>new Promise(done=>{let y=scrollY,still=0;const t=setInterval(()=>{still=scrollY===y?still+1:0;y=scrollY;if(still>=6){clearInterval(t);done();}},100);}));
 const y=await page.evaluate(()=>scrollY);
 await page.getByRole('button',{name:'Play',exact:true}).focus();
 let pin=null;
 for(const key of ['Shift+Tab','Shift+Tab','Shift+Tab']){await page.keyboard.press(key);pin=await page.evaluate(()=>document.activeElement.closest('.at-hit')?document.activeElement.getAttribute('aria-label'):null);if(pin)break;}
 check(`${size} the kept pins are keyboard reachable at the interaction beat`,!!pin&&await page.evaluate(()=>scrollY)===y,`${pin} at scroll ${await page.evaluate(()=>scrollY)} (was ${y})`);
 const pins=await page.locator('.at-hit button:not([hidden])').count();
 check(`${size} three kept pins at the interaction beat`,pins===3,String(pins));
 if(pin){
  const where=()=>page.evaluate(()=>document.activeElement.style.left+','+document.activeElement.style.top);
  const before=await where(),picture=await stage(page);
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(100);
  const after=await where(),moved=await stage(page);
  check(`${size} arrow keys move the pin`,before!==after,`${before} → ${after}`);
  check(`${size} the thread follows the pin`,!picture.equals(moved));
  await shot(page,`pins-${width}`);
 }

 for(const [name,id] of [['Research','research'],['Papers','papers']]){
  await home(page);
  await page.locator('.site-header nav').getByRole('link',{name,exact:true}).click();
  await page.waitForTimeout(150);
  const top=await page.locator('#'+id).evaluate(el=>el.getBoundingClientRect().top);
  check(`${size} nav ${name} lands on its section (top ${Math.round(top)}px)`,top>=0&&top<120&&page.url().endsWith('#'+id));
  await shot(page,`${id}-${width}`);
 }

 await home(page);
 await page.keyboard.press('Tab');
 check(`${size} first Tab reaches the skip link`,await page.evaluate(()=>document.activeElement.classList.contains('skip-link')));
 await page.keyboard.press('Enter');
 check(`${size} skip link moves focus past the opening`,await page.evaluate(()=>document.activeElement.id==='research'));
 await home(page);
 const order=[];
 for(let i=0;i<16;i++){
  await page.keyboard.press('Tab');
  order.push(await page.evaluate(()=>{const el=document.activeElement,s=getComputedStyle(el);return {text:(el.textContent||'').trim().slice(0,40),visible:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0&&el.matches(':focus-visible'),index:[...document.querySelectorAll('*')].indexOf(el)};}));
 }
 check(`${size} focus is visible on every stop`,order.every(o=>o.visible),JSON.stringify(order.filter(o=>!o.visible)));
 check(`${size} focus follows document order`,order.every((o,i)=>!i||o.index>order[i-1].index),order.map(o=>o.text).join(' | '));
 const stops=order.map(o=>o.text);
 check(`${size} Tab order: skip link, name, Research, Papers, Email`,stops.slice(0,5).join('|')==='Skip to content|Navish Kumar|Research|Papers|Email',stops.slice(0,5).join('|'));

 for(const id of research){
  await home(page,'#research');
  await page.waitForTimeout(100);
  const link=page.locator(`#research a[href="#project/${id}"]`),question=(await link.textContent()).trim();
  await link.scrollIntoViewIfNeeded();
  const before=await page.evaluate(()=>scrollY);
  await link.click();
  await page.waitForFunction(i=>location.hash==='#project/'+i&&document.querySelector('.project h1'),id);
  check(`${size} ${id} opens its own page`,(await page.locator('.project h1').textContent()).trim()===question);
  check(`${size} ${id} page puts focus on its question`,await page.evaluate(()=>document.activeElement?.tagName==='H1'));
  if(id==='replay'){
   await page.getByRole('button',{name:'Before update'}).click();
   await page.waitForTimeout(500);
   check(`${size} comparison switch changes state`,await page.locator('.example').getAttribute('data-state')==='0');
   await shot(page,`project-${width}`);
  }
  await noOverflow(page,`${size} #project/${id}`);
  await page.goBack();
  await page.waitForFunction(()=>location.hash==='#research'&&document.querySelector('#opening'));
  await page.waitForTimeout(150);
  const after=await page.evaluate(()=>scrollY);
  check(`${size} Back from ${id} returns to the list`,Math.abs(after-before)<4&&await page.evaluate(i=>document.activeElement?.getAttribute('href')==='#project/'+i,id),`scroll ${before} → ${after}`);
 }
 // After five round trips there is still exactly one stage, one canvas and one live context; nothing draws off the page.
 await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState==='live');
 await at(page,8);await at(page,15);await at(page,19);
 const mounts=await page.evaluate(()=>({stages:document.querySelectorAll('.at-stage').length,canvases:document.querySelectorAll('canvas').length,stray:window.__probe.stray}));
 check(`${size} after Back exactly one stage remains, and nothing draws off the page`,mounts.stages===1&&mounts.canvases===1&&mounts.stray===0,JSON.stringify(mounts));
 // Arriving fresh, with no list position to return to.
 await page.goto(base+'#project/time',{waitUntil:'networkidle'});
 await page.evaluate(()=>sessionStorage.removeItem('origin'));await page.reload({waitUntil:'networkidle'});
 await page.locator('.project [data-back]').click();
 await page.waitForFunction(()=>document.querySelector('#research'));
 await page.waitForTimeout(150);
 check(`${size} the page's own back link lands on Research`,Math.abs(await page.locator('#research').evaluate(el=>el.getBoundingClientRect().top))<120);

 await page.goto(base+'#work/natural-gradient',{waitUntil:'networkidle'});
 await page.waitForSelector('#demo-root[data-state]');
 check(`${size} the TMLR explanation still opens`,(await page.locator('.work-page h1').count())===1);
 await noOverflow(page,`${size} #work/natural-gradient`);
 await page.goto(base+'#timeline',{waitUntil:'networkidle'});
 check(`${size} the archive still opens, styled`,await page.locator('.journey-row').count()===10&&await page.evaluate(()=>['worlds.css','narrative.css'].every(f=>[...document.styleSheets].some(s=>s.href?.includes(f)&&s.cssRules.length))));
 await noOverflow(page,`${size} #timeline`);
 check(`${size} no page errors, console errors or failed requests`,!problems.length,problems.join('; '));
 await context.close();
 await chapterChecks(width,height);

 // Reduced motion and missing WebGL both show the six stills, one per sentence, and nothing moves on its own.
 for(const [label,engine,options] of [['reduced motion',browser,{reducedMotion:'reduce'}],['without WebGL',noGL,{}]]){
  const ctx=await engine.newContext({viewport:{width,height},deviceScaleFactor:1,...options});
  await ctx.addInitScript(probe);
  const still=await ctx.newPage(),stillProblems=watch(still);
  await home(still);
  if(label==='without WebGL')check(`${size} this browser really has no WebGL`,await still.evaluate(()=>!document.createElement('canvas').getContext('webgl2')&&!document.createElement('canvas').getContext('webgl')));
  check(`${size} ${label}: the stills are drawn in 2D`,await filmContext(still)==='2d',await filmContext(still));
  const pictures=new Set();
  for(const t of ends.map(s=>s-.4)){await at(still,t);await still.waitForTimeout(150);pictures.add((await stage(still)).toString('base64'));}
  check(`${size} ${label}: six different stills`,pictures.size===6,String(pictures.size));
  await sentences(still,size,label);
  await at(still,ends[2]-.4);await still.waitForTimeout(300);
  const idle=await still.evaluate(async()=>{const p=window.__probe,f=p.frames,d=p.draws;await new Promise(r=>setTimeout(r,1200));return {frames:p.frames-f,draws:p.draws-d,long:document.getAnimations().filter(a=>Number(a.effect?.getComputedTiming().duration)>20).length};});
  check(`${size} ${label}: nothing animates while the reader is still`,!idle.frames&&!idle.draws&&!idle.long,JSON.stringify(idle));
  if(options.reducedMotion){
   const motion=await still.evaluate(()=>({query:matchMedia('(prefers-reduced-motion: reduce)').matches,transition:getComputedStyle(document.querySelector('#opening [data-beat]:last-of-type')).transitionDuration}));
   check(`${size} reduced motion is honoured`,motion.query&&parseFloat(motion.transition)<.01,JSON.stringify(motion));
  }
  await shot(still,`still-${label.replace(/ /g,'-')}-${width}`);
  await noOverflow(still,`${size} ${label}`);
  check(`${size} ${label}: no errors or failed requests`,!stillProblems.length,stillProblems.join('; '));
  await ctx.close();
 }

 const plain=await browser.newContext({viewport:{width,height},javaScriptEnabled:false});
 const bare=await plain.newPage();
 await bare.goto(base,{waitUntil:'load'});
 const bareShown=await bare.locator('#opening [data-beat]').evaluateAll(els=>els.map(el=>el.checkVisibility({opacityProperty:true})));
 check(`${size} without JavaScript the statement stands alone`,JSON.stringify(bareShown)===JSON.stringify([false,false,false,false,false,true]));
 check(`${size} without JavaScript the questions are links`,await bare.locator('#research .questions a[href^="#project/"]').count()===5);
 check(`${size} without JavaScript the chapter questions read as a list`,JSON.stringify((await bare.locator('#research .chapters li').allTextContents()).map(t=>t.replace(/\s*In preparation$/,'').trim()))===JSON.stringify(chapters.map(c=>c.question)));
 await plain.close();
}
await browser.close();await noGL.close();
console.log(failures?`${failures} check(s) failed`:'All checks passed');
process.exit(failures?1:0);
