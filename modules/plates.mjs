// Two views of the same exercise. All numbers on these plates are illustrative.
const copper='#ac4323', pine='#1b5146', pale='#ccdbce';
const list=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const dot=(x,y,r=4,fill=pine)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const line=(d,stroke=pine,w=1.6)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
const label=(x,y,txt,color=pine,size=14)=>`<text text-anchor="middle" x="${x}" y="${y}" fill="${color}" font-size="${size}">${txt}</text>`;
const area=(x,y,w,h,fill,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
function fruit(groups,count){
 const width=groups===3?74:60;
 const centers=(k)=>(k-(groups-1)/2)*width+175;
 return list(groups,i=>{
   const cx=centers(i);
   return area(cx-27,12,54,84,'#fffff8',12)+list(count,j=>{
     const x=cx+(j===6?0:(j%2-.5)*19),y=31+Math.floor(j/2)*16+(count===4?13:0);
     return (count===4?dot(x,y,6,copper):`<path d="M${x} ${y-7}c-3 0-6 6-6 9a6 5 0 1 0 12 0c0-3-3-9-6-9Z" fill="#809642"/>`)+line('M'+x+' '+(y-5)+'q0 -3 3 -4',pine,1.35)
   })+label(cx,114,count+' each',pine,12);
 });
}
function clock(cx,m,caption,color){
 const hand=(deg,r)=>line('M'+cx+' 53l'+(r*Math.sin(deg*Math.PI/180))+' '+(-r*Math.cos(deg*Math.PI/180)),color,2.5);
 return dot(cx,53,35,'#fffdf7')+list(12,i=>dot(cx+30*Math.sin(i*Math.PI/6),53+30*Math.cos(i*Math.PI/6),1.15,pine))+hand(240+m/2,17)+hand(6*m,25)+dot(cx,53,2.4,color)+label(cx,112,caption,color,14);
}
const rail=area(16,46,167,32,'#d2e1d3',3)+area(183,46,151,32,'#ebdfcf',3)+line('M183 34V88',pine)+label(183,24,'Policy ends · 31 May');
const pictures={
 forgetting:[
   label(175,32,'15 − 3 = 12',pine,20)+line('M175 43v14m-4 -5 4 5 4 -5')+label(175,87,'12 ÷ 4 = 4',copper,23)+line('M213 93q12 -3 18 0',copper,2),
   label(175,29,'The same problem · answer only')+label(175,89,'3',pine,49)
 ],
 replay:[fruit(3,4),fruit(5,7)],
 influence:[0,1].map(k=>label(175,24,'Next question')+label(175,49,'12 ÷ 3 = ?',pine,20)+line('M175 76V57m-4 5 4 -5 4 5',copper)+label(175,106,k?'8 + 2 = 10':'8 ÷ 2 = 4',copper,23)),
 time:[
  line('M47 51H303',pine,4)+list(5,i=>dot(47+64*i,51,7,pine)+dot(47+64*i,51,4,'#fffdf7'))+label(47,30,'A')+label(303,30,'B')+label(175,94,'The stops stay the same'),
  clock(96,40,'Old · 08:40',pine)+clock(254,15,'New · 08:15',copper)+line('M146 53h58m-6 -6 6 6 -6 6',copper)
 ],
 casepath:[false,true].map(show=>rail+dot(70,62,6)+label(70,99,'Claim · 12 May',pine,13)+(show?dot(260,62,6,copper)+label(260,99,'Repair · 12 June',copper,13):'')),
 einstein:[false,true].map(show=>label(175,24,'x + 3 = 8',pine,21)+(show?area(58,39,234,39,'#f8e0cc')+label(175,65,'x + 3 − 3 = 8 − 3',copper,20):line('M175 37V78m-5 -6 5 6 5 -6',pine))+label(175,107,'x = 5',pine,21))
};
export function plate(id,labels){
 const options=pictures[id];
 return `<div class="printed"><svg viewBox="0 0 350 126" aria-hidden="true">${options.map(graphic=>`<g>${graphic}</g>`).join('')}</svg>
 ${options.map((_,i)=>`<span class="visually-hidden">${labels[2*i]} · ${labels[2*i+1]}</span>`).join('')}</div>`;
}
