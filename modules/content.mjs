/** One record per piece of work. Every fact comes from the earlier records in this repository or from the
 * paper's public record (author order from arXiv). Nothing is added that those do not state.
 * kind: paper (published or public preprint), system (built software), note (an earlier question with
 * a short page). routes: every hash route that opens the record; the first is its address. */
import {essays,status} from './arguments.mjs';
import {v,up,n,o,row,sub,sup,paren,bracket,space,$,display} from './math.mjs';
export const me='Navish Kumar';
const gh='https://github.com/KumarNavish';
// The current work first: kind current, an argument each (arguments.mjs), titled by its proposition.
const current=essays.map(e=>({id:e.slug,kind:'current',routes:['work/'+e.slug,'chapter/'+e.slug],year:'2026',sort:2026,
 title:e.title,venue:status,links:[],finding:e.gist,brief:[],essay:e}));
const dot=x=>`<mover accent="true">${x}<mo>˙</mo></mover>`,T=up('⊤'),C=v('C');
export const works=[...current,
 {id:'natural-gradient',kind:'paper',routes:['work/natural-gradient'],year:'2025',sort:2025,
  title:'Optimization Guarantees for Square-Root Natural-Gradient Variational Inference',short:'Natural-gradient guarantees',
  authors:['Navish Kumar','Thomas Möllenhoff','Mohammad Emtiyaz Khan','Aurelien Lucchi'],
  venue:'Transactions on Machine Learning Research (TMLR)',
  links:[['PDF on OpenReview','https://openreview.net/pdf/3da75e8a611992da2d33233fc5bfa44e66728d85.pdf'],['arXiv','https://arxiv.org/abs/2507.07853']],
  finding:'Proves convergence of natural-gradient flow and of square-root natural-gradient Gaussian variational inference when the log-likelihood is strongly concave, under stated regularity and step-size assumptions.',
  brief:['A Gaussian approximation to a posterior carries a best guess and a measure of how uncertain it is, and one update has to improve both while keeping the covariance valid. The paper asks when a particular way of making that update, the square-root natural-gradient step, is guaranteed to converge.',
   'It gives a convergence analysis of natural-gradient flow and of the square-root update (Algorithm 1) for strongly concave log-likelihoods, under additional regularity and step-size assumptions. It does not introduce natural gradients or claim an unconditional guarantee.'],
  why:{
   reason:`In the mean and covariance, or in the natural parameters, the expected loss is not convex. Written in a square root ${$(C)} of the covariance it is, and strongly so when the log-likelihood is strongly concave (Domke, 2019). In ${$(paren(v('m'),o(','),C))}, with ${$(v('g'))} and ${$(v('H'))} the expected gradient and Hessian, the natural-gradient flow has a preconditioner bounded above and below, which turns that strong convexity into a Polyak–Łojasiewicz inequality and so into an exponential rate.`,
   math:display(dot(v('m')),o('='),o('−'),C,sup(C,T),v('g'),o(','),space,dot(C),o('='),C,up('tril'),bracket(v('I'),o('−'),sup(C,T),v('H'),C)),
   example:`In one dimension with curvature ${$(v('h'))} the flow is ${$(dot(v('c')),o('='),v('c'),paren(n(1),o('−'),v('h'),sup(v('c'),n(2))),o('/'),n(2))}. It settles at ${$(sup(v('c'),n(2)),o('='),n(1),o('/'),v('h'))}, the exact variance, and near there its error shrinks like ${$(sup(v('e'),row(o('−'),v('t'))))} whatever ${$(v('h'))} is: at ${$(v('h'),o('='),n(4))} it settles at 1/2, at ${$(v('h'),o('='),n(400))} at 1/20, equally fast.`},
  bib:{type:'article',key:'kumar2025optimization',journal:'Transactions on Machine Learning Research',year:'2025',url:'https://openreview.net/pdf/3da75e8a611992da2d33233fc5bfa44e66728d85.pdf',eprint:'2507.07853'},
  figure:'natural',
  limits:'The figure runs Algorithm 1 on a diagonal quadratic example with exact derivatives. It is not a replay of the paper’s experiments, and one convergence curve is not evidence of a general speed advantage.'},
 {id:'urban-microregions',kind:'paper',routes:['work/urban-microregions'],year:'2022–2023',sort:2023,
  title:'Modelling the performance of delivery vehicles across urban micro-regions to accelerate the transition to cargo-bike logistics',short:'Urban micro-regions',
  authors:['Max Schrader','Navish Kumar','Nicolas Collignon','Esben Sørig','Soonmyeong Yoon','Akash Srivastava','Kai Xu','Maria Astefanoaei'],
  venue:'NeurIPS 2022 workshop; arXiv preprint 2023',
  links:[['arXiv','https://arxiv.org/abs/2301.12887']],
  bib:{type:'inproceedings',key:'schrader2022modelling',booktitle:'NeurIPS 2022 Workshop on Tackling Climate Change with Machine Learning',year:'2022',eprint:'2301.12887'},
  finding:'Introduces delivery datasets and initial service-time models over H3 micro-regions with aggregated OpenStreetMap context, identifying urban context as a predictor of delivery performance.',
  brief:['A delivery vehicle has reached the right street, and finding somewhere to stop and carrying the parcel to the door can still take longer than the drive. A single city-wide average hides the local conditions that matter when planning the move to cargo bikes.',
   'The work introduces delivery datasets and initial service-time modelling over H3 micro-regions, using aggregated OpenStreetMap context, and identifies urban context as a predictor of delivery performance.']},
 {id:'gain-graphs',kind:'paper',routes:['work/gain-graphs'],year:'2022',sort:2022,
  title:'Normalized Laplacians for gain graphs',short:'Normalized gain Laplacians',
  authors:['M. Rajesh Kannan','Navish Kumar','Shivaramakrishna Pragada'],
  venue:'American Journal of Combinatorics',
  links:[['arXiv','https://arxiv.org/abs/2009.13788']],
  bib:{type:'article',key:'rajeshkannan2022normalized',journal:'American Journal of Combinatorics',volume:'1',pages:'20--39',year:'2022',eprint:'2009.13788'},
  finding:'Defines the normalized Laplacian of a complex unit gain graph and proves spectral bounds with their equality cases, and relations to balance, bipartiteness and edge interlacing.',
  brief:['A complex unit gain graph labels every edge with a rotation. Following the rotations around a cycle should bring you back to where you started; when a cycle does not close, the graph is unbalanced, and the contradiction only appears once the loop is complete.',
   'The paper develops the normalized Laplacian for these graphs: spectral bounds and their equality cases, and how the spectrum reflects balance, bipartiteness and edge interlacing.'],
  figure:'gain',
  limits:'The figure is an exactly computed three-vertex example, not a theorem from the paper. A spectrum detects that the relationships are inconsistent; it does not identify the faulty edge.'},
 {id:'spectral-bounds',kind:'paper',routes:['work/spectral-bounds'],year:'2021',sort:2021,
  title:'Bounds for the extremal eigenvalues of gain Laplacian matrices',short:'Extremal spectral bounds',
  authors:['M. Rajesh Kannan','Navish Kumar','Shivaramakrishna Pragada'],
  venue:'Linear Algebra and its Applications',
  links:[['arXiv','https://arxiv.org/abs/2102.07560'],['DOI','https://doi.org/10.1016/j.laa.2021.05.009']],
  bib:{type:'article',key:'rajeshkannan2021bounds',journal:'Linear Algebra and its Applications',volume:'625',pages:'212--240',year:'2021',doi:'10.1016/j.laa.2021.05.009',eprint:'2102.07560'},
  why:{
   reason:`Deleting a vertex lowers the smallest eigenvalue of the gain Laplacian by at most one: what remains of the matrix can only raise it, by interlacing, and each neighbour loses one unit of degree. A balanced graph has smallest eigenvalue 0, so if deleting ${$(v('ν'))} vertices balances the graph, the eigenvalue started at most ${$(v('ν'))}. Deleting one end of each of the ${$(v('ε'))} edges whose removal balances it also balances it, so ${$(v('ν'),o('≤'),v('ε'))}.`,
   math:display(sub(v('λ'),up('min')),paren(v('L')),o('≤'),v('ν'),o('≤'),v('ε')),
   example:`A triangle whose signs multiply to −1 has Laplacian eigenvalues 1, 1 and 4. One vertex, or one edge, balances it, so here the floor is reached: ${$(sub(v('λ'),up('min')),o('='),v('ν'),o('='),v('ε'),o('='),n(1))}.`},
  finding:'Connects the smallest eigenvalue of a gain Laplacian to the frustration of the graph and develops gain-dependent bounds on its extremal eigenvalues.',
  brief:['In a signed or gain graph each edge carries a relationship: agree, oppose, or turn by an angle. A spectrum can show that no assignment satisfies them all, but detecting a contradiction is different from knowing how much of the network must be revised.',
   'The paper connects the smallest Laplacian eigenvalue to frustration, the least number of edges whose removal makes the graph balanced, and develops bounds on the extremal eigenvalues of gain Laplacian matrices.'],
  figure:'signed',
  limits:'The figure uses four vertices and ±1 gains, where exhaustive search is feasible; it is not a scalable repair algorithm. Its Rayleigh bound is the simplest member of the family, not the paper’s bounds.'},
 {id:'interaction-dynamics',kind:'paper',routes:['work/interaction-dynamics'],year:'2020',sort:2020,
  title:'Interaction dynamics between hate and counter users on Twitter',short:'Interaction dynamics',
  authors:['Binny Mathew','Navish Kumar','Pawan Goyal','Animesh Mukherjee'],
  venue:'Proceedings of the 7th ACM IKDD CoDS and 25th COMAD, pages 116–124',
  links:[['DOI','https://doi.org/10.1145/3371158.3371172']],
  bib:{type:'inproceedings',key:'mathew2020interaction',booktitle:'Proceedings of the 7th ACM IKDD CoDS and 25th COMAD',pages:'116--124',year:'2020',publisher:'ACM',doi:'10.1145/3371158.3371172'},
  finding:'Compares lexical, linguistic and psycholinguistic characteristics of hate and counter users in tweet–reply conversations.',
  brief:['Two groups can post the same number of messages and still take part in very different conversations: counting posts loses who replies to whom.',
   'This joint empirical study analyses paired tweet–reply interactions and compares the lexical, linguistic and psycholinguistic characteristics of hate and counter users.'],
  limits:'Descriptive interaction patterns do not establish that counterspeech changes another person’s beliefs or behaviour.'},
 {id:'casepath',kind:'system',routes:['work/casepath','project/casepath'],year:'2026',sort:2026,
  title:'CasePath',subtitle:'Inspectable evidence, actions and replay',venue:'Software, in development',
  links:[['Code',gh+'/casepath']],
  finding:'A claims workbench that keeps original sources, observations, model proposals, accepted actions and the journal apart, so that a reviewer can trace a finding to its source and see which decisions need another look when the evidence changes.',
  brief:['A claim gives the date of an accident as May; a repair report says June; the policy expired in between. A reviewer needs to see which findings depend on that date and where each date came from, and a plausible model proposal must not be able to act while the evidence disagrees.',
   'CasePath separates original sources, observations, model proposals, accepted actions and journal projections. The repository documents deterministic claim handling and replay on synthetic development cases.'],
  limits:'Synthetic cases only: no real claim, payment, insurance advice or legal determination. The repository disclaims its older hosted release.'},
 {id:'sciescape',kind:'system',routes:['project/sciescape','work/spatial-world'],year:'',sort:null,
  title:'Sciescape',subtitle:'Language as persistent, inspectable world state',venue:'Prototype',
  links:[['Recorded scenes','https://kumarnavish.github.io/sciescape-research/'],['Project record',gh+'/sciescape-research']],
  finding:'Explores how people describe and revise a place in language, and what changes when a guide can share the user’s view of the scene.',
  brief:['“Move that one to the left” is easy to understand if you can see what the speaker is looking at. A language interface has to connect those words to a specific object and viewpoint, and “move the microscope closer to the window” should revise one object in the same scene rather than regenerate the room.',
   'Sciescape explores how people describe and revise a place, keeping objects, their identities and their relations as persistent state that can be inspected after each edit.'],
  limits:'A working prototype and research direction, not a completed research result.'},
 {id:'einstein',kind:'system',routes:['project/einstein'],year:'',sort:null,
  title:'Einstein Lab',subtitle:'A voice companion for derivations',venue:'Prototype',
  links:[['Evaluation',gh+'/EinsteinLab-public/blob/main/docs/OPUS_FINAL_REVIEW.md'],['Code',gh+'/EinsteinLab-public']],
  finding:'A voice companion that ties a spoken explanation to its source passage; it followed marked steps but lost the thread when a reader interrupted, and the evaluation documents where.',
  brief:['A reader stops a derivation to ask where a term came from. The guide has to find the relevant line, answer, and return to the point where the reader stopped.',
   'Einstein Lab connects a spoken explanation to a source passage. The prototype could follow marked steps but struggled when a reader interrupted; the evaluation documents where it lost the thread.']},
 {id:'experience-replay',kind:'note',routes:['work/experience-replay','project/replay'],year:'2026',sort:2026,
  title:'Experience replay',question:'Which parts of an update can a stored example correct?',venue:'Earlier question',
  links:[],
  finding:'Which corrections a finite memory of stored examples can express, and how to measure the mismatch that remains.',
  brief:['A model learns a new task, and stored examples of earlier tasks are shown to it again so that it keeps what it knew. This is called replay. When the new task changes several skills, replaying many examples of one skill may leave the others unprotected.',
   'The question is which corrections a finite memory can express, and how to measure the mismatch that remains.']},
 {id:'rank-feasibility',kind:'note',routes:['work/rank-feasibility','project/adaptation'],year:'2026',sort:2026,
  title:'Rank limits of low-rank adapters',question:'Can a small update learn everything the teacher shows it?',venue:'Earlier question',
  links:[],
  finding:'Whether a low-rank adapter can express the change a teacher asks for, before a failure is treated as an optimization problem.',
  brief:['In distillation, a student model learns to reproduce a teacher’s outputs. A low-rank adapter (LoRA) limits how many independent directions a layer can change in, and sometimes the teacher asks for more.',
   'The question is how to tell when an adapter lacks the capacity to learn a new behaviour while keeping an old one, before treating the failure as an optimization problem. That distinction matters when choosing between training longer and increasing the rank.']},
 {id:'tic-lm',kind:'note',routes:['work/tic-lm','project/time'],year:'2026',sort:2026,
  title:'Old data in time-continual language modelling',question:'When should a model forget an old answer?',venue:'Replication of TiC-LM (Li et al., ACL 2025)',
  links:[['TiC-LM paper','https://aclanthology.org/2025.acl-long.1551/'],['TiC-LM code','https://github.com/apple/ml-tic-lm']],
  finding:'Replicating the TiC-LM benchmark to study how much older text to mix into each new round of training when every old passage takes the place of a new one.',
  brief:['Training on older text can preserve useful knowledge, and it can also reinforce facts that have gone out of date. A test that rewards every old answer treats both outcomes as success.',
   'In a replication of the TiC-LM benchmark, I study how much older text to mix into each new round of training under a fixed budget. I am not an author of the original benchmark, and no replication result is claimed here.']},
 {id:'forgetting',kind:'note',routes:['project/forgetting'],year:'',sort:null,
  title:'Post-training forgetting',question:'Has the model forgotten how to solve the problem?',venue:'Earlier question',
  links:[],
  finding:'Compares the same problems before and after further training under a fixed scoring rule, asking whether a drop holds across several ways of asking.',
  brief:['After further training, a language model can score worse on a maths test it used to pass. Can it still solve the same problems if we ask in a different way?',
   'I compare the same problems before and after training, keeping the scoring rule fixed. A drop across several ways of asking gives stronger evidence of forgetting than a drop in a single format.']},
 {id:'influence',kind:'note',routes:['project/influence'],year:'',sort:null,
  title:'Example influence',question:'Which old example would change this prediction?',venue:'Earlier question',
  links:[],
  finding:'Asks whether the direction and size of a prediction’s change can be predicted before replaying a candidate example, and tests the prediction against the actual step.',
  brief:['A model has started making a particular mistake. Training again on every old example is expensive, and the example it gets most wrong may have little effect on the answer we care about.',
   'I study whether we can predict the direction and size of that change before taking the step. The test is to compare the prediction with what actually happens when we replay each candidate.']}
];
// Newest first; undated work last, in the order above.
export const ordered=[...works].sort((a,b)=>(b.sort??-1)-(a.sort??-1));
export const byId=Object.fromEntries(works.map(w=>[w.id,w]));
// Where one work genuinely leads to another: the same object (gain Laplacians), the same memory (replayed
// examples), the same setting (a student learning from stored teacher outputs). Each page names the other.
export const relations=[['spectral-bounds','gain-graphs'],['silent-memory','experience-replay'],['influence','experience-replay'],['sparse-cache','rank-feasibility']];
for(const [a,b] of relations){(byId[a].related??=[]).push(b);(byId[b].related??=[]).push(a);}
export const byRoute=Object.fromEntries(works.flatMap(w=>w.routes.map(r=>[r,w])));
export const papers=ordered.filter(w=>w.kind==='paper');
// Home after the current work: the earlier papers, in this order; then what he built.
export const earlier=['natural-gradient','spectral-bounds','gain-graphs','urban-microregions','interaction-dynamics'].map(id=>byId[id]);
export const built=works.filter(w=>w.kind==='system');
