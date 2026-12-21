// End-to-end check of the main page and its research routes in a real browser.
// Usage: node scripts/page_e2e.mjs [--url http://127.0.0.1:8765/] [--shots /tmp/review]
// Needs a static server at --url (npm run serve) and Playwright with Chromium.
// The opening runs on software WebGL2; a second browser without WebGL checks its SVG sky.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {beats,statement,headline} from '../modules/fieldnotes.mjs';
import {chapters,status,pattern} from '../modules/chapters.mjs';
import {bibtex} from '../modules/cite.mjs';
import {works,papers,earlier,built,byRoute} from '../modules/content.mjs';
import {memoryBeats,pictures} from '../modules/render.mjs';
import {published} from '../tests/published.mjs';
import {restShare,charted} from '../hero/figure-models.mjs';
// The opening's own score: the landing, the end and one hold per sentence (the last is the statement).
import {stops,end,rest} from '../hero/score.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const base=arg('url','http://127.0.0.1:8765/').replace(/\/?$/,'/'),shots=arg('shots',null);
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
// The lines in the order the opening shows them: the statement at the landing, the seven sentences, the statement again.
const lines=[statement,...beats];
const order=[0,...beats.map((_,i)=>i+1),0].join();
const question=stops[beats.length-1];
let failures=0;
function check(name,ok,detail=''){console.log(`${ok?'PASS':'FAIL'} ${name}${ok||!detail?'':' — '+detail}`);if(!ok)failures++;}

// Any request that fails, any page error and any console error is a failure (the designer's figure files
// are all in place, so a 404 for one is a failure too).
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
// The Research section in consecutive viewport steps from its top until Publications (viewport captures:
// a full-page capture smears sticky and fixed elements).
async function ledgerShots(page,width){
 if(!shots)return;
 const {from,to,h}=await page.evaluate(()=>({from:document.querySelector('#research').getBoundingClientRect().top+scrollY-24,to:document.querySelector('#papers').getBoundingClientRect().top+scrollY,h:innerHeight}));
 for(let y=from,n=1;y<to;y+=h-64,n++){await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await page.waitForTimeout(350);await shot(page,`research-${width}-${String(n).padStart(2,'0')}`);}
}
const top=(page,sel)=>page.locator(sel).evaluate(el=>Math.round(el.getBoundingClientRect().top));
const visible=(page,sel)=>page.locator(sel).evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&r.bottom>0&&r.top<innerHeight;}));


// The three live instruments (hero/instruments.mjs) in a host figure: each answers its gesture by keyboard and by
// drag, and its readout shows the exact value hero/figure-models.mjs computes at known positions.
const percent=x=>Number((100*x).toFixed(x>0&&x<.001?Math.ceil(-Math.log10(x*100))+1:2))+'%';
const lightText=a=>{const r=restShare(a);return 'the rest holds '+(a===1?'exactly '+percent(r.lower):'between '+percent(r.lower)+' and '+percent(r.upper))+' of the light';};
// Greedy sighting moves for the majority chart: toward 9 charted stars or toward 4.
function plan(rows,goal){
 rows=rows.map(r=>[...r]);const moves=[],votes=r=>{const v=Array(10).fill(0);for(const x of r)for(const i of x)v[i]++;return v;};
 const score=r=>{const c=charted(r),v=votes(r);return goal===9?c*100-v.filter(n=>n===3).length:-c*100+v.filter(n=>n===3).length-v.filter(n=>!n).length;};
 for(let n=0;n<40&&charted(rows)!==goal;n++){
  let best=null;
  for(let o=0;o<3;o++)for(let k=0;k<6;k++)for(let t=0;t<10;t++){if(rows[o].includes(t))continue;const r=rows.map(x=>[...x]);r[o][k]=t;const sc=score(r);if(!best||sc>best.sc)best={sc,o,from:rows[o][k],t,r};}
  moves.push([best.o,best.from,best.t]);rows=best.r;
 }
 return moves;
}
const readout=async fig=>{await fig.page().evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));return fig.locator('output').textContent();};
async function rowsOf(fig){
 const labels=await fig.locator('.ni-dot').evaluateAll(b=>b.map(e=>e.getAttribute('aria-label')));
 const rows=[[],[],[]];for(const l of labels){const [,o,s]=l.match(/Observer (\d), star (\d+)/);rows[o-1].push(s-1);}return rows;
}
const press=async(page,key)=>{await page.keyboard.press(key);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
async function sightingByKeyboard(page,fig,[o,from,to]){
 await fig.locator('.ni-dot[tabindex="0"]').focus();
 for(let i=0;i<18;i++){const l=await page.evaluate(()=>document.activeElement.getAttribute('aria-label'));if(l.startsWith(`Observer ${o+1}, star ${from+1},`))break;await press(page,'ArrowRight');}
 await press(page,'Enter');
 for(let i=0;i<10;i++){await press(page,'ArrowRight');const l=await page.evaluate(()=>document.activeElement.getAttribute('aria-label'));if(l.includes(`Move to star ${to+1},`))break;}
 await press(page,'Enter');
}
async function drag(page,from,to,steps=12){await page.mouse.move(from.x,from.y);await page.mouse.down();for(let i=1;i<=steps;i++)await page.mouse.move(from.x+(to.x-from.x)*i/steps,from.y+(to.y-from.y)*i/steps);await page.mouse.up();await page.waitForTimeout(120);}
const centre=async loc=>{const b=await loc.boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2};};
async function instruments(page,label,scope){
 const results={};
 // Pointers: the ring starts at q = 2; End and Home are q = 2 and −1; between the stars both weights are positive.
 {const fig=page.locator(`${scope} figure[data-figure=pointers]`);await fig.scrollIntoViewIfNeeded();await page.waitForTimeout(250);
  const ring=fig.getByRole('slider',{name:'Prediction position'}),stage=fig.locator('.ni-stage'),box=await stage.boundingBox();
  const start=await readout(fig);
  await ring.focus();await page.keyboard.press('Home');const home=await readout(fig);
  for(let i=0;i<30;i++)await page.keyboard.press('ArrowRight');const mid=await readout(fig),midNow=await ring.getAttribute('aria-valuenow');
  await page.keyboard.press('End');const end=await readout(fig);
  const heights=new Set();heights.add(Math.round((await fig.boundingBox()).height));
  // Drag the ring from q = 2 to between the stars, then past the second star to the end of its range.
  await drag(page,await centre(ring),{x:box.x+.4*box.width,y:(await centre(ring)).y});const dragged=await readout(fig),q=+await ring.getAttribute('aria-valuenow');
  heights.add(Math.round((await fig.boundingBox()).height));
  await drag(page,await centre(ring),{x:box.x+box.width-4,y:(await centre(ring)).y});const back=await readout(fig);
  const pos=t=>t.match(/weights (\S+) and (\S+)/).slice(1).map(x=>+x.replace('−','-'));
  const ok=start==='weights −1.00 and 2.00'&&home==='weights 2.00 and −1.00'&&midNow==='0.5'&&mid==='weights 0.50 and 0.50'&&end==='weights −1.00 and 2.00'&&q>0&&q<1&&pos(dragged).every(x=>x>0)&&back==='weights −1.00 and 2.00';
  check(`${label} pointers: keyboard and drag move the ring; −1.00 and 2.00 at q = 2, both positive between the stars`,ok,JSON.stringify({start,home,mid,midNow,end,dragged,q,back}));
  results.pointersHeights=[...heights];}
 // Light: exactly 30% at power 1, the exact interval elsewhere, by keyboard and by drag.
 {const fig=page.locator(`${scope} figure[data-figure=light]`);await fig.scrollIntoViewIfNeeded();await page.waitForTimeout(250);
  const sky=fig.getByRole('slider'),start=await readout(fig);
  await sky.focus();await page.keyboard.press('PageDown');const low=await readout(fig);
  await page.keyboard.press('Home');const home=await readout(fig);
  await page.keyboard.press('ArrowUp');const up=await readout(fig),upNow=+await sky.getAttribute('aria-valuenow');
  const box=await fig.locator('.ni-stage').boundingBox();
  await drag(page,{x:box.x+box.width/2,y:box.y+box.height*.7},{x:box.x+box.width/2,y:box.y+box.height*.45});
  const dragged=await readout(fig),a=+await sky.getAttribute('aria-valuenow');
  await page.keyboard.press('PageDown');
  const ok=start===lightText(1)&&start==='the rest holds exactly 30% of the light'&&low==='the rest holds between 49.61% and 90.78% of the light'&&home===start&&upNow===1.1&&up===lightText(1.1)&&a>1.5&&dragged===lightText(a);
  check(`${label} light: exactly 30% at power 1, the exact interval away from it, by keyboard and by drag`,ok,JSON.stringify({start,low,home,up,upNow,dragged,a}));}
 // Majority: within 4 to 9 always; both ends reached by keyboard; a drag moves a sighting.
 {const fig=page.locator(`${scope} figure[data-figure=majority]`);await fig.scrollIntoViewIfNeeded();await page.waitForTimeout(250);
  const count=async()=>+(await readout(fig)).match(/charted: (\d+) of 10/)[1],seen=[await count()];
  for(const goal of [4,9]){for(const m of plan(await rowsOf(fig),goal)){await sightingByKeyboard(page,fig,m);seen.push(await count());}results['reached'+goal]=await count();}
  // From 9, drag one sighting (a dot) to a star its observer does not see: the chart changes and stays in range.
  const rows=await rowsOf(fig),[o,from,to]=plan(rows,4)[0];
  const dot=fig.locator('.ni-dot').nth(rows.slice(0,o).reduce((n,r)=>n+r.length,0)+rows[o].indexOf(from));
  const box=await fig.locator('.ni-stage').boundingBox(),star=[[.22,.25],[.46,.205],[.76,.245],[.135,.51],[.36,.445],[.59,.385],[.854,.46],[.285,.705],[.54,.64],[.745,.695]][to];
  await drag(page,await centre(dot),{x:box.x+star[0]*box.width,y:box.y+star[1]*box.height});
  const afterDrag=await count(),moved=JSON.stringify(await rowsOf(fig))!==JSON.stringify(rows);seen.push(afterDrag);
  const text=await readout(fig);
  check(`${label} majority: both ends, 4 and 9, reached by keyboard; a drag moves a sighting; the count stays within 4 to 9`,results.reached4===4&&results.reached9===9&&moved&&afterDrag===8&&seen.every(n=>n>=4&&n<=9)&&text===`charted: ${afterDrag} of 10 (4 to 9 possible)`,JSON.stringify({seen,moved,text}));
  // Leave it at the extreme for the record.
  for(const m of plan(await rowsOf(fig),9))await sightingByKeyboard(page,fig,m);
  await press(page,'Escape');}
 return results;
}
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

 // #research lands on Research; an unknown #chapter/<slug> too; a known one opens its page at #work/<slug>.
 for(const hash of ['#research','#chapter/none']){
  await home(page,hash);
  const y=await top(page,'#research');
  check(`${size} ${hash} lands on Research`,y>=0&&y<120&&await page.title()===headline,`${y}`);
 }
 for(const c of chapters){
  await page.goto(base+'#chapter/'+c.slug,{waitUntil:'networkidle'});await page.waitForSelector('.page h1');
  check(`${size} #chapter/${c.slug} opens its page at #work/${c.slug}`,page.url().endsWith('#work/'+c.slug)&&(await page.locator('h1').textContent())===c.title);
 }
 await home(page,'#research');
 // The ledger: the kept line is each entry's title and its one link; what is lost beside it.
 const ledger=await page.locator('#research .ledger-entry').evaluateAll(els=>els.map(e=>({id:e.id,keeps:e.querySelector('h4').textContent,links:e.querySelectorAll('a').length,href:e.querySelector('h4 a').getAttribute('href'),tag:e.querySelector('.lost .tag').textContent,dot:getComputedStyle(e.querySelector('h4'),'::before').backgroundColor})));
 const want=[...chapters.map(c=>({id:c.slug,keeps:c.keeps,href:'#work/'+c.slug,tag:'It loses'})),...earlier.map(w=>({id:'l-'+w.id,keeps:w.ledger.plain?w.title:w.ledger.keeps,href:'#'+w.routes[0],tag:w.ledger.loses?'It loses':'Found'}))];
 check(`${size} Research is a ledger: ${want.length} entries, the kept line the title and the one link, then what is lost or found`,JSON.stringify(ledger.map(({id,keeps,href,tag})=>({id,keeps,href,tag})))===JSON.stringify(want)&&ledger.every(e=>e.links===1),JSON.stringify(ledger.map(e=>e.keeps)));
 check(`${size} vermilion marks every kept line and nothing in the plain entry`,ledger.filter(e=>e.dot==='rgb(224, 69, 43)').length===want.length-earlier.filter(w=>w.ledger.plain).length,JSON.stringify(ledger.map(e=>e.dot)));
 check(`${size} the current entries carry their question, open question and status; no working titles on home`,
  JSON.stringify(await page.locator('#research .ledger-entry .kept .question').allTextContents())===JSON.stringify(chapters.map(c=>c.question))&&
  (await page.locator('#research .ledger-entry .open').count())===4&&
  (await page.locator('#research .ledger-entry .meta').allTextContents()).slice(0,4).every(t=>t===status)&&
  !(await page.locator('#research').textContent()).includes(chapters[0].title));
 check(`${size} Built lists the systems, each linking to its page`,JSON.stringify(await page.locator('#research .built a[data-work]').allTextContents())===JSON.stringify(built.map(w=>w.title)));
 // Clicking anywhere on an entry's text follows its one link.
 {const para=page.locator('#l-natural-gradient .lost p:not(.tag)').first();await para.scrollIntoViewIfNeeded();const box=await para.boundingBox();await page.mouse.click(box.x+20,box.y+5);
  await page.waitForSelector('.page h1');check(`${size} the whole entry is the link's target`,page.url().endsWith('#work/natural-gradient'));}
 // The four figures, with the real files: memory live on the shared WebGL surface, the other three live
 // instruments on their own plates, each with a caption line and a readout.
 await home(page,'#research');
 for(const id of chapters.map(c=>c.slug)){await page.locator('#'+id+' figure').scrollIntoViewIfNeeded();await page.waitForTimeout(250);}
 await page.waitForTimeout(600);
 const figs=await page.locator('#research figure[data-figure]').evaluateAll(els=>els.map(e=>({slug:e.dataset.figure,live:e.classList.contains(e.dataset.figure==='memory'?'nf-live':'ni-live'),h:Math.round(e.getBoundingClientRect().height),img:e.querySelector('picture img')?.naturalWidth||0,canvas:e.querySelectorAll('canvas').length,caption:e.querySelector(':scope>figcaption')?.firstChild?.textContent.trim()||'',out:e.querySelector('output')?.textContent||'',inside:e.closest('.ledger-entry')?.id})));
 check(`${size} the four figures mount: memory live, three instruments live on their plates, each with a caption and a readout`,
  figs.length===4&&figs.map(f=>f.slug).join()==='memory,pointers,light,majority'&&figs.every(f=>f.live&&f.h>150&&f.inside===chapters.find(c=>c.figure===f.slug).slug)&&figs.slice(1).every(f=>f.img>0&&f.canvas===1&&f.caption&&f.out),JSON.stringify(figs));
 const atRest=await quiet(page,900);
 check(`${size} the instruments are at rest: no frames, no draws while nothing moves`,!atRest.frames&&!atRest.draws2d,JSON.stringify(atRest));
 const played=await instruments(page,size,'#research');
 check(`${size} the pointers figure keeps its height while its caption changes`,played.pointersHeights.length===1,JSON.stringify(played.pointersHeights));
 // The readout and caption lines fit the column: no line wider than the figure.
 const fit=await page.locator('#research figure.ni-live').evaluateAll(els=>els.map(f=>{const w=f.getBoundingClientRect().width,o=f.querySelector('output');return {slug:f.dataset.figure,fits:[...f.querySelectorAll(':scope>figcaption>*')].every(e=>e.scrollWidth<=w+1),outLines:Math.round(o.getBoundingClientRect().height/parseFloat(getComputedStyle(o).lineHeight))};}));
 check(`${size} each readout is one line and every caption line fits the column`,fit.every(f=>f.fits&&f.outLines===1),JSON.stringify(fit));
 const gl=await page.evaluate(()=>({webgl2:window.__probe.contexts.filter(c=>c.type==='webgl2'&&!c.context.isContextLost()).length,opening:!!document.querySelector('#opening .ns-field'),memory:!!document.querySelector('figure[data-figure=memory].nf-live'),instruments:document.querySelectorAll('figure.ni-live').length}));
 check(`${size} one WebGL2 context with the opening and memory both mounted (the instruments draw in 2D)`,gl.webgl2===1&&gl.opening&&gl.memory&&gl.instruments===3,JSON.stringify(gl));
 const off=await counters(page);
 check(`${size} no figure has drawn while off screen`,off.off2d===0&&off.stray===0,JSON.stringify(off));
 // "Why?" opened beside a live figure leaves the figure where it was (desktop) and the same size (both).
 for(const c of chapters.slice(1)){
  const e=page.locator('#'+c.slug);await e.scrollIntoViewIfNeeded();
  const where=()=>e.evaluate(el=>{const f=el.querySelector('figure').getBoundingClientRect(),t=el.getBoundingClientRect();return {top:Math.round(f.top-t.top),w:Math.round(f.width),h:Math.round(f.height),out:el.querySelector('output').textContent};});
  const before=await where();await e.locator('details.why summary').click();await page.waitForTimeout(300);const after=await where();
  await e.locator('details.why summary').click();await page.waitForTimeout(200);
  check(`${size} ${c.slug}: “Why?” opens without moving or resizing the live figure${width>height?'':' (below it on a phone)'}`,(width>height?after.top===before.top:true)&&after.w===before.w&&after.h===before.h&&after.out===before.out,JSON.stringify({before,after}));
 }
 // The four entries at rest for the record: pointers at q = 2, light at power 1/2, majority at 9.
 for(const c of chapters){await page.evaluate(id=>{const e=document.getElementById(id);scrollTo({top:e.getBoundingClientRect().top+scrollY-(innerWidth>800?24:12),behavior:'instant'});},c.slug);await page.waitForTimeout(450);await shot(page,`entry-${c.slug}-${width}`);
  if(width<height){await page.locator('#'+c.slug+' figure').evaluate(f=>{const r=f.getBoundingClientRect();scrollBy(0,r.bottom-innerHeight+12);});await page.waitForTimeout(350);await shot(page,`entry-${c.slug}-figure-${width}`);}}
 const place=await page.evaluate(()=>{const e=document.querySelector('#silent-memory'),f=e.querySelector('figure').getBoundingClientRect(),k=e.querySelector('.kept').getBoundingClientRect(),l=e.querySelector('.lost').getBoundingClientRect();return {underKept:f.top>=k.bottom-1&&Math.abs(f.left-k.left)<2,besideLost:l.left>f.right,height:Math.round(e.getBoundingClientRect().height)};});
 check(`${size} the figure sits ${width>height?'under what is kept, beside what is lost':'below the text, full width'}`,width>height?place.underKept&&place.besideLost&&place.height<height:place.underKept&&!place.besideLost,JSON.stringify(place));
 check(`${size} Publications lists every paper newest first, his name marked in each`,
  JSON.stringify(await page.locator('#papers .paper .title').allTextContents())===JSON.stringify(papers.map(w=>w.title))&&
  await page.locator('#papers .me').count()===papers.length);
 await ledgerShots(page,width);
 // Leaving home disposes the four figures along with the opening, and nothing it owned keeps drawing.
 await page.locator('#research .built a[data-work]').first().click();await page.waitForSelector('.page h1');
 await page.waitForTimeout(300);
 const left=await quiet(page,800);
 check(`${size} leaving home disposes every figure: no live figure, nothing drawing off the page`,await page.locator('.nf-live,.ni-live,.ns-field').count()===0&&!left.draws&&!left.frames&&(await counters(page)).stray===0,JSON.stringify(left));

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
 for(const route of [...published,...chapters.map(c=>'work/'+c.slug)]){
  const w=byRoute[route];
  await page.goto(base+'#'+route,{waitUntil:'networkidle'});await page.waitForSelector('.page h1');
  const facts=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,title:document.querySelector('h1').textContent,focused:document.activeElement?.tagName,doc:document.title,header:document.querySelectorAll('.site-header').length,nav:[...document.querySelectorAll('nav[aria-label=Primary] a')].map(a=>a.textContent).join(),height:document.documentElement.scrollHeight,brief:!!document.querySelector('.brief p'),og:document.querySelector('meta[property="og:title"]').content,desc:document.querySelector('meta[name=description]').content,ld:document.getElementById('route-data')?.textContent||''}));
  check(`${size} #${route} opens “${w.short||w.title}” on the page template`,facts.h1===1&&facts.title===w.title&&facts.focused==='H1'&&facts.header===1&&facts.nav==='Research,Papers,About'&&facts.brief,JSON.stringify(facts));
  check(`${size} #${route} has its own title, description and Open Graph`,facts.doc.startsWith(w.title)&&facts.og===facts.doc&&facts.desc.length>40&&(w.kind!=='paper'||JSON.parse(facts.ld)['@type']==='ScholarlyArticle'),facts.doc);
  check(`${size} #${route} is no longer than it needs to be`,facts.height<(width>height?3400:5200),String(facts.height));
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
 // The four current pages: kept and lost lead, the figure at column width (memory live), In brief with
 // displayed mathematics, the open question and the status, previous and next.
 for(const c of chapters){
  await page.goto(base+'#work/'+c.slug,{waitUntil:'networkidle'});
  await page.locator('.plate-row figure').scrollIntoViewIfNeeded();await page.waitForTimeout(500);
  const f=await page.evaluate(()=>{const fig=document.querySelector('.plate-row figure'),col=document.querySelector('.brief>div').getBoundingClientRect(),r=fig.getBoundingClientRect();
   return {slug:fig.dataset.figure,live:fig.classList.contains(fig.dataset.figure==='memory'?'nf-live':'ni-live'),out:fig.querySelector('output')?.textContent,img:fig.querySelector('picture img')?.naturalWidth||0,width:Math.round(r.width),col:Math.round(col.width),left:Math.round(r.left-col.left),
    lead:!!document.querySelector('.lead .keeps-title'),math:document.querySelectorAll('.brief .math').length,open:document.querySelector('.open-question p')?.textContent,status:document.querySelector('.open-question .status')?.textContent,pager:document.querySelectorAll('.pager a').length};});
  check(`${size} #work/${c.slug}: kept and lost, the figure live at column width, In brief with displayed mathematics, Open, status, pager`,
   f.slug===c.figure&&f.live&&(c.figure==='memory'||f.img>0&&f.out)&&f.left===0&&Math.abs(f.width-Math.min(f.col,width))<=2&&f.lead&&f.math===1&&f.open===c.open&&f.status==='Under review. Details on publication.'&&f.pager>=1,JSON.stringify(f));
  if(c.slug==='signed-drift'){
   // A current page's instrument answers there too; the record at both sizes, the ring dragged to q = 2.
   const fig=page.locator('.plate-row figure');await fig.getByRole('slider',{name:'Prediction position'}).focus();await page.keyboard.press('Home');const h=await readout(fig);await page.keyboard.press('End');const e=await readout(fig);
   check(`${size} #work/signed-drift: its instrument answers the keyboard on the page`,h==='weights 2.00 and −1.00'&&e==='weights −1.00 and 2.00',JSON.stringify({h,e}));
   await page.evaluate(()=>document.activeElement.blur());await page.evaluate(()=>{const f=document.querySelector('.plate-row figure').getBoundingClientRect();scrollBy(0,f.top-Math.max(16,(innerHeight-f.height)/2));});await page.waitForTimeout(500);await shot(page,`work-signed-drift-figure-${width}`);
  }
  if(c.slug==='silent-memory'){
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(200);await shot(page,`work-top-${width}`);
   await page.locator('.plate-row figure').scrollIntoViewIfNeeded();await page.evaluate(()=>scrollBy(0,-90));await page.waitForTimeout(900);await shot(page,`work-figure-${width}`);
   // Moving to the next current page disposes this page's memory figure.
   await page.locator('.pager a[rel=next]').click();await page.waitForSelector('.plate-row figure[data-figure=pointers]');await page.waitForTimeout(300);
   const after=await quiet(page,600);
   check(`${size} the next page disposes the memory figure and mounts its own`,await page.locator('.nf-live').count()===0&&await page.locator('.plate-row figure.ni-live').count()===1&&!after.draws&&(await counters(page)).stray===0,JSON.stringify(after));
  }
 }
 await page.goto(base+'#work/spectral-bounds',{waitUntil:'networkidle'});
 check(`${size} an earlier paper's page leads with what it keeps and loses`,(await page.locator('.lead .keeps-title').textContent())==='One eigenvalue.'&&(await page.locator('.lead .lost .tag').textContent())==='It loses');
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
 const listed=await page.locator('#research .ledger-entry h4 a').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
 for(const [n,to] of listed.slice(4,7).entries()){
  await home(page,'#earlier');
  const link=page.locator(`#research a[href="${to}"]`);await link.scrollIntoViewIfNeeded();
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
  await page.waitForFunction(()=>location.hash==='#earlier'&&document.querySelector('#opening')?.dataset.heroState==='live');
  await page.waitForTimeout(200);
  const after=await page.evaluate(()=>scrollY),back=await counters(page);
  check(`${size} Back from ${to} returns to the list, on the link`,Math.abs(after-before)<4&&await page.evaluate(h=>document.activeElement?.getAttribute('href')===h,to),`scroll ${before} → ${after}`);
  check(`${size} Back from ${to} mounts the opening once, without the masthead`,back.mounts-mounted.mounts===1&&back.mounts-back.disposals===1&&await page.locator('.site-header').count()===0,JSON.stringify(back));
 }
 const one=await page.evaluate(()=>({stages:document.querySelectorAll('.ns-stage').length,canvases:[...document.querySelectorAll('canvas')].filter(c=>!c.closest('figure[data-figure]')).length,figures:Math.max(...[...document.querySelectorAll('figure[data-figure]')].map(f=>f.querySelectorAll('canvas').length)),live:window.__probe.contexts.filter(c=>c.type==='webgl2'&&!c.context.isContextLost()).length,stray:window.__probe.stray}));
 check(`${size} after three round trips one stage, one opening canvas, at most one canvas per figure and one live WebGL2 context remain, and nothing draws off the page`,one.stages===1&&one.canvases===1&&one.figures<=1&&one.live===1&&one.stray===0,JSON.stringify(one));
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
 check(`${size} #papers opened directly lands on Publications without the masthead`,Math.abs(await top(page,'#papers'))<120&&await page.locator('.site-header').count()===0);
 // "Why?": opens and closes by mouse and by keyboard, in place, never navigates; its mathematics stays in the column.
 await home(page,'#research');
 for(const id of [...chapters.map(c=>c.slug),'l-natural-gradient','l-spectral-bounds']){
  const d=page.locator(`#${id} details.why`),s=d.locator('summary');
  await s.scrollIntoViewIfNeeded();
  const hash=await page.evaluate(()=>location.hash);
  await s.click();await page.waitForTimeout(400);
  const opened=await d.evaluate(e=>e.open&&e.querySelector('.why-body').checkVisibility()&&e.querySelector('.why-body').getBoundingClientRect().height>40&&!!e.querySelector('math[display=block]'));
  const box=await d.evaluate(e=>{const m=e.querySelector('math[display=block]').getBoundingClientRect(),c=e.closest('.lost').getBoundingClientRect();return m.left>=c.left-1&&m.right<=c.right+1;});
  await d.locator('.why-body p').first().click();
  await s.click();await page.waitForTimeout(400);
  const closed=await d.evaluate(e=>!e.open);
  await s.focus();await page.keyboard.press('Enter');const keyOpen=await d.evaluate(e=>e.open);
  await page.keyboard.press('Space');const keyClosed=await d.evaluate(e=>!e.open);
  const stayed=await page.evaluate(()=>location.hash)===hash&&await page.locator('.page').count()===0;
  check(`${size} ${id}: “Why?” opens and closes by mouse and keyboard, in place, without navigating`,opened&&box&&closed&&keyOpen&&keyClosed&&stayed,JSON.stringify({opened,box,closed,keyOpen,keyClosed,stayed}));
 }
 // The title still opens the page.
 await page.locator('#signed-drift h4 a').click();await page.waitForSelector('.page h1');
 check(`${size} the entry's title still opens its page`,await page.evaluate(()=>location.hash)==='#work/signed-drift');
 await home(page,'#research');
 check(`${size} the pattern is said once, after the current work`,await page.locator('.pattern').count()===1&&(await page.locator('.pattern').textContent())===pattern);
 for(const id of ['silent-memory','signed-drift']){
  await page.evaluate(id=>{const e=document.getElementById(id);scrollTo({top:e.getBoundingClientRect().top+scrollY-(innerWidth>800?24:12),behavior:'instant'});},id);await page.waitForTimeout(300);
  await shot(page,`why-${id}-closed-${width}`);
  await page.locator(`#${id} details.why summary`).click();await page.waitForTimeout(450);
  await page.evaluate(id=>{const e=document.querySelector(`#${id} details.why`);const r=e.getBoundingClientRect();if(r.bottom>innerHeight)scrollBy(0,r.bottom-innerHeight+24);},id);await page.waitForTimeout(200);
  await shot(page,`why-${id}-open-${width}`);
 }
 await noOverflow(page,`${size} home with “Why?” open`);
 // Every current page: Why it holds after the lead, with its displayed line, inside the column.
 for(const c of chapters){
  await page.goto(base+'#work/'+c.slug,{waitUntil:'networkidle'});
  const f=await page.evaluate(()=>{const s=document.querySelector('.why-holds'),m=s?.querySelector('math[display=block]'),col=s?.querySelector('div').getBoundingClientRect(),r=m?.getBoundingClientRect();
   return {label:s?.querySelector('.label').textContent,math:!!m,inside:!!m&&r.left>=col.left-1&&r.right<=col.right+1,order:!!s&&document.querySelector('.lead').compareDocumentPosition(s)===4&&s.compareDocumentPosition(document.querySelector('.brief'))===4,current:document.querySelector('.site-header [aria-current]')?.textContent};});
  check(`${size} #work/${c.slug}: Why it holds, its formula in the column, the masthead marks Research`,f.label==='Why it holds'&&f.math&&f.inside&&f.order&&f.current==='Research',JSON.stringify(f));
  await noOverflow(page,`${size} #work/${c.slug} with MathML`);
  if(c.slug==='sparse-cache'){await page.locator('.why-holds').evaluate(e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-90,behavior:'instant'}));await page.waitForTimeout(200);await shot(page,`why-holds-${c.slug}-${width}`);}
 }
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
 await noOverflow(page,`${size} Publications with Cite`);
 // The CV: one h1, every paper, About links to it, the masthead marks About; printed, one or two A4 pages.
 await page.goto(base+'#cv',{waitUntil:'networkidle'});
 const cvFacts=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,name:document.querySelector('h1').textContent,refs:document.querySelectorAll('.cv-refs li').length,current:document.querySelector('.site-header [aria-current]')?.textContent,title:document.title,print:!document.querySelector('[data-print]').hidden}));
 check(`${size} #cv renders: one h1, the publications, its own title, About marked`,cvFacts.h1===1&&cvFacts.name==='Navish Kumar'&&cvFacts.refs===papers.length&&cvFacts.current==='About'&&cvFacts.title==='CV · Navish Kumar'&&cvFacts.print,JSON.stringify(cvFacts));
 await noOverflow(page,`${size} #cv`);
 await shot(page,`cv-screen-${width}`);
 if(width>height&&shots){
  await page.emulateMedia({media:'print'});
  const hidden=await page.evaluate(()=>['.site-header','.site-footer','[data-print]'].every(s=>{const e=document.querySelector(s);return !e||getComputedStyle(e).display==='none';}));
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
  // The instruments: mounted, answering, at rest; under reduced motion no pulse.
  await still.goto(base+'#research',{waitUntil:'networkidle'});await still.waitForTimeout(400);
  for(const c of chapters){await still.locator('#'+c.slug+' figure').scrollIntoViewIfNeeded();await still.waitForTimeout(250);}
  check(`${size} ${label}: all four figures mount`,await still.locator('#research figure.nf-live').count()===1&&await still.locator('#research figure.ni-live').count()===3);
  const pulse=await still.locator('#research .ni-stage i').evaluateAll(els=>els.map(e=>getComputedStyle(e).animationName));
  if(options.reducedMotion)check(`${size} reduced motion: no instrument pulses`,pulse.every(n=>n==='none'),pulse.join());
  await instruments(still,`${size} ${label}`,'#research');
  const calm=await quiet(still,900),offNow=await counters(still);
  check(`${size} ${label}: the instruments are at rest afterwards and never drew off screen`,!calm.frames&&!calm.draws2d&&offNow.off2d===0,JSON.stringify({calm,offNow}));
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
 const read=await bare.evaluate(()=>{const seen=s=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).length;return {kept:seen('#research .ledger-entry h4 a'),lost:seen('#research .ledger-entry .lost p:not(.tag)'),built:seen('#research .built a'),beats:[...document.querySelectorAll('figure[data-figure=memory] [data-beat]')].filter(e=>e.checkVisibility()).map(e=>e.textContent),captions:[...document.querySelectorAll('#research figure[data-figure] picture+figcaption')].filter(e=>e.checkVisibility()).map(e=>e.textContent),pictures:seen('#research figure picture img'),papers:seen('#papers .paper .title'),about:seen('#about p')};});
 check(`${size} without JavaScript the ledger, its figure captions as text, Publications and About read`,read.kept===8&&read.lost>=16&&read.built===3&&JSON.stringify(read.beats)===JSON.stringify(memoryBeats)&&JSON.stringify(read.captions)===JSON.stringify(Object.values(pictures).map(p=>p[1]))&&read.pictures===3&&read.papers===papers.length&&read.about===3,JSON.stringify(read));
 await bare.evaluate(()=>document.querySelector('#silent-memory').scrollIntoView());await shot(bare,`nojs-ledger-${width}`);
 await bare.locator('#silent-memory details.why summary').click();await bare.waitForTimeout(500);
 const nojsWhy=await bare.evaluate(()=>{const d=document.querySelector('#silent-memory details.why');return {open:d.open,text:d.querySelector('.why-body').checkVisibility()&&d.querySelector('.why-body').textContent.length>200,math:document.querySelectorAll('math').length,cite:[...document.querySelectorAll('details.cite')].length};});
 check(`${size} without JavaScript “Why?” opens to readable text, the mathematics is MathML, and Cite is there`,nojsWhy.open&&nojsWhy.text&&nojsWhy.math>10&&nojsWhy.cite===papers.length,JSON.stringify(nojsWhy));
 await noOverflow(bare,`${size} without JavaScript`);
 await plain.close();
}
await browser.close();await noGL.close();
console.log(failures?`${failures} check(s) failed`:'All checks passed');
process.exit(failures?1:0);
