import {ink,red,blue,clamp,ease,mix} from './paper.mjs'
import {vote,distribution,saved} from './models.mjs'

export const language={
 majority:{
   title:'Majority vote',field:'Language models',
   steps:['Ten questions.','A language model answers. Six right, four wrong.','Two more models. Each also gets six right.','Let them vote on every question.','Four right. Worse than any of them alone.','Change only when they are wrong.','Now nine.'],
   last:'Knowing how good each one is does not tell you about the vote.',
   durations:[2800,4400,4000,4700,3700,5900,2700],
   control:{label:'When the models are wrong',min:0,max:5,step:1,value:5,from:'Wrong together',to:'At different times',read:v=>vote(v).score+' right out of ten'},
   draw:majority
 },
 'sparse-cache':{
   title:'Distillation',field:'Language models',
   steps:['A large model guesses the next word.','A hundred dots, shared out by how likely each word is.','A small model will learn from these guesses. Only the top four are saved, and how much was left over.','Two teachers can save exactly the same record.','Make both surer of themselves: likely words gain, unlikely ones lose.','One still leaves 27 aside. The other, 2.','The record cannot tell which. It is exact at one temperature only.'],
   last:'The record cannot tell which. It is exact at one temperature only.',
   durations:[3600,4600,6500,6100,6400,4100,2300],
   control:{label:'Temperature',min:.5,max:1.5,step:.01,value:.5,from:'Half',to:'One and a half',read:t=>t===1?'Saved temperature':Number(t).toFixed(2)+' × saved temperature'},
   draw:sparse
 }
}
function majority(p,i,t,value){
  const {w,h,small,sketch}=p
  const gap=sketch?78:small?47:73,left=(w-9*gap)/2+(sketch?0:small?13:22)
  const x=j=>left+j*gap,y=j=>sketch?77+j*92:small?138+79*j:100+72*j
  const radius=sketch?25:small?15:20,base=sketch?399:small?427:366
  const move=value??(i===5?5*clamp((t-.09)/.86):i>5?5:0)
  const k=Math.floor(move),a=vote(k),b=vote(Math.ceil(move)),f=ease(move-k,.06,.94),result=f<.5?a:b
  if(!sketch&&i>0){
    const mid=w/2
    p.dot('filled',mid-112,28,9);p.text('right','Right',mid-90,28,small?23:20,'left')
    p.dot('open',mid+36,28,9,ink,0);p.text('wrong','Wrong',mid+58,28,small?23:20,'left')
  }
  for(let row=0;row<(i<2?1:3);row++){
    const Y=i===0?h/2:y(row)
    if(i>0)p.text('row'+row,'ABC'[row],left-gap*.91,Y,small?23:20)
    const changed=a.rows[row].map((v,j)=>v!==b.rows[row][j]?j:-1).filter(j=>j>=0)
    for(let j=0;j<10;j++){
      const v=a.rows[row][j],dest=changed.includes(j)?changed.find(n=>n!==j):j
      const hop=dest===j?0:Math.sin(f*Math.PI)*(v?1:-1)*radius*1.26
      const X=mix(x(j),x(dest),f)
      const fall=i===3?ease(t,.12+.044*j,.51+.044*j):1
      const moving=i===3?Math.sin(fall*Math.PI):0
      p.dot(row+'-'+j,X,Y+hop,i?radius:radius*.7,ink,i?v:1,1-.65*moving)
      if(moving>.001)p.dot('fall'+row+'-'+j,X,mix(Y,base,fall),radius*(1-.28*fall),ink,v,moving)
    }
    if(i>=1)p.text('six'+row,'6',x(9)+gap*.8,Y,small?24:22)
  }
  if(i<3)return
  p.text('vote','Vote',left-gap*.62,base,small?22:20,'right')
  let score=0
  result.result.forEach((v,j)=>{
    const land=i===3?ease(t,.41+.044*j,.56+.044*j):1
    if(!land)return
    if(land===1)score+=v
    const level=mix(a.result[j],b.result[j],ease(f,.34,.66))
    p.dot('v'+j,x(j),base,radius*1.12*land,red,level,land)
  })
  if(i!==3||t>.96)p.text('sum',score,x(9)+gap*.8,base,small?33:34,'center',true)
  if(i===4)p.text('verdict','4 out of 10',w/2,base+75,30,'center',true)
}

const names=['mat','sofa','floor','bed']
function sparse(p,i,t,value){
  const {w,h,small,sketch}=p
  const two=i>=3
  const T=value??(i===4?1-.5*ease(t,.3,.86):i>4?.5:1)
  const top=small?39:27
  if(i<=2){
    p.text('cat','The cat sat on the ___',w/2,i===0?h*.44:top,i===0?(small?48:67):small?32:33,'center',true)
    if(i===0){
      for(let j=0;j<4;j++)p.dot('r0-k'+j+'-0',w/2+(small?175:245)+(j-1.5)*24,h*.44+53,6,ink,1,.35+.65*(.5+.5*Math.cos(t*Math.PI*2-j*.85)))
      return
    }
  }
  const savedOnly=i===3||Math.abs(T-1)<.00001
  const match=i===3?ease(t,.24,.45)-ease(t,.63,.9):0
  if(i===3)p.text('record','Saved temperature',w/2,top,small?22:21)
  if(i>=4)p.text('temperature',T===.5?'Half temperature · square each share, then rescale':T===1?'Saved temperature':'Temperature × '+T.toFixed(2),w/2,top,small?22:21)
  const size=sketch?23:small?15:21
  const pitch=small?94:sketch?145:134
  const start=small?45:sketch?69:97
  const tail=small?485:sketch?734:754
  for(let row=0;row<(two?2:1);row++){
    const words=row?30:2
    const data=distribution(T,words)
    const Y=two?(sketch?139+row*242:small?201+row*235:188+row*206):small?296:268
    const keptY=mix(Y,small?318.5:291,match)
    const id='r'+row+'-'
    const labelSize=small?22:20
    function pile(prefix,amount,cx,bottom,n,step,colour){
      for(let j=0;j<Math.ceil(amount-1e-8);j++){
        const fill=Math.min(1,amount-j)
        p.dot(id+prefix+j,cx+(j%n-(n-1)/2)*step,bottom-Math.floor(j/n)*step,step*.397,colour,fill)
      }
    }
    names.forEach((name,j)=>{
      const x=start+j*pitch
      const amount=data.shares[j]
      if(row&&match===1)return
      pile('k'+j+'-',amount,x,keptY,5,size,i>=2?red:ink)
      p.text(id+'name'+j,name,x,keptY+33,labelSize)
      if(i<4||savedOnly)p.text(id+'share'+j,saved[j],x,keptY+64,labelSize)
    })
    if(!two){
      pile('t',30,tail,Y,i===1?10:6,size,i===1?ink:red)
      p.text(id+'others',i===1?'Other words':'30 left over',tail,Y+33,labelSize)
      if(i===1)p.text(id+'mass','30',tail,Y+64,labelSize)
      continue
    }
    const str=savedOnly?'30':data.rest.toFixed(1)
    const width=small?112:sketch?194:173
    const part=3
    if(!row){
      const gap=small?77:86
      for(let n=0;n<2;n++){
        const share=data.shares[4+n]
        for(let j=0;j<Math.ceil(share-1e-8);j++){
          p.dot(id+'t'+(n*30+j),tail+(n-.5)*gap+(j%part-1)*size,Y-Math.floor(j/part)*size,size*.397,ink,Math.min(1,share-j))
        }
      }
      p.text(id+'tail','rug',tail-gap/2,Y+33,labelSize)
      p.text(id+'chair','chair',tail+gap/2,Y+33,labelSize)
    }else{
      // The pile measures the total across the thirty words. Dots
      // are units of probability, not a count of surviving words.
      const cols=8,step=width/cols
      for(let j=0;j<Math.ceil(data.rest-1e-8);j++){
        const fill=Math.min(1,data.rest-j)
        const x=tail+(j%cols-(cols-1)/2)*step,y=Y-Math.floor(j/cols)*size*1.04
        p.dot(id+'t'+j,x,y,size*.39,ink,fill)
      }
      p.text(id+'tail',savedOnly?'30 words · 1 each':'30 words',tail,Y+33,labelSize)
    }
    const tx=small?tail:tail+143
    if(sketch)p.items.set(id+'total',{value:str,x:891,y:Y-36,size:56,serif:true,align:'center',opacity:1})
    else{
      p.text(id+'total',str,tx,small?Y+75:Y-37,small?32:36,'center',true)
      if(!small)p.text(id+'units','left over',tx,Y+3,17)
    }
  }
}
