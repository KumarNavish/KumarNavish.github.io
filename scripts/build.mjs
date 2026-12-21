import {writeFile} from 'node:fs/promises';
import {headline,masthead,about,email} from '../modules/fieldnotes.mjs';
import {home} from '../modules/render.mjs';
import {works} from '../modules/content.mjs';
const description='Navish Kumar studies how machines learn something new without losing what they already know. Continual learning research at the University of Basel.';
const person={'@context':'https://schema.org','@type':'Person',name:'Navish Kumar',url:'https://kumarnavish.github.io/',email:'mailto:'+email,jobTitle:'PhD researcher',affiliation:{'@type':'CollegeOrUniversity',name:'University of Basel'},knowsAbout:['Continual learning','Machine learning'],sameAs:['https://github.com/KumarNavish','https://scholar.google.com/citations?user=BFCHfngAAAAJ','https://dmi.unibas.ch/de/personen/navish-kumar/']};
const font=f=>`<link rel="preload" href="./assets/${f}.woff" as="font" type="font/woff" crossorigin>`;
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="portfolio-release" content="research-8"><meta name="theme-color" content="#f3eee4"><meta name="color-scheme" content="light">
<title>${headline}</title><meta name="description" content="${description}"><link rel="canonical" href="https://kumarnavish.github.io/">
<meta property="og:type" content="website"><meta property="og:site_name" content="Navish Kumar"><meta property="og:title" content="${headline}"><meta property="og:description" content="${description}"><meta property="og:url" content="https://kumarnavish.github.io/"><meta name="twitter:card" content="summary">
<script type="application/ld+json">${JSON.stringify(person)}</script>
<link rel="icon" href="./favicon.svg" type="image/svg+xml">${font('Fraunces_400Regular')}${font('DMSans_400Regular')}
<link rel="stylesheet" href="./worlds.css?v=research-8"><link rel="stylesheet" href="./narrative.css?v=research-8"><link rel="stylesheet" href="./site.css?v=9"><link rel="stylesheet" href="./hero/hero.css"></head>
<body data-view="home"><a class="skip-link" href="#main">Skip to content</a>${masthead()}<main id="main">${home()}</main>${about()}<script type="module" src="./modules/app.mjs?v=9"></script></body></html>
`;
await writeFile(new URL('../index.html',import.meta.url),html);
console.log(`Built the research page, papers and ${works.length} interactive essays.`);
