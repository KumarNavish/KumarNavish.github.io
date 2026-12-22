// Stands in for table/play.mjs in page_e2e.mjs: a square that follows the pointer or the arrows. Put down once it asks
// for more, twice it ends. Never part of the page.
export const games=['silent-memory'];
window.fake={opened:0,disposed:0,keys:[],moves:0,sound:[],reduced:null};
export function openGame(slug,stage,host){
 const canvas=document.createElement('canvas'),pen=canvas.getContext('2d'),gone=new AbortController(),{signal}=gone;let x=.72,y=.5,put=0;
 fake.opened++;fake.reduced=host.reduced;fake.quiet=host.sound.on;fake.live=true;fake.host=host;
 canvas.style.cssText='display:block;width:100%;height:100%';stage.append(canvas);
 const draw=()=>{const {width:w,height:h}=stage.getBoundingClientRect();canvas.width=w;canvas.height=h;pen.fillStyle='#e0452b';pen.fillRect(x*w-40,y*h-40,80,80);};
 const drop=()=>{put++;if(put===1)host.say('Now somewhere else.','It never lies the same way twice.');else if(put===2)host.done('It was only a square.');};
 addEventListener('pointermove',e=>{const b=stage.getBoundingClientRect();x=(e.clientX-b.left)/b.width;y=(e.clientY-b.top)/b.height;fake.moves++;draw();},{signal});
 stage.addEventListener('pointerup',drop,{signal});
 stage.addEventListener('keydown',e=>{fake.keys.push(e.key);if(e.key==='ArrowRight')x+=.02;if(e.key==='Enter')drop();draw();},{signal});
 host.sound.onchange=on=>fake.sound.push(on);
 new ResizeObserver(draw).observe(stage);
 host.say('Take the square.','Put it where you like.');
 return {ready:new Promise(ok=>setTimeout(()=>{draw();ok();},400)),dispose(){gone.abort();fake.disposed++;fake.live=false;}};
}
