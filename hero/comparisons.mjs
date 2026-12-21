import {
  weights,displacements,predictedMove,ownWeight,noise,peak,
  storageT,topShares,mass,packedSize,capacity,tailFraction,tailCount,
  remainder,oneNumberBand,twoNumberBand,ballots,majorityRow,charted
} from './figure-models.mjs'
import {
  clamp,fixed,curve,line,dot,text,label,arrow,hatch,coordinates,moveHandle
} from './marks.mjs'

const signedText=(v,n=2)=>fixed(v,Math.abs(v)>0&&Math.abs(v)<.005?3:n).replace('-','−')
const rect=(x,y,w,h,fill,style='')=>'<rect class="'+style+'" x="'+x+'" y="'+y+
  '" width="'+w+'" height="'+h+'" fill="'+fill+'"/>'
function slider(ui,name,min,max,step,value,change){
  const row=document.createElement('label')
  row.className='ha-strength'
  const caption=document.createElement('span'),input=document.createElement('input')
  caption.textContent=name
  input.type='range'
  input.setAttribute('aria-label',name)
  Object.assign(input,{min,max,step,value})
  row.append(caption,input,document.createElement('span'))
  ui.tools.append(row)
  ui.on(input,'input',()=>change(input.valueAsNumber))
  return {input,set(value,display){
    input.value=value
    row.lastElementChild.textContent=display
    input.setAttribute('aria-valuetext',display)
  }}
}

// The query, the count and the temperature share one horizontal keyboard control.
function marker(ui,name,min,max,step,start,accept=()=>true){
  const handle=ui.control(name,min,max)
  let left,right,value=start
  function change(v){
    value=clamp(Math.round(v/step)*step,min,max)
    value=Number(value.toFixed(2))
    ui.draw()
  }
  ui.on(handle,'keydown',e=>{
    const d=e.shiftKey&&step<1 ? .1 : step
    const next={ArrowLeft:value-d,ArrowDown:value-d,ArrowRight:value+d,ArrowUp:value+d,Home:min,End:max}[e.key]
    if(next==null)return
    e.preventDefault()
    change(next)
  })
  ui.drag(handle,([x,y])=>{
    if(accept(y))change(coordinates(left,right,min,max)(x))
  })
  return {
    get value(){return value},
    place(x,y,description){
      left=x(min)
      right=x(max)
      moveHandle(handle,x(value),y,value,description)
    }
  }
}

export function signed(ui){
  const query=marker(ui,'Query position',-1,3,.01,2)
  const control=slider(ui,'Penalty λ',0,1,.01,.25,ui.draw)
  function render(w,small){
    const q=query.value,lambda=control.input.valueAsNumber
    const pair=weights(q,lambda),move=predictedMove(q,lambda)
    const left=small?26:48,x=coordinates(-1,3,left,w-left)
    const unit=small?156:190,scale=small?44:53
    const base=unit*1.3+58,X=x(q),Y=base-unit*move
    const id=ui.id+'-bars'
    const read='weights '+pair.map(n=>signedText(n)).join(' and ')+' · sum '+Number(fixed(pair[0]+pair[1],12))
    control.set(lambda,fixed(lambda,2))
    query.place(x,base,'Query '+q+', prediction '+signedText(move,3)+', '+read)
    let ink=hatch(id)+line(left,base,w-left,base,'axis')
    for(const n of [-1,0,1,2,3]){
      const dy=move<0&&Math.abs(X-x(n))<15?42:24
      ink+=line(x(n),base,x(n),base+5)+text(x(n),base+dy,signedText(n,0))
    }
    const width=small?13:19
    // Keep both weight captions clear of the whole sweep of the query.
    pair.forEach((weight,i)=>{
      const side=i?1:-1,bx=x(i)+side*(small?20:29),by=base-weight*scale
      const tx=bx+side*(small?13:22)
      ink+=rect(bx-width/2,Math.min(base,by),width,Math.abs(base-by),'url(#'+id+')','bar')
      ink+=line(bx-width/2,by,bx+width/2,by,'section')
      const ty=base+Math.max(52,by-base+34)
      ink+=line(bx,Math.max(base,by)+4,tx,ty-18,'hair')
      ink+=text(tx,ty,'Weight')+label(tx,ty+21,signedText(weight))
    })
    const near=Math.abs(X-x(0))<10||Math.abs(X-x(1))<10
    const tx=clamp(X,58,w-58)
    const ty=Math.min(Y-13,base-unit*.65-40)
    ink+=line(tx,ty+6,X,Math.min(Y,base)-5,'guide')
    ink+=text(tx,ty-21,'At q = '+signedText(q))+label(tx,ty,signedText(move,3))
    // Compare displacements on a single scale, including predictions below zero.
    for(const [i,r] of displacements.entries()){
      const y=base-unit*r
      ink+=arrow([x(i),base],[x(i),y],'kept')+dot(x(i),base,4,'kept bead')
      const close=Math.abs(x(i)-X)<26
      const tall=pair[i]*scale>unit*r
      const adjust=(i?-1:1)*(close?28:tall?14:0)
      ink+=label(x(i)+adjust,y-11,fixed(r,2),'kept knock')
    }
    ink+=arrow([X,base],[X,Y],near?'shared':'')
    ink+=dot(X,base,10,'ring')+dot(X,base,Math.abs(move)*unit<23?2.5:6,'bead')
    ui.show(base+2*scale+63,ink,read)
  }
  return {render}
}

export function trust(ui){
  const count=marker(ui,'Class arrows',1,30,1,8)
  function render(w,small){
    const h=count.value
    const left=small?46:61,right=w-24,x=coordinates(1,30,left,right)
    const top=49,size=small?124:150,second=top+size+84,bottom=second+size
    const y=coordinates(0,1,top+size,top),z=coordinates(0,noise(peak),bottom,second)
    const a=ownWeight(h),b=noise(h)
    const read='h = '+h+' · direct weight '+fixed(a)+' · noise '+fixed(b)
    count.place(x,bottom,read)
    let ink=line(x(h),top-4,x(h),top+size,'guide')+line(x(h),second,x(h),bottom,'guide')
    function plot(start,Y,values,fn,style){
      let s=line(left,start,left,Y(0),'axis')+line(left,Y(0),right,Y(0),'axis')
      for(const n of values)s+=line(left-4,Y(n),left,Y(n))+text(left-9,Y(n)+5,n,'','end')
      const p=Array.from({length:30},(_,i)=>[x(i+1),Y(fn(i+1))])
      s+=curve(p,style+' section')
      for(const pt of p)s+=dot(...pt,small?2.5:3,style+' solid')
      return s
    }
    ink+=plot(top,y,[0,.5,1],ownWeight,'kept')+plot(second,z,[0,.05,.125],noise,'')
    ink+=label(left,top-22,'Direct weight','kept','start')
    ink+=label(right,second-25,'Noise','','end')
    const high=z(noise(peak))
    ink+=dot(x(peak),high,7,'ring')+line(x(peak)+5,high-6,x(peak)+20,high-24,'hair')
    ink+=text(x(peak)+24,high-21,'Peak at 2 · ⅛','knock','start')
    for(const n of [1,5,10,15,20,25,30]){
      ink+=line(x(n),bottom,x(n),bottom+5)+text(x(n),bottom+24,n)
    }
    ink+=dot(x(h),y(a),5.6,'kept bead')+dot(x(h),z(b),5.6,'bead')
    ink+=curve([[x(h),bottom-1],[x(h)-7,bottom+10],[x(h)+7,bottom+10]],'solid')
    ink+=label((left+right)/2,bottom+57,'Class’s own arrows, h')
    ui.show(bottom+68,ink,read)
  }
  return {render}
}

const integer=k=>k.toLocaleString('en-US')
const decimal=x=>x<.001?x.toPrecision(3):fixed(x)
function limits(lo,hi){
  if(lo===hi)return 'exactly '+Number(lo.toPrecision(5))
  if(decimal(lo)!==decimal(hi))return decimal(lo)+' to '+decimal(hi)
  for(let n=4;n<=7;n++){
    if(fixed(lo,n)!==fixed(hi,n))return fixed(lo,n)+' to '+fixed(hi,n)
  }
  return decimal(lo)+' (width '+(hi-lo).toPrecision(2)+')'
}
function strip(w,k){
  const left=4,width=w-8,y=37,h=19,start=left+width*(1-mass)
  let ink=text(left,y-11,'Kept at T = '+storageT,'kept','start')+
    text(w-left,y-11,integer(k)+' hidden','new','end')
  let at=left
  for(const p of topShares){
    ink+=rect(at,y,width*p,h,'currentColor','kept')
    at+=width*p
  }
  const pitch=width*mass/k
  ink+=rect(start,y,width*mass,h,'currentColor','new')
  // At subpixel pitch the contiguous slivers cover the entire tail.
  // Never show a smaller invented count in place of k.
  if(pitch*devicePixelRatio>=1){
    ink+='<g style="--cut:'+Math.min(.8,pitch*.33)+'px">'
    for(let i=1;i<k;i++)ink+=line(start+pitch*i,y,start+pitch*i,y+h,'seam')
    ink+='</g>'
  }
  at=left
  for(const p of topShares){
    at+=width*p
    ink+=line(at,y,at,y+h,'split')
  }
  return ink
}

export function band(ui){
  let k=16,amount=0,second=false
  const markerT=marker(ui,'Reading temperature',.8,storageT,.01,1.2,y=>y>77)
  const select=n=>{
    k=clamp(n,packedSize,capacity)
    ui.draw()
  }
  const range=slider(ui,'Hidden words, k',0,1,'any',tailFraction(k),v=>select(tailCount(v)))
  ui.on(range.input,'keydown',e=>{
    const step=e.shiftKey?10:1
    const target={ArrowLeft:k-step,ArrowDown:k-step,ArrowRight:k+step,ArrowUp:k+step,
      PageDown:Math.floor(k/2),PageUp:k*2,Home:packedSize,End:capacity}[e.key]
    if(target===undefined)return
    e.preventDefault()
    select(target)
  })
  const toggle=document.createElement('button')
  toggle.type='button'
  toggle.className='ha-store'
  toggle.textContent='Store a second number'
  toggle.setAttribute('aria-pressed','false')
  ui.tools.append(toggle)
  ui.on(toggle,'click',()=>{
    second=!second
    toggle.setAttribute('aria-pressed',String(second))
    if(second)ui.animate(0,1,1150,t=>{amount=t;ui.draw()})
    else{ui.stop();amount=0}
    ui.draw()
  })
  function render(w,small){
    const left=small?40:56,right=w-20,top=128,bottom=top+(small?235:290)
    const x=coordinates(.8,storageT,left,right),y=coordinates(0,mass,bottom,top)
    const T=markerT.value,X=x(T),chosen=remainder(T,k)
    const [lo,hi]=second?twoNumberBand(T,k):oneNumberBand(T)
    const read='At T = '+Number(fixed(T,2))+' the cache allows '+limits(lo,hi)
    range.set(tailFraction(k),integer(k))
    markerT.place(x,bottom,read+', chosen teacher '+decimal(chosen))
    let ink=strip(w,k)+label(left,top-36,'Remainder','','start')
    const lower=[],upper=[],blue=[]
    for(let i=0;i<=240;i++){
      const t=(160+i)/200,v=x(t)
      const wide=oneNumberBand(t),tight=amount?twoNumberBand(t,k):wide
      const edge=j=>[v,y(amount===1?tight[j]:wide[j]+amount*(tight[j]-wide[j]))]
      lower.push(edge(0))
      upper.push(edge(1))
      blue.push([v,y(remainder(t,k))])
    }
    ink+=curve([...lower,...upper.slice().reverse()],'wash')
    ink+=curve(lower,'axis')+curve(upper,'axis')
    ink+=line(left,top,left,bottom,'axis')+line(left,bottom,right,bottom,'axis')
    for(const n of [0,.1,.2,.3])ink+=line(left-4,y(n),left,y(n))+text(left-9,y(n)+5,n,'','end')
    for(const n of [.8,1,1.2,1.4,1.6,1.8,2])
      ink+=line(x(n),bottom,x(n),bottom+5)+text(x(n),bottom+24,n)
    ink+=line(X,top,X,bottom,'guide')
    if(amount===0||amount===1){
      ink+=line(X,y(lo),X,y(hi),'section')
      for(const v of [lo,hi])ink+=line(X-5,y(v),X+5,y(v),'section')
    }
    ink+=curve(blue,'new vector')
    const station=T>1.34?1.08:1.62
    const Xb=x(station),Yb=y(remainder(station,k))
    const above=Yb>top+55
    const noteY=Yb+(above?-33:42)
    ink+=line(Xb,Yb,Xb,noteY+(above?7:-17),'new hair')
    ink+=text(Xb,noteY,'Teacher','new knock',above?'end':'start')
    if(second)ink+=line(x(1),y(remainder(1,k)),x(1),bottom,'kept guide')+dot(x(1),y(remainder(1,k)),6,'kept bead')
    ink+=dot(right,y(mass),6,'kept bead')+text(right,top-15,'Stored 0.30','kept','end')
    ink+=dot(X,y(chosen),8,'new ring')
    ink+=curve([[X,bottom-1],[X-7,bottom+10],[X+7,bottom+10]],'solid')
    ink+=label((left+right)/2,bottom+57,'Temperature, T')
    ui.show(bottom+69,ink,read)
  }
  return {render}
}

export function coupling(ui){
  let position=0,started=false
  const control=slider(ui,'Worst',4,9,1,4,n=>{
    started=true
    ui.stop()
    ui.output.removeAttribute('aria-busy')
    position=n-4
    ui.draw()
  })
  control.input.setAttribute('aria-label','Ballot arrangement')
  function exchange(i){
    ui.animate(i,i+1,500,t=>{
      position=t
      ui.draw()
      if(t!==i+1)return
      if(t===5)ui.output.removeAttribute('aria-busy')
      else exchange(t)
    },i?370:650)
  }
  function enter(){
    if(started)return
    started=true
    if(ui.reduced){position=5;ui.draw();return}
    ui.output.setAttribute('aria-busy','true')
    exchange(0)
  }
  function render(w,small){
    const left=small?36:98,right=w-(small?68:93),dx=(right-left)/9
    const x=i=>left+dx*i,step=small?49:59,y=i=>72+i*step,r=small?6.4:9
    const n=Math.floor(position),t=position-n
    const a=ballots(n),b=ballots(Math.min(5,n+1)),rows=t<.5?a:b
    const majority=majorityRow(rows),total=charted(rows)
    const read='majority right on '+total+' of 10'
    control.set(total,'Best')
    control.input.setAttribute('aria-valuetext',read)
    const last=y(3)+18
    let ink=''
    for(let j=0;j<10;j++)ink+=text(x(j),30,j+1)
    ink+=line(left-dx*.42,45,right+dx*.42,45)
    function mark(col,v,filled){
      return dot(x(col),v,filled?r+.5:r,filled?'solid':'axis')
    }
    for(let i=0;i<3;i++){
      const v=y(i)
      ink+=text(2,v+5,(small?'':'Voter ')+['A','B','C'][i],'','start')
      ink+=text(w-2,v+5,rows[i].length+' of 10','kept','end')
      for(let j=0;j<10;j++)ink+=mark(j,v,false)
      a[i].forEach((j,h)=>{ink+=mark(j+(b[i][h]-j)*t,v,true)})
    }
    ink+=line(2,last-step*.65,w-2,last-step*.65,'axis')
    ink+=text(2,last+5,small?'≥2':'Majority','','start')
    majority.forEach((yes,j)=>{ink+=mark(j,last,yes)})
    ink+=text(w-2,last+5,total+' of 10','','end')
    ui.show(last+35,ink,read)
  }
  return {render,enter}
}
