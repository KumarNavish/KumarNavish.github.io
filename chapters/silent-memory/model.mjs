// All coordinates and initial conditions below are for a constructed example.
// No random state, data dependencies or drawing code.
const square=x=>x*x
const norm=x=>Math.hypot(...x)
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
export function softmax(logits){
  const m=Math.max(...logits), a=logits.map(z=>Math.exp(z-m))
  const d=a.reduce((s,v)=>s+v,0)
  return a.map(v=>v/d)
}
export function residualBounds(loss,C){
  if(C<2||!Number.isInteger(C)||loss<0)throw RangeError('C ≥ 2 and loss ≥ 0 required')
  const r=-Math.expm1(-loss)
  return {lower:Math.sqrt(C/(C-1))*r,upper:Math.SQRT2*r}
}
export function gradientBound(loss,Jmax=1){return Jmax*residualBounds(loss,2).upper}
export function unitGradient(g){
  const a=norm(g)
  return a?g.map(x=>x/a):null
}

const samples=(xy,y)=>xy.map(([x1,x2])=>({x1,x2,y}))
export const stored=samples([[-.82,-.72],[-.83,-.23],[-.84,.28],[-.85,.77]],0)
export const unseen=samples([[-.50,-.59],[-.22,-.82],[-.34,-.37],[-.01,-.53],[-.44,-.09],[-.20,-.06],[-.02,.16],[-.40,.38],[-.23,.54],[-.015,.81],[-.49,.83]],0)
export const arrivals=samples([[.14,-.71],[.28,-.41],[.45,-.82],[.15,-.16],[.52,-.06],[.32,.18],[.50,.52],[.15,.48],[.30,.85],[.69,.19],[.80,-.57],[.82,.76]],1)
// A single matched transformation of the four stored points, not four new labels.
export const fresh=stored.map(p=>({...p,x1:p.x1+.745}))
const scale=Math.max(...stored.map(p=>Math.hypot(p.x1,p.x2,1)))
export function feature(p){return [p.x1/scale,p.x2/scale,1/scale]}
// W is a row-major 2 by 3 matrix. Parameters include both biases.
export function evaluate(W,point){
  const x=feature(point),y=point.y
  const logits=[dot(x,W.slice(0,3)),dot(x,W.slice(3))]
  const p=softmax(logits), r=p.map((v,i)=>v-Number(i===y))
  const loss=Math.log1p(Math.exp(logits[1-y]-logits[y]))
  return {...point,p,loss,residual:r,pull:norm(r),gradient:r.flatMap(v=>x.map(u=>u*v))}
}
export function batch(W,data){
  const points=data.map(p=>evaluate(W,p))
  const average=f=>points.reduce((s,p)=>s+f(p),0)/points.length
  const loss=average(p=>p.loss)
  const gradient=W.map((_,i)=>average(p=>p.gradient[i]))
  return {loss,gradient,points,magnitude:norm(gradient),bound:gradientBound(loss)}
}
export function boundary(W,x2){return -((W[4]-W[1])*x2+W[5]-W[2])/(W[3]-W[0])}
export const steps=160
export function train(view=false){
  let W=[-.44,0,.18,.44,0,-.18]
  const frames=[]
  for(let step=0;step<=steps;step++){
    const mem=batch(W,view?fresh:stored),probe=batch(W,unseen),incoming=batch(W,arrivals)
    const gap=probe.loss-mem.loss
    frames.push({step,W,mem,probe,incoming,gap,view})
    const share=.29+.43*step/steps
    W=W.map((w,j)=>w-1.3*((1-share)*mem.gradient[j]+share*incoming.gradient[j]))
  }
  return frames
}

// Quadratic example. v is a vector, plotted on the unit direction of vhat.
export const parameters=Object.freeze({R:.12,sigma:1,kappa:1,lambda:.55,gamma:.8,uStar:1.25,V:1})
export function losses(u,v,P=parameters){
  const du=square(u-P.uStar)
  const z=Array.isArray(v)?v:[v]
  const probe=P.R+P.sigma*du+dot(z,z)
  const memory=P.kappa*du+P.lambda*z.reduce((sum,t,i)=>sum+square(t-(i===0?Math.sqrt(P.V):0)),0)
  return {probe,memory,gap:probe-memory}
}
export function phi(beta,P=parameters){
  return P.R+(square(beta)-P.lambda*square(1-beta))*P.V
}
export function optimum(s,P=parameters){
  if(s<0)throw RangeError('Negative view strength')
  const u=P.kappa*P.uStar/(P.kappa+P.gamma*s)
  const gammaS=P.lambda/(P.lambda+s),v=gammaS*Math.sqrt(P.V)
  const cost=P.sigma*square(u-P.uStar)
  return {u,v,cost,gammaS,...losses(u,v,P)}
}
export const fit=(rho,c=1)=>-Math.expm1(-c*rho)
export const count=(beta,c=1)=>beta>=1?Infinity:-Math.log1p(-beta)/c
export function threshold(s,P=parameters){
  const {gammaS,cost}=optimum(s,P)
  const betaStar=Math.sqrt(square(gammaS)+cost/P.V)
  return {betaStar,tau:phi(betaStar,P),reachable:betaStar<1}
}
export function compare(beta,s,P=parameters){
  const view=optimum(s,P),baseline=losses(P.uStar,beta*Math.sqrt(P.V),P)
  const saved=(square(beta)-square(view.gammaS))*P.V
  return {beta,s,view,baseline,saved,delta:view.cost-saved,...threshold(s,P)}
}
