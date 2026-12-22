/** One record per piece of work, in the order home shows them; #work/<id> is its address. Every fact comes from
 * the earlier records in this repository or from the paper's public record (author order from arXiv).
 * kind: current (a film and a short text, four-works.mjs), paper, or system (applied work). */
import {four} from './four-works.mjs';
import {v,up,n,o,row,sub,sup,paren,bracket,space,$,display} from './math.mjs';
export const me='Navish Kumar';
const current=four.map(f=>({id:f.slug,kind:'current',title:f.title,finding:f.sentence,work:f}));
const dot=x=>`<mover accent="true">${x}<mo>˙</mo></mover>`,T=up('⊤'),C=v('C');
export const works=[...current,
 {id:'natural-gradient',kind:'paper',year:'2025',sort:2025,
  title:'Optimization Guarantees for Square-Root Natural-Gradient Variational Inference',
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
 {id:'urban-microregions',kind:'paper',year:'2022–2023',sort:2023,
  title:'Modelling the performance of delivery vehicles across urban micro-regions to accelerate the transition to cargo-bike logistics',
  authors:['Max Schrader','Navish Kumar','Nicolas Collignon','Esben Sørig','Soonmyeong Yoon','Akash Srivastava','Kai Xu','Maria Astefanoaei'],
  venue:'NeurIPS 2022 workshop; arXiv preprint 2023',
  links:[['arXiv','https://arxiv.org/abs/2301.12887']],
  bib:{type:'inproceedings',key:'schrader2022modelling',booktitle:'NeurIPS 2022 Workshop on Tackling Climate Change with Machine Learning',year:'2022',eprint:'2301.12887'},
  finding:'Introduces delivery datasets and initial service-time models over H3 micro-regions with aggregated OpenStreetMap context, identifying urban context as a predictor of delivery performance.',
  brief:['A delivery vehicle has reached the right street, and finding somewhere to stop and carrying the parcel to the door can still take longer than the drive. A single city-wide average hides the local conditions that matter when planning the move to cargo bikes.',
   'The work introduces delivery datasets and initial service-time modelling over H3 micro-regions, using aggregated OpenStreetMap context, and identifies urban context as a predictor of delivery performance.']},
 {id:'gain-graphs',kind:'paper',year:'2022',sort:2022,
  title:'Normalized Laplacians for gain graphs',
  authors:['M. Rajesh Kannan','Navish Kumar','Shivaramakrishna Pragada'],
  venue:'American Journal of Combinatorics',
  links:[['arXiv','https://arxiv.org/abs/2009.13788']],
  bib:{type:'article',key:'rajeshkannan2022normalized',journal:'American Journal of Combinatorics',volume:'1',pages:'20--39',year:'2022',eprint:'2009.13788'},
  finding:'Defines the normalized Laplacian of a complex unit gain graph and proves spectral bounds with their equality cases, and relations to balance, bipartiteness and edge interlacing.',
  related:'spectral-bounds',
  brief:['A complex unit gain graph labels every edge with a rotation. Following the rotations around a cycle should bring you back to where you started; when a cycle does not close, the graph is unbalanced, and the contradiction only appears once the loop is complete.',
   'The paper develops the normalized Laplacian for these graphs: spectral bounds and their equality cases, and how the spectrum reflects balance, bipartiteness and edge interlacing.'],
  figure:'gain',
  limits:'The figure is an exactly computed three-vertex example, not a theorem from the paper. A spectrum detects that the relationships are inconsistent; it does not identify the faulty edge.'},
 {id:'spectral-bounds',kind:'paper',year:'2021',sort:2021,
  title:'Bounds for the extremal eigenvalues of gain Laplacian matrices',
  authors:['M. Rajesh Kannan','Navish Kumar','Shivaramakrishna Pragada'],
  venue:'Linear Algebra and its Applications',
  links:[['arXiv','https://arxiv.org/abs/2102.07560'],['DOI','https://doi.org/10.1016/j.laa.2021.05.009']],
  bib:{type:'article',key:'rajeshkannan2021bounds',journal:'Linear Algebra and its Applications',volume:'625',pages:'212--240',year:'2021',doi:'10.1016/j.laa.2021.05.009',eprint:'2102.07560'},
  why:{
   reason:`Deleting a vertex lowers the smallest eigenvalue of the gain Laplacian by at most one: what remains of the matrix can only raise it, by interlacing, and each neighbour loses one unit of degree. A balanced graph has smallest eigenvalue 0, so if deleting ${$(v('ν'))} vertices balances the graph, the eigenvalue started at most ${$(v('ν'))}. Deleting one end of each of the ${$(v('ε'))} edges whose removal balances it also balances it, so ${$(v('ν'),o('≤'),v('ε'))}.`,
   math:display(sub(v('λ'),up('min')),paren(v('L')),o('≤'),v('ν'),o('≤'),v('ε')),
   example:`A triangle whose signs multiply to −1 has Laplacian eigenvalues 1, 1 and 4. One vertex, or one edge, balances it, so here the floor is reached: ${$(sub(v('λ'),up('min')),o('='),v('ν'),o('='),v('ε'),o('='),n(1))}.`},
  finding:'Connects the smallest eigenvalue of a gain Laplacian to the frustration of the graph and develops gain-dependent bounds on its extremal eigenvalues.',
  related:'gain-graphs',
  brief:['In a signed or gain graph each edge carries a relationship: agree, oppose, or turn by an angle. A spectrum can show that no assignment satisfies them all, but detecting a contradiction is different from knowing how much of the network must be revised.',
   'The paper connects the smallest Laplacian eigenvalue to frustration, the least number of edges whose removal makes the graph balanced, and develops bounds on the extremal eigenvalues of gain Laplacian matrices.'],
  figure:'signed',
  limits:'The figure uses four vertices and ±1 gains, where exhaustive search is feasible; it is not a scalable repair algorithm. Its Rayleigh bound is the simplest member of the family, not the paper’s bounds.'},
 {id:'interaction-dynamics',kind:'paper',year:'2020',sort:2020,
  title:'Interaction dynamics between hate and counter users on Twitter',
  authors:['Binny Mathew','Navish Kumar','Pawan Goyal','Animesh Mukherjee'],
  venue:'Proceedings of the 7th ACM IKDD CoDS and 25th COMAD, pages 116–124',
  links:[['DOI','https://doi.org/10.1145/3371158.3371172']],
  bib:{type:'inproceedings',key:'mathew2020interaction',booktitle:'Proceedings of the 7th ACM IKDD CoDS and 25th COMAD',pages:'116--124',year:'2020',publisher:'ACM',doi:'10.1145/3371158.3371172'},
  finding:'Compares lexical, linguistic and psycholinguistic characteristics of hate and counter users in tweet–reply conversations.',
  brief:['Two groups can post the same number of messages and still take part in very different conversations: counting posts loses who replies to whom.',
   'This joint empirical study analyses paired tweet–reply interactions and compares the lexical, linguistic and psycholinguistic characteristics of hate and counter users.'],
  limits:'Descriptive interaction patterns do not establish that counterspeech changes another person’s beliefs or behaviour.'},
 {id:'safepin',kind:'system',year:'2026',
  title:'SafePin',subtitle:'A safety layer for maps',venue:'Prototype',
  links:[['Demo','https://huggingface.co/spaces/Navish/SafePin']],
  finding:'Turns scattered hazard reports into one pin: the risk, a safer route or a place to stop, and the evidence behind it.',
  brief:['During a flood or a landslide a map still finds a route. It cannot say whether that route is safe.',
   'SafePin reads hazard feeds, scores the route and shows one pin with the risk, a safer route or a place to stop, and the evidence for each decision. It is a working demo on open map data.']},
 {id:'cl-plo',kind:'system',year:'2026',
  title:'CL-PLO',subtitle:'Continual learning for a portfolio',venue:'Prototype',
  links:[['Demo','https://kumarnavish.github.io/CL-PLO/'],['Code','https://github.com/KumarNavish/CL-PLO']],
  finding:'Keeps a portfolio model learning as markets change, without forgetting what past crises taught it.',
  brief:['Markets change, so the model that sets portfolio weights has to be updated. Tuned only to recent data, it can forget how to behave under stress.',
   'CL-PLO compares three ways to update the same transformer on the same stream of data: on new data alone, with old stress periods replayed, and with replay plus a step kept inside the risk limits.']}
];
export const byId=Object.fromEntries(works.map(w=>[w.id,w]));
export const papers=works.filter(w=>w.kind==='paper');
export const applied=works.filter(w=>w.kind==='system');
// Earlier addresses, and the section that answers for each now.
const to=(section,list)=>list.split(' ').map(old=>[old,section]);
export const moved=new Map([['opening','top'],
 ...to('research','timeline now past frontier work/experience-replay project/replay work/rank-feasibility project/adaptation work/tic-lm project/time project/forgetting project/influence'),
 ...to('applied','built work/casepath project/casepath project/sciescape work/spatial-world project/einstein'),
 ...to('background','about path path-basel path-copenhagen path-espoo path-zurich path-fukuoka path-bergen path-chennai path-kharagpur')]);
