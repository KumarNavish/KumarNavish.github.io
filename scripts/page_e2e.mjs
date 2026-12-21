// End-to-end check of the main page and its research routes in a real browser.
// Usage: node scripts/page_e2e.mjs [--url http://127.0.0.1:8765/] [--shots /tmp/review]
// Needs a static server at --url (npm run serve) and Playwright with Chromium.
// The film runs on software WebGL2; a second browser without WebGL checks the stills.
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync} from 'node:fs';
import {beats,headline} from '../modules/fieldnotes.mjs';
import {chapters,embargo,anchor} from '../modules/chapters.mjs';
// The film's own score: the end of each sentence's beat and the length of the film.
import {stops,end,rest} from '../hero/score.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const base=arg('url','http://127.0.0.1:8765/').replace(/\/?$/,'/'),shots=arg('shots',null);
const research=['replay','forgetting','influence','adaptation','time'];
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const ends=stops;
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
// For the chapters (SVG), a draw is any change inside a chapter's figure, sentence or formula; it also
// counts each chapter's mounts and disposals and the intersection observers still watching.
function probe(){
 const p=window.__probe={contexts:[],stray:0,draws:0,frames:0,svg:{},mounts:{},disposals:{},observers:0},shown=new WeakSet();
 const IO=window.IntersectionObserver;
 window.IntersectionObserver=class extends IO{constructor(...a){super(...a);this.live=false;}observe(t){if(!this.live){this.live=true;p.observers++;}return super.observe(t);}disconnect(){if(this.live){this.live=false;p.observers--;}return super.disconnect();}};
 const slug=n=>n?.closest?.('[data-chapter]')?.dataset.chapter;
 new MutationObserver(list=>{for(const m of list){
  const el=m.target.nodeType===1?m.target:m.target.parentElement;
  for(const n of m.addedNodes)if(n.classList?.contains('sk')){const s=slug(m.target);p.mounts[s]=(p.mounts[s]||0)+1;}
  for(const n of m.removedNodes)if(n.classList?.contains('sk')){const s=m.target.dataset?.chapter;p.disposals[s]=(p.disposals[s]||0)+1;}
  if(el?.closest?.('.sk-desk,.sk-line,.sk-formula')){const s=slug(el);p.svg[s]=(p.svg[s]||0)+1;}
 }}).observe(document,{subtree:true,childList:true,attributes:true,characterData:true});
 const get=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,...rest){const c=get.call(this,type,...rest);if(c&&!p.contexts.some(x=>x.canvas===this))p.contexts.push({type,canvas:this});return c;};
 const raf=window.requestAnimationFrame;window.requestAnimationFrame=function(f){p.frames++;return raf.call(window,f);};
 for(const C of [window.WebGL2RenderingContext,window.CanvasRenderingContext2D])for(const m of ['drawArrays','drawElements','fillRect','stroke'])if(C?.prototype[m]){const o=C.prototype[m];C.prototype[m]=function(...a){p.draws++;const c=this.canvas;if(c?.isConnected)shown.add(c);else if(shown.has(c))p.stray++;return o.apply(this,a);};}
}
// The film's clock follows the scroll: put the opening at film time t and let it draw.
const at=(page,t)=>page.evaluate(async ([t,rest,end])=>{
 const s=document.querySelector('#opening'),stage=s.querySelector('.at-stage'),top=s.getBoundingClientRect().top+scrollY;
 const y=Math.round(top+Math.max(0,Math.min(1,(t-rest)/(end-rest)))*(s.offsetHeight-stage.clientHeight));
 const heard=Math.abs(scrollY-y)>.5&&new Promise(r=>addEventListener('scroll',r,{once:true}));
 scrollTo({top:y,behavior:'instant'});await heard;
 // Three frames: under reduced motion the page's .01ms transitions start one frame late.
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
},[t,rest,end]);
const opacities=page=>page.locator('#opening [data-beat]').evaluateAll(els=>els.map(e=>+getComputedStyle(e).opacity));
const stage=page=>page.screenshot({type:'png'});
const filmContext=page=>page.evaluate(()=>window.__probe.contexts.filter(c=>c.canvas.isConnected&&c.canvas.closest('#opening')).map(c=>c.type).join());
// Scroll the whole opening in small steps: each sentence appears in turn, never two at once.
async function sentences(page,size,label){
 const seen=[];let crowded=0;
 for(let i=0;i<=150;i++){
  await at(page,rest+(end-rest)*i/150);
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

// Chapters, inline under the film. Each module is fetched only as its chapter comes near, draws nothing
// while off screen, is disposed when the page leaves home and mounted once more on return.
const published=chapters.filter(c=>c.published);
const moduleOf=url=>(/\/chapters\/([^/]+)\/chapter\.mjs/.exec(url)||[])[1];
const host=(page,slug)=>page.locator(`[data-chapter="${slug}"]`);
const states=page=>page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-chapter]')].map(h=>[h.dataset.chapter,h.dataset.chapterState||''])));
const counters=page=>page.evaluate(()=>{const p=window.__probe;return {frames:p.frames,draws:p.draws,stray:p.stray,svg:{...p.svg},mounts:{...p.mounts},disposals:{...p.disposals},observers:p.observers};});
const still=()=>new Promise(r=>setTimeout(r,0));
async function approach(page,slug){
 await page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),anchor(slug));
 await page.waitForFunction(s=>['live','failed'].includes(document.querySelector(`[data-chapter="${s}"]`)?.dataset.chapterState),slug,{timeout:20000});
 await page.waitForTimeout(120);
}
const sentence=(page,slug)=>host(page,slug).locator('.sk-line').textContent();
// What a reader can see change: the sentence, the formula, the switches and the button's own words.
const looks=(page,slug)=>host(page,slug).evaluate(h=>[h.querySelector('.sk-line')?.textContent,h.querySelector('.sk-formula')?.textContent,...[...h.querySelectorAll('button')].map(b=>b.getAttribute('aria-checked')+b.textContent)].join('|'));
// The keyboard-only control of each chapter: every range is reachable by Tab, and its focus is shown on
// the control itself or, for a range drawn as part of the figure, on the figure's thumb or row.
async function focusShown(page){
 return page.evaluate(()=>{
  const el=document.activeElement,s=getComputedStyle(el),sk=el.closest('.sk');
  if(el.matches(':focus-visible')&&s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0&&!el.closest('.sk-hidden'))return true;
  if(!sk||!el.closest('.sk-hidden'))return false;
  const thumb=sk.querySelector('.sk-thumb'),row=sk.dataset.row!==undefined&&sk.querySelector('.sk-row-'+sk.dataset.row);
  if(row)return getComputedStyle(row).outlineStyle!=='none';
  if(!thumb)return false;const t=getComputedStyle(thumb);return t.stroke!=='none'&&parseFloat(t.strokeWidth)>=2;
 });
}
async function chapterChecks(width,height){
 const size=`${width}x${height}`;
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
 await context.addInitScript(probe);
 const page=await context.newPage(),problems=watch(page),fetched=[];
 page.on('request',r=>{const s=moduleOf(r.url());if(s)fetched.push(s);});
 await home(page);await page.waitForTimeout(400);
 check(`${size} chapters: the four questions are headings under the film, in order`,JSON.stringify(await page.locator('#research section.chapter > h2').allTextContents())===JSON.stringify(chapters.map(c=>c.question)));
 check(`${size} chapters: no chapter module is fetched at the top of the page`,!fetched.length,fetched.join());
 check(`${size} chapters: the review line is said once, after the fourth chapter`,await page.evaluate(e=>{const all=[...document.querySelectorAll('main *')].filter(x=>x.children.length===0&&x.textContent.trim()===e);return all.length===1&&!!(all[0].compareDocumentPosition(document.querySelector('#research section.chapter:last-of-type'))&Node.DOCUMENT_POSITION_PRECEDING);},embargo));
 // Approaching each chapter mounts it; a chapter two screens further on is not fetched yet.
 for(const [i,c] of published.entries()){
  await approach(page,c.slug);
  const label=`${size} chapter ${c.slug}`;
  check(`${label} mounts on approach`,(await states(page))[c.slug]==='live'&&fetched.includes(c.slug),JSON.stringify(await states(page)));
  check(`${label}: chapters two or more further on are not fetched yet`,!fetched.some(s=>published.findIndex(x=>x.slug===s)>=i+2),fetched.join());
  check(`${label}: drawn as SVG, without a canvas`,await host(page,c.slug).locator('svg.sk-desk g *').count()>0&&await host(page,c.slug).locator('canvas').count()===0);
  await noOverflow(page,label);
  await shot(page,`chapter-${c.slug}-${width}`);
  // Each range changes the sentence (or, for the majority, the score it reports).
  for(const [k,range] of (await host(page,c.slug).locator('input[type=range]').all()).entries()){
   const name=await range.getAttribute('aria-label');
   if(c.slug==='majority'&&k===0){await host(page,c.slug).getByRole('button').click();await page.waitForTimeout(1100);}
   const s0=await sentence(page,c.slug),v0=await range.getAttribute('aria-valuetext');
   await range.focus();
   let changed=false;
   for(const key of ['End','Home','ArrowRight','PageUp']){await page.keyboard.press(key);await page.waitForTimeout(60);if(await sentence(page,c.slug)!==s0){changed=true;break;}}
   const v1=await range.getAttribute('aria-valuetext');
   check(`${label}: the ${name} range ${c.slug==='majority'&&k?'changes the score it reports':'changes the sentence'}`,(c.slug==='majority'&&k?v1!==v0:changed)&&v1!==v0,`${s0} / ${v0} → ${v1}`);
  }
  // Each switch or button changes what the chapter says, and changes it again on a second press.
  for(const button of await host(page,c.slug).locator('button').all()){
   const name=(await button.textContent()).trim();
   for(let n=0;n<2;n++){
    const a=await looks(page,c.slug);await button.click();await page.waitForTimeout(1000);const b=await looks(page,c.slug);
    check(`${label}: “${name}” works (press ${n+1})`,a!==b,a);
   }
  }
  // The exact statement opens and closes without breaking the page.
  const summary=host(page,c.slug).locator('summary');
  await summary.click();await page.waitForTimeout(100);
  check(`${label}: the exact statement opens`,await host(page,c.slug).locator('details').evaluate(d=>d.open));
  await noOverflow(page,`${label} with the exact statement open`);
  await summary.click();
  // Keyboard: from the question, Tab visits the chapter's controls in order, each with its focus shown.
  await page.locator(`#${anchor(c.slug)}-title`).focus();
  const stops=[];
  for(let n=0;n<14;n++){
   await page.keyboard.press('Tab');
   const inside=await page.evaluate(s=>!!document.activeElement.closest(`[data-chapter="${s}"]`),c.slug);
   if(!inside)break;
   stops.push({name:await page.evaluate(()=>{const e=document.activeElement;return e.getAttribute('aria-label')||e.textContent.trim().slice(0,24);}),shown:await focusShown(page)});
  }
  const controls=await host(page,c.slug).locator('input,button,summary').count();
  check(`${label}: keyboard visits exactly its ${controls} controls, controls first, then the disclosure`,stops.length===controls&&stops.every(s=>s.name)&&stops.at(-1).name==='The exact statement',JSON.stringify(stops));
  check(`${label}: focus is shown at every stop in the chapter`,stops.every(s=>s.shown),JSON.stringify(stops.filter(s=>!s.shown)));
  const range=host(page,c.slug).locator('input[type=range]').first();
  await range.focus();const r0=await range.inputValue(),low=r0===await range.getAttribute('min');
  for(let n=0;n<4;n++)await page.keyboard.press(low?'ArrowRight':'ArrowLeft');
  check(`${label}: arrow keys move its range`,await range.inputValue()!==r0);
 }
 check(`${size} chapters: each module was fetched once`,published.every(c=>fetched.filter(s=>s===c.slug).length===1),fetched.join());
 // Off screen: nothing draws or schedules frames, even when a chapter's state changes.
 await page.evaluate(()=>document.querySelector('#about').scrollIntoView({behavior:'instant'}));
 await page.waitForTimeout(400);
 let a=await counters(page);await page.waitForTimeout(1000);let b=await counters(page);
 check(`${size} chapters off screen schedule no frames and draw nothing`,b.frames===a.frames&&JSON.stringify(a.svg)===JSON.stringify(b.svg)&&b.draws===a.draws,JSON.stringify({a,b}));
 const changedOff=await page.evaluate(()=>{for(const h of document.querySelectorAll('[data-chapter]')){const r=h.querySelector('input[type=range]');r.value=r.min;r.dispatchEvent(new Event('input',{bubbles:true}));h.querySelector('[role=switch]')?.click();}return true;});
 await page.waitForTimeout(600);b=await counters(page);
 check(`${size} chapters changed off screen still draw nothing until seen`,changedOff&&b.frames===a.frames&&JSON.stringify(a.svg)===JSON.stringify(b.svg),JSON.stringify({a:a.svg,b:b.svg,frames:[a.frames,b.frames]}));
 await approach(page,published[0].slug);await page.waitForTimeout(200);
 const seen=await counters(page);
 check(`${size} a chapter changed off screen draws its new state once seen`,(seen.svg[published[0].slug]||0)>(b.svg[published[0].slug]||0));
 // While one chapter is on screen and idle, nothing schedules frames.
 a=await counters(page);await page.waitForTimeout(800);b=await counters(page);
 check(`${size} an idle chapter on screen schedules no frames`,b.frames===a.frames&&JSON.stringify(a.svg)===JSON.stringify(b.svg),JSON.stringify({a:a.frames,b:b.frames}));
 // Leaving home disposes every chapter; returning mounts again only what comes near, once each.
 const last=published.at(-1).slug,door=page.locator('#earlier a[href="#project/replay"]');
 await approach(page,last);await door.scrollIntoViewIfNeeded();await page.waitForTimeout(200);
 const doorTop=await door.evaluate(e=>e.getBoundingClientRect().top);
 const mountsBefore=(await counters(page)).mounts;
 await door.click();
 await page.waitForSelector('.project h1');await page.waitForTimeout(200);
 a=await counters(page);await page.waitForTimeout(700);b=await counters(page);
 check(`${size} leaving home disposes every chapter`,await page.locator('.sk').count()===0&&published.every(c=>(b.disposals[c.slug]||0)===(mountsBefore[c.slug]||0))&&b.observers===a.observers,JSON.stringify({mounts:mountsBefore,disposals:b.disposals,observers:b.observers}));
 check(`${size} nothing a chapter owned keeps running once left`,b.frames===a.frames&&b.draws===a.draws&&b.stray===0,JSON.stringify({a,b}));
 await page.goBack();
 await page.waitForFunction(s=>document.querySelector(`[data-chapter="${s}"]`)?.dataset.chapterState==='live',last,{timeout:20000});
 await page.waitForTimeout(300);
 const back=await counters(page),near=Object.entries(await states(page)).filter(([,s])=>s==='live').map(([s])=>s);
 check(`${size} returning remounts the chapters near the reader, once each`,near.includes(last)&&published.every(c=>(back.mounts[c.slug]||0)-(mountsBefore[c.slug]||0)===(near.includes(c.slug)?1:0))&&published.every(c=>!near.includes(c.slug)||(back.mounts[c.slug]-(back.disposals[c.slug]||0))===1),JSON.stringify({before:mountsBefore,after:back.mounts,near}));
 check(`${size} returning puts the reader back where they were, on the link they followed`,Math.abs(await door.evaluate(e=>e.getBoundingClientRect().top)-doorTop)<4&&await page.evaluate(()=>document.activeElement?.getAttribute('href')==='#project/replay'),`${doorTop}`);
 // Deep links: each opens the home page at its chapter, its question focused and naming the page.
 for(const c of published){
  await page.goto(base+'#chapter/'+c.slug,{waitUntil:'networkidle'});
  await page.waitForFunction(s=>document.querySelector(`[data-chapter="${s}"]`)?.dataset.chapterState==='live',c.slug,{timeout:20000});
  await page.waitForTimeout(200);
  const where=await page.evaluate(id=>({top:document.getElementById(id).getBoundingClientRect().top,focus:document.activeElement?.id,title:document.title}),anchor(c.slug));
  check(`${size} #chapter/${c.slug} lands on the chapter, its question focused and in the title`,where.top>=0&&where.top<120&&where.focus===anchor(c.slug)+'-title'&&where.title===`${c.question} — Navish Kumar`,JSON.stringify(where));
 }
 await page.evaluate(()=>document.querySelector('#papers').scrollIntoView({behavior:'instant'}));
 await page.evaluate(s=>{location.hash='#chapter/'+s;},published[1].slug);await page.waitForTimeout(300);
 check(`${size} #chapter/<slug> also lands from within the page`,Math.abs(await page.locator('#'+anchor(published[1].slug)).evaluate(e=>e.getBoundingClientRect().top))<120&&await page.title()===`${published[1].question} — Navish Kumar`);
 await page.evaluate(()=>{location.hash='#research';});await page.waitForTimeout(200);
 check(`${size} #research lands on the first chapter and the page takes its own name again`,Math.abs(await page.locator('#'+anchor(published[0].slug)).evaluate(e=>e.getBoundingClientRect().top))<120&&await page.title()===headline);
 await page.goto(base+'#chapter/none',{waitUntil:'networkidle'});await page.waitForTimeout(200);
 check(`${size} an unknown chapter opens the home page at the top`,await page.evaluate(()=>scrollY)===0&&await page.title()===headline&&await page.locator('#opening').count()===1);
 check(`${size} chapters: no page errors, console errors or failed requests`,!problems.length,problems.join('; '));
 await context.close();

 // A chapter whose module cannot load keeps its question and shows nothing else.
 const broken=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
 const victim=published[2];
 await broken.route(`**/chapters/${victim.slug}/chapter.mjs`,r=>r.fulfill({status:404,body:''}));
 const bp=await broken.newPage();bp.on('console',()=>{});
 await home(bp);await approach(bp,victim.slug);
 const failed=await bp.evaluate(s=>{const h=document.querySelector(`[data-chapter="${s}"]`),sec=h.parentElement;return {state:h.dataset.chapterState,empty:!h.childElementCount,question:sec.querySelector('h2').textContent,height:sec.offsetHeight};},victim.slug);
 check(`${size} a chapter that cannot load keeps its question and nothing else`,failed.state==='failed'&&failed.empty&&failed.question===victim.question&&failed.height<height*.6,JSON.stringify(failed));
 await approach(bp,published[3].slug);
 check(`${size} the chapters after it still load`,(await states(bp))[published[3].slug]==='live');
 await broken.close();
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

 // The interaction beat: from the film's own controls the kept pins are the next stops, and the arrows move one.
 // Land half a second short of the beat's end: the film glides on to the end of the beat by itself.
 await home(page);
 await at(page,ends[4]-.5);
 // A scroll that lands just short of a beat's end makes the film glide on to it (after 240 ms).
 // Where it lands depends on when the first scroll cut the greeting short, so wait until the page is still.
 await page.evaluate(()=>new Promise(done=>{let y=scrollY,still=0;const t=setInterval(()=>{still=scrollY===y?still+1:0;y=scrollY;if(still>=6){clearInterval(t);done();}},100);}));
 const y=await page.evaluate(()=>scrollY);
 await page.getByRole('button',{name:'Play',exact:true}).focus();
 let pin=null;
 for(const key of ['Tab','Tab','Tab']){await page.keyboard.press(key);pin=await page.evaluate(()=>document.activeElement.closest('.at-hit')?document.activeElement.getAttribute('aria-label'):null);if(pin)break;}
 check(`${size} the kept pins are keyboard reachable at the interaction beat`,!!pin&&await page.evaluate(()=>scrollY)===y,`${pin} at scroll ${await page.evaluate(()=>scrollY)} (was ${y})`);
 const pins=await page.locator('.at-hit button:not([hidden])').count();
 check(`${size} three kept pins at the interaction beat`,pins===3,String(pins));
 if(pin){
  const where=()=>page.evaluate(()=>document.activeElement.style.left+','+document.activeElement.style.top);
  const before=await where(),picture=await stage(page);
  // Tab reaches the first kept pin, which sits at the start of the trace: it can only move on.
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight');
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
 // An in-page link followed while the film's module is still on its way: the film and the chapters still mount,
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
  await page.waitForTimeout(200);
  const film=await page.locator('#opening').getAttribute('data-hero-state'),top=await page.locator('#'+id).evaluate(el=>el.getBoundingClientRect().top);
  await page.evaluate(a=>document.getElementById(a).scrollIntoView({behavior:'instant'}),anchor(published[0].slug));
  const live=await page.waitForFunction(s=>document.querySelector(`[data-chapter="${s}"]`)?.dataset.chapterState==='live',published[0].slug,{timeout:8000}).then(()=>true,()=>false);
  check(`${size} #${id} followed while the film loads: film ${film}, lands at top ${Math.round(top)}px, chapter ${live?'mounts':'stays bare'}`,film==='live'&&top>=0&&top<120&&live);
 }

 await home(page);
 await page.keyboard.press('Tab');
 check(`${size} first Tab reaches the skip link`,await page.evaluate(()=>document.activeElement.classList.contains('skip-link')));
 await page.keyboard.press('Enter');
 check(`${size} skip link moves focus past the opening, to the first question`,await page.evaluate(q=>document.activeElement.tagName==='H2'&&document.activeElement.textContent===q&&document.activeElement.closest('#research')!==null,chapters[0].question));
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
  await home(page,'#earlier');
  await page.waitForTimeout(100);
  const link=page.locator(`#earlier a[href="#project/${id}"]`),question=(await link.textContent()).trim();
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
  await page.waitForFunction(()=>location.hash==='#earlier'&&document.querySelector('#opening'));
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
 await page.waitForFunction(()=>document.querySelector('#earlier'));
 await page.waitForTimeout(150);
 check(`${size} the page's own back link lands on the earlier questions`,Math.abs(await page.locator('#earlier').evaluate(el=>el.getBoundingClientRect().top))<120);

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
  // The chapters are SVG: they mount and draw without WebGL, and under reduced motion a change lands at once.
  for(const c of published){
   await approach(still,c.slug);
   check(`${size} ${label}: chapter ${c.slug} mounts and draws`,(await states(still))[c.slug]==='live'&&await host(still,c.slug).locator('svg.sk-desk g *').count()>0);
  }
  if(options.reducedMotion){
   const slug=published.find(c=>c.slug==='majority')?.slug;
   if(slug){
    await approach(still,slug);
    const s0=await sentence(still,slug),f0=(await counters(still)).frames;
    await host(still,slug).getByRole('button').click();
    const s1=await sentence(still,slug),f1=(await counters(still)).frames;
    check(`${size} reduced motion: a chapter's button lands on its new state at once, without animating`,s1!==s0&&f1===f0,`${s0} → ${s1}, ${f1-f0} frames`);
   }
  }
  await noOverflow(still,`${size} ${label} chapters`);
  check(`${size} ${label}: no errors or failed requests`,!stillProblems.length,stillProblems.join('; '));
  await ctx.close();
 }

 const plain=await browser.newContext({viewport:{width,height},javaScriptEnabled:false});
 const bare=await plain.newPage();
 await bare.goto(base,{waitUntil:'load'});
 const bareShown=await bare.locator('#opening [data-beat]').evaluateAll(els=>els.map(el=>el.checkVisibility({opacityProperty:true})));
 check(`${size} without JavaScript the statement stands alone`,JSON.stringify(bareShown)===JSON.stringify([false,false,false,false,false,true]));
 check(`${size} without JavaScript the earlier questions are links`,await bare.locator('#earlier .questions a[href^="#project/"]').count()===5);
 check(`${size} without JavaScript the four questions read as headings, in order`,JSON.stringify(await bare.locator('#research section.chapter > h2').allTextContents())===JSON.stringify(chapters.map(c=>c.question)));
 check(`${size} without JavaScript no chapter holds an empty screen`,await bare.locator('#research section.chapter').evaluateAll((els,h)=>els.every(e=>e.offsetHeight<h*.5),height));
 check(`${size} without JavaScript the review line still follows the chapters`,(await bare.locator('#research .chapters-note').textContent()).trim()===embargo);
 await plain.close();
}
await browser.close();await noGL.close();
console.log(failures?`${failures} check(s) failed`:'All checks passed');
process.exit(failures?1:0);
