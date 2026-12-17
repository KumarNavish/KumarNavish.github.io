// Low-power reader. Each mark is derived from the same frame as the 3D scene.
import {graphEdges} from '../worlds/math.mjs';
const ink='currentColor',accent='var(--world-accent)',ochre='#c97838';
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const line=(x,y,u,v,c=ink,w=2,a=1)=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${a}"/>`;
const circle=(x,y,r,c=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const text=(x,y,t,c=ink,size=15)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${c}">${t}</text>`;
const marks=points=>points.map(([x,y],i)=>circle(x,y,13)+text(x,y+5,i+1,'var(--world-bg)',14)).join('');
const backdrop=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="currentColor" opacity=".08"/>`;
const bar=(y,n,part,total,color)=>line(123,y,394,y,ink,12,.1)+text(63,y+5,n)+(part>0?line(123,y,123+271*part/total,y,color,12):'');
const trace=points=>points.slice(1).map(([u,v],i)=>line(...points[i],u,v,accent,3)).join('');
const signedEdges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
function plot(f){
 const {science:s,reveal:r,key}=f;
 switch(key){
 case 'interaction':{
   const x=i=>72+i*92;
   const paired=r.pairs>.01||f.exploring;
   const links=s.pairs.map(([a,b,n])=>line(x(a),58,x(b),155,accent,n*3,.83)).join('');
   return text(210,26,'Writers')+text(210,195,'Recipients')+(paired?links:seq(s.messages,i=>circle(98+i*32,107,7,ochre)))+seq(4,i=>circle(x(i),58,11)+circle(x(i),155,11));
 }
 case 'bounds':
 case 'gain':{
   const signed=key==='bounds';
   const pts=signed?[[108,154],[312,154],[210,20],[210,110]]:[[210,18],[350,74],[296,173],[124,173],[70,74]];
   return (signed?signedEdges:graphEdges).map(([a,b],i)=>{
     if(signed&&s.removed.includes(i))return '';
     const marked=signed?s.signs[i]<0:Math.abs(s.angles[i])>.001;
     const [x,y]=pts[a],[u,v]=pts[b];
     return line(x,y,u,v,marked?ochre:ink,marked?4:2,marked?1:.48)+(marked?circle((x+u)/2,(y+v)/2,5,ochre):'');
   }).join('')+marks(pts)+text(210,207,signed?'Orange marks a negative link':'Orange marks a nonzero rotation');
 }
 case 'replay':{
   const goal=r.oracle>.01||f.exploring;
   return text(210,23,goal?'Current value and full-history target':'Current value for each skill')+
    seq(3,i=>bar(63+i*48,'Skill '+(i+1),s.actual[i],1.6,accent)+(goal?line(123+s.joint[i]*271/1.6,49+i*48,123+s.joint[i]*271/1.6,77+i*48,ochre,4):''))+
    (goal?text(210,203,'Orange marks the target'):'');
 }
 case 'rank':{
   const showCost=s.cost!==null&&(r.solution>.01||f.exploring);
   const max=Math.max(1,s.budget,s.cost||0);
   return text(210,25,'Available directions')+seq(3,i=>line(83+87*i,88,135+87*i,46,i<s.rank?accent:ink,7,i<s.rank?1:.13))+
     (showCost?bar(142,'Repair',s.cost,max,ochre)+bar(184,'Budget',s.budget,max,accent):text(210,157,r.constraints>.01&&!s.feasible?'No feasible repair at this rank':'Rank '+s.rank));
 }
 case 'natural':{
   const points=s.path.map(t=>[42+(t.m[0]+2)*83,34+(1.5-t.m[1])*60]);
   const last=points[points.length-1];
   return text(210,21,'How the estimated mean moves')+seq(5,i=>line(42,39+i*35,386,39+i*35,ink,1,.12))+
    trace(points)+circle(...points[0],5)+circle(...last,7,ochre)+text(210,204,'Step '+s.steps);
 }
 case 'time':{
   const total=Math.max(s.error,s.noReplay);
   return text(210,28,'How the observation budget is spent')+bar(65,'Current',s.newUpdates,s.budget,accent)+bar(102,'Replayed',s.replay,s.budget,ochre)+
    (r.risk>.01||f.exploring?text(210,148,'Expected error  ·  shorter is better')+bar(170,'With replay',s.error,total,ochre)+bar(201,'New only',s.noReplay,total,accent):'');
 }
 case 'urban':{
   const max=Math.max(1,s.shownVanTotal,s.shownBikeTotal);
   return text(210,36,'Time to complete a delivery')+bar(85,'Van',s.shownVanTotal,max,accent)+bar(138,'Bike',s.shownBikeTotal,max,ochre)+text(210,191,'Shorter means faster');
 }
 case 'world':{
   const point=p=>[210+p.x*20,103+p.z*18];
   if(!s.objects.length)return backdrop(72,15,276,177)+line(112,46,308,46,accent,5)+text(210,110,'Imagine the room')+text(210,134,'before placing the objects');
   return backdrop(72,15,276,177)+trace(s.path.map(point))+s.objects.map(o=>circle(...point(o.position),o.id===s.selected?9:5,o.id===s.selected?ochre:ink)).join('')+text(210,209,'Floor plan · selected object in orange');
 }
 default:return '';
 }
}
export function diagram(f){
 return `<svg class="reading-plot" viewBox="0 0 420 220" role="img" aria-label="Two-dimensional view of the example">${plot(f)}</svg>`;
}
