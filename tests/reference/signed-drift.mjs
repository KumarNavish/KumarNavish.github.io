// Reference mathematics for "When does new data move an old class the wrong way?"
// A stored class mean q lives in yesterday's feature space. Pairs (x_i, y_i) are an input's
// features before and after an update; r_i = y_i - x_i is its displacement ("arrow").
// All statements are before any clamping or rounding.

export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),scale=(c,a)=>a.map(x=>c*x);
const sum=(vs,d)=>vs.reduce(add,Array(d).fill(0));
// Gaussian elimination with partial pivoting: solves A X = B for a matrix right-hand side.
export function solve(A,B){
 const n=A.length,M=A.map((row,i)=>[...row,...B[i]]),w=B[0].length;
 for(let c=0;c<n;c++){
  let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  [M[c],M[p]]=[M[p],M[c]];
  for(let r=0;r<n;r++){if(r===c)continue;const f=M[r][c]/M[c][c];if(f)for(let k=c;k<n+w;k++)M[r][k]-=f*M[c][k];}
 }
 return M.map((row,i)=>row.slice(n).map(x=>x/M[i][i]));
}
const column=v=>v.map(x=>[x]),flat=X=>X.map(r=>r[0]);

// Weighted ridge drift map with weights p (p_i >= 0, sum 1) and ridge lambda > 0:
//   xbar = sum p_i x_i, rbar = sum p_i r_i, u_i = x_i - xbar, S = sum p_i u_i u_i^T,
//   H = S + lambda I, Sxr = sum p_i u_i (r_i - rbar)^T,
//   q+ = q + rbar + Sxr^T H^{-1} (q - xbar).
export function ridgeMoments(X,R,p,lambda){
 const d=X[0].length,xbar=sum(X.map((x,i)=>scale(p[i],x)),d),rbar=sum(R.map((r,i)=>scale(p[i],r)),R[0].length);
 const U=X.map(x=>sub(x,xbar));
 const H=Array.from({length:d},(_,a)=>Array.from({length:d},(_,b)=>U.reduce((s,u,i)=>s+p[i]*u[a]*u[b],0)+(a===b?lambda:0)));
 return {xbar,rbar,U,H};
}
export function ridgeDisplacement(X,R,p,lambda,q){
 const {xbar,rbar,U,H}=ridgeMoments(X,R,p,lambda),z=flat(solve(H,column(sub(q,xbar))));
 // Sxr^T z = sum_i p_i (r_i - rbar) (u_i . z)
 return add(rbar,sum(R.map((r,i)=>scale(p[i]*dot(U[i],z),sub(r,rbar))),rbar.length));
}
// The same update is a signed combination of the arrows: q+ - q = sum_i l_i r_i with
//   l_i = p_i (1 + u_i^T H^{-1} (q - xbar)),  sum_i l_i = 1,
// and first-moment defect sum_i l_i x_i - q = -lambda H^{-1} (q - xbar). Weights can be negative.
export function arrowWeights(X,p,lambda,q){
 const {xbar,U,H}=ridgeMoments(X,X,p,lambda),z=flat(solve(H,column(sub(q,xbar))));
 return {weights:U.map((u,i)=>p[i]*(1+dot(u,z))),defect:scale(-lambda,z)};
}

// Shared fit plus a shrunk own-class correction. One global ridge map g(x) (its displacement
// prediction at x) is fitted once; class c with h own arrows adds alpha_h times their mean
// residual, alpha_h = h/(h + kappa):
//   q+ - q = g(q) + alpha_h * mean_{i in own} (r_i - g(x_i)),   and g(q) alone when h = 0.
export const ownWeight=(h,kappa)=>h/(h+kappa);
export function sharedDisplacement(X,R,p,lambda,q,own,kappa){
 const g=x=>ridgeDisplacement(X,R,p,lambda,x),h=own.length,base=g(q);
 if(!h)return base;
 const residual=scale(1/h,sum(own.map(i=>sub(R[i],g(X[i]))),base.length));
 return add(base,scale(ownWeight(h,kappa),residual));
}
// Its arrow weights: l_i(q) + (alpha/h) 1[i in own] - alpha l_i(mean of own x).
// They sum to 1, and the direct own-class term carries total weight alpha_h.
export function sharedWeights(X,p,lambda,q,own,kappa){
 const h=own.length,a=h?ownWeight(h,kappa):0,base=arrowWeights(X,p,lambda,q).weights;
 if(!h)return base;
 const centre=scale(1/h,sum(own.map(i=>X[i]),X[0].length)),back=arrowWeights(X,p,lambda,centre).weights;
 return base.map((l,i)=>l+(own.includes(i)?a/h:0)-a*back[i]);
}
// Leverage (sum of squared weights) of the direct own-class term: h (alpha_h/h)^2 = h/(h+kappa)^2.
// It rises then falls, peaking at h = kappa with value 1/(4 kappa).
export const ownLeverage=(h,kappa)=>h/(h+kappa)**2;
