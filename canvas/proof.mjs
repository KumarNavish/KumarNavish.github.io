import {mountOpening} from './opening.mjs'
import {mountSketch} from './sketch.mjs'
import {openStory,stories} from './story.mjs'
mountOpening(document.querySelector('[data-opening]'))
const sources=new Map()
for(const el of document.querySelectorAll('[data-sketch]')){
  sources.set(el.dataset.sketch,el)
  mountSketch(el,el.dataset.sketch)
}
let live
function route(){
  const slug=location.hash.split('/')[1]
  if(live){live.close();live=null}
  if(!stories[slug])return
  const from=sources.get(slug)
  live=openStory(slug,{from,onClose(){
    if(location.hash==='#work/'+slug)history.replaceState(null,'','#research')
    if(!location.hash.startsWith('#work/'))from?.closest('a')?.focus({preventScroll:true})
    live=null
  }})
}
addEventListener('hashchange',route)
route()
