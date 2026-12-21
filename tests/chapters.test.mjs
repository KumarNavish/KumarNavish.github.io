import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {chapters,chapter,chapterSections,anchor,embargo} from '../modules/chapters.mjs';
import {research} from '../modules/fieldnotes.mjs';

const root=new URL('../',import.meta.url);
const html=readFileSync(new URL('index.html',root),'utf8');
const app=readFileSync(new URL('modules/app.mjs',root),'utf8');

test('four chapters, one per current line, each a single question, all published',()=>{
 assert.deepEqual(chapters.map(c=>c.slug),['silent-memory','signed-drift','sparse-cache','reliable-majority']);
 assert.deepEqual(chapters.map(c=>c.question),[
  'Why does a remembered example stop teaching?',
  'When does new data move an old class the wrong way?',
  'How much of a distribution does one number remember?',
  'How many votes must change before a majority can be trusted?'
 ]);
 assert.ok(chapters.every(c=>c.published));
 assert.equal(embargo,'Under review. Details on publication.');
});

test('a chapter is published only when its module exists',()=>{
 for(const c of chapters.filter(c=>c.published)){
  const file=new URL(`chapters/${c.slug}/chapter.mjs`,root);
  assert.ok(existsSync(file),`${c.slug} is published but has no module`);
  assert.match(readFileSync(file,'utf8'),/export\s+(async\s+)?function\s+mountChapter|export\s*\{[^}]*mountChapter/);
 }
});

test('the home page carries the four questions as headings, in order, each followed by the element its module owns',()=>{
 const shelf=chapterSections();
 const sections=[...shelf.matchAll(/<section class="chapter" id="([^"]+)" aria-labelledby="([^"]+)">\s*<h2 id="([^"]+)" tabindex="-1">([^<]+)<\/h2>(<div data-chapter="([^"]+)"><\/div>)?<\/section>/g)];
 assert.equal(sections.length,4);
 sections.forEach((m,i)=>{
  const c=chapters[i];
  assert.equal(m[1],anchor(c.slug));assert.equal(m[2],m[3]);assert.equal(m[4],c.question);assert.equal(m[6],c.slug);
 });
 // #research is the first chapter; the review line is said once, after the fourth.
 assert.ok(shelf.startsWith('<div id="research" class="chapters"><section class="chapter" id="chapter-silent-memory"'));
 assert.equal(shelf.split(embargo).length,2);
 assert.ok(shelf.indexOf(embargo)>shelf.lastIndexOf('</section>'));
 assert.equal(html.split(embargo).length,2);
});

test('an unpublished chapter keeps its question and loads nothing',()=>{
 const saved=chapters.map(c=>c.published);
 try{
  chapters[2].published=false;
  const shelf=chapterSections();
  assert.ok(shelf.includes(`<h2 id="${anchor(chapters[2].slug)}-title" tabindex="-1">${chapters[2].question}</h2></section>`));
  assert.ok(!shelf.includes(`data-chapter="${chapters[2].slug}"`));
  assert.equal((shelf.match(/data-chapter="/g)||[]).length,3);
 }finally{saved.forEach((f,i)=>chapters[i].published=f);}
 assert.equal(chapter('nothing'),undefined);
});

test('the page reads film, chapters, earlier questions, papers, about',()=>{
 const section=research();
 assert.ok(section.indexOf(chapterSections())===0);
 assert.match(section,/<section id="earlier" class="part" aria-labelledby="earlier-title"><h2 id="earlier-title" class="label">Earlier questions<\/h2>/);
 assert.equal((section.match(/href="#project\//g)||[]).length,8);
 assert.ok(html.includes(section),'index.html is rebuilt');
 const order=['id="opening"','id="research"',...chapters.map(c=>`id="${anchor(c.slug)}"`),embargo,'id="earlier"','id="papers"','id="about"'].map(s=>html.indexOf(s));
 assert.ok(order.every((x,i)=>x>0&&(!i||x>order[i-1])),JSON.stringify(order));
 // No standalone chapter page remains.
 assert.doesNotMatch(app,/chapterPage|chapterMissing/);
 assert.match(app,/rootMargin:'55% 0px'/);
});

test('the home page waits for no stylesheet that only deep routes use, and the chapter kit never blocks the film',()=>{
 const head=html.split('</head>')[0];
 assert.doesNotMatch(head,/worlds\.css|narrative\.css|studio\.css|demo\.css/);
 assert.match(head,/href="\.\/site\.css\?v=11"/);
 assert.match(head,/<link rel="stylesheet" href="\.\/chapters\/kit\/kit\.css" media="print" onload="this\.media='all'">/);
 assert.doesNotMatch(html,/chapter\.mjs|modulepreload/);
 assert.ok(!existsSync(new URL('studio.css',root)));
 assert.match(app,/worlds\.css\?v=research-8','narrative\.css\?v=research-8'/);
});
