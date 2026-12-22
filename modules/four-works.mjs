// The four works under review, in the order home shows them: field, title and sentence, and the short text under each film at
// #work/<slug>. Propositions, not the papers' titles, and no experimental numbers. A block is a quiet label and
// a body: paragraphs (strings) and at most one displayed formula {math: [pieces]}, whose pieces may break onto new
// lines on a narrow screen. Every number and formula here is pinned to its mathematics in tests/four-works.test.mjs.
import {v,up,n,o,t,row,sub,sup,subsup,frac,root,paren,floor,norm,thin,$} from './math.mjs';
export const status='Under review, 2026. The main theorems are machine-checked in Lean\u00a04.';
const minus=o('−'),plus=o('+'),eq=o('='),times=o('·'),le=o('≤'),gt=o('>'),slash=o('/'),stop=t('.'),comma=t(',');
const a=v('a'),c=v('c'),d=v('d'),h=v('h'),k=v('K'),m=v('m'),one=n(1),two=n(2);
const ell=v('ℓ'),beta=v('β'),beta0=sub(v('β'),n(0)),alpha=v('α'),V=v('V'),C=v('C');
const off=paren(one,minus,sup(v('e'),row(minus,ell))),packs=floor(m,slash,h);
export const four=[
 {slug:'majority',field:'Language models',title:'A majority can be worse than every voter in it',
  sentence:'Ask three language models and take the vote. Each is right six times in ten. Together they are right nine times, or four, depending on when they are wrong together.',
  blocks:[
   {label:'What decides',body:[
    'Three voters, each right with probability 0.6. Nothing about any one of them fixes the vote: it is right anywhere from 40% to 90% of the time. What decides is when they are wrong together.']},
   {label:'When no arrangement helps',body:[
    'Now allow every arrangement, even one that knows the truth. Some panels still cannot promise to answer often and be wrong seldom. For them diversity is no repair, and answers themselves must change. The least that has to change, summed over voters, is a distance in total variation. It reads as rewritten votes per question.']},
   {label:'Shared mistakes have no fixed sign',body:[
    `Take ${$(k)} voters, a majority of ${$(h,eq,floor(k,slash,two),plus,one)}, and a promise to answer a fraction ${$(c)} of the questions and be wrong on at most a fraction ${$(alpha)} of those. When the limit on wrong answers binds, shared mistakes hurt. When the promise to answer binds, a wrong majority is free if the voters already agree, and costs ${$(h,minus,one)} rewritten votes if each is wrong in its own way. At saturation the difference is exactly`,
    {math:[[paren(h,minus,one),times,alpha,times,c,stop]]}]},
   {label:'In the film',body:[
    'Every point of the sky is one question. Each witness is right at exactly 60% of them at every position of the slider.']}],
  stops:'The routing theorem and the bounds are machine-checked in Lean\u00a04. The price is an oracle’s: it says what cannot be done, not how to do it. The saturation identity is conditional, and I give a three-voter counterexample where it fails. Strict majority with abstention is one rule among many.'},
 {slug:'sparse-cache',field:'Language models',title:'A cached distribution is exact at one temperature only',
  sentence:'A small model learns from a large one’s saved answers. Two different teachers can leave the same record, and part as soon as the temperature changes.',
  blocks:[
   {label:'What the record leaves open',body:[
    `Changing the temperature raises every probability to a power ${$(a)} and renormalises. What was left over, ${$(m)}, then depends on how it was spread, and the record does not say. Over every spread it allows, with ${$(d)} words left over and smallest kept probability ${$(h)}, the sum of their powers runs between`,
    {math:[[sup(d,row(one,minus,a)),thin,sup(m,a)],'and',[packs,thin,sup(h,a),plus,sup(paren(m,minus,packs,thin,h),a),t(':')]]},
    `spread evenly, or packed against the smallest kept word. Both ends are reached, so no reading of the record can do better than the interval between them. Unless the record already forces the spread, that interval closes only at ${$(a,eq,one)}.`]},
   {label:'One more number',body:[
    'Save what was left over at one more temperature and the interval closes there too. Whether that number earns its bytes is a different question. What a record determines and what a student needs are not the same.']},
   {label:'In the film',body:[
    'Light is what was left over at each point, brightest at two thirds. In her left half it sat on two words, in her right half on a hundred thousand.']}],
  stops:`Machine-checked in Lean\u00a04. The one-number interval is sharp. The two-number bounds are sound, and reached exactly when the implied counts are whole numbers; otherwise rounding costs at most ${$(sup(h,a))}. Hotter than both stored temperatures the rounding guarantee is lost, and I record a concrete failure.`},
 {slug:'silent-memory',field:'Continual learning',title:'A memory learned perfectly cannot defend itself',
  sentence:'A model practises old examples so that it won’t forget. Once it knows them by heart, they teach it nothing. Practise beside them.',
  blocks:[
   {label:'Silence',body:[
    `A replayed example sends back only what it still gets wrong. With ${$(ell)} its loss and ${$(C)} the number of classes, that push, the prediction ${$(v('p'))} minus the label ${$(sub(v('e'),v('y')))}, is trapped between two multiples of one quantity:`,
    {math:[[root(frac(C,row(C,minus,one))),thin,off],[le,norm(v('p'),minus,sub(v('e'),v('y')))],[le,root(two),thin,off,stop]]},
    'Learned perfectly, it goes silent just as the new task arrives with a full voice. The memory was not too small. It was learned too well.']},
   {label:'The price of speaking',body:[
    `Practising beside it gives it a voice again, but a changed copy also hides part of what was kept. Let ${$(V)} be the accident the learner can memorise, ${$(beta)} how much of it has been memorised, ${$(beta0)} where the changed copy would let it settle, and ${$(c)} the signal the change costs. Changing it pays exactly when`,
    {math:[[paren(sup(beta,two),minus,subsup(v('β'),n(0),two)),times,V,gt,c,stop]]},
    'Before that point the untouched copy is the better teacher.']},
   {label:'In the film',body:[
    'The sky is a real network with three hidden layers. It learned a portrait from yes-or-no answers at single points, then a second portrait. One point in five of the first was kept. Every held frame is its output.']}],
  stops:'Both results are machine-checked in Lean\u00a04. The first holds for any softmax classifier. The second is proved in a deliberately simple model: a quadratic loss, one class direction, an isotropic accident. Still open: whether a learner can tell from its memory alone when to begin.'},
 {slug:'signed-drift',field:'Continual learning',title:'What looked like locality was a label',
  sentence:'As a network learns, everything it stored moves. To find an old class again, follow the examples that share its label. The ones nearby say little.',
  blocks:[
   {label:'The credit',body:[
    'The local correction changed three things at once: which arrows share the label, a slope for each class, and a weight that falls with distance. Switch off the distance, keep the labels, and almost all of the gain remains.']},
   {label:'Whose arrows get the weight',body:[
    `Every such fit is a weighted sum of arrows, and some weights can be negative. Give one shared map a single correction per class, the shrunken average of what the class’s own ${$(h)} arrows leave unexplained, and it places directly on them the weight`,
    {math:[[frac(h,row(h,plus,two)),stop]]},
    'A separate regression for each class, even with its own arrows boosted many times over, leaves them a minority of what it hears. The method called global is the one that trusts the class most.']},
   {label:'What it costs',body:[
    'The noise let through from those arrows is',
    {math:[[frac(h,sup(paren(h,plus,two),two)),comma]]},
    'largest at exactly two arrows per class. With many arrows a slope for each class becomes affordable, and the ranking reverses.']},
   {label:'In the film',body:[
    'An invented motion, fitted exactly at every position of the slider. Sixty arrows carry her label and six hundred do not.']}],
  stops:'The three statements are machine-checked in Lean\u00a04, for exact arithmetic before clamping. They rule explanations out. They do not predict the number of arrows at which the ranking reverses. A switching rule calibrated on a proxy failed when carried to new data, and that failure is part of the result.'}
];
