import {captions} from '../hero/recollection.mjs';
// Who he is, the opening and the parts every route shares: the masthead and About.
const gh='https://github.com/KumarNavish';
export const email='navish.kumar@unibas.ch';
export const role='PhD researcher · University of Basel';
export const headline='Navish Kumar · Continual learning · University of Basel';
export const profiles=[['GitHub',gh],['Google Scholar','https://scholar.google.com/citations?user=BFCHfngAAAAJ'],['University profile','https://dmi.unibas.ch/de/personen/navish-kumar/']];
const nav='<a href="#research">Research</a><a href="#papers">Papers</a><a href="#about">About</a>';
// The masthead marks the section a page belongs to (aria-current and a quiet underline): Research for the
// current work, notes, systems and the index; Papers for a paper; About for the CV.
const current=id=>id?nav.replace(`href="#${id}">`,`href="#${id}" aria-current="true">`):nav;
export function masthead(section=''){
 return `<header class="site-header"><a href="#top" class="identity">Navish Kumar</a>
 <nav aria-label="Primary">${current(section)}</nav></header>`;
}

// The opening belongs to hero/ (see hero/README.md). The page writes it, so the first paint is the landing
// and it reads without JavaScript: the name, the role, the navigation, the statement and the film's own sentences.
export const statement='I study how machines learn something new without losing what they already know.';
const stage=(header,h1,lines)=>`<div class="ns-stage at-stage">
 <div class="ns-plate" aria-hidden="true"><picture><source media="(max-aspect-ratio: 1/1)" srcset="./hero/hill-phone.webp"><img fetchpriority="high" src="./hero/hill.webp" alt=""></picture></div>
 <header>${header}</header>
 ${h1}
 ${lines.map(beat).join('\n ')}
 </div>`;
export const beat=line=>`<p data-beat>${line}</p>`;
export function opening(){
 return `<section id="opening" data-hero aria-labelledby="opening-title">
 ${stage(`<a href="#opening" data-name>Navish Kumar</a><p data-role>${role}</p><nav aria-label="Primary">${nav}</nav>`,`<h1 id="opening-title">${statement}</h1>`,captions)}</section>`;
}
// A work's film has the opening's stage: the masthead and the title as its landing line. Its sentences are
// hero/films.mjs's, added with the module (app.mjs).
export function film(slug,title){
 return `<section class="night-sky" data-film="${slug}" aria-labelledby="film-title">
 ${stage(`<a href="#top" data-name>Navish Kumar</a><nav aria-label="Primary">${current('research')}</nav>`,`<h1 id="film-title" tabindex="-1">${title}</h1>`,[])}</section>`;
}
export const bio=['I’m a PhD researcher at the University of Basel, working with Aurelien Lucchi.','Before continual learning, I worked on spectral graph theory, online conversations and urban delivery.'];
// As listed on his Google Scholar profile.
export const institutions=['University of Basel','TU Darmstadt','RIKEN AIP','IIT Kharagpur','IIT Hyderabad','Simon Fraser University','MIT-IBM Watson AI Lab','IT University of Copenhagen','University of Alabama','Kale AI'];
export const interests=['Continual learning','Bayesian optimization','Machine learning','Spectral graph theory'];
export function about(){
 return `<footer class="site-footer part" id="about" aria-labelledby="about-title"><h2 id="about-title" class="label">About</h2>
 <div><p>${bio.join(' ')}</p>
 <p class="coauthors"><span>Co-authors at</span> ${institutions.join(', ')}.</p>
 <p class="links"><a href="mailto:${email}">${email}</a><a href="#cv">CV</a>${profiles.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}</p></div></footer>`;
}
