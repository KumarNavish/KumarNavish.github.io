import {sequence} from './burin.mjs'

export const names=['Calls and replies','Frustrated networks','Loops of gain','The last metres','Valley descent','Silent memory','Signed drift','Stored light','Majority vote','SafePin','CasePath','Sciescape','Einstein Lab']
export const years=['2020','2021','2022','2022–23','2025','2026','2026','2026','2026','','','','']
export const places=['Kharagpur','Chennai','Bergen','Fukuoka','Zürich','Espoo','Copenhagen','Basel']
const rad=Math.PI/180
export const endpoint=(c,sign=1)=>[c.x+sign*c.r*Math.cos(c.angle*rad),c.y+sign*c.r*Math.sin(c.angle*rad)]
// Coordinates are in the paper's own space. The angle is where the
// incoming arm meets the rim. Reversing the winding changes both tangents.
export function layout(mode='desk'){
  const phone=mode==='phone',wide=mode==='wide'
  const W=phone?390:1440,H=phone?1900:wide?810:900
  const points=phone?[
    [195,1774,52,180],[286,1572,54,0],[100,1572,54,0],[100,1360,54,180],[286,1360,56,180],
    [285,970,74,0],[103,970,74,0],[103,731,74,180],[285,731,74,180],
    [287,516,50,0],[102,516,50,0],[102,314,50,180],[287,314,50,180]
  ]:[
    [128,737,46,180],[265,768,48,180],[402,728,48,180],[540,762,52,180],[667,680,58,172],
    [753,455,92,125],[852,222,92,145],[1067,143,92,180],[1294,215,92,215],
    [1320,454,50,5],[1180,417,50,0],[1041,421,50,-10],[913,485,50,-12]
  ]
  const coils=points.map(([x,y,r,angle],i)=>{
    if(wide){y-=i<5?90:i===7?18: i<9?40:58;r*=i>=5&&i<9?.91:1}
    const spin=phone?[1,-1,-1,1,1,-1,-1,1,1,-1,-1,1,1][i]:[1,-1,1,-1,1,1,1,1,1,1,1,-1,-1][i]
    return {x,y,r,angle,spin,id:sequence[i],day:i<5}
  })
  const start=phone?[55,1846]:[32,H-96],end=phone?[306,175]:[1265,H-240]
  const bends=phone?{
    0:[[102,1842],[124,1831]],1:[[270,1698],[388,1692]],2:[[218,1531],[171,1610]],
    3:[[19,1509],[23,1429]],4:[[171,1318],[213,1400]],5:[[372,1245],[379,1105]],
    6:[[201,940],[188,1000]],7:[[6,902],[6,813]],8:[[185,696],[203,761]],9:[[383,667],[367,593]],
    10:[[221,475],[169,557]],11:[[22,447],[22,375]],12:[[169,269],[221,360]],13:[[370,241],[333,193]]
  }:{
    0:[[47,H-123],[80,H-108]],
    5:[[698,H-341],[543,H-313]],
    9:[[1418,wide?238:274],[1379,wide?308:359]],
    6:[[862,wide?296:333],[688,wide?283:319]],
    7:[[952,wide?93:120],[975,wide?171:181]],
    8:[[1176,wide?52:91],[1174,wide?189:218]],
    10:[[1261,wide?304:368],[1230,wide?314:361]],
    11:[[1130,wide?413:479],[1097,wide?421:478]],
    12:[[977,wide?349:388],[974,wide?402:434]],
    13:[[807,H-249],[1105,H-294]]
  }
  const paths=Array.from({length:14},(_,i)=>{
    const a=coils[i-1],b=coils[i],p=a?endpoint(a,-1):start,q=b?endpoint(b):end
    function handle(c,point,sign){
      const t=c.angle*rad,l=Math.min(72,Math.hypot(q[0]-p[0],q[1]-p[1])*.68)*sign*c.spin
      return [point[0]-l*Math.sin(t),point[1]+l*Math.cos(t)]
    }
    return [p,...(bends[i]||[handle(a,p,1),handle(b,q,-1)]),q]
  })
  const knots=(phone?[[0,0],[1,.45],[2,.5],[3,.5],[4,.45],[5,.2],[5,.47],[13,1]]:
    [[0,0],[1,.48],[2,.5],[3,.48],[4,.43],[5,.15],[5,.61],[13,1]]).map(([i,t],j)=>{
      const [x,y]=cubic(paths[i],t)
      return {id:places[j].toLowerCase().replace('ü','u'),x,y,i,t}
    })
  return {W,H,coils,paths,knots,phone}
}
export const cubic=(curve,t)=>[0,1].map(i=>(1-t)**3*curve[0][i]+3*t*(1-t)**2*curve[1][i]+3*t*t*(1-t)*curve[2][i]+t**3*curve[3][i])
