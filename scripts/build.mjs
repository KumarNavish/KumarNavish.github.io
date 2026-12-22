import {writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {headline,contact,email,profiles,interests} from '../modules/fieldnotes.mjs';
import {home} from '../modules/render.mjs';
import {works,papers} from '../modules/content.mjs';
export const description='Navish Kumar is a PhD researcher in machine learning at the University of Basel. He works on continual learning and optimization: current research, papers, built systems and path.';
const person={'@context':'https://schema.org','@type':'Person',name:'Navish Kumar',url:'https://kumarnavish.github.io/',email:'mailto:'+email,jobTitle:'PhD researcher',affiliation:{'@type':'CollegeOrUniversity',name:'University of Basel'},alumniOf:{'@type':'CollegeOrUniversity',name:'IIT Kharagpur'},knowsAbout:interests,sameAs:profiles.map(p=>p[1])};
const font=f=>`<link rel="preload" href="./assets/${f}.woff" as="font" type="font/woff" crossorigin>`;
// The first screen's own style comes with hero/line.mjs; until then site.css has a plain one.
const lineStyle=existsSync(new URL('../hero/line.css',import.meta.url))?'<link rel="stylesheet" href="./hero/line.css">':'';
export const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="portfolio-release" content="research-13"><meta name="theme-color" content="#f3eee4"><meta name="color-scheme" content="light">
<title>${headline}</title><meta name="description" content="${description}"><link rel="canonical" href="https://kumarnavish.github.io/">
<meta property="og:type" content="profile"><meta property="og:site_name" content="Navish Kumar"><meta property="og:title" content="${headline}"><meta property="og:description" content="${description}"><meta property="og:url" content="https://kumarnavish.github.io/"><meta property="profile:first_name" content="Navish"><meta property="profile:last_name" content="Kumar"><meta name="twitter:card" content="summary">
<script type="application/ld+json">${JSON.stringify(person)}</script>
<link rel="icon" href="./favicon.svg" type="image/svg+xml">${font('Fraunces_400Regular')}${font('DMSans_400Regular')}
<link rel="stylesheet" href="./site.css?v=18"><link rel="stylesheet" href="./hero/hero.css">${lineStyle}</head>
<body data-view="home"><a class="skip-link" href="#main">Skip to content</a><main id="main">${home()}</main>${contact()}<script type="module" src="./modules/app.mjs?v=18"></script></body></html>
`;
if(import.meta.url===`file://${process.argv[1]}`){
 await writeFile(new URL('../index.html',import.meta.url),html);
 console.log(`Built the home page: the first screen, the four works, ${papers.length} papers and ${works.length} pages of work.`);
}
