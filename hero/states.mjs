import run from './exposures.mjs'
import {span} from './recollection.mjs'

export function remainder(m,a,d){
  if(a===1||m===0||m===1)return m
  const rest=d**(1-a)*m**a
  return rest/((1-m)**a+rest)
}
export function seam(face,a){
  if(a===1)return face
  const lut=Array.from([2,100000],d=>Uint8Array.from({length:256},(_,i)=>Math.round(255*remainder(i/255,a,d))))
  return Uint8Array.from(face,(p,i)=>lut[+(i%run.width>=run.width/2)][p])
}

// Each row lists ten error masks. In either row every bit occurs four times.
// Shuffle the positions once. Changing rows changes agreement but keeps
// individual scores invariant, even during a single step of the reveal.
const together=[3,3,6,6,5,5,0,0,0,0]
const apart=[7,1,2,4,1,4,2,2,4,1]
const majority=m=>+(!!(m&(m-1)))
export const groups=run.width*run.height/10
const order=Uint16Array.from({length:groups*10},(_,i)=>i)
let seed=1
for(let i=order.length-1;i>0;i--){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  const j=Math.floor((i+1)*seed/4294967296)
  const k=order[j];order[j]=order[i];order[i]=k
}
export function vote(s){
  const splits=Math.round(s*groups)
  const errors=new Uint8Array(order.length)
  let correct=0
  for(let i=0;i<errors.length;i++){
    const mask=(i<10*splits?apart:together)[i%10]
    errors[order[i]]=mask
    correct+=1-majority(mask)
  }
  return {errors,accuracy:correct/errors.length}
}
// Each group is read from one witness (0..2) or from the actual vote (3).
// Changing the reader sweeps a fixed shuffled order, never a blend of greys.
export function witness(face,s,reader=3){
  const {errors}=vote(s)
  const plane=new Uint8Array(face.length)
  for(let i=0;i<plane.length;i++){
    const j=order[i],m=errors[j]
    const who=Math.floor(reader)+(i<10*Math.round((reader%1)*groups)?1:0)
    const flipped=who===3?majority(m):(m>>who)&1
    plane[j]=((face[j]>127)^flipped)?242:10
  }
  return plane
}

// The six coefficients describe a displacement, in picture heights.
// nearness is a precision, zero gives the global fit.
export function fit(samples,other=1,x=0,y=0,nearness=0){
  let mass=0,u=0,v=0,dx=0,dy=0,xx=0,xy=0,yy=0,xd=0,xe=0,yd=0,ye=0
  for(let i=0;i<samples.length;i+=4){
    const a=samples[i],b=samples[i+1],d=samples[i+2],e=samples[i+3]
    const w=(i<240?1:other)*(nearness?Math.exp(-nearness*((a-x)**2+(b-y)**2)):1)+(nearness?1e-12:0)
    const p=w*a,q=w*b
    mass+=w;u+=p;v+=q;dx+=w*d;dy+=w*e
    xx+=p*a;xy+=p*b;yy+=q*b;xd+=p*d;xe+=p*e;yd+=q*d;ye+=q*e
  }
  return solve([mass,u,v,dx,dy,xx,xy,yy,xd,xe,yd,ye])
}
export function solve([mass,u,v,dx,dy,xx,xy,yy,xd,xe,yd,ye]){
  u/=mass;v/=mass;dx/=mass;dy/=mass
  xx=xx/mass-u*u+1e-4;xy=xy/mass-u*v;yy=yy/mass-v*v+1e-4
  xd=xd/mass-u*dx;xe=xe/mass-u*dy;yd=yd/mass-v*dx;ye=ye/mass-v*dy
  const det=xx*yy-xy*xy
  const a=(yy*xd-xy*yd)/det,b=(xx*yd-xy*xd)/det
  const c=(yy*xe-xy*ye)/det,d=(xx*ye-xy*xe)/det
  return [a,b,c,d,dx-a*u-b*v,dy-c*u-d*v]
}
export const truth=[.02,.1,-.1,.02,-.05,.02]
export const move=([a,b,c,d,u,v],x,y)=>[a*x+b*y+u,c*x+d*y+v]
export const weight=s=>s>=1?0:10**(-4*s)
export const register=(samples,s)=>fit(samples,weight(s))
export function alignment(estimate){
  // An overprint traps the last sub-stroke discrepancy. Leave the fitted
  // coordinates untouched, including the residual of the own-only fit.
  return span(Math.hypot(estimate[4]-truth[4],estimate[5]-truth[5]),.003,.012)
}
