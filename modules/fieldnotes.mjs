// Who he is, the opening and the parts every route shares: the masthead and About.
const gh='https://github.com/KumarNavish';
export const email='navish.kumar@unibas.ch';
export const role='PhD researcher · University of Basel';
export const headline='Navish Kumar · Continual learning · University of Basel';
export const profiles=[['GitHub',gh],['Google Scholar','https://scholar.google.com/citations?user=BFCHfngAAAAJ'],['University profile','https://dmi.unibas.ch/de/personen/navish-kumar/']];
const nav='<a href="#research">Research</a><a href="#papers">Papers</a><a href="#about">About</a>';
export function masthead(){
 return `<header class="site-header"><a href="#top" class="identity">Navish Kumar</a>
 <nav aria-label="Primary">${nav}</nav></header>`;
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

// What he works on, in one paragraph, above the current work.
export const intro='I work on continual learning: what a model keeps of what it has learned when it learns something new, and what a stored summary of the past (a few replayed examples, a class mean, a truncated teacher distribution, the answers of a panel) can and cannot preserve. Each line of work below states its mechanism exactly and tests it in experiments.';
export const bio=['I’m a PhD researcher at the University of Basel, working with Aurelien Lucchi.','Before continual learning, I worked on spectral graph theory, online conversations and urban delivery.'];
export function about(){
 return `<footer class="site-footer part" id="about" aria-labelledby="about-title"><h2 id="about-title" class="label">About</h2>
 <div><p>${bio.join(' ')}</p>
 <p class="links"><a href="mailto:${email}">${email}</a>${profiles.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}</p></div></footer>`;
}
