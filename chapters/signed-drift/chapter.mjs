import {stage,rangeInput,term,live,clamp,red,blue,paper,group,path,circle,
  lead,thread,camera,desk,pin,bead,horizontal} from '../kit/kit.mjs'
import {drift,movements} from './model.mjs'

const X=q=>286+128*q
const pivot=184
const P=camera({origin:[X(0),pivot],scale:128,elevation:34})
const ground=desk(P,-1.92,3.2,-2.19,.48,12,5)
const dot=at=>circle(at,5,paper,'stroke="'+blue+'" stroke-width="2.4"')
function draw(id,q,{weights,parts,shift}){
  const ends=weights.map((v,i)=>[X(i),pivot-82*v])
  let art=group('desk',ground+path([[55,pivot],[686,pivot]],blue,1.5,'stroke-dasharray="4 5"')+
    lead([X(0),pivot],[67,pivot-14],'Zero weight','start',blue))
  // A pale spindle behind the dark movement vectors. Its fulcrum
  // stays exactly half a weight above the zero line.
  const rod=ends.map(([x,y])=>[x,y-4])
  art+=group('left right',path(ends,'#78abbe',10)+path(rod,'#bde0e8',2.5)+
    path([[X(.5),pivot],[X(.5),pivot-41]],blue,2)+dot([X(.5),pivot-41]))
  for(let j=0;j<2;j++){
    const x=X(j),pt=ends[j]
    const move=movements[j]*128
    art+=group(j?'right':'left',
      path([[x,pivot],[x,pt[1]]],blue,2.4)+
      path([[x,pivot],[x,285]],blue,1,'stroke-dasharray="3 5" opacity=".65"')+
      horizontal(pt,128*parts[j],8)+dot(pt)+
      horizontal([x+7,284],move,8,true)+pin(P,id,j,-1.58,8,.123))
  }
  const end=ends[1],labelY=Math.max(28,end[1]-23)
  const at=[X(q),359]
  return art+group('left right',
    lead([end[0]+128*parts[1],end[1]],[596,labelY],'Weighted moves','middle',blue)+
    lead([X(0),284],[60,275],'Examples','start',red))+
    group('sum',thread([[X(-1),359],[X(3),359]],3.1)+
    circle(at,17,'none','class="sk-thumb"')+
    path([[X(0),345],[X(0),368]],blue,1.4)+path([[X(1),345],[X(1),368]],blue,1.4)+
    horizontal(at,128*shift,12)+bead(id,at,11)+
    lead(at,[at[0],402],'Class','middle'))
}
export function mountChapter(section){
  const ui=stage(section,{
    slug:'signed-drift',
    description:'Slide the class bead along the thread. The height of each rod end weights the movement below it.',
    controls:'<label class="sk-hidden">'+rangeInput('Class position',-1,3,.5,.02)+'</label>',
    formula:term('left',live('first'))+live('operator')+term('right',live('second'))+' = '+term('sum','1'),
    exact:[
      'For examples xᵢ with mass pᵢ, movements rᵢ and class position q, the update is q⁺ − q = ∑ᵢ ℓᵢ rᵢ.',
      'With uᵢ = xᵢ − x̄ and H = ∑ᵢ pᵢ uᵢuᵢᵀ + λI, the weights are ℓᵢ = pᵢ(1 + uᵢᵀ H⁻¹(q − x̄)).',
      'Since ∑ᵢ ℓᵢ = 1, the combination is affine. A negative weight takes it outside convex averaging.',
      'Here the examples at 0 and 1 have equal mass and λ = ¼. A larger λ flattens the rod toward an ordinary average.'
    ]
  })
  let q=.5
  const set=x=>{q=clamp(Math.round(x*50)/50,-1,3);ui.redraw()}
  const sync=ui.connect(ui.one('input'),set)
  ui.drag((x,y)=>({offset:Math.abs(x-X(q))<42&&y>310?x-X(q):0}),(x,y,a)=>set((x-a.offset-X(0))/128))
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
    return draw(ui.id,q,state)
  })
}
