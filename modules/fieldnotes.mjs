// Who he is, the first screen, his background, and the parts every route shares: the masthead and Contact.
export const email='navish.kumar@unibas.ch';
export const role='PhD researcher in machine learning, University of Basel';
export const headline='Navish Kumar · PhD researcher in machine learning, University of Basel';
export const profiles=[['Google Scholar','https://scholar.google.com/citations?user=BFCHfngAAAAJ'],['GitHub','https://github.com/KumarNavish'],['University profile','https://dmi.unibas.ch/de/personen/navish-kumar/']];
export const interests=['Language models','Continual learning','Optimization','Spectral graph theory'];
const nav=['Research','Papers','Applied','Background','Contact'].map(x=>`<a href="#${x.toLowerCase()}">${x}</a>`).join('');
// The masthead marks the section a page belongs to (aria-current and a quiet underline): Research for the
// current work, Papers for a paper, Applied for a system, Background for the CV.
const current=id=>id?nav.replace(`href="#${id}">`,`href="#${id}" aria-current="true">`):nav;
export function masthead(section=''){
 return `<header class="site-header"><a href="#top" class="identity">Navish Kumar</a>
 <nav aria-label="Primary">${current(section)}</nav></header>`;
}

export const statement='I study how machines learn something new without losing what they already know.';
// The names on the line, in its order: the work's id, a short name, its year or its field; then the places.
export const onLine=[['interaction-dynamics','Who answers whom','2020'],['spectral-bounds','Frustrated networks','2021'],['gain-graphs','Turning graphs','2022'],['urban-microregions','Cargo bikes','2022–23'],['natural-gradient','Natural gradients','2025'],
 ['safepin','SafePin',''],['cl-plo','CL-PLO',''],
 ['silent-memory','Replay','Continual learning'],['signed-drift','Drift','Continual learning'],['sparse-cache','Distillation','Language models'],['majority','Majority vote','Language models']];
export const places=[['kharagpur','IIT Kharagpur','2017'],['basel','Basel','since 2022']];
// A phrase in the paragraph: the works it lights on the line, and where it leads.
const phrase=(text,ids,to='work/'+ids.split(' ')[0])=>`<a href="#${to}"${to.startsWith('work/')?` data-work="${to.slice(5)}"`:''} data-light="${ids}">${text}</a>`;
const came=`I work with Aurelien Lucchi on ${phrase('language models','sparse-cache majority','research')}, ${phrase('continual learning','silent-memory signed-drift','research')} and ${phrase('optimization','natural-gradient')}. Before Basel I studied ${phrase('economics at IIT Kharagpur','kharagpur','background')}, and worked on ${phrase('graphs','spectral-bounds gain-graphs')}, ${phrase('online conversations','interaction-dynamics')} and ${phrase('cargo bikes','urban-microregions')}.`;
const label=(name,year)=>`<b>${name}</b>${year?`<small>${year}</small>`:''}`;
// The first screen. hero/line.mjs draws the line over it; the words, the names and the links are here without it.
export function first(){
 return `<section id="top" class="ln" data-line aria-labelledby="who">
 <div class="ln-plate" aria-hidden="true"><picture><source media="(max-width:1000px)" srcset="./hero/line-phone.webp"><source media="(min-aspect-ratio:5/3)" srcset="./hero/line-wide.webp"><img fetchpriority="high" src="./hero/line-desk.webp" alt=""></picture></div>
 <header><a href="#top" class="identity" data-name>Navish Kumar</a><nav aria-label="Primary">${nav}</nav></header>
 <div class="ln-words"><p class="ln-role">${role}</p><h1 id="who">${statement}</h1><p class="ln-came">${came}</p></div>
 <ol class="ln-works" aria-label="Work, in the order it was made">${onLine.map(([id,name,year])=>`<li><a href="#work/${id}" data-work="${id}">${label(name,year)}</a></li>`).join('')}</ol>
 <ol class="ln-places" aria-label="Places">${places.map(([id,name,year])=>`<li data-place="${id}">${label(name,year)}</li>`).join('')}</ol>
 </section>`;
}
// The stage of a work's film, from hero/README.md.
const stage=(header,h1)=>`<div class="ns-stage at-stage">
 <div class="ns-plate" aria-hidden="true"><picture><source media="(max-aspect-ratio: 1/1)" srcset="./hero/hill-phone.webp"><img fetchpriority="high" src="./hero/hill.webp" alt=""></picture></div>
 <header>${header}</header>
 ${h1}
 </div>`;
export const beat=line=>`<p data-beat>${line}</p>`;
// A work's film: the plate, the masthead and the title as its first line. Its sentences are
// hero/films.mjs's, added with the module (app.mjs).
export function film({slug,field,title}){
 return `<section class="night-sky" data-film="${slug}" aria-labelledby="film-title">
 ${stage(`<a href="#top" data-name>Navish Kumar</a><nav aria-label="Primary">${current('research')}</nav>`,`<h1 id="film-title" tabindex="-1"><span class="field">${field}</span> ${title}</h1>`)}</section>`;
}

// His two places, newest first, then the research stays between them.
export const background=[
 {place:'University of Basel',years:'since 2022',line:'PhD in Mathematics and Computer Science, in the Optimization of Machine Learning Systems group, with Aurelien Lucchi and Volker Roth.'},
 {place:'IIT Kharagpur',years:'2017–2022',line:'Integrated BSc and MSc in Economics.'}
];
export const staysLine='Research stays with ETH Zürich, Aalto University, IT University of Copenhagen, Kyushu University, the University of Bergen and the Institute of Mathematical Sciences, Chennai.';
export const stays=[['2022','IT University of Copenhagen, remote'],['2022','Aalto University'],['2021','ETH Zürich, ThinkSwiss scholar'],['2020–21','Kyushu University'],['2019','University of Bergen'],['2019','Institute of Mathematical Sciences, Chennai']];
// As listed on his Google Scholar profile.
export const institutions=['University of Basel','TU Darmstadt','RIKEN AIP','IIT Kharagpur','IIT Hyderabad','Simon Fraser University','MIT-IBM Watson AI Lab','IT University of Copenhagen','University of Alabama','Kale AI'];
export function contact(){
 return `<footer class="site-footer part" id="contact" aria-labelledby="contact-title"><h2 id="contact-title">Contact</h2>
 <div><p class="email"><a href="mailto:${email}">${email}</a></p>
 <p class="links">${profiles.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}<a href="#cv">CV</a></p></div></footer>`;
}
