// Reference mathematics for "Why does a remembered example stop teaching?"
// Plain functions, no dependencies. Norms are Euclidean (Frobenius for matrices).

// ---- (a) Softmax cross-entropy: the gradient vanishes with the loss --------------------
export const norm=v=>Math.sqrt(v.reduce((s,x)=>s+x*x,0));
export function softmax(z){const m=Math.max(...z),e=z.map(x=>Math.exp(x-m)),s=e.reduce((a,b)=>a+b,0);return e.map(x=>x/s);}
// Written as log(1 + sum_{j != y} e^{z_j - z_y}) so that tiny losses keep full precision.
export function crossEntropy(z,y){
 const m=Math.max(...z);
 if(m-z[y]>700)return Math.log(z.reduce((s,x)=>s+Math.exp(x-m),0))+m-z[y];
 return Math.log1p(z.reduce((s,x,j)=>j===y?s:s+Math.exp(x-z[y]),0));
}
// Gradient of the loss with respect to the logits: p - e_y, with p_y - 1 = -(mass off y).
export function logitGradient(z,y){const p=softmax(z),off=p.reduce((s,x,j)=>j===y?s:s+x,0);return p.map((x,j)=>j===y?-off:x);}
// For C >= 2 classes and per-example loss l:
//   sqrt(C/(C-1)) (1 - e^-l) <= ||p - e_y|| <= sqrt(2) (1 - e^-l) <= sqrt(2) l.
// 1 - e^-l is exactly the probability mass off the true class.
export function gradientBounds(loss,C){const q=-Math.expm1(-loss);return {lower:Math.sqrt(C/(C-1))*q,upper:Math.SQRT2*q,linear:Math.SQRT2*loss};}

// Replay gradient over a memory of m examples: g = (1/m) sum_i J_i (p_i - e_{y_i}),
// with J_i linear maps from logits to parameters, operator norm <= J_max, and
// L = (1/m) sum_i l_i the arithmetic mean loss. Triangle inequality, the per-example bound,
// then Jensen for the convex exp: e^{-L} <= (1/m) sum e^{-l_i}, so the mean of (1 - e^{-l_i})
// is at most 1 - e^{-L}. Result: ||g|| <= sqrt(2) J_max (1 - e^{-L}) <= sqrt(2) J_max L.
export const replayBound=(Jmax,meanLoss)=>-Math.SQRT2*Jmax*Math.expm1(-meanLoss);

// A bias-free linear softmax model: logits W h, W is C x d. The map from logit gradient g
// to parameter gradient is g h^T, whose operator norm (Euclidean to Frobenius) is ||h||.
export const logits=(W,h)=>W.map(row=>row.reduce((s,w,k)=>s+w*h[k],0));
export function memoryLoss(W,H,Y){return H.reduce((s,h,i)=>s+crossEntropy(logits(W,h),Y[i]),0)/H.length;}
export function memoryGradient(W,H,Y){
 const G=W.map(row=>row.map(()=>0));
 H.forEach((h,i)=>{const g=logitGradient(logits(W,h),Y[i]);for(let c=0;c<G.length;c++)for(let k=0;k<h.length;k++)G[c][k]+=g[c]*h[k]/H.length;});
 return G;
}
export const frobenius=M=>Math.sqrt(M.reduce((s,r)=>s+r.reduce((t,x)=>t+x*x,0),0));
export const inner=(A,B)=>A.reduce((s,r,i)=>s+r.reduce((t,x,k)=>t+x*B[i][k],0),0);
// Unit-normalising the replay gradient cancels the vanishing factor. If a unit-Frobenius W*
// separates the memory with margin gamma, (W*_y - W*_c).h_i >= gamma for every c != y_i,
// and ||h_i|| <= R, then for every W with nonzero gradient g: <-g/||g||, W*> >= gamma/(sqrt(2) R).
export const alignmentFloor=(gamma,R)=>gamma/(Math.SQRT2*R);

// ---- (b) When a fresh view beats a stored one, in a quadratic model ----------------------------------
// Class coordinate u (target u*), nuisance vector v; the memory has memorised nuisance vhat.
//   probe loss   L_probe(u,v) = R* + sigma (u-u*)^2 + ||v||^2
//   memory loss  L_mem(u,v)   = kappa (u-u*)^2 + lambda ||v - vhat||^2
//   fresh-view objective Q_s  = L_mem + gamma s u^2 + s ||v||^2      (s >= 0, gamma >= 0)
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]),scale=(c,a)=>a.map(x=>c*x);
export const probeLoss=(P,u,v)=>P.Rstar+P.sigma*(u-P.ustar)**2+dot(v,v);
export const memLoss=(P,u,v)=>{const d=sub(v,P.vhat);return P.kappa*(u-P.ustar)**2+P.lambda*dot(d,d);};
export const objective=(P,s,u,v)=>memLoss(P,u,v)+P.gamma*s*u*u+s*dot(v,v);
// Its unique minimiser: u(s) = kappa/(kappa + gamma s) u*,  v(s) = gamma_s vhat, gamma_s = lambda/(lambda+s).
export const shrink=(lambda,s)=>lambda/(lambda+s);
export const freshState=(P,s)=>({u:P.kappa/(P.kappa+P.gamma*s)*P.ustar,v:scale(shrink(P.lambda,s),P.vhat)});
// The stored arm after acquisition sits at (u*, beta vhat), beta in [0,1] the fitting progress.
export const storedState=(P,beta)=>({u:P.ustar,v:scale(beta,P.vhat)});
export const V=P=>dot(P.vhat,P.vhat);
// Cost of a fresh view: class damage plus a sampling-variance floor Vview >= 0.
export const viewCost=(P,s)=>P.sigma*P.ustar**2*(P.gamma*s/(P.kappa+P.gamma*s))**2+P.Vview;
// Gap of the stored state: probe loss minus memory loss = R* + (beta^2 - lambda (1-beta)^2) V.
export const storedGap=(P,beta)=>P.Rstar+(beta*beta-P.lambda*(1-beta)**2)*V(P);
// Change in probe loss from switching stored to fresh (fresh + Vview - stored):
//   Delta = C_view - (beta^2 - gamma_s^2) V.  Negative means fresh views win.
export const deltaProbe=(P,s,beta)=>viewCost(P,s)-(beta*beta-shrink(P.lambda,s)**2)*V(P);
// Thresholds on the gap. tau0 = gap at beta = gamma_s; beta* = sqrt(gamma_s^2 + C/V);
// tau(C) = gap at beta* when gamma_s^2 + C/V <= 1, otherwise +infinity.
export const tau0=(P,s)=>storedGap(P,shrink(P.lambda,s));
export const betaStar=(P,s)=>Math.sqrt(shrink(P.lambda,s)**2+viewCost(P,s)/V(P));
export const tau=(P,s)=>shrink(P.lambda,s)**2+viewCost(P,s)/V(P)<=1?storedGap(P,betaStar(P,s)):Infinity;
// Architectures share one fitting curve beta(.) and differ only in speed: beta_arch(rho) = beta(c rho).
// Fresh beats stored iff rho > rho*(c) = beta^{-1}(beta*)/c, iff gap > tau(C): the threshold
// on the gap does not involve c at all, while the threshold on the replay count scales as 1/c.
export const rhoStar=(P,s,betaInverse,c)=>betaInverse(betaStar(P,s))/c;
