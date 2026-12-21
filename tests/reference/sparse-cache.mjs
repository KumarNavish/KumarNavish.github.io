// Reference mathematics for "How much of a distribution does one number remember?"
// A cache keeps the K largest probabilities (the head H) of p = p^(tau) and the leftover tail mass m.
// d = |H^c| tail tokens, each at most the cap h = min of the head.

// Tempering is a power map: softmax(z/T)_i = p_i^a / sum_k p_k^a with a = tau/T.
export const temper=(p,a)=>{const w=p.map(x=>x**a),s=w.reduce((x,y)=>x+y,0);return w.map(x=>x/s);};
export const powerSum=(xs,a)=>xs.reduce((s,x)=>s+(x>0?x**a:0),0);
// Tail mass after tempering: m(T) = Phi_a / (S_a + Phi_a), S_a = head power sum, Phi_a = tail power sum.
export const massFrom=(Sa,Phi)=>Phi/(Sa+Phi);
// Log-odds identity: logit m(T) = a logit m + log Phi_a(P_tail) - log sum_H P_head(i)^a,
// with P_tail, P_head the conditional (renormalised) tail and head laws.
export const logit=x=>Math.log(x/(1-x));

// One stored mass. Over all tails with d entries in [0, h] summing to m (0 < m <= d h):
//   uniform tail   L = d^{1-a} m^a          (all entries m/d; strictly positive)
//   cap-packed     U = b h^a + (m - b h)^a, b = floor(m/h)   (b entries at h, one remainder, rest 0)
// For a >= 1 (T <= tau): L <= Phi_a <= U.  For a <= 1 (T >= tau): U <= Phi_a <= L.  At a = 1 both equal m.
export const uniformTail=(m,d)=>Array(d).fill(m/d);
export function packedTail(m,h,d){const b=Math.min(d,Math.floor(m/h+1e-12)),t=Array(d).fill(0);for(let i=0;i<b;i++)t[i]=h;if(b<d)t[b]=Math.max(0,m-b*h);return t;}
export function oneMassBounds(m,h,d,a){
 const L=d**(1-a)*m**a,b=Math.floor(m/h+1e-12),U=b*h**a+(m-b*h>0?(m-b*h)**a:0);
 return a>=1?{low:L,high:U}:{low:U,high:L};
}

// Two stored masses, at tau = 2 (the anchor, so p = p^(2)) and at T = 1. With a = 2/T:
//   M1 = Phi_1(p) = m2 (the mass itself),  M2 = Phi_2(p) = sum of squared tail probabilities.
// M2 is not the second stored number; it follows from it and the head: m1 = M2/(S_2 + M2),
// so M2 = m1 S_2 / (1 - m1).
export const secondMoment=(m1,S2)=>m1*S2/(1-m1);
// Hoelder: Hb = M1^{2-a} M2^{a-1}.
export const holder=(M1,M2,a)=>M1**(2-a)*M2**(a-1);
// Three-branch two-point bound with s1 = M1/h, s2 = M2/h^2 (entries at x* h and at h).
export function twoPoint(M1,M2,h,d,a,eps=1e-12){
 const s1=M1/h,s2=M2/(h*h);
 if(Math.abs(d-s1)<=eps*d)return d*h**a;
 if(Math.abs(s1-s2)<=eps*s1)return s1*h**a;
 const x=(s1-s2)/(d-s1),den=d-2*s1+s2,W1=(d-s1)**2/den,W2=(d*s2-s1*s1)/den;
 return (W1*(x>0?x**a:0)+W2)*h**a;
}
export function twoPointTail(M1,M2,h,d){
 const s1=M1/h,s2=M2/(h*h),x=(s1-s2)/(d-s1),den=d-2*s1+s2;
 return {x,W1:(d-s1)**2/den,W2:(d*s2-s1*s1)/den};
}
// For 1 <= a <= 2 (1 <= T <= 2): twoPoint <= Phi_a <= holder. Outside that range the order flips.
export function twoMassBounds(M1,M2,h,d,a){
 const Hb=holder(M1,M2,a),Cb=twoPoint(M1,M2,h,d,a);
 return a>=1&&a<=2?{low:Cb,high:Hb}:{low:Hb,high:Cb};
}
// Sound combined bounds: intersect with the one-mass bounds from M1 (cap h, power a) and from
// M2 viewed as a mass of the squared tail (cap h^2, power a/2).
export function combinedBounds(M1,M2,h,d,a){
 const t=twoMassBounds(M1,M2,h,d,a),o1=oneMassBounds(M1,h,d,a),o2=oneMassBounds(M2,h*h,d,a/2);
 return {low:Math.max(t.low,o1.low,o2.low),high:Math.min(t.high,o1.high,o2.high)};
}
