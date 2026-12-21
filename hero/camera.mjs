import {track,mix,clamp,span} from './score.mjs'
export function camera(w,h,t,phone,top){

  const [x,y,framing,pitch,roll]=track(t,phone?[
    [0,68,48,185,45,-15],[.84,79,47,235,42,-12],[1.9,159,49,339,31,-9],
    [3.85,205,52,510,22,-4],[4.5,205,52,510,22,-4],
    [6.6,205,169,565,15,-3],[10.8,208,166,570,11,-2],
    [13.6,208,166,570,11,-2],[16.6,208,164,594,0,0],
    [20.8,208,164,594,0,0],[23.5,208,166,562,5,-2]
  ]:[
    [0,78,49,255,54,-11],[.84,85,50,305,49,-10],[2,157,47,425,34,-8],
    [3.85,206,49,594,26,-6],[4.55,206,49,594,26,-6],
    [6.8,335,71,860,21,-5],[10.7,465,72,1190,16,-3],
    [13.6,465,72,1190,16,-3],[16.7,464,58,1228,0,0],
    [20.8,464,58,1228,0,0],[23.6,464,63,1185,7,-2]
  ])
  // Lead the tall first l and leave the right turn clear of the phone bezel.
  const width=framing+(phone?38*span(t,1.05,1.77)*(1-span(t,2.12,2.9))
      +55*span(t,4.04,4.75)*(1-span(t,5.02,6.5)):0)
  const a=pitch*Math.PI/180,b=roll*Math.PI/180
  const center=mix(phone?.49:.535,phone?.49:.51,span(t,16,23))
  const greeting=mix(h*.512,Math.max(center*h,Math.min(h*.68,(top+h*.86)*.5)),span(t,.9,3.65))
  const centerShot=track(t,[[4.45,.51],[7,.478],[10.7,.456],[13.6,.456],[16.7,.47],[20.8,.47],[23.6,.48]])[0]
  const cy=phone?greeting:mix(greeting,Math.max(h*centerShot,Math.min(top+.18*h,h*.6)),span(t,3.8,6.8))
  const cap=2*Math.min(cy-top-8,h*.90-cy)/(phone?mix(212,534,span(t,4.3,6.8)):226)
  const scale=Math.min(w/width,mix(h/173,Math.max(cap,h/900),span(t,.98,3.8)))
  const s=Math.max(.1,scale), D=width*1.38, c=Math.cos(b),d=Math.sin(b),cp=Math.cos(a),sp=Math.sin(a)
  function project(p,z=0){
    let X=p.x-x,Y=p.y-y, u=c*X-d*Y,v=d*X+c*Y
    const k=s*D/(D-sp*v-cp*z)
    return {x:w*.5+k*u,y:cy+k*(v*cp-z*sp),k}
  }
  return {x,y,c,d,cp,sp,s,D,w,h,cy,project,phone,
    focus:1-span(t,.92,4.3),paper:span(t,13.6,16.65)*(1-span(t,20.75,23.2)),
    radius:(phone?3.05:2.65)*mix(1,phone?1.21:1.36,span(t,4.6,10))*(1-.24*span(t,13.6,16.6)*(1-span(t,20.75,23.2)))}
}
// Parallel scan lines intersect the oriented boundary of lost ink and spline.
// Even/odd pairs preserve the counters in the script.
export function hatch(f){
  if(!f.plot) return []
  let ring=f.trace.concat(f.pts.filter(p=>p.t<=f.adjusted[2].t).reverse())
  const bins=new Map(), step=f.phone?6.5:5.1
  for(let i=0;i<ring.length;i++){
    let a=ring[i],b=ring[(i+1)%ring.length],l=a.x+.57*a.y,r=b.x+.57*b.y
    if(l>r){[l,r]=[r,l];[a,b]=[b,a]}
    for(let j=Math.ceil(l/step);j*step<r;j++){
      let k=(j*step-l)/(r-l)
      if(!bins.has(j))bins.set(j,[])
      bins.get(j).push({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)})
    }
  }
  let lines=[]
  for(let set of bins.values()){
    set.sort((a,b)=>a.y-b.y)
    for(let i=1;i<set.length;i+=2)lines.push([set[i-1],set[i]])
  }
  return lines
}
