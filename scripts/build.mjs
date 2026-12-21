import {writeFile} from 'node:fs/promises';
import {headline,statement,about,email,profiles,role} from '../modules/fieldnotes.mjs';
import {home} from '../modules/render.mjs';
import {works,papers} from '../modules/content.mjs';
// The description is the opening's statement in the third person, then what the page holds.
export const description=`Navish Kumar ${statement.replace(/^I study/,'studies')} ${role.replace(' · ',' at the ')}: current work, publications and background.`;
const person={'@context':'https://schema.org','@type':'Person',name:'Navish Kumar',url:'https://kumarnavish.github.io/',email:'mailto:'+email,jobTitle:'PhD researcher',affiliation:{'@type':'CollegeOrUniversity',name:'University of Basel'},knowsAbout:['Continual learning','Machine learning'],sameAs:profiles.map(p=>p[1])};
const font=f=>`<link rel="preload" href="./assets/${f}.woff" as="font" type="font/woff" crossorigin>`;
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="portfolio-release" content="research-10"><meta name="theme-color" content="#f3eee4"><meta name="color-scheme" content="light">
<title>${headline}</title><meta name="description" content="${description}"><link rel="canonical" href="https://kumarnavish.github.io/">
<meta property="og:type" content="profile"><meta property="og:site_name" content="Navish Kumar"><meta property="og:title" content="${headline}"><meta property="og:description" content="${description}"><meta property="og:url" content="https://kumarnavish.github.io/"><meta property="profile:first_name" content="Navish"><meta property="profile:last_name" content="Kumar"><meta name="twitter:card" content="summary">
<script type="application/ld+json">${JSON.stringify(person)}</script>
<link rel="icon" href="./favicon.svg" type="image/svg+xml">${font('Fraunces_400Regular')}${font('DMSans_400Regular')}
<link rel="stylesheet" href="./site.css?v=13"><link rel="stylesheet" href="./hero/hero.css"></head>
<body data-view="home"><a class="skip-link" href="#main">Skip to content</a><main id="main">${home()}</main>${about()}<script type="module" src="./modules/app.mjs?v=13"></script></body></html>
`;
if(import.meta.url===`file://${process.argv[1]}`){
 await writeFile(new URL('../index.html',import.meta.url),html);
 console.log(`Built the home page: the opening, four lines of current work, ${papers.length} publications and ${works.length} pages of work.`);
}
