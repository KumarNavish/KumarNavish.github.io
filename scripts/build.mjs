// Writes index.html from modules/content.mjs. Run it after changing words; the result is committed.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { site, name, role, question, profiles, projects } from '../modules/content.mjs';
import { opened } from '../modules/open.mjs';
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
const open = projects.filter((p) => p.data).map((p) => p.id);
const font = (f) => `<link rel="preload" href="assets/${f}.woff2" as="font" type="font/woff2" crossorigin>`;
// The projects of open.mjs bring their own styles.
const styles = Object.keys(opened)
  .map((id) => `<link rel="stylesheet" href="${id}.css">`)
  .join('');
// An address that opens a project shows its page at once, before any module has come.
const early = `<script>{const m=location.hash.match(/^#(${open.join('|')})(\\/|$)/);if(m)document.documentElement.dataset.open=m[1]}</script>`;

export const html = () => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="${site}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${name}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${site}">
<meta property="og:image" content="${site}assets/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="The home page: ${name}, and a sheet of 160 small pages of words sized by their chance"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(person)}</script>
<meta name="theme-color" content="#ffffff"><link rel="icon" href="favicon.svg" type="image/svg+xml">
${font('fraunces')}${font('dm-sans')}<link rel="stylesheet" href="site.css">${styles}
${early}
<script type="module" src="modules/app.mjs"></script>${['frame', 'address', 'distillation', 'sheet', 'ink', 'gap', 'maths', 'tree', 'press'].map((m) => `<link rel="modulepreload" href="modules/${m}.mjs">`).join('')}
<noscript><style>.record{display:block}.show,#papers .show{display:none}#work .ask{color:inherit;pointer-events:none}</style></noscript></head><body>
${home()}
${pages()}
</body></html>
`;
if (import.meta.url === pathToFileURL(process.argv[1]).href) await writeFile(new URL('../index.html', import.meta.url), html());
