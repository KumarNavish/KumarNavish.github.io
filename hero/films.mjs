import {mountStage} from './hero.mjs'
import {span} from './recollection.mjs'
import {witness,vote} from './states.mjs'

export const films={
  majority:{
    captions:[
      'Three witnesses. Each is right six times in ten.',
      'Let them vote.',
      'Same witnesses, just as accurate. Only now they are wrong together.'
    ],
    gesture:{label:'When are they wrong?',from:'together',to:'apart'}
  }
}

function cue(t,changes){
  const i=changes.filter(start=>t>start+.22).length
  return {i,opacity:(i?span(t,changes[i-1]+.22,changes[i-1]+.58):1)*
    (i===changes.length?1:1-span(t,changes[i],changes[i]+.22))}
}
const result=n=>'Each witness 60% · the vote '+Number((vote(n/80).accuracy*100).toFixed(3))+'%'
export const scores={
  majority:{
    stops:[0,5.7,10.1,14.7,16.8],initial:0,maximum:80,readout:result,value:result,
    scene(t,n){
      const reader=span(t,3.25,3.7)+span(t,4.65,5.1)+span(t,7,9.55)
      const share=1-span(t,11.3,14)+n/80*span(t,15,16.8)
      return {...cue(t,[1.25,6.1,10.45,15]),reader,share,key:reader+','+share}
    },
    compute(face,s){return {plane:witness(face,s.share,s.reader)}}
  }
}

export function mountFilm(section,slug){
  if(!scores[slug])throw new RangeError('Unknown film')
  const stage=mountStage(section,{...films[slug],...scores[slug]})
  // The handle can be called directly or disposed like the home opening.
  return Object.assign(stage.dispose,stage)
}
