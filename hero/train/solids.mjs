// Orthographic view down (1,1,1). The three unit axes sum to zero in
// projection. In space the free ends are 6 sqrt(3) units apart.
export const beams=[[0,0,0],[6,0,0],[6,6,0],[6,6,6]]
export function project([a,b,c],angle=0){
  const x=(a+b)/2-c,y=Math.sqrt(3)*(b-a)/2
  return [350+80*(Math.cos(angle)*(x-3)+Math.sin(angle)*(a+b+c-9)/Math.sqrt(2)),420+80*(y+1.55)]
}
const grey=n=>'rgb('+n+','+n+','+n+')'
function polygon(g,points,value,edge=false){
  g.beginPath()
  points.forEach(([x,y])=>g.lineTo(x,y))
  g.closePath()
  g.fillStyle=grey(value)
  g.fill()
  if(edge){g.strokeStyle=grey(247);g.lineWidth=4;g.stroke()}
}
export function triangle(g,angle=0){
  g.fillStyle=grey(249);g.fillRect(0,0,700,700)
  // Each cube shares two visible faces with the rest of its beam.
  const piece=(i,n)=>{
    const centre=beams[i].map((v,j)=>v+(i===j?n:0))
    for(let d=0;d<3;d++){
      if(i===d)continue
      const corners=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([p,q])=>{
        const v=centre.map(k=>k+.5)
        v[(d+1)%3]+=(p-1)/2
        v[(d+2)%3]+=(q-1)/2
        return project(v,angle)
      })
      polygon(g,corners,[12,170,69][d])
      g.lineWidth=1.4;g.strokeStyle=g.fillStyle;g.stroke()
    }
  }
  for(let i=0;i<3;i++)for(let j=0;j<6;j++)piece(i,j)
}
// A circuit of four flights. Endpoints coincide only in the chosen
// projection. Each unit step rises by the same amount, including the turn.
export function stairs(g){
  g.fillStyle=grey(245);g.fillRect(0,0,700,700)
  const flights=[[7,1,0],[7,0,1],[4,-1,0],[4,0,-1]]
  const rise=6*26/18
  const view=(x,y,z)=>[350+(x-y)*35,104+(x+y)*26-z]
  const steps=[]
  let x=0,y=0,h=0
  for(const [n,u,v] of flights){
    for(let i=0;i<n-1;i++){
      const a=i?x+(i+.5)*u:x,b=i?y+(i+.5)*v:y
      const w=i&&u?.5:1,d=i&&v?.5:1
      steps.push([[a-w,b-d],[a+w,b-d],[a+w,b+d],[a-w,b+d]].map(([x,y])=>view(x,y,h)))
      h+=rise
    }
    x+=n*u;y+=n*v;
  }
  for(const [p,q,r,s] of steps){
    const bottom=k=>[k[0],630-Math.abs(k[0]-350)*.66]
    polygon(g,[q,r,bottom(r),bottom(q)],18)
    polygon(g,[r,s,bottom(s),bottom(r)],97)
  }
  for(const [p,q,r,s] of steps){
    if(p===steps[0][0]){
      polygon(g,[steps[12][2],steps[15][3],[140,491],[350,630]],88)
      polygon(g,[steps[6][1],steps[12][2],[350,630],[665,422]],16)
    }
    const down=k=>[k[0],k[1]+rise]
    polygon(g,[q,r,down(r),down(q)],12)
    polygon(g,[r,s,down(s),down(r)],50)
    polygon(g,[p,q,r,s],200,true)
  }
}
