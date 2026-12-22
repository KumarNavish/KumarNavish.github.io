// Who he is, the opening, his background, and the parts every route shares: the masthead and Contact.
export const email='navish.kumar@unibas.ch';
export const role='PhD researcher in machine learning, University of Basel';
export const headline='Navish Kumar · PhD researcher in machine learning';
export const aim='I want to understand when a model can be trusted to remember, to copy and to agree.';
export const profiles=[['Google Scholar','https://scholar.google.com/citations?user=BFCHfngAAAAJ'],['GitHub','https://github.com/KumarNavish'],['University profile','https://dmi.unibas.ch/de/personen/navish-kumar/']];
export const interests=['Language models','Continual learning','Optimization','Spectral graph theory'];
const nav=['Research','Papers','Applied','Background','Contact'].map(x=>`<a href="#${x.toLowerCase()}">${x}</a>`).join('');
const primary=(section='')=>`<nav aria-label="Primary">${nav.replace(`href="#${section}">`,`href="#${section}" aria-current="true">`)}</nav>`;
// section: the one a page belongs to, marked in the navigation.
export const masthead=section=>`<header class="masthead"><a href="#top" class="identity">Navish Kumar</a>
 ${primary(section)}</header>`;
// The CV's own sentence.
export const statement='I study how machines learn something new without losing what they already know.';
// The first screen: his name, large, beside the opening film, which plays once and rests on its poster. On that, each
// object is a link to its scene: objects lists [slug, name, title, x, y, w, h], in fractions of the picture.
export function first(poster,objects=[]){
 return `<section id="top" class="scene${poster?'':' bare'}" aria-labelledby="who">
 <header class="masthead">${primary()}</header>
 <div class="words"><h1 id="who">Navish <span>Kumar</span></h1>
 <p class="role">${role}</p>
 <p class="sentence">${aim} These are the four experiments on my table.</p></div>
 ${poster&&`<div class="film">${poster}<div class="objects">${objects.map(([slug,name,title,...at])=>`<a href="#${slug}" data-name="${name}" aria-label="${name}: ${title}" style="${at.map((v,i)=>`--${'xywh'[i]}:${v}`).join(';')}"></a>`).join('')}</div></div>`}
 </section>`;
}

// His two places, newest first; the research stays, dated for the CV.
export const background=[
 {place:'University of Basel',years:'since 2022',line:'PhD in Mathematics and Computer Science, in the Optimization of Machine Learning Systems group, with Aurelien Lucchi and Volker Roth.'},
 {place:'IIT Kharagpur',years:'2017–2022',line:'Integrated BSc and MSc in Economics.'}
];
export const visited='ETH Zürich, Aalto University, IT University of Copenhagen, Kyushu University, University of Bergen, and the Institute of Mathematical Sciences, Chennai.';
export const stays=[['2022','IT University of Copenhagen, remote'],['2022','Aalto University'],['2021','ETH Zürich, ThinkSwiss scholar'],['2020–21','Kyushu University'],['2019','University of Bergen'],['2019','Institute of Mathematical Sciences, Chennai']];
export function contact(){
 return `<footer class="part" id="contact" aria-labelledby="contact-title"><h2 id="contact-title" class="huge">Contact</h2>
 <p class="email"><a href="mailto:${email}">${email}</a></p>
 <p class="links">${profiles.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}<a href="#cv">CV</a></p></footer>`;
}
