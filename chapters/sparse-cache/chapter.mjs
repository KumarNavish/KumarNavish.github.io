import {stage,term,live,rangeInput,toggle,clamp,range,path,group,circle,lead,label,fill,
  paper,ink,blue,red,camera,desk,pin,block,tag} from '../kit/kit.mjs'
import {minT,maxT,bounds,rows,kept} from './model.mjs'

const X=t=>56+592*(t-minT)/(maxT-minT),Y=p=>202-270*p
const pct=x=>(x*100).toFixed(1)+'%'
const P=camera({origin:[76,454],scale:27.8,yaw:10,elevation:26})
const pins=camera({origin:[0,0],elevation:24})
const floor=desk(P,-.5,21.6,-.35,9,22,4)
const lane=(pts,packed,width)=>path(pts,packed?ink:blue,width,
  'stroke-linejoin="round" stroke-linecap="round"'+(packed?' stroke-dasharray="8 8"':''))
const cache=[]
function fan(second){
  if(cache[+second])return cache[+second]
  const samples=range(161,i=>minT+i/50)
  const line=k=>samples.map(t=>[X(t),Y(bounds(t,second)[k])])
  const low=line('low'),high=line('high')
  let art=group('mass',fill(low.concat(high.slice().reverse()),'#89c6db','opacity=".48"'))
  if(second){
    art+=group('low',path(low,ink,3.6))+group('high',path(high,ink,3.6))
  }else{
    // Keep the thread's material through the crossing. Split at the
    // shared sample so the lower and upper formula terms still work.
    const cut=samples.indexOf(2)
    art+=group('low',lane(low.slice(0,cut+1),false,4.5)+lane(low.slice(cut),true,4.5))+
      group('high',lane(high.slice(0,cut+1),true,4.5)+lane(high.slice(cut),false,4.5))
  }
  return cache[+second]=art
}
function anchor(id,t){
  const x=X(t),y=Y(bounds(t,true).low)
  return pin(pins,id,x,-y/Math.sin(24*Math.PI/180),8,11)+
    lead([x,y-14],[x-22,y-46],t===2?'Stored':'Second','middle',red)
}
const bars=(values,x,y,stored=false)=>values.map((p,i)=>
  block(P,x+i,y,0,.97,1.6,p*16,stored,stored?.96:.8)).join('')
const head=bars(kept,0,0,true)+lead(P(.5,0,kept[0]*16),[87,293],'Kept','middle',red)
const last=bounds(maxT,false)
// Luminance mapped onto a ramp from the cool hue (dark) to the desk's pale cool (light).
const ghost='.134 .452 .046 0 .224 .094 .317 .032 0 .471 .083 .278 .028 0 .537 0 0 0 1 0'
function row(values,packed,second){
  const y=packed?7:1,x=6,count=values.filter(v=>v>0).length
  const h=values[0]*16
  const a=P(x,y,h),b=P(x+count-.03,y,h)
  let art=bars(values,x,y)
  // Equal bases. Each of the three stacks has five strata, so at the
  // original temperature the same fifteen pieces are visible in both.
  if(packed)for(let i=1;i<5;i++){
    art+=path([P(x,y,h*i/5),P(x+count-.03,y,h*i/5)],blue,1.1,'opacity=".72"')
  }
  art+=lane([a,b],packed,3.4)
  if(!second){
    const side=packed?676:707,end=Y(packed?last.low:last.high)
    art+=lane([b,[side,b[1]],[side,end],[X(maxT),end]],packed,2.5)
  }
  art+=label([packed?382:465,b[1]-12],packed?'Packed':'Even','middle',packed?ink:blue,'class="sk-halo"')
  return art
}
function scene(id,T,second,b){
  const x=X(T),lo=Y(b.low),hi=Y(b.high)
  const shape=rows(T),packed=row(shape.packed,true,second),even=row(shape.even,false,second)
  // Ruled out: both rows fade toward the pale cool of the desk, never to grey.
  const glass=second?'<filter id="'+id+'-ghost" color-interpolation-filters="sRGB"><feColorMatrix values="'+ghost+'"/></filter>'+
    tag('g','opacity=".5" filter="url(#'+id+'-ghost)"',packed+even):
    group(T<2?'mass high':'mass low',packed)+group(T<2?'mass low':'mass high',even)
  const knob=y=>circle([x,y],5.5,paper,'stroke="'+ink+'" stroke-width="2.6"')
  return group('desk',floor)+group('head',head)+glass+fan(second)+
    group('mass',path([[56,222],[648,222]],blue,1.4)+
      label([56,254],'Colder','start',blue)+label([352,254],'Temperature','middle',blue)+label([648,254],'Hotter','end',blue)+
      path([[x,lo],[x,222]],blue,1.6,'stroke-dasharray="4 4"')+
      path([[x,lo],[x,hi]],blue,10)+circle([x,222],11,paper)+circle([x,222],8,ink,'class="sk-thumb"'))+
    (lo-hi>.1?group('low',knob(lo))+group('high',knob(hi)):'')+
    group('mass',anchor(id,2)+(second?anchor(id,1):''))
}
export function mountChapter(section){
  const ui=stage(section,{
    slug:'sparse-cache',height:474,
    description:'Drag across the threads to change temperature. The same total starts even or packed. Follow each row to its thread. Storing a second number rules out both shapes and narrows the band.',
    controls:'<label class="sk-hidden">'+rangeInput('Temperature',minT,maxT,2,.01)+'</label>'+toggle('Store a second number'),
    formula:term('low',live('low'))+' ≤ '+term('mass','remainder')+' ≤ '+term('high',live('high')),
    exact:[
      'At stored temperature 2, the d omitted probabilities sum to m and each is bounded by the smallest kept value h. At temperature T, set a = 2/T. The remaining mass is Φₐ/(Sₐ + Φₐ), where Sₐ and Φₐ sum the a-th powers of kept and omitted entries.',
      'The sharp extremes of Φₐ are d<sup>1−a</sup>m<sup>a</sup> and b h<sup>a</sup> + (m − b h)<sup>a</sup> with b = ⌊m/h⌋. The even spread is lower for a ≥ 1 and upper for a ≤ 1.',
      'A second mass r at temperature 1 fixes Φ₂ = r S₂/(1−r). Intersecting both single-moment bounds with the two-moment bounds gives a sound enclosure, exact at both stored temperatures and potentially loose elsewhere.',
      'The kept bars show the stored values. Each blue row is tempered with its own normalization. Neither ghost row matches the second mass, so neither sets the new bounds.'
    ]
  })
  let T=2,second=false
  function set(t){
    T=clamp(Math.round(t*100)/100,minT,maxT)
    ui.redraw()
  }
  const sync=ui.connect(ui.one('input'),set)
  ui.drag(x=>({offset:Math.abs(x-X(T))<22?x-X(T):0}),(x,y,a)=>{
    const t=minT+(x-a.offset-X(minT))*(maxT-minT)/(X(maxT)-X(minT))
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
    ui.say(second?'A second number pins the answer a second time.':
      T===2?'At its original temperature, one number is enough.':
      'Change the temperature and one answer becomes a range.')
    return scene(ui.id,T,second,b)
  })
}
