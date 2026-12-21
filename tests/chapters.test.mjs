import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {chapters,chapter,chapterList,chapterPage,chapterMissing,embargo} from '../modules/chapters.mjs';
import {research} from '../modules/fieldnotes.mjs';

const root=new URL('../',import.meta.url);
const html=readFileSync(new URL('index.html',root),'utf8');

test('four chapters, one per current line, each a single question',()=>{
 assert.deepEqual(chapters.map(c=>c.slug),['silent-memory','signed-drift','sparse-cache','reliable-majority']);
 assert.deepEqual(chapters.map(c=>c.question),[
  'Why does a remembered example stop teaching?',
  'When does new data move an old class the wrong way?',
  'How much of a distribution does one number remember?',
  'How many votes must change before a majority can be trusted?'
 ]);
 assert.equal(embargo,'Under review. Details on publication.');
});

test('a chapter is published only when its module exists',()=>{
 for(const c of chapters.filter(c=>c.published)){
  const file=new URL(`chapters/${c.slug}/chapter.mjs`,root);
  assert.ok(existsSync(file),`${c.slug} is published but has no module`);
  assert.match(readFileSync(file,'utf8'),/export\s+(async\s+)?function\s+mountChapter|export\s*\{[^}]*mountChapter/);
 }
});

test('Research leads with the chapters, links only published ones, then keeps the earlier questions',()=>{
 const section=research(),list=chapterList();
 assert.ok(section.indexOf(list)>0&&section.indexOf(list)<section.indexOf('class="questions"'));
 assert.equal((list.match(/<li>/g)||[]).length,4);
 assert.equal((list.match(/href="#chapter\//g)||[]).length,chapters.filter(c=>c.published).length);
 for(const c of chapters){assert.ok(list.includes(c.question));assert.equal(list.includes(`href="#chapter/${c.slug}"`),c.published);}
 assert.equal((section.match(/href="#project\//g)||[]).length,8);
 assert.ok(html.includes(section),'index.html is rebuilt');
});

test('a chapter page: one heading in the chapter section, a way back, and the review line at the end',()=>{
 const saved=chapters.map(c=>c.published);
 try{
  for(const flags of [[false,false,false,false],[true,false,false,false],[true,false,true,true]]){
   flags.forEach((f,i)=>chapters[i].published=f);
   for(const c of chapters){
    const page=chapterPage(c),section=page.split(`<section data-chapter="${c.slug}"`)[1].split('</section>')[0];
    assert.equal((page.match(/<h1/g)||[]).length,1);
    assert.ok(section.includes(`<h1 id="chapter-title" tabindex="-1">${c.question}</h1>`));
    assert.match(page,/href="#research" class="back-link" data-back/);
    assert.ok(page.indexOf(embargo)>page.indexOf('</section>'));
    assert.equal(section.includes('still being written'),!c.published);
    const live=chapters.filter(x=>x.published),next=/class="next" href="#chapter\/([^"]+)"/.exec(page)?.[1];
    if(!c.published||live.length<2)assert.equal(next,undefined);
    else assert.equal(next,live[(live.indexOf(c)+1)%live.length].slug);
   }
  }
 }finally{saved.forEach((f,i)=>chapters[i].published=f);}
 assert.equal(chapter('nothing'),undefined);
 assert.match(chapterMissing(),/<h1 tabindex="-1">I couldn’t find that chapter\.<\/h1>/);
});

test('the home page waits for no stylesheet that only deep routes use',()=>{
 const head=html.split('</head>')[0];
 assert.doesNotMatch(head,/worlds\.css|narrative\.css|studio\.css/);
 assert.match(head,/href="\.\/site\.css\?v=10"/);
 assert.ok(!existsSync(new URL('studio.css',root)));
 assert.match(readFileSync(new URL('modules/app.mjs',root),'utf8'),/worlds\.css\?v=research-8','narrative\.css\?v=research-8'/);
});
