import {existsSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import {headline,aim,role,contact,email,profiles,interests} from '../modules/fieldnotes.mjs';
import {home,texts,games as known} from '../modules/render.mjs';
import {papers} from '../modules/content.mjs';
export const description=`${aim} Navish Kumar, ${role}.`;
const person={'@context':'https://schema.org','@type':'Person',name:'Navish Kumar',url:'https://kumarnavish.github.io/',email:'mailto:'+email,jobTitle:'PhD researcher',affiliation:{'@type':'CollegeOrUniversity',name:'University of Basel'},alumniOf:{'@type':'CollegeOrUniversity',name:'IIT Kharagpur'},knowsAbout:interests,sameAs:profiles.map(p=>p[1])};
const font=f=>`<link rel="preload" href="./assets/${f}.woff" as="font" type="font/woff" crossorigin>`;
// Before anything is drawn: at the top of home the opening's place stays white paper until its film runs, 2.5 s at most.
const wait=`<script>if(/^(#top)?$/.test(location.hash)&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const c=document.documentElement.classList;c.add('waiting');setTimeout(()=>c.remove('waiting'),2500)}</script>`;
// The works that have a game (modules/game.mjs); without table/play.mjs none has.
const play=new URL('../table/play.mjs',import.meta.url);
export const {games}=existsSync(play)?await import(play):{games:[]};
const name=list=>{known.clear();for(const id of list)known.add(id);};
name(games);
// A function, so that the browser checks can write the page with other films and games.
export function html(played=games){name(played);const page=write(played);name(games);return page;}
const write=played=>`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="portfolio-release" content="research-17"><meta name="theme-color" content="#ffffff"><meta name="color-scheme" content="light">
<title>${headline}</title><meta name="description" content="${description}"><link rel="canonical" href="https://kumarnavish.github.io/">
<meta property="og:type" content="profile"><meta property="og:site_name" content="Navish Kumar"><meta property="og:title" content="${headline}"><meta property="og:description" content="${description}"><meta property="og:url" content="https://kumarnavish.github.io/"><meta property="profile:first_name" content="Navish"><meta property="profile:last_name" content="Kumar"><meta name="twitter:card" content="summary">
<script type="application/ld+json">${JSON.stringify(person)}</script>
<link rel="icon" href="./favicon.svg" type="image/svg+xml">${font('Fraunces_400Regular')}${font('DMSans_400Regular')}
<link rel="stylesheet" href="./site.css?v=22">${wait}</head>
<body data-view="home"${played.length?` data-games="${played.join(' ')}"`:''}><a class="skip-link" href="#main">Skip to content</a><main id="main">${home()}</main>${texts()}${contact()}<script type="module" src="./modules/app.mjs?v=22"></script></body></html>
`;
if(import.meta.url===`file://${process.argv[1]}`){
 await writeFile(new URL('../index.html',import.meta.url),html());
 console.log(`Built the home page: the opening, the four works and ${papers.length} papers.`);
}
