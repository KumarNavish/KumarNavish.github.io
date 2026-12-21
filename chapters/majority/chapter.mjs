import {stage,term,rangeInput,range,ink,blue,group,path,lead,camera,desk,block} from '../kit/kit.mjs'
import {majority,worst,best,wrap,runs} from './model.mjs'

const P=camera({origin:[85,343],scale:6,yaw:7,elevation:27})
const Z=i=>44-16*i
const floor=desk(P,-4,104,-7,8,18,4)
const cells=range(3,i=>i)
const mid=(x,i)=>P(x,0,Z(i)+2.6)
function geometry({rows,wins,score},positions){
  let footprint='',comb=''
  for(const [start,length] of runs(wins)){
    footprint+=path([P(start,0),P(start+length,0)],ink,9)
    for(let j=start;j<start+length;j++){
      const x=j+.5
      comb+=path([P(x,0),P(x,0,49)],blue,2,'opacity=".50" shape-rendering="crispEdges"')
    }
  }
  const spans=cells.map(i=>{
    const z=Z(i)
    const frame=block(P,0,0,z,100,3.6,5.2,false,.32)
    const strip=runs(rows[i]).map(([x,len])=>block(P,x,0,z,len,3.6,5.2,true,.96)).join('')
    const grip=range(3,j=>{
      const x=wrap(positions[i]+j+3)
      return path([P(x,0,z+1.3),P(x,0,z+4)],'#fff5e4',1.6)
    }).join('')
    return group('votes','<g class="sk-row-'+i+'">'+frame+strip+grip+'</g>')
  }).join('')
  const label=lead(P(50,0),[P(50,0)[0],400],score+'% together','middle')
  return group('desk',floor)+group('total',comb)+spans+
    group('votes',lead(mid(0,1),[74,mid(0,1)[1]-24],'Voters','end',blue))+
    group('total',footprint+label)
}
export function mountChapter(section){
  const ui=stage(section,{
    slug:'majority',
    description:'Slide the three bars. Each voter is correct on sixty of a hundred cases. A pillar marks a case where at least two are correct.',
    controls:'<span class="sk-hidden">'+cells.map(i=>rangeInput('Slide voter '+(i+1),0,99,0)).join('')+
      '</span><button type="button">Show worst</button>',
    formula:term('votes','40%')+' ≤ '+term('total','majority')+' ≤ '+term('votes','90%')+'<span class="sk-meter" aria-hidden="true"></span>',
    after:'Making a majority trustworthy means moving votes. The research is the least number that must move.',
    exact:[
      'For three accuracies aᵢ with sum S, the probability that at least two are correct ranges from max(0, (S−1)/2, S−minᵢ aᵢ−1) to min(1, S/2, S−maxᵢ aᵢ). Every value between is attainable by coupling.',
      'Here each bar covers 60 of 100 cases. The third band splits so both extremes are reachable while every voter keeps exactly the same accuracy.',
      'The price is the minimum mean total variation moved per case, summed over voters, over replacement vote laws and their couplings such that the strict majority meets both a coverage target and a selective-risk target.',
      'A compact linear programme computes this price exactly.'
    ]
  })
  const positions=[0,26,7]
  let aim=worst
  const snap=ui.one('button')
  const sync=ui.all('input').map((el,i)=>{
    ui.on(el,'focus',()=>ui.root.dataset.row=i)
    ui.on(el,'blur',()=>delete ui.root.dataset.row)
    return ui.connect(el,v=>{positions[i]=v;ui.redraw()})
  })
  ui.drag((x,y)=>{
    const j=(x-P(0,0)[0])/(P(1,0)[0]-P(0,0)[0])
    const i=cells.reduce((a,b)=>Math.abs(mid(j,b)[1]-y)<Math.abs(mid(j,a)[1]-y)?b:a)
    return {i,x,initial:positions[i]}
  },(x,y,a)=>{
    positions[a.i]=wrap(a.initial+(x-a.x)/(P(1,0)[0]-P(0,0)[0]))
    ui.redraw()
  })
  ui.on(snap,'click',()=>{
    const start=positions.slice(),target=aim
    const offsets=target.map((x,i)=>wrap(x-start[i]+50)-50)
    ui.transition(840,t=>{
      offsets.forEach((dx,i)=>positions[i]=wrap(start[i]+dx*t))
      ui.redraw()
    })
  })
  return ui.start(()=>{
    const result=majority(positions),n=result.score
    positions.forEach((x,i)=>sync[i](x,'Offset '+x+', majority correct on '+n+' percent'))
    if(n===40)aim=best
    if(n===90)aim=worst
    snap.textContent=aim===worst?'Show worst':'Show best'
    ui.one('.sk-meter').style.setProperty('--share',2*(n-40)+'%')
    ui.say(n===40?'Each gets 60% right, but every mistake is shared.':
      n===90?'Each gets 60% right, and two cover almost every case.':
      'Each gets 60% right, yet shared mistakes change the majority.')
    return geometry(result,positions)
  })
}
