import {stage,term,live,rangeInput,toggle,clamp,range,path,group,circle,lead,label,fill,
  paper,ink,blue,red,camera,desk,thread,pin,block} from '../kit/kit.mjs'
import {minT,maxT,bounds,allocation,kept,d} from './model.mjs'

const X=t=>62+606*(t-minT)/(maxT-minT),Y=p=>230-288*p
const pct=x=>(x*100).toFixed(1)+'%'
const P=camera({origin:[81,405],scale:30,yaw:12,elevation:24})
const pins=camera({origin:[0,0],elevation:24})
const curves=[]
function fan(second){
  if(curves[+second])return curves[+second]
  // Even sampling includes both anchors exactly.
  const samples=range(161,i=>minT+i/50)
  const line=k=>samples.map(t=>[X(t),Y(bounds(t,second)[k])])
  const low=line('low'),high=line('high')
  const anchors=second?[1,2]:[2]
  const art=group('mass',fill(low.concat(high.slice().reverse()),'#89c6db','opacity=".55"'))+
    group('low',thread(low,3.8))+group('high',thread(high,3.8))+
    group('mass',anchors.map(t=>{
      const x=X(t),y=Y(bounds(t,second).low)
      return pin(pins,'PAINT',x,-y/Math.sin(24*Math.PI/180),7.5,10)+
        lead([x,y-14],[x-30,y-51],t===2?'Stored':'Second','middle',red)
    }).join(''))
  return curves[+second]=art
}
function scene(id,T,second,b){
  const x=X(T),lo=Y(b.low),hi=Y(b.high)
  const knob=y=>circle([x,y],5,paper,'stroke="'+ink+'" stroke-width="2.5"')
  const tail=allocation(T,second)
  const bars=(values,start,stored)=>values.map((p,i)=>block(P,start+i,0,0,stored?.9:.97,1.36,p*13,stored,stored?.97:.72)).join('')
  const origin=3.9
  return fan(second).replaceAll('PAINT',id)+
    group('mass',path([[62,245],[668,245]],blue,1.35)+
      label([62,271],'Colder','start',blue)+label([365,271],'Temperature','middle',blue)+label([668,271],'Hotter','end',blue)+
      path([[x,hi],[x,245]],blue,1.35,'stroke-dasharray="4 4"')+
      path([[x,hi],[x,lo]],ink,3)+circle([x,245],11,paper)+circle([x,245],8,ink,'class="sk-thumb"'))+
    (lo-hi>.1?group('low',knob(lo))+group('high',knob(hi)):'')+
    group('desk',desk(P,-.35,19.4,-.55,2,18,2))+
    group('head',bars(kept,0,true)+lead(P(.4,0,kept[0]*13),[37,345],'Kept','middle',red))+
    group('mass low high',bars(tail,origin,false)+
      lead(P(origin+2,0,tail[2]*13),[408,304],'Same remainder','middle',blue))
}
export function mountChapter(section){
  const ui=stage(section,{
    slug:'sparse-cache',height:437,
    description:'Drag across the threads to change temperature. The blue bars rearrange the same stored remainder. The two threads enclose its possible mass at the new temperature.',
    controls:'<label class="sk-hidden">'+rangeInput('Temperature',minT,maxT,2,.01)+'</label>'+toggle('Store a second number'),
    formula:term('low',live('low'))+' ≤ '+term('mass','remainder')+' ≤ '+term('high',live('high')),
    exact:[
      'At stored temperature 2, the d omitted probabilities sum to m and each is bounded by the smallest kept value h. At temperature T, set a = 2/T. The remaining mass is Φₐ/(Sₐ + Φₐ), where Sₐ and Φₐ sum the a-th powers of kept and omitted entries.',
      'The sharp extremes of Φₐ are d<sup>1−a</sup>m<sup>a</sup> and b h<sup>a</sup> + (m − b h)<sup>a</sup> with b = ⌊m/h⌋. The even spread is lower for a ≥ 1 and upper for a ≤ 1.',
      'A second mass r at temperature 1 fixes Φ₂ = r S₂/(1−r). Intersecting both single-moment bounds with the two-moment bounds gives a sound enclosure, exact at both stored temperatures and potentially loose elsewhere.',
      'The translucent bars show one possible allocation at the stored temperature. Every allocation shown preserves each stored mass.'
    ]
  })
  let T=2,second=false
  function set(t){
    T=clamp(Math.round(t*100)/100,minT,maxT)
    ui.redraw()
  }
  const sync=ui.connect(ui.one('input'),set)
  ui.drag(x=>({offset:Math.abs(x-X(T))<22?x-X(T):0}),(x,y,a)=>{
    const t=minT+(x-a.offset-62)*(maxT-minT)/606
    set(Math.abs(t-2)<.055?2:second&&Math.abs(t-1)<.055?1:t)
  })
  const button=ui.one('button')
  ui.on(button,'click',()=>{
    second=!second;button.setAttribute('aria-checked',String(second));ui.redraw()
  })
  return ui.start(()=>{
    const b=bounds(T,second)
    sync(T,'Temperature '+T+', remainder from '+pct(b.low)+' to '+pct(b.high))
    ui.write('low',pct(b.low));ui.write('high',pct(b.high))
    ui.say(second?'Two numbers pin the answer at two temperatures.':
      T===2?'At its original temperature, one number is enough.':
      'Change the temperature and one answer becomes a range.')
    return scene(ui.id,T,second,b)
  })
}
