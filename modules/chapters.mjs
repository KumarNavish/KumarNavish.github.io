// The four current research lines, each a chapter with its own interactive in chapters/<slug>/.
// A chapter is linked and mounted only once it is published: set published:true when
// chapters/<slug>/chapter.mjs exists. Until then its question is listed without a link.
export const chapters=[
 {slug:'silent-memory',question:'Why does a remembered example stop teaching?',published:false},
 {slug:'signed-drift',question:'When does new data move an old class the wrong way?',published:false},
 {slug:'sparse-cache',question:'How much of a distribution does one number remember?',published:false},
 {slug:'reliable-majority',question:'How many votes must change before a majority can be trusted?',published:false}
];
export const chapter=slug=>chapters.find(c=>c.slug===slug);
export const embargo='Under review. Details on publication.';
const back='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6"/></svg>';

export function chapterList(){
 return `<ol class="chapters">${chapters.map(c=>c.published
  ?`<li><a href="#chapter/${c.slug}" data-chapter="${c.slug}">${c.question}</a></li>`
  :`<li><span class="pending">${c.question} <span class="status">In preparation</span></span></li>`).join('')}</ol>`;
}
// The page owns the way back, the closing line and the way on. The section belongs to the chapter's
// module once it mounts; until then, and without it, the question stands as the heading.
export function chapterPage(c){
 const live=chapters.filter(x=>x.published),next=c.published&&live.length>1?live[(live.indexOf(c)+1)%live.length]:null;
 return `<article class="chapter-page" data-chapter-page="${c.slug}">
 <a href="#research" class="back-link" data-back>${back} Research</a>
 <section data-chapter="${c.slug}" aria-labelledby="chapter-title"><h1 id="chapter-title" tabindex="-1">${c.question}</h1>
 ${c.published?'':'<p class="chapter-note">This chapter is still being written.</p>'}</section>
 <footer class="chapter-end"><p class="chapter-note">${embargo}</p>
 ${next?`<a class="next" href="#chapter/${next.slug}" data-chapter="${next.slug}"><span class="label">Next chapter</span>${next.question}</a>`:''}</footer></article>`;
}
export function chapterMissing(){return `<section class="not-found"><h1 tabindex="-1">I couldn’t find that chapter.</h1><a href="#research">Research</a></section>`;}
