// A stride starts at heel contact. Angles are degrees at 5% intervals,
// positive in hip flexion, knee flexion and ankle dorsiflexion respectively.
// Rounded knots from the normal walking envelopes in Perry & Burnfield,
// Gait Analysis, 2nd ed. The cycle is periodic, including its velocity.
const hip=[30,29,27,23,18,12,6,0,-5,-9,-10,-6,1,10,19,26,31,33,32,31]
const knee=[5,13,18,16,12,9,6,4,5,8,15,27,41,55,62,59,49,32,15,6]
const ankle=[0,-6,-4,0,3,5,7,9,11,10,6,-6,-17,-10,-4,0,2,2,1,0]
const rad=Math.PI/180, tau=Math.PI*2
function sample(values,t){
  const p=t*values.length,i=Math.floor(p),u=p-i
  const at=k=>values[(i+k+values.length)%values.length]
  const a=at(-1),b=at(0),c=at(1),d=at(2)
  return rad*(b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a))))
}
const wave=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
function leg(t){
  const h=sample(hip,t),k=sample(knee,t),a=sample(ankle,t)
  const x=.252*Math.sin(h)+.248*Math.sin(h-k)
  const y=.252*Math.cos(h)+.248*Math.cos(h-k)
  const foot=h-k+a
  const heel=.047*Math.cos(foot)+.046*Math.sin(foot)
  const toe=.047*Math.cos(foot)-.115*Math.sin(foot)
  return {x,y,h,k,foot,floor:y+Math.max(heel,toe)}
}
const strike=leg(0),flat=leg(.12),lift=leg(.6)
export const stride=(flat.x+.115*(1-Math.cos(lift.foot))-lift.x)/.48
// Roll from heel to flat and then around the toe. During single support
// the sole stays at a fixed world coordinate. The swing is unconstrained.
function support(t){
  const l=leg(t)
  const rock=t<.12?.046*(Math.cos(l.foot)-1):t>.4?.115*(1-Math.cos(l.foot)):0
  const x=flat.x-stride*(t-.12)+rock
  const z=wave(t,.6,.83)
  return {...l,x:t<=.6?x:x+(l.x-x)*z+(strike.x-flat.x-.12*stride)*-wave(t,.89,1)+.046*(Math.cos(strike.foot)-1)*wave(t,.89,1)}
}
export function walker(phase){
  const t=phase%1,p=t*tau
  const legs=[support(t),support((t+.5)%1)]
  const y=-.506+.013*Math.cos(2*p-.7)
  const sway=.026*Math.sin(p-.12),yaw=.025*Math.cos(p+.08)
  const tilt=.009*Math.sin(p+.2),bob=.007*Math.cos(2*p)
  const dots=[]
  // Orthographic projection, looking 25 degrees into the sagittal plane.
  function point(x,h,z){dots.push([-x*Math.cos(25*rad)+z*Math.sin(25*rad),h])}
  point(.045,y-.426+bob,sway*.55)
  const shoulders=[],elbows=[],hands=[],hips=[],knees=[],feet=[]
  legs.forEach(({x,y:dy,h,k,floor},i)=>{
    const sign=1-2*i,q=p+i*Math.PI
    const hx=sign*yaw,hy=y+sign*tilt,hz=sway+sign*.056
    const a=(t+i*.5)%1
    const ay=hy+dy+wave(a,.70,.86)*(-.069-hy-dy)+.021*Math.sin(Math.PI*wave(a,.74,1))*(-1)
    const stance=1*(1-wave(a,.56,.69))
    const fy=ay+stance*((-.047-.021*(1-wave(a,0,.11))-.067*wave(a,.41,.62))-ay)
    // Two-link inverse kinematics keeps both segments rigid after contact.
    const dx=x-hx,dh=fy-hy,L=Math.min(.49998,Math.hypot(dx,dh))
    const angle=Math.atan2(dx,dh)+Math.acos((L*L+.252**2-.248**2)/(.504*L))
    hips.push([hx,hy,hz]);knees.push([hx+.252*Math.sin(angle),hy+.252*Math.cos(angle),hz+.006*sign])
    feet.push([hx+L*dx/Math.hypot(dx,dh),hy+L*dh/Math.hypot(dx,dh),sign*.042+.008*Math.sin(q)*wave(a,.58,.77)*(1-wave(a,.80,1))])
    const sx=.016-sign*yaw,sy=y-.305-sign*tilt*.6+bob*.6,sz=sway*.72+sign*.111
    const arm=(-7-21*Math.cos(q-.12)-2*Math.sin(2*q))*rad
    const fore=arm+(28-10*Math.cos(q-.2))*rad
    const ex=sx+.182*Math.sin(arm),ey=sy+.182*Math.cos(arm)
    shoulders.push([sx,sy,sz]);elbows.push([ex,ey,sz+sign*.016])
    hands.push([ex+.156*Math.sin(fore),ey+.156*Math.cos(fore),sz+sign*.008])
  })
  for(const pair of [shoulders,elbows,hands,hips,knees,feet])for(const xyz of pair)point(...xyz)
  return dots
}
