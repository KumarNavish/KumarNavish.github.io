import {ink,red,blue,cool,paper,range,group,path,fill,circle,label,lead,hatch,camera,desk,thread,pin,arrow,bead,flat} from '../kit/kit.mjs'
import {boundary,stored,steps,losses,parameters as P,phi,compare,count} from './model.mjs'
const stitch='stroke-dasharray="4 5"'
const dim='opacity=".48"'
export const number=x=>Math.abs(x)<.0005?'0.000':x.toFixed(3).replace('-','−')
export const signed=x=>(x>.0005?'+':'')+number(x)
const t=(p,s,a='middle',c=ink)=>label(p,s,a,c,'class="sk-halo"')
const dot=(p,r,stroke,sw=2)=>circle(p,r,paper,'stroke="'+stroke+'" stroke-width="'+sw+'"')
export function features(surface,f){
  const id=surface.id,M=camera({origin:[365,219],scale:196,yaw:18,elevation:40})
  const x=1.49,z=.95
  const q=(a,b,h)=>M(x*a,z*b,h),pt=p=>q(p.x1,p.x2)
  const B=y=>q(boundary(f.W,y),y,.015)
  let plane=desk(M,-x,x,-z,z,12,8)
  let points='',pins='',arrows='',loss='',newClass=''
  for(const p of f.probe.points){
    const r=Math.sqrt(.044**2+.016*p.loss)
    const ring=M.disc(p.x1*x,p.x2*z,0,r)
    loss+=hatch(ring,id)+fill(ring,'#5587a1','opacity=".115"')
    points+=fill(M.disc(p.x1*x,p.x2*z,0,.044),paper,'stroke="'+blue+'" stroke-width="2.5"')
  }
  f.incoming.points.forEach(p=>{
    const [a,b]=pt(p)
    newClass+=fill([[a,b-7],[a-7,b+5.5],[a+7,b+5.5]],cool,'stroke="'+paper+'" stroke-width="1.2"')
  })
  f.mem.points.forEach((p,j)=>{
    const X=x*p.x1,Y=z*p.x2
    if(f.view){
      pins+=path([pt(stored[j]),pt(p)],red,1.35,stitch+' opacity=".45"')+dot(pt(stored[j]),4,red,1.1)
    }
    pins+=pin(M,id,X,Y,7.7,.074)
    arrows+=arrow(M,id,X,Y,.074,p.pull,7.6)
  })
  const anchor=pt(f.mem.points.at(-1))
  const oldLabel=lead(anchor,[49,61],f.view?'Fresh views':'Stored','start',red)
  const threadLabel=lead(B(-1),[Math.min(B(-1)[0]+30,487),B(-1)[1]+54],'Boundary','middle')
  surface.set(group('geometry',plane+
    t([689,357],'Feature x₁','end',blue)+t([28,325],'Feature x₂','start',blue))+
    group('probe gap',loss)+group('probe',points+lead(pt(f.probe.points.at(-1)),[259,35],'Unseen','middle',blue))+
    group('new',newClass+lead(pt(f.incoming.points.at(-1)),[617,44],'New class','middle',cool))+
    group('boundary gradient',thread([B(-1),B(1)],5.6)+threadLabel)+
    group('residual memory',arrows)+group('memory residual',pins+oldLabel))
}

export function gradientPlot(surface,frames,f){
  const g=flat({x0:0,x1:steps,y0:0,y1:.68,w:396,h:199,left:39,right:19,bottom:42})
  const {point,X,Y}=g
  const curve=(key,c,dash='')=>{
    const pts=frames.map(f=>point(f.step,f.mem[key]))
    return path(pts,c,1.5,dash+' opacity=".3"')+
      path(pts.slice(0,f.step+1),c,2.5,dash)+dot(pts[f.step],4,c,2.5)
  }
  surface.set(g.axes([0,40,80,120,160],[0,.2,.4,.6],'Training step')+
    path([[X(f.step),Y(0)],[X(f.step),Y(.68)]],ink,1,dim)+
    group('bound memory',curve('bound',blue,stitch))+
    group('gradient',curve('magnitude',ink)))
}
export function pulls(surface,f){
  const id=surface.id
  surface.set(group('memory residual',f.mem.points.map((p,j)=>{
    const x=14+j*98
    return circle([x,12],5,'url(#'+id+'-glass)')+label([x+12,17],number(p.pull),'start',ink)
  }).join('')))
}

// v runs left to right. u is measured from u*. Parameterize each bowl by
// exact level ellipses and lifted radial sections, stopping at a common rim.
const M=camera({origin:[247,304],scale:142,yaw:9,elevation:22})
const base=(v,du=0,h=0)=>M(v*1.29,du*1.15,h*1.14)
const rootV=Math.sqrt(P.V)
const fitPoint=(b,which='probe')=>base(b*rootV,0,losses(P.uStar,b*rootV)[which])
export function betaAt(x){
  const a=base(0)[0],b=base(rootV)[0]
  return Math.min(1,Math.max(0,(x-a)/(b-a)))
}
export function hitBead(x,y,beta){
  const [u,v]=fitPoint(beta)
  return Math.hypot(x-u,y-v)<35 || (x>base(0)[0]-8&&x<base(rootV)[0]+8&&Math.abs(y-fitPoint(betaAt(x))[1])<27)
}
export function bowls(){
  let markup=group('geometry',desk(M,-1.28,2.92,-1.25,1.25,12,6))
  function bowl(name,b,v0,h0,A,B,c){
    const H=1.28-h0
    const point=(a,r)=>base(v0+r*Math.cos(a)*Math.sqrt(H/A),r*Math.sin(a)*Math.sqrt(H/B),h0+H*r*r)
    function arc(r,half=0){
      return range(85,(_,t)=>point(half?Math.PI*(t+half-1):2*Math.PI*t,r))
    }
    // Translucent shell. Front and back curves have different weights to
    // retain depth through the intersection without hiding the other minimum.
    const rear=arc(1,1),front=arc(1,2)
    const silhouette=range(101,(_,t)=>{
      const a=(t*2-1)*Math.PI
      let best=null,m=-Infinity
      for(let k=0;k<96;k++){
        const theta=k*Math.PI/48
        const p0=point(theta,0),p1=point(theta,1)
        const linear=(p1[0]-p0[0])*Math.cos(a)+(p1[1]-p0[1]+M.up*1.14*H)*Math.sin(a)
        const quad=-M.up*1.14*H*Math.sin(a)
        const r=quad<0?Math.min(1,Math.max(0,-linear/(2*quad))):1
        const val=linear*r+quad*r*r
        if(val>m){best=point(theta,r);m=val}
      }
      return best
    })
    let shell=fill(silhouette,c,'opacity=".067"')+fill(arc(1),c,'opacity=".035"')
    for(let k=1;k<=11;k++){
      const r=k/12
      shell+=path(arc(r,1),c,.9,'opacity=".27"')+path(arc(r,2),c,1.15,'opacity=".5"')
    }
    for(let j=0;j<24;j++){
      const a=Math.PI*j/12
      shell+=path(range(29,(_,r)=>point(a,r)),c,.85,'opacity="'+(j<12?.28:.43)+'"')
    }
    const bottom=base(v0,0,h0)
    return group(b,shell+path(rear,c,1.45,'opacity=".61"')+path(front,c,2,'opacity=".78"')+
      dot(bottom,4.8,c,2)+lead(point(name==='Probe'?2.47:.58,1),name==='Probe'?[85,48]:[599,20],name,'middle',c))
  }
  markup+=bowl('Probe','probe',0,P.R,1,P.sigma,blue)+bowl('Memory','memory',rootV,0,P.lambda,P.kappa,red)
  const origin=M(-1.28,-1.25)
  return markup+group('geometry',path([origin,M(-1.28,-1.25,1.78)],ink,1.25)+
    t([origin[0],M(-1.28,-1.25,1.78)[1]-12],'Loss')+
    t([554,391],'Nuisance v')+t([85,286],'Class u','end')+
    t([base(0)[0]-13,334],'u*, 0')+t([base(1)[0]+25,323],'u*, v̂'))+
    group('fit gap',path([base(0),base(1)],ink,1.4,stitch))
}
export function relief(surface,state,bright=false){
  const {beta,view}=state
  const a=fitPoint(beta),b=fitPoint(beta,'memory')
  const lines=range(65,(_,q)=>fitPoint(q))
  const m=range(65,(_,q)=>fitPoint(q,'memory'))
  const v=view.v,U=view.u-P.uStar
  const target=base(v,U,view.probe),atClass=base(v,0,P.R+v*v)
  const alpha=(a[1]+b[1])/2
  const width=8.5
  const ladder=[[a[0]-width,a[1]],[a[0]+width,a[1]],[b[0]+width,b[1]],[b[0]-width,b[1]]]
  // Steer around the moving optimum without switching sides mid-drag.
  const dx=Math.abs(a[0]+60-target[0])
  const lift=Math.max(0,1-Math.max(0,dx-24)/22)
  const y=alpha-18-lift*Math.max(0,alpha+18-target[1])
  const gapText=lead([a[0]+width,alpha],[a[0]+51,y],'Φ','start')
  const foot=base(v,U,P.R+v*v)
  const mark=path([atClass,foot],cool,1.8,stitch)+
    path([foot,target],paper,5)+path([foot,target],cool,2.2)+
    path([[foot[0]-4,foot[1]],[foot[0]+4,foot[1]]],cool,2)+
    dot(target,6,cool,2.8)+path([[target[0]-3,target[1]],[target[0]+3,target[1]]],cool,2)
  surface.set(
    group('probe fit',thread(lines,3.8))+
    group('memory',path(m,red,2.4))+
    group('gap',fill(ladder,paper,'opacity=".87"')+hatch(ladder,surface.id)+path([a,b],ink,1.8)+dot(b,4.6,red)+gapText)+
    group('cost shrink view',mark)+
    group('fit gap',bead(surface.id,a,bright?11:9)+circle(a,32,'transparent','class="sk-target"')))
}
export function changePlot(surface,state){
  const g=flat({x0:phi(0),x1:phi(1),y0:-1,y1:1,w:396,h:225,left:45,right:16,bottom:44,top:7})
  const {X,Y,point}=g
  const edge=X(Math.min(phi(1),state.tau))
  const samples=range(121,(_,q)=>point(phi(q),compare(q,state.s).delta))
  const patch=[[45,Y(-1)],[45,Y(1)],[edge,Y(1)],[edge,Y(-1)]]
  const x=X(state.baseline.gap),y=Y(state.delta)
  surface.set(group('threshold memory',fill(patch,red,'opacity=".078"')+
    t([(edge+45)/2,Y(-.72)],'Stored wins','middle','#a43721'))+
    g.axes([-.4,0,.4,.8,1.1],[-1,-.5,0,.5,1],'Loss gap Φ')+
    group('threshold',path([[edge,Y(-1)],[edge,Y(1)]],blue,1.5,stitch)+dot([edge,Y(0)],4,blue)+t([edge-11,Y(.78)],'τ','middle',blue))+
    group('delta cost shrink',path(samples,ink,2.5))+
    group('gap fit',path([[x,Y(-1)],[x,y],[45,y]],blue,1.1,stitch)+bead(surface.id,[x,y],6)))
}
// Common clock, different rates. Same gap state in both tracks.
export const speeds=[.04,.16]
export function clocks(surface,state){
  const ticks=speeds.map(c=>count(state.betaStar,c))
  const current=speeds.map(c=>count(state.beta,c))
  // The two rulers never rescale. A broken stroke and an exact count
  // mark fits beyond the end of the common 70-replay window.
  const extent=70
  const X=n=>96+214*n/extent
  surface.set(group('speed threshold',speeds.map((c,j)=>{
    const y=15+j*32
    const finite=Number.isFinite(current[j])
    const inside=current[j]<=extent
    const end=inside?X(current[j]):310
    return label([0,y+5],'c = '+c,'start')+path([[96,y],[310,y]],blue,.9,dim)+
      path([[96,y],[end,y]],ink,2.6)+
      path([[X(ticks[j]),y-9],[X(ticks[j]),y+9]],blue,2.1)+
      (inside?bead(surface.id,[end,y],5.8):path([[296,y+5],[302,y-5]],paper,4)+path([[300,y+5],[306,y-5]],ink,1.8))+
      label([394,y+5],finite?current[j].toFixed(1):"∞",'end')
  }).join('')))
}
