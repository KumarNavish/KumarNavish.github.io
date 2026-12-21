// Private preview entry for a host that already mounts Memory, but still
// emits ordinary pictures on the three other routes. Omit this entry when
// the host mounts every figure via mountFigure.
import {mountFigure} from './figure.mjs'

const main=document.querySelector('main')
const active=new Map()
function sync(){
  for(const [figure,instance] of active){
    if(main.contains(figure))continue
    instance.dispose()
    active.delete(figure)
  }
  for(const figure of main.querySelectorAll('figure:is([data-figure=pointers],[data-figure=light],[data-figure=majority])')){
    if(!active.has(figure)&&!figure.classList.contains('ni-live'))active.set(figure,mountFigure(figure))
  }
}
sync()
// The router replaces the direct children of main on each navigation.
new MutationObserver(sync).observe(main,{childList:true})
