// The grey test course: road, a ramp onto snow, a cliff, a flight under a wing, and snow again down to the finish. The snow mountain on the list of maps (roads.js); in plain grey, for riding tests, with ?run=peak&grey=1.
// What a run may hold is told in run-coast.js. Only here:
//   GATE       from this metre on it is snow (world.js, medium). LIP: the edge of the cliff, where he takes off. LAND: where the line of the path and the ground meet again
//   drop(s)    how far the ground lies below the line of the path. COURSE is the line that is flown, so that all that follows the road stays smooth over the cliff
//   wider(s)   how much farther than the road one can ride, to each side.   RAMPS: ramps in fixed places.   ARCHES: {at, u, w: half their width, hi: how high over the line, y: what a rider without a person aims at}
//   made()     the world, made here instead of read from files (grey.js).   KIT: snowboard, winter clothes and pack (board.js, winter.js)
import {crown,fbm,place,Path,noise} from './world.js';
import {grey,plain} from './grey.js';
import {dressed} from './winter.js';
import {SHAPE,CORDS,LOOK,SHADE,CUT} from './sail.js';
import {air} from './air.js';
import {SHEETS,snowed,kickers,snowy_} from './snow.js';
import {SUN,SUNE,SKYE,SNOWUP,LIGHTS,lightOf} from './peak-const.js';
import {time} from './times.js';
import {alpine} from './peak-air.js';
import {LAND_,painted,profile_,sheets_} from './peak-land.js';
import {flags,furnish} from './peak-course.js';
import {COURSE,FINISH,GATE,FLIGHTS,FORKS,GATES,JUMPS,BLOCKS,ARCHES,LIPS,KINDS,CUTS,CLOUDS,LAKE,slope,quick,wider,drop,across,P_} from './peak-mount.js';
import {PARTS} from './peak-mount.js';
import {snowfall} from './snowfall.js';
import {sides} from './peak-side.js';
import {PACE} from './pace-peak.js';   // made anew with node build/pace.mjs peak whenever the land, the wing or the way the rival rides changes
import {lane,mid,middleOf,LANES,CHOICES,ROUTES,REACH} from './peak-ways.js';
import {lay,slopes,what,hardNear,furnishGround,grounds} from './peak-ground.js';
// ?grey=1: the old course in plain grey, for riding tests
const GREY=/[?&#]grey=1\b/.test((globalThis.location?.search||'')+(globalThis.location?.hash||'')),land=GREY?(l,s)=>s:painted;
// where it goes, how steep it is, its parts, jumps, forks, flights and gates: peak-mount.js. LIP, LAND, FORK: the first of them, for whoever knows only one
// the time of day it is loaded with (times.js). its light, its maps of shade and the shade in the sea of clouds lie in a folder of their own
const NOW=!GREY&&LIGHTS[time()]?time():'day';lightOf(NOW);
const RHW=3.75,smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},LIP=FLIGHTS[0].lip,LAND=FLIGHTS[0].land,FORK=FORKS[0],PATH=new Path(COURSE,.5,false);
// how high it begins: so that the lake at the end lies LAKE metres over the sea of clouds
const TOP=(()=>{let z=CLOUDS+LAKE;for(let i=0;i<FINISH*2;i++)z+=slope(i/2,PATH.G[i])/2;return z})();
// where the camera stands: beside him on the board, behind and above him under the wing (game.js, FLY)
const CAM=[[0,[1.95,1.08,2.6]],[GATE-60,[1.95,1.08,2.6]],[GATE,[-.7,1.25,3.2]],...FLIGHTS.flatMap(f=>[[f.lip-60,[-.7,1.25,3.2]],[f.lip+34,[0,2.1,10.6]],[f.land+25,[0,2.1,10.6]],[f.land+90,[-.7,1.25,3.2]]])];
// the land over the line of the path: level as far as one can ride, then banks. the road has a hill on its right and falls away on its left, the snow lies in a trough, and the flight goes down a valley
const ground=(s,u)=>s>=GATE?lay(s,u)-drop(s):road_(s,u),road_=(s,u)=>{const a=Math.abs(u),H=RHW+wider(s),t=a-H,base=(a<RHW?crown(u):-.02)-drop(s)+across(s,Math.sign(u)*Math.min(a,H))[0];if(t<=0)return base;const k=smooth(GATE-60,GATE+20,s),f=FLIGHTS.reduce((m,f)=>Math.max(m,s>f.lip?1-smooth(f.land+10,f.land+90,s):0),0),rise=x=>55*(1-Math.exp(-x/55)),x=Math.max(0,t-1.4);
  return base+(1-k)*(u>0?rise(.42*x):-rise(.30*x))+k*rise((.36+.34*f)*x)+(3.2*fbm(s/46,u/46+(u>0?7:0),4))*smooth(3,26,t)};
const shade=(s,u)=>{const a=Math.abs(u);if(s<GATE)return a<=RHW?.13:.34;return drop(s)>2&&a<RHW+wider(s)?.60:.72};
const RAMPS=JUMPS,edgeAt=s=>FLIGHTS.some(f=>s>f.lip-4&&s<f.land-60);
const made=async file=>{const baked=await file?.('alpsky.dat');const path=new Path(),blocks=[],box=(s,u,z,b,g,turn=0)=>{const p=place(path,s,u,0);blocks.push({c:[p[0],p[1],p[2]+z],b,h:path.at(s).h+turn,g})},frame=(s,u,w,lo,hi,t,g)=>{for(const o of[-1,1])box(s,u+o*(w+t),(lo+hi)/2,[t,t,(hi-lo)/2],g);box(s,u,hi+t,[w+2*t,t,t],g)};
  // gates: onto the snow, over the cliff, the finish. then the arches, from the floor of the valley up
  frame(GATE-7,0,4.5,-1,5,.28,.10);for(const f of FLIGHTS)frame(f.lip-1.5,0,9.6,-1,6,.35,.10);frame(FINISH,0,12.4,-1,7,.4,.10);for(const q of ARCHES)frame(q.at,q.u,q.w,-drop(q.at)-1,q.hi,.7,.10);
  // poles along the edge of the snow, and blocks the size of trees on both sides: without anything near by nobody can tell how fast he is
  for(let s=GATE+30;s<FINISH+40;s+=14)if(!edgeAt(s))for(const o of[-1,1]){const u=o*(RHW+wider(s)+.5);box(s,u,ground(s,u)+.8,[.05,.05,.95],.06)}
  for(let i=0,s=24;s<FINISH+130;s+=7,i++)for(const o of[-1,1]){const r=.5+.5*noise(i*7.3,o*3.1),q=.5+.5*noise(i*3.7+9,o*5.7),far=RHW+wider(s)+3+26*r*r,x=s+5*q,h=3.2+4*q;if(FLIGHTS.some(f=>Math.abs(x-f.lip)<9))continue;const z=ground(x,o*far);box(x,o*far,z+h*.2,[.16,.16,h*.25],.10,q);box(x,o*far,z+h*.65,[.55+.5*q,.55+.5*q,h*.36],.24,q*3)}
  for(const[,s,u]of flags(GATES))box(s,u,ground(s,u)+1.3,[.06,.06,1.3],.05);for(const b of BLOCKS)box(b.s,b.u,ground(b.s,b.u)+b.hi/2,[b.r,b.r,b.hi/2],.12);
  const rows=[];for(let s=0;s<path.len-1;s+=s<FINISH+180?2:12)rows.push(s);for(const{lip}of FLIGHTS){for(let s=lip-3;s<=lip+3;s+=.5)rows.push(s);rows.push(lip-.02,lip+.12)}rows.sort((a,b)=>a-b);
  const kind=(s,u)=>{const a=Math.abs(u);return s<GATE&&a<=RHW?[9,.13]:[drop(s)>2&&a<RHW+wider(s)+6?5.2:5,s<GATE?-1-(a-RHW):RHW+wider(s)-a]};
  return grey({ground,shade,kind,rows,blocks,sun:SUN,sunE:SUNE,Es:SKYE,low:SNOWUP,baked})};
const half_=PATH.at(FINISH/2);
// straight: it starts with the race, without the menu
export default{name:'peak',straight:true,title:'Ridgeline',START:[40,18,0],ENTRY:'tuck',GUIDED:0,OPENING:{up:1.04,back:3.0,level:.6,room:.45},SHADE:true,LEE:false,EVEN:true,MIDDLE:[half_.x,half_.y],
CARS:[],MEET:[],PAIRS:[],EVENTS:{},FLOCKS:[],GULLS:[],PLACES:[60,...Object.entries(P_).filter(([n])=>!/road|end/.test(n)).map(([,s])=>Math.round(s)+60)],TEST:[70,GATE+100,LIP+120,LAND+80],STOP:FINISH+60,BENDS:[],TIPS:[90,215],
FLY:CAM,
NICO:{FIRST:304,FASTEST:277,SLOWEST:320,NEAR:[284,316],TIGHT:[281,312],DEMO:304,OWN:[2600,4000],RISE:[60,300],TIRE:[4000,6900],MOST:440},PAR:352,...(GREY?{}:{PACE}),
side:sides(PATH,{GATE,FLIGHTS,FINISH,CUTS}),
slope,quick,FORK,FORKS,GATES,BLOCKS,FLIGHTS,LIPS,KINDS,across,furnish(WJ,WB,path){furnishGround(WJ,WB);furnish(this,WJ,WB,path)},
// the whole mountain is ground (peak-ground.js), and lanes run over it (peak-ways.js). lane(s,u): the one he is on or nearest to, LANES, CHOICES, ROUTES: all of them by name, colour, from and to. u goes to 200 on both sides
lay,slopes,what,hardNear,grounds,reach:REACH,lane,mid,middleOf,LANES,CHOICES,ROUTES,
PARTS,   // where its parts begin, for split times and medals (race.js)
BROW:LIPS[0].s,GATE,LIP,LAND,drop,wider,RAMPS,ARCHES,SAILS:true,KIT:true,REFILL:70,
AGAIN:true,STAYS:true,/* the light does not change on the way: its maps of shade are too large for that. another time of day is loaded, as on a phone */...snowfall,say(what,q,{pop,mine,snd,live},pts){if(snowfall.tell(what,q,{pop,mine,snd,live},pts))return true;if(what==='gate'){if(q==='wing'&&live)snd.gust?.();if(mine)q==='snow'?pop('Snow',matchMedia('(pointer:coarse)').matches?'steer to carve, Slide stops':'steer to carve, space sets the board across',2100,1):pop('Wing',matchMedia('(pointer:coarse)').matches?'Slide brakes, Tuck dives':'space brakes, up dives',2300,1);return true}if(what==='heads'){if(live)snd.pebble?.(.35);if(mine&&(q===3||q%6===0))pop(q+' gates in a row','',900);return true}if(what==='arch'){if(mine)pop('Through the arch','',900);return true}return false},
shaders:(l,s_)=>dressed(l,((l,s)=>(GREY?(l,s)=>s:kickers)(l,snowy_(l,alpine(l,land(l,snowed(l,plain(l,air(l,s,{})))),{Es:SKYE})))+(l==='world'?SHAPE+LOOK+CORDS+CUT+SHADE:''))(l,s_)),EV:.80,EYE:1,BLUR:.6,AIR:.15,GLOW:.02,LENS:.075,SNOW:GREY?[...SHEETS,'snow_piste.jpg','snow_trodden.jpg']:sheets_(SHEETS),own:/^(snow_|sky\.jpg|alpsky)/,dir:'assets-peak/',...(GREY?{made}:LAND_),CLOUDSEA:{top:CLOUDS,bottom:CLOUDS-106,mid:[800,3700],span:9216,...(GREY?{}:{land:`assets-peak${NOW==='day'?'':'-'+NOW}/clouds_land.dat`})},
make:()=>({COURSE,TOP,FINISH,PARK:null,JOINT:null,hillAt:()=>0,ledgeAt:()=>0,profile:GREY?ground:profile_(lay,{drop,GATE})})};
