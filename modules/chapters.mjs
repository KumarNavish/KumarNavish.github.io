// The four current lines of work, in reading order. They are under review, so each page has a short plain
// title (not the paper's). On home each is one ledger entry: what is kept and what it stands in for, what is
// lost, its question, one open question and "Why?": the reason, in at most three sentences, one displayed line
// of mathematics and one worked number. The page adds "Why it holds", the figure and "In brief", where the
// mathematics lives: paragraphs, with displayed formulas on their own line ({math}). #chapter/<slug> opens
// the page. Every mathematical statement, and every worked number, is held to tests/reference.
import {v,up,n,o,row,sub,sup,subsup,frac,under,paren,bracket,norm,space,$,display} from './math.mjs';
export const status='Under review, 2026';
// Pieces the formulas share.
const bar=x=>`<mover accent="true">${x}<mo stretchy="false">¯</mo></mover>`;
const dot=x=>`<mover accent="true">${x}<mo>˙</mo></mover>`;
const root2=`<msqrt><mn>2</mn></msqrt>`,T=up('⊤'),inv=x=>sup(x,row(o('−'),n(1)));
const py=sub(v('p'),v('y')),ey=sub(v('e'),v('y')),pi_=sub(v('p'),v('i')),li=sub(v('l'),v('i')),ri=sub(v('r'),v('i'));
const Phi=a=>sub(up('Φ'),a),Sa=sub(v('S'),v('a')),pij=sub(v('p'),row(v('i'),v('j'))),qij=sub(v('q'),row(v('i'),v('j')));
const off=paren(n(1),o('−'),py);
export const chapters=[
 {slug:'silent-memory',figure:'memory',
  title:'When replayed examples stop teaching',
  question:'Why does a remembered example stop teaching?',
  keeps:'A few old examples, replayed.',standsFor:'everything the model learned before',
  loses:`Once the model fits them, they stop teaching. An example’s pull is at most ${$(root2,paren(n(1),o('−'),sup(v('e'),row(o('−'),up('loss')))))}, so a fitted memory is nearly silent while new data moves the boundary. Seen from a slightly different place, it teaches again.`,
  open:'Whether a learner can tell, from its memory alone, when a new view will help: the signal depends on old examples it no longer has.',
  why:{
   reason:`The signal an example sends back through the outputs is ${$(v('p'),o('−'),ey)}, the predicted distribution minus its one-hot answer. The wrong-class probabilities add up to ${$(n(1),o('−'),py)}, so their squares add up to at most its square, and the length is at most ${$(root2,off)}. Since ${$(py,o('='),sup(v('e'),row(o('−'),v('ℓ'))))}, the pull fades exactly as the loss ℓ does, while new data, not yet fitted, pulls at full strength.`,
   math:display(sup(norm(v('p'),o('−'),ey),n(2)),o('='),sup(off,n(2)),o('+'),under(o('∑'),row(v('j'),o('≠'),v('y'))),subsup(v('p'),v('j'),n(2)),o('≤'),n(2),sup(off,n(2))),
   example:`At loss 0.01 the true class has probability ${$(sup(v('e'),row(o('−'),n('0.01'))),o('≈'),n('0.990'))}, so the pull is at most ${$(root2,o('×'),n('0.00995'),o('≈'),n('0.0141'))}: under 1% of ${$(root2)}, the most any example can exert.`},
  cv:'A few replayed examples stand in for everything a model learned before; once it fits them, each one’s pull is bounded by its loss, so a fitted memory falls silent while new data moves the boundary.',
  brief:[
   'A continual learner keeps a few old examples and trains on them again while it learns new classes. Once it fits them, the gradient each one sends back through the outputs fades with its loss:',
   {math:display(norm(v('p'),o('−'),ey),o('≤'),root2,paren(n(1),o('−'),sup(v('e'),row(o('−'),v('ℓ')))))},
   `Here ${$(v('p'))} is the predicted distribution, ${$(ey)} the true label and ${$(v('ℓ'),o('='),o('−'),up('log'),py)} the loss. Gradients from new data therefore cross old decision boundaries almost unopposed.`,
   'Replaying a newly augmented view of each stored example restores some of that pressure, at a cost in class signal. Whether it helps is decided by a state of the model, how far the loss on unseen examples of old classes exceeds the loss on the memory, rather than by how often each example is replayed.']},
 {slug:'signed-drift',figure:'pointers',
  title:'Carrying class means across a feature update',
  question:'When does new data move an old class the wrong way?',
  keeps:'One mean per old class.',standsFor:'a class, in features that keep moving',
  loses:'Moving the mean along with the features is not an average. The weights sum to one, and away from the data some turn negative, so there it is a lever and an old class can move the wrong way.',
  open:'How to tell, from the pairs a learner actually keeps, when an old class sits so far from them that no estimate of its move should be trusted.',
  why:{
   reason:`A ridge estimate of the class’s move gives each stored pair a weight ${$(li)}, where ${$(sub(v('u'),v('i')))} is the pair’s offset from their centre ${$(bar(v('x')))} and ${$(v('H'))} their spread plus the ridge. The offsets average to zero, so the weights always sum to one, and at the centre they are the pairs’ own, all positive. They change linearly as the class ${$(v('q'))} moves away, so far enough out in any direction the pairs vary, one turns negative and the class is pushed against that pair’s move.`,
   math:display(li,o('='),pi_,paren(n(1),o('+'),subsup(v('u'),v('i'),T),inv(v('H')),paren(v('q'),o('−'),bar(v('x'))))),
   example:'Two pairs at 0 and 1, weighted equally, the class at 2: with no ridge the weights are −1 and 2, as in the figure, so if the pair at 0 moves up by one the class moves down by one. A ridge of 1/4 shrinks them to −1/4 and 5/4, and the class moves down by a quarter.'},
  cv:'A stored class mean carried across a feature update is a signed combination of the moves of the stored pairs, so away from them an old class can be moved the wrong way.',
  brief:[
   'A classifier that keeps one mean per old class stores it in yesterday’s feature space. After an update every feature moves, and the mean has to be moved with it, estimated from before-and-after pairs of features. Any ridge estimate of that move is a signed combination of the observed displacements:',
   {math:display(sup(v('q'),o('+')),o('−'),v('q'),o('='),under(o('∑'),v('i')),li,ri,o(','),space,under(o('∑'),v('i')),li,o('='),n(1))},
   `At the centre of the stored pairs the weights ${$(li)} are the pairs’ own. Away from it some turn negative, and the estimator extrapolates rather than averages.`,
   `With few stored pairs per class, one shared map plus an own-class correction shrunk by ${$(v('h'),o('/'),paren(v('h'),o('+'),v('κ')))} tracks the drift better than a separate local fit per class. With many pairs the local fit catches up, and knowing which pairs share the class matters more than how close they are.`]},
 {slug:'sparse-cache',figure:'light',
  title:'A truncated distribution at another temperature',
  question:'How much of a distribution does one number remember?',
  keeps:'The largest probabilities, and one number for the rest.',standsFor:'a teacher’s whole distribution',
  loses:'The number is exact at the temperature it was stored at. At any other it only brackets the truth, between a tail spread evenly and a tail packed tight.',
  open:'Which few extra numbers, chosen before anyone knows the temperature, keep that bracket narrow at every temperature a student might use.',
  why:{
   reason:`Tempering raises every probability to the power ${$(v('a'),o('='),v('τ'),o('/'),v('T'))} and renormalises. The kept head’s powers are known exactly; the tail enters only through the sum of its powers, ${$(Phi(v('a')))}, and the one stored number fixes that sum at ${$(v('a'),o('='),n(1))} and nowhere else. At any other power the same number allows every sum between a tail spread evenly and one packed under the smallest kept probability, and the tempered share follows.`,
   math:display(Phi(v('a')),o('='),under(o('∑'),row(v('i'),o('∈'),up('tail'))),subsup(v('p'),v('i'),v('a')),o(','),space,Phi(n(1)),o('='),v('m')),
   example:'Keep 0.35, 0.30 and 0.05, as in the figure, with 0.30 left over across 600 tail tokens. At the stored temperature the tail’s share is exactly 30%. At twice that temperature it is 90.78% if the 0.30 was spread evenly and 49.61% if it sat on six tokens at the cap, and anything in between.'},
  cv:'A truncated distribution with one number for the rest is exact only at the temperature it was stored at; at any other it brackets the truth, and both ends of the bracket are reached.',
  brief:[
   `Distillation from stored teacher outputs often keeps only the ${$(v('K'))} largest probabilities and the leftover mass ${$(v('m'))} of the ${$(v('d'))} tokens in the tail. Tempering is a power map, so at a new temperature ${$(v('T'))} the tail’s share is`,
   {math:display(v('m'),paren(v('T')),o('='),frac(Phi(v('a')),row(Sa,o('+'),Phi(v('a')))),o(','),space,v('a'),o('='),v('τ'),o('/'),v('T'))},
   `where ${$(v('τ'))} is the stored temperature, ${$(Sa)} the power sum of the known head and ${$(Phi(v('a')))} the same sum over the unknown tail. Everything unknown sits in that one sum, which lies between a uniform tail, ${$(sup(v('d'),row(n(1),o('−'),v('a'))),sup(v('m'),v('a')))}, and a tail packed at the cap.`,
   `One stored mass therefore pins ${$(v('m'),paren(v('T')))} only at the temperature it was stored at. A stored second moment of the tail narrows the interval and closes it at both anchors, though no aggregate can say which tail token holds the probability.`]},
 {slug:'majority',figure:'majority',
  title:'What it takes to make a majority dependable',
  question:'Is a majority better than its voters?',
  keeps:'A majority vote.',standsFor:'several uncertain answers',
  loses:'Three voters, each right 60% of the time, give a majority right anywhere from 40% to 90%. It depends on how their errors overlap, and the least change that makes the vote dependable can be computed exactly.',
  open:'How to turn that least change, computed answer by answer, into a change to the voters themselves.',
  why:{
   reason:`On each question the three voters cast between none and three right votes, ${$(n(3),v('s'))} on average if each is right on a share ${$(v('s'))}. The majority is right where at least two land, so it is right most often when right votes come in pairs, and least often when they come three together and each remaining question gets one. Nothing else is fixed by the voters’ own accuracies, and every share between those two is possible.`,
   math:display(up('max'),paren(n(0),o(','),frac(row(n(3),v('s'),o('−'),n(1)),n(2))),o('≤'),up('Pr'),bracket(`<mtext>majority right</mtext>`),o('≤'),up('min'),paren(n(1),o(','),frac(row(n(3),v('s')),n(2)))),
   example:'At 0.6 each there are 1.8 right votes per question. In pairs they make the majority right on 90% of questions; three together, with one on each remaining question, on 40%.'},
  cv:'Three voters, each right 60% of the time, give a majority right anywhere from 40% to 90%; the least change to their answers that makes the vote dependable is computed exactly by a linear program.',
  brief:[
   'Several stochastic voters answer each question; the panel returns the label a strict majority gives and abstains otherwise. Suppose the voters’ answers could be coupled in any way at all. The least total variation that meets a coverage target and a selective-risk target,',
   {math:display(v('D'),o('='),up('min'),frac(n(1),v('N')),under(o('∑'),row(v('i'),o(','),v('j'))),up('TV'),paren(qij,o(','),pij),o(','))},
   `where ${$(pij)} is voter ${$(v('j'))}’s answer distribution on question ${$(v('i'))} and ${$(qij)} the edited one, is the least expected number of individual answers edited per question, and ${$(v('D'),o('>'),n(0))} rules out every repair by dependence alone.`,
   `A compact linear program over outcomes computes ${$(v('D'))} exactly, and shared wrong answers can lower that cost as well as raise it, depending on which constraint binds.`]}
];
// What the four share, said once after them on home. True of each: the summary is faithful where it was made
// (on the stored examples; at the centre of the stored pairs; at the stored temperature; voter by voter).
export const pattern='Each summary is faithful where it was made: on the stored examples, at the centre of the stored pairs, at the stored temperature, voter by voter. The work is to say exactly what it determines anywhere else.';
export const chapter=slug=>chapters.find(c=>c.slug===slug);
