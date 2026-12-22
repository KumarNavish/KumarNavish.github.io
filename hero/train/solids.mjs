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
  // The exposed end of the nearest beam faces the viewer as it turns.
  if(angle){
    g.save();g.globalAlpha=Math.min(1,Math.abs(angle)*22)
    polygon(g,[[5.5,5.5],[6.5,5.5],[6.5,6.5],[5.5,6.5]].map(([x,y])=>project([x,y,5.5],angle)),69)
    g.restore()
  }
}
// A circuit of four flights. Endpoints coincide only in the chosen
// projection. Each unit step rises by the same amount, including the turn.
export function stairs(g){
  g.fillStyle=grey(245);g.fillRect(0,0,700,700)
  // Four landings and eight treads. The 2-by-2 offset at the
  // last landing projects to exactly the accumulated rise.
  const flights=[[5,1,0],[5,0,1],[3,-1,0],[3,0,-1]]
  const rise=4*39/12,view=(x,y,h)=>[350+(x-y)*46,159+(x+y)*39-h]
  const steps=[]
  let x=0,y=0,h=0
  for(const [n,u,v] of flights){
    for(let i=0;i<n-1;i++){
      const run=i+.5+(n===3?0:i===1?-.1:i===n-2?.1:0)
      const a=i?x+run*u:x,b=i?y+run*v:y
      const extent=n===3?.7:i===1||i===n-2?.6:.5
      const w=i&&u?extent:.80,d=i&&v?extent:.80
      steps.push([[a-w,b-d],[a+w,b-d],[a+w,b+d],[a-w,b+d]].map(([x,y])=>view(x,y,h)))
      h+=rise
    }
    x+=n*u;y+=n*v
  }
  // A narrow fascia leaves the air underneath the stairs visible.
  for(const [p,q,r,s] of steps){
    const lower=k=>[k[0],k[1]+46]
    polygon(g,[q,r,lower(r),lower(q)],23)
    polygon(g,[r,s,lower(s),lower(r)],54)
  }
  for(const [p,q,r,s] of steps){
    const down=k=>[k[0],k[1]+rise+4]
    polygon(g,[q,r,down(r),down(q)],6)
    polygon(g,[r,s,down(s),down(r)],6)
    polygon(g,[p,q,r,s],218)
    g.strokeStyle=grey(12);g.lineWidth=6;g.stroke()
  }
}
