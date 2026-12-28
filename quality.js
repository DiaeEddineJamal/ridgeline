// How much picture this computer is asked for. Four levels, picked by a short speed test before anything big is loaded, or by the player (Q). ?q=low in the address picks one for this visit only.
// a level says:
//   area            pixels drawn at size 1. min, max: how far the size may move from there while riding (pace.js), as a share of width and height
//   out             up to how many pixels the picture is built up to on a finer screen. 0: the browser stretches it
//   tex             textures at 1 / this width
//   res             on a computer: the size every picture is brought to, in dots a side (fine.js)
//   shade, rider    dots along the side of the two shade maps of the surroundings, and of the riders' own
//   fine            whether the second, finer map close to the camera is drawn
//   lod, reach      how far off the detailed shapes are kept, and how far off small plants and stones are drawn at all, as a share of the usual distance. trees keep at least the usual one: their plainest shapes don't bear being seen close by
//   body            the same for the riders' own shapes
//   shirt           steps a second for the cloth, his own and the other rider's
//   corners, haze   shade in corners; how many looks along each line of sight for the sunlit haze. air: how much of that haze there is
//   taps            how many looks a soft edge of a rider's shade takes, near1: single leaves drawn right before the camera
//   bounce         light thrown from thing to thing and the fine shade of the sun, found in the picture (bounce.js). it takes the place of the shade in corners
//   woods, lush     up to how many metres the woods on the slopes are real trees and not pictures of them, how much more grass and undergrowth stands beside the road, and wild: on the land beyond that (wild.js; runs with WOODS)
//   rain, mirror    how many drops fall, and whether a wet road mirrors what stands beside it
//   glass           what stands mirrored in water, ice and a wet road (mirror.js): size of that picture as a share of this one, water: false for ice only
//   lite            the ground plain: its colour from above and one grain over it (real.js)
//   sea             water whose waves meet and break, with the clouds mirrored in it (shaders.js: seaHQ)
import {phone,ios} from './phone.js';
const DESK={
  low:   {area:1280*720, min:.5, max:1,   out:0,    tex:2,shade:1024,rider:1024,fine:false,lod:.36,reach:.55,body:.3,shirt:[120,0],  corners:false,haze:6, air:.55,taps:6, near1:false,snow:0,track:1024,windows:1,woods:0,  lush:0,  rain:.3,lite:true},
  medium:{area:1600*900, min:.6, max:1,   out:0,    tex:1,shade:2048,rider:1024,fine:true, lod:.62,reach:.8, body:.6,shirt:[240,120], corners:true, haze:10,air:.8, taps:8, near1:true, snow:1,track:1024,windows:2,woods:0,  lush:.4, rain:.6},
  high:  {res:2048,area:1920*1080,min:.65,max:1,   out:5.4e6,tex:1,shade:2048,rider:2048,fine:true, lod:1,  reach:1,  body:1, shirt:[240,180],corners:true, haze:14,air:1,  taps:12,near1:true,snow:2,track:1536,windows:3,sea:true,woods:240,lush:1.8,wild:1.6,  rain:1,mirror:true},
  ultra: {res:4096,area:1920*1080,min:.77,max:1.4, out:8.3e6,tex:1,shade:4096,rider:2048,fine:true, lod:1.9,reach:1.6,body:1.8,shirt:[240,240],corners:true, haze:20,air:1.1,taps:12,near1:true,snow:3,track:2048,windows:3,sea:true,woods:380,lush:2.4,wild:2.2,  rain:1.6,mirror:true}};
DESK.medium.bounce={slices:1,steps:5,light:false,touch:0};
DESK.high.bounce={slices:1,steps:10,light:true,touch:9};
DESK.ultra.bounce={slices:1,steps:13,light:true,touch:14};
DESK.medium.glass={size:.25,water:false};DESK.high.glass={size:.36};DESK.ultra.glass={size:.44};
DESK.high.calm=DESK.ultra.calm=true;   // thin things hold still (calm.js)
for(const l of Object.values(DESK))if(l.bounce)l.corners=false;
// a phone: a small screen with very fine dots, little memory, and a chip that gets warm. textures of trees, cliffs and props at half their width (all the screen can show), those of the road and the riders in full. the picture is built up to nearly the dots of the screen
const PHONE={
  low:   {...DESK.low,   area:.56e6,min:.6, lod:.4, reach:.6},
  medium:{...DESK.medium,area:.9e6, min:.55,out:1.9e6,tex:2,shade:1536,shirt:[120,120],haze:8,snow:0,windows:1,taps:8,lush:0,rain:.4},
  high:  {...DESK.high,  area:1.2e6,min:.55,out:2.7e6,tex:2,rider:1024,lod:.8,body:.8,shirt:[240,120],snow:1,track:1024,windows:2,haze:10,taps:10,woods:0,lush:0,wild:0,rain:.6,mirror:false},
  ultra: {...DESK.high,  area:1.7e6,min:.7, max:1.15,out:3.7e6,tex:2,snow:1,track:1536,windows:2,lod:1.1,reach:1.1,woods:90,lush:.5,wild:0,rain:.8,mirror:false}};
// a phone that ran out of memory while loading: the smallest picture, and textures of trees, cliffs and props at a quarter of their width
const LEAN={...PHONE.low,tex:4,lean:true};
for(const l of Object.values(PHONE))if(l.bounce){l.corners=true;delete l.bounce}   // phones keep the old shade in corners
// how much is worked out of what things are made of (matter.js)
for(const[k,l]of Object.entries(DESK))l.matter={low:0,medium:1}[k]??2;for(const[k,l]of Object.entries(PHONE))l.matter=k==='low'?0:1;LEAN.matter=0;
export const LEVELS=phone?PHONE:DESK;
export const NAMES=Object.keys(LEVELS),WORDS={auto:'Auto',low:'Low',medium:'Medium',high:'High',ultra:'Ultra'};
const KEY='low-sun-quality',read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
export const kept=read(),keep=o=>{Object.assign(kept,o);try{localStorage.setItem(KEY,JSON.stringify(kept))}catch(e){}};
// motion blur: how long the shutter stays open, as a share of the usual 1/96 of a second. it works at once, whatever the level
export const BLURS={off:['Off',0],light:['Light',.5],normal:['Normal',1],strong:['Strong',1.8]};
export const blurring=()=>BLURS[kept.blur]?kept.blur:'normal';
// kept.film: the film look (grade.js). kept.flare: the reflections in the lens (lens.js)
// the player's choice: a level or 'auto'
export const choice=()=>NAMES.includes(kept.pick)?kept.pick:'auto';
// ---------- phones only: loading that breaks off for want of memory is begun again with LEAN. kept.begun: loading has started and not come to its end, which is all that is left to see when the browser itself was closed over it. kept.lean stays until the player picks a level
let loading=false,again=false;const begin=()=>{if(!phone)return;if(kept.begun)keep({lean:1});loading=true;keep({begun:1});addEventListener('pagehide',()=>{if(loading)keep({begun:0})});document.addEventListener('visibilitychange',()=>{if(loading)keep({begun:document.hidden?0:1})})};
export const stands=()=>{if(loading){loading=false;keep({begun:0})}};
// true: the page is being loaded once more, so there is nothing to tell
export const lighter=()=>{if(again)return true;if(!loading||kept.lean)return false;again=true;loading=false;keep({lean:1,begun:0});location.reload();return true};
// ---------- how fast the graphics card is: the same small sum many times over, for a sixth of a second, so that a card that sleeps has time to wake. the best round counts. ms for a round. on a computer it is timed with little and with much to do, and only the difference counts: what is left out is how long the driver takes to answer, which is about the same for a fast card and a slow one, and hid that one was ten times the other
export async function probe(D){
  const m=D.createShaderModule({code:'@group(0) @binding(0) var<storage,read_write> o:array<vec4f>;@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){var v=vec4f(vec2f(g.xy)*.001,.3,.7);for(var i=0;i<100;i++){v=fract(v*v.yzwx*1.37+v.zwxy*.71+.137);}o[g.y*512u+g.x]=v;}'}),
    p=await D.createComputePipelineAsync({layout:'auto',compute:{module:m,entryPoint:'main'}}),b=D.createBuffer({size:512*512*16,usage:GPUBufferUsage.STORAGE}),g=D.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:b}}]});
  const go=async(N,ms)=>{let best=1e9;for(const t=performance.now();performance.now()-t<ms;){const t0=performance.now(),e=D.createCommandEncoder(),k=e.beginComputePass();k.setPipeline(p);k.setBindGroup(0,g);for(let i=0;i<N;i++)k.dispatchWorkgroups(64,64);k.end();D.queue.submit([e.finish()]);await D.queue.onSubmittedWorkDone();best=Math.min(best,performance.now()-t0)}return best};let ms;if(phone)ms=await go(8,170)/8;else{await go(8,60);let n=32,t=await go(n,1);while(t<9&&n<512)t=await go(n*=2,1);ms=Math.max(.001,(await go(n,130)-await go(4,30))/(n-4))}
  b.destroy();return ms}
export const levelFor=ms=>ms<FAST[0]?'high':ms<FAST[1]?'medium':'low',FAST=phone?[.36,.95]:[.2,.3];   // a computer: an RTX 4060 for laptops takes .11 and draws High in 7 ms, the graphics inside a Ryzen (RDNA 2) .37: that is 40 ms for High, 24 for Medium and 13 for Low
// the player's own choice stands, but when this card is far too slow for it he is told once (play.js): most laptops have two, and a browser often takes the small one. gives the level that fits, or null
export const over=(pick,ms)=>{const n=NAMES.indexOf(levelFor(ms));return!phone&&ms>0&&n<2&&NAMES.indexOf(pick)>n?NAMES[n]:null};
// the level for this visit. a laptop on battery is several times slower than on the mains, so that a level was too much is believed for one day only. auto never picks ultra, and never goes back above a level that proved too much for this card (kept.most, see pace.js)
export async function level(D,info,ask){
  const who=`${info.vendor||''} ${info.architecture||''}`.trim();if(kept.card!==who)keep({card:who,speed:undefined,most:undefined,fit:undefined});begin();
  if(phone&&kept.lean&&!ask)return{name:'low',...LEAN,auto:true,who};
  const pick=NAMES.includes(ask)?ask:choice();if(pick!=='auto'){if(!phone&&!ask&&!(kept.speed>0))keep({speed:info.isFallbackAdapter?99:await probe(D)});return{name:pick,...LEVELS[pick],auto:false,who,over:ask?null:over(pick,kept.speed)}}
  if(!(kept.speed>0))keep({speed:info.isFallbackAdapter?99:await probe(D)});
  const n=Math.min(NAMES.indexOf(levelFor(kept.speed)),ios?1:9),m=Date.now()-kept.when<864e5?NAMES.indexOf(kept.most):-1,name=NAMES[m>=0?Math.min(n,m):n];return{name,...LEVELS[name],...(ios?{tex:4,lean:true}:{}),auto:true,who}}   // an iPhone starts with the small textures, which hardly shows on its screen. a level the player picks has the full ones
