// End-to-end check of the main page and its research routes in a real browser.
// Usage: node scripts/page_e2e.mjs [--url http://127.0.0.1:8765/] [--shots /tmp/review]
// Needs a static server at --url (npm run serve) and Playwright with Chromium.
// The films run on software WebGL2; a second browser without WebGL checks their 2D sky.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {statement,headline} from '../modules/fieldnotes.mjs';
import {four,status} from '../modules/four-works.mjs';
import {heading} from '../modules/render.mjs';
import {bibtex} from '../modules/cite.mjs';
import {works,papers,byRoute} from '../modules/content.mjs';
import {published} from '../tests/published.mjs';
// The opening's own score: the landing and one hold per sentence (the last is the question, with its slider).
import {captions,stops,end,recovered} from '../hero/recollection.mjs';
import {films} from '../hero/films.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const base=arg('url','http://127.0.0.1:8765/').replace(/\/?$/,'/'),shots=arg('shots',null);
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
// The lines in the order the opening shows them: the statement at the landing, then its sentences.
const lines=[statement,...captions],rest=0;
const order=lines.map((_,i)=>i).join();
const question=end,alone=i=>lines.map((_,j)=>+(i===j)).join();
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
 HTMLCanvasElement.prototype.getContext=function(type,...rest){const c=get.call(this,type,...rest);if(c&&!p.contexts.some(x=>x.canvas===this))p.contexts.push({type,canvas:this,context:c});return c;};
 const raf=window.requestAnimationFrame;window.requestAnimationFrame=function(f){p.frames++;return raf.call(window,f);};
 const clear=CanvasRenderingContext2D.prototype.clearRect;p.draws2d=0;p.off2d=0;
 CanvasRenderingContext2D.prototype.clearRect=function(...a){p.draws2d++;const c=this.canvas,r=c.getBoundingClientRect();if(!c.isConnected||r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth)p.off2d++;return clear.apply(this,a);};
 for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext])for(const m of ['drawArrays','drawElements'])if(C?.prototype[m]){const o=C.prototype[m];C.prototype[m]=function(...a){p.draws++;const c=this.canvas;if(c?.isConnected)shown.add(c);else if(shown.has(c))p.stray++;return o.apply(this,a);};}
}
const counters=page=>page.evaluate(()=>{const {frames,draws,stray,svg,mounts,disposals,draws2d,off2d}=window.__probe;return {frames,draws,stray,svg,mounts,disposals,draws2d,off2d};});
const quiet=async(page,ms=1200)=>{const a=await counters(page);await page.waitForTimeout(ms);const b=await counters(page);return {frames:b.frames-a.frames,draws:b.draws-a.draws,svg:b.svg-a.svg,draws2d:b.draws2d-a.draws2d};};
// hero/README.md: the film is at time t when the page is scrolled to the section's offset plus
// (section height − stage height) · t / end.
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
// The sky as a reader sees it, for telling two of them apart.
const sky=async page=>createHash('sha256').update(await page.screenshot({clip:await page.evaluate(()=>{const r=document.querySelector('.ns-field').getBoundingClientRect(),x=Math.max(0,r.left),y=Math.max(0,r.top);return {x,y,width:Math.min(innerWidth,r.right)-x,height:Math.min(innerHeight,r.bottom)-y};})})).digest('hex');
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
 check(`${size} ${label}: scrolling shows the statement, then the seven sentences in order`,seen.join()===order,seen.join());
 check(`${size} ${label}: never two lines at once`,!crowded,crowded+' frames with two');
}
const overflow=page=>page.evaluate(()=>{
 const clipped=el=>{if(el.closest('svg')&&el.closest('[clip-path]'))return true;for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(/hidden|clip|auto|scroll/.test(getComputedStyle(p).overflowX))return true;}return false;};
 const out=[...document.body.querySelectorAll('*')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+.5||r.left<-.5)&&!clipped(el)&&!el.closest('.visually-hidden,.skip-link');}).map(el=>el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:''));
 return {wide:document.documentElement.scrollWidth>innerWidth,out:out.slice(0,5)};
});
async function noOverflow(page,where){const o=await overflow(page);check(`${where}: nothing overflows horizontally`,!o.wide&&!o.out.length,JSON.stringify(o));}
async function home(page,hash=''){await page.goto(base+hash,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);}
async function shot(page,name){if(shots)await page.screenshot({path:`${shots}/${name}.jpg`,type:'jpeg',quality:82});}
// The Research section in consecutive viewport steps from its top until Publications (viewport captures:
// a full-page capture smears sticky and fixed elements).
async function researchShots(page,width){
 if(!shots)return;
 const {from,to,h}=await page.evaluate(()=>({from:document.querySelector('#research').getBoundingClientRect().top+scrollY-24,to:document.querySelector('#papers').getBoundingClientRect().top+scrollY,h:innerHeight}));
 for(let y=from,n=1;y<to;y+=h-64,n++){await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await page.waitForTimeout(350);await shot(page,`research-${width}-${String(n).padStart(2,'0')}`);}
}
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
 const images=[];page.on('request',r=>{if(/hero\/hill[^/]*\.webp/.test(r.url()))images.push(r.url().split('/').pop());});
 await home(page);

 // The landing, before any scroll.
 check(`${size} the opening is live, its sky drawn with one WebGL2 context`,await page.locator('#opening').getAttribute('data-hero-state')==='live'&&await page.evaluate(()=>window.__probe.contexts.filter(c=>c.type==='webgl2'&&!c.context.isContextLost()).length)===1);
 // The role line, from hero.css: visible under the name, clear of the navigation and the statement.
 const role=await page.evaluate(()=>{const r=e=>document.querySelector(e).getBoundingClientRect(),a=r('#opening [data-role]'),n=r('#opening [data-name]'),h=r('#opening h1'),v=[...document.querySelectorAll('#opening nav a')].map(x=>x.getBoundingClientRect());
  const apart=(p,q)=>p.right<=q.left||q.right<=p.left||p.bottom<=q.top||q.bottom<=p.top;
  return {shown:document.querySelector('#opening [data-role]').checkVisibility({opacityProperty:true,visibilityProperty:true})&&a.width>0,below:a.top>=n.bottom-2,clear:apart(a,h)&&v.every(x=>apart(a,x)),text:document.querySelector('#opening [data-role]').textContent};});
 check(`${size} the role line shows under the name, clear of the navigation and the statement`,role.shown&&role.below&&role.clear&&role.text==='PhD researcher · University of Basel',JSON.stringify(role));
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
 // At rest, once the line has been drawn, nothing runs.
 await page.waitForTimeout(6500);
 const rest0=await quiet(page);
 check(`${size} at rest the opening schedules no frames and draws nothing`,!rest0.frames&&!rest0.draws&&!rest0.svg,JSON.stringify(rest0));

 await sentences(page,size,'opening');
 for(const [i,t] of [[1,stops[2]],[4,stops[5]],[6,question]]){
  await at(page,t);await page.waitForTimeout(1200);
  await shot(page,`home-film-${i+1}-${width}`);
  await noOverflow(page,`${size} film at sentence ${i+1}`);
 }
 // Settled at a hold, the film is at rest.
 const held=await quiet(page);
 check(`${size} at a hold the opening schedules no frames and draws nothing`,!held.frames&&!held.draws&&!held.svg,JSON.stringify(held));
 // The hand-off: the film's end, the opening leaving and Research arriving.
 await page.evaluate(()=>{const s=document.querySelector('#opening');scrollTo({top:s.offsetTop+s.offsetHeight-innerHeight*.55,behavior:'instant'});});
 await page.waitForTimeout(500);
 check(`${size} at the hand-off the question closes the opening above Research`,(await shown(page))[7]===1&&(await visible(page,'#research-title'))[0],(await shown(page)).join());
 await shot(page,`home-handoff-${width}`);
 // Off screen: nothing.
 await page.evaluate(()=>document.querySelector('#about').scrollIntoView({behavior:'instant'}));
 await page.waitForTimeout(300);
 const away=await quiet(page);
 check(`${size} with the opening off screen nothing schedules frames or draws`,!away.frames&&!away.draws&&!away.svg,JSON.stringify(away));

 // Auto-play runs the film forward and Pause stops it; Skip goes to the question.
 await home(page);
 await button(page,'Auto-play').click();
 await page.waitForFunction(()=>scrollY>20,null,{timeout:20000}).catch(()=>{});
 const playing=await page.evaluate(()=>scrollY);
 check(`${size} Auto-play runs the film`,playing>0&&await button(page,'Pause').isVisible(),String(playing));
 await button(page,'Pause').click();
 const paused=await page.evaluate(()=>scrollY);await page.waitForTimeout(600);
 check(`${size} Pause stops it where it is`,await page.evaluate(()=>scrollY)===paused&&await button(page,'Auto-play').isVisible());
 await button(page,'Skip').click();await page.waitForTimeout(300);
 check(`${size} Skip lands on the question at the film's end`,Math.abs(await page.evaluate(()=>scrollY)-await offset(page,end))<=1&&(await shown(page)).join()===alone(7)&&await button(page,'Replay').isVisible(),(await shown(page)).join());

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
 check(`${size} the current sentence's dash takes the Tab stop`,await dash.count()===1&&await dash.getAttribute('aria-current')==='step'&&await dash.getAttribute('aria-label')==='Another face');
 await dash.focus();
 await page.keyboard.press('ArrowRight');await page.waitForTimeout(250);
 const right=await page.evaluate(()=>({label:document.activeElement.getAttribute('aria-label'),y:scrollY}));
 check(`${size} Right moves to the next sentence and its dash`,right.label==='Ask again'&&Math.abs(right.y-await offset(page,stops[3]))<=1&&(await shown(page))[3]===1,JSON.stringify(right));
 await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');await page.waitForTimeout(250);
 check(`${size} Left goes back`,await page.evaluate(()=>document.activeElement.getAttribute('aria-label'))==='One face'&&(await shown(page))[1]===1);

 // The question: one slider, by keyboard, and the sky follows it.
 await at(page,question);await settle(page);
 const slider=page.locator('#opening .ns-distance input');
 check(`${size} the question shows its slider alone, at the distance the film holds`,await slider.isVisible()&&+await slider.inputValue()===recovered&&(await shown(page)).join()===alone(7));
 await page.waitForTimeout(500);await shot(page,`home-question-${width}`);
 const v0=await slider.getAttribute('aria-valuetext'),sky0=await sky(page);
 await slider.focus();await page.keyboard.press('Home');await page.waitForTimeout(900);
 check(`${size} the keys move the slider and the sky changes`,await slider.inputValue()==='0'&&await slider.getAttribute('aria-valuetext')!==v0&&await sky(page)!==sky0,v0);
 check(`${size} the slider leaves the page where it was`,Math.abs(await page.evaluate(()=>scrollY)-await offset(page,question))<=1);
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

 // #research lands on Research; an unknown #chapter/<slug> too; a known one opens its page at #work/<slug>.
 for(const hash of ['#research','#chapter/none']){
  await home(page,hash);
  const y=await top(page,'#research');
  check(`${size} ${hash} lands on Research`,y>=0&&y<120&&await page.title()===headline,`${y}`);
 }
 for(const c of four){
  await page.goto(base+'#chapter/'+c.slug,{waitUntil:'networkidle'});await page.waitForSelector(':is(.page,.night-sky) h1');
  check(`${size} #chapter/${c.slug} opens its page at #work/${c.slug}`,page.url().endsWith('#work/'+c.slug)&&(await page.locator('h1').textContent())===c.title);
 }
 await home(page,'#research');
 // Research: one line, then four works, each one link holding its print, title and sentence, set as one series.
 const items=await page.locator('#research .works>li').evaluateAll(els=>els.map(e=>({id:e.id,links:e.querySelectorAll('a').length,href:e.querySelector('a').getAttribute('href'),title:e.querySelector('h3').textContent,sentence:e.querySelector('p').textContent})));
 check(`${size} Research is one line and four works, each one link with its title and sentence`,(await page.locator('#research h2').textContent())===heading&&(await page.locator('#research>.meta').textContent())===status&&JSON.stringify(items)===JSON.stringify(four.map(f=>({id:f.slug,links:1,href:'#work/'+f.slug,title:f.title,sentence:f.sentence}))),JSON.stringify(items));
 const series=await page.locator('#research .works>li').evaluateAll(els=>els.map(e=>{const b=s=>e.querySelector(s).getBoundingClientRect();return {x:Math.round(b('.ns-print').left),y:b('.ns-print').top,w:b('.ns-print').width,r:b('.ns-print').height/b('.ns-print').width,title:b('h3').top,line:b('p').top};}));
 const rows=Object.values(Object.groupBy(series,e=>Math.round(e.y)));
 check(`${size} the prints share one size and each row aligns prints, titles and sentences exactly`,series.every(e=>Math.abs(e.w-series[0].w)<.1&&Math.abs(e.r-8/7)<.02&&e.w>=150)&&rows.length===(width>1000?1:4)&&rows.every(r=>r.every(e=>Math.abs(e.y-r[0].y)<.1&&Math.abs(e.title-r[0].title)<.1&&Math.abs(e.line-r[0].line)<.1)),JSON.stringify(series));
 // The prints: drawn once near the viewport, at rest until a pointer or focus, resolved then, and back on leaving.
 await page.locator('#majority').scrollIntoViewIfNeeded();await page.waitForSelector('#majority .ns-print canvas');
 check(`${size} each print keeps its description once drawn`,await page.locator('#majority canvas').getAttribute('aria-label')===four[3].alt);
 {const still=()=>page.locator('#majority canvas').evaluate(c=>c.toDataURL().length+c.toDataURL().slice(-2000)),before=await still();
  await page.waitForTimeout(500);const calm=await quiet(page,600);
  check(`${size} at rest the prints schedule no frames`,!calm.frames&&await still()===before,JSON.stringify(calm));
  await page.locator('#majority .ns-print').hover();await page.waitForTimeout(2200);const over=await still();
  await page.mouse.move(1,1);await page.evaluate(()=>scrollBy(0,0));await page.waitForTimeout(2200);
  check(`${size} a print resolves under the pointer and comes back`,over!==before&&await still()===before);
  await page.locator('#sparse-cache a').focus();await page.keyboard.press('Tab');await page.waitForTimeout(2200);
  check(`${size} a print resolves on keyboard focus`,await page.evaluate(()=>document.activeElement.dataset.work)==='majority'&&await still()===over);
  await page.evaluate(()=>document.activeElement.blur());}
 // Clicking the print opens the work; its way back returns to it.
 {const print=page.locator('#sparse-cache .ns-print');await print.scrollIntoViewIfNeeded();const y0=await page.evaluate(()=>scrollY);await print.click();
  await page.waitForSelector('.work-text');check(`${size} the whole entry is the link's target`,page.url().endsWith('#work/sparse-cache'));
  await page.locator('[data-return]').click();await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState==='live');await page.waitForTimeout(250);
  const back=await page.evaluate(()=>({y:scrollY,on:document.activeElement?.getAttribute('href')}));
  check(`${size} Back to the four returns to the print it was opened from`,Math.abs(back.y-y0)<4&&back.on==='#work/sparse-cache',JSON.stringify({y0,...back}));}
 check(`${size} Papers lists every paper once, newest first, his name marked, with its finding`,
  JSON.stringify(await page.locator('#papers .paper .title').allTextContents())===JSON.stringify(papers.map(w=>w.title))&&
  await page.locator('#papers .me').count()===papers.length&&JSON.stringify(await page.locator('#papers .finding').allTextContents())===JSON.stringify(papers.map(w=>w.finding)));
 await researchShots(page,width);
 // Leaving home disposes the opening, and nothing it owned keeps drawing.
 await page.locator('#papers a[data-work]').last().click();await page.waitForSelector(':is(.page,.night-sky) h1');
 await page.waitForTimeout(300);
 const left=await quiet(page,800);
 check(`${size} leaving home leaves nothing drawing off the page`,await page.locator('.ns-field,.ns-print canvas').count()===0&&!left.draws&&!left.frames&&(await counters(page)).stray===0,JSON.stringify(left));

 // Keyboard: the skip link passes the opening; Tab visits the opening's header and controls in order.
 await home(page);
 await page.keyboard.press('Tab');
 check(`${size} first Tab reaches the skip link`,await page.evaluate(()=>document.activeElement.classList.contains('skip-link')));
 await page.keyboard.press('Enter');
 check(`${size} the skip link moves focus past the opening, to Research`,await page.evaluate(()=>document.activeElement.id==='research-title'));
 // The skip link is invisible until focused, at any scroll position, on home and on a page; the sticky
 // masthead stays at the top of the viewport and never covers a page's title on arrival.
 const hiddenSkip=()=>page.evaluate(()=>{const r=document.querySelector('.skip-link').getBoundingClientRect();return r.width<=1&&r.height<=1;});
 await home(page);
 let skipHidden=await hiddenSkip();
 for(const f of [.3,.6,.95]){await page.evaluate(f=>scrollTo({top:document.documentElement.scrollHeight*f,behavior:'instant'}),f);skipHidden=skipHidden&&await hiddenSkip();}
 await page.goto(base+'#work/natural-gradient',{waitUntil:'networkidle'});
 const bar=[];
 for(const y of [0,500,1200,99999]){await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await page.waitForTimeout(80);skipHidden=skipHidden&&await hiddenSkip();bar.push(await top(page,'.site-header'));}
 check(`${size} the skip link stays invisible until focused, at every scroll position`,skipHidden);
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
 const clear=await page.evaluate(()=>document.querySelector('.page h1').getBoundingClientRect().top>=document.querySelector('.site-header').getBoundingClientRect().bottom);
 check(`${size} the masthead stays at the top while scrolling and clears the title`,bar.every(y=>y===0)&&clear,bar.join());
 await home(page);
 const tabOrder=[];
 for(let i=0;i<10;i++){
  await page.keyboard.press('Tab');
  tabOrder.push(await page.evaluate(()=>{const el=document.activeElement,ring=x=>{const s=getComputedStyle(el,x);return s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0;};return {text:(el.textContent||el.getAttribute('aria-label')||'').trim().slice(0,40),visible:el.matches(':focus-visible')&&(ring(null)||ring('::before')||ring('::after')),index:[...document.querySelectorAll('*')].indexOf(el)};}));
 }
 check(`${size} focus is visible on every stop`,tabOrder.every(o=>o.visible),JSON.stringify(tabOrder.filter(o=>!o.visible)));
 check(`${size} focus follows document order`,tabOrder.every((o,i)=>!i||o.index>tabOrder[i-1].index),tabOrder.map(o=>o.text).join(' | '));
 check(`${size} Tab order: skip link, name, Research, Papers, About, Auto-play, Skip, Scroll to start`,tabOrder.slice(0,8).map(o=>o.text).join('|')==='Skip to content|Navish Kumar|Research|Papers|About|Auto-play|Skip|Scroll to start',tabOrder.slice(0,8).map(o=>o.text).join('|'));

 // Every published address opens its page on the one template, with the masthead and a working nav.
 for(const route of [...published,...four.map(e=>'work/'+e.slug)]){
  const w=byRoute[route];
  await page.goto(base+'#'+route,{waitUntil:'networkidle'});await page.waitForSelector(':is(.page,.night-sky) h1');
  const facts=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,title:document.querySelector('h1').textContent,focused:document.activeElement?.tagName,doc:document.title,header:document.querySelectorAll('.site-header,.night-sky header').length,nav:[...document.querySelectorAll('nav[aria-label=Primary] a')].map(a=>a.textContent).join(),height:document.documentElement.scrollHeight,brief:!!document.querySelector('.brief p,.work-text p'),og:document.querySelector('meta[property="og:title"]').content,desc:document.querySelector('meta[name=description]').content,ld:document.getElementById('route-data')?.textContent||''}));
  check(`${size} #${route} opens “${w.short||w.title}” on the page template`,facts.h1===1&&facts.title===w.title&&facts.focused==='H1'&&facts.header===1&&facts.nav==='Research,Papers,About'&&facts.brief,JSON.stringify(facts));
  check(`${size} #${route} has its own title, description and Open Graph`,facts.doc.startsWith(w.title)&&facts.og===facts.doc&&facts.desc.length>40&&(w.kind!=='paper'||JSON.parse(facts.ld)['@type']==='ScholarlyArticle'),facts.doc);
  check(`${size} #${route} is no longer than it needs to be`,facts.height<(w.work?(width>height?9000:9500):width>height?3400:5200),String(facts.height));
  await noOverflow(page,`${size} #${route}`);
 }
 // The paper figures compute: the controls change the numbers.
 await page.goto(base+'#work/natural-gradient',{waitUntil:'networkidle'});
 const out=()=>page.locator('.demo output').textContent();
 let o1=await out();await page.locator('.demo input').fill('60');let o2=await out();
 check(`${size} natural gradient: moving the step changes the KL`,o1!==o2&&/Step 60: KL = /.test(o2),`${o1} → ${o2}`);
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await shot(page,`paper-${width}`);
 await page.goto(base+'#work/gain-graphs',{waitUntil:'networkidle'});
 o1=await out();await page.locator('.demo input').fill('0');o2=await out();
 check(`${size} gain graphs: closing the loop takes the smallest eigenvalue to zero`,o1!==o2&&/smallest eigenvalue 0\.000$/.test(o2),o2);
 await page.goto(base+'#work/spectral-bounds',{waitUntil:'networkidle'});
 o1=await out();{await page.locator('.demo').scrollIntoViewIfNeeded();const b=await page.locator('[data-edge="5"]').boundingBox();await page.mouse.click(b.x+b.width/2,b.y+b.height/2);}o2=await out();
 check(`${size} spectral bounds: flipping an edge back balances the graph`,/ε = 1$/.test(o1)&&/λ₁ = 0\.000, so ε ≥ 0; ε = 0$/.test(o2),`${o1} → ${o2}`);
 await page.locator('[data-edge="0"]').focus();await page.keyboard.press('Enter');
 check(`${size} spectral bounds: an edge flips by keyboard and keeps focus`,/ε = 1$/.test(await out())&&await page.evaluate(()=>document.activeElement.dataset.edge)==='0');
 // The four works: a film, then a few labelled blocks, formulas inside the column, the way back and the next print.
 for(const f of four){
  const slug=f.slug,made=Boolean(films[slug]);
  await page.goto(base+'#work/'+slug,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.querySelector('.night-sky').dataset.heroState);await page.waitForTimeout(600);
  const g=await page.evaluate(()=>{const p=document.querySelector('.work-text section p').getBoundingClientRect(),s=document.querySelector('.night-sky');
   return {state:s.dataset.heroState,lines:[...s.querySelectorAll('[data-beat]')].map(e=>e.textContent),labels:[...document.querySelectorAll('.work-text h2')].map(h=>h.textContent),
    formulas:[...document.querySelectorAll('.formula')].map(x=>{const r=x.getBoundingClientRect();return r.left>=p.left-1&&r.right<=innerWidth&&[...x.children].every(m=>{const q=m.getBoundingClientRect();return m.scrollWidth<=m.clientWidth+1&&q.left>=r.left-1&&q.right<=r.right+1;});}),
    current:document.querySelector('.night-sky [aria-current=true]')?.textContent,header:document.querySelectorAll('.site-header').length,next:document.querySelector('.onward .next').getAttribute('href'),figures:document.querySelectorAll('figure').length,
    title:document.querySelector('.night-sky h1').checkVisibility({opacityProperty:true})&&document.querySelector('.night-sky h1').getBoundingClientRect().top>0};});
  if(!made)console.log(`NOTE ${size} #work/${slug}: hero/films.mjs has no film for it yet; the landing still stands in`);
  check(`${size} #work/${slug}: ${made?'the film is live with its sentences and question':'the landing still'}, the title first, one masthead`,g.state===(made?'live':'still')&&JSON.stringify(g.lines)===JSON.stringify(made?[...films[slug].captions,films[slug].gesture.label]:[])&&g.title&&!g.header&&g.current==='Research',JSON.stringify(g));
  check(`${size} #work/${slug}: its short blocks, where the proof stops, and the next of the four`,JSON.stringify(g.labels)===JSON.stringify([...f.blocks.map(b=>b.label),'Proved, and where it stops'])&&g.next==='#work/'+four[(four.indexOf(f)+1)%4].slug&&!g.figures);
  check(`${size} #work/${slug}: every displayed formula fits its column without scrolling`,g.formulas.length===f.blocks.flatMap(b=>b.body).filter(b=>b.math).length&&g.formulas.every(Boolean),JSON.stringify(g.formulas));
  await shot(page,`work-${slug}-${width}`);
  if(made){
   const said=[];let two=0;
   for(let i=0;i<=80;i++){
    await page.evaluate(async u=>{const s=document.querySelector('.night-sky');scrollTo({top:s.offsetTop+(s.offsetHeight-innerHeight)*u,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));},i/80);
    const o=await page.locator('.night-sky :is(h1,[data-beat])').evaluateAll(els=>els.map(e=>+getComputedStyle(e).opacity));
    if(o.filter(x=>x>.02).length>1)two++;const on=o.findIndex(x=>x>.98);if(on>=0&&said.at(-1)!==on)said.push(on);
   }
   check(`${size} #work/${slug}: scrolling shows the title, then each sentence in turn, never two`,said.join()===[...g.lines.keys(),g.lines.length].join()&&!two,said.join()+' '+two);
   const range=page.locator('.night-sky input[type=range]');await page.waitForTimeout(400);
   const a=await sky(page);await range.focus();await page.keyboard.press(+await range.inputValue()>+await range.getAttribute('max')/2?'Home':'End');await page.waitForTimeout(900);
   check(`${size} #work/${slug}: its slider changes the sky`,await sky(page)!==a);
   await shot(page,`work-${slug}-end-${width}`);
  }
  await noOverflow(page,`${size} #work/${slug}`);
  await page.locator('.night-sky [data-name]').evaluate(e=>e.click());await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState);
  check(`${size} #work/${slug}: leaving disposes its film, and the name goes home`,await page.locator('.ns-field').count()===1&&await page.locator('.night-sky').count()===0&&(await counters(page)).stray===0);
 }
 // The skip link passes a work's film to its text.
 await page.goto(base+'#work/majority',{waitUntil:'networkidle'});await page.waitForTimeout(400);
 await page.locator('.skip-link').focus();await page.keyboard.press('Enter');
 check(`${size} on a work's page the skip link passes the film`,await page.evaluate(()=>document.activeElement.closest('.work-text')!==null));
 // Without hero/films.mjs and hero/prints.mjs, the still landing, the text and the still prints remain.
 {const other=await browser.newContext({viewport:{width,height}}),p=await other.newPage();
  await p.route(/hero\/(films|prints)\.mjs/,r=>r.abort());
  await p.goto(base+'#work/majority',{waitUntil:'networkidle'});await p.waitForTimeout(300);
  check(`${size} without the films' module the title, the plate and the text stand`,await p.locator('.night-sky h1').isVisible()&&await p.locator('.night-sky').getAttribute('data-hero-state')==='still'&&await p.locator('.work-text section').count()===5);
  await p.goto(base+'#research',{waitUntil:'networkidle'});await p.waitForTimeout(300);
  check(`${size} without the prints' module the four stills stay`,await p.locator('.works .ns-print img').count()===4);
  await other.close();}
 // On a touch screen a print resolves by itself as its centre passes the middle of the screen.
 {const touch=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await touch.newPage();
  await home(p,'');
  const go=async f=>{await p.evaluate(f=>{const r=document.querySelector('#majority .ns-print').getBoundingClientRect();scrollTo({top:scrollY+r.top+r.height/2-innerHeight*f,behavior:'instant'});},f);await p.waitForTimeout(2600);return p.locator('#majority canvas').evaluate(c=>c.toDataURL());};
  const below=await go(.7),above=await go(.4),again=await go(.7);
  check(`${size} on a touch screen a print resolves once, past the middle of the screen`,below!==above&&again===above);
  await touch.close();}
 await page.goto(base+'#work/spectral-bounds',{waitUntil:'networkidle'});
 await shot(page,`earlier-paper-top-${width}`);
 // The masthead's links go home to their sections from any page; the name goes to the top.
 for(const [name,id] of [['Research','research'],['Papers','papers'],['About','about']]){
  await page.goto(base+'#work/gain-graphs',{waitUntil:'networkidle'});
  await page.locator('.site-header nav').getByRole('link',{name,exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState);await page.waitForTimeout(300);
  const y=await top(page,'#'+id),last=await page.evaluate(()=>Math.abs(scrollY+innerHeight-document.documentElement.scrollHeight)<2);
  check(`${size} ${name} in the masthead lands on its home section (top ${y}px)`,(y>=0&&y<120||last&&y<height)&&await page.locator('.site-header').count()===0);
 }
 await page.goto(base+'#timeline',{waitUntil:'networkidle'});
 await page.locator('.identity').click();await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState);await page.waitForTimeout(200);
 check(`${size} the name in the masthead returns to the landing`,await page.evaluate(()=>scrollY)===0);

 // Pages opened from the home list: Back returns to the link; the opening is disposed and mounted once.
 const listed=await page.locator('#papers .paper a[data-work]').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
 for(const [n,to] of listed.slice(0,3).entries()){
  await home(page,'#papers');
  const link=page.locator(`#papers a[href="${to}"]`);await link.scrollIntoViewIfNeeded();
  const before=await page.evaluate(()=>scrollY),mounted=await counters(page);
  await link.click();await page.waitForFunction(h=>location.hash===h&&document.querySelector('.page h1'),to);
  if(!n){
   const gone=await counters(page);
   check(`${size} leaving home disposes the opening`,gone.disposals-mounted.disposals===1&&await page.locator('.ns-field,.ns-stage').count()===0,JSON.stringify(gone));
   const after=await quiet(page,800);
   check(`${size} nothing the opening owned keeps running once left`,!after.frames&&!after.draws&&!after.svg&&(await counters(page)).stray===0,JSON.stringify(after));
   check(`${size} opened from the list, the back link says Back`,(await page.locator('.page [data-back]').textContent())==='Back');
  }
  await page.locator('.page [data-back]').click();
  await page.waitForFunction(()=>location.hash==='#papers'&&document.querySelector('#opening')?.dataset.heroState==='live');
  await page.waitForTimeout(200);
  const after=await page.evaluate(()=>scrollY),back=await counters(page);
  check(`${size} Back from ${to} returns to the list, on the link`,Math.abs(after-before)<4&&await page.evaluate(h=>document.activeElement?.getAttribute('href')===h,to),`scroll ${before} → ${after}`);
  check(`${size} Back from ${to} mounts the opening once, without the masthead`,back.mounts-mounted.mounts===1&&back.mounts-back.disposals===1&&await page.locator('.site-header').count()===0,JSON.stringify(back));
 }
 const one=await page.evaluate(()=>({stages:document.querySelectorAll('.ns-stage').length,fields:document.querySelectorAll('.ns-field').length,live:window.__probe.contexts.filter(c=>c.type==='webgl2'&&!c.context.isContextLost()).length,stray:window.__probe.stray}));
 check(`${size} after three round trips one stage, one sky and one live WebGL2 context remain, and nothing draws off the page`,one.stages===1&&one.fields===1&&one.live===1&&one.stray===0,JSON.stringify(one));
 // Arriving fresh, the back link leads to the index.
 await page.goto(base+'#project/forgetting',{waitUntil:'networkidle'});
 await page.evaluate(()=>sessionStorage.removeItem('origin'));await page.reload({waitUntil:'networkidle'});
 check(`${size} a page opened directly offers All work`,(await page.locator('.page [data-back]').textContent())==='All work');
 await page.locator('.page [data-back]').click();await page.waitForSelector('#timeline .rows');
 check(`${size} All work opens the index`,await page.locator('h1').textContent()==='All work');

 // The index: every piece of work by year, with its aliases.
 await page.goto(base+'#timeline',{waitUntil:'networkidle'});
 check(`${size} the index lists all work, current work first, by year`,await page.locator('#timeline .rows li').count()===works.length&&await page.locator('h1').count()===1&&await page.locator('.site-header').count()===1&&(await page.locator('.year-group .label').allTextContents())[0]==='2026');
 await noOverflow(page,`${size} #timeline`);
 for(const [hash,id] of [['now','y2026'],['past','y2025']]){
  await page.goto(base+'#'+hash,{waitUntil:'networkidle'});await page.waitForTimeout(150);
  check(`${size} #${hash} opens the index at ${id}`,Math.abs(await top(page,'#'+id))<120&&await page.locator('#timeline').count()===1);
 }
 await page.goto(base+'#frontier',{waitUntil:'networkidle'});
 check(`${size} #frontier opens the index`,await page.locator('#timeline').count()===1);
 await page.goto(base+'#work/nothing',{waitUntil:'networkidle'});
 check(`${size} an unknown page says so, with one h1 and the masthead`,await page.locator('h1').count()===1&&/couldn’t find/.test(await page.locator('h1').textContent()));
 await page.goto(base+'#papers',{waitUntil:'networkidle'});await page.waitForTimeout(300);
 check(`${size} #papers opened directly lands on Papers without the masthead`,Math.abs(await top(page,'#papers'))<120&&await page.locator('.site-header').count()===0);
 await page.goto(base+'#work/spectral-bounds',{waitUntil:'networkidle'});
 check(`${size} a paper's page: the masthead marks Papers, Related names the companion paper`,(await page.locator('.site-header [aria-current]').textContent())==='Papers'&&(await page.locator('.related a').textContent())===byRoute['work/gain-graphs'].title);
 // Cite: copies the BibTeX entry and says so; nothing navigates.
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await home(page,'#papers');
 for(const w of papers){
  const d=page.locator(`#papers details.cite[data-cite="${w.id}"]`);await d.scrollIntoViewIfNeeded();
  await d.locator('summary').click();await page.waitForTimeout(150);
  const got=await page.evaluate(()=>navigator.clipboard.readText()),said=await page.locator('[role=status]').textContent(),copied=await d.locator('summary').evaluate(e=>'copied' in e.dataset);
  check(`${size} Cite copies the BibTeX entry for ${w.short} and announces it`,got===bibtex(w)&&said===`BibTeX for ${w.title} copied.`&&copied&&await d.evaluate(e=>!e.open),JSON.stringify({said,copied}));
 }
 await page.locator('#papers').evaluate(e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-24,behavior:'instant'}));await page.waitForTimeout(200);
 await page.locator('#papers details.cite').first().locator('summary').click();await page.waitForTimeout(150);
 await shot(page,`publications-cite-${width}`);
 await noOverflow(page,`${size} Papers with Cite`);
 // The CV: one h1, every paper, About links to it, the masthead marks About; printed, one or two A4 pages.
 await page.goto(base+'#cv',{waitUntil:'networkidle'});
 const cvFacts=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,name:document.querySelector('h1').textContent,refs:document.querySelectorAll('.cv-refs li').length,current:document.querySelector('.site-header [aria-current]')?.textContent,title:document.title,print:!document.querySelector('[data-print-page]').hidden}));
 check(`${size} #cv renders: one h1, the publications, its own title, About marked`,cvFacts.h1===1&&cvFacts.name==='Navish Kumar'&&cvFacts.refs===papers.length&&cvFacts.current==='About'&&cvFacts.title==='CV · Navish Kumar'&&cvFacts.print,JSON.stringify(cvFacts));
 await noOverflow(page,`${size} #cv`);
 await shot(page,`cv-screen-${width}`);
 if(width>height&&shots){
  await page.emulateMedia({media:'print'});
  const hidden=await page.evaluate(()=>['.site-header','.site-footer','[data-print-page]'].every(s=>{const e=document.querySelector(s);return !e||getComputedStyle(e).display==='none';}));
  await page.pdf({path:`${shots}/cv.pdf`,format:'A4',printBackground:true});
  await page.emulateMedia({media:'screen'});
  check(`${size} printed, the CV hides the masthead, footer and print button`,hidden);
 }
 // A copy with no clipboard shows the entry, selected.
 {
  const bare=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
  await bare.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:undefined});});
  const p=await bare.newPage();await p.goto(base+'#papers',{waitUntil:'networkidle'});await p.waitForTimeout(300);
  const d=p.locator('#papers details.cite').first();await d.locator('summary').click();await p.waitForTimeout(150);
  const f=await d.evaluate(e=>({open:e.open,selected:getSelection().toString()===e.querySelector('pre').textContent}));
  check(`${size} without a clipboard, Cite shows the entry selected`,f.open&&f.selected,JSON.stringify(f));
  await bare.close();
 }
 check(`${size} no page errors, console errors or failed requests`,!problems.length,problems.join('; '));
 await context.close();

 // Reduced motion and missing WebGL: a still per sentence, every stop and the slider still work, nothing moves on its own.
 for(const [label,engine,options] of [['reduced motion',browser,{reducedMotion:'reduce'}],['without WebGL',noGL,{}]]){
  const ctx=await engine.newContext({viewport:{width,height},deviceScaleFactor:1,...options});
  await ctx.addInitScript(probe);
  const still=await ctx.newPage(),stillProblems=watch(still);
  await home(still);
  if(label==='without WebGL'){
   check(`${size} this browser really has no WebGL`,await still.evaluate(()=>!document.createElement('canvas').getContext('webgl2')&&!document.createElement('canvas').getContext('webgl')));
   check(`${size} without WebGL the sky is drawn in 2D`,await still.evaluate(()=>window.__probe.contexts.some(c=>c.type==='2d'&&c.canvas.closest('.ns-field'))));
  }
  const pictures=new Set();
  for(const [i,t] of stops.entries()){
   await at(still,t);await still.waitForTimeout(400);
   const o=await shown(still),want=i;
   check(`${size} ${label}: stop ${i} shows its line alone`,o[want]===1&&o.filter(x=>x>0).length===1,o.join());
   pictures.add(await sky(still));
  }
  check(`${size} ${label}: the drawing differs across the stops`,pictures.size>=5,String(pictures.size));
  await sentences(still,size,label);
  await at(still,question);await settle(still);
  const before=await sky(still);
  await still.locator('#opening .ns-distance input').focus();await still.keyboard.press('Home');await still.waitForTimeout(400);
  check(`${size} ${label}: the slider changes the sky`,await sky(still)!==before);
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
 const read=await bare.evaluate(()=>{const seen=s=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).length;return {works:seen('#research .works h3'),prints:seen('#research .ns-print img'),cite:seen('details.cite'),papers:seen('#papers .paper .title'),about:seen('#about p')};});
 check(`${size} without JavaScript the four works with their prints, Papers with Cite, and About read`,read.works===4&&read.prints===4&&read.cite===papers.length&&read.papers===papers.length&&read.about===3,JSON.stringify(read));
 await bare.evaluate(()=>document.querySelector('#silent-memory').scrollIntoView());await shot(bare,`nojs-research-${width}`);
 await noOverflow(bare,`${size} without JavaScript`);
 await plain.close();
}
await browser.close();await noGL.close();
console.log(failures?`${failures} check(s) failed`:'All checks passed');
process.exit(failures?1:0);
