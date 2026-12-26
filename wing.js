// The wing in the ride: where he may open it, how it opens, flies, lands, stays over his head for a while and lifts him off again, and the tricks under it. game.js calls it, glide.js knows the air, sail.js the cloth, hang.js the body.
//   g.wing   he hangs under it (glide.js, start).   g.kite   {F, t, was} he rides on the snow and it still flies small over his head.   g.shed   it is gone and falls behind him
//   inp.wing the key has just gone down (E, X, the button Wing), inp.pull he pulls, inp.stunt 'roll' or 'loop' with inp.way -1 or 1: a trick has just been asked for
// Barrel roll and loop, lifting off with a pull, how a wing carries on after a landing: after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (rider/flight.ts, pose.ts). Points, opening in a jump, letting go, sizes and landing are ours
import {RUN,clamp,mix,sst,drop,dip,cross,sub,add,mul,dot,bed,centre,tiltAt} from './world.js';
import {hits,INTO} from './peak-ride.js';import {choiceAt} from './peak-ways.js';
import {start,fly,over,room} from './glide.js';
import {flightAt,crossed} from './flights.js';
import {Sail} from './sail.js';
import {Flow} from './flow.js';
import {Jump,SNOW} from './tricks.js';
import {heads,until} from './gates.js';
const {sin,cos,abs,min,max,atan2,round,PI}=Math,ease=(x,to,r,dt)=>to+(x-to)*Math.exp(-r*dt);
// HIGH, LEFT: over the ground, metres, or seconds of air still to come: from either on he can open it. ASK: a key pressed too early counts for so long. STAY: how long it stays over his head on the snow, LIFT: from this speed on it takes him up again, m/s, and how hard
export const HIGH=2.5,LEFT=.8,STAY=5,LIFT=[12.5,3.6];const ASK=.35,FALLS=8.6,ROOM=1.25;   // ROOM: a trick between two wings is over so many seconds before the ground, so that there is time to open it again
// HARD: how hard he may come down, straight into the snow, m/s: a rough landing from the first number on, a fall from the second. TIP: the same for how far the wing leans, radians
const HARD=[8,14],TIP=[.62,1.05];
// ---------- tricks. secs: how long one takes. up: what lifts him as he begins it, so that he has room. low: under this height there is no beginning one
export const STUNTS={roll:{name:'Barrel roll',secs:.86,up:1.6,pts:200},loop:{name:'Loop',secs:1.12,up:3.2,pts:300}},LOW=3;
// how far round he is, radians, and whether his head is below
export const turnOf=F=>{const k=F?.trick;if(!k)return 0;const a=clamp(k.time/k.secs,0,1);return a*a*(3-2*a)*2*PI*k.way};
export const inverted=F=>{const k=F?.trick,a=k?k.time/k.secs:0;return a>.24&&a<.72};
// CALM.k: how much of a turn the picture makes along with him, 1 all of it, 0 none (wingkeys.js, a setting)
export const CALM={k:1};
const begin=(g,kind,way)=>{const F=g.wing,q=STUNTS[kind],h=over(g);if(F.trick){if(F.trick.time>F.trick.secs*.5)F.next=[kind,way];return true}if(h<LOW||F.open<.9)return false;F.trick={kind,way,time:0,secs:q.secs,low:h,high:h};const up=q.up*max(.25,1-.22*(F.lifts=(F.lifts||0)+1)+.22);if(F.w<3){F.w+=up;if(h<7)F.w=max(F.w,g.path.at(g.s).g*-g.v+up)}   /* the first ones lift him most, or he would never have to come down */F.next=null;if(!g.alone)g.events.push(['stunt','go',q.name]);return true};
// near the ground it is worth nearly double, high up a little more than half way. each different one in a flight more than the one before, the same one again less
const done=g=>{const F=g.wing,k=F.trick,q=STUNTS[k.kind];F.trick=null;F.count++;const fresh=F.last!==k.kind,word=k.kind==='loop'&&k.way<0?'Front loop':q.name,near=1-sst(4,18,k.low),same=F.same=fresh?1:max(.35,(F.same||1)*.72),pts=round(q.pts*same*(1+.8*near+.35*sst(24,45,k.low))*(1+.25*min(4,(F.chain=(F.chain||0)+(fresh?1:0))-1))/10)*10;F.last=k.kind;
  const n=F.names.at(-1);if(n&&n[0]===word)n[1]++;else F.names.push([word,1]);F.push=.32;if(!g.alone){const p=pts*g.link();g.score+=p;g.passes+=p;g.flow?.add(g,(.09+.06*near)*same);g.events.push(['stunt',word,p,near>.5?'close to the ground':''])}
  if(F.next){const[a,b]=F.next;F.next=null;begin(g,a,b)}};
const times=([n,k])=>k===1?n:['','','Double ','Triple '][min(3,k)]+n.toLowerCase()+(k>3?` x${k}`:'');
// ---------- open it
// may he? for the hint, and for whoever rides by himself
export const can=g=>!!RUN.SAILS&&g.s>RUN.GATE&&!!g.air&&!g.wing&&!g.crash&&!g.done&&(over(g)>HIGH||(g.air.left||0)>LEFT&&over(g)>.7);
const swings=g=>{const b=g.air?.body;return!!b&&cos(b.a)<.85||!!g.air?.board&&g.air.board.w>.1};
// out of the air, or from the edge of a cliff (big). what he has done in the jump goes along into the same chain
export const open=(g,big=false)=>{const p=g.path.at(g.s),was=g.turned(),r=g.root(),A=g.air,F=start(g.v,RUN.lay?g.air?g.vz??g.vy-p.g*g.v:max(g.rise??-9,-p.g*g.v-3):g.vy-p.g*g.v,0,!big);if(A){const K=A.kept,l=A.land();if(K){F.names=K.names;F.pts=K.pts;F.count=K.count;F.chain=K.chain;F.last=K.last;F.same=K.same;F.lifts=K.lifts;F.old=K.age+(K.old||0)}if(l.names.length){F.names.push(...l.names.map(n=>[n,1]));F.pts+=l.pts;F.count+=l.names.length;F.chain=(F.chain||0)+1;F.last=''}}
  F.was={f:was.f,up:was.up,d:sub(was.P,r.P)};F.big=big||!!flightAt(g.s);F.s0=g.s;g.wing=F;g.air=null;g.kite=null;g.held=g.flick=g.down=0;g.moves.tight=0;g.want_=0;if(big)g.jumps++;if(!g.alone)g.events.push(...(big?[['jump',true],['gate','wing']]:[['stunt','open']]))};
// lets go of it in the air: from there on it is a jump again, with all that belongs to one
const let_go=g=>{const F=g.wing;g.drop_();const A=g.air=new Jump(1,true,(g.jumps++*1.93)%6.28);A.list=SNOW;A.free=true;A.room=ROOM;A.left=A.T=max(.05,until(g,FALLS)-ROOM);A.kept=F;g.edge=null};
// over the edge of a cliff he flies by himself, unless he is in the middle of a trick: then as soon as that is over
export const lip=(g,s0)=>{const f=!g.done&&(crossed(s0,g.s)&&(!RUN.lay||over(g)>4));if(!f)return false;if(g.air?.turn||g.air?.tail){const A=g.air;A.auto=true;A.room=max(0,until(g,FALLS)-1);return false}return true};
// at the beginning of every step. inp: his keys, own: whoever rides by himself says it here
export const wings=(g,dt,inp)=>{if(!RUN.SAILS)return;g.want_=inp.wing?ASK:max(0,(g.want_||0)-dt);const self=inp.sure!==undefined,F=g.wing,A=g.air;
  if(F){if(g.want_&&F.big&&F.t<.5&&!F.quick){F.fast=2.2;g.want_=0}else if(g.want_&&F.age>.5&&F.open>.9&&!F.trick&&over(g)>5&&!g.done){let_go(g);g.want_=0;return}
    if(inp.stunt)F.ask=[inp.stunt,inp.way||1,.25];if(F.ask){if(begin(g,F.ask[0],F.ask[1])||(F.ask[2]-=dt)<=0)F.ask=null}else if(self&&!F.trick&&F.t>2.9)show(g,F);return}
  if(A){const h=over(g),left=(A.left||0)+(A.room||0),cliff=flightAt(g.s),kite=g.kite;if(swings(g)){if(g.want_)g.want_=max(g.want_,dt*2);return}
    if(self&&A.big&&A.wings===undefined&&g.s>RUN.GATE)A.wings=left>1&&(g.jumps+(g.salt||0))%2===0&&!(RUN.LANES&&choiceAt(g.s));   // whoever rides by himself shows his tricks in one jump and the wing in the next (tricks.js, perform)
    if(!can(g))return;
    // by himself: over a cliff when he does nothing or time runs out, and with the wing still over his head whenever the ground falls away
    if(g.want_||(cliff&&drop(g.s)>5&&(!RUN.lay||h>7)||A.free)&&!A.turn&&!A.grab&&(A.auto||left<1.7||A.t>1.3)||kite&&left>.55&&!A.turn&&!A.grab||self&&A.t>.22&&left>.75&&h>1.3&&!A.turn&&!A.grab&&!(A.plan?.length&&A.t<.5))open(g);return}
  // on the snow with the wing over his head
  const K=g.kite;if(K){K.t+=dt;const p=g.path.at(g.s),S=K.F.sail;K.F.size=ease(K.F.size,.72,2,dt);K.F.open0=1;K.bank=ease(K.bank||0,g.lean*.5+(inp.steer||0)*.12,5,dt);S?.step(dt,{t:9,brake:[0,0],load:.55,v:g.v});
    if(inp.pull&&K.t>.35&&g.v>LIFT[0]&&!g.done){const F=start(g.v,-p.g*g.v+LIFT[1],9);Object.assign(F,{sail:S,size:K.F.size,big:!!flightAt(g.s),bank:K.bank,quick:true,age:.2,s0:g.s,was:null,again:true});g.wing=F;g.kite=null;g.y+=.08;g.vy=LIFT[1];g.jumps++;if(!g.alone)g.events.push(['stunt','up']);return}
    if(K.t>STAY||g.done||g.v<7||g.s<RUN.GATE)g.drop_()}};
// the rival shows a roll where there is room for it, one in two flights
const show=(g,F)=>{if(F.shown||over(g)<9||(g.jumps+(g.salt||0))%2)return;F.shown=true;begin(g,'roll',g.u>0?-1:1)};
// ---------- under the wing: one step. up and down is reckoned in the world (F.w), y and vy follow from it: over the line of the path
export const soar=(g,dt,inp,p)=>{{const B=g.bal;if(B.on>0)for(const k of['x','v','y','w','on'])B[k]=ease(B[k],0,3,dt)}   // he hangs on lines: whatever had him off balance dies away
  const F=g.wing,s0=g.s,u0=g.u,R=g.ramps,was=over(g);if(g.done)inp={steer:clamp((centre(g.s,g.u)-.4-g.u)*.12-F.psi*1.4,-.6,.6),dive:.45};g.under=R?.on(g.s,g.u)?R.high(g.s,g.u):0;fly(g,dt,inp,p);
  (F.sail??=new Sail(g.feel.k.seed)).step(dt,{t:F.quick?max(F.t,.36):F.t,brake:F.pulled||[0,0],load:mix(1,F.load,.8),v:F.V});
  const push=g.alone&&!g.fair?0:(g.flow??=new Flow()).step(dt,g,inp.flow,inp.auto);if(push&&F.V<44){g.v+=push*dt;g.vu=g.v*sin(F.psi)}g.acc=0;g.u=clamp(g.u+g.vu*dt,-room(g.s)-.3,room(g.s)+.3);
  const go=g.v*cos(F.psi)/max(.6,1-p.k*g.u);g.s+=go*dt;g.top=max(g.top,g.v);
  const q=g.path.at(g.s),z0=g.y+p.z+(RUN.lay?bed(s0,u0):0);g.y=z0+F.w*dt-q.z-(RUN.lay?bed(g.s,g.u):0);g.vy=F.w+q.g*go;g.tuck=ease(g.tuck,F.dive,4,dt);g.slideW=0;g.moves.step(dt,0,1,false);g.moves.air=min(1,(g.moves.air||0)+dt/.3);
  g.pitch=ease(g.pitch,clamp(atan2(F.w,g.v)*.6+q.g*.9,-.5,.5),4,dt);g.lean=ease(g.lean,F.bank*.8,8,dt);g.slip=atan2(g.vu,g.v);g.gaze=ease(g.gaze,clamp(F.bank*.5,-.42,.42),3.2,dt);g.feel.step(dt,g);
  // his body is a weight on a line some four metres long: it goes after the wing, past it and back, once or twice
  {const w=4.6,z=.62;F.roll_=(F.roll_||0)+(w*w*(F.bank*.94-F.roll)-2*z*w*(F.roll_||0))*dt;F.roll+=F.roll_*dt;const to=clamp(atan2(F.w,g.v)*.30+.22*F.brake-.12*F.dive,-.5,.5);F.nod_=(F.nod_||0)+(w*w*(to-F.nod)-2*z*w*(F.nod_||0))*dt;F.nod+=F.nod_*dt;F.nose=ease(F.nose,atan2(F.w,g.v)*.55+.10*F.brake-.16*F.dive,3,dt)}
  // he draws his knees up while he turns over
  if(F.trick){const k=F.trick;k.time+=dt;k.low=min(k.low,over(g));if(k.time>=k.secs)done(g)}F.body={fold:F.trick?sin(PI*clamp(F.trick.time/F.trick.secs,0,1)):0,quick:F.quick};
  for(const c of RUN.ARCHES||[])if(s0<c.at&&g.s>=c.at){const x=abs(g.u-c.u),y=g.y+(RUN.lay?bed(g.s,g.u):0);if(x<c.w&&y<c.hi){if(!g.alone&&!g.paid.includes(c)){g.paid.push(c);const n=200*g.link();g.score+=n;g.passes+=n;g.flow?.add(g,.22);g.events.push(['arch',c,n])}}else if(x<c.w+1.9&&y<c.hi+1.9&&!(c.open&&x<c.w)){g.tumble();if(g.crash){g.camera(dt);return}}}
  if(RUN.GATES&&g.s>RUN.GATE&&over(g)<7&&heads(g,dt))return;
  // needles, trees and houses stand in his way up there as well, and the world ends where it ends
  if(RUN.lay&&!g.alone){const h=hits(g),out=abs(g.u)>RUN.reach;if(h&&h!=='brush'||out&&!g.done){g.tumble();if(g.crash){g.fall.rock={what:out?'over the rim':INTO[h]||'into the rock'};g.camera(dt);return}}}
  const high=R?.on(g.s,g.u)?R.high(g.s,g.u):0,floor=high-drop(g.s);
  if(g.y<=floor&&F.age>.12&&(!F.big||!(g.s<=F.s0+4)||g.y<floor-.25)){touch(g,F,q,go,floor);if(g.crash){g.camera(dt);return}}
  if(g.chain&&g.time-g.chainT>4.5)g.chain=0;g.traffic.step(dt,g);if(!g.alone){g.rocks.step(dt,g);g.cones.step(dt,g)}g.mate?.step(dt);g.camera(dt)};
// down on the snow
const touch=(g,F,q,go,floor)=>{const T=RUN.lay&&tiltAt(q,g.s,g.u),hard=max(0,-(F.w-(T?T[0]*g.v*cos(F.psi)+T[1]*g.vu:-(q.g+dip(g.s))*go))),tip=abs(F.bank),head=inverted(F),how=hard>HARD[1]||tip>TIP[1]||head?2:hard>HARD[0]||tip>TIP[0]||F.trick?1:0;g.y=floor;g.vy=0;
  if(how===2&&!g.alone){g.tumble();if(g.crash){g.fall.down=true;if(head||F.trick)g.fall.trick=true;else if(RUN.lay)g.fall.rock={what:'too hard'};return}}
  const a=g.turned();g.wing=g.edge=null;g.kite={F,t:0,was:{f:a.f,up:a.up},bank:F.bank};F.trick=F.next=null;
  g.feel.thump=max(.6,min(hard,9))*(how?1.5:1);g.hit=max(g.hit||0,min(.55,hard*.055));g.landed=g.time;if(how)g.v*=hard>HARD[0]?.8:.92;
  if(!g.alone){g.thuds.push(hard);const big=F.age+(F.old||0)>4&&!F.again||F.big&&F.age>2,names=[...F.names.map(times),...(big?['Flight']:F.names.length?[]:F.age>1.2&&!F.again?['Glide']:[])],l={how:min(1,how),names:big?['Flight',...names.slice(0,-1)]:names,pts:(big?500:F.age>.6&&!F.again?min(400,round(F.age*8)*10):0)+F.pts,t:F.age,top:0,hard,wing:true};if(how)l.pts=round(l.pts/20)*10;if(l.pts){l.pts*=g.link();g.score+=l.pts;g.passes+=l.pts}g.flow?.add(g,how?0:.05);g.events.push(['land',l])}};
// ---------- how it is drawn: he, his board, the wing and its lines turn as one about a place over his shoulders. o: {P, r, f, up}
const HUB=1.15;
export const spin=g=>{const a=turnOf(g.wing);if(!a)return null;const k=g.wing.trick.kind,v=g.airy(0,k==='roll'?atan2(g.wing.w,g.v)*.8:0),P=g.hold_();return{n:k==='roll'?v.f:v.r,a,c:[P[0],P[1],P[2]+HUB]}};
const about=(n,a,v)=>{const c=cos(a),s=sin(a);return add(add(mul(v,c),mul(cross(n,v),s)),mul(n,dot(n,v)*(1-c)))};
export const spun=(q,w,k=1)=>{if(!w)return q;const go=v=>about(w.n,w.a*k,v),P=add(w.c,go(sub(q.P,w.c))),r=go(q.r),f=go(q.f),up=go(q.up);return{...q,P,r,f,up,...(q.m?{m:new Float32Array([...r,0,...f,0,...up,0,...P,1])}:{})}};
// for the picture in his eyes: the ride as if he were not turning, and at the end the whole picture turned (eyes.js). with less movement asked for it only tips a little and comes back
export const calmed=(w,R,U,F)=>{if(!w)return[R,U,F];const a=CALM.k>=1?w.a:sin(w.a)*.5*CALM.k,go=v=>about(w.n,a,v);return[go(R),go(U),go(F)]};
// ---------- friends: in the numbers there are for tricks (net.js), those that nobody can do on snow say what a wing does: 3 it is open, 4 a roll, 10 a loop. the byte of the grab then says how he steers and pulls
export const wired=g=>{const F=g.wing,k=F.trick;return{id:k?k.kind==='roll'?4:10:3,more:clamp(round((g.wing.bank/1.1+1)*7),0,15)|(F.trick?F.trick.way<0?1:2:F.brake>.5?1:F.dive>.5?2:0)<<4}};
export const winged=(r,q)=>{const on=q.air&&(q.trick===3||q.trick===4||q.trick===10)&&r.s>RUN.GATE&&!!RUN.SAILS;if(!on){if(r.wing&&!r.wing.big)r.wing.down_=(r.wing.down_||0)+1;return r.wing?{...q,trick:0,steer:0,slide:false,tuck:false,dive:.5}:null}
  if(!r.wing&&!r.crash){if(!r.air&&!r.kite)r.y+=1.2;open(r)}const k=q.trick!==3;return{...q,trick:0,slide:false,tuck:!k&&q.turns===2,pull:!k&&q.turns===1,steer:k?0:clamp(q.grip/7-1,-1,1),...(k&&!r.wing?.trick&&r.trick_!==q.t?{stunt:q.trick===4?'roll':'loop',way:q.turns===1?-1:1}:{})}};
