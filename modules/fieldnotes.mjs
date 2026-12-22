// Who he is, the opening, his background, and the parts every route shares: the masthead and Contact.
export const email='navish.kumar@unibas.ch';
export const role='PhD researcher in machine learning, University of Basel';
export const question='When is a little enough?';
export const headline=`Navish Kumar · ${question}`;
export const profiles=[['Google Scholar','https://scholar.google.com/citations?user=BFCHfngAAAAJ'],['GitHub','https://github.com/KumarNavish'],['University profile','https://dmi.unibas.ch/de/personen/navish-kumar/']];
export const interests=['Language models','Continual learning','Optimization','Spectral graph theory'];
const nav=['Research','Papers','Applied','Background','Contact'].map(x=>`<a href="#${x.toLowerCase()}">${x}</a>`).join('');
// section: the one a page belongs to, marked in the navigation.
export function masthead(section=''){
 return `<header class="masthead"><a href="#top" class="identity">Navish Kumar</a>
 <nav aria-label="Primary">${nav.replace(`href="#${section}">`,`href="#${section}" aria-current="true">`)}</nav></header>`;
}
// The CV's own sentence.
export const statement='I study how machines learn something new without losing what they already know.';
// The things a model lives on, each the story of one work.
export const little=[['a few examples','silent-memory'],['a few landmarks','signed-drift'],['a few numbers','sparse-cache'],['a few votes','majority']];
// canvas/opening.mjs draws in the free half; the words stand without it.
export function first(){
 return `<section id="top" data-opening aria-labelledby="who">
 ${masthead()}
 <h1 id="who">${question}</h1>
 <p data-count>Thirteen dots, and you see someone walking.</p>
 <p>Models live on little too: ${little.map(([words,slug])=>`<a href="#read/${slug}" data-work="${slug}">${words}</a>`).join(', ')}. I study when that is enough.</p>
 <p class="who">I’m Navish Kumar, a PhD researcher in machine learning at the University of Basel, working with Aurelien Lucchi.</p>
 </section>`;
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
 return `<footer class="part" id="contact" aria-labelledby="contact-title"><h2 id="contact-title" class="name">Contact</h2>
 <p class="email"><a href="mailto:${email}">${email}</a></p>
 <p class="links">${profiles.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}<a href="#cv">CV</a></p></footer>`;
}
