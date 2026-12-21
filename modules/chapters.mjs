// The four current research lines, in reading order. Each is a chapter on the home page, directly
// under the opening film: the page writes the question as a heading, and the module in
// chapters/<slug>/chapter.mjs fills the element after it once the reader comes near.
// An unpublished chapter shows its question alone and loads nothing.
export const chapters=[
 {slug:'silent-memory',question:'Why does a remembered example stop teaching?',published:true},
 {slug:'signed-drift',question:'When does new data move an old class the wrong way?',published:true},
 {slug:'sparse-cache',question:'How much of a distribution does one number remember?',published:true},
 {slug:'reliable-majority',question:'How many votes must change before a majority can be trusted?',published:true}
];
export const chapter=slug=>chapters.find(c=>c.slug===slug);
export const embargo='Under review. Details on publication.';
export const anchor=slug=>'chapter-'+slug;

// #research lands on the first chapter. The review line is said once, after the last one.
export function chapterSections(){
 return `<div id="research" class="chapters">${chapters.map(c=>`<section class="chapter" id="${anchor(c.slug)}" aria-labelledby="${anchor(c.slug)}-title">
 <h2 id="${anchor(c.slug)}-title" tabindex="-1">${c.question}</h2>${c.published?`<div data-chapter="${c.slug}"></div>`:''}</section>`).join('\n')}
 <p class="chapters-note">${embargo}</p></div>`;
}
