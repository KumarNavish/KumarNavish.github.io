// A shared orthographic drafting camera. +z is up, the desk is z = 0.
// All paths below are projected from model space, including disk sections
// of shafts and cones. The SVG keeps annotations sharp at any zoom.
export const ink='#17182c',red='#e0452b',blue='#235977',cool='#397889',paper='#f3eee4'
export const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i,n===1?0:i/(n-1)))
export const fix=x=>Math.round(100*x)/100
const pair=([x,y])=>fix(x)+','+fix(y)
export const tag=(k,a,c='')=>'<'+k+' '+a+'>'+c+'</'+k+'>'
export const group=(name,html,extra='')=>tag('g','data-part="'+name+'" '+extra,html)
export const path=(pts,stroke=ink,width=1,opt='')=>'<path d="M'+pts.map(pair).join('L')+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" '+opt+'/>'
export const fill=(pts,color,opt='')=>'<path d="M'+pts.map(pair).join('L')+'Z" fill="'+color+'" '+opt+'/>'
export const circle=([x,y],r,color,attrs='')=>'<circle cx="'+fix(x)+'" cy="'+fix(y)+'" r="'+fix(r)+'" fill="'+color+'" '+attrs+'/>'
// Label text in a darker shade of the accent and the cool hue, so it reads at AA; marks keep the accent.
const lettering={[red]:'#b8361f',[cool]:'#2f6b7c'}
export const label=([x,y],txt,anchor='middle',color=ink,attrs='')=>tag('text','x="'+fix(x)+'" y="'+fix(y)+'" text-anchor="'+anchor+'" fill="'+(lettering[color]||color)+'" '+attrs,txt)
export const lead=(to,at,txt,anchor='middle',color=ink)=>path([to,[at[0],at[1]+(at[1]>to[1]?-14:5)]],color,.9,'opacity=".66"')+label(at,txt,anchor,color,'class="sk-halo"')
export const hatch=(pts,id,opacity=1)=>fill(pts,'url(#'+id+'-hatch)','opacity="'+opacity+'"')
export function camera({origin:[x,y],scale=1,yaw=0,elevation=34}){
  const a=yaw*Math.PI/180,b=elevation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),k=Math.sin(b),l=Math.cos(b)
  const map=(u,v,z=0)=>[x+scale*(u*c-v*s),y-scale*((u*s+v*c)*k+z*l)]
  map.disc=(u,v,z,r)=>range(53,(_,q)=>map(u+r*Math.cos(2*Math.PI*q),v+r*Math.sin(2*Math.PI*q),z))
  map.scale=scale;map.up=scale*l
  return map
}
export function defs(id){
  return `<defs>
  <pattern id="${id}-hatch" width="4.2" height="4.2" patternUnits="userSpaceOnUse" patternTransform="rotate(29)"><path d="M0 0V4.2" stroke="${blue}" stroke-width="1.6"/></pattern>
  <radialGradient id="${id}-glass" cx=".27" cy=".2" r=".87"><stop stop-color="#fff2ce"/><stop offset=".19" stop-color="#fa7552"/><stop offset=".6" stop-color="#e0452b"/><stop offset="1" stop-color="#952410"/></radialGradient>
  <radialGradient id="${id}-bead" cx=".32" cy=".24" r=".83"><stop stop-color="#b6dcf1"/><stop offset=".31" stop-color="#36416e"/><stop offset="1" stop-color="#10132c"/></radialGradient>
  <linearGradient id="${id}-metal"><stop stop-color="#8b2415"/><stop offset=".34" stop-color="#fd8657"/><stop offset=".56" stop-color="#e0452b"/><stop offset="1" stop-color="#9e2719"/></linearGradient>
  </defs>`
}
export function desk(P,x0,x1,y0,y1,n=10,m=10){
  const x=q=>x0+q*(x1-x0),y=q=>y0+q*(y1-y0)
  const grid=range(n+1,(_,q)=>path([P(x(q),y0),P(x(q),y1)],cool,.7)).join('')+
    range(m+1,(_,q)=>path([P(x0,y(q)),P(x1,y(q))],cool,.7)).join('')
  return fill([P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1)],'#dae9ec','opacity=".25"')+
    tag('g','opacity=".3"',grid)+path([P(x0,y1),P(x0,y0),P(x1,y0)],blue,1.1,'opacity=".65"')
}
export function thread(pts,w=4){
  return tag('g','stroke-linecap="round" stroke-linejoin="round"',
    path(pts.map(([x,y])=>[x+1.3,y+2.4]),'#524080',w*1.15,'opacity=".17"')+path(pts,ink,w)+
    path(pts.map(([x,y])=>[x-.4,y-.58]),'#808bc4',w*.26,'stroke-dasharray="1.3 3.25" opacity=".8"'))
}
export function pin(P,id,x,y,r=5,height=.056){
  const a=P(x,y),b=P(x,y,height)
  return fill(P.disc(x+.008,y-.012,0,1.2*r/P.scale),'#863120','opacity=".19"')+
    path([a,b],red,r*.46)+circle(b,r,'url(#'+id+'-glass)')+circle([b[0]-r*.25,b[1]-r*.42],.2*r,'#fff4da')
}
// A vertical cylinder and cone. Their total height in world space is the
// residual norm. The cone shrinks uniformly below one head length.
export function arrow(P,id,x,y,z,length,r=4.3){
  if(!(length>0))return ''
  const U=P.up,H=length*U,R=Math.min(r,H*.19)
  const [a,b]=P(x,y,z),mid=b-H+Math.min(2.6*R,.58*H)
  const skin='url(#'+id+'-metal)'
  return fill([[a-.49*R,b],[a-.49*R,mid],[a+.49*R,mid],[a+.49*R,b]],skin)+
    fill(P.disc(x,y,z+length-(mid-b+H)/U,1.23*R/P.scale),'#952410')+
    fill([[a-1.23*R,mid],[a,b-H],[a+1.23*R,mid]],skin)
}
export function bead(id,p,r=8){
  return circle(p,r+1.8,paper)+circle(p,r,'url(#'+id+'-bead)')+circle([p[0]-r*.26,p[1]-r*.34],r*.18,'#f5fbff')
}
export function flat({x0,x1,y0,y1,w=390,h=216,left=43,right=16,top=12,bottom=44}){
  const X=x=>left+(w-left-right)*(x-x0)/(x1-x0),Y=y=>h-bottom-(y-y0)/(y1-y0)*(h-bottom-top)
  const point=(x,y)=>[X(x),Y(y)]
  function axes(xt,yt,title,format=String){
    return yt.map(y=>path([point(x0,y),point(x1,y)],ink,y===0?1.15:.8,'opacity="'+(y===0?.48:.16)+'"')+
      label([left-9,Y(y)+4],format(y),'end',blue)).join('')+
      xt.map(x=>label([X(x),h-bottom+18],format(x),'middle',blue)).join('')+
      label([(X(x0)+X(x1))*.5,h-2],title)
  }
  return {X,Y,point,axes}
}

// A vector parallel to the desk's horizontal axis (zero yaw). The head
// tapers as the vector approaches zero, with no minimum visible length.
export function horizontal([x,y],length,r=7,stored=false,maxRadiusRatio=.23){
  if(Math.abs(length)<.01)return ''
  const c=stored?red:ink,bright=stored?'#ffa57c':'#8394d3'
  const dir=Math.sign(length),radius=Math.min(r,Math.abs(length)*maxRadiusRatio)
  const end=x+length,neck=end-dir*radius*2.1
  return path([[x,y],[neck,y]],c,radius)+
    path([[x,y-radius*.24],[neck,y-radius*.24]],bright,radius*.22)+
    fill([[neck,y-radius],[end,y],[neck,y+radius]],c)+
    fill([[neck,y-radius],[end,y],[neck,y-radius*.11]],bright,'opacity=".67"')+
    tag('ellipse','cx="'+neck+'" cy="'+y+'" rx="'+radius*.19+'" ry="'+radius+'" fill="'+c+'"')
}

// Three visible faces of an orthographic glass block, for a camera
// with positive yaw looking across the front edge of the desk.
export function block(P,x,y,z,w,d,h,stored=false,opacity=.8){
  if(w<=0||h<=0)return ''
  const a=P(x,y,z),b=P(x+w,y,z)
  const c=P(x,y,z+h),e=P(x+w,y,z+h)
  const f=P(x,y+d,z+h),g=P(x+w,y+d,z+h)
  const colors=stored?['#b73324',red,'#ff9b78']:['#417c97','#87bed1','#d9f1f5']
  const rim=stored?'#a43424':blue
  const face=(pts,i)=>fill(pts,colors[i],'stroke="'+rim+'" stroke-width=".8" stroke-linejoin="round"')
  return tag('g','opacity="'+opacity+'"',face([a,P(x,y+d,z),f,c],0)+face([a,b,e,c],1)+
    face([c,e,g,f],2)+path([c,e],'#fff6df',1.4,'opacity=".83"'))
}
