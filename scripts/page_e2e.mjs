// End-to-end check of the page in a real browser.
// Usage: node scripts/page_e2e.mjs [--url http://127.0.0.1:8765/] [--shots /tmp/review]
// Needs a static server at --url (npm run serve) and Playwright with Chromium.
// What the page does with canvas/ is checked against a small stand-in for its modules, served here in their place; the
// last part opens the real ones. A canvas/ file that is not in this checkout yet is named at the end.
import {createRequire} from 'node:module';
import {mkdirSync,existsSync} from 'node:fs';
import {headline,question,little} from '../modules/fieldnotes.mjs';
import {four} from '../modules/four-works.mjs';
import {bibtex} from '../modules/cite.mjs';
import {works,papers,byId,moved} from '../modules/content.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const base=arg('url','http://127.0.0.1:8765/').replace(/\/?$/,'/'),shots=arg('shots',null);
if(shots)mkdirSync(shots,{recursive:true});
const slugs=works.filter(w=>w.kind!=='system').map(w=>w.id),missing=new Set();
let failures=0;
function check(name,ok,detail=''){console.log(`${ok?'PASS':'FAIL'} ${name}${ok||!detail?'':' — '+(typeof detail==='string'?detail:JSON.stringify(detail))}`);if(!ok)failures++;}

const js=body=>({contentType:'text/javascript',body});
const still=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="700"><circle cx="560" cy="350" r="120" fill="#e0452b"/></svg>');
// The stand-in keeps to the contract and records what the page asks of it.
const stand={
 'canvas.css':{contentType:'text/css',body:'html{background:#fff radial-gradient(circle,#cdd3ea 1px,transparent 1.5px) 0 0/24px 24px}'},
 'opening.mjs':js('window.log=[];export const mountOpening=s=>{log.push("opening "+s.id);return {ready:Promise.resolve(),dispose(){log.push("opening gone")}}};'),
 'sketch.mjs':js('window.sketches=new Set();export const mountSketch=(e,s)=>{sketches.add(s);return {dispose(){sketches.delete(s)}}};'),
 'story.mjs':js(`export const stories=Object.fromEntries(${JSON.stringify(slugs)}.map(s=>[s,{steps:['First, '+s+'.','Then it ends.']}]));
  export function openStory(slug,{from,onClose}){
   const d=document.createElement('div');d.id='story';d.style.cssText='position:fixed;inset:0;background:white';
   d.innerHTML='<button>Close</button><a href="#read/'+slug+'">Read the details</a>';document.body.append(d);
   window.opened=[slug,from.dataset.sketch];const close=()=>{d.remove();onClose()};
   d.querySelector('button').onclick=close;return {ready:Promise.resolve(),close};}`)
};
const absent=url=>{const f=/\/(canvas\/[^?#]+)/.exec(url)?.[1];if(!f||existsSync(new URL('../'+f,import.meta.url)))return false;missing.add(f);return true;};
// One page with its own problems list: any failed request, page error or console error is a failure.
async function open(browser,{size:[width,height],canvas='stand',...options}){
 const context=await browser.newContext({viewport:{width,height},...options}),page=await context.newPage(),problems=[];
 if(canvas!=='real')await page.route('**/canvas/**',r=>{
  const f=new URL(r.request().url()).pathname.split('/canvas/')[1];
  if(canvas==='none')return r.abort();
  return r.fulfill(f.endsWith('.webp')?{contentType:'image/svg+xml',body:still}:stand[f]);
 });
 const known=url=>canvas==='none'?/\/canvas\//.test(url):absent(url);
 page.on('pageerror',e=>problems.push('pageerror: '+e.message));
 page.on('response',r=>{if(r.status()>=400&&!known(r.url()))problems.push(`HTTP ${r.status()} ${r.url()}`);});
 page.on('requestfailed',r=>known(r.url())||/ERR_ABORTED/.test(r.failure()?.errorText)||problems.push(`failed ${r.url()}`));
 page.on('console',m=>{if(m.type()==='error'&&!known(m.location().url))problems.push('console: '+m.text());});
 page.go=async(hash='')=>{await page.goto('about:blank');await page.goto(base+(hash&&'#'+hash),{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);};
 page.done=async name=>{check(`${name}: no page errors, console errors or failed requests`,!problems.length,problems.join('; '));await context.close();};
 return page;
}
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

const parts={
 async layout(browser,size,name){
  const page=await open(browser,{size});await page.go();
  const said=await page.evaluate(()=>({h1:[...document.querySelectorAll('h1')].map(h=>h.textContent),navs:document.querySelectorAll('nav').length,title:document.title,first:document.querySelector('#top').offsetHeight,ground:getComputedStyle(document.documentElement).backgroundColor}));
  check(`${name} home: one h1, one navigation, its title, a white ground`,said.h1.join()===question&&said.navs===1&&said.title===headline&&said.ground==='rgb(255, 255, 255)',said);
  check(`${name} the opening is one screen`,Math.abs(said.first-size[1])<=24,said.first);
  const g=await page.evaluate(()=>{const b=e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top+scrollY,w:r.width,h:r.height};};
   return {rows:[...document.querySelectorAll('.row')].map(r=>({s:b(r.querySelector('.sketch')),w:b(r.querySelector('.words'))})),edges:[...document.querySelectorAll('.name,#top h1,.identity,.email')].map(e=>b(e).x),content:b(document.querySelector('.part')).w,
    small:[...document.querySelectorAll('nav a,.identity,.watch,.links a,summary,.email a')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.textContent)};});
  const off=x=>Math.min(x%24,24-x%24);
  check(`${name} every sketch is 16:10 and stands on the dots' grid`,g.rows.length===9&&g.rows.every(({s})=>Math.abs(s.w/s.h-1.6)<.01&&off(s.x)<.6&&off(s.y)<.6&&off(s.w)<.6),g.rows.map(r=>[r.s.x,r.s.y,r.s.w]));
  check(`${name} one left edge`,new Set([...g.edges,...g.rows.map(r=>r.s.x)]).size===1,g.edges);
  check(`${name} the words stand ${size[0]<700?'under':'beside'} the sketch`,g.rows.every(({s,w})=>size[0]<700?w.x===s.x&&w.y>=s.y+s.h:w.x>s.x+s.w&&Math.abs(w.y+w.h/2-s.y-s.h/2)<1.5));
  if(size[0]===1440)check(`${name} the current work is the largest`,g.rows.slice(0,4).every(r=>r.s.w/g.content>.55)&&g.rows.slice(4).every(r=>r.s.w/g.content>.4&&r.s.w/g.content<.5));
  check(`${name} every control is 44 px high`,!g.small.length,g.small);
  await noOverflow(page,name+' home');await shot(page,'home-'+size[0]);
  check(`${name} the sketches came to life on the way down`,!shots||await page.evaluate(()=>sketches.size)===9);
  for(const h of ['read/natural-gradient','read/majority','cv']){await page.go(h);await noOverflow(page,`${name} #${h}`);await shot(page,h.replace('/','-')+'-'+size[0]);}
  await page.done(name+' layout');
 },
 async stories(browser,size,name){
  const page=await open(browser,{size});
  const state=()=>page.evaluate(()=>({hash:location.hash.slice(1),y:Math.round(scrollY),story:!!document.querySelector('#story'),inert:document.querySelector('main').inert&&document.querySelector('footer').inert,on:document.activeElement?.className+' '+(document.activeElement?.dataset.work||''),opened:window.opened,inside:!!document.activeElement?.closest('#story')}));
  // By the sketch and by the control, closed in each way.
  for(const [id,by,how] of [['majority','.sketch','Close'],['sparse-cache','.watch','Escape'],['gain-graphs','.sketch','back'],['natural-gradient','.watch','back']]){
   await page.go();const at=page.locator(`#${id} ${by}`);await at.scrollIntoViewIfNeeded();const y=(await state()).y;
   await at.click();await page.waitForSelector('#story');await page.waitForTimeout(80);const s=await state();
   check(`${name} ${by} of ${id} opens its story at #work/${id}, from its sketch, the page inert and in place`,s.hash==='work/'+id&&s.opened.join()===id+','+id&&s.inert&&s.inside&&s.y===y,s);
   if(how==='Close')await page.locator('#story button').click();else if(how==='Escape')await page.keyboard.press('Escape');else await page.goBack();
   await page.waitForFunction(()=>!document.querySelector('#story')&&!document.querySelector('main').inert);await page.waitForTimeout(80);const e=await state();
   check(`${name} ${how} closes it, with focus and position as before`,e.hash===''&&e.y===y&&e.on==='watch '+id,{y,...e});
  }
  // The trap: Tab stays in the story.
  await page.go('work/majority');await page.waitForSelector('#story');await page.waitForTimeout(80);let kept=true;
  for(let i=0;i<4;i++){await page.keyboard.press('Tab');kept=kept&&await page.evaluate(()=>document.activeElement===document.body||!!document.activeElement.closest('#story'));}
  check(`${name} Tab never reaches the page under a story`,kept);
  // The phrases of the opening.
  for(const [words,slug] of little){
   await page.go();await page.getByRole('link',{name:words,exact:true}).click();await page.waitForSelector('#story');
   const s=await state();await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('main').inert);
   const back=await page.evaluate(()=>document.activeElement.textContent);
   check(`${name} “${words}” opens ${slug} and takes the focus back`,s.opened[0]===slug&&back===words,back);
  }
  // Addresses: landing on a story, its text, and the way back to the row.
  for(const id of slugs){
   await page.go('work/'+id);await page.waitForSelector('#story');const s=await state(),y=await top(page,'#'+id),title=await page.title();
   await page.locator('#story button').click();await page.waitForFunction(()=>!document.querySelector('main').inert);await page.waitForTimeout(60);const e=await state();
   check(`${name} #work/${id} opens over its row and closes to it`,s.opened[0]===id&&y>=0&&y<120&&title.startsWith(byId[id].title)&&e.hash===id&&e.y===s.y&&e.on==='watch '+id,{y,title,...e});
  }
  await page.go();await page.locator('#signed-drift .watch').click();await page.waitForSelector('#story');const y=(await state()).y;
  await page.locator('#story a').click();await page.waitForSelector('.steps');
  const read=await page.evaluate(()=>({hash:location.hash,steps:[...document.querySelectorAll('.steps li')].map(l=>l.textContent),story:!!document.querySelector('#story'),inert:document.querySelector('main').inert,focus:document.activeElement.tagName,y:scrollY}));
  check(`${name} “Read the details” shows the text with the story's sentences`,read.hash==='#read/signed-drift'&&read.steps.join('|')==='First, signed-drift.|Then it ends.'&&!read.story&&!read.inert&&read.focus==='H1'&&read.y===0,read);
  await page.goBack();await page.waitForSelector('#top');await page.waitForTimeout(150);
  check(`${name} the browser's Back returns to home where it was`,Math.abs((await state()).y-y)<2&&!(await state()).story,{y,...await state()});
  await page.goForward();await page.waitForSelector('.page');await page.locator('.back a').click();await page.waitForSelector('#top');await page.waitForTimeout(150);
  const e=await state();check(`${name} the text's Back leads to the row`,e.hash==='signed-drift'&&e.on==='watch signed-drift'&&await landed(page,'signed-drift'),e);
  await page.goto(base+'#cv');await page.waitForSelector('.cv');
  check(`${name} leaving home disposes the opening and the sketches`,await page.evaluate(()=>log.at(-1)==='opening gone'&&!sketches.size));
  await page.done(name+' stories');
 },
 async addresses(browser,size,name){
  const page=await open(browser,{size});
  for(const [old,now] of moved){await page.go(old);check(`${name} #${old} still opens, at #${now}`,page.url().endsWith('#'+now)&&await landed(page,now),page.url());}
  for(const f of four){await page.go('chapter/'+f.slug);check(`${name} #chapter/${f.slug} opens its story`,page.url().endsWith('#work/'+f.slug)&&await page.locator('#story').count()===1);}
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
   const w=byId[id];await page.go('read/'+id);await page.waitForSelector('.steps');
   const f=await page.evaluate(()=>({h1:[...document.querySelectorAll('h1')].map(h=>h.textContent).join(),focus:document.activeElement.tagName,current:document.querySelector('[aria-current]')?.textContent,doc:document.title,og:document.querySelector('meta[property="og:title"]').content,desc:document.querySelector('meta[name=description]').content,ld:document.getElementById('route-data')?.textContent,still:document.querySelector('.page .sketch img').naturalWidth>0,ground:getComputedStyle(document.body).backgroundColor,
    levels:[...document.querySelectorAll('h1,h2,h3')].map(h=>+h.tagName[1]),wide:[...document.querySelectorAll('.formula math')].filter(m=>m.scrollWidth>m.clientWidth+1).length}));
   check(`${name} #read/${id}: its title, still, white ground, formulas that fit, one h1 with the focus`,f.h1===w.title&&f.focus==='H1'&&f.still&&f.ground==='rgb(255, 255, 255)'&&!f.wide&&f.levels[0]===1&&f.current===(w.work?'Research':'Papers'),f);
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
  const page=await open(browser,{size,permissions:['clipboard-read','clipboard-write']});await page.go();
  const stops=[];
  for(let i=0;i<14;i++){await page.keyboard.press('Tab');stops.push(await page.evaluate(()=>{const e=document.activeElement,s=getComputedStyle(e);return {text:e.textContent.replace(/:.*/,''),ring:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0,at:[...document.querySelectorAll('*')].indexOf(e)};}));}
  check(`${name} Tab: skip link, name, sections, phrases, then one stop for each work`,stops.map(s=>s.text).join('|')===['Skip to content','Navish Kumar','Research','Papers','Applied','Background','Contact',...little.map(l=>l[0]),...Array(3).fill('Watch it unfold')].join('|'),stops.map(s=>s.text));
  check(`${name} focus is visible and follows the document`,stops.every((s,i)=>s.ring&&(!i||s.at>stops[i-1].at)));
  await page.go();await page.keyboard.press('Tab');await page.keyboard.press('Enter');
  check(`${name} the skip link passes the opening`,await page.evaluate(()=>document.activeElement.id)==='research-title');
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
  // canvas/ missing: the words stand, no broken picture, and a story's address gives its text.
  const page=await open(browser,{size,canvas:'none'});await page.go('papers');
  const s=await page.locator('#gain-graphs .sketch').evaluate(e=>({w:e.offsetWidth,h:e.offsetHeight,img:e.firstElementChild.checkVisibility()}));
  check(`${name} without canvas/ a sketch keeps its place and shows no broken picture`,s.w>300&&Math.abs(s.w/s.h-1.6)<.01&&!s.img,s);
  const y=await page.evaluate(()=>scrollY);
  await page.locator('#natural-gradient .watch').click();await page.waitForSelector('.page');
  check(`${name} without canvas/ the control gives the text`,page.url().endsWith('#read/natural-gradient')&&await page.locator('.steps').count()===0);
  await page.goBack();await page.waitForSelector('#top');await page.waitForTimeout(150);
  check(`${name} and Back returns to the same place`,Math.abs(await page.evaluate(()=>scrollY)-y)<200&&await page.locator('#research').count()===1);
  await page.go('work/majority');await page.waitForSelector('.page');check(`${name} a story's address without canvas/ gives the text`,page.url().endsWith('#read/majority'));
  await page.done(name+' without canvas/');
  // No JavaScript: everything reads, and the control leads to the text at the end of the page.
  const plain=await open(browser,{size,javaScriptEnabled:false});await plain.goto(base,{waitUntil:'load'});
  const seen=await plain.evaluate(()=>['#top h1','#research h3','#papers h3','#papers .cite','#applied h3','#background h3','#contact a','noscript .page'].map(s=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).length));
  check(`${name} without JavaScript every section reads`,seen.join()===[1,4,5,5,2,2,5,0].join(),seen);
  await plain.locator('#majority .watch').click();
  check(`${name} without JavaScript the control leads to the text`,await plain.evaluate(()=>{const e=document.getElementById('read/majority');return e.checkVisibility()&&Math.abs(e.getBoundingClientRect().top)<innerHeight;}));
  await noOverflow(plain,name+' without JavaScript');await plain.done(name+' without JavaScript');
  const calm=await open(browser,{size,reducedMotion:'reduce'});await calm.go();
  check(`${name} reduced motion: no transition runs`,await calm.evaluate(()=>[...document.querySelectorAll('*')].every(e=>parseFloat(getComputedStyle(e,'::before').transitionDuration)<.001)));
  await calm.done(name+' reduced motion');
 },
 // The real canvas/: every story opens from its row, has the focus, and closes with Escape.
 async canvas(browser,size,name){
  if(!['canvas.css','opening.mjs','sketch.mjs','story.mjs'].every(f=>existsSync(new URL('../canvas/'+f,import.meta.url)))){missing.add('canvas/');return;}
  const page=await open(browser,{size,canvas:'real'});await page.go();await noOverflow(page,name+' with canvas/');await shot(page,'canvas-home-'+size[0]);
  for(const id of slugs){
   await page.go();await page.locator(`#${id} .watch`).click();await page.waitForFunction(()=>document.querySelector('main').inert);await page.waitForTimeout(600);
   const inside=await page.evaluate(()=>document.activeElement!==document.body&&!document.activeElement.closest('main,footer'));
   await page.keyboard.press('Escape');const shut=await page.waitForFunction(()=>!document.querySelector('main').inert,null,{timeout:5000}).then(()=>true,()=>false);
   check(`${name} the real story of ${id} opens with the focus and closes with Escape`,inside&&shut&&await page.evaluate(()=>document.activeElement.dataset.work)===id,{inside,shut});
  }
  await page.done(name+' canvas/');
 }
};
const browser=await chromium.launch(),jobs=[];
for(const size of [[1440,900],[820,1180],[390,844]])for(const [part,run] of Object.entries(parts))if(size[0]!==820||part==='layout')
 jobs.push(()=>run(browser,size,size.join('x')).catch(e=>check(`${size.join('x')} ${part} ran to its end`,false,e.message)));
await Promise.all(Array.from({length:6},async()=>{while(jobs.length)await jobs.shift()();}));
await browser.close();
if(missing.size)console.log('Not in this checkout yet: '+[...missing].sort().join(', '));
console.log(failures?`${failures} check(s) failed`:'All checks passed');
process.exit(failures?1:0);
