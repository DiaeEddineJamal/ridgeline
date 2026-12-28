// Where the picture of the snow course looks for its shots: what is coming and how he rides, as wishes the camera behind him (near.js) follows, and the few pictures that stand on their own, before the start and after the finish.
// Nothing in here knows a metre by heart: ramps, gates, the fork, cliffs and the finish are asked from the run (RUN) and the ride, so another course gets the same shots in its own places.
// The ideas: he keeps his place while the land and his edge move the picture; it starts a little BEFORE what comes; farther back always means a longer lens. No cut, no slow motion and no turning away from where he goes as long as he steers
import {RUN,FINISH,RHW,clamp,mix,sst,extra,drop,profile,place,cross} from './world.js';
import {tillLip} from './flights.js';
import {around,SOFT} from './carve.js';
import {along,forkAt,side as fork} from './gates.js';
const {sin,cos,atan2,atan,tan,tanh,exp,max,min,abs,hypot,PI}=Math,G=9.81;
const many=x=>x?[].concat(x):[];
// ---------- what stands on the piste and can come between him and the camera: both flags of every gate, trees, rocks and signs. [metre, metres to the right, half its width]
let of=null,list=[];const standing=()=>{if(of!==RUN.GATES){of=RUN.GATES;list=[...(RUN.GATES||[]).filter(q=>!q.mark).flatMap(q=>[[q.s,q.u-q.w,.15],[q.s,q.u+q.w,.15]]),...(RUN.BLOCKS||[]).map(b=>[b.s,b.u,b.r]),...(RUN.FORKS||[]).flatMap(F=>[[F.from+20,4.7,15.8],[F.to-14,4.9,15.2]].flatMap(([s,a,b])=>[-b,-a,a,b].map(u=>[s,u+(RUN.mid?.(s)||0),.2])))/* the striped columns at both ends of a fork (build/peak/plant.mjs) */]}return list};
// how far to the left and to the right of him the camera may stand, whether something is near, and whether it has to go up because there are riders on both sides. looked for a little ahead, so that it sways before he gets there and not after
// all of it is measured along the way he goes and not along the piste: he crosses it at up to fifty degrees, and the camera stands behind him on his way
const CLEAR=.70,room=(g,P,h)=>{let lo=-9,hi=9,high=0;const v=max(g.v,6),S1=sin(g.slip),C1=cos(g.slip),turn=(d,x)=>[d*C1+x*S1,x*C1-d*S1],near=(d,y,r)=>{if(d<-6||d>v*.45)return;const c=CLEAR+min(r,.5);if(abs(y)>c+1.4)return;if(y>0)hi=min(hi,y-c);else lo=max(lo,y+c)};
  if(!(g.air&&g.y>3))for(const[s,u,r]of standing())near(...turn(s-g.s,u-g.u),r);
  {const S=sin(h),C=cos(h);for(const T of around(P[0],P[1])){const x=T[0]-P[0],y=T[1]-P[1];if(T[3]>P[2]+.3)near(x*S+y*C,x*C-y*S,min(T[4]??T[2],.9))}}
  // the other riders: whoever is between a metre ahead of him and five behind
  {const a=lo,b=hi;for(const m of g.mates||[]){const r=m.r;if(!r||m.gone||abs(r.s-g.s)>9)continue;const[d,y]=turn(r.s-g.s,r.u-g.u);if(d<1&&d>-5)near(d,y,.5)}if(lo>hi||lo>1.1||hi<-1.1){high=1;lo=a;hi=b}}
  const near_=lo>-9||hi<9;for(const o of[-1,1])for(const s of[g.s-3,g.s+v*.3]){const q=RUN.side?.(s,o),m=RUN.lay&&q?RUN.mid(s):0,e=(RUN.lay&&q?RHW+RUN.wider(s):RHW+extra(s))+(q?q.at:SOFT)-.45,x=g.u-m;if(RUN.lay&&q&&abs(x)>e)continue;/* from behind a wall it is none */if(o>0)hi=min(hi,e-x);else lo=max(lo,-e-x)}return[lo,hi,near_,high]};
// where the way goes next, as he sees it, from -1, far to the left, to 1: the line through the gates a second and a half to two and a half ahead, and the bend of the piste. right before the fork nobody knows which way he will take
const next=(g,v)=>{const F=forkAt(g.s),open=F?sst(F.from-110,F.from-70,g.s)*(1-sst(F.nose-4,F.nose+10,g.s)):0,p=g.path.at(g.s);let x=0;for(const t of[1.5,2,2.5]){const d=v*t;x+=((RUN.GATES?.length?(along(min(g.s+d,FINISH+60),fork(g),RUN.lane?.(g.s,g.u).r||0)-g.u)*(1-open)/d:0)+(g.path.at(g.s+d*.6).h-p.h)*.6)/3}return tanh((x-g.slip*.35)/.075)};
// a gate comes in the next one to three seconds, on the side of the fork where he is: how much of it there is, and where it stands, metres ahead of him on his way and to the right
const gate=(g,v)=>{let m=0,at=[9,0];for(const q of RUN.GATES||[]){if(q.mark||q.way&&q.way*(g.u-(RUN.mid?.(q.s)||0))<0||RUN.lane&&(q.r||0)!==RUN.lane(q.s,g.u).r)continue;const t=(q.s-g.s)/v;if(t>.5&&t<3.4){const w=sst(.5,.9,t)*sst(3.4,2.4,t);if(w>m){const d=q.s-g.s,x=q.u-g.u,S=sin(g.slip),C=cos(g.slip);m=w;at=[d*C+x*S,x*C-d*S]}}}return[m,at]};
// how far to the side the lens itself has to give way, metres, for a pole or a trunk it would come too near to within a third of a second. c: where it stands, h: which way it looks, way: which way he goes, turn: how fast it swings round behind him, a second
const KEEP=.62,poles=(g,P,c,h,way,v,turn)=>{const S=sin(h),C=cos(h),k=h-g.path.at(g.s).h,Sk=sin(k),Ck=cos(k),x0=c[0]-P[0],y0=c[1]-P[1],a0=x0*S+y0*C,b0=x0*C-y0*S,drift=tan(clamp(way-h,-1,1));let push=0,most=0;
  const one=(a,b,r)=>{const t=(a-a0)/v;if(t<-.10||t>.42)return;const y=b-b0-(a-a0)*drift-a0*turn*max(t,0)*.7,need=(KEEP+min(r,.5)-abs(y))*(t>0?sst(.42,.16,t):sst(-.10,0,t));if(need>most){most=need;push=y>0?-need:need}};
  for(const[s,u,r]of standing()){const d=s-g.s,x=u-g.u;if(abs(d)<20)one(d*Ck+x*Sk,x*Ck-d*Sk,r)}for(const T of around(c[0],c[1])){if(T[3]<c[2]-.2)continue;const x=T[0]-P[0],y=T[1]-P[1];one(x*S+y*C,x*C-y*S,min(T[4]??T[2],.9))}return push};
// how steep the ground goes down x metres ahead of him on his way, wherever on the mountain he is. over a lip of a cliff it is the line that says it
export const falling=(g,x)=>{const S=sin(g.slip),C=cos(g.slip),q=g.path,a=g.s+x*C-C,b=g.u+x*S-S,A=q.at(a),B=q.at(a+C*2),d=(A.z+profile(a,b)-B.z-profile(a+C*2,b+S*2))/2;return abs(d)>1.6?A.g*C:clamp(d,-.7,.7)/* the face behind an edge is steeper, but no camera should look down it */};
// ---------- the wishes, 0 to 1 each, only next is -1 to 1. added to what eyes.js tells about the ride (gaze)
export const tell=g=>{const path=g.path,s=g.s,v=max(g.v,6),all_=RUN.lay&&s>RUN.GATE,at=all_?x=>falling(g,x):x=>path.at(s+x).g,A=g.air?.big&&!g.wing?g.air:null,on=!g.air&&!g.wing,p=path.at(s),t=tillLip(s,g.v),S=sin(g.slip),C=cos(g.slip);
  // he leaves the ground soon: a ramp on his line, or ground that falls away faster than he does (peak-ride.js, leaves). load: right now, calm: far enough off that nothing has to keep still for it
  let load=0,soon=0;if(on){for(const q of g.ramps?.list||[]){const d=(q.s+q.len-s)/v;if(q.little||d<0||d>1.5||abs(g.u-q.u)>q.w+.6)continue;load=max(load,sst(.75,.2,d));soon=max(soon,sst(1.5,.9,d))}
    if(s>RUN.GATE&&drop(s)<=0)for(let i=1;i<=15;i++){const d=i*.1,b=(at(v*d+1.2)-at(v*d-1.2))/2.4*v*v/G,w=sst(1.0,1.4,b);if(w>0){load=max(load,w*sst(.75,.2,d));soon=max(soon,w*sst(1.5,.9,d))}}}
  // in the air: big, how long a jump it is. part: how much of it is over
  const big=A?.T?sst(.35,1.4,A.T):0,part=A?.T?clamp(1-A.left/A.T,0,1):0;
  const g0=at(0),g1=at(v*.7),g2=at(v*1.2),fork=on?max(0,...many(RUN.FORKS||RUN.FORK).map(F=>{const d=(F.nose-s)/v;return sst(2.7,1.4,d)*sst(0,.55,d)})):0;
  // down from the wing: how far it stands away then goes by how long he flew. a wing he only packs away on the snow is none of that
  if(g.wing)g.cam.flew=g.wing.t;const long=sst(3,7,g.cam.flew||0),off=g.kite?g.kite.t:g.shed&&!g.shed.plain?g.shed.t:9;
  const kind=g.edge?.kind||{ice:0,loose:0},h=p.h+g.slip,P=place(path,s,g.u,g.y);
  const gate_=on?gate(g,v):[0,[9,0]];
  return{load,soon,big,part,side:g.u>0?-1:1,
    over:on?sst(.03,.15,g2-g0)*(1-soon):0,under:on?sst(.03,.15,g0-g2):0,steep:sst(.26,.44,g1),
    cliff:on&&t<0?sst(-3,-1.3,t):0,out:mix(.4,1,long)*(g.wing?1:1-sst(mix(.5,1.1,long),mix(1.7,2.9,long),off)),fork,
    skid:g.slideW||0,ice:kind.ice,loose:kind.loose,past:g.done?max(0,s-FINISH):0,
    next:on?next(g,v):0,gate:gate_[0],goal:gate_[1],room:room(g,P,h),poles:(c,way,turn=0)=>poles(g,P,c,way,h,v,turn),down:all_?x=>falling(g,x):x=>path.at(s+x).g*C,
    // how high the ground is at a place beside him, a ahead and b to the right, seen along way, which is the way he goes or the way the camera looks. with what one rides over, and with the walls and banks beside the piste
    land:(a,b,way=h)=>{const S=sin(way-p.h),C=cos(way-p.h),s1=s+a*C-b*S,u1=g.u+a*S+b*C;return path.at(s1).z+profile(s1,u1)+(g.ramps?.high(s1,u1)||0)}}};
// ---------- pictures that stand on their own, where he has nothing to steer: c, where it stands, F, where it looks. id: another one is a real cut
const to=(c,at,fov,x=0,y=0,tall=1.5)=>{const T=tan(fov*PI/360),d=at.map((x,i)=>x-c[i]),h=atan2(d[0],d[1])-atan(x*T),z=atan2(d[2],hypot(d[0],d[1]))-atan(y*T*.5625),F=[sin(h)*cos(z),cos(h)*cos(z),sin(z)],R=[cos(h),-sin(h),0];return{c,F,R,U:cross(R,F),fov}};
const free=(g,s,u,up)=>{const c=place(g.path,s,u,0);c[2]=max(c[2],g.path.at(s).z+profile(s,u))+up;return c};
// AWAY: metres after the line until the cut to the picture from the front. WAIT: seconds before the start, from the picture of the course to him, and from him to the camera he rides with
export const AWAY=25,WAIT=[-3.4,-1.3];
// FELL: seconds after he fell until the cut to him from the front
const FELL=.32;
// a fall on snow: one cut, then low over the piste ahead of him, looking up at him. it slides down with him and lets him come nearer as he slows down, and shows him about as large all the time. called in every step of a fall (game.js), so that bumps in the snow do not shake it
export const fallen=(g,dt)=>{if(!RUN.GATE||g.s<RUN.GATE+4||g.done)return;const P=g.path,B=g.fall?.P||place(P,g.s,g.u,.2),c=g.cam.fell??={o:g.u>0?-1:1},k=1-exp(-8*dt),near=sst(.4,3.4,g.crash),s=g.s+mix(7.2,4.6,near),e=max(2,RHW+extra(s)-1),u=clamp(g.u+c.o*mix(2.5,2.8,near),-e,e),q=place(P,s,u,0);
  let z=-1e9;for(const d of[-1.5,0,1.5])z=max(z,P.at(s+d).z-P.at(s).z+profile(s+d,u)+(g.ramps?.high(s+d,u)||0));z=max(z+.80,B[2]-P.at(s).z-4);c.up=c.up===undefined?z:max(z-.35,c.up+(z-c.up)*k);
  const b=B[2]-P.at(g.s).z;c.low=c.low===undefined?b:c.low+(b-c.low)*k;c.c=[q[0],q[1],P.at(s).z+c.up];c.at=[B[0],B[1],P.at(g.s).z+c.low+.15]};
export const shot=g=>{if(!RUN.GATE)return null;
  if(g.crash){const f=g.cam.fell;if(g.crash<FELL||!f?.c)return null;return{id:'fall',...to(f.c,f.at,clamp(2*atan(2.75/hypot(...f.c.map((a,i)=>a-f.at[i])))*180/PI,27,64),0,-.32)}}
  // waiting for friends: the way down from above, sinking slowly to the riders, then low in front of him
  if(g.party&&g.time<WAIT[1]&&!g.done){const t=g.time;if(t<WAIT[0]){const x=clamp((WAIT[0]-t)/6,0,1),c=free(g,g.s-9-5*x,g.u+2.4,2.6+3.2*x);return{id:'way',...to(c,place(g.path,g.s+16,g.u,1),58)}}
    const x=(t-WAIT[0])/(WAIT[1]-WAIT[0]);return{id:'face',...to(free(g,g.s+4.3-.3*x,g.u+(g.u>0?-1:1)*(1.8-.4*x),.55),place(g.path,g.s,g.u,.95),46,.16,-.04)}}
  // over the line: he brakes toward a camera low before him that glides back with him and lets him come. the whole sign stands behind him, left of the middle, he right of it, for the results are on the left. once he stands it goes round him slowly, to the valley and its mountains
  if(g.done&&g.s>FINISH+AWAY){const stop=RUN.STOP??FINISH+60,k=sst(FINISH+AWAY,stop,g.s),d=mix(17,9.5,k),lens=mix(37,42,k),x=.30,P=place(g.path,g.s,g.u,1.02),far=g.s+d-FINISH,u=clamp((x*tan(lens*PI/360)+g.u/d)/(1/d-1/far),-7,7);
    const turns=age=>{const a=1.9*sst(0,17,age),A=atan2(u-g.u,d),r=hypot(d,u-g.u)*(1-.12*sst(0,1.9,a)),c=free(g,g.s+r*cos(A-a),g.u+r*sin(A-a),mix(.45,.8,sst(0,1.9,a)));return{id:'front',...to(c,P,lens,x,-.34),still:g.v<2.5||g.s>stop-3,turns}};return turns(0)}
  return null};
