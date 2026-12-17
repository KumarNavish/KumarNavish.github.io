import {plate} from './plates.mjs?v=7';
import {compare} from './trails.mjs?v=7';
const gh='https://github.com/KumarNavish';
export const headline='Navish Kumar · Machine learning at the University of Basel';
const out='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>';
const arrow='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
const path=(label,uri)=>`<a href="${uri}" ${uri.startsWith('#work/')?'data-work="'+uri.slice(6)+'"':''}>${label} ${uri.startsWith('#')?arrow:out}</a>`;
export function masthead(){
 return `<header class="site-header"><a href="#top" class="identity" aria-label="Navish Kumar, home"><svg aria-hidden="true" viewBox="0 0 32 32" fill="none"><path d="m2 25 9-15 10 15H2Zm14-8 4-7 10 15h-9M8 15l4 2 2-2"/><circle cx="24" cy="6" r="3"/></svg>Navish Kumar</a>
 <nav aria-label="Primary navigation"><a href="#research">Research</a><a href="#papers">Papers</a>${path('GitHub',gh)}<a href="#contact">Contact</a></nav></header>`;
}
const routes=[
 'M528 501C561 484 545 473 595 470S604 447 635 439 648 423 677 415',
 'M528 501C579 529 578 492 628 509S689 463 725 479 759 437 804 459 831 423 864 443 948 431 965 418',
 'M528 501C526 475 581 465 559 438S614 403 601 379 685 378 674 347 748 354 738 333 783 322 770 300 819 283 809 263 849 253 848 230',
 'M528 501C576 556 609 529 626 550S708 505 733 535 769 566 800 548 865 522 925 527'
];
function landscape(){
 return `<div class="scenery" aria-hidden="true"><div class="panorama">
 <img alt="" src="./assets/alpine.webp" fetchpriority="high" width="2540" height="1349">
 <svg preserveAspectRatio="none" viewBox="0 0 1150 611" class="trails" fill="none" stroke-linejoin="round" stroke-linecap="round">
 <g stroke="#253d41" stroke-width="1.2" class="flock"><path d="M746 160q7-5 11-1 2-5 9-6M769 177q4-3 8 0 1-4 7-4M728 181q4-2 7 1 1-4 6-5"/></g>
 ${routes.map((d,i)=>`<g class="trail t${i}">
 <path d="${d}" stroke="#fff" stroke-width="5" opacity=".86"/>
 <path d="${d}" pathLength="100" stroke="#575757" stroke-width="1.25" stroke-dasharray="2.8 5"/>
 <path d="${d}" class="trace" stroke-width="2.8" pathLength="100" stroke="${i<2?'#175e55':'#b7471e'}"/>
 <g class="scout"><circle r="9" fill="white" stroke="#262626" stroke-width=".85"/><circle r="4" fill="${i<2?'#175e55':'#b7471e'}"/></g>
 ${i<2?`<g class="sign" transform="translate(${i?'965 418':'677 415'})">
 <rect x="-63" y="-44" width="126" height="28" rx="14" fill="white" stroke="#bbb"/>
 <text x="0" y="-25" text-anchor="middle" fill="#171717" font-size="13">${i?'Lake · 60 min':'Pines · 30 min'}</text>
 <path class="check" d="M-4 0l3 3 5-6" fill="none" stroke="#146658" stroke-width="2"/></g>`:''}</g>`).join('')}
 <path class="gap-line" pathLength="100" stroke="#bf4817" stroke-width="4.6" fill="none"/>
 <g data-endpoint-box transform="translate(848 230)"><rect x="-71" y="-65" width="142" height="30" rx="15" fill="#171717"/><text data-endpoint text-anchor="middle" y="-45" font-size="14" fill="white">Pass · 34 min</text></g>
 <g class="prediction"><circle r="8" stroke="white" fill="#b7471e" stroke-width="2.4"/><circle r="2.7" fill="white"/></g>
 <circle cx="528" cy="501" r="6" stroke="#fff9e9" stroke-width="2.5" fill="#183b3c"/>
 <g class="walker"><g class="figure"><ellipse cx="-2" cy="0" rx="9" ry="1.7" fill="#24393c" opacity=".35"/><path d="M-1 -14L-4 -6 -9 -2 -7 -1M-1 -14L3 -8 4 -1 6 -1" stroke="#1e3235" stroke-width="3.1"/>
 <path d="M0 -25L4 -21 3 -12 -4 -12 -4 -22Z" fill="#dd5022"/><path d="M-4 -23L-6 -23 -7 -16 -4 -15" stroke="#1b3737" stroke-width="3.2"/>
 <path d="M2 -21L5 -16 10 -18" stroke="#b73d1a" stroke-width="2.6"/><path d="M10 -19L8 -2" stroke="#183233" stroke-width="1.3"/><circle cx="1" cy="-27" r="3" fill="#1d3737"/><path d="M-2 -28Q0 -34 4 -29L6 -29" fill="#cf4726" stroke="#cf4726"/></g></g>
 </svg></div></div>`;
}
function table(){
 return `<table class="walk-table"><thead><tr><th>Trail</th><th>Length</th><th>Climb</th><th>Walk</th><th>Model</th></tr></thead><tbody>
 ${compare(2).map((w,j)=>`<tr><th scope="row">${w.name}</th><td>${w.km} km</td><td>${w.rise} m</td><td>${w.original} min</td><td data-time="${j}">${w.updated} min</td></tr>`).join('')}</tbody></table>`;
}
export function prologue(){
 return `<section id="top" class="overture" aria-label="An experiment in remembering"><div class="frame" data-step="0">
 ${landscape()}
 <div class="narration">
 <div class="leaf first">
 <p class="folio">PhD researcher &nbsp;·&nbsp; University of Basel</p>
 <h1 tabindex="-1">What does a<br> model forget<br> as it learns?</h1>
 <p class="lede">I’m Navish. I study how we can teach a model something new and still trust it with what it knew yesterday.</p>
 <div class="start"><button data-advance>Try the experiment ${arrow}</button><a href="#research">See my work ↓</a></div></div>
 <div class="leaf">
 <p class="folio">01 &nbsp; / &nbsp; Test the update</p><h2>Two walks.<br> Two perfect scores.</h2>
 <p>Imagine a hiking app has just updated its model. Two agents check its predictions against walks you’ve recorded. Each one tests a different trail.</p>
 ${table()}
 <p>Both times match. You can send one more agent. Which trail would tell you the most?</p>
 <button data-advance>Choose a trail ${arrow}</button>
 </div>
 <div class="leaf">
 <p class="folio">02 &nbsp; / &nbsp; Direct the third agent</p><h2>Where would<br> you send it?</h2>
 <p>Pick a route. The dot follows the model’s prediction. The hiker follows your recorded time.</p>
 <div class="choice" role="group" aria-label="Trail for the third agent"><button data-route="meadow" aria-pressed="false">Gentle meadow</button><button data-route="pass" aria-pressed="true">Steep pass</button></div>
 <table class="walk-table"><thead><tr><th>Trail</th><th>Length</th><th>Climb</th><th>Walk</th><th>Model</th></tr></thead><tbody><tr class="choice-row"><th scope="row">Pass</th><td>2 km</td><td>300 m</td><td>50 min</td><td>34 min</td></tr></tbody></table>
 <div class="clock"><button data-again aria-label="Replay the walk"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/></svg></button><input type="range" data-clock aria-label="Time along the trail" min="0" max="100" value="0"><output data-elapsed>0 min</output></div>
 <p data-outcome aria-live="polite"></p>
 <button data-advance>Change the model ${arrow}</button>
 </div>
 <div class="leaf last"><p class="folio">03 &nbsp; / &nbsp; Try your own rule</p>
 <h2>How much does<br> the climb count?</h2>
 <p>Try changing the cost of climbing. The model adjusts its pace on flat ground to keep both familiar walks right.</p>
 <label class="cost" for="change"><span>Time per 100 m climbed</span><output for="change">2 min</output></label>
 <input id="change" aria-label="Minutes per 100 metres climbed" type="range" min="0" max="20" step="1" value="2">
 <div class="readout"><span data-flat>14 min per km</span><button data-reset>Restore original rule</button></div>
 ${table()}
 <p class="implication"><strong data-difference aria-live="polite"></strong> A steep trail can reveal what a whole collection of gentle walks might miss. That’s why I study which examples a model keeps.</p>
 <a class="into" href="#research">Follow the research ${arrow}</a></div></div>
 <div class="map-key" aria-hidden="true"><i></i>Model<svg class="key-hiker" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="3" r="1.5"/><path d="m5 18 3-5 1-5 2-2 2 4 3 1M9 11l4 3 1 4M9 7l-4 2-1 3"/></svg>Hiker <span data-remaining></span></div>
 <div class="story-nav"><div class="playback"><button data-play-story aria-label="Play story"><svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d="M5 3L16 10 5 17Z"/></svg><span>Play story</span></button><div class="marks">${['Introduction','The familiar trails','Choose the test trail','Try the model'].map((label,j)=>`<button aria-label="${label}" data-beat="${j}"></button>`).join('')}</div><button data-prev-step aria-label="Previous scene">←</button><button data-next-step aria-label="Next scene">→</button></div><span class="scroll-hint">Scroll to follow the trail ↓</span><span class="fiction">Illustrative simulation</span></div>
 </div></section>`;
}
/* Public questions, with worked examples kept separate from manuscript evidence. */
const notes=[
 ['forgetting','Post-training forgetting','Has the model forgotten how to divide?',
 'Suppose we teach a model to explain its answers more clearly. It now writes a beautiful solution to a problem it used to solve, but the answer is wrong.',
 'I study how to tell whether the update changed the underlying skill or just the way the model expresses it. That distinction matters when deciding whether to undo an update.',
 'An imagined reply to (15 − 3) ÷ 4','Explain the calculation','Give only the answer','The subtraction is right. The division is wrong. Would the same model slip up if we asked for just the answer?', [['Explore how skills interfere','#work/experience-replay']]],
 ['replay','Experience replay','What if the practice test is too easy?',
 'Imagine a child who can recite every answer on yesterday’s worksheet. You change the numbers and the child gets stuck. How would you have noticed if you had kept giving the same worksheet?',
 'I study when a model can fit its stored examples while losing the skill they were meant to protect. I compare the questions it practised with fresh ones that require the same reasoning.',
 'Share the fruit equally','12 apples · 3 friends','35 pears · 5 friends','Both children say “four.” One learnt how to divide. The other remembers the answer from yesterday.', [['Inspect the replay example','#work/experience-replay'],['Read its code',gh+'/KumarNavish.github.io/blob/master/modules/worlds/math.mjs']]],
 ['influence','Learning from examples','Which example would change my answer?',
 'You can take a single old exercise into your next lesson. The hardest one might teach you something valuable, but it might have little bearing on the question you actually need to answer.',
 'I want to predict how revisiting a particular example would change a particular prediction. Knowing the direction of that change could help a learner choose what to practise before spending time on another update.',
 'Which lesson might help with 12 ÷ 3?','Practise the same rule','Practise another rule','Both exercises ask for equal groups. They even have the same answer, so a correct response could be misleading.', [['My work on natural gradients','#work/natural-gradient'],['First-author paper','https://arxiv.org/abs/2507.07853']]],
 ['adaptation','Distillation & LoRA','Can a small update carry the lesson?',
 'A teacher shows a model how to fix two different mistakes. The student has only one way to adjust its behaviour. Correcting one answer may push the other further away.',
 'I study how much freedom a small adapter needs to learn from a teacher while protecting earlier skills. If the required change lies outside that space, running the same training for longer cannot put it there.',
 'An illustration in two dimensions','Move along a line','Move across a plane','The student can match the horizontal change. The gap above the line remains, however long it trains.', [['Vary the available rank','#work/rank-feasibility']]],
 ['time','Continual pretraining','When does a correct answer expire?',
 'An old timetable is still useful for learning which stations connect. Rely on it for tomorrow’s departure time and you may miss the train.',
 'In my replication work with the TiC-LM benchmark, I study when older text helps a language model learn and when it keeps a once-correct answer alive. Those two outcomes call for very different choices about what to revisit.',
 'Read the same timetable','Which line stops here?','When does it leave?','Yesterday’s timetable still tells you how to get from A to B.', [['Try the time experiment','#work/tic-lm'],['Original TiC-LM study','https://aclanthology.org/2025.acl-long.1551/']]],
 ['casepath','CasePath','Which decisions depend on a single date?',
 'A lab reports a broken camera in May. The repair shop writes June. The policy ended between those dates, so a single word could change the outcome of the claim.',
 'I work on making each finding traceable to the document behind it. In CasePath a reviewer can correct the date and follow the consequences of that correction without losing the original report.',
 'A fictional claim · two possible dates','Read the claim','Add the repair report','The claim puts the accident before the end of the policy. The repair invoice is a separate piece of evidence.', [['Walk through a claim','#work/casepath'],['Source and tests',gh+'/casepath']]],
 ['sciescape','Sciescape','What stays put when you turn around?',
 'You ask for a clearing in a bamboo forest. A path curves behind you. You turn, take a step, then look back. Is the path where you left it?',
 'I built Sciescape to examine the gap between creating a convincing view and creating a place you can revisit. The recorded scenes show what exists today. Stable movement and a guide who shares your view are the longer-term questions.',
 'A map of the clearing · the dot is you','First view','Look back','You face the bend in the path. A pair of trees stands behind you.', [['See the recorded worlds','https://kumarnavish.github.io/sciescape-research/'],['Project record',gh+'/sciescape-research'],['Spatial sketch','#work/spatial-world']]],
 ['einstein','Einstein Lab','Can you interrupt an explanation?',
 'Halfway through a derivation you lose the thread. You want to point to one line and ask where a term came from, without starting the whole explanation again.',
 'I worked on a voice research companion that brings a source passage into the conversation. The public prototype documents a revealing failure too. It could guide a reader through marked steps, yet struggled when the reader interrupted.',
 'An example from a maths lesson','Follow the derivation','Ask about a line','“Why can you take away the three?” A reader who asks this needs to see the step the guide skipped.', [['Inspect the prototype',gh+'/EinsteinLab-public'],['Read the evaluation',gh+'/EinsteinLab-public/blob/main/docs/OPUS_FINAL_REVIEW.md']]]
];
export const ids=notes.map(n=>n[0]);
const icons=['M5 5h15M5 12h10M5 19h6m5 0h3','M3 12a9 9 0 1 0 3-7L3 9m0-6v6h6M12 7v5l4 2','M3 5l9 7 8-1M3 19l9-7m4-4 4 3-3 4','M4 5v15h16M4 20 18 6M12 6h6v6','M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 6v6l5 2','M5 3h10l4 4v14H5ZM8 11h8m-8 4h5','M2 18l5-8 4 4 5-9 6 13ZM3 21h18','M2 12h2m3-5v10m4-14v18m4-15v12m4-9v6m3-3h1'];
const alternatives={
 forgetting:'Now the model gets it right. That changes what I would test next. I’d try several new problems in both formats before concluding that a skill was lost.',
 replay:'This time the answer is seven. A child who kept saying “four” would have passed every test we gave them yesterday.',
 influence:'The numbers in this lesson are familiar, but the operation has changed. What I need to measure is how each lesson changes the next prediction.',
 adaptation:'With a second independent direction the student can reach the target. In a real model the challenge is to identify the directions that matter.',
 time:'If you arrive for the old departure, your train has already left. Learning the new time should still leave you with the right route.',
 casepath:'The repair shop puts the accident after the policy ended. Pause the decision and check the date. The amount on the invoice is still the same.',
 sciescape:'The two trees come into view. For a guide to give directions here, it needs to know where you are looking as well as where the trees are.',
 einstein:'Subtracting the same amount on both sides keeps the equation balanced. A good guide can pause here, explain that move and pick up where you stopped.'
};
function sketch(id){
 const labels={
 forgetting:['With an explanation','15 − 3 = 12, so 12 ÷ 4 = 4','With a shorter prompt','3'],
 replay:['Practised','12 apples ÷ 3 friends','Held out','35 pears ÷ 5 friends'],
 influence:['Practise division','8 ÷ 2 = 4','Practise addition','8 + 2 = 10'],
 time:['Route  ·  A → B','Same stations','Departure  ·  A → B','08:40 → 08:15'],
 casepath:['Policy ends on 31 May','“My camera broke on 12 May.”','Claim  /  Repair report','12 May  ≠  12 June'],
 einstein:['The explanation','x + 3 = 8  →  x = 5','The missing step','“Why subtract 3 on both sides?”']
 };
 if(id==='adaptation')return `<svg viewBox="0 0 350 126" aria-label="The target point above the line becomes reachable inside the plane." role="img"><path class="plane" d="M30 83 98 12H320L252 83Z" fill="#d1dfd3"/><path d="M30 83H252" stroke="#2f6a59" stroke-width="2"/><path d="M73 83H195V32" stroke="#2f6a59" stroke-dasharray="4 4" fill="none"/><circle cx="73" cy="83" r="4"/><circle cx="195" cy="32" r="6" fill="#b44526"/><circle class="can" cx="195" cy="83" r="10" fill="none" stroke="#30574c" stroke-width="2"/><text x="210" y="36">Target</text><text x="54" y="107">Start</text></svg>`;
 if(id==='sciescape')return `<svg viewBox="0 0 350 126" role="img" aria-label="A fixed arrangement of trees and a curving footpath"><g class="grove"><path d="M175 68l-39 -57q39 -14 78 0Z" fill="#efb16c" opacity=".64"/></g><circle cx="175" cy="68" r="5" fill="#193e38"/><g><path d="M172 123Q109 92 172 71T162 14" fill="none" stroke="#b64b27" stroke-width="2" stroke-dasharray="3 4"/>${[[67,93],[90,67],[180,47],[118,48],[231,92],[258,80],[261,35],[183,120],[150,117]].map(([x,y])=>`<path d="M${x} ${y}l12 -25 12 25Z" fill="#437460"/>`).join('')}</g></svg>`;
 return plate(id,labels[id]);
}
export function notebook(){
 return `<section class="notebook desk" id="research">
 <div class="sect-head"><p class="folio">Current work</p><h2>What changes, and<br>what should <em>stay?</em></h2><p>I study how models keep old skills as they learn. I also build tools that let people trace a decision, revisit a place or question one step in an explanation.</p></div>
 <div class="folio-grid"><nav aria-label="Current research and systems">${notes.map(([id,name],j)=>`${j===0||j===5?'<h3 class="group">'+(j?'Systems &amp; prototypes':'Learning over time')+'</h3>':''}<a href="#project/${id}" data-note="${id}"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="${icons[j]}"/></svg>${name}${arrow}</a>`).join('')}</nav>
 <div class="studies"><a class="all-topics" href="#research">↑ All projects</a>${notes.map(([id,name,head,why,approach,action,one,two,insight,links],j)=>`<article id="project/${id}" data-study="${id}"><p class="folio">${j===4?'Replication':j>4?'Research prototype':'Open question'} &nbsp; / &nbsp; ${name}</p>
 <h3 tabindex="-1">${head}</h3><p>${why}</p>
 <div class="scene" data-state="0"><p>${action}</p>
 ${sketch(id)}<div class="duo" role="group" aria-label="${action}"><button aria-pressed="true">${one}</button><button aria-pressed="false">${two}</button></div><p class="take" aria-live="polite"><span>${insight}</span><span hidden>${alternatives[id]}</span></p></div>
 <p>${approach}</p><div class="routes">${links.map(a=>path(...a)).join('')}</div></article>`).join('')}</div></div></section>`;
}
export function writing(works){
 return `<section class="notebook papers" id="papers"><div class="sect-head"><p class="folio">Selected publications</p><h2>Where the questions<br>came <em>from.</em></h2><p>I started by studying relationships in networks. Later, I wanted to understand when a learning rule settles on a solution. That led me to ask what happens to the skills a model picked up along the way.</p></div>
 <div class="bibliography">${works.filter(w=>w.period==='past').reverse().map(w=>`<article><p>${w.year} &nbsp; · &nbsp; ${w.id==='natural-gradient'?'TMLR · First author':w.status.replace('Published · ','')}</p><h3>${w.fullTitle}</h3><div class="routes">${path('Read paper',w.sources[0].url)}${path('Explore the idea','#work/'+w.id)}</div></article>`).join('')}</div>
 <div class="routes indexes">${path('All publications','https://scholar.google.com/citations?user=BFCHfngAAAAJ')}${path('Interactive archive','#timeline')}</div></section>`;
}
