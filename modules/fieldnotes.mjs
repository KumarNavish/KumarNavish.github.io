import {byId} from './content.mjs';
// Who he is, the first screen, his path, and the parts every route shares: the masthead and Contact.
const gh='https://github.com/KumarNavish';
export const email='navish.kumar@unibas.ch';
export const role='PhD researcher in machine learning, University of Basel';
export const headline='Navish Kumar · PhD researcher in machine learning, University of Basel';
export const profiles=[['Google Scholar','https://scholar.google.com/citations?user=BFCHfngAAAAJ'],['GitHub',gh],['University profile','https://dmi.unibas.ch/de/personen/navish-kumar/']];
export const interests=['Machine learning','Continual learning','Optimization','Spectral graph theory','Streaming algorithms','Recurrent neural networks'];
const nav=['Research','Papers','Built','Path','Contact'].map(x=>`<a href="#${x.toLowerCase()}">${x}</a>`).join('');
// The masthead marks the section a page belongs to (aria-current and a quiet underline): Research for the
// current work, notes and the index; Papers for a paper; Built for a system; Path for the CV.
const current=id=>id?nav.replace(`href="#${id}">`,`href="#${id}" aria-current="true">`):nav;
export function masthead(section=''){
 return `<header class="site-header"><a href="#top" class="identity">Navish Kumar</a>
 <nav aria-label="Primary">${current(section)}</nav></header>`;
}

export const statement='I study how machines learn something new without losing what they already know.';
// The names on the line, in its order: the record's id, a short name, its year; then the places.
export const onLine=[['interaction-dynamics','Who answers whom','2020'],['spectral-bounds','Frustrated networks','2021'],['gain-graphs','Turning graphs','2022'],['urban-microregions','Cargo bikes','2022–23'],['natural-gradient','Natural gradients','2025'],
 ['silent-memory','Replay','2026'],['signed-drift','Drift','2026'],['sparse-cache','Distillation','2026'],['majority','Majority','2026'],
 ['safepin','SafePin',''],['casepath','CasePath',''],['sciescape','Sciescape',''],['einstein','Einstein Lab','']];
export const places=[['kharagpur','Kharagpur','2017'],['chennai','Chennai','2019'],['bergen','Bergen','2019'],['fukuoka','Fukuoka','2020'],['zurich','Zürich','2021'],['espoo','Espoo','2022'],['copenhagen','Copenhagen','2022'],['basel','Basel','2022']];
// A phrase in the paragraph: where it leads, and what it lights on the line.
const phrase=(text,to,ids)=>`<a href="#${to}"${to.startsWith('work/')?` data-work="${to.slice(5)}"`:''} data-light="${ids}">${text}</a>`;
const came=`I work with Aurelien Lucchi on ${phrase('continual learning','research','silent-memory signed-drift sparse-cache majority')} and ${phrase('optimization','work/natural-gradient','natural-gradient')}. I came to it from ${phrase('economics at IIT Kharagpur','path-kharagpur','kharagpur')}, by way of ${phrase('graph theory','work/spectral-bounds','spectral-bounds gain-graphs chennai')}, ${phrase('streaming algorithms','path-fukuoka','fukuoka')}, ${phrase('recurrent networks','path-zurich','zurich')} and ${phrase('cargo bikes','work/urban-microregions','urban-microregions copenhagen')}.`;
const label=(name,year)=>`<b>${name}</b>${year?`<small>${year}</small>`:''}`;
const picture=(cls,file,first='')=>`<picture class="${cls}"><source media="(max-aspect-ratio:1/1)" srcset="./hero/${file}-phone.webp"><img${first} src="./hero/${file}.webp" alt="" onerror="this.hidden=true"></picture>`;
// The first screen. hero/line.mjs draws the line over it; the words, the names and the links are here without it.
export function first(){
 return `<section id="top" class="ln" data-line aria-labelledby="who">
 <div class="ln-plate" aria-hidden="true">${picture('ln-hill','hill',' fetchpriority="high"')}${picture('ln-still','figures/line')}</div>
 <header><a href="#top" class="identity" data-name>Navish Kumar</a><nav aria-label="Primary">${nav}</nav></header>
 <div class="ln-words"><p class="ln-role">${role}</p><h1 id="who">${statement}</h1><p class="ln-came">${came}</p></div>
 <ol class="ln-works" aria-label="Work, in the order it was made">${onLine.map(([id,name,year])=>`<li><a href="#${byId[id].routes[0]}" data-work="${id}">${label(name,year)}</a></li>`).join('')}</ol>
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
export function film(slug,title){
 return `<section class="night-sky" data-film="${slug}" aria-labelledby="film-title">
 ${stage(`<a href="#top" data-name>Navish Kumar</a><nav aria-label="Primary">${current('research')}</nav>`,`<h1 id="film-title" tabindex="-1">${title}</h1>`)}</section>`;
}

// Where he studied and worked, newest first. study marks a degree.
export const path=[
 {id:'basel',years:'2022–now',place:'University of Basel',study:true,line:'PhD in the Department of Mathematics and Computer Science, in the Optimization of Machine Learning Systems group, with Aurelien Lucchi and Volker Roth.'},
 {id:'copenhagen',years:'2022',place:'IT University of Copenhagen, remote',line:'Applied machine learning engineer. A simulator that compares <a href="#work/urban-microregions" data-work="urban-microregions">cargo bikes with delivery vans</a>, neighbourhood by neighbourhood.'},
 {id:'espoo',years:'2022',place:'Aalto University, Espoo',line:'Research intern, User Interfaces group. A Figma plugin that checks a layout against design rules and suggests fixes.'},
 {id:'zurich',years:'2021',place:'ETH Zürich',line:'ThinkSwiss research scholar. Training recurrent networks, seen as differential equations.'},
 {id:'fukuoka',years:'2020–21',place:'Kyushu University, Fukuoka',line:'Principal components from a stream of data, with Oja’s algorithm.'},
 {id:'bergen',years:'2019',place:'University of Bergen',line:'Completing a low-rank matrix from a few of its entries.'},
 {id:'chennai',years:'2019',place:'Institute of Mathematical Sciences, Chennai',line:'Bounds on Laplacian eigenvalues.'},
 {id:'kharagpur',years:'2017–2022',place:'IIT Kharagpur',study:true,line:'Integrated BSc and MSc in Economics.'}
];
// Small public tools: name, address, code, one sentence.
export const smaller=[
 ['PromoPilot','https://kumarnavish.github.io/promopilot/',gh+'/promopilot','Learns a decision policy from biased logs and scores it offline before it is used.'],
 ['CL-PLO','https://kumarnavish.github.io/CL-PLO/',gh+'/CL-PLO','Updates a portfolio model as markets shift, and holds back an update that makes it worse.'],
 ['MechanismFigures','https://kumarnavish.github.io/MechanismFigures/',gh+'/MechanismFigures','An agent skill for figures that show how something works.']
];
// As listed on his Google Scholar profile.
export const institutions=['University of Basel','TU Darmstadt','RIKEN AIP','IIT Kharagpur','IIT Hyderabad','Simon Fraser University','MIT-IBM Watson AI Lab','IT University of Copenhagen','University of Alabama','Kale AI'];
export function contact(){
 return `<footer class="site-footer part" id="contact" aria-labelledby="contact-title"><h2 id="contact-title">Contact</h2>
 <div><p class="email"><a href="mailto:${email}">${email}</a></p>
 <p class="links">${profiles.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}<a href="#cv">CV</a></p></div></footer>`;
}
