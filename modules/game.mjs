// The host of the games, experiments played by hand. table/play.mjs is one bundled file, loaded only when a scene that
// has a game is open, or about to be (player.mjs). It exports
//   games = [slug, ...]                  build.mjs writes these into index.html; build again after changing them
//   openGame(slug, stage, host) -> {ready: Promise, dispose()}
// stage: an empty element that takes the focus, the pointer and every key but Escape. It covers the whole scene, behind
//   the words; the film's frame is the largest 16:9 box in its middle, the object at 47-98% of that width. On an upright
//   screen it is the square of the phone's film. It may change size at any time. A new game gets a new stage.
// host.say(title, line): the large words. host.done(line): the last sentence, and the ways on.
// host.reduced: the reader wants less motion. host.sound: {on, onchange}; `on` is false until the reader asks for sound,
//   and a game may set `onchange`, called with the new value.
// dispose() stops everything, takes back listeners outside the stage and frees the WebGL context. The page then removes
//   the stage. If WebGL2 or the file is missing, or `ready` fails or takes more than 12 s, the film plays instead, or the
//   pictures of its steps show, so a slug needs one of them in films.mjs too.
import {games} from './render.mjs';
let gl;
const webgl=()=>{
 if(gl===undefined){const c=document.createElement('canvas').getContext('webgl2');gl=!!c;c?.getExtension('WEBGL_lose_context')?.loseContext();}
 return gl;
};
export const playable=slug=>games.has(slug)&&webgl();
const load=()=>import('../table/play.mjs');
const paper='play/paper.webp',own={'silent-memory':['portrait.gray'],'sparse-cache':[paper,'play/thaw.glb'],'signed-drift':[paper,'play/water.glb']};
// The bundle, and what the game will ask for (room.mjs), into the browser's cache.
export const ahead=slug=>Promise.all([load(),...['play/objects.glb','play/window.webp',...own[slug]||[paper]]
 .map(f=>fetch(new URL('../table/'+f,import.meta.url)).then(r=>r.arrayBuffer()))]);
export const sound={on:false,onchange:null};
export function open(slug,stage,{say,done,reduced}){
 let game,over=false,timer;
 const live=f=>(...words)=>{if(!over)f(...words);};
 const begin=async()=>{const {openGame}=await load();if(over)return;game=openGame(slug,stage,{say:live(say),done:live(done),reduced,sound});await game.ready;};
 const late=new Promise((_,no)=>{timer=setTimeout(()=>no(Error('The game took too long.')),12000);});
 return {
  ready:Promise.race([begin(),late]).finally(()=>clearTimeout(timer)),
  dispose(){
   if(over)return;over=true;clearTimeout(timer);sound.onchange=null;
   try{game?.dispose();}catch(error){console.warn(error);}
   stage.remove();
  }
 };
}
