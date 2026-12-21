const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(x,max))
const fixed=(x,n=3)=>Number.isFinite(x)?x.toFixed(n):'∞'
const pos=(x,y)=>[x,y]
const curve=(points,style='')=>'<path class="'+style+'" d="M'+points.map(([x,y])=>x+','+y).join('L')+'"/>'
const line=(x,y,u,v,style='')=>curve([[x,y],[u,v]],style)
const dot=(x,y,r,style='')=>'<circle class="'+style+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
const text=(x,y,label,style='',anchor='middle')=>
  '<text class="'+style+'" x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+label+'</text>'
const label=(x,y,t,style='',anchor='middle')=>text(x,y,t,'name '+style,anchor)
const series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
function arrow([x,y],[a,b],style){
  const d=Math.hypot(a-x,b-y)
  if(!d)return ''
  const t=Math.min(10,d*.45)/d,u=(a-x)*t,v=(b-y)*t
  return line(x,y,a-u*.55,b-v*.55,style+' vector')+
    curve([[a-u-v*.36,b-v+u*.36],[a,b],[a-u+v*.36,b-v-u*.36]],style+' solid')
}
function hatch(id){
  return '<defs><pattern id="'+id+'" width="9" height="9" patternUnits="userSpaceOnUse">'+
    '<path class="engraving" d="M-1 1L1 -1 M0 9L9 0 M8 10L10 8"/></pattern></defs>'
}
function bracket(x,a,b,style=''){
  return line(x,a,x,b,style)+line(x-4,a,x+4,a,style)+line(x-4,b,x+4,b,style)
}
const coordinates=(a,b,start,end)=>v=>start+(end-start)*(v-a)/(b-a)
function moveHandle(handle,x,y,value,description){
  handle.style.left=x+'px'
  handle.style.top=y+'px'
  handle.setAttribute('aria-valuenow',value)
  handle.setAttribute('aria-valuetext',description)
}

export { clamp,fixed,pos,curve,line,dot,text,label,series,arrow,hatch,bracket,coordinates,moveHandle }
