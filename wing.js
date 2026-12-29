// The wing in the ride: where he may open it, how it opens, flies, lands, stays over his head for a while and lifts him off again, and the tricks under it. game.js calls it, glide.js knows the air, sail.js the cloth, hang.js the body.
//   g.wing   he hangs under it (glide.js, start).   g.kite   {F, t, was} he rides on the snow and it still flies small over his head.   g.shed   it is gone and falls behind him
//   g.air.free he has let go of it and falls (plunge). g.rush what a landing gives him, paid out over half a second
//   inp.wing the key has just gone down (E, X, the button Wing), inp.pull he pulls, inp.stunt 'roll' or 'loop' with inp.way -1 or 1: a trick has just been asked for
// Barrel roll and loop, lifting off with a pull, how a wing carries on after a landing: after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (rider/flight.ts, pose.ts). Points, opening in a jump, letting go, sizes and landing are ours
import {RUN,clamp,mix,sst,drop,dip,cross,sub,add,mul,dot,bed,centre,tiltAt} from './world.js';
import {hits,INTO,stands,climb} from './peak-ride.js';import {choiceAt} from './peak-ways.js';
import {start,fly,over,room,twist,untwist,again,RING} from './glide.js';
import {snowAt} from './snowkind.js';
import {flightAt,crossed} from './flights.js';
import {Sail} from './sail.js';
import {Flow} from './flow.js';
import {Jump,SNOW} from './tricks.js';
import {heads,until} from './gates.js';
const {sin,cos,abs,min,max,sign,hypot,atan2,round,sqrt,PI}=Math,ease=(x,to,r,dt)=>to+(x-to)*Math.exp(-r*dt);
// HIGH, LEFT: over the ground, metres, or seconds of air still to come: from either on he can open it. ASK: a key pressed too early counts for so long. STAY: how long it stays over his head on the snow, LIFT: from this speed on it takes him up again, m/s, and how hard
export const HIGH=2.5,LEFT=.8,STAY=5,LIFT=[12.5,3.6];const ASK=.35,FALLS=8.6,ROOM=1.25;   // ROOM: a trick between two wings is over so many seconds before the ground, so that there is time to open it again
// HARD: how hard he may come down, straight into the snow, m/s: a rough landing from the first number on, a fall from the second. TIP: the same for how far the wing leans, radians
const HARD=[8,14],TIP=[.62,1.05];
// ---------- tricks. secs: how long one takes. up: what lifts him as he begins it, so that he has room. low: under this height there is no beginning one
// those without secs come out of how he flies: swinging from side to side, a dive in a circle, along the snow at speed, and falling back out of a stall
export const STUNTS={roll:{name:'Barrel roll',secs:.86,up:1.6,pts:200},loop:{name:'Loop',secs:1.12,up:3.2,pts:300},over:{name:'Wingover',pts:170},spiral:{name:'Spiral dive',pts:260},swoop:{name:'Swoop',pts:140},drag:{name:'Hand drag',pts:220},stall:{name:'Stall',pts:240}},LOW=3;
// SKIM: along the snow under the wing: faster than this, m/s, at most so many seconds, and what the snow takes, m/s2.   GAIN: what a landing gives at least and at most, m/s, and over how many seconds. HOLDS: for so long he keeps most of it
const SKIM=[19,2.8,.7],GAIN=[1.4,7,.5],HOLDS=3.6;
// how hard he can come down out of a free fall is told in peak-ride.js (ROUGH). AIR: what the air takes in a fall: spread out, as he is, folded up. a man falls 200 to 290 km/h at last
// CLEAR: opening by itself it leaves him so many metres over the snow at the lowest.   KEEPS: how much of the height he lets go at becomes speed when he lands on his feet, as it would have under the wing, and how much of that when it only just holds
const AIR=[.0078,.0036,.0010],CLEAR=4.7,KEEPS=[.90,.72,1.6];   // the last: what the air under the wing would have given him close to the snow, m/s
// how far round he is, radians, and whether his head is below
export const turnOf=F=>{const k=F?.trick;if(!k)return 0;const a=clamp(k.time/k.secs,0,1);return a*a*(3-2*a)*2*PI*k.way};
export const inverted=F=>{const k=F?.trick,a=k?k.time/k.secs:0;return a>.24&&a<.72};
// CALM.k: how much of a turn the picture makes along with him, 1 all of it, 0 none (wingkeys.js, a setting)
export const CALM={k:1};
const begin=(g,kind,way)=>{const F=g.wing,q=STUNTS[kind],h=over(g);if(F.trick){if(F.trick.time>F.trick.secs*.5)F.next=[kind,way];return true}if(h<LOW||F.open<.9)return false;F.trick={kind,way,time:0,secs:q.secs,low:h,high:h};const up=q.up*max(.25,1-.22*(F.lifts=(F.lifts||0)+1)+.22);if(F.w<3){F.w+=up;if(h<7)F.w=max(F.w,g.path.at(g.s).g*-g.v+up)}   /* the first ones lift him most, or he would never have to come down */F.next=null;if(!g.alone)g.events.push(['stunt','go',q.name]);return true};
// near the ground it is worth nearly double, high up a little more than half way. each different one in a flight more than the one before, the same one again less
// low: how close to the ground it was. size: how much of it there was, 1 is a good one
const credit=(g,kind,word,low,size=1)=>{const F=g.wing||g.kite?.F,q=STUNTS[kind];if(!F)return;F.count++;const fresh=F.last!==kind,near=1-sst(4,18,low),same=F.same=fresh?1:max(.35,(F.same||1)*.72),pts=round(q.pts*size*same*(1+.8*near+.35*sst(24,45,low))*(1+.25*min(4,(F.chain=(F.chain||0)+(fresh?1:0))-1))/10)*10;F.last=kind;
  const n=F.names.at(-1);if(n&&n[0]===word)n[1]++;else F.names.push([word,1]);F.push=max(F.push,.32);if(!g.alone){const p=pts*g.link();g.score+=p;g.passes+=p;g.flow?.add(g,(.09+.06*near)*same);g.events.push(['stunt',word,p,near>.5?'close to the ground':''])}};
const done=g=>{const F=g.wing,k=F.trick;F.trick=null;credit(g,k.kind,k.kind==='loop'&&k.way<0?'Front loop':STUNTS[k.kind].name,k.low);
  if(F.next){const[a,b]=F.next;F.next=null;begin(g,a,b)}};
const times=([n,k])=>k===1?n:['','','Double ','Triple '][min(3,k)]+n.toLowerCase()+(k>3?` x${k}`:'');
// ---------- open it
// may he? for the hint, and for whoever rides by himself
export const can=g=>!!RUN.SAILS&&g.s>RUN.GATE&&!!g.air&&!g.wing&&!g.crash&&!g.done&&(over(g)>HIGH||(g.air.left||0)>LEFT&&over(g)>.7);
const swings=g=>{const b=g.air?.body;return!!b&&cos(b.a)<.85||!!g.air?.board&&g.air.board.w>.1};
// out of the air, or from the edge of a cliff (big). what he has done in the jump goes along into the same chain
export const open=(g,big=false)=>{const p=g.path.at(g.s),was=g.turned(),r=g.root(),A=g.air,F=start(g.v,RUN.lay?g.air?g.vz??g.vy-p.g*g.v:max(g.rise??-9,-p.g*g.v-3):g.vy-p.g*g.v,0,!big);if(A){const K=A.kept,l=A.land();if(K){F.names=K.names;F.pts=K.pts;F.count=K.count;F.chain=K.chain;F.last=K.last;F.same=K.same;F.lifts=K.lifts;F.old=K.age+(K.old||0)}if(l.names.length){F.names.push(...l.names.map(n=>[n,1]));F.pts+=l.pts;F.count+=l.names.length;F.chain=(F.chain||0)+1;F.last=''}}
  F.was={f:was.f,up:was.up,d:sub(was.P,r.P)};F.big=big||!!flightAt(g.s);F.s0=g.s;g.wing=F;g.air=null;g.vz=undefined;g.kite=null;g.held=g.flick=g.down=0;g.want_=0;if(big&&!A?.edge)g.jumps++;if(!g.alone)g.events.push(...(big?[...(A?.edge?[]:[['jump',true]]),['gate','wing']]:[['stunt','open']]))};
// lets go of it in the air: from there on it is a jump again, with all that belongs to one
const let_go=g=>{const F=g.wing;const z=g.path.at(g.s).z+lay_(g)+g.y;g.drop_();const A=g.air=new Jump(1,true,(g.jumps++*1.93)%6.28);A.list=SNOW;A.free=true;A.vx=g.v;A.room=0;A.kept=F;if(RUN.lay)g.vz=F.w;A.from={z,v:g.v,V:hypot(g.v,F.w)};g.edge=null;const f=g.fore=foresee(g,A);A.left=A.T=max(.05,f.t-(f.how>1?f.need:0));if(!g.alone)g.events.push(['stunt','off'])};
// over the edge of a cliff whoever rides by hand falls first, and has all his tricks. does he ask for one, the fall is his (own): one after the other, for as long as he likes, and the wing comes when he calls it or in the last moment, where he would not stand the landing. does he nothing, it opens after WAIT seconds
export const WAIT=.7;
export const falls_=g=>{const A=g.air||new Jump(1,true,(g.jumps++*1.93)%6.28),w=RUN.lay?g.air?g.vz??g.vy+climb(g):g.rise??climb(g):0;if(!g.air)g.events.push(['jump',true]);g.air=A;A.list=SNOW;A.big=A.free=A.edge=true;A.auto=false;A.own=!!(A.turn||A.grab||A.next||A.done.length);A.since=A.t;A.vx=g.v;A.room=0;A.kept=null;if(RUN.lay)g.vz=w;A.from={z:g.path.at(g.s).z+lay_(g)+g.y,v:g.v,V:hypot(g.v,w)};g.edge=null;const f=g.fore=foresee(g,A);A.left=max(.05,f.t-(f.how>1?f.need:0));A.T=A.t+A.left};
// where the whole mountain is ground (peak-ride.js): how high it lies there over the line, and how fast it sinks away under him along his way, m/s. go: how fast he goes along the line
const lay_=r=>RUN.lay?bed(r.s,r.u):0,sinks_=(r,go)=>RUN.lay&&r.s>=RUN.GATE?-climb(r):q_(r)*go;
// ---------- the free fall. it pulls at him as it does in the world, and the air holds him back the more the faster he falls: least folded up (up), most with arms and legs spread out (space). turning over and a hand at the board make him small as well
const sail_=A=>mix(mix(AIR[1],AIR[2],A.small_||0),AIR[0],A.wide_||0);
export const plunge=(g,A,dt)=>{const p=g.path.at(g.s),[wide,tuck]=A.hands||[],spread=wide&&!A.turn&&!A.grab?1:0,small=tuck||A.turn||A.grab?1:0;A.small_=ease(A.small_||0,small*(1-spread),6,dt);A.wide_=ease(A.wide_||0,spread,6,dt);
  const all=!!RUN.lay,w=all?g.vz??=g.vy+climb(g,p):g.vy-p.g*A.vx,V=hypot(A.vx,w),k=sail_(A),v0=A.vx;A.vx=max(3,A.vx-k*V*A.vx*dt);g.v=A.vx;if(all){g.vu*=A.vx/v0;g.vz+=(FALLS-9.81-k*V*w)*dt}else g.vy+=(FALLS-9.81-k*V*w)*dt;   // FALLS is what the ride itself pulls him down with in any jump
  if((A.look=(A.look||0)-dt)<=0){A.look=.05;const f=g.fore=foresee(g,A);A.room=f.how>1&&!g.done?f.need:0}else{g.fore.t-=dt;g.fore.need=max(.1,g.fore.need)}g.fore.high=over(g)};
// where it ends if he does nothing: t: in how many seconds, hard: how hard, straight into the snow. how: 0 he stands it, 1 only just, 2 a fall. need: how many seconds before that the wing has to open
const foresee=(g,A)=>{const P=g.path,h=.05,way=[];const all=!!RUN.lay;let s=g.s,u=g.u,p=P.at(s),v=A.vx??g.v,w=g.wing?g.wing.w:all?g.vz??g.vy+climb(g,p):g.vy-p.g*v,z=p.z+lay_(g)+g.y,t=0,k=sail_(A),G_=0;const side=all?clamp(g.vu/max(g.v,1),-.95,.95):0,on=sqrt(1-side*side);while(t<8){way.push([s,z,v,w,u]);const V=hypot(v,w);v-=k*V*v*h;w-=(9.81+k*V*w)*h;s+=v*on*h/max(.6,1-p.k*u);u+=v*side*h;z+=w*h;t+=h;p=P.at(s);if(z<=p.z-drop(s)+lay_({s,u}))break}let steep;if(all){const T=tiltAt(p,s,u);G_=-(T[0]*on+T[1]*side);steep=sqrt(1+T[0]*T[0]+T[1]*T[1])}else{G_=p.g+dip(s);steep=hypot(1,G_)}const sinks=max(0,-w-G_*v),hard=sinks/steep,how=stands(hard,s,u);
  // how late the wing may open is not guessed: it is flown, from where he will be by then, and moved until the lowest of it is right. after the first time one try for each look is enough
  let need=A.need??.40+.0170*sinks;if(how>1)for(let i=A.need?1:4;i>0;i--){const x=clamp((t-need)/h,0,way.length-1.001),j=x|0,q=way[j].map((a,k)=>mix(a,(way[j+1]||way[j])[k],x-j));need=clamp(need+clamp((CLEAR-lowest(g,q))/max(8,sinks),-.2,.2),.35,t+.3)}
  if(how>1)A.need=need;return{t,hard,how,need,high:over(g)}};
// the lowest he comes if the wing opens at metre s and height z, v and w fast, and nobody touches a key. below 0: he would come down first
const NONE={steer:0},lowest=(g,[s,z,v,w,u])=>{const P=g.path,h=1/60,F=start(v,w,0,true),r={s,u,v,vu:RUN.lay?g.vu*v/max(g.v,1):0,path:P,wing:F};r.y=z-P.at(s).z-lay_(r);let low=99;F.old=g.air?.kept?g.air.kept.age+(g.air.kept.old||0):0;for(let i=0;i<110;i++){const p=P.at(r.s),l=lay_(r);fly(r,h,NONE,p);if(RUN.lay){r.s+=sqrt(max(0,r.v*r.v-r.vu*r.vu))*h/max(.6,1-p.k*r.u);r.u+=r.vu*h}else r.s+=r.v*h;r.y+=p.z+l+F.w*h-P.at(r.s).z-lay_(r);const o=over(r),up=F.w+sinks_(r,r.v);low=min(low,o);if(o<0)return up*.12;if(F.open>.9&&up>-2.5)break}return low};
// ---------- what is left of his speed when he comes down. v: over the ground, w: up, G: how steep the slope falls. he keeps what goes along the slope, so a steep fall onto a steep slope becomes speed, and the better his way fits the slope the more. low: how he came down before that, 0 to 1: a dive that ends just over the snow pays. never less than before
const keeps=(v,w,G,low,own=1)=>{const L=hypot(1,G),n=max(0,-w-G*v)/L,along=max(1,(v-w*G)/L),fit=1-sst(.10,.60,atan2(n,along));return clamp(along/L-v+own*fit*(GAIN[0]+2.2*low),own*GAIN[0]*fit,GAIN[1])};
const pays=(g,x,holds=HOLDS)=>{if(!(x>.05)||g.done||g.alone&&!g.fair)return 0;   /* the rival who is no equal rides by his plan */x=min(x,max(0,42-g.v));g.rush={x,at:g.time,v:g.v,in:max(GAIN[2],x/13),for:holds};return x};
export const paid=(g,dt)=>{const q=g.rush;if(!q)return;if(q.loss!==undefined){const d=min(q.loss,(q.much??=q.loss*4)*dt);g.v=max(3,g.v-d);if((q.loss-=d)<1e-6||g.wing)g.rush=null;return}const t=g.time-q.at;if(g.crash||t<0||t>q.for||g.wing||g.air&&t>1){g.rush=null;return}// it comes softly, and he runs on with it: for some seconds the snow and the wind take little of it, unless he brakes
  if(g.edge?.skid>.3)return;const want=q.v+q.x*sst(0,q.in,t+dt)-1.1*max(0,t-q.in);if(g.v<want)g.v=min(want,g.v+(t<q.in+.1?22:6.5*(1-sst(1.4,q.for,t)))*dt)};
// down out of a jump or a free fall, without the wing. l: what tricks.js says of it (land)
export const landed=(g,A,l)=>{if(!g.ski||!(A.big||A.free))return l;const p=g.path.at(g.s),G=sinks_(g,g.v)/max(g.v,3),w=RUN.lay?g.vz??g.vy+climb(g,p):g.vy-p.g*g.v,T=RUN.lay&&tiltAt(p,g.s,g.u),hard=max(0,-w-G*g.v)/(T?sqrt(1+T[0]*T[0]+T[1]*T[1]):hypot(1,G));
  if(A.free){const tidy=!l.how,K=A.kept,q=A.from;l.how=max(l.how,stands(hard,g.s,g.u));if(l.how<2){const[word,much]=K?flight(K):[[],0];l.names=[...word,...(K?.names||[]).map(times),...l.names,...(A.t>1.1?['Free fall']:[])];l.pts=round((much+(l.pts*(tidy&&l.how?.5:1)+((K?.pts||0)+(A.t>1.1?120*min(5,A.t):0))*(l.how?.5:1)))/10)*10;
      // never slower for having let go: the height he gave up becomes speed, as the wing would have made it. when it only just holds, most of it, and at the least what he had before
      const as=min(max(33,q.v),sqrt(q.V**2+2*9.81*KEEPS[0]*max(0,q.z-p.z-lay_(g)-g.y))/hypot(1,G)+KEEPS[2])-g.v,more=l.names.length>word.length+(A.t>1.1?1:0)?1.3:0;l.fast=pays(g,l.how?max(q.v+2-g.v,KEEPS[1]*as):max(keeps(g.v,w,G,sst(9,22,-w)),as)+more,HOLDS+1.2)}g.fore=null}
  else if(!l.how)l.fast=pays(g,min(1.2,.25*keeps(g.v,w,G,0,0)),GAIN[2]);if(l.fast>2.2&&!g.alone)g.events.push(['stunt','fast',l.fast*3.6]);return l};
// over the edge of a cliff he flies by himself, unless he is in the middle of a trick: then as soon as that is over
export const lip=(g,s0)=>{const f=!g.done&&crossed(s0,g.s)&&(!RUN.lay||over(g)>4);if(!f)return false;if(g.byHand)return true;if(g.air?.turn||g.air?.tail){const A=g.air;A.auto=true;A.room=max(0,until(g,FALLS)-1);return false}return true};
// at the beginning of every step. inp: his keys, own: whoever rides by himself says it here
export const wings=(g,dt,inp)=>{if(!RUN.SAILS)return;g.want_=inp.wing?ASK:max(0,(g.want_||0)-dt);const self=inp.sure!==undefined,F=g.wing,A=g.air;g.byHand=!self&&!g.alone||!!g.told;/* told: a friend, who does what is heard of him (friends.js) */
  if(F){if(g.want_&&F.big&&F.t<.5&&!F.quick){F.fast=2.2;g.want_=0}else if(g.want_&&F.open>.9&&over(g)>2&&!g.done){   // at once, where he can land like that or has room to open it again. in a roll, or while he looks up the hill in a spiral, as soon as he is round
        if(F.trick||F.helix&&cos(F.psi)<.6)g.want_=max(g.want_,dt*2);else{const f=foresee(g,{vx:g.v});if(f.how<2||f.t>f.need+.35){let_go(g);g.want_=0;return}}}
    F.own=!self;if(!self)round_(g,F,inp,dt);
    if(inp.stunt)F.ask=[inp.stunt,inp.way||1,.25];if(F.ask&&!F.helix){if(begin(g,F.ask[0],F.ask[1])||(F.ask[2]-=dt)<=0)F.ask=null}else if(self&&!F.trick&&F.t>2.9)show(g,F);return}
  if(A){A.hands=[inp.slide,inp.tuck];const h=over(g),left=(A.left||0)+(A.room||0),cliff=flightAt(g.s),kite=g.kite;if(A.edge&&(inp.trick||A.turn||A.grab))A.own=true;if(swings(g)){if(g.want_)g.want_=max(g.want_,dt*2);return}
    if(self&&A.big&&A.wings===undefined&&g.s>RUN.GATE)A.wings=left>1&&(g.jumps+(g.salt||0))%2===0&&!(RUN.LANES&&choiceAt(g.s));   // whoever rides by himself shows his tricks in one jump and the wing in the next (tricks.js, perform)
    if(!can(g))return;const fore=A.free?g.fore:null;
    // by himself: over a cliff when he does nothing or time runs out, and with the wing still over his head whenever the ground falls away
    // high up and with nothing done yet it is the great wing, as over any edge, and with the key it opens quicker
    if(A.edge&&!A.own&&!g.told&&h>12&&(g.want_||A.t-A.since>=WAIT)){const key=g.want_;open(g,true);if(key)g.wing.fast=2.2;return}
    // in a free fall it opens by itself only where he would not stand it, and only just in time
    if(g.want_||fore&&!(g.alone&&!self)&&fore.how>1&&fore.t<fore.need||cliff&&!A.free&&drop(g.s)>5&&(!RUN.lay||h>7)&&!A.turn&&!A.grab&&(A.auto||left<1.7||A.t>1.3)||kite&&left>.55&&!A.turn&&!A.grab||self&&A.t>.22&&left>.75&&h>1.3&&!A.turn&&!A.grab&&!(A.plan?.length&&A.t<.5))open(g);return}
  // on the snow with the wing over his head
  const K=g.kite;if(K){K.t+=dt;const p=g.path.at(g.s),S=K.F.sail;K.F.size=ease(K.F.size,.72,2,dt);K.F.open0=1;K.bank=ease(K.bank||0,g.lean*.5+(inp.steer||0)*.12,5,dt);S?.step(dt,{t:9,brake:[0,0],load:.55,v:g.v});
    if(inp.pull&&K.t>.35&&g.v>LIFT[0]&&!g.done){const a=g.turned(),go=g.v*cos(g.slip||0),F=start(g.v,-sinks_(g,go)+LIFT[1],9);Object.assign(F,{sail:S,size:K.F.size,big:!!flightAt(g.s),bank:K.bank,quick:true,age:0,s0:g.s,was:{f:a.f,up:a.up,d:[0,0,0]},again:true});g.wing=F;g.kite=null;g.vy=F.w+p.g*go;   /* up from the ground as it lies under him, not from the line of the path: on the floor of a valley those are two things */g.jumps++;if(!g.alone)g.events.push(['stunt','up']);return}
    if(inp.pull&&K.t<=.35&&g.v>LIFT[0])inp.slide=false;   // the key that lifts him is held a moment too early: it does not brake
    if(K.t>STAY||g.done||g.v<7||g.s<RUN.GATE)g.drop_()}};
// the rival shows a roll where there is room for it, one in two flights
const show=(g,F)=>{if(F.shown||over(g)<9||(g.jumps+(g.salt||0))%2)return;F.shown=true;begin(g,'roll',g.u>0?-1:1)};
// what comes out of how he flies: round and round, from side to side, back out of a stall
const pillar=g=>(RUN.ARCHES||[]).some(c=>c.w<30&&abs(c.at-g.s-8)<24);
const round_=(g,F,inp,dt)=>{const h=over(g)-.5*max(0,-F.w-sinks_(g,g.v)-11),turns=inp.tuck&&!inp.pull&&abs(inp.steer||0)>.6&&F.open>.9&&!F.trick,H=F.helix;
  if(F.round){credit(g,'spiral','Spiral dive',h,.8+.25*F.round);F.round=0}
  if(H){const other=inp.steer*H.way<-.3;if(!turns||other||pillar(g)&&H.n)untwist(F,other);else again(F);return}
  F.wind=turns?(F.wind||0)+dt:0;if(!turns)F.tug=false;if(F.wind>.55&&!F.tug&&(h<=RING||pillar(g))){F.tug=true;F.bank_-=sign(inp.steer)*2.6;g.hit=max(g.hit||0,.18)}   // no room for one: the wing gives a short tug instead
  else if(F.wind>.55&&h>RING&&!pillar(g)){twist(g,sign(inp.steer));F.wind=0;if(!g.alone)g.events.push(['stunt','go','Spiral dive'])}
  const S=F.swung;if(S){F.swung=null;if(S.ok&&S.peak>1.17)credit(g,'over','Wingover',h,.7+1.1*sst(1.17,1.52,S.peak))}
  if(F.stalled!==undefined){if(F.stalled!==null&&h>2)credit(g,'stall','Stall',h);F.stalled=undefined}};
// along the snow: he came down fast and flat, holds the wing low (up) and lets the board draw through the top of it, or leans over until his hand does. says whether he goes on
const skims=(g,F,inp,dt,hard,go,q,floor)=>{const K=F.skim,on=inp.tuck&&!inp.pull&&!F.trick&&!F.helix&&!g.done&&F.own&&g.v>(K?SKIM[0]-2:SKIM[0])&&abs(F.bank)<.60&&(K?.t||0)<SKIM[1]&&hard<HARD[0]*.85;if(!on)return false;
  const k=F.skim??={t:0,m:0,hand:0,puff:0,way:0};k.t+=dt;k.m+=g.v*dt;k.off=0;const lean=abs(F.bank)>.16;if(lean){k.hand+=dt;k.way=sign(F.bank)}g.v=max(3,g.v-SKIM[2]*dt);g.acc=sign(F.bank||1)*(5+36*abs(F.bank));if(!k.puff){k.puff=1;g.thuds.push(3)}if(k.t<=dt*1.5){g.feel.thump=.5;g.hit=max(g.hit||0,.10)}
  F.load=1;F.w=-sinks_(g,go);g.y=floor+.005;g.vy=F.w+q.g*go;return true};
const skimmed=(g,F)=>{const k=F.skim;F.skim=null;if(!k||k.t<.28)return;const hand=k.hand>k.t*.4;credit(g,hand?'drag':'swoop',(hand?'Hand drag ':'Swoop ')+round(k.m)+' m',1,.6+.9*sst(10,70,k.m))};
// ---------- under the wing: one step. up and down is reckoned in the world (F.w), y and vy follow from it: over the line of the path
export const soar=(g,dt,inp,p)=>{{const B=g.bal;if(B.on>0)for(const k of['x','v','y','w','on'])B[k]=ease(B[k],0,3,dt)}   // he hangs on lines: whatever had him off balance dies away
  const F=g.wing,s0=g.s,u0=g.u,R=g.ramps,was=over(g);if(g.done)inp={steer:clamp((centre(g.s,g.u)-.4-g.u)*.12-F.psi*1.4,-.6,.6),dive:.45};g.under=R?.on(g.s,g.u)?R.high(g.s,g.u):0;fly(g,dt,inp,p);
  (F.sail??=new Sail(g.feel.k.seed)).step(dt,{t:F.quick?max(F.t,.36):F.t,brake:F.pulled||[0,0],load:mix(1,F.load,.8),v:F.V,fold:F.stall?.x||0});
  const push=g.alone&&!g.fair?0:(g.flow??=new Flow()).step(dt,g,inp.flow,inp.auto);if(push&&F.V<44){g.v+=push*dt;g.vu=g.v*sin(F.psi)}g.acc=0;F.deep=max((F.deep||0)*Math.exp(-dt/2.2),-F.w-sinks_(g,g.v));{const H=max(room(g.s)+.3,abs(g.u)-8*dt);g.u=clamp(g.u+g.vu*dt,-H,H)}   /* he may have fallen in from farther out */
  const go=g.v*cos(F.psi)/max(.6,1-p.k*g.u);g.s+=go*dt;g.top=max(g.top,g.v);
  const q=g.path.at(g.s),z0=g.y+p.z+lay_({s:s0,u:u0});g.y=z0+F.w*dt-q.z-lay_(g);g.vy=F.w+q.g*go;g.tuck=ease(g.tuck,F.dive,4,dt);g.slideW=0;g.moves.step(dt,0,1,false);g.moves.air=min(1,(g.moves.air||0)+dt/.3);g.moves.arms=min(1,(g.moves.arms||0)+dt/.55);g.moves.tight=max(0,(g.moves.tight||0)-dt/.40);/* whoever was folded up for a grab opens out as the wing does, and not in one picture */
  g.pitch=ease(g.pitch,clamp(atan2(F.w,g.v)*.6+q.g*.9,-.5,.5),4,dt);g.lean=ease(g.lean,F.bank*.8,8,dt);g.slip=F.helix?F.psi:atan2(g.vu,g.v);g.gaze=ease(g.gaze,clamp(F.bank*.5,-.42,.42),3.2,dt);g.feel.step(dt,g);
  // his body is a weight on a line some four metres long: it goes after the wing, past it and back, once or twice
  {const w=4.6,z=.62;F.roll_=(F.roll_||0)+(w*w*(F.bank*.94-F.roll)-2*z*w*(F.roll_||0))*dt;F.roll+=F.roll_*dt;const to=clamp(atan2(F.w,g.v)*.30+.22*F.brake-.12*F.dive+.75*(F.stall?.x||0),-.5,.7);F.nod_=(F.nod_||0)+(w*w*(to-F.nod)-2*z*w*(F.nod_||0))*dt;F.nod+=F.nod_*dt;F.nose=ease(F.nose,atan2(F.w,g.v)*.55+.10*F.brake-.16*F.dive,3,dt)}
  // he draws his knees up while he turns over
  if(F.trick){const k=F.trick;k.time+=dt;k.low=min(k.low,over(g));if(k.time>=k.secs)done(g)}F.low_=ease(F.low_||0,F.skim?1:0,F.skim?9:5,dt);F.body={fold:F.trick?sin(PI*clamp(F.trick.time/F.trick.secs,0,1)):0,quick:F.quick,skim:F.low_,hand:F.skim&&abs(F.bank)>.12?sign(F.bank)*F.low_:0,stall:F.stall?.x||0};
  for(const c of RUN.ARCHES||[])if(s0<c.at&&g.s>=c.at){const x=abs(g.u-c.u),y=g.y+lay_(g);if(x<c.w&&y<c.hi){if(!g.alone&&!g.paid.includes(c)){g.paid.push(c);const n=200*g.link();g.score+=n;g.passes+=n;g.flow?.add(g,.22);g.events.push(['arch',c,n])}}else if(x<c.w+1.9&&y<c.hi+1.9&&!(c.open&&x<c.w)){g.tumble();if(g.crash){g.camera(dt);return}}}
  // needles, trees and houses stand in his way up there as well, and the world ends where it ends
  if(RUN.lay&&!g.alone){const h=hits(g),out=abs(g.u)>RUN.reach;if(h&&h!=='brush'||out&&!g.done){g.tumble();if(g.crash){g.fall.rock={what:out?'over the rim':INTO[h]||'into the rock'};g.camera(dt);return}}}
  if(RUN.GATES&&g.s>RUN.GATE&&over(g)<7&&heads(g,dt))return;
  const high=R?.on(g.s,g.u)?R.high(g.s,g.u):0,floor=high-drop(g.s);
  if(g.y<=floor+(F.skim?.07:0)&&F.age>(F.again?.4:F.quick?.01:.12)&&(!F.big||F.quick||g.s>F.s0+4||g.y<floor-.25)){if(!skims(g,F,inp,dt,max(0,-(F.w+sinks_(g,go))),go,q,floor)){skimmed(g,F);touch(g,F,q,go,floor);if(g.crash){g.camera(dt);return}}}
  else if(F.again&&F.age<=.4&&g.y<floor+.01){g.y=floor+.01;F.w=max(F.w,.5-sinks_(g,go))}   // just lifted off he does not touch down again at once
  else if(F.skim&&(F.skim.off=(F.skim.off||0)+dt)>.18){skimmed(g,F);if(g.v>SKIM[0])F.w=max(F.w,F.w+1.2)}
  if(g.chain&&g.time-g.chainT>4.5)g.chain=0;g.traffic.step(dt,g);if(!g.alone){g.rocks.step(dt,g);g.cones.step(dt,g)}g.mate?.step(dt);g.camera(dt)};
const q_=g=>g.path.at(g.s).g+dip(g.s);   // how steep the ground under him is
// what the flight itself pays, whether he keeps the wing to the end or lets go of it
const flight=F=>{const big=F.age+(F.old||0)>4&&!F.again||F.big&&F.age>2&&!F.again;return big?[['Flight'],500]:F.age>1.2&&!F.again&&!F.names.length?[['Glide'],min(400,round(F.age*8)*10)]:[[],F.age>.6&&!F.again?min(400,round(F.age*8)*10):0]};
// down on the snow
const touch=(g,F,q,go,floor)=>{const hard=max(0,-(F.w+sinks_(g,go))),tip=abs(F.bank),head=inverted(F),how=hard>HARD[1]||tip>TIP[1]||head?2:hard>HARD[0]||tip>TIP[0]||F.trick?1:0;g.y=floor;g.vy=0;
  if(how===2&&!g.alone){g.tumble();if(g.crash){g.fall.down=true;if(head||F.trick)g.fall.trick=true;else if(RUN.lay)g.fall.rock={what:'too hard'};return}}
  F.helix=F.stall=null;const G=sinks_(g,go)/max(go,3),flew=F.big?sst(1.5,3.5,F.age+(F.old||0)):sst(5,9,F.age),fast=how?0:pays(g,keeps(g.v,F.w,G,sst(7,20,F.deep||0))*flew,flew>.5?HOLDS:GAIN[2]);   // a hop with the wing over a bump is no flight, and gives nothing
  if(fast>2.2&&!g.alone)g.events.push(['stunt','fast',fast*3.6]);
  const a=g.turned();g.wing=g.edge=null;g.kite={F,t:0,bank:F.bank};g.soft=apart(a,g.root(),g.time);F.trick=F.next=null;
  g.feel.thump=max(.6,min(hard,9))*(how?1.5:1);g.hit=max(g.hit||0,min(.55,hard*.055));g.landed=g.time;if(how)g.rush={loss:g.v*(hard>HARD[0]?.2:.08)};   // what a rough one costs goes within a quarter of a second
  if(!g.alone){g.thuds.push(hard);const[word,much]=flight(F),l={how:min(1,how),names:[...word,...F.names.map(times)],pts:much+F.pts,t:F.age,top:0,hard,wing:true};if(how)l.pts=round(l.pts/20)*10;if(l.pts){l.pts*=g.link();g.score+=l.pts;g.passes+=l.pts}g.flow?.add(g,how?0:.05);g.events.push(['land',l])}};
// ---------- how it is drawn: he, his board, the wing and its lines turn as one about a place over his shoulders. o: {P, r, f, up}
const HUB=1.15;
export const spin=g=>{const a=turnOf(g.wing);if(!a)return null;const k=g.wing.trick.kind,v=g.airy(0,k==='roll'?atan2(g.wing.w,g.v)*.8:0),P=g.hold_();return{n:k==='roll'?v.f:v.r,a,c:[P[0],P[1],P[2]+HUB]}};
const about=(n,a,v)=>{const c=cos(a),s=sin(a);return add(add(mul(v,c),mul(cross(n,v),s)),mul(n,dot(n,v)*(1-c)))};
export const spun=(q,w,k=1)=>{if(!w)return q;const go=v=>about(w.n,w.a*k,v),P=add(w.c,go(sub(q.P,w.c))),r=go(q.r),f=go(q.f),up=go(q.up);return{...q,P,r,f,up,...(q.m?{m:new Float32Array([...r,0,...f,0,...up,0,...P,1])}:{})}};
// from under the wing to standing on his own: how far he is turned and moved against where he would be, and how that goes over into it. he may begin a trick meanwhile: the turn is laid over it, so nothing jumps. the same when he is down before a trick is quite round. at: when that was. SOFT: seconds
const SOFT=.42;export const apart=(a,b,at)=>{const k=['r','f','up'],n=k.map(x=>cross(b[x],a[x])).reduce(add).map(x=>x/2),s=hypot(...n),c=(k.reduce((q,x)=>q+dot(a[x],b[x]),0)-1)/2;return{n:s>1e-5?mul(n,1/s):[0,0,1],a:s>1e-5?atan2(s,c):0,d:sub(a.P,b.P),at}};
export const settle=(q,g)=>{const k=g.soft,t=k?g.time-k.at:9;if(!(t>=0&&t<SOFT)||g.fall)return q;const w=1-sst(0,SOFT,t),P=add(q.P,mul(k.d,w));return spun({...q,P},{n:k.n,a:k.a*w,c:P})};
// for the picture in his eyes: the ride as if he were not turning, and at the end the whole picture turned (eyes.js). with less movement asked for it only tips a little and comes back
export const calmed=(w,R,U,F)=>{if(!w)return[R,U,F];const a=CALM.k>=1?w.a:sin(w.a)*.5*CALM.k,go=v=>about(w.n,a,v);return[go(R),go(U),go(F)]};
// ---------- friends: in the numbers there are for tricks (net.js), those that nobody can do on snow say what a wing does: 3 it is open, 4 a roll, 10 a loop. the byte of the grab then says how he steers and pulls
export const wired=g=>{const F=g.wing,k=F.trick;return{id:k?k.kind==='roll'?4:10:3,more:clamp(round((g.wing.bank/1.1+1)*7),0,15)|(F.trick?F.trick.way<0?1:2:F.brake>.5?1:F.dive>.5?2:0)<<4}};
export const winged=(r,q)=>{const on=q.air&&(q.trick===3||q.trick===4||q.trick===10)&&r.s>RUN.GATE&&!!RUN.SAILS;if(!on){if(r.wing&&q.air&&r.wing.open>.9&&over(r)>3){let_go(r);return null}   // he has let go of his
    if(r.wing&&!r.wing.big)r.wing.down_=(r.wing.down_||0)+1;return r.wing?{...q,trick:0,steer:0,slide:false,tuck:false,dive:.5}:null}
  if(!r.wing&&!r.crash){if(!r.air&&!r.kite)r.y+=1.2;open(r)}const k=q.trick!==3;return{...q,trick:0,slide:false,tuck:!k&&q.turns===2,pull:!k&&q.turns===1,steer:k?0:clamp(q.grip/7-1,-1,1),...(k&&!r.wing?.trick&&r.trick_!==q.t?{stunt:q.trick===4?'roll':'loop',way:q.turns===1?-1:1}:{})}};
