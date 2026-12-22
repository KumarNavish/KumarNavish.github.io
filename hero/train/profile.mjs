import {writeFileSync} from 'node:fs'
import {layout,names,years,places} from '../line-layout.mjs'
import {sequence} from '../burin.mjs'
const root=new URL('../',import.meta.url)
const routes=sequence.map(id=>'work/'+id)
const href=route=>'../index.html#'+route
export function positions(mode){
 const {coils,knots,W,H,phone}=layout(mode)
 function pos(x,y,r){return '--x:'+(x/W*100).toFixed(4)+'%;--y:'+(y/H*100).toFixed(4)+'%;--r:'+(r/W*100).toFixed(4)+'cqw'}
 const rules=coils.map(({id,x,y,r})=>'.ln [data-work="'+id+'"]{'+pos(x,y,r)+'}')
 const shift=phone?[[14,29],[0,30]]:[[16,62],[-19,-49]]
 knots.forEach(({x,y,id},i)=>rules.push('.ln [data-place="'+id+'"]{'+pos(x+shift[i][0],y+shift[i][1],0)+'}'))
 return rules.join('\n')
}
writeFileSync(new URL('line-positions.css',root),'/* Generated from line-layout.mjs by train/profile.mjs. */\n'+positions('desk')+'\n@media(min-aspect-ratio:5/3){\n'+positions('wide')+'\n}\n@media(max-width:1000px){\n'+positions('phone')+'\n}\n')
const live=process.argv.includes('--live')
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Navish Kumar · University of Basel</title>
<link rel="icon" href="../favicon.svg"><link rel="stylesheet" href="../site.css"><link rel="stylesheet" href="./line.css"></head>
<body><main>
<section id="top" class="ln" data-line aria-labelledby="who">
<div class="ln-plate" aria-hidden="true"><picture><source media="(max-width:1000px)" srcset="./line-phone.webp"><source media="(min-aspect-ratio:5/3)" srcset="./line-wide.webp"><img alt="" src="./line-desk.webp"></picture></div>
<header><a href="#top">Navish Kumar</a><nav aria-label="Primary"><a href="${href('timeline')}">Work</a><a href="${href('papers')}">Papers</a><a href="${href('cv')}">CV</a><a href="${href('about')}">About</a></nav></header>
<div class="ln-words"><p>PhD researcher in machine learning,<br>University of Basel</p>
<h1 id="who">I study how machines learn something new without losing what they already know.</h1>
<p>I work with Aurelien Lucchi on language models, continual learning and optimization. Before Basel I studied economics at <a href="${href('cv')}" data-light="kharagpur">IIT Kharagpur</a>, and worked on <a href="${href('work/spectral-bounds')}" data-light="spectral-bounds gain-graphs">graphs</a>, <a href="${href('work/interaction-dynamics')}" data-light="interaction-dynamics">online conversations</a> and <a href="${href('work/urban-microregions')}" data-light="urban-microregions">cargo bikes</a>.</p></div>
<ol class="ln-works">
${sequence.map((id,i)=>`<li><a href="${i===5||i===6?'#'+id:href(routes[i])}" data-work="${id}"><b>${names[i]}</b><small>${years[i]}</small></a></li>`).join('\n')}
</ol>
<ol class="ln-places">
${layout().knots.map(({id},i)=>`<li data-place="${id}"><b>${places[i]}</b>${i?'<small>since 2022</small>':'<small>2017</small>'}</li>`).join('\n')}
</ol>
</section>
<dialog id="safepin"><form method="dialog"><button>Close</button></form><img src="figures/print-safepin-day.webp" alt=""><h2>SafePin</h2><p>A landslide blocks the road. Where is it still safe to stop?</p></dialog>
<dialog id="cl-plo"><form method="dialog"><button>Close</button></form><img src="figures/print-cl-plo-day.webp" alt=""><h2>CL-PLO</h2><p>When an update makes a model worse, the system holds it back.</p></dialog>
</main><script type="module">
for(const pin of document.querySelectorAll('dialog'))document.querySelector('[data-work="'+pin.id+'"]').onclick=e=>{e.preventDefault();pin.showModal()}
${live?"import {mountLine} from './line.mjs'; mountLine(document.querySelector('[data-line]'))":''}
</script></body></html>\n`
writeFileSync(new URL('profile.html',root),html)
