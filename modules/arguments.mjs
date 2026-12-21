// The four current works, each a short argument in numbered moves. They are under review: propositions, not the
// papers' titles, and no experimental numbers. Home shows title and gist; the page at #work/<slug> shows the
// moves. A move is {title, body}; a body is paragraphs (strings), displayed formulas {math: [pieces]}, whose
// pieces may break onto new lines on a narrow screen, and figure slots {figure: kind, caption}, which
// hero/figure.mjs draws. Every worked number is pinned to its mathematics in tests/arguments.test.mjs.
import {v,up,n,o,t,row,sub,sup,subsup,frac,root,over,under,paren,floor,norm,thin,pause,$} from './math.mjs';
export const status='Under review, 2026';
const minus=o('−'),plus=o('+'),eq=o('='),times=o('·'),le=o('≤'),lt=o('<'),gt=o('>'),slash=o('/'),comma=o(',');
const infix=' form="infix"',Sum=o('∑'),a=v('a'),b=v('b'),c=v('c'),d=v('d'),h=v('h'),i=v('i'),k=v('K'),m=v('m'),q=v('q'),one=n(1),two=n(2);
const ey=sub(v('e'),v('y')),ell=v('ℓ'),beta=v('β'),beta0=sub(v('β'),n(0)),alpha=v('α'),eta=v('η'),V=v('V'),C=v('C'),M=v('M');
const li=sub(ell,i),ri=sub(v('r'),i),pa=x=>subsup(v('p'),x,a),Phi=sub(up('Φ'),a),Sa=sub(v('S'),a);
const off=paren(one,minus,sup(v('e'),row(minus,ell))),L=s=>row(up('Δ'),sub(v('L'),t(s))),hk=paren(h,plus,two);
export const essays=[
 {slug:'silent-memory',kicker:'Continual learning with a small replay memory',
  title:'A memory learned perfectly cannot defend itself',
  gist:'Replayed examples push back in proportion to their loss. Fit them completely and they fall silent just as new data starts moving the old boundaries.',
  moves:[
   {title:'Ten photographs',body:[
    'A learner that cannot keep its past keeps a few examples of it and replays them beside whatever it is learning now. Picture a student with ten photographs of cars. On the first passes the prints teach wheels and windscreens. After a hundred, the student knows the lamp post behind one car and the sticker on another. The prints no longer teach cars.']},
   {title:'A fitted example has nothing left to say',body:[
    `Under cross-entropy, all an example sends back is the difference between the prediction and the label, ${$(v('p'),minus,ey)}. Its length is trapped between two multiples of one quantity, where ${$(ell)} is the example’s loss and ${$(C)} the number of classes:`,
    {math:[[root(frac(C,row(C,minus,one))),thin,off],[le,norm(v('p'),minus,ey)],[le,root(two),thin,off]]},
    'Loss and voice vanish together. At loss 0.01 a stored example pulls with under a hundredth of its full strength.',
    {figure:'voice',caption:'Every prediction with the same loss lies on one line of the triangle. As the loss falls the line closes on the corner, and the arrow closes with it.'}]},
   {title:'So forgetting starts where fitting ends',body:[
    'The next task arrives with a high loss and a full voice. It pushes on the old boundary while the stored examples, all on the correct side and all satisfied, push back with almost nothing. This is not a memory that is too small. It is a memory learned too well.']},
   {title:'A new view speaks again, at a price',body:[
    `Crop or shift a stored example and its loss is no longer zero, so it speaks. But the crop also hides part of the car. Let ${$(V)} be the size of the accident the learner could memorise, ${$(beta)} how much of it has been memorised, ${$(beta0)} where a view of that strength would let it settle, and ${$(c)} the class signal the view costs. A new view wins exactly when`,
    {math:[[paren(sup(beta,two),minus,subsup(v('β'),n(0),two)),times,V,gt,c]]},
    'Two things must hold at once: the memory is fitted past the point the view would allow, and by more than the view’s price. Until then the untouched print is the better teacher.',
    {figure:'price',caption:'What the stored copy has memorised rises with fitting. A new view lands at a fixed level: where it settles, plus what it costs. They cross once.'}]},
   {title:'Ask the model, not the clock',body:[
    'Practice times augmentation by counting replays. But how fast accidents are memorised belongs to the architecture: the count at which the sign flips is inversely proportional to the fitting speed, so every network needs its own. Write the same law in something the learner can measure, its loss on unseen old examples minus its loss on the stored ones, and the threshold no longer contains the architecture at all.',
    {figure:'dial',caption:'Three learners that fit at different speeds. Against replay count the sign flips in three places. Against the loss gap the three curves are one curve.'}]},
   {title:'A trigger, not a score',body:[
    'It is tempting to drive that gap down. Of two schedules, the one that generalises better has the larger gap whenever its memory loss fell even further:',
    {math:[[L('memory'),lt,L('unseen'),lt,n(0)]]},
    'In the model, with both losses equally curved along the class direction, the unseen loss is U-shaped in the strength of the view while the gap only falls. Past the optimum the gap keeps shrinking as the learner gets worse.',
    {figure:'trigger',caption:'Unseen loss against view strength has a minimum. The gap has none.'}]},
   {title:'The direction survives',body:[
    `Perturbing the weights by a fixed radius inherits the silence: the same vanishing factor, times a constant. Normalising the replay gradient cancels it. For a linear head on a separable memory with margin ${$(v('γ'))} and features of norm at most ${$(v('R'))}, the unit gradient stays aligned with the separating direction by at least`,
    {math:[[frac(v('γ'),row(root(two),thin,v('R')))]]},
    'Magnitude dies with the loss. Direction does not.']}],
  stops:'Both results are machine-checked in Lean\u00a04. The bound on an example’s voice holds for any softmax classifier. The sign law is proved in a deliberately simple model, a quadratic loss with one class direction and an isotropic accident, and the invariance of the threshold assumes everything except fitting speed is held fixed. Still open: whether a learner can tell from its memory alone when a new view will help, since the gap needs old examples it no longer has.'},
 {slug:'signed-drift',kicker:'Keeping class averages valid while the features move',
  title:'What looked like locality was a label',
  gist:'When a per-class fit tracks a moving class average better than a global one, the credit goes to geometry. Remove the geometry and the gain stays.',
  moves:[
   {title:'Yesterday’s coordinates',body:[
    'A classifier can remember an old class by a single point, the average of its features. Then the network learns something new, every feature moves, and the stored average stays at yesterday’s coordinates.']},
   {title:'Arrows',body:[
    'The images still at hand go through the old network and the new one, giving before-and-after arrows. One map fitted to all of them corrects every class at once. The natural upgrade fits a map around each class, leaning on nearby arrows and on the few kept arrows of that class. It does better, and the credit goes to local geometry.']},
   {title:'The missing control',body:[
    'That upgrade changed three things at once. It told the fit which arrows share the class’s label, it gave each class its own slope, and it weighted arrows by distance. Switch the distance weighting off and keep the labels: almost all of the gain remains. Locality was getting credit for a label.']},
   {title:'A fit can vote against an arrow',body:[
    `Before any clamping, every such ridge update is a weighted sum of the arrows ${$(ri)}:`,
    {math:[[sup(q,o('+')),minus,q,eq,under(Sum,i),li,thin,ri,comma,pause],
     [li,eq,sub(v('p'),i),paren(one,plus,subsup(v('u'),i,up('⊤')),sup(v('H'),row(minus,one)),paren(q,minus,over(v('x')))),comma,pause],[under(Sum,i),li,eq,one]]},
    `The weights are not probabilities. Two arrows at 0 and 1, a query at 2, ridge ${$(one,slash,n(4))}: the weights are ${$(minus,one,slash,n(4))} and ${$(n(5),slash,n(4))}. The fit extrapolates, and pays for it in noise.`,
    {figure:'weights',caption:'Move the query past the arrows and one weight goes below zero while the two still sum to one.'}]},
   {title:'The global fit listens hardest',body:[
    `Give the shared map one correction per class: the average of what the class’s own ${$(h)} arrows leave unexplained, shrunk by ${$(h,slash,hk)}. That places weight`,
    {math:[[frac(h,row(h,plus,two))]]},
    'directly on the class’s own arrows. The per-class regression, even with those arrows boosted many times over, leaves them a minority of what it hears. The method called global is the one that trusts the class most.']},
   {title:'And it is not the cautious one',body:[
    'How much of the noise in those arrows gets through, the sum of its squared weights on them, is',
    {math:[[frac(h,sup(hk,two))]]},
    'which is largest at exactly two arrows per class. The shared fit does not win with few arrows by being careful. It wins by spending each label once, as an offset on a slope everyone shares, instead of diluting it inside a regression with hundreds of dimensions per class. With many arrows a slope per class becomes affordable, and the ranking reverses.',
    {figure:'trust',caption:'Direct weight on a class’s own arrows climbs toward one. The noise let through peaks at two arrows and falls.'}]},
   {title:'Why error per arrow misleads',body:[
    `For ${$(v('n'))} arrows with mean error ${$(b)}, where ${$(v('S'))} is the variance of one arrow’s error and ${$(k)} the covariance between two, the error of their average is`,
    {math:[[sup(b,two),plus,frac(v('S'),v('n')),plus,frac(row(paren(v('n'),minus,one),thin,k),v('n'))]]},
    `Two estimators with the same error per arrow can differ by a factor of ${$(v('n'))} on the class average, and the class average is the only thing the classifier uses.`]}],
  stops:'The three statements are machine-checked in Lean\u00a04, for exact arithmetic before clamping. They rule explanations out. They do not predict the number of arrows at which the ranking reverses. A switching rule calibrated on a proxy failed when carried to new data, and that failure is part of the result.'},
 {slug:'sparse-cache',kicker:'Training a small language model from cached predictions of a large one',
  title:'A cached distribution is exact at one temperature only',
  gist:'The top few probabilities and the mass of the rest pin a teacher down where they were stored. Anywhere else they leave an interval, and I give its sharp ends.',
  moves:[
   {title:'What is kept',body:[
    'To train a small model from a large one without running the large one again, its predictions are cached. A full prediction is a number for every word in the vocabulary, so the cache keeps the top few and, at best, one more number: the total probability of everything else.']},
   {title:'Two teachers, one cache',body:[
    'Two teachers agree on the top four words, on their probabilities, and on a remainder of 0.30. One puts that remainder on two words. The other spreads it over a hundred thousand. At the temperature of the cache they are the same record. Change the temperature and they part.',
    {figure:'band',caption:'The same cache read at other temperatures. Every tail it allows lies between the two curves, and both curves are reached.'}]},
   {title:'Temperature is a power',body:[
    `Changing temperature raises every probability to a power ${$(a)} and renormalises. With ${$(Sa)} the known top and ${$(Phi)} the sum of ${$(pa(v('j')))} over the tail, the remainder becomes ${$(Phi,slash,paren(Sa,plus,Phi))}. Rescale the top and the tail to sum to one each, call the results ${$(v('P'))} and the tail shape, and in log-odds`,
    {math:[[up('logit'),thin,m,paren(v('T')),eq,a,times,up('logit'),thin,m],[o('+',infix),up('log'),thin,Phi,paren(t('tail shape'))],[o('−',infix),up('log'),under(Sum,t('top')),subsup(v('P'),i,a)]]},
    'The first term is the obvious rescaling. The second is how concentrated the tail is, and one stored mass cannot see it.']},
   {title:'Exactly how much is left open',body:[
    `Over every tail the cache allows, with ${$(d)} tail words and smallest kept probability ${$(h)}, ${$(Phi)} runs between`,
    {math:[[sup(d,row(one,minus,a)),thin,sup(m,a)],'and',[floor(m,slash,h),thin,sup(h,a),plus,sup(paren(m,minus,floor(m,slash,h),thin,h),a)]]},
    `the tail spread evenly, and the tail packed against the smallest kept probability. Both ends are reached. For the remainder, the midpoint of the resulting interval is the best any decoder can do and its worst error is half the width. Unless the cache already forces the tail, the width is zero only at ${$(a,eq,one)}.`]},
   {title:'A second number is a second moment',body:[
    'The remainder at a second temperature, half the first, fixes the sum of squares of the tail. Two moments bracket every power between them, from above by Hölder’s inequality and from below by a tail that takes only two values, and the interval closes to zero at both stored temperatures.']},
   {title:'Identifiable is not the same as worth storing',body:[
    'The second number has provable value and still may not earn its bytes. Most of it can be predicted from the kept top, and a student trained to match both remainders tracks the teacher more closely away from the cached temperature while assigning lower likelihood to real text. What a cache determines and what a student needs are different questions.']},
   {title:'When the tail cannot matter',body:[
    'If',
    {math:[[up('min'),paren(m,comma,h),lt,sub(v('p'),up('max')),times,sup(eta,row(one,slash,a))]]},
    `then no tail word passes a min-${$(v('p'))} filter with threshold ${$(eta)} at that temperature, under any tail the cache allows. Nothing the cache left out can change what is sampled.`]}],
  stops:`Machine-checked in Lean\u00a04. The one-number interval is sharp. The two-number bounds are sound, and reached exactly when the implied counts are whole numbers; otherwise rounding costs at most ${$(sup(h,a))}. Hotter than both stored temperatures the rounding guarantee is lost, and I record a concrete failure.`},
 {slug:'majority',kicker:'Majority voting among language models',
  title:'Some majorities cannot be repaired by diversity',
  gist:'Whether correlated errors hurt a majority vote has no fixed sign. It depends on which promise is binding: how often the panel answers, or how often it is wrong.',
  moves:[
   {title:'Three voters',body:[
    'Three models answer the same question and the majority rules. With no majority the panel abstains. Each model is right 60% of the time. How often is the majority right? Anywhere from 40% to 90%. The accuracies do not decide it. How the errors line up does.',
    {figure:'coupling',caption:'The same three voters, each right six times in ten, arranged two ways. Only the alignment of their errors differs.'}]},
   {title:'The best case',body:[
    `So suppose you could line the errors up any way you liked, even knowing the truth. You promise to answer at least a fraction ${$(c)} of the questions and to be wrong on at most a fraction ${$(alpha)} of those you answer. Some panels cannot keep that promise under any arrangement. For them no ensembling trick helps. Answers themselves must change.`]},
   {title:'The price',body:[
    'The least probability that has to move, summed over voters, is a distance in total variation, and total variation is exactly the smallest expected number of rewritten votes. So the price reads as edits per question. If it is positive, diversity is ruled out as a repair.']},
   {title:'Searching every arrangement',body:[
    `Arrangements of ${$(k)} voters over ${$(M)} answers live in a space of size ${$(sup(M,k))}. The same optimum is reached by routing each voter’s probability to outcomes, one for each possible winner and one for abstention. A winner needs at least ${$(h,eq,floor(k,slash,two),plus,one)} votes, and under abstention no answer may collect more than ${$(h,minus,one)}. That takes about ${$(k,times,sup(M,two))} variables, and I prove that every such routing is the shadow of a real joint distribution of ballots.`]},
   {title:'Shared mistakes have no fixed sign',body:[
    `Are correlated errors bad? When the limit on wrong answers binds, yes: a shared wrong answer is a wrong majority that must be paid for and broken. When the promise to answer binds, the allowance for wrong answers gets used, and a wrong majority is free if the voters already agree and costs ${$(h,minus,one)} edits if each is wrong in its own way. At saturation the difference is exactly`,
    {math:[[paren(h,minus,one),times,alpha,times,c]]}]},
   {title:'A floor that survives new data',body:[
    'Any feasible point of the dual problem is a lower bound on the price. Fit it on some samples, freeze it, evaluate it on the rest, and the bound holds without the optimism of estimating and optimising on the same data.']}],
  stops:'The routing theorem and the bounds are machine-checked in Lean\u00a04. The price is an oracle’s: it says what cannot be done, not how to do it. The saturation identity is conditional, and I give a three-voter counterexample where it fails. Strict majority with abstention is one rule among many.'}
];
