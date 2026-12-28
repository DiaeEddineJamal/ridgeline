// What the air does to whoever hangs under the wing, step by step, and a pilot for whoever rides by himself. On every run where one can fly (flights.js), and wherever he opens the wing.
// The wing wants to fly along the slope below it and holds him off the ground near it. A dive makes it fast and steep, a pull turns speed into height until it is slow and sinks. Close to the ground it is quickest. The bank turns it.
// after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: fly(), thin() and their numbers (rider/flight.ts). Changed: it opens in its own time, holds back more air and is pulled on less near the ground (this course is steeper and narrower than theirs), and it keeps to the valley
import {RUN,RHW,drop,extra,clamp,mix,sst,bed} from './world.js';
import {lead} from './gates.js';import {laneAt,at as onLane} from './peak-ways.js';
const {sin,cos,tan,abs,sign,min,max,sqrt,hypot,atan,atan2,asin,exp,PI}=Math;
export const G=9.81;const OPEN=[.55,1.5],TRIM=22,LEAN=[1.95,1.1],FALL=[.025,.14,4,40],STALL=[10,17,-.6],DRAG=.0043,STORM=[33,47,1.2],THIN=[5,3.4,12,26];   // LEAN: how hard it turns at most, in g, and in a dive. FALL: how much steeper than the slope it sinks, low and high over it. THIN: under so many metres the ground pushes it on, how hard, and between which speeds that comes
const ease=(x,to,r,dt)=>to+(x-to)*exp(-r*dt);
// SWING: whoever steers over to the other side while he still hangs out to the first one swings up higher each time: how soon and how late that may come, seconds, how far out he has to be, radians, and how much more each time brings
// SPIRAL: turns round and round in a steep dive: how fast round (radians a second), how fast through the air, how steep down (radians) with room below and from low down, how far it leans, how fast he turns back out of one that has hardly begun. one turn costs some 21 m (TURN), a flat one half of that. RING: from so high up there is one, metres. he has dived a little by then: it is some 15 m where the keys go down
// STALL: held back too long the wing stops flying: slower than this, m/s, pulled for so long, and only so high over the ground
const SWING=[.5,2.7,.80,.36],SPIRAL={round:2.35,fast:26,steep:-.30,flat:-.08,lean:1.30,back:3.1},STALLS=[15.5,1.9,20];export const TURN=22,RING=10.5;
const ways=a=>a-2*PI*Math.round(a/2/PI);
// steering over to the other side: whether that fits the swing. F.swung says it to wing.js, F.sw is how high he swings by now, 0 to 1
const swings=(F,steer,h,dt)=>{const st=abs(steer)>.5?sign(steer):0;F.gap=(F.gap||0)+dt;F.peak=max(F.peak||0,F.bank*(F.side||0));
  if(st&&st!==F.side){const right=!!F.side&&F.peak>SWING[2]&&F.gap>SWING[0]&&F.gap<SWING[1]&&!F.trick&&h>7;if(F.side)F.swung={peak:F.peak,ok:right};F.sw=right?min(1,(F.sw||0)+SWING[3]):0;F.side=st;F.gap=F.peak=0}
  else if(F.gap>SWING[1]||F.trick||h<5)F.sw=ease(F.sw||0,0,2.5,dt);return F.sw||0};
// round and round. H: {way, a: how far round, radians, rate, n: whole turns, steep, out: he comes out of it when he next looks down the valley, and hurries to get there, back: he turns back the way he came, over: and swings on to the other side}
const spiral=(r,dt,p)=>{const F=r.wing,H=F.helix,Q=SPIRAL;const from=2*PI*H.n,end=from+2*PI;H.rate=ease(H.rate,H.back?-min(Q.back,.5+3.4*(H.a-from)):Q.round*(H.out?1.5:1),H.back?7:2.6,dt);H.a+=H.rate*dt;H.t+=dt;F.psi=ways(H.a*H.way);const low=over(r)<TURN*1.3,soft=H.soft=ease(H.soft??1,H.back?sst(.1,1.3,H.a-from):H.out||low?1-sst(end-1.3,end-.1,H.a):1,12,dt),on=soft*sst(0,.5,H.t);
  F.V=ease(hypot(r.v,F.w),Q.fast,.9,dt);H.g=ease(H.g,mix(max(-.16,H.steep),H.steep,soft),2.6,dt);const out=F.V*cos(H.g),R=out/Q.round;F.w=F.V*sin(H.g);r.v=out;r.vu=out*sin(F.psi);r.vu*=H.back?sst(-1,8,room(r.s)-r.u*sign(r.vu)):sst(-.6,3,room(r.s)-r.u*sign(r.vu));   // far to the side he is held softly
  F.bank_+=((H.way*Q.lean*(H.back?-.6*soft:mix(.35,1,soft))-F.bank)*70-F.bank_*15)*dt;F.bank+=F.bank_*dt;F.load=ease(F.load,mix(1.4,min(4.4,hypot(1,out*H.rate/G)),min(1,H.t/.8)),6,dt);
  // the middle of his circle stays over the valley, and goes along down it
  const mid=r.u+H.way*R*cos(F.psi),far=max(0,room(r.s)-R-1);r.u+=clamp((clamp(mid,-far,far)-mid)*.9,-7,7)*on*dt;r.s+=5.5*on*dt;
  const free=()=>{F.helix=null;F.push=1;F.sw=0;Object.assign(F,H.over?{side:H.way,peak:SWING[2]+.45,gap:SWING[0]+.1}:{side:0})};if(H.back){if(H.a<from+.06)free()}else if(H.a>=end-.10){F.round=++H.n;if(H.out||low)free()}};
export const twist=(r,way)=>{const F=r.wing,a=(F.psi||0)*way;F.helix={way,a,g:atan2(F.w,r.v),rate:.5,n:0,t:0,steep:mix(SPIRAL.flat,SPIRAL.steep,sst(RING,TURN*1.35,over(r))),out:false};F.sw=0;F.round=0};
// he wants out of it, or has to. hardly begun he turns back the short way, else he hurries round to the end of the turn he is in. other: he steers over to the other side, that is quicker still and swings him out there. again: he wants it after all
export const untwist=(F,other)=>{const H=F.helix;if(!H)return;H.over=!!other;if(H.back||H.out&&!other)return;const x=H.a-2*PI*H.n;if(x<(other?PI:H.n?.9:2.1))H.back=true;else H.out=true},again=F=>{const H=F.helix;if(H?.back||H?.out)H.back=H.out=H.over=false};
// t: the clock of the opening, seconds since the edge (sail.js WHEN, hang.js WAY). open: how much it carries, open0: how much of it is seen. roll, nod: how he hangs under it, nose: how it stands in the air. age: seconds since he opened it. size: 1 the full wing, smaller the one for a jump
// quick: opened in a jump: it is out of its bag at once, and its clock runs faster until it flies
export const start=(v,w,t=0,quick=false)=>({t:quick?.36:t,w,bank:0,bank_:0,dive:0,brake:0,open:t>OPEN[1]?1:0,open0:t>OPEN[1]?1:0,roll:0,nod:0,nose:atan2(w,v)*.5,load:t>OPEN[1]?1:0,age:t,quick,fast:quick?2.6:1,size:quick?.80:1,psi:0,push:0,trick:null,spin:0,count:0,names:[],pts:0,big:!quick});
// how high he is over the ground, over a ramp as well
export const over=r=>r.y+drop(r.s);
const ground=(r,s,u=r.u)=>r.path.at(s).z-drop(s)+bed(s,u);
// how steep the ground is that he comes to in so many seconds, along the way he flies: radians, up is more
const ahead=(r,V,t,psi)=>{const d=max(5,V*t);return atan2(ground(r,r.s+d*cos(psi),r.u+(RUN.lay?d*sin(psi):0))-ground(r,r.s),d)};
export const thin=(h,V)=>(1-clamp(h/THIN[0],0,1))**2*sst(THIN[2],THIN[3],V);
// how far to the side he may fly at s: as far as one can ride, less a little
export const room=s=>RHW+extra(s)-.35;
// one step. r: the ride (v along, vu across, y over the line of the path), inp: steer -1 to 1, tuck: dive, pull or slide: pull. changes how fast and which way it flies: F.w up, F.psi to the side, r.v over the ground
export const fly=(r,dt,inp,p)=>{const F=r.wing,h=max(0,over(r)-(r.under||0));F.age+=dt;F.t+=dt*(F.t<1.5?F.fast:1);F.open0=sst(OPEN[0]-.25,OPEN[1]-.2,F.t);F.open=sst(OPEN[0],OPEN[1],F.t);
  const pull=typeof inp.pull==='number'?clamp(inp.pull,0,1):inp.pull||inp.slide?1:0;F.brake=ease(F.brake,pull,7,dt);F.dive=ease(F.dive,inp.tuck&&!pull?1:typeof inp.dive==='number'?inp.dive:0,6,dt);F.size=ease(F.size,F.big?1:.80,1.6,dt);
  if(F.helix)return spiral(r,dt,p);
  let V=max(hypot(r.v,F.w),6),g=asin(clamp(F.w/V,-.999,.999));
  // pulled down for too long while he is slow, the wing falls in behind him and he drops back. let go, it fills again and shoots ahead
  let S=F.stall;if(!S&&pull>.6&&V<STALLS[0]&&(F.held||0)>STALLS[1]&&h>STALLS[2]&&F.open>.9&&!F.trick&&!(F.tired>0))S=F.stall={t:0,x:0,h};F.tired=max(0,(F.tired||0)-dt);if(S){S.t+=dt;const on=S.t<.6||pull>.5&&S.t<1.25;S.x=ease(S.x,on?1:0,on?7:4.2,dt);if(!on&&S.x<.12){F.stall=null;F.tired=2.5;F.stalled=S.h-h;F.push=.7;S=null}}
  const lost=S?S.x:0,snatch=F.quick&&!F.again?sst(.1,.5,F.open)*(1-sst(1.1,1.7,F.age))*sst(7,15,-F.w-r.v*(ground(r,r.s)-ground(r,r.s+5))/5):0,sw=swings(F,inp.steer||0,h,dt)*sst(13,21,V);   // snatch: a wing that opens in a fall catches him hard
  const O=F.open*(1-.80*lost),dive=F.dive*(1-lost),flare=(1-lost)*F.brake*(1-sst(1.5,3.6,F.held||0))*(1-.7*sst(20,42,F.age+(F.old||0))),k=p.k,old=sst(20,42,F.age+(F.old||0)),sink=.17*sst(3.2,7.5,F.near||0)+.10*old;
  // no wing holds for ever: after some seconds close to the snow it sinks more, unless he is fast, and a pull held on gives less and less. high up, or let go of, both come back
  F.near=clamp((F.near||0)+(h<6?dt*(1-.85*sst(27,32,V)):-3*dt),0,8);F.held=clamp((F.held||0)+(pull?dt:-2*dt),0,5);
  // it leans over like a weight on a spring that never swings past. near the ground less, so that nobody comes down on the tip of his wing
  const most=atan(mix(LEAN[0],LEAN[1],dive))*O*mix(.42,1,sst(.4,5,h))*(1+.42*sw*sst(5,11,h)),to=clamp(inp.steer||0,-1,1)*most*(F.trick?.45:1);F.bank_+=((to-F.bank)*130-F.bank_*19.5)*dt;F.bank+=F.bank_*dt;
  F.psi=atan2(r.vu,sqrt(max(.01,r.v*r.v-r.vu*r.vu)));const go=r.v*cos(F.psi)/max(.6,1-k*r.u);F.psi+=(tan(clamp(F.bank,-1.12,1.12))*G*min(1,(V/14)**2)/max(V,14)-k*go)*dt;
  // the sides of the valley: the nearer they are the less it can point at them. and nobody turns round
  {const H=room(r.s+r.v*.5),o=sign(F.psi)||1,far=(H-r.u*o)/max(6,r.v*.75),lim=clamp(far,-.30,.95);if(F.psi*o>lim)F.psi=ease(F.psi,lim*o,far<0?5:7,dt)}
  // where it wants to fly to: along the slope, steeper the higher it is
  const A=ahead(r,V,.6,F.psi);let want=clamp(A-mix(FALL[0],FALL[1],sst(FALL[2],FALL[3],h)),-.95,0);want=mix(want,A-.52,dive);want=mix(want,.66,flare);want=mix(STALL[2],want,sst(STALL[0],STALL[1],V));want-=(1-cos(min(abs(F.bank),1.1)))*.34+.16*old;want=mix(want,-1.15,lost);
  // through the middle he dives, then he swings up on the other side, the higher the more he has of it
  if(sw>.05){const t=F.gap||0;want=mix(want,A-.22-.42*sw,.8*(1-sst(.30,.50,t)));want=mix(want,.22+.50*sw,.9*sst(.40,.65,t)*(1-sst(1.0,1.7,t)))}
  // the faster the ground comes the sooner it levels out, in a dive as well: so diving is how one gets low and fast, and a dive held to the end runs out along the snow
  const near=(1-sst(.6,7.5+mix(.55,1.0,dive)*max(0,-F.w-(ground(r,r.s)-ground(r,r.s+r.v*.3))/.3),h))*(1-flare)*(1-.12*dive);if(near>0)want=mix(want,ahead(r,V,.45,F.psi)-.05-.12*dive-sink,near*.92);
  // held to the end a dive levels out as late as it can and still come down softly: this is how fast he may come at the ground from here
  let brace=0;if(dive>.3&&!lost){const low=ahead(r,V,.35,F.psi)-min(1.1,(1.2+sqrt(17*h))/V);if(want<low&&!F.skim){const k=sst(.3,.7,dive)*sst(.02,.5,h);want=mix(want,low,k);brace=1.1*k}}
  if(F.skim)want=min(want,ahead(r,V,.25,F.psi)-.10);   // along the snow he holds it low (wing.js, skims)
  // how hard it has to pull for that, and how hard it can
  const can=min(3.6+1.6*snatch,1.75*(V/TRIM)**2),load=clamp(V*(want-g)*4.4/G+cos(g)+brace,.12-1.9*dive,can);F.load=ease(F.load,load*O,16,dt);g+=(F.load-cos(g))*G*dt/V;
  const skim=1-sst(.8,6,h),hold=mix(.0012,(DRAG-dive*.0006)*(1-.35*skim),O)*(1+STORM[2]*sst(STORM[0],STORM[1],V))*(F.skim?.5:1)+flare*O*(V<17?.009:.0016)+.030*lost+.013*snatch*sst(20,30,V),turned=.32*max(0,F.load-1)**2+.5*abs(sin(F.bank))**3;
  F.push=max(0,F.push-dt);V=max(6,V+(-G*sin(g)-hold*V*V-turned+O*thin(h,V)*THIN[1]*(F.skim?0:1-.65*dive*sst(1.5,5,F.near||0))+(F.push>0?4.5:0))*dt);
  g=clamp(g,-1.45,1.2);r.v=max(3,V*cos(g));F.w=V*sin(g);F.V=V;r.vu=r.v*sin(F.psi)};
// ---------- whoever flies by himself: the rival, the rider behind the menu
export const pilot=r=>{const F=r.wing,a=(RUN.ARCHES||[]).find(a=>a.at>r.s-2&&a.at-r.s<140),h=over(r),u=a?a.u:RUN.GATES?lead(r,RUN.LANES?.85:1.3):0,to=atan2(u-r.u,max(12,r.v*(RUN.LANES&&!a?.85:h<8?.55:.95)))/* where lanes lead away to the side he looks no farther than he steers, or he swings out beside them */,land=!F.big&&F.age>2.6||F.big&&h<9&&!drop(r.s+30);
  // he steers for a place about a second ahead, pulls just before he touches down, and where the snow is flat again he goes down to it
  // in a bend he leans as far as the bend asks for before he corrects anything, or he would hang to the outside of it all the way
  const x=r.s+r.v*.3,bend=atan((r.path.at(x).k+(RUN.LANES&&!a?onLane(laneAt(x,r.lane_||0),x,4):0))*r.v*r.v/G)/mix(.46,1.1,sst(.4,5,h));
  return{steer:clamp((to-(F.psi||0))*(h<8?3:1.7)+bend,-1,1),slide:false,pull:h<2.2&&F.w-(-r.path.at(r.s).g*r.v)<-3.5?.8:0,dive:land&&h>3?.35:0,tuck:false,side:1,to:0,line:u,need:0,free:true,sure:false}};
