// The grey test course: road, a ramp onto snow, a cliff, a flight under a wing, and snow again down to the finish. Not on the list of roads: it opens with #run=peak in the address (roads.js), and is not part of what is released.
// What a run may hold is told in run-coast.js. Only here:
//   GATE       from this metre on it is snow (world.js, medium). LIP: the edge of the cliff, where he takes off. LAND: where the line of the path and the ground meet again
//   drop(s)    how far the ground lies below the line of the path. COURSE is the line that is flown, so that all that follows the road stays smooth over the cliff
//   wider(s)   how much farther than the road one can ride, to each side.   RAMPS: ramps in fixed places.   ARCHES: {at, u, w: half their width, hi: how high over the line, y: what a rider without a person aims at}
//   made()     the world, made here instead of read from files (grey.js).   KIT: snowboard, winter clothes and pack (board.js, winter.js)
import {lay} from './course.js';
import {crown,fbm,place,Path,noise} from './world.js';
import {grey,plain} from './grey.js';
import {dressed} from './winter.js';
import {SHAPE,CORDS,LOOK,SHADE,CUT} from './sail.js';
import {air} from './air.js';
import {SHEETS,snowed,kickers,snowy_} from './snow.js';
import {SUN,SUNE,SKYE,SNOWUP} from './peak-const.js';
import {alpine} from './peak-air.js';
import {hollow} from './eyes.js';
import {LAND_,painted,profile_,sheets_} from './peak-land.js';
import {course,flags,furnish} from './peak-course.js';
import {sides} from './peak-side.js';
import {stand} from './carve.js';
// ?grey=1: the old course in plain grey, for riding tests
const GREY=/[?&#]grey=1\b/.test((globalThis.location?.search||'')+(globalThis.location?.hash||'')),land=GREY?(l,s)=>s:painted;
const ROAD_=lay([[209,.14],[95,40,.13],[60,.15],[90,-40,.13],[92,.15]]),GATE=ROAD_.end,SNOW_=lay([[120,.17],[85,50,.19],[150,.21],[80,-48,.20],[200,.20]],GATE,24,24),LIP=SNOW_.end;
// the line that is flown: over the lip, falling away, a steady glide, and onto the slope below
const AIR=[[14,.21],[36,.42],[34,.34],[186,.33],[40,.30],[20,.25]],LONG=AIR.reduce((a,q)=>a+q[0],0),LAND=LIP+LONG,LAST=lay([[150,.25],[250,50,.25],[220,-22,.25],[200,.25]],LAND),FINISH=Math.round(LAST.end),DROP=45;
const COURSE=[...ROAD_.course,...SNOW_.course,...AIR.map(([l,g])=>[l,0,g]),...LAST.course,[60,0,.08],[200,0,.05],[900,0,.02]],smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// how steep the snow is, the gates, the fork, the jumps and what stands in the way (peak-course.js). RISE: how much higher the course begins, so that the edge of the cliff stays where it was
const{DROP:DROP_,slope,hold,FORK,GATES,JUMPS,BLOCKS}=course({GATE,LIP,LAND,FINISH}),RISE=(()=>{const p=new Path(COURSE,.5,false);let z=0;for(let i=0;i<LIP*2;i++)z+=(slope(i/2,p.G[i])-p.G[i])/2;return z})();
// the ground below: DROP right behind the lip, a gentle floor for FLOOR metres, then the landing slope, which comes up to the line at LAND just as steep as that is. FLOOR is found so that the two meet
const STEP=.5,LOW=.08,STEEP=.25,N=LONG/STEP,line=[];{let g0=.20;for(const[l,g]of AIR){const n=Math.round(l/STEP);for(let i=0;i<n;i++)line.push(g0+(g-g0)*smooth(0,1,(i+.5)/n));g0=g}}
const table=f=>{const h=[DROP];for(let i=0;i<N;i++)h.push(h[i]+(LOW+(STEEP-LOW)*smooth(f,f+40,i*STEP)-line[i])*STEP);return h};let a=0,b=LONG;for(let i=0;i<50;i++){const c=(a+b)/2;table(c).at(-1)>0?a=c:b=c}
const DEEP=table(a),drop=s=>{const x=(s-LIP)/STEP;if(x<=0||x>=N)return 0;const i=Math.min(N-1,Math.floor(x));return Math.max(0,DEEP[i]+(DEEP[i+1]-DEEP[i])*(x-i))},RHW=3.75;
const wider=s=>s<GATE?0:s<LIP?5.25*smooth(GATE+2,GATE+30,s):s<LAND?21.25:21.25-7*smooth(LAND+20,LAND+110,s)-FORK.room*smooth(FORK.to-6,FORK.to+50,s);
// the land over the line of the path: level as far as one can ride, then banks. the road has a hill on its right and falls away on its left, the snow lies in a trough, and the flight goes down a valley
const ground=(s,u)=>{const a=Math.abs(u),H=RHW+wider(s),t=a-H,base=(a<RHW?crown(u):-.02)-drop(s);if(t<=0)return base;const k=smooth(GATE-60,GATE+20,s),f=s>LIP?1-smooth(LAND+10,LAND+90,s):0,rise=x=>55*(1-Math.exp(-x/55)),x=Math.max(0,t-1.4);
  return base+(1-k)*(u>0?rise(.42*x):-rise(.30*x))+k*rise((.36+.34*f)*x)+(3.2*fbm(s/46,u/46+(u>0?7:0),4))*smooth(3,26,t)};
const shade=(s,u)=>{const a=Math.abs(u);if(s<GATE)return a<=RHW?.13:.34;return drop(s)>2&&a<RHW+wider(s)?.60:.72};
const ARCHES=[.38,.58,.76].map((x,i)=>({at:LIP+LONG*x,u:[0,-5,5][i],w:9,y:0,hi:11}));
const RAMPS=JUMPS,CLOUDS=112;   // CLOUDS: how high the sea of clouds stands, just under the finish
const made=async file=>{const baked=await file?.('alpsky.dat');const path=new Path(),blocks=[],box=(s,u,z,b,g,turn=0)=>{const p=place(path,s,u,0);blocks.push({c:[p[0],p[1],p[2]+z],b,h:path.at(s).h+turn,g})},frame=(s,u,w,lo,hi,t,g)=>{for(const o of[-1,1])box(s,u+o*(w+t),(lo+hi)/2,[t,t,(hi-lo)/2],g);box(s,u,hi+t,[w+2*t,t,t],g)};
  // gates: onto the snow, over the cliff, the finish. then the arches, from the floor of the valley up
  frame(GATE-7,0,4.5,-1,5,.28,.10);frame(LIP-1.5,0,9.6,-1,6,.35,.10);frame(FINISH,0,12.4,-1,7,.4,.10);for(const q of ARCHES)frame(q.at,q.u,q.w,-drop(q.at)-1,q.hi,.7,.10);
  // poles along the edge of the snow, and blocks the size of trees on both sides: without anything near by nobody can tell how fast he is
  for(let s=GATE+30;s<FINISH+40;s+=14)if(s<LIP-4||s>LAND-60)for(const o of[-1,1]){const u=o*(RHW+wider(s)+.5);box(s,u,ground(s,u)+.8,[.05,.05,.95],.06)}
  for(let i=0,s=24;s<FINISH+130;s+=7,i++)for(const o of[-1,1]){const r=.5+.5*noise(i*7.3,o*3.1),q=.5+.5*noise(i*3.7+9,o*5.7),far=RHW+wider(s)+3+26*r*r,x=s+5*q,h=3.2+4*q;if(Math.abs(x-LIP)<9)continue;const z=ground(x,o*far);box(x,o*far,z+h*.2,[.16,.16,h*.25],.10,q);box(x,o*far,z+h*.65,[.55+.5*q,.55+.5*q,h*.36],.24,q*3)}
  for(const[,s,u]of flags(GATES))box(s,u,ground(s,u)+1.3,[.06,.06,1.3],.05);for(const b of BLOCKS)box(b.s,b.u,ground(b.s,b.u)+b.hi/2,[b.r,b.r,b.hi/2],.12);
  const rows=[];for(let s=0;s<path.len-1;s+=s<FINISH+180?2:12)rows.push(s);for(let s=LIP-3;s<=LIP+3;s+=.5)rows.push(s);rows.push(LIP-.02,LIP+.12);rows.sort((a,b)=>a-b);
  const kind=(s,u)=>{const a=Math.abs(u);return s<GATE&&a<=RHW?[9,.13]:[drop(s)>2&&a<RHW+wider(s)+6?5.2:5,s<GATE?-1-(a-RHW):RHW+wider(s)-a]};
  return grey({ground,shade,kind,rows,blocks,sun:SUN,sunE:SUNE,Es:SKYE,low:SNOWUP,baked})};
const mid=new Path(COURSE,.5,false).at((GATE+LAND)/2);
// straight: it starts with the race, without the menu
export default{name:'peak',straight:true,title:'Ridgeline',START:[40,18,0],ENTRY:'tuck',GUIDED:0,OPENING:{up:1.04,back:3.0,level:.6,room:.45},SHADE:true,LEE:false,EVEN:true,MIDDLE:[mid.x,mid.y],
CARS:[],MEET:[],PAIRS:[],EVENTS:{},FLOCKS:[],GULLS:[],PLACES:[60,300,GATE+60,LIP+160,LAND+60],TEST:[70,GATE+100,LIP+120,LAND+80],STOP:FINISH+60,BENDS:[],TIPS:[90,215],
FLY:[[0,[1.95,1.08,2.6]],[GATE-60,[1.95,1.08,2.6]],[GATE,[-.7,1.25,3.2]],[LIP-60,[-.7,1.25,3.2]],[LIP+34,[0,2.1,10.6]],[LAND+25,[0,2.1,10.6]],[LAND+120,[-.7,1.25,3.2]]],
NICO:{FIRST:85,FASTEST:76,SLOWEST:87,NEAR:[79,87],TIGHT:[78,86],DEMO:85,OWN:[700,1100],RISE:[60,300],TIRE:[1100,1900],MOST:120},PAR:97,
side:sides(new Path(COURSE,.5,false),{GATE,LIP,LAND,FINISH}),found:stand,
slope,hold,FORK,GATES,BLOCKS,furnish(WJ,WB,path){furnish(this,WJ,WB,path)},
BROW:DROP_,GATE,LIP,LAND,drop,wider,RAMPS,ARCHES,SAILS:true,KIT:true,
say(what,q,{pop,mine,snd,live}){if(what==='gate'){if(q==='wing'&&live)snd.gust?.();if(mine)q==='snow'?pop('Snow',matchMedia('(pointer:coarse)').matches?'steer to carve, Slide stops':'steer to carve, space sets the board across',2100,1):pop('Wing',matchMedia('(pointer:coarse)').matches?'Slide brakes, Tuck dives':'space brakes, up dives',2300,1);return true}if(what==='heads'){if(live)snd.pebble?.(.35);if(mine&&(q===3||q%6===0))pop(q+' gates in a row','',900);return true}if(what==='arch'){if(mine)pop('Through the arch','',900);return true}return false},
shaders:(l,s_)=>dressed(l,((l,s)=>(GREY?(l,s)=>s:kickers)(l,snowy_(l,alpine(l,land(l,snowed(l,plain(l,air(l,l==='rider'?hollow(s):s,{})))))))+(l==='world'?SHAPE+LOOK+CORDS+CUT+SHADE:''))(l,s_)),EV:.80,EYE:1,BLUR:.6,AIR:.15,GLOW:.02,LENS:.075,SNOW:GREY?[...SHEETS,'snow_piste.jpg','snow_trodden.jpg']:sheets_(SHEETS),own:/^(snow_|sky\.jpg|alpsky)/,dir:'assets-peak/',...(GREY?{made}:LAND_),CLOUDSEA:{top:CLOUDS,bottom:CLOUDS-106,...(GREY?{}:{land:'assets-peak/clouds_land.dat'})},
make:()=>({COURSE,TOP:600+RISE,FINISH,PARK:null,JOINT:null,hillAt:()=>0,ledgeAt:()=>0,profile:GREY?ground:profile_(ground,{half:s=>RHW+wider(s),lip:LIP})})};
