import {thread,stars,mesh,pen,boat,sail,original,span,turn,mix,chart} from './score.mjs'
const f=x=>x.toFixed(2)
export const xy=p=>f(p.x)+' '+f(p.y)
export const white='#fff1db'
export const flare=(p,r)=>'<path d="M0 -1 Q.04 -.04 1 0 Q.04 .04 0 1 Q-.04 .04 -1 0 Q-.04 -.04 0 -1" transform="translate('+xy(p)+') scale('+f(r)+')"/>'
export const dot=(p,r,attributes='')=>'<circle cx="'+f(p.x)+'" cy="'+f(p.y)+'" r="'+f(r)+'" '+attributes+'/>'

// Work in CSS pixels after projection. Even when changing lens the stroke
// stays as fine as the printer's rule, and every knot is sampled exactly.
export function project(w,h,phone,t){
  const phase=turn(t),angle=.152*phase,ox=1010,oy=170
  const scale=phone?Math.min(w/1130,h/2390):Math.min(w/1254,h/1254)
  const cx=(phone?.53:.586)*w+(ox-735)*scale
  const cy=(phone?.656:.33)*h+(oy-414+phase*43)*scale
  const a=scale*Math.cos(angle),b=scale*Math.sin(angle)
  const point=({x,y})=>({x:cx+(x-ox)*a-(y-oy)*b,y:cy+(x-ox)*b+(y-oy)*a})
  return {point,w,h,phone,cx,cy,angle,scale,ox,oy}
}
export function stroke(curve,knots,limit,point){
  let path='M'+xy(point(curve(0)))
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1].t,b=Math.min(limit,knots[i].t)
    if(b<=a)break
    // Densest at the ends where the bending energy is concentrated.
    const n=Math.max(3,Math.ceil((b-a)/8))
    for(let j=1;j<=n;j++)path+='L'+xy(point(curve(mix(a,b,j/n))))
  }
  return path
}
function graticule(lens,t){
  const {point,scale}=lens,origin=point({x:787,y:1240})
  let out=''
  for(const [i,r] of [1130,888,653,438].entries()){
    const u=span(t,25.55+.17*i,27.14+.17*i)
    if(!u)continue
    const start=-2.37,stop=start+1.55*u
    const edge=a=>xy({x:origin.x+scale*r*Math.cos(a),y:origin.y+scale*r*Math.sin(a)})
    let ticks=''
    for(let theta=-2.3,j=0;theta<stop;theta+=.044,j++){
      const len=(j%5?3:7)
      ticks+='M'+edge(theta)+'l'+f(len*Math.cos(theta))+' '+f(len*Math.sin(theta))
    }
    out+='<path d="M'+edge(start)+' A'+f(scale*r)+' '+f(scale*r)+' 0 0 1 '+edge(stop)+ticks+'"/>'
  }
  for(const x of [726,1159]){
    const u=span(t,26.23,27.82)
    const a=point({x,y:-200}),b=point({x:x-290*u,y:-200+1130*u})
    out+='<path stroke-dasharray="1 5" d="M'+xy(a)+'Q'+xy({x:b.x+u*215,y:b.y-480*u})+' '+xy(b)+'"/>'
  }
  return '<g fill="none" stroke="'+white+'" stroke-width=".7" opacity=".47">'+out+'</g>'
}

export function illustrate(root,lens,t,selection,pin){
  const {point,phone}=lens
  const width=phone?1.23:1.57,r=phone?1.88:2.73
  const chosen=t>=28?selection:original
  const nib=pen(t)
  const curve=thread(t,chosen)
  const mark=({x,y})=>point({x,y})
  const sailTime=span(t,11.61,14.52)
  const boatAt=({x,y})=>{
    const a=-.152,dx=x-505,dy=y-700
    return point({x:694+dx*Math.cos(a)-dy*Math.sin(a),
      y:689+dx*Math.sin(a)+dy*Math.cos(a)+320*(1-span(t,10.3,13.32))})
  }
  let lines='',light='',dots='',rings=''
  if(nib>0){
    lines+='<path d="'+stroke(curve,mesh,nib,point)+'"/>'
    if(t<9.7){
      const p=point(curve(nib)),k=1-span(t,9.31,9.67)
      light+=flare(p,11*k)+dot(p,3.05*k)
    }
  }
  if(t>10.38){
    const quiet=span(t,14.98,17.65)
    const tip=sailTime*boat.at(-1).t
    if(tip>0)lines+='<path opacity="'+(1-.73*quiet)+'" stroke-width="'+width*(.82-.24*quiet)+'" d="'+stroke(sail,boat,tip,boatAt)+'"/>'
    for(const p of boat){
      const q=boatAt(p)
      if(q.y<lens.h*(phone?.86:.78))
        dots+=dot(q,r*.88*span(t,10.7,11.81)*(1-.62*quiet))
    }
    if(tip>0&&sailTime<1)light+=flare(boatAt(sail(tip)),7)
  }
  const positions=stars.map(mark)
  stars.forEach((p,i)=>{
    const q=positions[i],age=t-(.26+2.67*i/stars.length)
    const size=mix(.83,r,span(age,0,.26))
    const lit=span(age,0,.16)*(1-span(age,.16,.54))
    const freed=!Number.isFinite(p.out)?0:span(t,p.out-.09,p.out+.02)*(1-span(t,p.out+.02,p.out+.32))
    const keep=chosen.indexOf(p)
    const k=keep<0?0:span(t,15.65+keep*.5,16.15+keep*.5)
    const visit=span(nib,p.t-32,p.t)*(1-span(nib,p.t,p.t+75))
    const gleam=Math.max(lit,freed*.68,t>3.88&&t<9.36?visit:0)
    if(gleam>.01)light+=flare(q,(phone?7:11)*gleam)
    if(keep>=0&&k){
      const select=span(t,28.38,28.88)
      const radius=mix(size,phone?4.8:5.45,k)
      rings+=dot(q,radius+1.7,'fill="#16192d"')+dot(q,radius,'fill="'+pin+'" stroke="'+white+'" stroke-width="1.4" opacity="'+k+'"')
      if(k<1)rings+=dot(q,size,'opacity="'+(1-k)+'"')
      const pulse=span(t,28.66+keep*.22,29.76+keep*.22)
      if(pulse>0&&pulse<1)rings+=dot(q,7+14*pulse,'fill="none" stroke="'+white+'" opacity="'+(1-pulse)+'"')
      if(select)rings+=dot(q,10.5,'fill="none" stroke="'+white+'" opacity="'+.41*select+'" stroke-width=".8"')
    }else dots+=dot(q,size+.84*gleam)
  })
  // A single pen weight throughout the relaxation, even at full release.
  root.innerHTML=(chart(t)?graticule(lens,t):'')+
    '<g stroke="'+white+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" fill="none">'+lines+
    '</g><g fill="'+white+'">'+dots+light+rings+'</g>'
  return positions
}
