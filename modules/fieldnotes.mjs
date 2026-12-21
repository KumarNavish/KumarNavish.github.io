// Who he is, the opening and the parts every route shares: the masthead and About.
const gh='https://github.com/KumarNavish';
export const email='navish.kumar@unibas.ch';
export const role='PhD researcher · University of Basel';
export const headline='Navish Kumar · Continual learning · University of Basel';
export const profiles=[['GitHub',gh],['Google Scholar','https://scholar.google.com/citations?user=BFCHfngAAAAJ'],['University profile','https://dmi.unibas.ch/de/personen/navish-kumar/']];
const nav='<a href="#research">Research</a><a href="#papers">Papers</a><a href="#about">About</a>';
// The masthead marks the section a page belongs to (aria-current and a quiet underline): Research for the
// current work, notes, systems and the index; Papers for a paper; About for the CV.
export function masthead(current=''){
 return `<header class="site-header"><a href="#top" class="identity">Navish Kumar</a>
 <nav aria-label="Primary">${current?nav.replace(`href="#${current}">`,`href="#${current}" aria-current="true">`):nav}</nav></header>`;
}

// The opening belongs to hero/ (see hero/README.md). The page writes it, so the first paint is the landing
// and it reads without JavaScript: the name, the role, the navigation, the statement and the seven sentences.
export const statement='I study how machines learn something new without losing what they already know.';
export const beats=[
 'A model learns from examples.',
 'With enough of them, it sees a pattern.',
 'Then it learns something new.',
 'It can keep only a few of the old examples.',
 'It still gets those three exactly right.',
 'It’s lost the pattern between them.',
 'Which three would you keep?'
];
export function opening(){
 return `<section id="opening" data-hero aria-labelledby="opening-title">
 <div class="ns-stage at-stage">
 <div class="ns-plate" aria-hidden="true"><picture><source media="(max-aspect-ratio: 1/1)" srcset="./hero/hill-phone.webp"><img fetchpriority="high" src="./hero/hill.webp" alt=""></picture></div>
 <header><a href="#opening" data-name>Navish Kumar</a><p data-role>${role}</p><nav aria-label="Primary">${nav}</nav></header>
 <h1 id="opening-title">${statement}</h1>
 ${beats.map(b=>`<p data-beat>${b}</p>`).join('\n ')}
 </div></section>`;
}

// The Research section's opening, in his voice.
export const intro='A learning system never keeps its whole past. It keeps a few examples, one average per class, the top of a distribution, the habits of each voter. I ask what that remnant still determines, exactly, and I prove the answer. Four times now, the answer has overturned the rule of thumb.';
export const closing='If one of these is your problem too, <a href="mailto:navish.kumar@unibas.ch">write to me</a>.';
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
