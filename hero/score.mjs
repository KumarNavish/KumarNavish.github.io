import {solve,relax} from './model.mjs'
export const clamp=x=>Math.max(0,Math.min(1,x))
export const ease=x=>clamp(x)**2*(3-2*clamp(x))
export const mix=(a,b,t)=>a+(b-a)*t
export const span=(t,a,b)=>ease((t-a)/(b-a))
export const end=24, stops=[4.5,10.9,13.7,16.9,20.7,end]
// The film rests here before it greets the reader; scrolling maps onto [rest, end].
export const rest=.84
// Monotone piecewise cubic camera tracks, weighted harmonic-mean slopes.
export function track(t,keys){
  let i=0
  while(i<keys.length-2 && t>keys[i+1][0]) i++
  const h=j=>keys[j+1][0]-keys[j][0]
  function slope(j,c){
    if(!j||j===keys.length-1) return 0
    const l=h(j-1), r=h(j), a=(keys[j][c]-keys[j-1][c])/l,b=(keys[j+1][c]-keys[j][c])/r
    return a*b>0 ? 3*(l+r)/((2*r+l)/a+(2*l+r)/b) : 0
  }
  const u=clamp((t-keys[i][0])/h(i))
  return keys[i].slice(1).map((v,j)=>mix(v,keys[i+1][j+1],ease(u))+h(i)*u*(1-u)*((1-u)*slope(i,j+1)-u*slope(i+1,j+1)))
}
// Pen tests in paper coordinates. Reversals include a tiny, asymmetric turn.
const hello=[
 [0,116],[30,99],[68,63],[99,14],[107,-14],[103,-25],[92,-22],[77,-1],[64,34],[52,81],[41,119],
 [45,112],[66,75],[86,61],[99,66],[98,85],[91,108],[98,119],[118,111],
 [145,92],[160,75],[157,62],[142,63],[127,81],[124,104],[135,119],[159,117],
 [192,93],[224,46],[241,2],[238,-19],[224,-17],[206,7],[190,51],[183,94],[192,117],[210,116],
 [239,92],[270,49],[292,-4],[291,-29],[278,-30],[259,-6],[242,39],[232,88],[239,114],[257,117],
 [277,97],[300,70],[320,58],[302,60],[282,78],[276,103],[286,119],[307,116],[322,98],[327,75],[319,61],
 [313,69],[321,84],[341,87],[360,82],[383,96],[412,111]]
const world=[
 [0,100],[20,74],[28,60],[23,79],[18,108],[25,119],[42,113],[62,81],[68,63],
 [62,87],[60,109],[68,119],[86,110],[102,83],[104,61],[98,57],[95,69],[110,81],[132,75],
 [159,58],[137,65],[122,87],[121,109],[134,119],[153,114],[168,94],[171,71],[162,59],[156,66],[166,80],[185,77],
 [200,60],[199,51],[190,63],[193,76],[213,77],[217,88],[211,111],[219,119],[239,109],
 [271,75],[300,24],[309,-13],[303,-24],[287,-14],[266,24],[251,76],[251,105],[263,118],[279,111],
 [304,79],[331,60],[348,69],[333,60],[311,69],[296,94],[301,116],[319,117],[342,88],[364,34],[378,-23],[372,-12],[356,39],[343,94],[346,114],[363,117],[398,98],[426,85],[450,87]]
const diff=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function points(list,start){
  let prev=start
  return list.map(([x,y])=>{
    const t=prev?prev.t+diff(prev,{x,y}):0
    return prev={t,x,y}
  })
}
function timing(path,start,finish){
  let duration=0
  for(let i=0;i<path.length;i++){
    const a=path[i-1],b=path[i],c=path[i+1]
    const turn=a&&c?1-((b.x-a.x)*(c.x-b.x)+(b.y-a.y)*(c.y-b.y))/(diff(a,b)*diff(b,c)):0
    b.at=duration+=a?diff(a,b)**.82+turn*9:0
  }
  path.forEach(p=>p.at=mix(start,finish,p.at/duration))
}
export function compose(phone){
  let left=points(hello), last=left.at(-1)
  const join=phone?[[441,137],[445,158],[400,180],[193,187],[17,198],[-24,221],[-28,265],[-6,301]]:[[449,117]]
  const right=points([...join,...world.map(([x,y])=>phone?[x-12,y+245]:[x+486,y])],last)
  // Equal budget for the two lines, including the return stroke on portrait screens.
  while(left.length<right.length+3){
    let j=1
    for(let i=2;i<left.length;i++) if(diff(left[i-1],left[i])>diff(left[j-1],left[j]))j=i
    left.splice(j,0,solve(left)((left[j-1].t+left[j].t)*.5))
  }
  const keep=[left[0],left.find(p=>p.x===135),last]
  const rest=left.filter(p=>!keep.includes(p))
  // Release each loop from its crown down, then the running strokes.
  const order=p=>p.t-1.12*(120-p.y)
  rest.sort((a,b)=>order(a)-order(b))
  timing(left,-.52,3.76);timing([last,...right],4.55,10.65)
  // Let the pen breathe at the joins. During each dwell the released loop
  // continues to relax on the other side of the desk.
  const joins=[18,30,39,49].map(i=>right[i+join.length].at)
  for(const p of right){
    const at=p.at
    p.at=4.55+(at-4.55)*(1-1.24/6.1)+.31*joins.filter(j=>at>j).length
  }
  last.at=3.76
  right.forEach((p,i)=>rest[i].out=p.at)
  const ink=solve([...left,...right])
  const trace=Array.from({length:761},(_,i)=>ink(last.t*i/760))
  function frame(time,moved=keep,invite=0){
    // The last displaced example clears the paper at 10.65 + .27.
    const warmth=span(time,10.92,11.52)
    const finish=span(time,20.8,23.35)
    const distance=span(time,1.4,6.5)
    const plot=span(time,13.6,16.6)*(1-span(time,20.8,22.8))
    const ret=span(time,20.75,23.35)
    const pins=[], active=[], releases=[]
    let head=left[0]
    const all=[...left,...right]
    for(let i=0;i<all.length;i++){
      const p=all[i], j=keep.indexOf(p), age=time-p.at
      if(age>=0){
        if(p.out<=time){
          releases.push({pin:p,time:p.out})
        } else active.push(p)
        head=p
      }
      const lift=p.out===undefined?0:span(time,p.out,p.out+.27)*(1-span(time,22.96,23.45))
      const drop=1-span(age,-.109,0)
      if(lift<1&&drop<1&&(time>.85||age>=0)) pins.push({p:j<0?p:moved[j],red:j,warmth:j<0?0:warmth,up:Math.max(lift,drop)})
    }
    let tail=head.t
    const next=all[all.indexOf(head)+1]
    if(next && (head!==last||time>4.55)){
      const a=head===last?4.55:head.at
      const u=clamp((time-a)/(next.at-a))
      tail=mix(head.t,next.t,.57*u+.43*ease(u))
      if(tail>head.t+.01) active.push(ink(tail))
    }
    let curve=relax(active,releases,time)
    const adjusted=moved.map((p,i)=>ink(mix(keep[i].t,p.t,plot)))
    if(plot>0){
      curve=solve([...adjusted,...right])
      pins.forEach(q=>{if(q.red>=0)q.p=adjusted[q.red]})
    }
    const from=plot?adjusted[0].t:0
    const pts=[]
    function sample(t){
      const q=curve(t)
      if(ret){const b=ink(t);q.x=mix(q.x,b.x,ret);q.y=mix(q.y,b.y,ret)}
      pts.push(q)
    }
    sample(from)
    for(let t=Math.ceil(from+.01);t<tail;t+=1) sample(t)
    sample(tail)
    const leaving=releases.filter(r=>time-r.time<1.25)
    const recent=leaving.map(r=>r.pin.t)
    const echo=recent.length?trace.filter(q=>q.t>=Math.min(...recent)-28&&q.t<=Math.max(...recent)+28):[]
    const afterglow=span(time,4.6,5.32)*(1-span(time,10.44,11.35))
    return {echo,afterglow,warmth,finish,distance,invite,pts,pins,plot,ret,trace,curve,adjusted,last,phone,time}
  }
  return {frame,keep,trace,ink,left,right}
}
