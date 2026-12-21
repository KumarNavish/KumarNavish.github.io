import {warp,measurements} from './register.mjs'
import {mountStage} from './hero.mjs'
import {span,scene as opening,captions,recovered} from './recollection.mjs'
import {witness,vote,seam,cool} from './states.mjs'

export const films={
  'silent-memory':{
    captions:captions.slice(4,6),
    gesture:{label:captions[6],from:'on the points',to:'too far'}
  },
  'sparse-cache':{
    captions:[
      'Every point of light is a saved answer: its best guess, and how much was left over.',
      'Two teachers saved her, half each. The record cannot tell.',
      'Now change the temperature.'
    ],
    gesture:{label:'Temperature',from:'cooler',to:'hotter'}
  },
  'signed-drift':{
    captions:[
      'She was kept. Then the network moved.',
      'Move her the way everything nearby moved.',
      'Move her the way she moved.'
    ],
    gesture:{label:'Whose movement should she follow?',from:'everything nearby',to:'only hers'}
  },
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
// Centre is the saved temperature. The two halves cover different ranges
// of the power, with one exact step at the common value.
export const power=n=>1+(60-n)*(n<60?(cool-1)/60:1/200)
export const scores={
  'silent-memory':{
    stops:[0,6,12,15.5],memory:true,errorBeat:1,initial:recovered,
    scene(t,n){
      // Begin with the first portrait and its retained samples. Then use
      // the opening's actual practice sequence, recovery and last control.
      const s=opening(Math.min(32,17.3+Math.max(0,t-.8)),n)
      return {...s,i:Math.max(0,s.i-4)}
    }
  },
  'sparse-cache':{
    stops:[0,4.5,9,14.2,16.5],initial:0,maximum:120,
    snap:n=>Math.abs(n-60)<=3?60:n,
    value:n=>n===60?'Saved temperature':(100/power(n)).toFixed(1)+'% of saved temperature',
    scene(t,n){
      const a=1+(cool-1)*span(t,10.7,13.6)**1.6+(power(n)-cool)*span(t,14.65,16.5)
      return {...cue(t,[1.2,5,9.6,14.55]),power:a,key:a}
    },
    compute(face,s){return {plane:seam(face,s.power)}}
  },
  'signed-drift':{
    stops:[0,5,9.6,14.2,16.5],initial:100,maximum:100,extra:measurements,
    value:n=>n===100?'Only hers':n===0?'Everything nearby':(10**(4*n/100)).toFixed(1)+' times the weight on her arrows',
    scene(t,n){
      const travel=span(t,2.15,4.8),catchUp=span(t,3.15,4.85)
      const follow=span(t,6.3,8.85)
      const label=span(t,10.75,13.4)+(n/100-1)*span(t,14.6,16.5)
      return {...cue(t,[1.2,5.4,9.95,14.55]),travel,catchUp,follow,label,
        key:[travel,catchUp,follow,label].join()}
    },
    compute(face,s,table){
      return {plane:face,warp:warp(table(s.label),s.travel,s.follow,s.catchUp)}
    }
  },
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
