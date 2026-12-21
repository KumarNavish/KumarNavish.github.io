// The four current lines of work, in reading order. They are under review, so each page has a short plain
// title (not the paper's). On home each is one ledger entry: what is kept and what it stands in for, what is
// lost, its question and one open question. The page adds the figure and "In brief", where the mathematics
// lives: paragraphs, with displayed formulas on their own line ({math}). #chapter/<slug> opens the page.
// Every mathematical statement is held to tests/reference.
export const status='Under review, 2026';
const i=s=>`<i>${s}</i>`;
export const chapters=[
 {slug:'silent-memory',figure:'memory',
  title:'When replayed examples stop teaching',
  question:'Why does a remembered example stop teaching?',
  keeps:'A few old examples, replayed.',standsFor:'everything the model learned before',
  loses:'Once the model fits them, they stop teaching. An example’s pull is at most √2 (1 − <i>e</i><sup>−loss</sup>), so a fitted memory is nearly silent while new data moves the boundary. Seen from a slightly different place, it teaches again.',
  open:'Whether a learner can tell from its memory alone when that place is worth visiting, since the signal depends on old-class examples it no longer has.',
  brief:[
   'A continual learner keeps a few old examples and trains on them again while it learns new classes. Once it fits them, the gradient each one sends back through the outputs fades with its loss:',
   {math:`‖${i('p')} − ${i('e<sub>y</sub>')}‖ ≤ √2 (1 − ${i('e')}<sup>−ℓ</sup>)`},
   `Here ${i('p')} is the predicted distribution, ${i('e<sub>y</sub>')} the true label and ℓ = −log ${i('p<sub>y</sub>')} the loss. Gradients from new data therefore cross old decision boundaries almost unopposed.`,
   'Replaying a newly augmented view of each stored example restores some of that pressure, at a cost in class signal. Whether it helps is decided by a state of the model, how far the loss on unseen examples of old classes exceeds the loss on the memory, rather than by how often each example is replayed.']},
 {slug:'signed-drift',figure:'pointers',
  title:'Carrying class means across a feature update',
  question:'When does new data move an old class the wrong way?',
  keeps:'One mean per old class.',standsFor:'a class, in features that keep moving',
  loses:'Moving the mean along with the features is not an average. The weights sum to one, and away from the data some turn negative, so there it is a lever and an old class can move the wrong way.',
  open:'How to tell, from the pairs a learner actually keeps, when an old class sits so far from them that no estimate of its move should be trusted.',
  brief:[
   'A classifier that keeps one mean per old class stores it in yesterday’s feature space. After an update every feature moves, and the mean has to be moved with it, estimated from before-and-after pairs of features. Any ridge estimate of that move is a signed combination of the observed displacements:',
   {math:`${i('q')}<sup>+</sup> − ${i('q')} = Σ<sub>${i('i')}</sub> ${i('l<sub>i</sub>')} ${i('r<sub>i</sub>')},&ensp; Σ<sub>${i('i')}</sub> ${i('l<sub>i</sub>')} = 1`},
   `At the centre of the stored pairs the weights ${i('l<sub>i</sub>')} are the pairs’ own. Away from it some turn negative, and the estimator extrapolates rather than averages.`,
   `With few stored pairs per class, one shared map plus an own-class correction shrunk by ${i('h')}/(${i('h')} + κ) tracks the drift better than a separate local fit per class. With many pairs the local fit catches up, and knowing which pairs share the class matters more than how close they are.`]},
 {slug:'sparse-cache',figure:'light',
  title:'A truncated distribution at another temperature',
  question:'How much of a distribution does one number remember?',
  keeps:'The largest probabilities, and one number for the rest.',standsFor:'a teacher’s whole distribution',
  loses:'The number is exact at the temperature it was stored at. At any other it only brackets the truth, between a tail spread evenly and a tail packed tight.',
  open:'Which few extra numbers, chosen before anyone knows the temperature, keep that bracket narrow at every temperature a student might use.',
  brief:[
   `Distillation from stored teacher outputs often keeps only the ${i('K')} largest probabilities and the leftover mass ${i('m')} of the ${i('d')} tokens in the tail. Tempering is a power map, so at a new temperature ${i('T')} the tail’s share is`,
   {math:`${i('m')}(${i('T')}) = Φ<sub>${i('a')}</sub> / (${i('S<sub>a</sub>')} + Φ<sub>${i('a')}</sub>),&ensp; ${i('a')} = τ/${i('T')}`},
   `where τ is the stored temperature, ${i('S<sub>a</sub>')} the power sum of the known head and Φ<sub>${i('a')}</sub> the same sum over the unknown tail. Everything unknown sits in that one sum, which lies between a uniform tail, ${i('d')}<sup>1−${i('a')}</sup>${i('m<sup>a</sup>')}, and a tail packed at the cap.`,
   `One stored mass therefore pins ${i('m')}(${i('T')}) only at the temperature it was stored at. A stored second moment of the tail narrows the interval and closes it at both anchors, though no aggregate can say which tail token holds the probability.`]},
 {slug:'majority',figure:'majority',
  title:'What it takes to make a majority dependable',
  question:'Is a majority better than its voters?',
  keeps:'A majority vote.',standsFor:'several uncertain answers',
  loses:'Three voters, each right 60% of the time, give a majority right anywhere from 40% to 90%. It depends on how their errors overlap, and the least change that makes the vote dependable can be computed exactly.',
  open:'How to turn that least change, computed answer by answer, into a change to the voters themselves.',
  brief:[
   'Several stochastic voters answer each question; the panel returns the label a strict majority gives and abstains otherwise. Suppose the voters’ answers could be coupled in any way at all. The least total variation that meets a coverage target and a selective-risk target,',
   {math:`${i('D')} = min (1/${i('N')}) Σ<sub>${i('i')},${i('j')}</sub> TV(${i('q<sub>ij</sub>')}, ${i('p<sub>ij</sub>')}),`},
   `where ${i('p<sub>ij</sub>')} is voter ${i('j')}’s answer distribution on question ${i('i')} and ${i('q<sub>ij</sub>')} the edited one, is the least expected number of individual answers edited per question, and ${i('D')} > 0 rules out every repair by dependence alone.`,
   `A compact linear program over outcomes computes ${i('D')} exactly, and shared wrong answers can lower that cost as well as raise it, depending on which constraint binds.`]}
];
export const chapter=slug=>chapters.find(c=>c.slug===slug);
