// The four engravings are hero/prints.mjs's: it swaps each still for a canvas it can redraw, and this page only says
// when. A pointer over an entry, or keyboard focus on its link, resolves its print; leaving undoes it. Where there is
// no hover, a print resolves once, as its centre crosses the middle of the screen. Each is mounted when it comes near
// the viewport. If the module is missing or fails, the still stays.
export function mountPrints(root){
 const abort=new AbortController(),live=new Map(),wanted=new Map();
 const els=[...root.querySelectorAll('.ns-print[data-print]')];
 const resolve=(el,on)=>{wanted.set(el,on);live.get(el)?.resolve(on);};
 async function mount(el){
  try{
   const {mountPrint}=await import('../hero/prints.mjs');
   if(abort.signal.aborted)return;
   const print=mountPrint(el,el.dataset.print);
   live.set(el,print);if(wanted.get(el))print.resolve(true);
  }catch(error){console.error(error);}
 }
 const near=new IntersectionObserver(list=>{for(const e of list)if(e.isIntersecting){near.unobserve(e.target);mount(e.target);}},{rootMargin:'400px 0px'});
 // The root is the upper half of the screen: half of a print lies in it once its centre passes the middle.
 const middle=new IntersectionObserver(list=>{for(const e of list)if(e.intersectionRatio>=.5){middle.unobserve(e.target);resolve(e.target,true);}},{rootMargin:'0px 0px -50% 0px',threshold:.5});
 for(const el of els){
  near.observe(el);
  const link=el.closest('a');let over=false,focused=false;
  const listen=(type,f)=>link.addEventListener(type,f,{signal:abort.signal}),update=()=>resolve(el,over||focused);
  if(matchMedia('(hover: none)').matches){middle.observe(el);continue;}
  listen('pointerenter',e=>{if(e.pointerType!=='touch'){over=true;update();}});
  listen('pointerleave',()=>{over=false;update();});
  listen('focus',()=>{focused=link.matches(':focus-visible');update();});
  listen('blur',()=>{focused=false;update();});
 }
 return ()=>{abort.abort();near.disconnect();middle.disconnect();for(const p of live.values())p.dispose();live.clear();};
}
