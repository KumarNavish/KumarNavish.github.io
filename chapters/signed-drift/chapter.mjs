import {stage,rangeInput,term,live,clamp,red,blue,ink,paper,group,path,circle,fill,
  lead,thread,camera,desk,pin,bead,horizontal,tag,hatch} from '../kit/kit.mjs'
import {drift,movements,lever,halfLength} from './model.mjs'

const yaw=14,elevation=32.5
const P=camera({origin:[220,291],scale:152,yaw,elevation})
const endSlope=Math.sin(yaw*Math.PI/180)/Math.tan(elevation*Math.PI/180)
const step=P(1,0)[0]-P(0,0)[0],rise=P(1,0)[1]-P(0,0)[1]
const angle=Math.atan2(rise,step)*180/Math.PI
const ground=desk(P,-1.18,3.07,-1.21,1.16,13,7)
const zPin=.19
const source=i=>P(i+.065,0,zPin)
const key=i=>i?'right':'left'
const offset=([x,y],dy)=>[x,y+dy]
function vector([x,y],dx,stored,r=9){
  return tag('g','transform="translate('+x+' '+y+') rotate('+angle+')"',
    horizontal([0,0],dx*Math.hypot(step,rise),r,stored,.35))
}
// Clip each plank face in world space at desk height. The part passing
// through the inset slot keeps its outline and loses its solid surface.
function slice(vertices,below){
  const out=[]
  let a=vertices.at(-1)
  for(const b of vertices){
    if((a[2]<0)!==(b[2]<0)){
      const f=a[2]/(a[2]-b[2])
      out.push(P(a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])))
    }
    if((b[2]<0)===below)out.push(P(...b))
    a=b
  }
  return out
}
const depth=.115,rim=.062
function plank(id,weights){
  const {point,contacts}=lever(weights)
  const L=halfLength
  const face=(vertices,color)=>{
    const over=slice(vertices,false),under=slice(vertices,true)
    const edge='stroke="'+blue+'" stroke-width="1.5" stroke-linejoin="round"'
    return (under.length?hatch(under,id,.76)+fill(under,'none',edge):'')+
      (over.length?fill(over,color,edge):'')
  }
  // Both halves use the same longitudinal and normal vectors.
  return contacts.map((s,i)=>{
    const end=i?L:-L
    const front=(t,h)=>point(t,-depth,h),back=(t,h)=>point(t,depth,h)
    const cap=face([front(end,rim),back(end,rim),back(end,-rim),front(end,-rim)],'#5689a4')
    const top=face([front(0,rim),front(end,rim),back(end,rim),back(0,rim)],'#d0eef3')
    const side=face([front(0,rim),front(end,rim),front(end,-rim),front(0,-rim)],'#81b6ca')
    const at=P(...front(s,0))
    const contact=circle(at,7,paper,'stroke="'+ink+'" stroke-width="2"')+circle(at,3.5,ink)
    // Only the end facing the camera is visible.
    const near=Number(weights[1]-weights[0]>endSlope)
    return group(key(i),top+side+(near===i?cap:'')+contact)
  }).join('')
}
function pivot(id){
  const tip=P(.5,-depth,.5)
  const base=[P(.32,-depth),P(.68,-depth)]
  return fill([base[0],base[1],P(.68,.14),P(.32,.14)],blue,'opacity=".24"')+
    fill([base[1],P(.68,.14),P(.5,.14,.5),tip],'#48819a')+
    fill([base[0],tip,base[1]],'#a9d5df','stroke="'+blue+'" stroke-width="2"')+
    fill([P(.422,-depth,.072),P(.5,-depth,.30),P(.578,-depth,.072)],blue)+
    circle(tip,15,ink)+circle(tip,11,'#d9f1f5')+bead(id,tip,7)
}
// A shadow anchors the beam to the desk. Stop at the slot.
function shadow(weights){
  const {point}=lever(weights)
  const ends=[point(-halfLength),point(halfLength)]
  const [a,b]=weights
  const points=ends.map(([x,,z])=>z>0?P(x+z*.085,-z*.26):P(.5-.5/(b-a),0))
  return path(points,blue,20,'opacity=".10" stroke-linecap="round"')
}
const rail=thread([P(-1,0),P(3,0)],3)
function slot([a,b]){
  const slope=b-a
  if(!slope)return ''
  // Intersect the two broad faces and both end caps with z = 0.
  const norm=Math.hypot(1,slope)
  const x=.5-.5/slope,w=rim*norm/Math.abs(slope)
  const left=Math.max(x-w,.5+.5*slope-halfLength*norm)
  const right=Math.min(x+w,.5+.5*slope+halfLength*norm)
  if(left>=right)return ''
  return fill([P(left,-.14),P(right,-.14),P(right,.14),P(left,.14)],ink)+
    path([P(left,-.14),P(right,-.14)],blue,2)
}
function examples(id,weights){
  return weights.map((w,i)=>group(key(i),
    path([P(i,0),P(i,0,w)],blue,2,'stroke-dasharray="4 4"')+
    vector(source(i),movements[i],true)+pin(P,id,i,0,9,zPin))).join('')
}
function draw(id,q,{weights,parts,shift},flight){
  const at=P(q,0),joint=P(q+parts[0],0),end=P(q+shift,0)
  // Opposing copies would hide one another. Step the return stroke
  // onto a parallel line, sharing its exact head-to-tail coordinate.
  const back=parts[0]*parts[1]<0
  const tails=[offset(at,39),offset(joint,back?59:39)]
  const guides=path([at,offset(at,89)],blue,1.4,'opacity=".68"')+
    path([offset(end,back?59:39),offset(end,89)],blue,1.4,'opacity=".68"')+
    (back?path([offset(joint,39),tails[1]],red,1.6):'')
  const copies=parts.map((v,i)=>{
    let art=vector(tails[i],v,true,8)
    if(flight>0&&flight<1){
      const start=source(i),t=flight
      const pos=start.map((a,j)=>a+(tails[i][j]-a)*t)
      art+=tag('g','opacity="'+.65*Math.sin(Math.PI*t)+'"',vector(pos,(1-t)*movements[i]+t*v,true,8))
    }
    return group(key(i),art)
  }).join('')
  return group('desk',ground+shadow(weights)+slot(weights))+group('sum',rail)+plank(id,weights)+
    group('left right',pivot(id)+lead(P(0,0,zPin),[124,116],'Examples','end',red))+
    examples(id,weights)+group('sum',guides+circle(at,18,'none','class="sk-thumb"')+bead(id,at,13))+
    copies+group('sum',vector(offset(at,89),shift,false,11)+
      lead(offset(at,89),offset(at,132),'Class','middle'))
}
export function mountChapter(section){
  const ui=stage(section,{
    slug:'signed-drift',height:456,
    description:'Slide the class bead along the thread. The plank’s height at each pin scales its movement. The red copies add to the class movement in ink.',
    controls:'<label class="sk-hidden">'+rangeInput('Class position',-1,3,.5,.02)+'</label>',
    formula:term('left',live('first'))+live('operator')+term('right',live('second'))+' = '+term('sum','1'),
    exact:[
      'For examples xᵢ with mass pᵢ, movements rᵢ and class position q, the update is q⁺ − q = ∑ᵢ ℓᵢ rᵢ.',
      'With uᵢ = xᵢ − x̄ and H = ∑ᵢ pᵢ uᵢuᵢᵀ + λI, the weights are ℓᵢ = pᵢ(1 + uᵢᵀ H⁻¹(q − x̄)).',
      'Since ∑ᵢ ℓᵢ = 1, the combination is affine. A negative weight takes it outside convex averaging.',
      'Here the examples at 0 and 1 have equal mass and λ = ¼. A larger λ flattens the plank toward an ordinary average.'
    ]
  })
  let q=.5,flight=1
  const set=x=>{q=clamp(Math.round(x*50)/50,-1,3);ui.redraw()}
  function carry(){
    flight=0
    ui.transition(380,t=>{flight=t;ui.redraw()})
  }
  const sync=ui.connect(ui.one('input'),x=>{set(x);carry()})
  ui.drag(x=>{
    const delta=x-P(q,0)[0]
    return {offset:Math.abs(delta)<42?delta:0,first:true}
  },(x,y,a)=>{
    set((x-a.offset-P(0,0)[0])/step)
    if(a.first){a.first=false;carry()}
  })
  return ui.start(()=>{
    const state=drift(q),[a,b]=state.weights
    sync(q,'Class at '+q+', moving '+(state.shift<0?'left':state.shift>0?'right':'neither way'))
    ui.write('first',a.toFixed(2).replace('-','−'))
    ui.write('operator',b<0?'−':'+')
    ui.write('second',Math.abs(b).toFixed(2))
    ui.say(state.shift<0?'Both examples move right, yet the class moves left.':
      state.shift===0?'The two pulls cancel and the class stands still.':
      a<0||b<0?'One weight has turned negative and pulls left.':
      q<0||q>1?'Beyond the examples, one weight falls toward zero.':
      'Between its examples, the class moves with them.')
    return draw(ui.id,q,state,flight)
  })
}
