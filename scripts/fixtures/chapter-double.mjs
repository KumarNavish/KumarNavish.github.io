// A stand-in chapter for scripts/page_e2e.mjs. The check serves it in place of a chapter module
// that does not exist yet, so the route can be tested before the real chapter lands. Never linked.
// It follows the chapter contract: mountChapter(section) owns the section, returns {dispose, ready}.
export function mountChapter(section){
 const log=window.__chapterDouble??={mounts:0,disposals:0,frames:0};
 log.mounts++;
 const canvas=document.createElement('canvas'),button=document.createElement('button');
 canvas.width=240;canvas.height=120;button.textContent='Step';
 section.append(canvas,button);
 const g=canvas.getContext('2d');let frame=0,stopped=false;
 const ready=new Promise(done=>{
  const draw=t=>{if(stopped)return;log.frames++;g.fillStyle=t%2000<1000?'#17182c':'#f3eee4';g.fillRect(0,0,240,120);done();frame=requestAnimationFrame(draw);};
  frame=requestAnimationFrame(draw);
 });
 return {ready,dispose(){stopped=true;cancelAnimationFrame(frame);canvas.remove();button.remove();log.disposals++;}};
}
