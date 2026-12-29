// The ride: how the board moves, which way the rider throws it, and where the camera flies. Knows nothing about the graphics card.
import {sinking} from './snowkind.js';
import {RUN,Path,BORE,RHW,FINISH,PARK,profile,clamp,mix,sst,place,crown,cross,nrm,sub,add,mul,dot} from './world.js';
import {Flow} from './flow.js';
import {Rocks,Cones,dice} from './rocks.js';
import {Feel,STYLES,drift} from './motion.js';
import {riders,RIDERS} from './riders.js';
import {Ramps,FALL,GAP} from './ramps.js';
import {Jump,perform,TRICKS,SNOW} from './tricks.js';
import {Balance,touch,over as trips,thrown} from './contact.js';
import {medium,extra,drop,dip,bed,ROAD,centre} from './world.js';
import {start,pilot} from './glide.js';
import {wings,falls_,soar,lip,open,spin,spun,apart,settle,plunge,landed,paid} from './wing.js';
import {flightAt,back,tillLip} from './flights.js';
import {want,gaze,close,VIEW} from './eyes.js';
import {fallen} from './film.js';
import {Sail,lay,curve} from './sail.js';
import {heads,lead,until,forkAt} from './gates.js';
import {Carve,carver,snowy,bank} from './carve.js';
import {posed,tipped as over_} from './stance.js';
import {free,skates,leaves,falls,climb,lands,edged,upAt,lie} from './peak-ride.js';
const {sin,cos,abs,sign,min,max,sqrt,atan2,round,PI}=Math;
const G=9.81,GONE=5,HANG=1.40;   // GONE: how long the wing is still seen after he has let go of it. HANG: how high over his feet its lines meet
// how his body swings under the wing while it opens, seconds since the edge and radians, feet ahead: chest up in the fall, then the wing holds him back and the legs fly out, back under it and past it, and still
const NOD=[[0,0],[.22,-.03],[.48,-.10],[.64,-.05],[.82,.22],[1.04,.70],[1.22,.60],[1.55,.03],[1.86,-.21],[2.2,.08],[2.55,-.03],[2.9,0]];
// what belongs to one road comes out of its run file (what each of these is for is told in run-coast.js). begin() fills them, and everybody else holds on to them
export const START=[],CARS=[],MEET=[],PAIRS=[],EVENTS={},FLOCKS=[],OPENING={},FLY=[];
export const begin=r=>{for(const[t,n]of[[START,r.START],[CARS,r.CARS],[MEET,r.MEET],[PAIRS,r.PAIRS],[FLOCKS,r.FLOCKS],[FLY,r.FLY]])t.splice(0,t.length,...(n||[]));for(const k of['rocks','works','slow','queue'])EVENTS[k]=r.EVENTS?.[k]||[];Object.assign(OPENING,r.OPENING)};
begin(RUN);
export const wob=(t,seed,f)=>{let r=0;for(let k=0;k<4;k++){const a=sin(seed*12.9898+k*78.233)*43758.5453,h=a-Math.floor(a);r+=sin(6.283*(f*(.6+.8*h)*t+h*7.1))*(.5+h)}return r/4};
const ease=(x,to,rate,dt)=>to+(x-to)*Math.exp(-rate*dt);

// ---------- the rider's moves. every clip runs: tuck to 1.15 s, throw the board to 2.30, hold, let go from 3.35, back in the tuck by 4.75
const T0=1.15,HOLD0=2.34,HOLD1=3.26,OFF=3.38,HOME=4.66;
const outOf=t=>t<1.62?mix(4.75,4.12,(t-T0)/.47):t<1.98?mix(4.12,3.72,(t-1.62)/.36):mix(3.72,OFF,clamp((t-1.98)/.36,0,1));   // same pose on the way out
const backIn=t=>t<3.72?mix(HOLD0,1.98,clamp((t-OFF)/.34,0,1)):t<4.12?mix(1.98,1.62,(t-3.72)/.40):mix(1.62,T0,clamp((t-4.12)/.63,0,1));
// clip 2 is the way up on the board: out of the tuck from UP0 to UP1, upright with the arms to the wind until UP2, then the arms go wide, which is for the end of a ride
const UP0=.20,UP1=1.10,UP2=3.05,WIDE=4.02,END=5.1;
// how much of that clip has gone by after each sixteenth of the way up. half of the way lies between .2 and .4 of it: played evenly, his head would shoot up in the middle. measured on head, back, hips, arms and knees together, with both ends a little softer
const PACE=[0,.097,.142,.183,.221,.26,.302,.344,.392,.451,.526,.598,.663,.724,.783,.85,1],even=x=>{const q=clamp(x,0,1)*(PACE.length-1),i=min(PACE.length-2,Math.floor(q));return mix(PACE[i],PACE[i+1],q-i)};
export class Moves{
  constructor(){this.idle=.2;this.uv=0;this.key=0;this.t=T0;this.clip=0;this.w=0;this.state='tuck';this.old=[];this.show=0;this.sv=0;this.up=0;this.from=0;this.hold=1.4;this.sway=1}
  jump(t,fade=.13){this.old.unshift({t:this.t,clip:this.clip,w:1,fade});this.t=t} // what he was doing fades out in an eighth of a second, also when the next change comes sooner than that. straight into another slide it takes longer
  // the way up and down follows what the hands want with some weight: whoever eases off and tucks again ten times a second stays half folded and doesn't shake. on the way into a slide he comes from where he was, without getting up first
  // the wish itself takes an eighth of a second to go over: that makes the start soft, and lets him be quick after it. half way comes .16 s after the key
  rise(up,dt){const w=16;this.key+=clamp(up-this.key,-dt/.12,dt/.12);this.uv+=(w*w*(this.key-this.up)-2*w*this.uv)*dt;this.up=clamp(this.up+this.uv*dt,0,1);if(this.up===0||this.up===1)this.uv=0;return this.up}
  // slide: 0 none, 1 right (toes, right hand down), -1 left (heels, left hand down). up: 0 folded up in the tuck, 1 standing. wide: the ride is over
  step(dt,slide,want_=0,wide=false){const up=this.rise(this.state==='in'||this.state==='hold'?this.from:want_,dt);
    this.idle+=dt;this.hold+=wide&&this.hold<WIDE?dt*(this.hold<UP2?6:2.4):dt*this.sway;if(this.hold>(wide?END:UP2-.05))this.sway=-1;else if(this.hold<(wide?WIDE:UP1+.05))this.sway=1;for(const o of this.old)o.w-=dt/o.fade;this.old=this.old.filter(o=>o.w>0);
    const want=slide!==0,clip=slide<0?1:0;
    if(want){
      if(this.state==='tuck'||(this.clip!==clip&&this.w<.02)){this.from=this.up;if(this.show>.02)this.jump(T0,.30);else{this.t=T0;this.old=[]}this.clip=clip;this.state='in';this.w=0}
      else if(this.clip!==clip){if(this.state==='in'||this.state==='hold'){this.jump(this.state==='in'?outOf(this.t):OFF);this.state='out'}this.t+=dt*.9}
      else if(this.state==='out'){this.jump(backIn(this.t));this.state='in'}
    }else if(this.state==='in'){this.jump(outOf(this.t));this.state='out'}
    else if(this.state==='hold'){this.jump(OFF);this.state='out'}
    if(this.state==='in'){this.w=min(1,this.w+dt/.17);this.t+=dt*mix(1.4,1.85,sst(1.3,1.75,this.t));if(this.t>=HOLD0){this.t=HOLD0;this.state='hold'}}
    else if(this.state==='hold'){this.w=1;this.t=clamp(this.t+(mix(HOLD0,HOLD1,.56+.30*drift(this.idle*.5,60))-this.t)*min(1,dt*2.4),HOLD0,HOLD1)} // deeper into it, and then to and fro without a beat
    else if(this.state==='out'){this.t+=dt*1.45;if(this.t>HOME)this.w=max(0,this.w-dt/.34);if(this.t>5.18)this.t=5.18;if(this.w<=0)this.state='tuck'}
    // how much of the slide is seen: the same to and fro as w, but with the weight of a body: from upright he doesn't drop any faster than he can fall. he comes back up without folding up first
    const on=this.state==='in'||this.state==='hold'||this.state==='out'&&this.t<=mix(HOME-.12,3.9,up),f=on?mix(17,14,up):mix(11,9.5,up),A=mix(66,46,up);this.sv+=clamp(f*f*((on?1:0)-this.show)-1.9*f*this.sv,-A,A)*dt;this.show=clamp(this.show+this.sv*dt,0,1);if(this.show===0&&this.sv<0||this.show===1&&this.sv>0)this.sv=0}
  get depth(){return this.state==='tuck'?0:this.w*(this.t<HOLD0?sst(1.35,2.25,this.t):this.t<=OFF?1:1-sst(OFF,4.1,this.t))} // 0 rolling, 1 fully sideways
  // air: how much of him is in the pose he has in the air, half up with his arms out
  // a: the same for his arms (skeleton.js), which take longer: legs fold up in an eighth of a second, but a hand that has to come from his back round to the front would have to fly there faster than anybody can strike
  cursors(){const a=this.cursors_(),q=x=>x*x*(3-2*x),f=q(this.air||0),fa=q(this.arms||0);for(const c of a)c.a=c.w;if(f<1e-3&&fa<1e-3)return a;for(const c of a){c.w*=1-f;c.a*=1-fa}const k=this.tight||0;if(k<1)a.push({clip:2,t:1.30+.25*sin(this.idle*2.1),w:f*(1-k),a:fa*(1-k)});if(k>0)a.push({clip:0,t:.55,w:f*k,a:fa*k});return a}   // tight: folded up small, for a flip and to get down to the board
  cursors_(){const a=[],q=this.idle*.92%2,i=.06+.98*(q<1?q:2-q),w=this.show,u=even(this.up),b=(1-w)*min(1,u/.10),h=b*clamp((u-.86)/.14,0,1),put=(clip,t,w)=>{if(w>1e-4)a.push({clip,t,w})};
    put(0,i,1-w-b);put(2,mix(UP0,UP1,u),b-h);put(2,this.hold,h);let l=w,c=this;for(const o of this.old){put(c.clip,c.t,l*(1-o.w*o.w*(3-2*o.w)));l*=o.w*o.w*(3-2*o.w);c=o}put(c.clip,c.t,l);return a}
}

// ---------- traffic. each car is timed so that it meets the rider at the same stretch of road every ride, however fast they come
// a slide let go of within TAP seconds was a tap. TIGHT: how hard it pulls the rider toward the hand that is down, m/s2
const TAP=.24,TIGHT=8;
// how much the wind holds him back, standing and in the tuck
const DRAG=[.0068,.0028];
// how hard the wheels hold before the rider is carried outward, m/s2: upright, and folded up, where there is no room to lean. LETGO: folded up they let go when the bend asks for more than the first number, and from the second on they hold only the third. whoever stays folded up in such a bend is carried off the road
// EDGE: how much more they hold close to the edge line, in a slide and carving upright. small enough that the way through the inside of a bend is the faster one
// RUN.MILD [from, to]: up to the first place a ride forgives staying folded up: the wheels shake but don't let go, and hold close to the edge as in a slide. from the second on all of the above holds. a run without it is never mild
const EDGE=[7.5,3.75],HOLDS=[9,6.4],LETGO=[5,9,3.2],mild=s=>RUN.MILD?1-sst(...RUN.MILD,s):0,holds=(tuck,need,s)=>mix(HOLDS[0],mix(HOLDS[1],LETGO[2],sst(LETGO[0],LETGO[1],abs(need))*(1-mild(s))),tuck),bites=(tuck,s)=>mix(EDGE[1],EDGE[0]*mild(s),tuck);
// points for a metre of slide: none up to 30 mph (13.4 m/s), then more the faster it is, fifteen at 63 mph. need: how hard the bend pulls, m/s2. on a straight a slide is only a brake and pays nothing
export const worth=(v,need=9)=>15*clamp((v-13.4)/14.8,0,1.2)*sst(3,8,abs(need));
// and what the time is worth at the line: nothing at a minute, and each second more than the one before, since the last ones are the hardest to find
export const timeWorth=t=>round(max(0,(RUN.PAR||60)-t)**2*2.5)*10;
// the time Nico sets out to ride. it belongs to the road: found once, when that road comes up, from the best time ridden so far, and kept until he is beaten there. the very first road has a time of its own, one that a careful beginner just misses
// lost: how often he has come down first on this road. after PATIENCE of them he takes it a little easier each time
// every number here that holds for one road only is in RUN.NICO, in that road's file (run-coast.js says what each one means)
export const goalFor=best=>{const{FIRST,FASTEST,SLOWEST,NEAR}=RUN.NICO;return best?clamp(best+mix(SPARE[0],SPARE[1],sst(NEAR[0],NEAR[1],best)),FASTEST,SLOWEST):FIRST},goalOf=(goal,lost=0)=>goal===undefined?undefined:max(goal,RUN.NICO.FASTEST)+min(max(0,lost-PATIENCE)*.3,3);
// how good the other rider is, chosen under Settings. medium: the time above, which follows the player's best. easy: halfway from FIRST to SLOWEST, and always slower than medium. hard: all he can do, whoever he races, and he waits for nobody
export const goalAt=(skill,goal)=>{const{FIRST,FASTEST,SLOWEST}=RUN.NICO;return skill==='hard'?min(FASTEST*.975,goal-3):skill==='easy'?max(mix(FIRST,SLOWEST,.5),goal+2.5):goal};
const SPARE=[-.2,.65],PATIENCE=8;   // SPARE: how much slower than the best time, for somebody at the first and at the second time of NEAR: who rides that fast loses to the road more often than to him
// the next link of the chain has to come within this many seconds
const CHAIN=4.5;
// how high over the wheels the middle is that he turns about in the air
const WAIST=.72;
// somebody tipped about the middle of his body, [nose up, over his toes, to the left], seen from himself
const tipped=(q,[p,o,t])=>{const cp=cos(p),sp=sin(p),co=cos(o),so=sin(o),ct=cos(t),st=sin(t),go=([x,y,z])=>{const y1=y*cp-z*sp,z1=y*sp+z*cp,x2=x*co+z1*so,z2=z1*co-x*so;return add(add(mul(q.r,x2*ct-y1*st),mul(q.f,x2*st+y1*ct)),mul(q.up,z2))},R=go([1,0,0]),f=go([0,1,0]),up=go([0,0,1]),P=sub(add(q.P,mul(q.up,WAIST)),mul(up,WAIST));return{...q,P,r:R,f,up,m:new Float32Array([...R,0,...f,0,...up,0,...P,1])}};
// the farthest the camera stays from someone who has fallen, in metres
const REACH=6;
// how far the camera turns toward the road ahead in a bend, 1 would be straight at it
const TURN=.62;
// the lowest place in the picture where the board may be: 1 is the bottom edge
const FRAME=.90;
// how strongly the camera is held by hand: 0 glides, 1 as somebody who rides along holds it, 2 rougher
// measured against a real run filmed from a board: that hand is steady, hardly tips in the bends and looks down the road, and it is the rider who wanders through the picture
export const HAND={k:1};const SIDES=.85,FOOT=.91;const GRASP=[0,1,1.65],ROUGH=[0,1,2.6];
const LANE=1.88,OVER=1.45;   // OVER: from this height on somebody in the air is over a car
// from the second ride on the cars are drawn anew from places where one sees far enough, each a little earlier or later. PAIRS: where one may be overtaken just as another comes the other way
const PAINT=[[.34,.045,.028],[.40,.40,.38],[.58,.52,.40],[.030,.13,.16],[.52,.21,.025],[.050,.10,.050],[.09,.10,.12],[.42,.30,.10],[.16,.035,.05]];
// what else a ride holds: one of these, with calm road around it. rocks: falls worth having, found by build/falls.mjs: where, which throw of the dice, after how many seconds everything lies, between which places across the road one gets past, and how fast riders usually come up to it. the best places are the outer side of a left bend: there one looks straight at the slope.
// works: cones close the right lane, with a car standing behind them and another coming the other way. slow: somebody creeps through the bend ahead of you. queue: two cars going your way, and mostly somebody coming up the other lane who gets there just as you reach the second one
// where one sees far enough to meet something: the places, 5 m apart, that don't lie behind a bend for who is SIGHT metres before them. flat: those of them on a straight
const SIGHT=75,seen=new WeakMap(),sights=path=>{let o=seen.get(path);if(o)return o;const l=[];for(let s=START[0]+125;s<FINISH-45;s+=5){const a=path.at(s-SIGHT),b=path.at(s),L=Math.hypot(b.x-a.x,b.y-a.y);let far=0;for(let d=5;d<SIGHT;d+=5){const p=path.at(s-d);far=max(far,abs((p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x))/L)}if(far<6)l.push(s)}seen.set(path,o={all:l,flat:l.filter(s=>[-20,0,20].every(d=>abs(path.at(s+d).k)<.004))});return o};
export class Traffic{
  constructor(path){this.path=path;this.list=[];this.cars=CARS}
  clear(){this.list.length=0}
  // three at a time. one that has gone by makes way as soon as the next is due
  // while one that stands behind a ramp is still to come, a place is kept for it
  room(g,own){if(this.list.length<(own||!this.cars.some((c,id)=>c.over&&c.at>g.s&&c.at-g.s<280&&!this.list.some(q=>q.id===id))?3:2))return true;const i=g.crash?-1:this.list.findIndex(q=>!q.parked&&q.s<g.s-14);if(i<0)return false;this.list.splice(i,1);return true}
  // in a race with friends every car drives by the clock, so that it is in the same place for everybody: it comes to its stretch of road just when somebody who rides fairly well does. whoever is faster or slower meets it a little sooner or later
  // on a road of several rounds every round has cars of its own, and each of them its second (t, see Ride.clocked)
  timed(dt,g){const l=[],ring=!!this.path.ring;for(let id=0;id<this.cars.length;id++){const c=this.cars[id],s=c.stand?c.at:c.at+c.dir*c.v*(g.time-(c.t??reach(this.path,c.at))),d=s-g.s;if(!g.laps&&c.at<START[0]+110||!ring&&(s<6||s>this.path.len-6)||d<-45||d>(c.stand?240:165))continue;l.push([d<0?20-d*3:c.over?d*.3:d,id,s,c])}
    l.sort((a,b)=>a[0]-b[0]);l.length=min(l.length,3);this.list=this.list.filter(q=>q.parked||l.some(x=>x[1]===q.id));for(const[,id,s,c]of l){let q=this.list.find(q=>q.id===id);if(!q){if(this.list.length>=3)continue;this.list.push(q={id,s,v:c.v,u:c.stand?LANE+.25:LANE*c.dir,dir:c.dir,col:c.col,seen:c.stand||s<g.s?1:0,stop:c.stand?1:0,over:c.over})}
      const b=q.s;if(q.held)q.s+=q.v*q.dir*dt;else q.s=s;this.by(q,b,dt,g);if(q.stop&&!c.stand)q.held=1}
    if(g.way>g.end-150&&PARK&&this.list.length<3&&!this.list.some(q=>q.parked))this.list.push({id:9,s:PARK[0],u:PARK[1],v:0,dir:1,col:[.42,.40,.34],parked:1,stop:1})}
  // stones that lie on its side of the road: it drives round them
  round(q){if(q.stop||q.parked)return;const w=s=>{let u=q.dir*mix(LANE,2.52,this.g?.ramps?.wide(s)||0);for(const p of this.g?.rocks.spots||[])if(p.side===q.dir){const d=abs(s-p.at);if(d<34)u+=(q.dir*(p.in-1.15)-u)*(1-sst(7,34,d))}return u};q.u=w(q.s);q.yaw=atan2(w(q.s+1)-w(q.s-1),2)}
  // b: where it was a moment ago. whether it has hit the rider or gone by, and whether it has to brake for somebody who lies in the road
  by(q,b,dt,g){this.g=g;this.round(q);const d0=b-g.ps,d1=q.s-g.s,du=abs(q.u-g.u);if(!g.crash&&!(g.safe>0)&&abs(d1)<2.55&&du<1.13&&!(g.y>OVER))g.tumble(q);// a hard stop once somebody lies in the road ahead: the nose goes down, and comes back up as the car stands
      const v0=q.v,far=(g.s-q.s)*q.dir;if(g.fall&&(g.fall.by===q||far>-2&&far<60)){q.v=max(0,q.v-(g.fall.by===q?11:8)*dt);q.stop=1}q.dip=ease(q.dip||0,clamp((v0-q.v)/dt,0,10)*.0036,q.v>0?9:6,dt);
      // right over the roof
      if(g.air&&d0>0&&d1<=0&&du<1.4&&g.y>OVER)g.air.cars++;
      if(!q.seen&&d0>0&&d1<=0){q.seen=1;if(!g.crash&&du<2.45){const pts=round((2.6-du)*400*clamp(g.v/27,.2,1.3)/10)*10*g.link();g.score+=pts;g.passes+=pts;g.near={t:g.time,gap:max(0,du-1.13),pts};g.close=min(g.close,g.near.gap);g.flow?.close(g,clamp(1-g.near.gap/1.3,0,1));g.events.push(['near',q])}}}
  step(dt,g){if(g.party){this.timed(dt,g);return}for(let id=0;id<this.cars.length;id++){const c=this.cars[id],ahead=c.at-g.s;let q=this.list.find(x=>x.id===id);
      // one that stands behind cones is there from afar
      if(c.stand){if(!q&&ahead<240&&ahead>-20&&this.room(g,true))this.list.push({id,s:c.at,v:0,u:LANE+.25,dir:1,col:c.col,seen:1,stop:1,over:c.over});if(!q)continue}
      if(!q){if(ahead<135+max(0,g.mate?.gap||0)&&ahead>(g.time<.1?40:100)&&this.room(g)){const n=(g.mate?.gap||0)+g.s;let s=c.at-c.dir*ahead*c.v/max(g.v,14);if(c.dir>0&&n>g.s&&s<n+45&&s>n-30)s=min(c.at,n+45);   // never out of nothing beside Nico
        this.list.push({id,s,v:c.v,u:LANE*c.dir,dir:c.dir,col:c.col,seen:0})}continue}
      // speed that brings both to the meeting place together, within what a car would do
      if(ahead<(c.lock||c.keep))q.set=q.set||q.v;const want=q.set||(c.stand?0:ahead>4?clamp(g.v*(c.at-q.s)*c.dir/ahead,c.v*.62,c.v*1.25):c.v),b=q.s;if(!q.stop)q.v+=clamp(want-q.v,-6*dt,6*dt);q.s+=q.v*q.dir*dt;this.by(q,b,dt,g);
      if(q.s<g.s-45||!this.path.ring&&(q.s>this.path.len-6||q.s<6))this.list.splice(this.list.indexOf(q),1)}
    // whoever came to fetch the rider stands past the line. it moves for nobody and pays nothing
    if(!g.endless&&g.s>FINISH-150&&PARK&&this.list.length<3&&!this.list.some(q=>q.parked))this.list.push({id:9,s:PARK[0],u:PARK[1],v:0,dir:1,col:[.42,.40,.34],parked:1,stop:1})}
  // where each one stands in the world
  view(){return this.list.map(q=>{const p=this.path.at(q.s);return{id:q.id,s:q.s,P:place(this.path,q.s,q.u,q.parked?profile(q.s,q.u):crown(q.u)),h:p.h+(q.dir<0?PI:0)-(q.parked?.05:0)+(q.yaw||0),g:p.g*q.dir+(q.dip||0),col:q.col,stop:q.over?+((this.g?.time||0)*1.5%1<.55):q.stop?1:0,v:q.v}})}   // one that has broken down has its lights blinking
}
// where the camera flies while the rider is tucked, by place on the road: metres to the rider's right, height, metres behind. it glides from one to the next.
// from the right the whole tuck shows against the sun and the sea; from behind the road rushes at you, which is best with traffic
export const fly=s=>{let i=0;while(i<FLY.length-2&&FLY[i+1][0]<=s)i++;const[a,p]=FLY[i],[b,q]=FLY[i+1],t=sst(a,b,s);return p.map((x,j)=>mix(x,q[j],t))};
// ---------- the other rider, Nico: rides by the same rules as whoever plays, sees the same traffic, and never falls. he is quick on the straights: folded up as soon as a bend lets go of him. into the bends he comes too fast, throws the board late and slides round their outer half,
// which is the longer way. so the way past him is the inside of a bend, and on the straight he comes back
// how he rides is one number, z: 0 takes it easy (stands up early, slides long), 1 is all he has. each z is a time for the road, see pace(). z follows a plan made before the start that brings him down in g.goal, see LEAD, and is picked again as he goes: what traffic cost him he makes up by riding harder, for everyone to see
const AHEAD=14,WIDE_=3.9,TOP=41.5,TOPS=[26,42],NERVE={fear:[.85,-.1],brake:[8.5,5,5],up:1.15};   // TOP: the fastest rides with keys come to 92 mph, he is held to that as well. NERVE: how late he brakes, unless the road's file has its own. fear: how much faster than he is he takes himself to be, at z 0 and 1. brake: how hard he would have to brake for the next bend before he slides, goes on sliding, gets up, m/s2. up: how much too fast for carving he ends a slide
// on the first road, where nobody knows yet how fast the player is, he takes it easy when he is far in front and lets the other one come up. what he gives away so is gone for good. over the stretch OWN he stops doing that. WAIT: from how many metres on, seconds for each metre more, and how many at most
const WAIT=[64,.25,6];
// his plan for the road, drawn from his goal time alone: he rides the first part harder than an even pace would ask, is LEAD seconds in front of it from the end of RISE on, tires over the stretch TIRE and comes to the line at his goal time. so whoever ends level with him has him in sight for two thirds of the road and catches him in the last. LEAD: for a goal of the first time in TIGHT, where he has next to nothing to spare, and for one of the second time and more. AIM: how many metres ahead he looks at the plan. DEMO: his goal while nobody is at the keys
const LEAD=[.4,1.6],AIM=200;
// SMALL: how much wind he catches folded up, 1 is as much as the player: he folds up smaller, which is what makes him quick on the straights
const SMALL=.7;
// PUSH: what he gets beyond slope, wind and wheels, m/s2, at most. HOLD: how long he stays folded up or upright at least, and how long a slide lasts, seconds
// HARD: on that level he has exactly what the player has: the same pull, wind, grip and weather, and the same flow. he is only the better rider. in front by more than gap he rides more calmly, behind he gives all he can. over the last stretch (last, metres) he holds nothing back. carve, beat: how hard he steers to and fro on a straight, and how many seconds once to and fro takes
const HARD={gap:9,last:650,carve:.62,beat:1.5};
const PUSH=.5,HOLD=.8,THROW=.5,CLEAR=1.5,MORE=.45;
// what becomes of him in the next bend if he doesn't slide: how far out he is carried, folded up or upright, leaning in for all he is worth. v: how fast he takes himself to be. left, right: how much of that half of the road is free, 1 is all of it
const CARRY=.06;export const carried=(r,fold,line,v,n,left=1,right=1)=>{let{u,vu,s,tuck}=r,m=0;for(let i=0;i<n&&m<4;i++){const k=r.path.at(s).k,o=sign(u),need=v*v*k,to=clamp((line-u)*1.18-vu*.43,-1,1),g=holds(tuck,need,s);tuck=ease(tuck,fold?1:0,fold?4.5:3.4,CARRY);let a=clamp(need*mix(.82,.70,tuck)+to*mix(9.4,6.2,tuck)-vu*1.5,-g,g);if(vu*o>-.4&&to*o<-.2)a-=o*bites(tuck,s)*sst(1.5,3.3,abs(u));vu+=(a-need)*CARRY;u+=vu*CARRY;v+=(fold?.4:-1)*CARRY;s+=v*CARRY;m=max(m,u<0?-u/left:u/right)}return m};
const nico=(r,z,dt)=>{const q=r.pose||(r.pose={go:2,tuck:false,t:0,slide:true,st:0});r.wide=WIDE_;r.room=.4;r.small=SMALL;const{fear:FE,brake:BR,up:UP}=RUN.NICO.NERVE||NERVE;r.brake=[99,99,...BR];const a=autopilot(r),top=mix(TOPS[0],TOPS[1],z),v=r.v;q.t+=dt;q.st+=dt;
  // about to touch a car: he throws the board away from it, which pulls him over and brakes
  if(r.wing){q.slide=a.slide;q.tuck=a.tuck;q.go=1;return a}
  if(snowy(r)){r.zeal=z;q.slide=a.slide;q.tuck=a.tuck;q.go=1;return a}   // on snow the same number says how he rides there (carve.js)
  const risk=r.traffic.list.find(c=>{const d=c.s-r.s-2.5,w=v-c.v*c.dir;return !c.parked&&!c.over&&d>-1&&w>1&&d/w<1.3&&abs(r.u+r.vu*min(d/w,.8)*.8-c.u)<1.35&&abs(a.line-c.u)>1.3});if(risk){const o=sign(a.line-risk.u);if(!q.slide){q.slide=true;q.st=0;q.tuck=false;q.t=0;q.side=o}q.go=2;return{steer:max(o*a.to,-.2)*o,slide:true,tuck:false,side:q.side,line:a.line,risk}}
  // folded up if that holds him on the road, else upright, else a slide. the less he hurries, the faster he takes himself to be, and the sooner he brakes
  const kn=[3,19,38,57].map(b=>r.path.at(r.s+b).k).reduce((a,b)=>abs(b)>abs(a)?b:a),fear=v*(1+mix(FE[0],FE[1],z)),
    care=abs(a.line-r.u)>(q.tuck?1.2:.7)&&r.traffic.list.some(c=>!c.parked&&!c.over&&c.s-r.s>-3&&c.s-r.s<120&&(c.dir<0?r.u<.1:r.u>-.3)),   // folded up he can't lean much: with a car ahead and far from his line he gets up at once
    comes=o=>r.traffic.list.some(c=>!c.parked&&!c.over&&c.dir===o&&c.s-r.s>-2&&(c.s-r.s)/max(2,v-c.v*o)<3),way=r.rocks.way(r.s,v)||r.cones.way(r.s,v)||[-4,4],left=clamp(-way[0]/3.68,.12,comes(-1)?.24:1),right=clamp((way[1]+.2)/3.68,.12,comes(1)?.24:1),ok=(f,x=1)=>carried(r,f,a.line,fear*x,21,left,right)<3.68,go=v<11?0:a.slide?2:!care&&v<(q.go===0?top+.8:top-1.2)&&ok(true,q.go===0?1.1:1.14)?0:ok(false,q.go===2?UP:1)?1:2;
  if(go!==q.go&&(go===2?q.t>(q.go===0?.7:.3):q.t>(q.go===2?THROW:HOLD)||care&&q.go===0)){q.go=go;q.t=0}
  q.slide=q.go===2;q.tuck=q.go===0;return{steer:q.slide?clamp(a.to*.7,-1,1):clamp((a.line-r.u)*1.18-r.vu*.43,-1,1),slide:q.slide,tuck:q.tuck,side:abs(kn)>.004?sign(kn):sign(a.to)||1,line:a.line}};
// how long he needs from each metre of the road to the line, for five values of z, on an empty road
const Z=[0,.25,.5,.75,1];// on a long road finding that out takes seconds, so it is worked out beforehand (build/pace.mjs, RUN.PACE: every STEP_ metres)
const STEP_=4,laidOut=T=>T.map(l=>Array.from({length:T.n},(_,i)=>{const a=min(l.length-2,i/STEP_|0),t=i/STEP_-a;return l[a]+(l[a+1]-l[a])*t}));
let plans=null;const pace=path=>plans=plans||(RUN.PACE&&!globalThis.AFRESH?laidOut(Object.assign(RUN.PACE.t,{n:RUN.PACE.n})):null)||Z.map(z=>{const r=new Ride(path,true),t=[];r.traffic={list:[],step(){},clear(){}};r.reset(START[0]+AHEAD,START[1]+.5,START[2]*.5);enter(r);r.tumble=stay(r);for(let i=0;i<(RUN.NICO.MOST||75)*120&&!r.done;i++){r.step(1/120,nico(r,z,1/120));for(let k=t.length;k<=r.s;k++)t.push(r.time)}const end=r.done?.t??r.time;return t.map(x=>end-x)});
const enter=r=>{r.pose=null;r.moves.idle=1.3;if(RUN.ENTRY!=='tuck'){r.held=1;Object.assign(r.moves,{state:'in',t:1.3,w:1,show:1})}},stay=r=>()=>{r.saved=(r.saved||0)+1;const e=RHW+extra(r.s)-.05;r.u=clamp(r.u,-e,e);r.vu*=.3};
// after how many seconds of a race somebody who rides fairly well comes to the place s, from a standing start
const reach=(path,s)=>{const p=pace(path)[2],at=x=>p[clamp(x|0,0,p.length-1)];return 2.2+at(START[0]+AHEAD)-at(s)};
// the same in a later round, and how long one round takes. the tunnel and what lies before the start are ridden at about UNDER m/s
const UNDER=32,round_=path=>(path.ends.L-FINISH+START[0])/UNDER+reach(path,FINISH)-reach(path,START[0]+AHEAD),reached=(path,lap,s)=>reach(path,s)+lap*round_(path);
// AGAIN: in a race of several rounds the cars of a round come once more every so many seconds, or whoever has fallen a few times would ride on an empty road
const AGAIN=20;
// DOWN: how long he lies after a fall before he can be up again, as long as the player does, and at most, when somebody is looking at him
const DOWN=[2.5,7];
export class Mate{
  constructor(g){this.g=g;const r=this.r=new Ride(g.path,true),t=g.traffic;r.traffic={list:t.list,step(){},clear(){}};r.rocks=g.rocks;r.cones=g.cones;r.ramps=g.ramps;r.camera=()=>{};r.tumble=stay(r);r.toss=q=>this.knock(q)}
  // pushed off his board. he falls by the same rules as the player, and gets up where he fell
  knock(q){const r=this.r;if(r.crash||r.done)return;Ride.prototype.tumble.call(r,null,q);r.events.length=0;const g=this.g;if(!g.crash&&!g.done)g.events.push(['mate','down',0])}
  get down(){return!!this.r.crash}
  rise(){const r=this.r,g=this.g,s0=min(r.s,(r.fall?.s??r.s)+6),s=RUN.lay&&r.fall?.floor?s0:back(s0),k={laps:r.laps,lines:r.lines,time:r.time,endless:r.endless};const all=!!RUN.lay&&s>RUN.GATE,u=all?upAt(r,s,r.u)+(abs(s-g.s)<4&&abs(r.u-g.u)<2?2.4:0):abs(s-g.s)<4?(g.u>0?-1.5:1.5):clamp(r.u,-2.4,2.4);r.low=all&&!!flightAt(s);r.reset(s,9,u);r.low=false;Object.assign(r,k,{safe:2.5,foe:g});r.stand();r.wx=this.sky();r.flow=null;r.pose=null;this.z=null;this.by=this.o=0;this.led=this.gap>0}
  reset(){const g=this.g,r=this.r;r.endless=g.endless;r.who=riders.rival;r.reset(g.s+AHEAD,g.v+(this.hard?0:.5),g.u*.5);r.wx=this.sky();r.flow=null;r.foe=g;r.saved=0;r.pose=null;r.moves.idle=1.3;this.led=true;this.passed=0;this.z=null;this.given=0;this.by=this.o=0;if(g.s<START[0]+15)enter(r)}
  // the weather where he is: the same showers and the same wind as the player's, by the same rules and just as strong, only met at his own place on the road
  sky(){const w=this.g.wx;this.of=w;return w?Object.assign(Object.create(w),{told:{ahead:1,rain:1},wet:w.wet,rain:w.rain,cloud:w.cloud,side:w.side,head:w.head}):null}
  // another rival while the ride goes on
  swap(){const r=this.r;r.who=riders.rival;r.feel=r.manner()}
  get gap(){return this.r.s-this.g.s}
  get hard(){return this.g.skill==='hard'}
  // how long it is from s to the line for each z. need: what he has to ride so that he gets from s to the place 'to' in t seconds, and by how much even that is too slow (+) or too fast (-)
  left(s){return pace(this.g.path).map(p=>{const i=clamp(s|0,0,p.length-2);return mix(p[i],p[i+1],clamp(s-i,0,1))})}
  need(s,t,to=1e4){const b=this.left(to),T=this.left(s).map((x,i)=>x-b[i]);let k=0;while(k<Z.length-2&&T[k+1]>t)k++;const z=clamp(mix(Z[k],Z[k+1],(T[k]-t)/max(.01,T[k]-T[k+1])),0,1);return[z,t>T[0]?T[0]-t:t<T.at(-1)?T.at(-1)-t:0]}
  step(dt){const g=this.g,r=this.r;if(r.crash){r.traffic.list=g.traffic.list;r.step(dt,{steer:0});r.events.length=0;const hid=!this.seen;if(r.crash>DOWN[1]||r.crash>DOWN[0]&&hid)this.rise();else if(trips(g,r)){g.tumble(null,{dv:[0,0,0],high:.2,tip:[0,0,0],trip:true})}return}
    const{OWN,RISE,TIRE,TIGHT,DEMO}=RUN.NICO,d=this.gap,cars=g.traffic.list.filter(q=>!q.parked);r.traffic.list=g.traffic.list;if(this.of!==g.wx)r.wx=this.sky();r.fair=this.hard;r.laps=g.laps;
    // all that follows is told from the middle of the lane he rides on. a player on another way, or far out beside him, is nobody he has to make room for
    const C0=RUN.middleOf&&r.s>RUN.GATE?RUN.middleOf(r.s,r.lane_||0):0,gu=g.u-C0,ru=r.u-C0,cu=g.cam.u-C0,gone=g.crash||RUN.lay&&r.s>RUN.GATE&&abs(ru-gu)>12;
    // in front, on a straight, he keeps out of the line from the camera through the rider, or he would be hidden behind him: his own line is moved to that side of it on which he already is. cars, stones and cones come first
    r.aside=d>1.5&&d<40&&!gone&&!cars.some(q=>q.s-r.s>-4&&q.s-r.s<(q.dir<0?95:55))?(x,bend)=>{const c=g.cam,L=max(g.s-c.s,1.5),k=g.path.at((g.s+r.s)/2).k,l=gu+((gu-cu)/L-k*L/2)*d-k*d*d/2,w=min(1.9,.4+.13*d)*(1-bend);if(abs(x-l)>=w)return x;const o=ru>l?1:-1,a=l+o*w,b=l-o*w;return abs(a)<2.9?a:abs(b)<2.9?b:x}:null;
    // beside the player he picks a line of his own, on the side where he is. the inside of a bend he gives up: he falls back there and goes round behind the other one
    const soon=q=>(q.s-r.s)/max(3,r.v-q.v*q.dir),met=cars.filter(q=>q.s-r.s>-2&&soon(q)<4),onto=d<1&&met.some(q=>q.dir<0);let yields=false;const kn=[3,12,24].map(a=>g.path.at(r.s+a).k).reduce((a,b)=>abs(b)>abs(a)?b:a);if(!gone&&d>-(r.v>g.v+2?7:3)&&d<4){const to=r.aside,o=(ru===gu?1:sign(ru-gu)),at=clamp(gu+g.vu*.35,-3,3);yields=!this.hard&&d<1.5&&abs(kn)>.009&&o===sign(kn)&&abs(ru-gu)<2;r.aside=(x,bend)=>{x=to?to(x,bend):x;const y=at+o*1.45;if(o<0&&onto)return x;return(x-y)*o>=0?x:abs(y)<3.05?y:x}}
    // whoever is behind the player rides into the camera's view of him. so he keeps CLEAR of the line from the camera to the player, on the side where there is room, all the way from the camera to the player's shoulder. a stone, a cone or a car on that side leaves no room, then he waits behind the camera. being passed, he makes room before the player is there. he moves over calmly while he is ahead and firmly once they are close
    const c=g.cam,dv=g.v-r.v,B=max(2,g.s-c.s),lat=x=>mix(gu+g.vu*.25,cu,clamp(x/B,0,1)),beyond=(o,a,b)=>o<0?min(lat(a),lat(b))-CLEAR:max(lat(a),lat(b))+CLEAR,T=min(4,.9+(dv>.8&&d>-(B+1.8)?(d+B+1.8)/dv:dv<-.8&&d<1?(1-d)/-dv:4)),way=r.rocks.way(r.s,r.v)||r.cones.way(r.s,r.v)||[-4,4],lane=o=>min(met.some(q=>q.dir===o&&soon(q)<T)?.5:3.55,o<0?-way[0]-.4:way[1]-.35),fits=o=>beyond(o,0,B)*o<lane(o),wake=!gone&&!g.done&&d>-(B+14)&&d<max(3.5,dv*2.4);
    const inside=wake&&d<.6&&d>-(B+1.5);let hold=false,room=null;if(wake){const here=ru<lat(clamp(-d,0,B))?-1:1;if(!this.by||inside&&here!==this.by&&abs(ru-lat(clamp(-d,0,B)))>.3||!inside&&(d<0||!fits(this.by)&&d>max(1.8,dv*.9)))this.by=fits(here)?here:fits(-here)&&(d>1.5||!inside)?-here:here;const o=this.by;
      if(d>-.2){if(dv>-1||d<1.2)room=beyond(o,0,clamp(dv*.6,1.5,B))}else room=inside?beyond(o,-d-1,-d+1.6):beyond(o,0,B);
      if(!inside&&d<0)hold=!fits(o)||(room-ru)*o>.3;else if(inside)hold=(room-ru)*o>.08||d<.6&&dv>-1.5;
      const shut=cars.some(q=>q.dir===o&&q.s-r.s>-3.2&&(soon(q)<1.4||q.s-r.s<7));if(shut&&room!==null&&room*o>.55){room=null;hold=d<.6}if(room!==null){room=o<0?max(room-MORE,min(room,-2.9)):min(room+MORE,max(room,2.9));room=clamp(o*min(o*room,shut?.5:lane(o)),way[0]+.4,way[1]-.35);r.aside=x=>o<0?min(x,room):max(x,room);r.keep=null}this.o=o}else this.by=0;
    const wait=g.ride>1||g.skill==='hard'?0:1-sst(OWN[0],OWN[1],r.s),[from,slope,most]=WAIT,given=this.given=max(this.given,g.crash?0:wait*clamp((d-from)*slope,0,most)),goal=((g.goal||DEMO)+given)*(1+.045*(g.wx?.wet||0)),to=r.s+AIM,even=this.need(START[0]+AHEAD,goal)[0]*(Z.length-1),k=min(even|0,Z.length-2),L=this.left(to),lead=mix(LEAD[0],LEAD[1],sst(TIGHT[0],TIGHT[1],goal))*sst(RISE[0],RISE[1],to)*(1-sst(TIRE[0],TIRE[1],to)),[z,over]=r.done?[1,0]:this.need(r.s,max(goal-mix(L[k],L[k+1],even-k)-lead-g.time,.3),to);this.z=ease(this.z??z,z,1.5,dt);
    // room for the player: beside each other they each keep to their own side. a car on his side and somebody beside him: he throws the board and lets that one go first. the same where two cars meet and leave room for one rider only
    const du=ru-gu,near=(q,a,b)=>q.s-r.s>-3&&q.s-r.s<(q.dir>0?a:b),busy=cars.some(q=>near(q,34,60)),tight=met.some(q=>q.dir>0&&met.some(o=>o.dir<0&&abs(soon(q)-soon(o))<.9)),pinned=!gone&&d<(tight?2.6:1.5)&&d>(tight?-6:-5)&&(tight||(du>0?cars.some(q=>q.dir>0&&near(q,55,0)):met.some(q=>q.dir<0&&soon(q)<3)));if(room===null)r.keep=pinned&&!tight&&d>-1.8?x=>du>0?max(x,min(gu+1.3,2.9)):x:null;
    if(g.laps||g.endless&&r.s>FINISH-340)this.z=ease(this.z,clamp(even/(Z.length-1)-(d-22)/150,.04,1),1.2,dt);   // on an endless ride no clock is running once the first line is near: he stays about where the player is, a little harder or easier to hold by how good he is
    // on Hard he does not make way: with the player close behind and coming, he moves over to where they want to go, a little late, so a quick change of side still beats him
    if(this.hard&&!gone&&!r.done&&d>2.2&&d<17&&g.v>r.v-2&&!busy&&!met.length&&room===null){this.eye=ease(this.eye??ru,clamp(gu+g.vu*.30,-2.5,2.5),2.4,dt);const y=this.eye;r.aside=(x,bend)=>mix(x,y,.82*(1-.75*bend))}else this.eye=undefined;
    if(C0){const a=r.aside,k=r.keep;if(a)r.aside=(x,b)=>a(x-C0,b)+C0;if(k)r.keep=x=>k(x-C0)+C0}let inp=nico(r,this.hard&&!gone?mix(clamp(.82-(d-HARD.gap)/70,.30,1),1,sst(FINISH-HARD.last,FINISH-HARD.last+150,r.s)):this.z,dt);
    // on Hard he knows what a good rider knows: on a free straight he carves from side to side in a steady rhythm, which makes speed and fills the flow for him as it does for the player (flow.js). the more he needs it, the harder he leans. what he gives his arms and legs is a steering key like the player's, nothing else
    this.beat=(this.beat||0)+dt;if(this.hard&&!inp.risk&&!inp.slide&&!gone&&!r.done&&!r.air&&!met.length&&room===null&&abs(d)>2.5){const free=1-sst(.004,.014,abs(kn)),want=sst(HARD.gap*2.2,HARD.gap*.6,d);inp.steer=clamp(inp.steer+HARD.carve*free*want*(1-sst(1.6,2.6,abs(ru)))*sin(2*PI*this.beat/HARD.beat),-1,1)}
    const clash=!gone&&d<1&&d>-4&&abs(du)<1.7&&abs(inp.line-C0-gu)<.9;if(!gone&&!pinned&&!inp.risk&&abs(d)<(busy?2.4:7)&&abs(du)<1.5){const o=abs(du)>.1?sign(du):gu>0?-1:1;inp.steer=clamp(inp.steer+o*(1.5-abs(du))*1.1*(1-abs(d)/7),-1,1)}
    r.push=r.done||this.hard?0:g.laps||g.endless&&r.s>FINISH-340?clamp(-(d-22)/90,-PUSH,PUSH)+2.2*sst(-9,-45,d):clamp(over*.6,-PUSH,PUSH);
    if(!this.hard&&r.v>TOP){inp.tuck=false;r.push=min(r.push,0)}
    // right behind somebody he can't get past yet he gets up and waits for room
    if(!gone&&d<0&&d>-4&&abs(du)<.8&&r.v>g.v-.5){inp.tuck=false;r.push=min(r.push,-PUSH*.8)}
    if(yields&&d>-3&&r.v>g.v-3){inp.slide=r.v>11;inp.tuck=false;r.push=min(r.push,-PUSH*.8)}
    if((pinned||clash&&busy)&&d>-5&&r.v>g.v-6){inp.slide=true;inp.tuck=false;r.push=-PUSH}
    if(hold&&r.v>g.v+clamp((-(B+2.4)-d)*(inside?3:.6),-9,6)){inp.tuck=false;inp.slide=r.v>11;r.push=min(r.push,-PUSH)}
    if(room!==null&&!inp.risk&&(room-ru)*this.o>0&&d>-(B+1.5)){const near=d<1;r.vu+=clamp((room-ru)*(near?40:16)-(r.vu-g.vu*.8)*(near?10:8),near?-30:-14,near?30:14)*dt}
    // on Hard he is better, not faster: he catches as much wind as the player, nothing pushes him, he has the same flow and slipstream (Ride.step), and what would have been a fall costs him his speed
    if(this.hard){r.small=1;r.push=min(r.push,0);const f=r.flow;inp.flow=!!f&&d<HARD.gap*3&&(f.on>.3?f.x>.03:f.x>.45)&&inp.tuck&&!inp.slide&&abs(kn)<.012}const saved=r.saved;
    perform(r,inp);r.step(dt,inp);
    if(this.hard&&r.saved>saved){r.v=min(r.v,9);r.saved=saved+1}r.events.length=0;if(g.endless&&!g.path.ring)r.s=min(r.s,g.path.len-8);   // on an endless ride he goes on over the line as well
    // shoulder to shoulder: both get the same push, both have to find their balance again, and after a hard one both go down (contact.js)
    const c_=touch(g,r,dt);if(c_){g.felt(c_,riders.them);if(c_.hard){g.tumble(null,thrown(g,c_.side,c_.ahead));this.knock(thrown(r,-c_.side,-c_.ahead))}}
    if(this.led&&d<-1.2){this.led=false;if(!g.crash&&!g.done&&!this.passed){this.passed=1;const pts=300;g.score+=pts;g.passes+=pts;g.events.push(['mate','past',pts])}}else if(d>1.6)this.led=true}
  // the player has come round to the beginning of the road, L metres back (Ride.wrap), and he with him. who has got lost far ahead or far behind waits round the bend, where he can't be seen yet, so that there is somebody to chase again
  round(L){const g=this.g,r=this.r;r.s-=L;r.ps-=L;r.cam.s-=L;if(r.crash)this.rise();if(this.gap>170||this.gap<-60){r.s=r.ps=g.s+150;r.v=max(12,g.v-2);r.u=.8;r.vu=0;this.led=true;this.passed=0}}
  // he is worked out only where he can be seen or throws a shadow into the picture
  get seen(){const d=this.gap;return d>-6&&d<140}
  view(){const r=this.r,f=r.fall;return{at:1,who:r.who,t:r.time+60,r:f?r.root():r.turned(),cur:f?f.cur:r.moves.cursors(),life:f?f.life:r.life(),lean:f?f.lean:r.tilt,fall:f,wing:r.canopy(),down:!r.wing,ski:r.ski,air:!!r.air,acc:r.acc||0,slip:r.slip,v:r.v,s:r.s,grit:f?0:sst(2.45,2.95,r.u)*r.slideW,depth:r.slideW,side:r.moves.clip?-1:1}}
}
// ---------- the ride itself
export class Ride{
  constructor(path=new Path(),alone=false){this.path=path;this.alone=alone;this.who=alone?riders.rival:riders.me;this.traffic=new Traffic(this.path);this.rocks=new Rocks(this.path);this.cones=new Cones(this.rocks);this.ramps=alone?null:new Ramps(this.path);this.thuds=[];this.ride=1;this.salt=0;this.mate=null;this.endless=false;this.rounds=1;this.wild=false;this.more=0;   // wild: every round has its cars, stones and cones in other places, see plan.
    // endless: there is no finish, the road is closed to a ring (Path.close) and goes on and on, see wrap. more: how many more cars than usual come
    if(!alone)this.mate=new Mate(this);this.reset(...START)}
  // rounds: how many times round a race with friends goes. with more than one the road is closed to a ring for it as well, and the line is crossed that many times. way: metres ridden, all rounds together. at which round one is. end: the metre of the last line
  get loop(){return this.endless||this.rounds>1}
  get way(){return this.s+(this.laps?this.laps*this.path.ends.L:0)}
  get round(){return clamp(1+(this.way>FINISH&&this.path.ends?1+Math.floor((this.way-FINISH)/this.path.ends.L):0),1,this.rounds)}
  get end(){return FINISH+(this.rounds>1?(this.rounds-1)*this.path.ends.L:0)}
  // everybody else on the road: the rival, or the friends of an online race (friends.js)
  // whichever of them is nearest, to be heard
  get beside(){let b=null;for(const m of this.mates)if(!m.gone&&(!b||abs(m.gap)<abs(b.gap)))b=m;return b}
  get mates(){return this.party?this.party.friends:this.mate?[this.mate]:[]}
  // how whoever it is rides. whose keys are being pressed answers them at once, whoever they are
  manner(){const k=STYLES[this.who==='me'?'rider':this.who];return new Feel(this.alone?k:{...k,keys:1})}
  // the player has chosen somebody else, or another rival
  swap(){this.who=riders.me;this.feel=this.manner();this.mate?.swap()}
  reset(s=START[0],v=START[1],u=START[2],lead=0){ // lead: how many seconds before the picture opens to stop
    this.edge=this.brushed=null;
    Object.assign(this,{s,u,v,vu:0,lean:0,slideW:0,slip:0,tuck:1,flick:0,down:0,thrown:-9,time:0,moves:new Moves(),score:0,flow:this.alone?null:new Flow(),slideM:0,slideRun:0,runPts:0,lastRun:null,slides:0,passes:0,mine:false,done:null,crash:0,fall:null,near:null,gaze:0,y:this.low&&flightAt(s)?-drop(s):0,vy:0,pitch:0,air:null,shed:null,paid:[],rise:undefined,hop:false,wing:flightAt(s)&&!this.low?start(v=max(v,20),-this.path.at(s).g*v,9):null,vz:undefined,lies:null,kite:null,want_:0,bal:new Balance(),met:-9,jumps:0,feel:this.manner(),ps:s,events:[],chain:0,chainT:-9,close:9,top:0});this.traffic.clear();this.wx=this.alone?null:RUN.weather?.(this)||null;this.back=0;this.laps=0;this.lines=[];if(!this.alone){this.path.round(this.loop);this.plan()}
    this.cam={s:s-3.1,u:u*.8,up:s===START[0]?OPENING.up:1.04,roll:-.03,fov:64,back:3.1,sh:0,look:0,side:s===START[0]?0:fly(s)[0],lv:s===START[0]?0:1};this.held=0;this.flick=0;this.down=0;
    // a run may begin in the tuck, on a straight, instead of in the middle of a slide
    if(s===START[0]&&RUN.ENTRY==='tuck'){this.cam.lv=1;this.cam.side=fly(s)[0];this.mate?.reset();this.time=-lead;for(let i=0;i<30;i++)this.camera(1/60);this.events.length=0;return}
    if(s===START[0]){this.held=1;this.vu=-.3;Object.assign(this.moves,{state:'in',t:1.42,w:1,show:1});this.mate?.reset();
      let n=Ride.pre;if(n===undefined){Ride.pre=0;const r=new Ride(this.path,true);for(n=0;r.s<RUN.OPEN;n++)r.step(1/60,autopilot(r));Ride.pre=n}
      for(let i=Math.round(lead*60);i<n;i++)this.step(1/60,autopilot(this));this.time=-lead;this.events.length=this.score=this.slideM=this.slideRun=this.runPts=this.slides=0}else this.mate?.reset()}
  // on an endless ride, in the middle of the tunnel: the place at the end of the ring is also the one at its beginning. everything goes on as it was, only the numbers change: places along the road by L, places in the world by D.
  // the stretch that comes gets other cars and another surprise. says what has moved, for the picture (move in main.js), or nothing
  wrap(){const e=this.path.ring;if(!e||this.alone||this.crash||this.s<e.out)return null;const L=e.L,c=this.cam,ids={},old=this.traffic.list,was=this.traffic.cars;this.laps++;this.s-=L;this.ps-=L;c.s-=L;if(c.h)c.h.step=Math.floor(this.s/5.5);
    this.ride=max(2,this.ride+1);if(!this.party)this.salt=Math.random()*1e5|0;this.more=min(3,this.laps);this.plan();const cars=this.traffic.cars=this.traffic.cars.slice();for(const q of old){q.s-=L;const k=was[q.id];ids[q.id]=cars.length;q.id=cars.length;cars.push({...k,at:(k?.at??q.s)-L})}
    this.mate?.round(L);for(const f of this.party?.friends||[])f.round(L);return{D:e.D,L,ids}}
  // an endless ride where the road is no ring (RUN.AGAIN): from the end he is taken up to the beginning once more, behind a white picture (play.js). what he has won stays, other traffic, another rival's start and other weather come. he has the speed of any start
  anew(){const k={},f=this.flow;for(const n of['score','slideM','slides','passes','close','top','paid','jumps'])k[n]=this[n];this.ride=max(2,this.ride+1);this.salt=Math.random()*1e5|0;this.luck=Math.random()*2e4+1|0;this.more=min(3,this.more+1);this.reset(...START);Object.assign(this,k,{mine:true,flow:f})}
  // upright on the board, waiting for the start
  stand(){Object.assign(this.moves,{up:1,key:1,from:1,hold:2});this.tuck=0}
  wait(dt){this.time+=dt;this.ps=this.s;this.v=this.vu=0;this.moves.step(dt,0,1);this.acc=0;this.feel.step(dt,this);this.cam.back=4.7;this.camera(dt)}
  // back on the board after a fall: where he fell, slow, and for a moment no car touches him. what lay in the way there is gone
  again(){const k={},ring=this.path.ring,sky=this.party?null:this.wx,fin=this.rounds>1&&this.done;let s=min(this.s,this.fall.s+6,fin||this.endless?1e9:this.end-20-(this.way-this.s));for(const n of['laps','lines','time','score','slideM','slides','passes','close','top','chain','chainT','paid'])k[n]=this[n];const all_=!!RUN.lay&&this.fall.s>RUN.GATE;this.low=all_&&this.fall.floor;if(!this.low)s=back(s,{down:this.fall.down,at:this.fall.s});else if(flightAt(this.fall.s)&&!flightAt(s))s=this.fall.s+1;const u_=all_?upAt(this,s,abs(this.fall.s-s)<30?this.u:this.fall.u):null;const on=this.parts.filter(w=>s<w.site.at-25);k.jumps=this.jumps;{const past=q=>q.s+q.len+(q.kind==='over'?GAP+6:1),q=this.ramps?.list.find(q=>s>q.s-14&&s<past(q));if(q)s=past(q);if(RUN.KIT&&s>RUN.GATE&&s<RUN.GATE+13)s=RUN.GATE+13}// the rival doesn't wait: he has ridden on all the while and goes on from wherever he has got to
    const mate=this.mate;this.mate=null;this.plan=()=>{};const F=forkAt(s);this.reset(ring&&this.laps?s:max(s,START[0]+1),9,F&&s>F.from-12&&s<F.to&&(u_===null||abs(u_-(RUN.mid?.(s)||0))<14)?(this.fall.u-(RUN.mid?.(s)||0)>0?F.right:F.left)+(RUN.mid?.(s)||0):u_??.3);this.low=false;delete this.plan;this.mate=mate;if(fin)this.done=fin;Object.assign(this,k,{mine:true,safe:2.5});this.parts=on;this.rocks.free(s+22,!on.length);if(!on.length)this.cones.set(null);this.stand();if(this.mate?.down)this.mate.rise();{const m=mate?.r;if(m&&abs(m.s-this.s)<4&&abs(m.u-this.u)<1.2)this.u=m.u>0?-1.3:1.3}if(!this.party){Object.assign(this,{chain:0,chainT:-9});if(sky)this.wx=sky}}
  // what comes on this ride. it depends on two numbers only, so that the same ride can be ridden until Nico is beaten. ride: which one, 1 is where everybody begins. salt: another number, other rides
  // wild: nothing comes where it came the round before. the places are drawn from all those one can see from afar, and stones lie in the road besides
  plan(){const wild=this.wild&&!RUN.GATE,/* no cars and stones on a piste */n=wild?max(2,this.ride):this.ride,S=wild?sights(this.path):null,r=dice(n*104729+this.salt*7919+7);r();const any=l=>l[Math.min(l.length-1,r()*l.length|0)];
    // the kinds take turns, in an order of their own for each salt. rocks were on the first ride, so they don't come first again, and the queue waits until the third
    let kind,site,cars,spots=[];const kinds=Object.keys(EVENTS).filter(k=>EVENTS[k].length);if(n<=1){kind=kinds[0];site=kind&&EVENTS[kind][0];cars=CARS}else{
      const o=dice(this.salt*7919+3);o();const l=kinds.map(k=>[o(),k]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]),late=k=>k==='rocks'||k==='queue';while(l.length>2&&l.some(k=>!late(k))&&late(l[0]))l.push(l.shift());
      kind=l[(n-2)%Math.max(1,l.length)];site=kind&&any(EVENTS[kind]);
      if(wild&&site&&kind!=='rocks'){const L=site.len||0,l=S.all.filter(s=>s>START[0]+190&&s+L<FINISH-60&&(!L||S.all.includes(s+20)&&S.all.includes(s+40)));if(l.length)site={...site,at:any(l)}}
      const busy=site?kind==='slow'?[site.at-110,site.at+90]:[site.at-85,site.at+(site.len||0)+85]:[0,0],free=p=>(p<busy[0]||p>busy[1])&&!spots.some(q=>abs(q.at-p)<45);if(wild){const long=max(1,(FINISH-START[0])/1700),want=min(6*long|0,((this.ride>1?3:2)+(r()*1.99|0))*long|0);for(let i=0;i<60*long&&spots.length<want;i++){const at=any(S.all)+(r()-.5)*4;if(at<busy[0]-30||at>busy[1]+30)if(!spots.some(q=>abs(q.at-at)<105)){const side=r()<.5?-1:1,to=this.party?2.2+.6*r():.1+1.5*r();spots.push({at,side,in:to,seed:r()*1e6|0,free:side>0?[-3.63,to-.12]:[.12-to,3.63]})}}}
      const pairs=(wild?S.flat:PAIRS).filter(free),two=any(pairs);cars=[];
      if(kind==='queue'){const at=site.at+(r()-.5)*16,v=12.5+1.5*r(),b=at+36+6*r();cars.push({at,dir:1,v,col:any(PAINT)},{at:b,dir:1,v,keep:62,col:any(PAINT)},...(r()<.67?[{at:b+(r()-.5)*8,dir:-1,v:14.5,keep:62,col:any(PAINT)}]:[]))}
      if(kind==='works')cars.push({at:site.at+site.len*.62,dir:1,v:0,stand:1,col:[.50,.24,.02]},{at:site.at+site.len*.45,dir:-1,v:14.5,lock:95,col:any(PAINT)});
      if(kind==='slow')cars.push({at:site.at,dir:1,v:site.v,slow:1,col:any(PAINT)});
      if(!wild&&CARS[0]&&CARS[0].at<START[0]+90&&r()<.6)cars.push(CARS[0]);const long=max(1,(FINISH-START[0])/1700),tough=this.skill==='hard'?1.45:1,want=((5+r()*2.99)*long*tough|0)+this.more,l2=(wild?S.all:MEET).filter(p=>free(p)&&p!==two).map(p=>[r(),p]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);if(two)l2.unshift(two);
      for(const p of l2){if(cars.length>=want+(two?1:0))break;const at=p+(r()-.5)*(p===two?14:wild?5:36);if(cars.some(c=>Math.abs(c.at-at)<(wild?55:tough>1?38:46))||!free(at))continue;cars.push({at,dir:-1,v:(13.5+2.5*r())*(tough>1?1.18:1),col:any(PAINT)});if(p===two)cars.push({at,dir:1,v:12+r(),col:any(PAINT)})}
      cars.sort((a,b)=>a.at-b.at)}
    const f=n<=1?FLOCKS[0]:r()<.7?any(FLOCKS):0;this.birds=f?{s:f,age:-1,list:Array.from({length:7+r()*2.9|0},()=>{const s=f+(r()-.5)*13,u=-(3.05+1.45*r()**.7),p=this.path.at(s),q=place(this.path,s,u,crown(u));return{x:[q[0],q[1],q[2]],h:p.h-.42+(r()-.5)*1.1,k:.95+.2*r(),r:r(),wait:.45*r()*r()}})}:null;   // they go up when somebody comes near, and are out over the water before anyone is where they stood
    // ramps keep clear of whatever goes the rider's way. behind one of them stands a car that has broken down, and nothing comes towards it
    if(this.ramps){this.ramps.set(n,this.salt,this.laps,[...(site?[[site.at-(kind==='slow'?90:35),site.at+(site.len||0)+(kind==='slow'?60:25)]]:[]),...spots.map(q=>[q.at-12,q.at+12]),...cars.filter(c=>c.dir>0||c.stand).map(c=>[c.at-25,c.at+25])]);
      const q=this.ramps.list.find(q=>q.kind==='over'),at=q&&q.s+q.len+GAP;if(q)cars=[...cars.filter(c=>c.dir>0||abs(c.at-at-20)>62),{at,dir:1,v:0,stand:1,over:1,col:PAINT[(n*5+this.salt)%PAINT.length]}].sort((a,b)=>a.at-b.at)}
    if(this.party&&this.path.ring)cars=this.clocked(kind==='works'||kind==='slow'?cars.filter(c=>c.dir<0||c.stand||c.slow||abs(c.at-site.at)>520):cars);this.now={kind,site,cars};this.parts=site?[{kind,site,past:kind==='slow'||kind==='queue'}]:[];this.traffic.cars=cars;this.rocks.clear(kind==='rocks'?[{...site}]:[],spots);this.cones.set(kind==='works'?site:null)}
  // the cars of this round, each with the second of the race at which it is in its place. in a race they drive by the clock and make way for nobody, so none goes the rider's way where cones or a slow car would stop it, and stones only lie so far in that a car gets by on its own side.
  // who is early or late meets those that come AGAIN then. riders close behind each other go by the time of the first of them, so that they meet the same ones
  clocked(cars){const t=s=>reached(this.path,this.laps,s),way=this.way;let T=this.time;for(let i=0;i<4;i++)for(const f of this.party.friends||[]){const q=this.party.when?.(f.id,way);if(q<T-1e-6&&q>T-5)T=q}const late=this.laps?Math.round((T-t(START[0])+(START[0]-this.s)/UNDER)/AGAIN)*AGAIN:0;return cars.map(c=>({...c,t:t(c.at)+late}))}
  // on the first road, for a person: where one car is to be overtaken just as another comes the other way, only the first of them is there
  ease(){const k=this.now;if(this.ride>1||!k)return;const l=k.cars;k.cars=this.traffic.cars=l.map(c=>c.dir<0&&!c.lock&&l.some(q=>q.dir>0&&q.at===c.at)?{...c,at:-999}:c)}
  // close passes and whatever else was got past, each within CHAIN seconds of the one before, count once, twice, three times. slides don't: who brakes most would have the longest chain
  link(){this.chain=this.time-this.chainT<CHAIN?min(3,this.chain+1):1;this.chainT=this.time;return this.chain}
  // how near the wheels are to letting go, 0 to 1: folded up a moment before they do, upright only when hardly anything is left. the bend is felt six tenths of a second ahead, so that whoever sees it can still get up or throw a slide. he shakes, the camera shivers and the wheels chatter by this number: it is the only warning
  get strain(){if(this.crash||this.done||this.intro||this.air||this.wing)return 0;if(this.edge)return this.edge.strain;const v=this.v*this.v/(this.wx?.grip??1),x=v*max(...[0,.3,.6].map(t=>abs(this.path.at(this.s+this.v*t).k)));return mix(.6*sst(HOLDS[0]*.85,HOLDS[0]*1.25,x),sst(LETGO[0]*.8,LETGO[1]*.85,x)*(1-.75*mild(this.s+this.v*.6)),this.tuck)*(1-this.slideW)}   // where the road forgives it he hardly shakes: a warning has to mean something
  get guided(){return!this.manual&&this.s<(RUN.GUIDED??138)&&!this.mine}              // the first bend steers and slides by itself, keys only nudge it: nobody falls in the first two seconds. who has ridden before can take over at once (mine)
  get intro(){return!this.party&&!this.manual&&RUN.ENTRY!=='tuck'&&this.time<1.5&&this.s<START[0]+60}   // the opening slide holds itself until the rider is steered
  step(dt,inp){ // inp: steer -1..1 (right +), slide bool, tuck bool, side: force which hand goes down (+1 right)
    if(this.air)this.air.list=this.strapped?SNOW:TRICKS;
    const P=this.path,p=P.at(this.s),v=this.v,k=p.k;this.time+=dt;this.ps=this.s;if(this.safe>0)this.safe-=dt;if(this.shed){if((this.shed.t+=dt)>GONE)this.shed=null;else this.adrift(dt)}const W=this.wx;W?.step(dt,this);if(this.crash){this.crash+=dt;this.sprawl(dt);this.traffic.step(dt,this);if(!this.alone){this.rocks.step(dt,this);this.cones.step(dt,this)}this.mate?.step(dt);this.camera(dt);return}
    // over the line: up on the board, slowing down, on into the sun
    // the line. on a road of several rounds it is crossed at the end of each, and lines keeps the second of every time
    if(!this.done&&!this.endless&&this.way>FINISH+this.lines.length*(this.path.ring?this.path.ends.L:0)){const t=this.time-(this.way-FINISH-this.lines.length*(this.path.ring?this.path.ends.L:0))/v;this.lines.push(t);if(this.lines.length>=this.rounds){this.done={t};this.events.push(['finish'])}else this.events.push(['round',this.lines.length])}
    if(this.done){inp={steer:clamp((centre(this.s,this.u)-.4-this.u)*.5-this.vu*.5,-.6,.6)}}
    wings(this,dt,inp);   // the wing: its key, opening it in the air, and what it does over his head on the snow (wing.js)
    if(this.wing)return soar(this,dt,inp,p);const M=medium(this.s),half=extra(this.s);
    let steer=inp.steer,sl=inp.slide&&v>(this.edge?2:7);const fly=this.air?.big,B=this.bal;
    // off balance: the board goes where he tips, the hands do less, and nobody stays folded up
    if(B.on>0){if(B.step(dt,this,steer)){this.toss(thrown(this,0,0));if(this.crash){if(drop(this.s)>0)this.camera(dt);return}B.x=clamp(B.x,-.34,.34);B.y=clamp(B.y,-.34,.34);B.v*=.4;B.w*=.4}steer=clamp(steer*(1-.4*B.on)+B.x*1.2*B.on,-1,1);inp={...inp,tuck:inp.tuck&&B.on<.3}}if(fly){steer=0;sl=false;this.flick=this.down=0}
    // a tap throws the board out for a moment and pulls the line in, holding on is the long slide that burns speed. which of the two it was is known when the key comes up
    if(sl)this.down=this.down||this.time;else if(this.down){if(this.time-this.down<TAP&&this.held)this.flick=.40-(this.time-this.down);this.down=0}
    if(this.flick>0){this.flick-=dt;sl=v>7}
    // on snow the board is steered, not pushed (carve.js). C: that, or nothing on a road
    const C=snowy(this)?this.edge??=new Carve(this):this.edge=null;C?.keys(this,inp,dt);
    // up on the board the wind brakes and there is room to lean, folded up small it hardly does either
    this.tuck=ease(this.tuck,inp.tuck&&!sl?1:0,inp.tuck?4.5:3.4,dt);
    // which way to throw it: where the rider steers, else where the road goes
    let side=0;if(sl){if(!this.held)this.thrown=this.time;side=this.held||inp.side||(abs(steer)>.35?sign(steer):abs(P.at(this.s+9).k)>.004?sign(P.at(this.s+9).k):steer<0?-1:1);this.held=side}else this.held=0;
    const swung=side;if(C){if(inp.manual===false&&!swung)steer=clamp(steer+(1-abs(steer))*(k*v*1.22-1.2*C.way)/Carve.turn(v,this.tuck),-1,1);side=0;inp={...inp,tuck:false}}   // there he doesn't put a hand down, and how low he rides is told by stance.js
    // the body follows the key itself: this.tuck, which wind and steering go by, is eased already, and twice eased is late
    {const e=tillLip(this.s,this.v),calm=this.feel.flown&&this.feel.since<1.0;this.moves.step(dt,side,inp.tuck&&!sl&&e<-1.0&&!calm?0:1,!!this.done);if(e>-.17){this.moves.air=min(1,(this.moves.air||0)+dt/.30+dt/.28);this.moves.arms=min(1,(this.moves.arms||0)+dt/.55+dt/.45)}}const d=this.moves.depth;this.slideW=d;const sd=this.moves.clip?-1:1;
    if(C)this.slideW=C.skid;
    // turning force: carving holds a little under one g, less from a tuck, where there is no room to lean. a slide holds more and burns speed
    const need=v*v*k,grip=mix(holds(this.tuck,need,this.s)*M.grip,M.slide,d)*(W?.grip??1);// inp.manual: only the hands turn the board. let go, it rolls straight on, out of the bend if there is one. without it most of a bend is ridden by itself and the board lines up with the road, which is how the other riders are steered
    const own=!!inp.manual&&!this.done;let a=own?steer*mix(mix(9.6,6.6,this.tuck),14.5,d):-this.vu*mix(1.5,2.2,d)+need*mix(mix(.82,.70,this.tuck),.95,d)+steer*mix(mix(9.4,6.2,this.tuck),9.5,d);a=clamp(a,-grip,grip);
    // the first moment of any slide pulls the line in
    const j=this.held?this.time-this.thrown:9;if(j<TAP+.16&&(!own||steer*this.held>.15))a+=this.held*TIGHT*sst(0,.09,j)*(1-sst(TAP,TAP+.16,j));
    // close to the edge the tyres bite a little harder, but only for a rider who slides, or who is up on the board and steers back in. nobody else is saved
    const o=sign(this.u);if(this.vu*o>-.4)a-=o*sst(1.5,3.3,abs(this.u)-half)*max(own&&steer*o>-.2?0:EDGE[0]*d,steer*o<-.2?bites(this.tuck,this.s):0);
    // in the air nothing holds him and nothing carries him out: he goes the way he left the ground, gently back toward the middle
    const all=free(this);if(fly){a=0;this.vu=all?this.vu-k*v*v*dt:ease(this.vu,clamp(-this.u*.6,-1.2,1.2),2.4,dt)}
    if(C)a=need+C.force(this,dt,steer,swung,p,fly);
    this.acc=a;const u0=this.u;if(!fly)this.vu+=(a-need+(this.done?0:W?.side||0))*dt;this.u+=this.vu*dt;
    const pull=(all&&C?C.pull:G*(p.g+dip(this.s))*2.9*(RUN.PULL||1))-M.rub,drag=(mix(DRAG[0],DRAG[1]*(this.small||1),this.tuck)+M.wind)*v*v,scrub=d*(1.2+.30*v)*(W?.brake??1)*M.scrub;this.v=this.done?ease(v,15,.9,dt):max(3,v+(pull-drag-scrub-(abs(a)>5?.5:0)-1.6*B.on+(this.push||0)+(this.alone&&!this.fair||fly?0:(this.flow??=new Flow()).step(dt,this,inp.flow,inp.auto))+(W?.head||0))*dt);
    if(this.rush)paid(this,dt);   // what a good landing gives him (wing.js)
    const s0=this.s;if(!this.done)this.top=max(this.top,this.v);this.s+=this.v*cos(atan2(this.vu,this.v))*dt/max(.6,1-k*this.u);
    if(C){this.v=max(3,this.v-C.drag*dt);if(!fly)this.vu=this.v*sin(C.way);this.s=s0+this.v*cos(C.way)*dt/max(.6,1-k*this.u)}
    if(RUN.GATE&&s0<RUN.GATE&&this.s>=RUN.GATE&&!this.alone)this.events.push(['gate','snow']);
    if(all){lie(this,dt);if(!fly)this.v+=skates(this,sl)*dt}if(lip(this,s0)||all&&!this.done&&edged(this)&&!this.air?.turn&&!this.air?.free&&!this.low){// he has gone on by one step already, and over the edge the ground is fifty metres lower: he himself stays as high as he was
      if(all)this.y+=P.at(s0).z-P.at(this.s).z+bed(s0,u0)-bed(this.s,this.u)+(this.air?this.vz??0:this.rise??-p.g*v)*dt;this.launch()}else if(this.lift(dt,inp,s0,u0))return;
    this.lean=ease(this.lean,clamp(atan2(a,G)*(1-sst(0,.85,d)),-.52,.52),mix(7,14,d),dt);this.slip=atan2(this.vu,this.v);
    C?.show(this,dt);
    this.gaze=ease(this.gaze,clamp((P.at(this.s+24).h-p.h)*.55-this.slip,-.42,.42),3.2,dt);this.feel.step(dt,this);
    if(this.chain&&this.time-this.chainT>CHAIN)this.chain=0;
    if(d>.5){this.slideM+=this.v*dt;this.slideRun+=this.v*dt;const q=this.v*dt*worth(this.v,need)*(W?.pay??1);this.score+=q;this.runPts+=q;this.slides+=q}else if(d<.05&&this.slideRun){this.lastRun=[this.slideRun,this.runPts];this.slideRun=this.runPts=0}
    // edges: nothing holds the rider in. a warning shiver on the white line, and the first wheel in the gravel ends the ride
    const e=C?C.beside(this):abs(this.u)-RHW-extra(this.s);if(e>-.28)this.hit=max(this.hit||0,.10+.5*(e+.28));if(e>.20&&(!this.air||all&&(abs(this.u)>RUN.reach+3||C?.into&&C.into!=='over the rim'))&&!this.wing){this.tumble();if(C?.into&&this.fall)this.fall.rock={what:C.into};if(drop(this.s)>0)this.camera(dt);return}
    if(RUN.GATES&&this.s>RUN.GATE&&heads(this,dt))return;
    this.traffic.step(dt,this);if(!this.alone){this.rocks.step(dt,this);for(const h of this.rocks.hits)if(!h.told){h.told=1;if(!h.roll)this.events.push(['stone',h])}
      // a pebble rattles the board and costs a little speed, anything the size of a fist stops it dead
      const q=this.crash?null:this.rocks.touch(this);if(q){q.met=1;if(q.r>.125&&!this.done){this.tumble();this.fall.rock=q;}else{this.v*=.98;this.hit=max(this.hit||0,.5);this.events.push(['knock',.3])}}
      const b=this.birds;if(b){if(b.age>=0)b.age+=dt;else if(b.s-this.s<max(30,this.v*1.95)&&b.s>this.s-20||b.s-this.s<75&&this.traffic.list.some(q=>q.v>1&&abs(q.s-b.s)<20)){b.age=0;if(abs(b.s-this.s)<60)this.events.push(['birds'])}if(b.age>6||this.s>b.s+30)this.birds=null}
      if(!this.crash){this.cones.step(dt,this);for(const w of this.parts)if(!w.past&&this.s>w.site.at+(w.site.len||9)){w.past=true;const pts=(w.kind==='works'?200:250)*this.link();this.score+=pts;this.passes+=pts;this.events.push(['clear',w.kind,pts])}}else this.cones.step(dt,this)}
    this.mate?.step(dt);this.camera(dt)}
  // up and down: over a ramp or a bump, off it into the air, and back on the road. up: how fast the ground itself comes up against the line of the path, as it does on the floor under a flight: from there it is told whether he leaves it and whether he is down again. y: how high the wheels are over the bare road, vy: how fast that grows. inp.trick: a trick begun in this moment (tricks.js), inp.hold: its key is still down. says whether it ended in a fall
  lift(dt,inp,s0,u0){const R=this.ramps;if(!R)return false;let A=this.air;const q=R.on(this.s,this.u);const F=drop(this.s),q_=dip(this.s);let up=q_?-q_*(this.s-s0)/dt:0;let h=(q?R.high(this.s,this.u):0)-F;const all=free(this);if(all&&!A)this.vz=undefined;
    // the side of a ramp is a wall: whoever comes against it from the lane slides along it
    if(q&&!A&&h-this.y>.10&&abs(u0-q.u)>q.w){this.u=q.u+sign(u0-q.u)*(q.w+.02);this.vu*=-.2;this.hit=max(this.hit||0,.3);h=-F}
    const tilt=x=>clamp(Math.atan(x),-.42,.42);
    // slower than this nobody gets over the car behind it: such a ramp gives a push
    if(q?.kind==='over'&&this.v<14)this.v=min(14,this.v+18*dt);
    if(!A&&all&&leaves(this,dt)){this.y=h+.02;this.vz=this.rise;this.vy=0;this.flung=until(this)>.55;this.hop=true}
    if(!A){const free=this.y+this.vy*dt-FALL*dt*dt/2,l=this.lip,was=R.on(s0,u0)||(l&&this.s>l.s&&this.s-l.s-l.len<1.6?l:undefined);if(q)this.lip=q;   // lip: the ramp he was on last. a friend is moved to where he says he is, which may be just past it
      if(this.hop||free>h+1e-3&&(this.vy-up>1.5||this.y-h+up*dt>.07)){const hop=this.hop;const big=!!was&&!was.little||!!this.flung;this.flung=false;A=this.air=new Jump(1,big,(this.jumps*1.93+this.feel.k.seed*2.1)%6.28);A.list=this.strapped?SNOW:TRICKS;if(was)this.vy=min(this.vy,was.up)+(big&&this.edge?this.edge.push(this,this.vy):0);this.hop=false;if(all){this.vz=hop?this.rise:this.vy+climb(this);this.rise=undefined}this.jumps++;if(!this.alone&&big)this.thuds.push(1.5);if(!this.alone)this.events.push(['jump',big])}
      else{const w=R.slope(this.s,this.u)*this.v;this.vy=q?w:up;this.y=h;this.pitch=ease(this.pitch,tilt(q?R.slope(this.s,this.u):q_?-q_:0),30,dt);this.moves.air=max(0,(this.moves.air||0)-dt/.30);this.moves.arms=max(0,(this.moves.arms||0)-dt/.45);return false}}
    // the road falls away ever more steeply over a crest, and comes up in a dip. on the mountain he flies as a stone does (peak-ride.js)
    if(all)up=0;   // there his way up and down is counted against the ground itself, wherever it leads
    if(A.free)plunge(this,A,dt);   // he has let go of the wing (wing.js)
    const g=clamp((this.path.at(this.s+1).g-this.path.at(this.s-1).g)/2*this.v*this.v,-3,3)-FALL;if(all)falls(this,dt,s0,u0);else{this.vy+=g*dt;this.y+=this.vy*dt}A.top=max(A.top,this.y+(all?F:0));
    const room=A.room||0,left=all?max(.05,until(this,FALL)-room):(this.vy+sqrt(max(0,this.vy*this.vy+2*FALL*max(0,this.y))))/FALL;A.left=left;if(!A.t)A.T=left;if(inp.trick&&A.press(inp.trick,left))this.took=(this.took||0)+1;if(inp.again)A.on(left);A.step(dt,left,!!inp.hold);{const x=A.grab?.w||0;this.moves.tight=max(.30*x*x*(3-2*x),.88*A.fold)}
    this.moves.air=min(1,(this.moves.air||0)+dt/(A.big?.12:.24));this.moves.arms=min(1,(this.moves.arms||0)+dt/.55);this.pitch=ease(this.pitch,left>.35?.02:0,left>.35?1.3:7,dt);
    // head first into the road, before the wheels are anywhere near it
    const b=A.body,low=b?this.y-h+.72+.80*(1-(1-cos(b.a))*(1-b.axis[2]**2)):1;if(low<.12&&this.vy<up&&!this.alone){this.spill();return true}
    // he was told a moment early that the ground falls away: until it does the board stays on it
    if(all&&this.y<=h+.01&&A.t<.2&&!flightAt(this.s)){this.y=h+.01;this.vz=max(this.vz,climb(this));this.vy=0;return false}
    if(this.y<=h&&(this.vy<up||up&&this.vy<=up+.01||all&&this.y<h-.25)){const hard=max(0,up-this.vy),l=landed(this,A,A.land()),how_=all?lands(this,this.vy):0;if(how_===2&&!this.alone){this.spill();if(this.fall&&!l.names.length){this.fall.trick=false;this.fall.rock={what:'too hard'}}return true}if(how_)l.how=max(l.how,1);if(l.how===2&&!this.alone){this.spill();return true}
      const was=A.turn&&A.big&&this.ski&&this.turned();this.air=null;this.vz=undefined;this.y=h;this.vy=0;if(was)this.soft=apart(was,this.root(),this.time);this.feel.thump=(all?min(hard,8):hard)*(l.how?1.5:1);this.hit=max(this.hit||0,min(.55,hard*.055)*(l.how?1.5:1));this.landed=this.time;if(!this.alone)this.thuds.push(hard*(A.big?1:.45));
      if(this.fair&&!A.free){if(l.how)this.v*=.93;else if(l.names.length)this.v=min(42,this.v+1.3)}
      if(!this.alone){if(l.pts&&!this.done){l.pts*=this.link();this.score+=l.pts;this.passes+=l.pts}if(A.free);/* what that gives or takes is told in landed */else if(l.how)this.v*=.93;else if(l.names.length)this.v=min(42,this.v+1.3)}
      // a trick landed clean fills the flow, the harder the more
      if(!this.alone&&l.names.length&&!l.how)this.flow?.add(this,min(.34,.08+l.pts/4500)*(RUN.GATES?1.6:1));
      if(!this.alone)this.events.push(['land',{...l,hard}])}
    return false}
  // over the lip: from here on only the air holds him (wing.js)
  launch(){if(this.byHand)falls_(this);else open(this,true)}
  // what is drawn of the wing: where its lines meet, between his shoulders, the way it hangs in the air and how far it is open. once he is down, or off, it floats away behind him
  canopy(){const F=this.wing,q=this.shed,K=this.kite;   // thin: seen from behind the lines of a small wing end in nothing over the picture, so they go (sail.js)
    if(F){const a=this.airy(F.bank*sst(.9,1.6,F.t),F.nose*sst(1,2,F.t)+lay(F.t));return spun({P:this.hold_(),r:a.r,f:a.f,up:a.up,sail:F.sail??=new Sail(this.feel.k.seed),t:F.t,open:max(.05,F.open0),size:F.size},spin(this))}
    if(K){const a=this.airy(K.bank||0,mix(K.F.nose,.06,sst(0,.5,K.t)));return{P:this.hold_(),r:a.r,f:a.f,up:a.up,sail:K.F.sail??=new Sail(this.feel.k.seed),t:mix(1.95,1.75,sst(.1,.35,K.t)),open:1,size:K.F.size,thin:sst(.3,.9,K.t)}}   // small over his head on the snow. its handles are back on the straps
    return q?{P:q.P,r:q.r,f:q.f,up:q.up,sail:q.sail,size:q.size,floor:q.floor,fall:q.fall,t:9,open:max(.05,1-sst(.1,.9,q.t)),thin:+!!q.plain}:null}
  // where its lines meet: over the place his feet are reckoned at. this point goes its even way, and he swings under it
  hold_(){const r=this.root();return[r.P[0],r.P[1],r.P[2]+HANG*(RIDERS[this.who]||RIDERS.me).size[2]]}
  // lets go of it
  drop_(){const air=!!this.wing,at=this.canopy(),was=air?this.hung():this.root(),p=this.path.at(this.s),h=p.h+this.slip;if(at)this.shed={...at,t:0,s:this.s,u:this.u,was:{f:was.f,up:was.up},v:[sin(h)*this.v*.92,cos(h)*this.v*.92,-p.g*this.v+4],plain:!air};this.kite=null;if(air){this.wing=this.edge=null;this.soft=apart(was,this.root(),this.time)}}
  // the wing without him: the air stops it at once, it goes up a little, falls over backwards, crumples, and lies in the snow
  adrift(dt){const q=this.shed,k=1-Math.exp(-dt*2.4);q.v[0]-=q.v[0]*k;q.v[1]-=q.v[1]*k;q.v[2]+=(-2.5-q.v[2])*(1-Math.exp(-dt*(q.t<.35?1.2:3)));const was=q.P;q.P=q.P.map((x,i)=>x+q.v[i]*dt);q.s+=Math.hypot(q.v[0],q.v[1])*dt;{const p=this.path.at(q.s),g=p.g+drop(q.s+.5)-drop(q.s-.5);q.floor=p.z-drop(q.s);q.fall=[-g*sin(p.h),-g*cos(p.h)]}if(q.P[2]<q.floor+.15)q.P[2]=q.floor+.15;
    // it tips back over its tail and a little to one side
    const a=dt*.9*sst(.05,.5,q.t)*(1-sst(1.1,1.9,q.t)),b=a*.35,turn=(x,y,c)=>[add(mul(x,cos(c)),mul(y,sin(c))),sub(mul(y,cos(c)),mul(x,sin(c)))];[q.f,q.up]=turn(q.f,q.up,a);[q.r,q.up]=turn(q.r,q.up,-b);q.sail.step(dt,{t:9,brake:[0,0],v:Math.hypot(...q.v)+6,shed:q.t})}
  // three directions in the air: heading as he goes, tipped to the right by b, nose up by a
  airy(b,a){const h=this.path.at(this.s).h+this.slip,R=[cos(h),-sin(h),0],f=[sin(h)*cos(a),cos(h)*cos(a),sin(a)],u=cross(R,f);return{f,r:sub(mul(R,cos(b)),mul(u,sin(b))),up:add(mul(u,cos(b)),mul(R,sin(b)))}}
  // he hangs under it and swings after it, feet and board with him
  hung(){const F=this.wing,r=this.root(),k=sst(.05,2.2,this.y+drop(this.s)),a=this.airy(F.roll*k,(F.nod*sst(1.6,2.6,F.t)+curve(NOD,F.t)*(F.quick?.3:1))*k),w=sst(.02,.45,F.age),b=F.was||r;if(F.was)r.P=add(r.P,mul(F.was.d,1-w));   // was: how he hung in the air before he opened it
    const f=nrm(add(mul(b.f,1-w),mul(a.f,w))),up0=add(mul(b.up,1-w),mul(a.up,w)),R=nrm(cross(f,up0)),up=cross(R,f),z=HANG*(RIDERS[this.who]||RIDERS.me).size[2],P=add(r.P,mul(sub([0,0,z],mul(up,z)),w*k));return spun({...r,P,r:R,f,up,m:new Float32Array([...R,0,...f,0,...up,0,...P,1])},spin(this))}   // and all of it turns over in a roll or a loop
  // on snow: the board has no wheels there
  get ski(){return!!RUN.GATE&&this.s>RUN.GATE+5}
  // the boots are in the bindings, or will be before he is down again: from the ramp at the gate on (board.js, tricks.js)
  get strapped(){return!!RUN.KIT&&this.s>RUN.GATE-14}
  get snow(){return medium(this.s)!==ROAD}
  // he comes down in the middle of a trick
  spill(){this.tumble();this.fall.trick=true}
  // off balance for good. the player falls; what others do about it is up to them (Mate, friends.js)
  toss(q){this.tumble(null,q)}
  // somebody has bumped into the player: it is seen, felt in the hand that holds the camera, and heard
  felt(c,who=''){this.by_=who;this.hit=max(this.hit||0,.16+.34*min(1,c.dv/1.4));if(c.fresh)this.events.push(['bump',min(1,.25+c.dv/1.6)])}
  get tilt(){return over_(this.feel)+this.bal.lean}
  // off the board: into the gravel, or into a car. the body then moves by itself (fall.js) and this place on the road follows it
  // shove: the push that did it (contact.js, thrown)
  tumble(by=null,shove=null){const p=this.path.at(this.s),h=p.h+this.slip,o=sign(this.u)||1;this.crash=1e-3;this.hit=1;this.knock=0;
    this.fall={floor:!!flightAt(this.s)&&this.y+drop(this.s)<5,by,s:this.s,u:this.u,v:[sin(h)*this.v,cos(h)*this.v,-p.g*this.v],out:[cos(p.h)*o,-sin(p.h)*o,0],car:by?[sin(p.h)*by.v*by.dir,cos(p.h)*by.v*by.dir,0]:null,root:this.turned(),cur:this.moves.cursors(),life:this.life(),lean:this.tilt,low:this.slideW,P:null,V:null,shove};
    // out of the air: it goes on up or down as it was, and turns on
    const A=this.air;if(A||this.wing||this.y>.05){const f=this.fall,b=A?.turn&&A.body,r=this.root();f.v[2]+=this.vy;f.free=true;if(b){const w=2*PI*A.turn.rate/A.turn.q.secs*.8;f.turn=add(add(mul(r.r,b.axis[0]*w),mul(r.f,b.axis[1]*w)),mul(r.up,b.axis[2]*w))}else if(A?.turn){const q=A.turn.q,w=2*PI*A.turn.rate/q.secs*.8;f.spin=add(mul(r.up,q.yaw*w),mul(r.f,q.roll*w))}this.air=null;if(this.wing){f.wing=this.wing;this.drop_()}}
    if(this.kite)this.drop_();
    this.events.push(['crash',by])}
  // far down the bank, or so deep inside a hairpin that the road is no longer a place to look from
  // why he went off the road, for whoever hasn't learnt it yet: 'fast' for the bend, or 'cut' it on the inside. nothing on a straight, and nothing for cars and stones, which can be seen
  get why(){if(!this.crash||this.fall?.by||this.fall?.rock||this.fall?.shove)return'';let k=0;for(let a=-14;a<8;a+=2){const q=this.path.at(this.s+a).k;if(abs(q)>abs(k))k=q}return abs(k)<.006?'':this.u*k>0?'cut':this.v*this.v*abs(k)>5?'fast':''}
  get gone(){if(RUN.lay&&this.s>RUN.GATE)return abs(this.u)>RUN.reach+8;return this.u<-30||this.u*this.path.at(this.s).k>.6}
  // how fast time runs in a crash: slow while he comes off the board and flies, back to its own pace as he rolls, and held for a moment at a hard knock
  get slowed(){if(!this.crash)return 1;const t=this.crash,f=this.fall,k=this.knock||0;return min(mix(1,.34,sst(.02,.13,t)*(1-sst(.42,1.15,t))),mix(1,.42,k))}
  sprawl(dt){const f=this.fall;this.knock=max(0,(this.knock||0)-dt/.16);if(f.P){for(let i=0;i<2;i++){const q=this.path.at(this.s),x=f.P[0]-q.x,y=f.P[1]-q.y;this.s+=clamp(x*sin(q.h)+y*cos(q.h),-20*dt,20*dt);this.u=x*cos(q.h)-y*sin(q.h)}this.v=Math.hypot(...f.V);f.off=abs(this.u);
      // every hard knock shakes the camera and is heard. the fall is over once the body has lain still for a moment
      const j=f.sim?.jolt||0;if(j>.25){if(j>.62&&this.crash-(f.held||0)>.5){f.held=this.crash;this.knock=sst(.55,1,j)*(1-sst(1.8,3,this.crash))}this.hit=max(this.hit||0,.95*j);this.events.push(['knock',j])}if(f.sim)f.sim.jolt=0;f.still=this.v<.9&&(f.sim?.rest??1)>.95?(f.still||0)+dt:0}
    else{this.v=max(0,this.v-(6+(f.by?40:0))*dt);this.s+=this.v*dt}
    this.slideW=ease(this.slideW,0,3,dt);this.lean=ease(this.lean,0,3,dt)}
  camera(dt){this.cam.eye=want(this,this.cam.eye,dt);this.cam.room=VIEW.room;this.cam.lens=VIEW.lens;
    this.cam.near=close(this,this.cam.near,dt);
    // a fall is watched from the road beside it. the body slows and the camera does not at once, so it comes closer. when the body goes far down the bank the camera goes after it: never farther off than REACH,
    // high enough to see it over the ground, and zoomed so that it stays about the same size
    if(this.crash){fallen(this,dt);const c=this.cam,P=this.path,B=this.fall.P||this.root().P,V=this.fall.V||[0,0,0];c.lv=ease(c.lv,.3,3,dt);c.back=ease(c.back,this.fall.by?4.8:3.0,this.fall.by?6:2.6,dt);c.side=ease(c.side,0,2.6,dt);c.roll=ease(c.roll,0,2.5,dt);c.turn=ease(c.turn||0,0,4,dt);
      if(!c.at){const e=RHW+.3+extra(c.s),a=place(P,c.s,clamp(c.u,-e,e),0);if(this.fall.wing||RUN.lay)c.z=a[2]+(c.y||0);c.at=[a[0],a[1]];c.vel=[V[0],V[1]]}
      const q=P.at(this.s),S=sin(q.h),C=cos(q.h),lat=RUN.lay&&this.s>RUN.GATE?0:clamp(this.u*.62,-RHW+1,RHW-1)-this.u,o=[-S*c.back+C*lat,-C*c.back-S*lat],far=Math.hypot(...o),k=far>REACH?REACH/far:1,w=[0,0];
      for(let i=0;i<2;i++){c.vel[i]=ease(c.vel[i],V[i],8,dt);c.at[i]+=c.vel[i]*dt;c.at[i]=ease(c.at[i],B[i]+o[i]*k,2.8,dt)}
      // where that is beside the road: not inside the rock, and how high the ground is there
      const land=(x,y)=>{let s=c.s;for(let i=0;i<2;i++){const p=P.at(s);s+=clamp((x-p.x)*sin(p.h)+(y-p.y)*cos(p.h),-4,4)}const p=P.at(s),u=(x-p.x)*cos(p.h)-(y-p.y)*sin(p.h);return[s,u,p.z+(abs(u)<RHW&&!RUN.lay?crown(u)-drop(s):profile(s,u))]};
      let[s,u,z]=land(...c.at);c.s=s;const T=this.fall.sim?.wall;if(T){const l=T[u>0?'R':'L'],m=(P.under(s)>0?BORE:l[clamp(round(s/2),0,l.length-1)])-.7;if(abs(u)>m&&m>0){const p=P.at(s),d=(abs(u)-m)*sign(u);c.at[0]-=cos(p.h)*d;c.at[1]+=sin(p.h)*d;u-=d;z=land(...c.at)[2]}}c.u=u;
      // it steps around trunks, poles and signs, both those it would stand against and those between it and the body, and looks up to half a second ahead, since it flies along with the body
      const A=c.at,lx=B[0]-A[0],ly=B[1]-A[1],L=Math.hypot(lx,ly)||1;
      for(const T of this.fall.sim?.things||[]){if(abs(A[0]-T[0])>16||abs(A[1]-T[1])>16||T[3]<z+c.up-.6)continue;let m=0,wx=0,wy=0;for(const t of[0,.15,.3,.45]){const x=A[0]+V[0]*t-T[0],y=A[1]+V[1]*t-T[1],a=clamp(-(x*lx+y*ly)/L,0,L-.6),px=x+lx/L*a,py=y+ly/L*a,d=Math.hypot(px,py)||1e-3,room=T[4]+mix(1.15,.3,a/L),k=(room-d)/max(.35,1-a/L)*(1-t);if(k>m){m=k;wx=px/d*k;wy=py/d*k}}w[0]+=wx;w[1]+=wy}
      // all of him stays in the picture until he lies still: from helmet to shoes, wherever he is thrown. first the aim gives way, and only what is still outside then opens the view a little
      {const N=this.fall.sim?.N,q=c.seen;let go=0,wide=1;if(N&&q){let lo=9,hi=-9,sd=0;for(const p of Object.values(N)){const d=sub(p.x,q.at),z=max(.6,dot(d,q.f)),y=dot(d,q.U)/z/q.T,e=(p.r+.05)/z/q.T;lo=min(lo,y-e);hi=max(hi,y+e);sd=max(sd,abs(dot(d,q.R))/z/q.T*.5625+e)}
        const half=(hi-lo)/2;wide=clamp(max(half/.86,sd/.92),1,1.7);go=half>.86?(hi+lo)/2:lo<-.90?lo+.90:hi>.82?hi-.82:0}
        c.aim=ease(c.aim||0,clamp(go,-1.2,1.2),abs(go)>abs(c.aim||0)?16:3,dt);c.wide=ease(c.wide||1,wide,wide>(c.wide||1)?12:1.6,dt)}
      {const q=Math.hypot(...w),k=q>1.8?1.8/q:1;c.av=[0,1].map(i=>ease(c.av?.[i]||0,w[i]*k,6,dt))}
      let up=(this.fall.by?1.25:1.02)+.25*clamp(L-2.6,0,2.4);for(const k of[.2,.35,.5,.65,.8]){const g=land(A[0]+lx*k,A[1]+ly*k)[2];up=max(up,(g+.34-(B[2]+.1)*k)/(1-k)-z)}c.up=ease(c.up,min(up,3.6),up>c.up?5:2.4,dt);c.z=ease(c.z??z,RUN.drop?max(z,B[2]-.5):z,9,dt);
      const D=Math.hypot(A[0]+c.av[0]-B[0],A[1]+c.av[1]-B[1],c.z+c.up-B[2]);c.fov=ease(c.fov,clamp(114.6*Math.atan(1.5/D),24,54),2.4,dt);
      c.hit=ease(c.hit||0,0,5,dt);if(this.hit){c.hit=max(c.hit,this.hit);this.hit=0}return}
    const c=this.cam,d=this.slideW,k=this.path.at(this.s+4).k,[side,up,back]=fly(this.s);
    // how much of a bend is coming up in the next second and a half: the camera then moves in behind the rider and turns to where the road goes, before the rider gets there
    let b=0;for(let a=-3;a<this.v*1.5;a+=3)b=max(b,abs(this.path.at(this.s+a).k)*(a>this.v?1.5-a/this.v/2*1:1));c.bend=ease(c.bend||0,sst(1/150,1/70,b),3.2,dt);
    const o=this.intro?1:0;c.lv=ease(c.lv,o?0:1,1.6,dt);c.back=ease(c.back,mix(mix(back+OPENING.room+.022*(this.v-18)+.55*(1-this.tuck)+.55*(this.flow?.on||0)+1.5*(c.fly||0),3.55+OPENING.room*.6,d),OPENING.back,o),2.6,dt);c.s=this.s-c.back;c.side=ease(c.side,side*(1-d)*(1-.62*c.bend),2.6,dt);
    // it keeps up with the rider: aimed a little ahead of the sideways move, so that nothing trails behind
    const own=centre(this.s,this.u),in_=clamp(this.u-own,-14,14);c.u=ease(c.u,this.u-in_+(in_+this.vu*.13)*mix(.94,.80,o)-k*16*.35-.30*d*sign(k||1)+c.side,mix(8,3.4,o),dt);c.up=ease(c.up,mix(mix(up+.12*(1-this.tuck),.94,d),OPENING.up,o),mix(1.7,2.4,o),dt);
    // whoever flies is looked at from farther back, and the camera goes up with them, though not all the way: they stand against the sky, over the road they left
    // on a long flight it swings out to the side as well, so that one sees him against the road far below
    c.high=ease(c.high||0,this.wing&&this.wing.t>.5?1:0,this.wing?1.7:1.1,dt);c.fly=ease(c.fly||0,this.air?.big?1:0,this.air?4.5:2.2,dt);{const y=this.wing||drop(this.s)?this.y:this.y-min(this.y*.36,.95);c.y=ease(c.y||0,y,y>(c.y||0)?12:7,dt)}c.arc=ease(c.arc||0,this.air?.big&&(this.air.left||0)>.45?1.7*sst(1.1,2.2,this.air.T)*(this.u>0?-1:1):0,this.air?1.9:2.6,dt);
    const fl=this.flow?.on||0;c.roll=ease(c.roll,-.055*k*44-(this.wing?.38:.12)*this.lean*(1-d),2.6,dt);c.fov=ease(c.fov,mix(61,75,sst(12,38,this.v))+2*d+7*fl,fl>.3?3.2:1.5,dt);c.look=ease(c.look,clamp(k*30,-1,1),2.5,dt);this.look(dt,o);
    this.edge?.film(this,c,dt);
    c.hit=max(ease(c.hit||0,0,5,dt),.36*this.strain);if(this.hit){c.hit=max(c.hit,this.hit);this.hit=0}this.hold(dt)}
  // somebody rides behind with the camera in his hand. all of it is kept in c.h, which only view() reads: Nico keeps clear of the line from c.s and c.u through the rider, so those stay what the ride makes of them
  hold(dt){const K=GRASP[HAND.k]||0,Q=ROUGH[HAND.k],c=this.cam;if(!K){c.h=null;return}
    const P=this.path,t=this.time,v=this.v,d=this.slideW,q=sst(8,27,v),on=c.lv,h=c.h=c.h||{v,gap:0,x:0,z:0,nod:0,yaw:0,tip:0,gust:0,in:0,low:0,wide:0,turn:0,road:0,step:0,off:[0,0,0]};
    // a weight on a spring, pushed: f swings a second, z how soon they die away
    const swing=(k,push,f,z)=>{const w=2*PI*f,V=k+'_';h[V]=(h[V]||0)+(push-w*w*h[k]-2*z*w*(h[V]||0))*dt;h[k]+=h[V]*dt},kick=(k,x)=>{h[k+'_']=(h[k+'_']||0)+x};
    // he gets away while he gains speed and is caught up with while he brakes, both a moment late
    const acc=(v-h.v)/dt;h.v=v;swing('gap',1.9*K*Math.tanh(acc/3.2),.27,.62);
    // the road comes through to the hand: a small knock every few metres, a harder one now and then
    const i=Math.floor(this.s/5.5);if(i!==h.step){h.step=i;const a=sin(i*91.7)*43758.5453,r=a-Math.floor(a),b=sin(i*47.3)*24634.633,e=b-Math.floor(b),j=Q*q*(r>.86?1:.42*r);kick('nod',.11*j);kick('z',-.10*j);kick('tip',.13*j*(e-.5));kick('yaw',.06*j*(e-.5))}
    // a car that rips past pushes the air before it and drags some behind: away from it, then back
    let w=0;const cs=c.s+h.in*c.back;for(const o of this.traffic.list){const a=(o.s-cs)/3,r=abs(v-o.v*o.dir);if(o.parked||abs(a)>3||r<4)continue;const e=Math.exp(-a*a)*(r/40)**2/max(.8,abs(o.u-c.u)-.6);w+=sign(c.u-o.u)*e*(a>0?1:-.35);h.gust=max(h.gust,min(1,1.5*e))}
    h.gust=ease(h.gust,0,3.2,dt);swing('x',16*K*w,1.1,.42);swing('yaw',-2.8*K*w,1.7,.30);swing('tip',5*K*w,1.5,.32);swing('nod',0,4.6,.26);swing('z',0,3.4,.32);
    // the way into a bend: he looks to where the road goes a second and a half ahead, sooner than the rider
    {const L=clamp(v*1.45,18,44),a=place(P,c.s,c.u),b=place(P,this.s+L,this.onto(L)),p=P.at(this.s+2).h;let u=atan2(b[0]-a[0],b[1]-a[1])-p;u-=2*PI*round(u/2/PI);let m=0;for(let a=0;a<v*2;a+=4)m=max(m,abs(P.at(this.s+a).k));h.turn=ease(h.turn,on*sst(1/170,1/75,m)*clamp(u*.62-c.turn,-.13,.13),3.4,dt)}
    h.in=ease(h.in,on*min(.36,.25*q+.05*d+.03*(K-1)),2.2,dt);h.low=ease(h.low,on*(.13*d*clamp((c.up-.55)/.4,0,1)-.08*q),2.4,dt);h.wide=ease(h.wide,on*(9*sst(11,28,v)-2*d)*mix(1,K,.5),1.3,dt);
    // low in a slide, and at speed a hand higher than it would be, so that he sees past the back in front of him: to the inner side of the next bend and to whoever rides ahead (test/eye.mjs --rides counts it)
    // where that puts the camera: along the line to the rider, hardly ever nearer than two and a half metres, farther back while he holds it high, and beside it. nearer, the board would leave the picture and the view would have to dip after it
    const near=2.5+1.4*sst(1.0,1.4,c.up-h.low),D=c.back*(1-h.in)+(h.gap+.9*K*q*wob(t,36,.13))*on,x=1-(near+.3*Math.log(1+Math.exp((D-near)/.3)))/c.back*on-(1-on)*(D/c.back),m=K*on*mix(.4,1,q),E=extra(c.s),A=place(P,c.s,clamp(c.u,-RHW-.3-E,RHW+.3+E),0),B=place(P,c.s+x*c.back,clamp(mix(c.u,this.u,x)+h.x+m*(.62*wob(t,21,.15)+.10*wob(t,22,.5)),-RHW-.2-E,RHW+.2+E),0);
    h.off=sub(B,A);h.off[2]+=h.z-h.low+m*.05*wob(t,23,.33)+on*Q*.006*wob(t,24,1.7);
    // the hand itself: it drifts, it corrects, it trembles. nothing of it is faster than thirty pictures a second can show
    const g=Q*on*mix(.4,1,q)*(1+.9*d)*(1+1.8*h.gust);h.a=[h.yaw+m*.034*wob(t,25,.24)+g*(.0085*wob(t,26,.9)+.0016*wob(t,27,2.7)+.0006*wob(t,28,6.1)),h.nod+m*.010*wob(t,29,.3)+g*(.0045*wob(t,30,1.1)+.0014*wob(t,31,2.9)+.0008*wob(t,32,6.4)),h.tip+m*.016*wob(t,33,.35)+g*(.0045*wob(t,34,1.3)+.0012*wob(t,35,4.1))-(K-1)*on*1.5*(.040*P.at(this.s+4).k*44+.055*this.lean)];
    // he looks down the road, to where it is in a second and a third, about as much as at the rider: so the rider wanders through the picture, and a bend opens before it is reached
    {const b=place(P,this.s+clamp(v*1.35,18,40),this.onto(clamp(v*1.35,18,40)));h.far=atan2(b[0]-A[0]-h.off[0],b[1]-A[1]-h.off[1]);h.road=ease(h.road,.5*on,1.6,dt)}}
  // how far across the way lies so many metres ahead: 0 on a road, where he is on a mountain that is all ground, along the lane as far as he is on it
  onto(L){if(!RUN.lay||this.s<=RUN.GATE)return 0;const q=RUN.lane(this.s,this.u),k=sst(-3,1,q.ins);return this.u+mix(L*Math.tan(clamp(this.slip,-.9,.9)),(RUN.lane(this.s+L,this.u+L*q.tan).ins>-6?RUN.lane(this.s+L,this.u+L*q.tan).c:this.u+L*q.tan)-this.u,k)}
  // the turn, to the right, that brings the road two thirds of a second to a second ahead toward the middle of the picture. only in bends: on a straight the picture stays as it was
  look(dt,o){const c=this.cam,P=this.path,a=place(P,c.s,c.u),L=clamp(this.v*.9,12,28),q=place(P,this.s+L,RUN.lay&&this.s>RUN.GATE?mix(this.onto(L),c.u,.5):c.u*.5),t=atan2(q[0]-a[0],q[1]-a[1])-P.at(this.s+2).h;
    c.turn=ease(c.turn||0,(1-o)*c.bend*clamp((t-2*PI*round(t/2/PI))*TURN,-.36,.36),5,dt)}
  // what his body does on top of the clip that runs (motion.js)
  life(){const l=this.bal.sway(this.feel.life(this));return this.edge?posed(l,this):l}
  // where the rider's own frame sits in the world
  // the three directions stand exactly at right angles. a fall keeps this frame while the body slides on, and half a degree off had put him 30 cm into the bank after 40 m
  root(){const p=this.path.at(this.s),P=place(this.path,this.s,this.u,bed(this.s,this.u)+this.y+bank(this)),o=this.slip+(this.edge?this.edge.aside(this):0),h=p.h+o,W=this.ground_(p),f=nrm([sin(h),cos(h),Math.tan(this.pitch)+W[0]*cos(o)+W[1]*sin(o)]),up=nrm(cross(nrm([cos(h),-sin(h),W[1]*cos(o)-W[0]*sin(o)]),f)),r=cross(f,up);return{P,r,f,up,s:this.s,u:this.u,...(this.edge?{yaw:o}:{}),m:this.fall?this.fall.root.m:new Float32Array([...r,0,...f,0,...up,0,...P,1])}}
  // how the ground rises under the board, along the line and across it. high in the air the board comes level, but for the line itself
  ground_(p){if(!RUN.lay||this.s<=RUN.GATE||this.fall)return[-p.g,0];if(!this.lies||this.wing)lie(this,0);const F=drop(this.s),k=1-sst(.1,1.6,this.y+F),q=this.lies,d=dip(this.s);return[-p.g+(q[0]+p.g+d)*k,q[1]*k]}
  // the same with the turns he makes in the air: all of him and the board, about the middle of his body
  // just off the wing he still hangs as he did under it, and comes over from there, whatever he has begun by then (settle)
  turned(){if(this.wing)return this.hung();const r=this.root(),b=this.air?.body,e=this.air?.big&&this.feel.whole(this.moves.air||0,this.air.left||0);return settle(e?tipped(b?this.rolled(r,b):r,e):b?this.rolled(r,b):r,this)}
  rolled(r,b){const x=mul(r.r,b.axis[0]),y=mul(r.f,b.axis[1]),z=mul(r.up,b.axis[2]),n=nrm(add(add(x,y),z)),c=cos(b.a),s=sin(b.a),go=v=>add(add(mul(v,c),mul(cross(n,v),s)),mul(n,dot(n,v)*(1-c))),M=add(r.P,mul(r.up,WAIST)),P=sub(M,go(mul(r.up,WAIST))),R=go(r.r),f=go(r.f),up=go(r.up);return{...r,P,r:R,f,up,m:new Float32Array([...R,0,...f,0,...up,0,...P,1])}}
  // on a steep road a camera that looks at the rider looks down the hill, the horizon leaves the picture and the road seems flat. it is turned back up by most of the slope,
  // so that the rider stands low in the picture and the road falls away under the horizon
  level(){const g=this.path.at(this.s).g,w=.27;return OPENING.level*g*(this.cam.back*(1-w)+(this.cam.back+7)*w)*this.cam.lv}
  // how far the picture has to turn to the right and down so that all of him stays in it, with room to the edge: tail and wheels of the board, the hand on the road, the helmet, the free hand (to the side of that hand, ahead, up, in metres).
  // it gives way softly and a little before it has to. T: half the picture's width at one metre. a narrower window shows as much to the sides and more above and below
  fit(r,at,R,U,F,T){const d=this.slideW,g=this.moves.clip?-1:1,m=sst(0,.3,d),w=.05,soft=o=>o>w?o:o<-w?0:(o+w)**2/(4*w);let lo=9,hi=-9,low=9;
    for(const[x,y,z]of[[-mix(.18,.61,d),mix(-.35,.05,d),0],[-mix(.10,.45,d),mix(-.47,-.11,d),.11*(1-d)],[mix(.10,.86,m),-.05,0],[mix(.20,.95,m),.42,.75],[-.45*m,.2,1]]){const q=sub(add(add(add(r.P,mul(r.r,x*g)),mul(r.f,y)),mul(r.up,z)),at),n=dot(q,F),a=dot(q,R)/n;lo=min(lo,a);hi=max(hi,a);low=min(low,dot(q,U)/n)}
    const b=Math.atan(SIDES*T);return[soft(Math.atan(hi)-b)-soft(-Math.atan(lo)-b),soft(-Math.atan(low)-Math.atan(FOOT*T*.5625))]}
  // a dark spot on the ground right under whoever is high up, or nobody could tell how high: x, y, how wide, how dark
  spot(){if(!RUN.drop)return null;const h=this.y+drop(this.s),p=this.fall?.P||place(this.path,this.s,this.u,0);return this.fall||h<.8?null:[p[0],p[1],1.1+.05*h,sst(.8,3,h)]}
  view(){const c=this.cam,t=this.time,P=this.path,fall=this.fall,h=c.h,e=h?fall?1-sst(0,.45,this.crash):1:0,sh=mix(.55,1.6,sst(12,34,this.v))*(1+.5*this.slideW)*(1-e)+3*(c.hit||0),r=this.root();   // e: how much of the hand is in it. in a crash it lets go within half a second
    const at=c.at?[c.at[0]+c.av[0],c.at[1]+c.av[1],c.z]:place(P,c.s,clamp(c.u+(fall?0:c.arc||0)+.05+.08*wob(t,5,.5),-RHW-.3-extra(c.s),RHW+.3+extra(c.s)),0);at[2]+=c.up+(fall?0:c.y||0)+.025*wob(t,1,1.1)+sh*(.005*wob(t,2,6.5)+.0020*wob(t,3,17));const from=at.slice();if(e)for(let i=0;i<3;i++)at[i]+=h.off[i]*e;
    const ah=place(P,this.s+7,this.wing||RUN.lay&&this.s>RUN.GATE?this.u:mix(this.u,.5,.35)+c.look*.5,.55+(fall?0:(this.wing?1:.72)*(c.y||0))),w=mix(.28,.23,sst(0,1.6,c.side))*(fall?mix(1,.4,sst(.15,1,this.crash)):1),lift=this.level()*(fall?mix(1,.42,sst(.05,.5,this.crash)):1),l=add(mul(add(fall?.P||r.P,mul(r.up,fall?mix(.56,.12,sst(0,.6,this.crash)):.56+.20*(1-this.tuck)*(1-this.slideW)+.25*(c.fly||0))),1-w),mul(ah,w));l[2]+=lift+1.25*(c.high||0);let f=nrm(sub(l,from));   // how far up or down it looks goes by the place on its path, not by where the hand is: the horizon holds still, and the rider sinks in the picture as he comes near
    // within half a second it looks at the body alone, which then lies a little under the middle of the picture
    if(fall?.P){const m=sst(.05,.6,this.crash),b=nrm(sub(add(fall.P,[0,0,.08]),at)),a=Math.tan(c.fov*PI/360)*.20,R=nrm(cross(b,[0,0,1]));f=nrm(add(mul(f,1-m),mul(nrm(add(b,mul(cross(R,b),a))),m)))}
    // in the air his head stays in the picture however steep the road: the camera looks up as far as that takes, and gives way softly a little before it has to. a wide window shows less above
    if(!fall&&(this.air||c.fly>.01)){const T=Math.tan(c.fov*PI/360)*min(.5625,globalThis.innerHeight/globalThis.innerWidth||.5625),b=sub(add(r.P,mul(r.up,1.45+.35*(1-this.tuck))),at),U=cross(nrm(cross(f,[0,0,1])),f),o=Math.atan(dot(b,U)/dot(b,f))-Math.atan(T*.84)+.02,w=.08,k=o>w?o:o<-w?0:(o+w)**2/(4*w);if(k)f=nrm(add(mul(f,cos(k)),mul(U,sin(k))))}
    let zoom=c.fov+(e?h.wide*e:0);if(fall?.sim){const T=Math.tan(c.fov*PI/360)*.5625,R=nrm(cross(f,[0,0,1])),U=cross(R,f);c.seen={at,f,R,U,T};if(c.aim)f=nrm(add(f,mul(U,c.aim*T)));if(c.wide>1)zoom=2*Math.atan(Math.tan(zoom*PI/360)*c.wide)*180/PI}
    f=nrm(add(f,mul([.0030*wob(t,7,5.5)+.0012*wob(t,8,15),.0030*wob(t,9,5.1),.0035*wob(t,10,6.2)+.0014*wob(t,11,18)],sh)));
    const turn=(c.turn||0)+(e?(h.turn+h.a[0])*e:0);if(e)f=nrm(add(f,[0,0,h.a[1]*e]));
    let q=turn;if(e&&!fall){const b=sub(r.P,at),g=sub(l,at),to=a=>a-2*PI*round(a/2/PI),y=atan2(g[0],g[1]),z=atan2(b[0],b[1]),k=Math.atan(.62*Math.tan(zoom*PI/360));let a=to(y+q+h.road*to(h.far-y-q)-z);a/=(1+(abs(a)/k)**4)**.25;h.more=to(z+a-atan2(f[0],f[1])-q)}if(e)q+=(h.more||0)*e;   // never so far that he leaves the picture
    if(q){const x=f[0],y=f[1];f=[x*cos(q)+y*sin(q),y*cos(q)-x*sin(q),f[2]]}
    // the board never leaves the picture at the bottom: on a steep hairpin the aim gives way, and the horizon moves up instead. in the hand, fit() sees to that and to the sides as well
    if(!fall&&!e){const q=sub(sub(r.P,mul(r.f,.5)),at),R=nrm(cross(f,[0,0,1])),U=cross(R,f),a=-Math.atan2(dot(q,U),dot(q,f)),b=Math.atan(Math.tan(zoom*PI/360)*.5625)*FRAME,o=a-b,w=.05,x=o>w?o:o<-w?0:(o+w)**2/(4*w);if(x)f=nrm(sub(mul(f,cos(x)),mul(U,sin(x))))}
    const roll=c.roll+.009*wob(t,12,1.3)*(1-e)+.003*sh*wob(t,13,8)+(e?h.a[2]*e:0),R0=nrm(cross(f,[0,0,1])),U0=cross(R0,f),cr=cos(roll),sr=sin(roll);let R=add(mul(R0,cr),mul(U0,sr)),U=sub(mul(U0,cr),mul(R0,sr));
    if(e){if(!fall)h.fit=this.fit(r,at,R,U,f,Math.tan(zoom*PI/360));const[x,y]=h.fit||[0,0],turn=(a,b,q)=>[add(mul(a,cos(q)),mul(b,sin(q))),sub(mul(b,cos(q)),mul(a,sin(q)))];[f,R]=turn(f,R,x*e);[U,f]=turn(U,f,y*e)}
    const o={who:this.who,ring:!!P.ring,t,r:fall?r:this.turned(),ramps:this.ramps?.list,c:{c:at,R,U,F:f,fov:zoom},cur:fall?fall.cur:this.moves.cursors(),life:fall?fall.life:this.life(),lean:fall?fall.lean:this.tilt,fall,wing:this.canopy(),down:!this.wing,skim:this.wing?.skim?Math.abs(this.wing.bank)<.1?.22:this.wing.bank*2.4:0,ski:this.ski,look:gaze(this),spot:this.spot(),air:!!this.air,acc:this.acc||0,slip:this.slip,depth:this.slideW,side:this.moves.clip?-1:1,v:this.v,rush:e*(GRASP[HAND.k]||0)*sst(12,27,this.v)*(1+.9*(this.flow?.on||0)),cars:this.traffic.view(),mates:this.mates.filter(m=>m.seen).map(m=>m.view()),loose:this.alone?null:[...this.rocks.view(this),...this.cones.view()],knocks:this.alone?null:this.rocks.hits,thuds:this.thuds,birds:this.birds,wx:this.wx?.view()};return RUN.shot?RUN.shot(this,o):o}
}
// ---------- a rider that plays by itself: used before anyone takes over, and for test pictures
const dodge=(g,u)=>{let lo=-9,hi=9;const j=g.ramps?.next(g.s,max(34,g.v*2.2)),fit=!!g.air?.big||j&&(j.kind!=='over'||abs(g.u-j.u)<.9+max(0,j.s-g.s)*.06);for(const q of g.traffic.list){if(q.parked||q.over&&fit)continue;const d=q.s-g.s;if(d<-3||d>(q.dir<0?95:46)+(g.room?25:0))continue;if(q.dir<0)lo=.05+(g.room||0);else hi=-.36-(g.room||0)}u=lo>hi?(lo+hi)/2+.15:clamp(u,lo,hi);
  if(RUN.GATES&&g.s>RUN.GATE-30&&!g.crash){g.duck=false;return lead(g)}
  // a ramp ahead: over it, unless something else is in the way
  if(j&&fit&&!g.crash&&!(j.kind==='over'&&lo>-9))u=clamp(u,j.u-j.w+.55,j.u+j.w-.55);
  // stones or cones ahead leave one way past. with a car coming as well it goes between the two
  const w=g.rocks?.way(g.s,g.v)||g.cones?.way(g.s,g.v);if(w){g.duck=true;return clamp(u,lo>-9?-.60:w[0]+.75,w[1]-(lo>-9?.35:.75))}
  g.duck=false;return u};
// brake: from what force in a bend it slides and down to what, and how hard it lets itself have to brake for the next one, before and during a slide, and folded up, m/s2
export function autopilot(g){if(g.wing)return pilot(g);if(snowy(g))return carver(g,dodge);const P=g.path,v=g.v,W=(g.wx?.grip??1)*medium(g.s).grip,B=g.brake||[9,6.4,4.4,3,1.3];let kmax=0;for(let a=2;a<14+v*(g.wide?1.1:.55);a+=3){const k=P.at(g.s+a).k;if(abs(k)>abs(kmax))kmax=k}
  const now=P.at(g.s+3).k,L=g.wide?2.6:2.5;let kk=now;for(const a of[7,12,17]){const k=P.at(g.s+a*v/22).k;if(abs(k)>abs(kk)&&(abs(now)<.004||sign(k)===sign(now)))kk=k}   // the bend it is in, or about to be in
  const out=-sign(kmax)*min(g.wide?3:1.8,abs(kmax)*(g.wide?167:90)),apex=sign(now)*min(1.7,abs(now)*70),bend=sst(.004,.016,abs(now)),line=(g.keep||(x=>x))(dodge(g,(g.aside||(x=>x))(clamp(mix(abs(kmax)>.006?out:.9*sin(g.s*.021),apex,bend)-(g.wide||0)*sign(now)*bend,-L,L),bend))),steer=clamp((line-g.u)*(g.duck?.95:g.aside?1.1:.55)-g.vu*(g.duck?.5:g.aside?.55:.38),-1,1);
  // slide while a bend holds more than carving can take, or when there is only just room left to brake for the next one
  const on=g.slideW>.3||g.held;let sl=v>12&&v*v*abs(kk)>(on?B[1]:B[0])*W;for(let a=6;a<62&&!sl;a+=4){const k=P.at(g.s+a).k,vm=sqrt(12*W/max(1e-4,abs(k)));if(v>vm&&(v*v-vm*vm)/(2*a)>(on?B[3]:B[2])*W){sl=true;kk=k}}
  // folded up where the road runs free, up on the board before a bend and while there is much to steer
  let soon=0;for(let a=0;a<v*1.1;a+=4)soon=max(soon,abs(P.at(g.s+a).k));let free=!sl;for(let a=4;a<v*2.6&&free;a+=5){const k=P.at(g.s+a).k,vm=sqrt(13*W/max(1e-4,abs(k)));if(v>vm&&(v*v-vm*vm)/(2*a)>B[4])free=false}let tuck=free&&v*v*soon<(g.fold||5.5)*W&&abs(steer)<(g.tuck>.5?.7:.4),sure=false;
  // carried toward a car although it leans all it can: the board is thrown out
  if(!sl&&v>14&&abs(steer)>.85&&g.vu*steer<-.3&&g.traffic.list.some(q=>!q.parked&&!q.over&&q.s-g.s>-3&&q.s-g.s<(q.dir>0?34:60))){sl=sure=true;tuck=false;kk=steer}
  return{steer:sl?clamp(steer*.7+sign(kk)*.12,-1,1):steer,slide:sl,tuck,side:sign(kk),to:steer,line,need:v*v*soon,free,sure}}
sinking(Ride);   // in powder he rides a few centimetres lower (snowkind.js)
