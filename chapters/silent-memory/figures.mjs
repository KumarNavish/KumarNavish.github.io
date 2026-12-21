import {red,blue,cool,paper,group,path,fill,circle,lead,hatch,camera,desk,thread,pin,arrow} from '../kit/kit.mjs'
import {boundary,stored} from './model.mjs'
const stitch='stroke-dasharray="4 5"'
const dot=(p,r,stroke,sw=2)=>circle(p,r,paper,'stroke="'+stroke+'" stroke-width="'+sw+'"')
export function features(id,f,lost){
  const M=camera({origin:[365,219],scale:196,yaw:18,elevation:40})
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
  const oldLabel=lead(anchor,[46,72],f.view?'Fresh':'Stored','start',red)
  const threadLabel=lead(B(-1),[B(-1)[0]+12,B(-1)[1]+44],'Boundary','middle')
  return group('geometry',plane)+group('probe',loss+points+
    lead(pt(f.probe.points.at(-1)),[268,35],lost+' of 11 forgotten','middle',blue))+
    group('new',newClass+lead(pt(f.incoming.points.at(-1)),[607,36],'New class','middle',cool))+
    group('boundary',thread([B(-1),B(1)],5.6)+threadLabel)+
    group('pull',arrows)+group('loss',pins+oldLabel)
}
