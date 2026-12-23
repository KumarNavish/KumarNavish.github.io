// Writes index.html from modules/content.mjs. Run it after changing words; the result is committed.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { site, name, role, question, profiles, projects, papers } from '../modules/content.mjs';
import { home, pages } from '../modules/render.mjs';

const title = `${name} · Machine learning, University of Basel`;
const description = `${question} ${name}, ${role}.`;
const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name,
  url: site,
  jobTitle: 'PhD student',
  affiliation: { '@type': 'CollegeOrUniversity', name: 'University of Basel' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'IIT Kharagpur' },
  sameAs: profiles.slice(0, 2).map(([, url]) => url),
};
const open = [...projects, ...papers].map((p) => p.id);
const font = (f) => `<link rel="preload" href="assets/${f}.woff2" as="font" type="font/woff2" crossorigin>`;
// An address that opens a project shows its page at once, before any module has come.
const early = `<script>{const h=document.documentElement;h.classList.add('js');const m=location.hash.match(/^#(${open.join('|')})(\\/|$)/);if(m){h.dataset.open=m[1];document.head.append(Object.assign(document.createElement('style'),{textContent:'[data-open] #'+m[1]+'-page{display:block!important}'}))}else document.head.append(Object.assign(document.createElement('link'),{rel:'preload',href:'data/home/${projects[0].id}.webp',as:'fetch',crossOrigin:''}))}</script>`;

export const html = () => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="${site}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${name}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${site}">
<meta property="og:image" content="${site}assets/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="The home page: ${name}, and a sheet of 158 photos of birds that an AI keeps like flashcards"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(person)}</script>
<meta name="theme-color" content="#ffffff"><link rel="icon" href="favicon.svg" type="image/svg+xml">
${font('fraunces')}${font('dm-sans')}<link rel="stylesheet" href="site.css"><link rel="stylesheet" href="film.css">
${early}
<script type="module" src="modules/app.mjs"></script>${['frame', 'address', 'home', 'stage', 'film', 'known'].map((m) => `<link rel="modulepreload" href="modules/${m}.mjs">`).join('')}
<noscript><style>.about{display:block;color:var(--ink2)}.show{display:none}.life img{opacity:1}#work .ask{color:inherit;pointer-events:none}</style></noscript></head><body>
${home()}
${pages()}
</body></html>
`;
if (import.meta.url === pathToFileURL(process.argv[1]).href) await writeFile(new URL('../index.html', import.meta.url), html());
