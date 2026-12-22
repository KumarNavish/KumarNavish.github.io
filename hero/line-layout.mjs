import {sequence} from './burin.mjs'

export const names=['Calls and replies','Frustrated networks','Loops of gain','The last metres','Valley descent','SafePin','CL-PLO','Replay','Drift','Distillation','Majority vote']
export const years=['2020','2021','2022','2022–23','2025','','','Continual learning','Continual learning','Language models','Language models']
export const places=['IIT Kharagpur','Basel']
const rad=Math.PI/180
export const endpoint=(c,sign=1)=>{
  const a=(sign===1?c.angle:c.exit)*rad
  return [c.x+c.r*Math.cos(a),c.y+c.r*Math.sin(a)]
}
export const cubic=(curve,t)=>[0,1].map(i=>(1-t)**3*curve[0][i]+3*t*(1-t)**2*curve[1][i]+3*t*t*(1-t)*curve[2][i]+t**3*curve[3][i])
export const duration=2*sequence.length+1

// Each entry is [centre x, centre y, radius, winding].
// On the narrow page the figure is first in view. The tracing direction
// and the order of the links still run from Kharagpur to the figure.
export function layout(mode='desk'){
  const phone=mode==='phone',wide=mode==='wide'
  const W=phone?390:1440,H=phone?1900:wide?810:900
  const points=phone?[
    [195,1774,52,1],[286,1572,54,-1],[100,1572,54,-1],
    [94,1345,53,1],[298,1345,55,1],[286,933,55,-1],[100,933,55,-1],
    [103,655,77,1],[287,655,77,1],[287,378,77,-1],[103,378,77,-1]
  ]:[
    [127,H-181,46,1],[260,H-140,48,1],[393,H-182,48,1],
    [528,H-138,50,1],[709,H-198,57,1],
    [861,H-294,52,1],[1020,H-400,54,-1],
    [739,wide?321:364,wide?110:118,-1],
    [905,wide?138:151,wide?110:118,1],
    [1182,wide?132:149,wide?110:118,-1],
    [1287,wide?392:430,wide?110:118,1]
  ]
  const coils=points.map(([x,y,r,spin],i)=>({x,y,r,spin,id:sequence[i],day:i<5}))
  const start=phone?[55,1846]:[36,H-121],end=phone?[306,174]:[1258,H-235]
  const paths=connect(coils,start,end,phone)
  const knots=[['kharagpur',0,0],['basel',4,.5]].map(([id,i,t])=>{
    const [x,y]=cubic(paths[i],t)
    return {id,x,y,i,t}
  })
  return {W,H,coils,paths,knots,phone}
}
// A shallow quadratic between tangent points. Its endpoint directions
// differ by twice the slack angle. Elevating to cubic keeps the arc exact.
export function connect(coils,start,end,phone){
  const nodes=[{x:start[0],y:start[1],r:0,spin:1},...coils,{x:end[0],y:end[1],r:0,spin:1}]
  const slack=phone?[9,-10,10,12,-7,9,-10,9,-10,12,11,14]:[8,9,-9,8,-7,10,-9,10,12,-6,13,12]
  return nodes.slice(1).map((b,i)=>{
    const a=nodes[i],dx=b.x-a.x,dy=b.y-a.y
    const half=slack[i]*rad
    const tilt=Math.asin((a.r*a.spin+b.r*b.spin)*Math.cos(half)/Math.hypot(dx,dy))
    const heading=Math.atan2(dy,dx)-tilt
    const lead=heading-half,trail=heading+half
    a.exit=lead/rad+90*a.spin
    b.angle=trail/rad-90*b.spin
    const p=endpoint(a,-1),q=endpoint(b)
    const l=Math.hypot(q[0]-p[0],q[1]-p[1])/(3*Math.cos(half))
    return [p,[p[0]+l*Math.cos(lead),p[1]+l*Math.sin(lead)],[q[0]-l*Math.cos(trail),q[1]-l*Math.sin(trail)],q]
  })
}
