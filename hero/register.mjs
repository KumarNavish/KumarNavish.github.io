import {truth,solve,move,weight} from './states.mjs'
import {span} from './recollection.mjs'
import {arrows} from './resources.mjs'

// 41 x 41 local fits. Cache the measurements' weighted moments, so every
// slider stop solves its own equations without remeasuring the neighbourhood.
export async function measurements(){
  return neighbourhood(await arrows())
}
export function neighbourhood(samples){
  const moments=new Float64Array(41*41*24)
  const total=new Float64Array(24)
  for(let j=-1;j<41*41;j++){
    const x=j%41/25-.8,y=Math.floor(j/41)/25-.8
    for(let k=0;k<samples.length;k+=4){
      const u=samples[k],v=samples[k+1],a=samples[k+2],b=samples[k+3]
      const w=j<0?1:Math.exp(-((u-x)**2+(v-y)**2)/.0098)
      const m=j<0?total:moments,i=(j<0?0:24*j)+(k<240?0:12)
      m[i]+=w;m[i+1]+=w*u;m[i+2]+=w*v;m[i+3]+=w*a;m[i+4]+=w*b
      m[i+5]+=w*u*u;m[i+6]+=w*u*v;m[i+7]+=w*v*v
      m[i+8]+=w*u*a;m[i+9]+=w*u*b;m[i+10]+=w*v*a;m[i+11]+=w*v*b
    }
  }
  let previous,table
  return s=>{
    if(previous===s)return table
    const other=weight(s),broad=span(s,.57,1)
    const m=new Float64Array(12)
    table=new Float64Array(41*41*2)
    previous=s
    for(let i=0;i<41*41;i++){
      const x=(i%41)/25-.8,y=Math.floor(i/41)/25-.8
      for(let j=0;j<12;j++){
        const k=i*24+j
        const near=moments[k]+other*moments[k+12]
        const all=total[j]+other*total[j+12]
        m[j]=(1-broad)*near+broad*all+1e-12*(total[j]+total[j+12])
      }
      const [u,v]=move(solve(m),x,y)
      table[2*i]=u;table[2*i+1]=v
    }
    return table
  }
}

// For each sample of the CURRENT view, invert x + movement(x). The red
// plate retains the same answers and the same line throughout this operation.
export function warp(field,travel,follow,catchUp){
  const [a,b,c,d,u,v]=truth.map(k=>k*travel)
  const det=(1+a)*(1+d)-b*c
  const offset=[(catchUp-1)*((1+d)*u-b*v)/det*8/7,(catchUp-1)*((1+a)*v-c*u)/det]
  const map=new Float32Array(141*161*2)
  for(let j=0;j<=160;j++)for(let i=0;i<=140;i++){
    const p=(i-70)/160,q=(j-80)/160
    const X=(1+a)*p+b*q+catchUp*u,Y=c*p+(1+d)*q+catchUp*v
    let x=X,y=Y
    for(let r=0;follow&&r<40;r++){
      const gx=Math.max(0,Math.min(40,25*x+20)),gy=Math.max(0,Math.min(40,25*y+20))
      const l=Math.min(39,Math.floor(gx)),m=Math.min(39,Math.floor(gy))
      const h=gx-l,k=gy-m,index=2*(41*m+l)
      const A=(1-h)*(1-k),B=h*(1-k),C=(1-h)*k,D=h*k
      const z=X-follow*(A*field[index]+B*field[index+2]+C*field[index+82]+D*field[index+84])
      const w=Y-follow*(A*field[index+1]+B*field[index+3]+C*field[index+83]+D*field[index+85])
      const change=Math.abs(x-z)+Math.abs(y-w)
      x=z;y=w
      if(change<1e-8)break
    }
    const n=2*(j*141+i)
    map[n]=x*8/7+.5;map[n+1]=y+.5
  }
  return {map,offset}
}
