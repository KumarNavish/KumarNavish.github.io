import {plot,term,input,equation,i,n,op,sub,sq,frac,sqrt,pow} from '../kit/kit.mjs'
const L=a=>sub(i('L'),a),M=L('mem'),P=L('probe'),J=sub(i('J'),'max')
const par=x=>op('(')+x+op(')'),abs=x=>op('‖')+x+op('‖')
const exp=x=>pow(i('e'),op('−')+x)
const r=x=>n(1)+op('−')+exp(x)
const B=i('β'),V=i('V'),C=sub(i('C'),'view'),R=pow(i('R'),op('∗')),u=i('u'),v=i('v')
const us=pow(u,op('∗')),hat='<mover><mi>v</mi><mo>^</mo></mover>',lambda=i('λ'),s=i('s'),gamma=i('γ'),g=sub(gamma,'s')
const eq=op('='),plus=op('+'),minus=op('−'),phi=i('Φ'),delta=i('Δ')+P
const cost=()=>term('cost',C,'Class signal lost to the fresh view')
const shrink=()=>term('shrink',g,'Remaining nuisance fraction')
const beta=()=>term('fit',B,'Position on the fitting path')
const gap=()=>term('gap',phi,'Signed height difference')
const stored=()=>term('memory',M,'Loss on stored examples')
const probe=()=>term('probe',P,'Loss on unseen old examples')
const mu=()=>term('gradient',abs(sub(i('g'),'mem')),'Norm of the average parameter gradient')
const resid=()=>term('residual',abs(i('p')+minus+sub(i('e'),'y')),'Length of a pin’s arrow')
const bstar=pow(B,op('∗'))
function field(title,name,key){
  return `<div data-part="${key}"><span>${title}</span><output data-value="${name}"></output></div>`
}
const caption=(left,right)=>`<figcaption><span>${left}</span><span>${right}</span></figcaption>`
const heading=(num,kicker,title,lead)=>`<header class="sk-heading"><div class="sk-rubric"><span>${num}</span> ${kicker}</div><h2>${title}</h2><p>${lead}</p></header>`
const example=`<details><summary>Reproduce the construction</summary>
<p>Each feature is (x₁, x₂, 1) divided by the largest length in the original buffer. The two rows start at (−0.44, 0, 0.18) and its negative. At step t, take a full gradient step of size 1.3. The incoming share is 0.29 + 0.43 t / 160. Replay takes the remainder. Hollow points never enter the updates.</p>
<p>The switch compares two runs. It repeats the same schedule from the same weights. It adds 0.745 to the first coordinate of each stored point before scaling. A dotted line joins the two views. A pin’s height vector uses the one-dimensional residual subspace of two logits, with one world unit per unit norm. Each hatched annulus has area proportional to that point’s loss. These are constructed coordinates and computed losses.</p></details>`
export function story(){
  return `<section data-figure="training">
  ${heading('01','Silent memory','What does a perfectly fitted memory defend?','Replaying every stored example should keep the old class safe. Advance training, then give the same four examples a fresh view.')}
  <figure class="sk-figure">
    <div class="sk-stage">
      <div class="sk-space">${plot('features','Feature plane with four stored pins, hollow probes, incoming triangles and a moving decision boundary')}</div>
      <div class="sk-panel">
        <div class="sk-pair">${field('Gradient norm','magnitude','gradient')}${field('Upper bound','bound','bound')}</div>
        ${plot('gradient','Norm of the mean gradient and its upper bound across training steps')}
        <div class="sk-pulls"><span>Pull at each pin</span>${plot('pins','Individual residual norms, from front to back')}</div>
      </div>
    </div>
    <div class="sk-controls">
      ${input('step','Training step','min="0" max="160" step="1" value="0"')}
      <button type="button" class="sk-switch" role="switch" aria-checked="false" data-view-toggle><span></span>Fresh view</button>
      <div class="sk-readout">${field('Probe loss','probe','probe')}${field('New class loss','newLoss','new')}</div>
    </div>
    <p class="sk-outcome" aria-live="polite" data-outcome></p>
    ${caption('Hollow marks are held out. Hatched area measures their loss.','Computed from a constructed example.')}
  </figure>
  <div class="sk-notes">
    <div>
      <h3>Why the arrows vanish</h3>
      <p>Cross-entropy ℓ fixes the probability mass outside the correct class, <math><mi>δ</mi><mo>=</mo><mn>1</mn><mo>−</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>ℓ</mi></mrow></msup></math>.</p>
      ${equation(term('residual',sqrt(frac(i('C'),i('C')+minus+n(1)))+i('δ'),'Uniform wrong-class mass')+op('≤')+resid()+op('≤')+term('residual',sqrt(n(2))+i('δ'),'Mass on one wrong class'))}
      <p>Spread δ evenly across the other C − 1 classes for the lower bound. Concentrate it on one for the upper. Here C = 2, so the bounds coincide.</p>
    </div>
    <div>
      <h3>What reaches the parameters?</h3>
      <p>The arrows give individual logit gradients. The panel measures the norm <em>after</em> mapping them through their Jacobians and averaging.</p>
      ${equation(mu()+op('≤')+term('bound',sqrt(n(2))+J,'Largest logit Jacobian norm, bounded here by one')+par(n(1)+minus+exp(stored())))}
      <p>Triangle inequality, then concavity. Feature scaling permits <math><msub><mi>J</mi><mtext>max</mtext></msub><mo>=</mo><mn>1</mn></math>. A nonzero gradient can be rescaled to retain its direction. At zero there is no direction to recover.</p>
      ${equation(term('gradient',sub(i('g'),'unit')+eq+frac(sub(i('g'),'mem'),abs(sub(i('g'),'mem'))),'Unit direction of the replay gradient')+op(',')+term('gradient',abs(sub(i('g'),'unit'))+eq+n(1),'Normalized magnitude'))}
    </div>
  </div>${example}
  </section>
  <section data-figure="law">
  ${heading('02','The sign of the change','When is a fresh view worth its cost?','A fresh view costs class signal. Drag the bead until the nuisance removed pays for it.')}
  <figure class="sk-figure">
    <div class="sk-stage">
      <div class="sk-space sk-relief">
        ${plot('bowls','Probe and memory losses over class and nuisance coordinates. Use the fit control to move the bead.')}
        <div class="sk-key"><span>● Current fit</span><span>⊖ Fresh optimum</span><span>▧ Signed gap Φ</span></div>
      </div>
      <div class="sk-panel">
        <div class="sk-pair">${field('Loss gap Φ','phi','gap')}${field('Probe change Δ','delta','delta')}</div>
        ${plot('sign','Change in probe loss against the current loss gap. The shaded band favors the stored view.')}
        <div class="sk-sum"><span data-part="cost">Class cost <b data-value="cost"></b></span><span data-part="shrink">Nuisance saved <b data-value="saved"></b></span></div>
        <div class="sk-times">
        <div><span>Replay count ρ</span><span>Threshold <b data-value="tau"></b></span></div>
        ${plot('counts','Replay counts at the same fit for two different fitting speeds')}
      </div>
      </div>
    </div>
    <div class="sk-controls sk-dual">
      ${input('fit','Fit β','min="0" max="1" step="0.001" value=".78"')}
      ${input('strength','View strength s','min=".05" max="3.6" step=".01" value=".8"')}
    </div>
    <div class="sk-match">
      <div><h3 data-verdict aria-live="polite"></h3><p data-summary></p></div>
      <button type="button" class="sk-match-button">Match both speeds at the threshold</button>
    </div>
    ${caption('One bead, two fitting speeds. Blue ticks mark the same loss gap.','Illustrative speed law. Losses are exact.')}
  </figure>
  <div class="sk-notes">
    <div><h3>Two minima, one path</h3>
      <p>Class coordinate u and nuisance v separate. The drawing takes the slice along the memorized direction v̂, with V = ‖v̂‖².</p>
      ${equation(probe()+eq+term('probe',R+plus+i('σ')+sq(par(u+minus+us))+plus+sq(abs(v)),'Probe bowl centered at zero nuisance'))}
      ${equation(stored()+eq+term('memory',i('κ')+sq(par(u+minus+us))+plus+lambda+sq(abs(v+minus+hat)),'Memory bowl centered at the stored nuisance'))}
      <p>Fit follows u = u*, v = βv̂. The signed vertical gap is the probe loss less the memory loss.</p>
      ${equation(gap()+par(beta())+eq+term('gap',R+plus+par(sq(B)+minus+lambda+sq(par(n(1)+minus+B)))+V,'Probe height minus memory height'))}
    </div>
    <div><h3>What the view removes</h3>
      <p>Minimizing the perturbed objective contracts both coordinates. The ring marks the result. Its vertical stem measures the class cost.</p>
      ${equation(term('view',sub(i('Q'),'s'),'Objective for the fresh optimum')+eq+stored()+plus+term('cost',gamma+s+sq(u),'Class penalty')+plus+term('shrink',s+sq(abs(v)),'Nuisance penalty'))}
      ${equation(term('cost',sub(u,'s')+eq+frac(i('κ')+us,i('κ')+plus+gamma+s),'Class coordinate after contraction')+op(',')+term('shrink',sub(v,'s')+eq+g+hat,'Contracted nuisance')+op(',')+shrink()+eq+term('shrink',frac(lambda,lambda+plus+s),'Fraction of nuisance retained'))}
      ${equation(cost()+eq+term('cost',i('σ')+sq(par(sub(u,'s')+minus+us)),'Probe penalty for moving off the class optimum'))}
    </div>
    <div><h3>Two conditions for improvement</h3>
      <p>The fit must exceed the residual nuisance fraction. Even then, the nuisance removed must pay for the class signal lost.</p>
      ${equation(term('delta',delta,'Change at the selected fit')+eq+cost()+minus+term('shrink',par(sq(B)+minus+sq(g))+V,'Nuisance saved'))}
      ${equation(term('threshold',bstar+eq+sqrt(sq(g)+plus+frac(C,V)),'Break-even fit')+op(',')+term('threshold',i('τ')+eq+phi+par(bstar),'Gap at the sign change'))}
      <p>Φ increases strictly on [0, 1] for positive λ and V. If β* ≥ 1, no attainable fit gives a strict improvement.</p>
    </div>
    <div><h3>Two clocks, one crossing</h3>
      <p>Write fit as β(cρ) for a strictly increasing path. Speed c rescales the replay count. It drops out of the gap test.</p>
      ${equation(term('speed',pow(i('ρ'),op('∗'))+eq+frac(pow(B,minus+n(1))+par(bstar),i('c')),'Replay count at the crossing')+op(',')+term('speed',B+par(i('t'))+eq+r(i('t')),'Illustrative fit schedule'))}
      <p>The drawing uses R* = 0.12, σ = κ = V = 1, λ = 0.55, γ = 0.8 and u* = 1.25. The replay clocks are continuous.</p>
    </div>
  </div>
  <details><summary>Can a stronger view lower probe loss and raise the gap?</summary>
    <p>For these bowls, no. The choice σ = κ cancels the class term from the gap. As s rises, γₛ falls, so Φ(γₛ) strictly decreases. Probe loss instead has a single minimum.</p>
    <p>Put a = κ / γ. For s &gt; 0 the ratio of the positive and negative derivative magnitudes is proportional to s(λ + s)³ / (a + s)³. Here a ≥ λ, so it increases from zero to infinity. This argument uses the specified curvatures.</p>
    <p>Without the quadratic assumptions, a lower probe loss can coexist with a larger gap exactly when the memory loss falls further, ΔL<sub>mem</sub> &lt; ΔL<sub>probe</sub> &lt; 0. This follows by subtraction alone.</p>
  </details>
  <footer class="sk-end"><h3>What is proved</h3>
    <p>The bound proves that fitting the buffer can silence its gradient. The quadratic construction proves a sign test for a fixed view and path.</p>
    ${equation(term('delta',delta+op('&lt;')+n(0),'A beneficial fresh view')+op('⇔')+gap()+par(beta())+op('&gt;')+term('threshold',i('τ')+par(C),'Threshold determined by view cost'))}
    <p>Under review. Details on publication.</p>
  </footer>
  </section>`
}
