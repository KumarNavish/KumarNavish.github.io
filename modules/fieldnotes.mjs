import {chapters,embargo} from './chapters.mjs?v=3';
const gh='https://github.com/KumarNavish';
export const email='navish.kumar@unibas.ch';
export const headline='Navish Kumar · Continual learning · University of Basel';
const out='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
const arrow='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const path=(label,uri)=>`<a href="${uri}" ${uri.startsWith('#work/')?'data-work="'+uri.slice(6)+'"':''}>${label} ${uri.startsWith('#')?arrow:out}</a>`;
export function masthead(){
 return `<header class="site-header"><a href="#top" class="identity">Navish Kumar</a>
 <nav aria-label="Primary"><a href="#research">Research</a><a href="#papers">Papers</a><a href="mailto:${email}">Email</a></nav></header>`;
}

// The opening belongs to hero/ (see hero/README.md). The page writes it, so the first paint is the landing
// and it reads without JavaScript: the name, the navigation, the statement and the seven sentences in order.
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
 <header><a href="#opening" data-name>Navish Kumar</a><nav aria-label="Primary"><a href="#research">Research</a><a href="#papers">Papers</a><a href="#about">About</a></nav></header>
 <h1 id="opening-title">${statement}</h1>
 ${beats.map(b=>`<p data-beat>${b}</p>`).join('\n ')}
 </div></section>`;
}

// Each example states its rule. None of the illustrative predictions are measurements.
export const examples=[
 {shape:'Circle',colour:'Blue'}, {shape:'Square',colour:'Orange'},
 {shape:'Circle',colour:'Orange'}, {shape:'Square',colour:'Blue'}
];
export const predict=({shape,colour},after)=>after?(colour==='Blue'?'Circle':'Square'):shape;
const check='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10l4 4 8-9"/></svg>';
const cross='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M5 15 15 5"/></svg>';
function prediction(item,after){
 const answer=predict(item,after),ok=answer===item.shape;
 return `<span class="guess ${ok?'right':'wrong'}" ${after?'':'hidden'}>${answer}${ok?check:cross}<span class="visually-hidden">, ${ok?'correct':'incorrect'}</span></span>`;
}
function comparison(label,options,content,take,initial=0){
 return `<figure class="example" data-state="${initial}">
 <div class="figure-heading"><figcaption>${label}</figcaption><div role="group" class="switch" aria-label="${label}">${options.map((s,i)=>`<button aria-pressed="${initial===i}">${s}</button>`).join('')}</div></div>
 ${content}
 <p class="take" aria-live="polite">${take.map((t,i)=>`<span ${initial===i?'':'hidden'}>${t}</span>`).join('')}</p></figure>`;
}
function shapes(){
 const groups=['Stored images','Unseen images'].map((name,j)=>`<div class="images"><h3>${name}</h3>${examples.slice(2*j,2*j+2).map(x=>`<div class="sample"><span role="img" aria-label="${x.colour} ${x.shape.toLowerCase()}" class="shape ${x.colour} ${x.shape}"></span>${prediction(x,false)}${prediction(x,true)}</div>`).join('')}</div>`).join('');
 return comparison('Illustrative predictions',['Before update','After update'],`<div class="samples">${groups}</div>`,[
  'The model identifies each shape correctly, whichever colour it comes in.',
  'The model now calls anything blue a circle and anything orange a square. Both stored images still get the right answer.'
 ],1);
}
function pair(label,options,rows,take){
 return comparison(label,options,`<div class="pair">${rows.map(([caption,a,b])=>`<div><span>${caption}</span><strong>${a===b?a:`<span>${a}</span><span hidden>${b}</span>`}</strong></div>`).join('')}</div>`,take);
}
function rank(){
 return comparison('A linear example',['Rank 1','Rank 2'],`<svg class="rank" viewBox="0 0 340 141" role="img" aria-label="Two desired changes point in perpendicular directions. A rank-one update can only produce changes along one line.">
 <path class="plane" d="M72 115V13H269V115Z"/><path d="M35 115H305" stroke="currentColor" opacity=".28" stroke-dasharray="4 4"/>
 <path d="M72 115H267m-7-6 7 6-7 6" stroke="currentColor" stroke-width="2.2" fill="none"/>
 <path d="M72 115V22" stroke="currentColor" opacity=".55" stroke-dasharray="4 4"/>
 <path class="up" d="M72 115V22m-6 7 6-7 6 7" stroke="currentColor" stroke-width="2.2" fill="none"/>
 <circle cx="72" cy="115" r="4" fill="currentColor"/><circle cx="72" cy="22" r="5" fill="var(--paper)" stroke="currentColor"/>
 <text x="89" y="26">Second change</text><text x="182" y="100">First change</text></svg>`,[
 'Both outputs can change along only one line. If we match the first change exactly, we miss the second.',
 'A rank-two update can produce both directions. Whether training finds the right update is a separate question.'
 ]);
}
const projects=[
 {id:'replay',name:'Experience replay',
 title:'Can a model forget a skill and still get every stored example right?',
 lead:'A model learns to tell circles from squares. As it learns a new task, we show it two old images again to help it remember. This is called <strong>replay</strong>.',
 figure:shapes,
 research:'In my experiments, I keep the same set of images and change how the model sees them. Does showing a different crop each time help it recognise new examples of the same classes?',
 links:[['How replay changes an update','#work/experience-replay']]},
 {id:'forgetting',name:'Post-training forgetting',
 title:'Has the model forgotten how to solve the problem?',
 lead:'After further training, a language model can score worse on a maths test it used to pass. Can it still solve the same problems if we ask in a different way?',
 figure:()=>pair('Illustrative responses',['Explain each step','Answer only'],[
 ['Problem','(15 − 3) ÷ 4','(15 − 3) ÷ 4'],['Model response','15 − 3 = 12, so 12 ÷ 4 = 4','3']],
 ['The calculation goes wrong at the division step. One wrong answer leaves several explanations open.','A shorter prompt recovers the right answer here. We need more problems to tell whether that change is reliable.']),
 research:'I compare the same problems before and after training, keeping the scoring rule fixed. A drop across several ways of asking gives stronger evidence of forgetting than a drop in a single format.',
 links:[['Choosing what to replay','#project/replay']]},
 {id:'influence',name:'Example influence',
 title:'Which old example would change this prediction?',
 lead:'A model has started making a particular mistake. Training again on every old example is expensive, and the example it gets most wrong may have little effect on the answer we care about.',
 figure:()=>pair('Loss gradients',['Aligned gradients','Opposing gradients'],[
 ['Training example','→','→'],['Target example','→','←']],
 ['Each arrow points towards higher error. A small training step goes against the first arrow. Here that also reduces the error on the target.','The arrows now point in opposite directions. A small step that helps the training example makes the target prediction worse.']),
 research:'I study whether we can predict the direction and size of that change before taking the step. The test is to compare the prediction with what actually happens when we replay each candidate.',
 links:[['Related work on natural gradients','#work/natural-gradient']]},
 {id:'adaptation',name:'Distillation & LoRA',
 title:'Can a small update learn everything the teacher shows it?',
 lead:'In distillation, a student model learns to reproduce a teacher’s outputs. A low-rank adapter (LoRA) limits how many independent directions a layer can change in. Sometimes the teacher asks for more.',
 figure:rank,
 research:'I study how to tell when the adapter lacks the capacity to learn a new behaviour while keeping an old one. That distinction matters when choosing between training longer and increasing the rank.',
 links:[['Test a rank constraint','#work/rank-feasibility']]},
 {id:'time',name:'Continual pretraining',
 title:'When should a model forget an old answer?',
 lead:'Training on older text can preserve useful knowledge. It can also reinforce facts that have gone out of date. A test that rewards every old answer treats both outcomes as success.',
 figure:()=>pair('Illustrative timetable',['Old timetable','New timetable'],[
 ['Stops','Basel → Zürich','Basel → Zürich'],['Departure','08:40','08:15']],
 ['The old text teaches both the route and the departure time.','The route is still useful. Repeating the old departure time would make someone miss the train.']),
 research:'In my TiC-LM replication, I study how much older text to mix into each new round of training. With a fixed training budget, each old passage takes the place of a new one.',
 links:[['Explore the trade-off','#work/tic-lm'],['Original TiC-LM paper','https://aclanthology.org/2025.acl-long.1551/']]},
 {id:'casepath',name:'CasePath',
 title:'Which decisions depend on a disputed fact?',
 lead:'A claim gives the date of an accident as May. A repair report says June. The policy expired in between. A reviewer needs to see which findings depend on that date and where each date came from.',
 research:'I built CasePath to make these dependencies visible. A reviewer can trace a finding back to its source and see which decisions need another look when the evidence changes.',
 links:[['Inspect a sample claim','#work/casepath'],['Code',gh+'/casepath']]},
 {id:'sciescape',name:'Sciescape',
 title:'Can you point out a mistake inside a generated scene?',
 lead:'“Move that one to the left” is easy to understand if you can see what the speaker is looking at. A language interface has to connect those words to a specific object and viewpoint.',
 research:'Sciescape explores how people describe and revise a place. I’m interested in what changes when a guide can share the user’s view of the scene.',
 links:[['Recorded scenes','https://kumarnavish.github.io/sciescape-research/'],['Project record',gh+'/sciescape-research'],['Spatial example','#work/spatial-world']]},
 {id:'einstein',name:'Einstein Lab',
 title:'Can a spoken explanation survive an interruption?',
 lead:'A reader stops a derivation to ask where a term came from. The guide needs to find the relevant line, answer the question and return to the point where the reader stopped.',
 research:'I worked on a voice companion that connects an explanation to a source passage. The prototype could follow marked steps, but it struggled when a reader interrupted. The evaluation documents where it lost the thread.',
 links:[['Prototype evaluation',gh+'/EinsteinLab-public/blob/main/docs/OPUS_FINAL_REVIEW.md'],['Code',gh+'/EinsteinLab-public']]}
];
export const ids=projects.map(p=>p.id);
const questions=projects.slice(0,5),prototypes=projects.slice(5);
const named=list=>list.map((x,i)=>(i?i===list.length-1?' and ':', ':'')+x).join('');
// The current questions come first, as plain lines until their scenes are published, then the earlier ones.
export function research(){
 return `<section id="research" class="part" aria-labelledby="research-title"><h2 id="research-title" class="label">Current questions</h2>
 <ol class="questions current">${chapters.map(c=>`<li>${c.question}</li>`).join('')}</ol>
 <p class="aside">${embargo}</p></section>
 <section id="earlier" class="part" aria-labelledby="earlier-title"><h2 id="earlier-title" class="label">Earlier questions</h2>
 <ol class="questions">${questions.map(p=>`<li><a href="#project/${p.id}" data-project="${p.id}">${p.title}</a></li>`).join('')}</ol>
 <p class="aside">I have also built prototypes: ${named(prototypes.map(p=>`<a href="#project/${p.id}" data-project="${p.id}">${p.name}</a>`))}.</p></section>`;
}
// Venue and collaborators come from the records; nothing is added that the data does not hold.
const venue=w=>w.status.replace(/^Published( research)?( · )?/,'');
const authors=w=>(/with (.+?)\.?$/.exec(w.role)||[])[1]?.replace(/ other collaborators$/,' others');
// The title is the paper. One small word opens its explanation, at the end of the line that describes it.
function paper(w){
 const meta=[venue(w),authors(w)&&'with '+authors(w)].filter(Boolean).join(' · ');
 return `<li class="paper"><span class="year">${w.year}</span><div><a class="title" href="${w.sources[0].url}">${w.fullTitle}</a>
 <p class="meta">${meta?meta+' <span class="keep">· ':'<span class="keep">'}<a class="more" href="#work/${w.id}" data-work="${w.id}" aria-label="Explained: ${w.title}">explained</a></span></p></div></li>`;
}
export function writing(works){
 const papers=works.filter(w=>w.period==='past').reverse();
 const first=papers.filter(w=>w.id==='natural-gradient'),rest=papers.filter(w=>w.id!=='natural-gradient');
 return `<section id="papers" class="part" aria-labelledby="papers-title"><h2 id="papers-title" class="label">Papers</h2>
 <ol class="papers">${[...first,...rest].map(paper).join('')}</ol>
 <p class="routes">${path('Interactive archive','#timeline')}</p></section>`;
}
export function about(){
 return `<footer class="site-footer part" id="about" aria-labelledby="about-title"><h2 id="about-title" class="label">About</h2>
 <p>I’m a PhD researcher at the University of Basel, working with Aurelien Lucchi. Before continual learning, I worked on spectral graph theory, online conversations and urban delivery.</p>
 <p class="routes"><a href="mailto:${email}">${email}</a><a href="${gh}">GitHub</a><a href="https://scholar.google.com/citations?user=BFCHfngAAAAJ">Google Scholar</a><a href="https://dmi.unibas.ch/de/personen/navish-kumar/">University profile</a></p></footer>`;
}
export const project=id=>projects.find(p=>p.id===id);
export function projectPage(p){
 const i=questions.indexOf(p),next=i<0?null:questions[(i+1)%questions.length];
 return `<article class="project" data-study="${p.id}">
 <a href="#earlier" class="back-link" data-back><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6"/></svg> Earlier questions</a>
 <p class="label">${p.name}</p><h1 tabindex="-1">${p.title}</h1>
 <p>${p.lead}</p>${p.figure?.()||''}<p>${p.research}</p>
 <p class="routes">${p.links.map(a=>path(...a)).join('')}</p>
 ${next?`<a class="next" href="#project/${next.id}" data-project="${next.id}"><span class="label">Next question</span>${next.title}</a>`:''}</article>`;
}
