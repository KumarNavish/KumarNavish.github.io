// The four current lines of work, in reading order. They are under review: each has a plain working title
// (not the paper's), its question, the problem and the finding stated as mechanism, and a figure slot that
// the designer's files fill when they exist (see README.md, "Figures"). #chapter/<slug> lands on the entry.
export const status='Under review, 2026';
export const chapters=[
 {slug:'silent-memory',figure:'memory',
  title:'Retention when the replay memory is already fitted',
  question:'Why does a remembered example stop teaching?',
  text:'A continual learner keeps a few old examples and trains on them again while it learns new classes. Once it fits them, their gradient fades with the loss, ‖<i>p</i> − <i>e<sub>y</sub></i>‖ ≤ √2 (1 − <i>e</i><sup>−ℓ</sup>), so gradients from new data cross old decision boundaries almost unopposed. Replaying a newly augmented view of each stored example restores some of that pressure at a cost in class signal, and whether it helps is decided by a state of the model, how far the loss on unseen examples of old classes exceeds the loss on the memory, rather than by how often each example is replayed.'},
 {slug:'signed-drift',figure:'pointers',
  title:'Moving stored class means when the features change',
  question:'When does new data move an old class the wrong way?',
  text:'A classifier that keeps one mean per old class stores it in yesterday’s feature space; after an update every feature moves, and the mean has to be moved with it from before-and-after pairs of features. Any ridge estimate of that move is a signed combination of the observed displacements, <i>q</i><sup>+</sup> − <i>q</i> = Σ<sub><i>i</i></sub> <i>l<sub>i</sub> r<sub>i</sub></i> with Σ<sub><i>i</i></sub> <i>l<sub>i</sub></i> = 1, and some weights are negative, so the estimator extrapolates rather than averages. With few stored pairs per class, one shared map plus an own-class correction shrunk by <i>h</i>/(<i>h</i> + κ) tracks the drift better than a separate local fit per class; with many pairs the local fit catches up, and knowing which pairs share the class matters more than how close they are.'},
 {slug:'sparse-cache',figure:'light',
  title:'What a truncated teacher distribution determines at another temperature',
  question:'How much of a distribution does one number remember?',
  text:'Distillation from stored teacher outputs often keeps only the <i>K</i> largest probabilities and the leftover tail mass <i>m</i>. Tempering is a power map, so at a new temperature the tail mass is <i>m</i>(<i>T</i>) = Φ<sub><i>a</i></sub> / (<i>S<sub>a</sub></i> + Φ<sub><i>a</i></sub>) with <i>a</i> = τ/<i>T</i>: the head is known, and everything unknown sits in one power sum of the tail, which lies between a uniform tail, <i>d</i><sup>1−<i>a</i></sup><i>m<sup>a</sup></i>, and a tail packed at the cap. One stored mass therefore pins <i>m</i>(<i>T</i>) only at the temperature it was stored at; a stored second moment of the tail narrows the interval and closes it at both anchors, though no aggregate can say which tail token holds the probability.'},
 {slug:'majority',figure:'majority',
  title:'The least change that lets a majority-vote panel meet a service target',
  question:'Is a majority better than its voters?',
  text:'Several stochastic voters answer each question; the panel returns the label a strict majority gives and abstains otherwise. If the voters’ answers could be coupled in any way at all, the least total variation <i>D</i> = min (1/<i>N</i>) Σ<sub><i>i</i>,<i>j</i></sub> TV(<i>q<sub>ij</sub></i>, <i>p<sub>ij</sub></i>) that meets a coverage target and a selective-risk target is the least expected number of individual answers edited per question, and <i>D</i> > 0 rules out every repair by dependence alone. A compact linear program over outcomes computes <i>D</i> exactly, and shared wrong answers can lower that cost as well as raise it, depending on which constraint binds.'}
];
export const chapter=slug=>chapters.find(c=>c.slug===slug);
