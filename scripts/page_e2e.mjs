// End-to-end check of the main page and its research routes in a real browser.
// Usage: node scripts/page_e2e.mjs [--url http://127.0.0.1:8765/] [--shots /tmp/review]
// Needs a static server at --url (npm run serve) and Playwright with Chromium.
// The films run on software WebGL2; a second browser has no WebGL. A hero/ file that is not in this checkout yet is
// left out of the failed-request check and named at the end.
import {createRequire} from 'node:module';
import {mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {statement,headline,role,onLine,places,path} from '../modules/fieldnotes.mjs';
import {four,status} from '../modules/four-works.mjs';
import {heading} from '../modules/render.mjs';
import {bibtex} from '../modules/cite.mjs';
import {works,papers,built,byRoute} from '../modules/content.mjs';
import {published} from '../tests/published.mjs';
import {films} from '../hero/films.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const base=arg('url','http://127.0.0.1:8765/').replace(/\/?$/,'/'),shots=arg('shots',null);
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
let failures=0;
function check(name,ok,detail=''){console.log(`${ok?'PASS':'FAIL'} ${name}${ok||!detail?'':' — '+detail}`);if(!ok)failures++;}

// Any request that fails, any page error and any console error is a failure.
const missing=new Set();
const absent=url=>{const f=/\/(hero\/[^?#]+)/.exec(url)?.[1];if(!f||existsSync(new URL('../'+f,import.meta.url)))return false;missing.add(f);return true;};
function watch(page){
 const problems=[];
 page.on('pageerror',e=>problems.push('pageerror: '+e.message));
 page.on('response',r=>{if(r.status()>=400&&!absent(r.url()))problems.push(`HTTP ${r.status()} ${r.url()}`);});
 page.on('requestfailed',r=>absent(r.url())||problems.push(`failed ${r.failure()?.errorText} ${r.url()}`));
 page.on('console',m=>{if(m.type()==='error'&&!absent(m.location().url)&&!(/hero\/line\.mjs/.test(m.text())&&absent(base+'hero/line.mjs')))problems.push('console: '+m.text());});
 return problems;
}
// Counts animation frames, WebGL draws (and draws on a canvas no longer in the page), every change to a
// film's SVG, and each time a film is mounted or disposed.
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
// The sky as a reader sees it, for telling two of them apart.
const sky=async page=>createHash('sha256').update(await page.screenshot({clip:await page.evaluate(()=>{const r=document.querySelector('.ns-field').getBoundingClientRect(),x=Math.max(0,r.left),y=Math.max(0,r.top);return {x,y,width:Math.min(innerWidth,r.right)-x,height:Math.min(innerHeight,r.bottom)-y};})})).digest('hex');
const overflow=page=>page.evaluate(()=>{
 const clipped=el=>{if(el.closest('svg')&&el.closest('[clip-path]'))return true;for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(/hidden|clip|auto|scroll/.test(getComputedStyle(p).overflowX))return true;}return false;};
 const out=[...document.body.querySelectorAll('*')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+.5||r.left<-.5)&&!clipped(el)&&!el.closest('.visually-hidden,.skip-link');}).map(el=>el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:''));
 return {wide:document.documentElement.scrollWidth>innerWidth,out:out.slice(0,5)};
});
async function noOverflow(page,where){const o=await overflow(page);check(`${where}: nothing overflows horizontally`,!o.wide&&!o.out.length,JSON.stringify(o));}
async function home(page,hash=''){await page.goto(base+hash,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.querySelector('#top')?.dataset.heroState);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);}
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

 // The first screen: who he is and every name on the line, before any scroll.
 const said=await page.evaluate(()=>({role:document.querySelector('.ln-role').textContent,h1:[...document.querySelectorAll('h1')].map(h=>h.textContent),navs:document.querySelectorAll('nav').length,bars:document.querySelectorAll('.site-header').length,works:[...document.querySelectorAll('.ln-works a')].map(a=>a.dataset.work),places:[...document.querySelectorAll('.ln-places li')].map(l=>l.dataset.place)}));
 check(`${size} the first screen says who he is, with one name, one navigation and one h1`,said.role===role&&said.h1.join()===statement&&said.navs===1&&!said.bars,JSON.stringify(said));
 check(`${size} the works and places stand in the line's order`,said.works.join()===onLine.map(x=>x[0]).join()&&said.places.join()===places.map(x=>x[0]).join());
 check(`${size} the name, the links, the role and the statement show at once`,(await visible(page,'#top :is([data-name],nav a,.ln-role,h1)')).every(Boolean));
 check(`${size} one hill picture downloads`,images.length===1&&images[0]===(width>height?'hill.webp':'hill-phone.webp'),images.join());
 await shot(page,`home-first-${width}`);await noOverflow(page,`${size} first screen`);
 await page.waitForTimeout(5000);
 {const calm=await quiet(page);check(`${size} at rest the first screen schedules no frames and draws nothing`,!calm.frames&&!calm.draws&&!calm.svg,JSON.stringify(calm));}
 // A phrase tells the line what to light, by pointer and by keyboard, and lets go.
 {const p=await context.newPage();
  await p.route('**/hero/line.mjs*',r=>r.fulfill({contentType:'text/javascript',body:'window.lit=[];export const mountLine=()=>({ready:Promise.resolve(),light:x=>lit.push(x&&x.join()),dispose(){lit.push("gone")}})'}));
  await home(p);
  const phrase=p.locator('[data-light]').filter({hasText:'graph theory'});
  await phrase.hover();await p.mouse.move(1,1);await phrase.focus();await p.evaluate(()=>document.activeElement.blur());
  const ids='spectral-bounds,gain-graphs,chennai';
  check(`${size} a phrase lights its works and places under the pointer and on focus`,JSON.stringify(await p.evaluate(()=>lit))===JSON.stringify([ids,null,ids,null]));
  await p.evaluate(()=>{location.hash='#cv';});await p.waitForSelector('.cv');
  check(`${size} leaving home disposes the line`,await p.evaluate(()=>lit.at(-1))==='gone');await p.close();}
 // Every phrase, name and section link lands where it says.
 for(const [to,id] of [['path-kharagpur','path-kharagpur'],['path-zurich','path-zurich'],...['research','papers','built','path','contact'].map(x=>[x,x])]){
  await home(page);await page.locator(`#top a[href="#${to}"]`).first().click();await page.waitForTimeout(200);
  const y=await top(page,'#'+id),last=await page.evaluate(()=>Math.abs(scrollY+innerHeight-document.documentElement.scrollHeight)<2);
  check(`${size} #${to} on the first screen lands (top ${y}px)`,(y>=0&&y<120||last&&y<height)&&page.url().endsWith('#'+to));
 }
 await page.evaluate(()=>scrollTo(0,0));await page.locator('#top [data-name]').click();await page.waitForTimeout(150);
 check(`${size} the name returns to the top`,await page.evaluate(()=>scrollY)===0);
 for(const [old,now] of [['about','path'],['opening','top']]){
  await home(page,'#'+old);const y=await top(page,'#'+now);
  check(`${size} #${old} still opens, at #${now}`,page.url().endsWith('#'+now)&&y>=0&&y<120,`${y}`);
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
 // One grammar: every coil has one size on one axis, every title one left edge, and the line runs through them all.
 const grid=await page.evaluate(()=>{
  const b=e=>e.getBoundingClientRect(),coils=[...document.querySelectorAll('.row .coil')].map(b),axis=coils[0].left+coils[0].width/2;
  const line=[...document.querySelectorAll('.coils,.thread:not(#research),.site-footer')].map(e=>{const s=getComputedStyle(e,'::before'),r=b(e);if(s.content==='none')return null;
   const col=e.matches('.coils')?r.left:document.querySelector('.coils').getBoundingClientRect().left;return {x:col+parseFloat(s.left)+parseFloat(s.width)/2,top:r.top+parseFloat(s.top),bottom:r.top+parseFloat(s.top)+parseFloat(s.height)};}).filter(Boolean).sort((p,q)=>p.top-q.top);
  let gap=0,end=line[0].bottom;for(const l of line){gap=Math.max(gap,l.top-end);end=Math.max(end,l.bottom);}
  return {rows:coils.length,size:coils[0].width,even:coils.every(c=>Math.abs(c.width-c.height)<.1&&Math.abs(c.width-coils[0].width)<.1&&Math.abs(c.left-coils[0].left)<.1),
   titles:new Set([...document.querySelectorAll('.row h3,.knots li>p:last-child,.smaller h3,.coauthors')].map(e=>Math.round(b(e).left))).size,
   axis:line.every(l=>Math.abs(l.x-axis)<.6),gap,starts:Math.abs(line[0].top-coils[0].top)<1,ends:end>b(document.querySelector('#contact h2')).top&&end<b(document.querySelector('#contact .email')).bottom};});
 check(`${size} thirteen coils of one size on one axis, one left edge for the words, one unbroken line to Contact`,grid.rows===four.length+papers.length+built.length&&grid.size===(width>560?132:84)&&grid.even&&grid.titles===1&&grid.axis&&grid.gap<1&&grid.starts&&grid.ends,JSON.stringify(grid));
 check(`${size} the path has its eight places`,JSON.stringify(await page.locator('.knots h3').allTextContents())===JSON.stringify(path.map(p=>p.place)));
 // Without its picture a coil keeps its place and shows no broken image.
 {const p=await context.newPage();await p.route('**/print-*-day.webp',r=>r.abort());await home(p,'#papers');await p.waitForTimeout(300);
  const c=await p.locator('#papers .coil').first().evaluate(e=>({w:e.offsetWidth,h:e.offsetHeight,img:e.firstElementChild.checkVisibility()}));
  check(`${size} a missing picture leaves its space and no broken image`,c.w===c.h&&c.w>80&&!c.img,JSON.stringify(c));await p.close();}
 // The whole coil opens the work, and the way back returns to its row.
 for(const id of ['sparse-cache','gain-graphs','sciescape']){
  await home(page,'#research');
  const coil=page.locator(`#${id} .coil`);await coil.scrollIntoViewIfNeeded();const y0=await page.evaluate(()=>scrollY);await coil.click();
  await page.waitForSelector(':is(.work-text,.page)');const at=page.url().split('#')[1];
  await page.locator(':is([data-return],[data-back])').click();await page.waitForFunction(()=>document.querySelector('#top')?.dataset.heroState);await page.waitForTimeout(250);
  const back=await page.evaluate(()=>({y:scrollY,on:document.activeElement?.getAttribute('href')}));
  check(`${size} the coil of ${id} opens its page and Back returns to its row`,byRoute[at]?.id===id&&Math.abs(back.y-y0)<4&&back.on==='#'+at,JSON.stringify({y0,at,...back}));
 }
 check(`${size} Papers lists every paper once, newest first, his name marked, with its finding`,
  JSON.stringify(await page.locator('#papers h3').allTextContents())===JSON.stringify(papers.map(w=>w.title))&&
  await page.locator('#papers .me').count()===papers.length&&JSON.stringify(await page.locator('#papers .finding').allTextContents())===JSON.stringify(papers.map(w=>w.finding)));
 await researchShots(page,width);
 // Keyboard: the skip link passes the first screen; Tab visits its header, then its phrases, in order.
 await home(page);
 await page.keyboard.press('Tab');
 check(`${size} first Tab reaches the skip link`,await page.evaluate(()=>document.activeElement.classList.contains('skip-link')));
 await page.keyboard.press('Enter');
 check(`${size} the skip link moves focus past the first screen, to Research`,await page.evaluate(()=>document.activeElement.id==='research-title'));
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
 check(`${size} Tab order: skip link, name, the five sections, then the phrases`,tabOrder.slice(0,8).map(o=>o.text).join('|')==='Skip to content|Navish Kumar|Research|Papers|Built|Path|Contact|continual learning',tabOrder.slice(0,8).map(o=>o.text).join('|'));

 // Every published address opens its page on the one template, with the masthead and a working nav.
 for(const route of [...published,...four.map(e=>'work/'+e.slug)]){
  const w=byRoute[route];
  await page.goto(base+'#'+route,{waitUntil:'networkidle'});await page.waitForSelector(':is(.page,.night-sky) h1');
  const facts=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,title:document.querySelector('h1').textContent,focused:document.activeElement?.tagName,doc:document.title,header:document.querySelectorAll('.site-header,.night-sky header').length,nav:[...document.querySelectorAll('nav[aria-label=Primary] a')].map(a=>a.textContent).join(),height:document.documentElement.scrollHeight,brief:!!document.querySelector('.brief p,.work-text p'),og:document.querySelector('meta[property="og:title"]').content,desc:document.querySelector('meta[name=description]').content,ld:document.getElementById('route-data')?.textContent||''}));
  check(`${size} #${route} opens “${w.short||w.title}” on the page template`,facts.h1===1&&facts.title===w.title&&facts.focused==='H1'&&facts.header===1&&facts.nav==='Research,Papers,Built,Path,Contact'&&facts.brief,JSON.stringify(facts));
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
  const slug=f.slug;
  await page.goto(base+'#work/'+slug,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.querySelector('.night-sky').dataset.heroState);await page.waitForTimeout(600);
  const g=await page.evaluate(()=>{const p=document.querySelector('.work-text section p').getBoundingClientRect(),s=document.querySelector('.night-sky');
   return {state:s.dataset.heroState,lines:[...s.querySelectorAll('[data-beat]')].map(e=>e.textContent),labels:[...document.querySelectorAll('.work-text h2')].map(h=>h.textContent),
    formulas:[...document.querySelectorAll('.formula')].map(x=>{const r=x.getBoundingClientRect();return r.left>=p.left-1&&r.right<=innerWidth&&[...x.children].every(m=>{const q=m.getBoundingClientRect();return m.scrollWidth<=m.clientWidth+1&&q.left>=r.left-1&&q.right<=r.right+1;});}),
    current:document.querySelector('.night-sky [aria-current=true]')?.textContent,header:document.querySelectorAll('.site-header').length,next:document.querySelector('.onward .next').getAttribute('href'),figures:document.querySelectorAll('figure').length,
    title:document.querySelector('.night-sky h1').checkVisibility({opacityProperty:true})&&document.querySelector('.night-sky h1').getBoundingClientRect().top>0};});
  check(`${size} #work/${slug}: the film is live with its sentences and question, the title first, one masthead`,g.state==='live'&&JSON.stringify(g.lines)===JSON.stringify([...films[slug].captions,films[slug].gesture.label])&&g.title&&!g.header&&g.current==='Research',JSON.stringify(g));
  check(`${size} #work/${slug}: its short blocks, where the proof stops, and the next of the four`,JSON.stringify(g.labels)===JSON.stringify([...f.blocks.map(b=>b.label),'Proved, and where it stops'])&&g.next==='#work/'+four[(four.indexOf(f)+1)%4].slug&&!g.figures);
  check(`${size} #work/${slug}: every displayed formula fits its column without scrolling`,g.formulas.length===f.blocks.flatMap(b=>b.body).filter(b=>b.math).length&&g.formulas.every(Boolean),JSON.stringify(g.formulas));
  await shot(page,`work-${slug}-${width}`);
  {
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
  await page.locator('.night-sky [data-name]').evaluate(e=>e.click());await page.waitForFunction(()=>document.querySelector('#top')?.dataset.heroState);
  check(`${size} #work/${slug}: leaving disposes its film, and the name goes home`,await page.locator('.night-sky').count()===0&&(await counters(page)).stray===0);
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
  check(`${size} without the prints' module the next work's still stays`,await p.locator('.onward .ns-print img').count()===1);
  await other.close();}
 await page.goto(base+'#work/spectral-bounds',{waitUntil:'networkidle'});
 await shot(page,`earlier-paper-top-${width}`);
 // The masthead's links go home to their sections from any page; the name goes to the top.
 for(const [name,id] of [['Research','research'],['Papers','papers'],['Built','built'],['Path','path'],['Contact','contact']]){
  await page.goto(base+'#work/gain-graphs',{waitUntil:'networkidle'});
  await page.locator('.site-header nav').getByRole('link',{name,exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#top')?.dataset.heroState);await page.waitForTimeout(300);
  const y=await top(page,'#'+id),last=await page.evaluate(()=>Math.abs(scrollY+innerHeight-document.documentElement.scrollHeight)<2);
  check(`${size} ${name} in the masthead lands on its home section (top ${y}px)`,(y>=0&&y<120||last&&y<height)&&await page.locator('.site-header').count()===0);
 }
 await page.goto(base+'#timeline',{waitUntil:'networkidle'});
 await page.locator('.identity').click();await page.waitForFunction(()=>document.querySelector('#top')?.dataset.heroState);await page.waitForTimeout(200);
 check(`${size} the name in the masthead returns to the landing`,await page.evaluate(()=>scrollY)===0);

 // Each link of a row returns to itself: Explained as well as the title.
 for(const w of papers.slice(0,2)){
  await home(page,'#papers');
  const link=page.locator(`#${w.id} .links a[data-work]`);await link.scrollIntoViewIfNeeded();
  const before=await page.evaluate(()=>scrollY);
  await link.click();await page.waitForSelector('.page h1');
  check(`${size} opened from home, the back link says Back`,(await page.locator('.page [data-back]').textContent())==='Back');
  await page.locator('.page [data-back]').click();
  await page.waitForFunction(()=>location.hash==='#papers'&&document.querySelector('#top')?.dataset.heroState);await page.waitForTimeout(250);
  const after=await page.evaluate(()=>({y:scrollY,text:document.activeElement?.textContent}));
  check(`${size} Back from ${w.id} returns to its Explained link`,Math.abs(after.y-before)<4&&after.text==='Explained',JSON.stringify({before,...after}));
 }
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
 // The CV: one h1, every paper, Contact links to it, the masthead marks Path; printed, one or two A4 pages.
 await page.goto(base+'#cv',{waitUntil:'networkidle'});
 const cvFacts=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,name:document.querySelector('h1').textContent,refs:document.querySelectorAll('.cv-refs li').length,current:document.querySelector('.site-header [aria-current]')?.textContent,title:document.title,print:!document.querySelector('[data-print-page]').hidden}));
 check(`${size} #cv renders: one h1, the publications, its own title, Path marked`,cvFacts.h1===1&&cvFacts.name==='Navish Kumar'&&cvFacts.refs===papers.length&&cvFacts.current==='Path'&&cvFacts.title==='CV · Navish Kumar'&&cvFacts.print,JSON.stringify(cvFacts));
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

 // Reduced motion and missing WebGL: home stands whole and still.
 for(const [label,engine,options] of [['reduced motion',browser,{reducedMotion:'reduce'}],['without WebGL',noGL,{}]]){
  const ctx=await engine.newContext({viewport:{width,height},deviceScaleFactor:1,...options});
  await ctx.addInitScript(probe);
  const still=await ctx.newPage(),stillProblems=watch(still);
  await home(still);await still.waitForTimeout(600);
  const idle=await quiet(still);
  check(`${size} ${label}: the first screen reads and nothing moves`,(await visible(still,'#top h1'))[0]&&!idle.frames&&!idle.draws&&!idle.svg,JSON.stringify(idle));
  await noOverflow(still,`${size} ${label}`);
  check(`${size} ${label}: no errors or failed requests`,!stillProblems.length,stillProblems.join('; '));
  await ctx.close();
 }

 // Without JavaScript the page reads: every section, and Cite as text.
 const plain=await browser.newContext({viewport:{width,height},javaScriptEnabled:false});
 const bare=await plain.newPage();
 await bare.goto(base,{waitUntil:'load'});
 const read=await bare.evaluate(()=>{const seen=s=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).length;return [seen('#top :is([data-name],nav a,h1)'),seen('.ln-works a'),seen('.ln-places li'),seen('#research h3'),seen('#papers h3'),seen('#papers details.cite'),seen('#built .row h3'),seen('.smaller li'),seen('.knots li'),seen('#contact a')];});
 check(`${size} without JavaScript the first screen and every section read`,read.join()===[7,13,8,4,papers.length,papers.length,4,3,8,5].join(),read.join());
 await noOverflow(bare,`${size} without JavaScript`);
 await plain.close();
}
await browser.close();await noGL.close();
if(missing.size)console.log('Not in this checkout yet: '+[...missing].sort().join(', '));
console.log(failures?`${failures} check(s) failed`:'All checks passed');
process.exit(failures?1:0);
