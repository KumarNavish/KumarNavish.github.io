import {readFileSync,writeFileSync} from 'node:fs'
import {stories} from './catalog.mjs'
const wording={
 majority:['A majority can be worse than every voter in it','Three models each answer six questions out of ten correctly. How many can they get right together?'],
 'sparse-cache':['A cached distribution is exact at one temperature only','Two teachers leave the same record. What changes when a student asks for a more confident answer?']
}
const page=new URL('index.html',import.meta.url)
const articles=Object.entries(stories).map(([id,s])=>{
 const [title,copy]=wording[id]||[s.title,s.steps[0]]
 return `<article id="${id}"><a href="#work/${id}"><div><p class="field">${s.field}</p><h3>${title}</h3><p>${copy}</p><span class="link">Play</span></div>
 <div class="sketch" data-sketch="${id}"><img src="./stills/${id}.webp" alt="${s.last}" width="1120" height="700"></div></a>
 <noscript><ol>${[...new Set([...s.steps,s.last])].map(sentence=>'<li>'+sentence+'</li>').join('')}</ol></noscript></article>`
}).join('\n')
writeFileSync(page,readFileSync(page,'utf8').replace(/<!-- projects -->[\s\S]*?(?=<\/section>)/,'<!-- projects -->\n'+articles+'\n'))
