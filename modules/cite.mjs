// BibTeX and conventional citations, built from each paper's record (modules/content.mjs). Fields were checked
// against the public record: Crossref for the two DOIs, arXiv for journal references, OpenReview for TMLR.
const accents={'ö':'{\\"o}','ø':'{\\o}','é':'{\\\'e}','ü':'{\\"u}'};
export const tex=s=>s.replace(/[öøéü]/g,c=>accents[c]).replace(/–/g,'--').replace(/\bTwitter\b/g,'{Twitter}');
// Family names of more than one word, as the public record gives them.
const families={'M. Rajesh Kannan':['Rajesh Kannan','M.']};
export function bibName(name){
 const [family,given]=families[name]||[name.split(' ').at(-1),name.split(' ').slice(0,-1).join(' ')];
 return `${family.includes(' ')?`{${family}}`:family}, ${given}`;
}
export function bibtex(w){
 const b=w.bib,venue=b.type==='article'?['journal',b.journal]:['booktitle',b.booktitle];
 const fields=[['author',w.authors.map(bibName).join(' and ')],['title',w.title],venue,['volume',b.volume],['pages',b.pages],['year',b.year],['publisher',b.publisher],
  ['doi',b.doi],['url',b.url],['eprint',b.eprint],['archivePrefix',b.eprint&&'arXiv']].filter(([,x])=>x);
 return `@${b.type}{${b.key},\n${fields.map(([k,x])=>`  ${k} = {${tex(x)}}`).join(',\n')}\n}`;
}
