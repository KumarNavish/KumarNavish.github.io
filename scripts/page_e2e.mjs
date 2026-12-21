// End-to-end check of the main page and its research routes in a real browser.
// Usage: node scripts/page_e2e.mjs [--url http://127.0.0.1:8765/] [--shots /tmp/review]
// Needs a static server at --url (npm run serve) and Playwright with Chromium.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {beats} from '../modules/fieldnotes.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const base=arg('url','http://127.0.0.1:8765/').replace(/\/?$/,'/'),shots=arg('shots',null);
const research=['replay','forgetting','influence','adaptation','time'];
let failures=0;
function check(name,ok,detail=''){console.log(`${ok?'PASS':'FAIL'} ${name}${ok||!detail?'':' — '+detail}`);if(!ok)failures++;}

// Anything outside hero/ that fails to load, and any page error, is a failure.
function watch(page){
 const problems=[];
 page.on('pageerror',e=>problems.push('pageerror: '+e.message));
 page.on('response',r=>{if(r.status()>=400&&!new URL(r.url()).pathname.startsWith('/hero/'))problems.push(`HTTP ${r.status()} ${r.url()}`);});
 page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))problems.push('console: '+m.text());});
 return problems;
}
const overflow=page=>page.evaluate(()=>{
 const clipped=el=>{for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(/hidden|clip|auto|scroll/.test(getComputedStyle(p).overflowX))return true;}return false;};
 const out=[...document.body.querySelectorAll('*')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+.5||r.left<-.5)&&!clipped(el)&&!el.closest('.visually-hidden,.skip-link');}).map(el=>el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:''));
 return {wide:document.documentElement.scrollWidth>innerWidth,out:out.slice(0,5)};
});
async function noOverflow(page,where){const o=await overflow(page);check(`${where}: nothing overflows horizontally`,!o.wide&&!o.out.length,JSON.stringify(o));}
async function home(page,hash=''){await page.goto(base+hash,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.querySelector('#opening')?.dataset.heroState);}
async function shot(page,name){if(shots)await page.screenshot({path:`${shots}/${name}.jpg`,type:'jpeg',quality:82});}

const browser=await chromium.launch();
if(shots)mkdirSync(shots,{recursive:true});
for(const [width,height] of [[1440,900],[390,844]]){
 const size=`${width}x${height}`;
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
 const page=await context.newPage(),problems=watch(page);
 await home(page);
 const state=await page.locator('#opening').getAttribute('data-hero-state');
 check(`${size} opening mounted or fell back cleanly (${state})`,['live','still'].includes(state));
 check(`${size} six sentences in order`,JSON.stringify(await page.locator('#opening [data-beat]').allTextContents())===JSON.stringify(beats));
 check(`${size} one h1`,await page.locator('h1').count()===1);
 if(state==='still'){
  await page.waitForTimeout(1000);
  const shown=await page.locator('#opening [data-beat]').evaluateAll(els=>els.map(el=>el.checkVisibility({opacityProperty:true})));
  check(`${size} without the film only the last sentence shows`,JSON.stringify(shown)===JSON.stringify([false,false,false,false,false,true]));
 }
 await shot(page,`top-${width}`);
 await noOverflow(page,`${size} home`);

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
 await page.goto(base+'#project/time',{waitUntil:'networkidle'});
 await page.locator('.project [data-back]').click();
 await page.waitForFunction(()=>document.querySelector('#research'));
 await page.waitForTimeout(150);
 check(`${size} the page's own back link lands on Research`,Math.abs(await page.locator('#research').evaluate(el=>el.getBoundingClientRect().top))<120);

 await page.goto(base+'#work/natural-gradient',{waitUntil:'networkidle'});
 await page.waitForSelector('#demo-root[data-state]');
 check(`${size} the TMLR explanation still opens`,(await page.locator('.work-page h1').count())===1);
 await noOverflow(page,`${size} #work/natural-gradient`);
 await page.goto(base+'#timeline',{waitUntil:'networkidle'});
 check(`${size} the archive still opens`,await page.locator('.journey-row').count()===10);
 await noOverflow(page,`${size} #timeline`);
 check(`${size} no page errors or failed requests outside hero/`,!problems.length,problems.join('; '));
 await context.close();

 const reduced=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
 const still=await reduced.newPage(),stillProblems=watch(still);
 await home(still);
 const motion=await still.evaluate(()=>({query:matchMedia('(prefers-reduced-motion: reduce)').matches,long:document.getAnimations().filter(a=>Number(a.effect?.getComputedTiming().duration)>20).length,transition:getComputedStyle(document.querySelector('#opening [data-beat]:last-of-type')).transitionDuration}));
 check(`${size} reduced motion is honoured`,motion.query&&!motion.long&&parseFloat(motion.transition)<.01,JSON.stringify(motion));
 check(`${size} reduced motion has no errors`,!stillProblems.length,stillProblems.join('; '));
 await reduced.close();

 const plain=await browser.newContext({viewport:{width,height},javaScriptEnabled:false});
 const bare=await plain.newPage();
 await bare.goto(base,{waitUntil:'load'});
 const bareShown=await bare.locator('#opening [data-beat]').evaluateAll(els=>els.map(el=>el.checkVisibility({opacityProperty:true})));
 check(`${size} without JavaScript the statement stands alone`,JSON.stringify(bareShown)===JSON.stringify([false,false,false,false,false,true]));
 check(`${size} without JavaScript the questions are links`,await bare.locator('#research a[href^="#project/"]').count()===5);
 await plain.close();
}
await browser.close();
console.log(failures?`${failures} check(s) failed`:'All checks passed');
process.exit(failures?1:0);
