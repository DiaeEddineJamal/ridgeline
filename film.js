// Where the picture of the snow course looks for its shots: what is coming and how he rides, as wishes the camera behind him (near.js) follows, and the few pictures that stand on their own, before the start and after the finish.
// Nothing in here knows a metre by heart: ramps, gates, the fork, cliffs and the finish are asked from the run (RUN) and the ride, so another course gets the same shots in its own places.
// The ideas: he keeps his place while the land and his edge move the picture; it starts a little BEFORE what comes; farther back always means a longer lens. No cut, no slow motion and no turning away from where he goes as long as he steers
import {RUN,FINISH,RHW,clamp,mix,sst,extra,drop,profile,place,cross} from './world.js';
import {tillLip} from './flights.js';
import {around,SOFT} from './carve.js';
const {sin,cos,atan2,atan,tan,max,min,abs,hypot,PI}=Math,G=9.81;
const many=x=>x?[].concat(x):[];
// ---------- what stands on the piste and can come between him and the camera: both flags of every gate, trees, rocks and signs. [metre, metres to the right, half its width]
let of=null,list=[];const standing=()=>{if(of!==RUN.GATES){of=RUN.GATES;list=[...(RUN.GATES||[]).filter(q=>!q.mark).flatMap(q=>[[q.s,q.u-q.w,.15],[q.s,q.u+q.w,.15]]),...(RUN.BLOCKS||[]).map(b=>[b.s,b.u,b.r])]}return list};
// how far to the left and to the right of him the camera may stand, and whether something is near. looked for a little ahead, so that it sways before he gets there and not after
const CLEAR=.70,room=(g,P,h)=>{let lo=-9,hi=9;const v=max(g.v,6),near=(d,x,r)=>{if(d<-6||d>v*.45)return;const y=d>0?x-g.vu*d/v:x,c=CLEAR+min(r,.5);if(abs(y)>c+1.4)return;if(y>0)hi=min(hi,y-c);else lo=max(lo,y+c)};
  if(!(g.air&&g.y>3))for(const[s,u,r]of standing())near(s-g.s,u-g.u,r);
  {const S=sin(h),C=cos(h);for(const T of around(P[0],P[1])){const x=T[0]-P[0],y=T[1]-P[1];if(T[3]>P[2]+.3)near(x*S+y*C,x*C-y*S,min(T[4]??T[2],.9))}}
  const near_=lo>-9||hi<9;for(const o of[-1,1])for(const s of[g.s-3,g.s+v*.3]){const q=RUN.side?.(s,o),e=RHW+extra(s)+(q?q.at:SOFT)-.45;if(o>0)hi=min(hi,e-g.u);else lo=max(lo,-e-g.u)}return[lo,hi,near_]};
// ---------- the wishes, 0 to 1 each. added to what eyes.js tells about the ride (gaze)
export const tell=g=>{const path=g.path,s=g.s,v=max(g.v,6),at=x=>path.at(s+x).g,A=g.air?.big&&!g.wing?g.air:null,on=!g.air&&!g.wing,p=path.at(s),t=tillLip(s,g.v),S=sin(g.slip),C=cos(g.slip);
  // he leaves the ground soon: a ramp on his line, or ground that falls away faster than he does (gates.js, brow). load: right now, calm: far enough off that nothing has to keep still for it
  let load=0,soon=0;if(on){for(const q of g.ramps?.list||[]){const d=(q.s+q.len-s)/v;if(q.little||d<0||d>1.5||abs(g.u-q.u)>q.w+.6)continue;load=max(load,sst(.75,.2,d));soon=max(soon,sst(1.5,.9,d))}
    if(s>RUN.GATE&&drop(s)<=0)for(let i=1;i<=15;i++){const d=i*.1,b=(at(v*d+1.2)-at(v*d-1.2))/2.4*v*v/G,w=sst(1.0,1.4,b);if(w>0){load=max(load,w*sst(.75,.2,d));soon=max(soon,w*sst(1.5,.9,d))}}}
  // in the air: big, how long a jump it is. part: how much of it is over
  const big=A?.T?sst(.35,1.4,A.T):0,part=A?.T?clamp(1-A.left/A.T,0,1):0;
  const g0=at(0),g1=at(v*.7),g2=at(v*1.2),fork=on?max(0,...many(RUN.FORKS||RUN.FORK).map(F=>{const d=(F.nose-s)/v;return sst(2.7,1.4,d)*sst(0,.55,d)})):0;
  // down from the wing: how far it stands away then goes by how long he flew. a wing he only packs away on the snow is none of that
  if(g.wing)g.cam.flew=g.wing.t;const long=sst(3,7,g.cam.flew||0),off=g.kite?g.kite.t:g.shed&&!g.shed.plain?g.shed.t:9;
  const kind=g.edge?.kind||{ice:0,loose:0},h=p.h+g.slip,P=place(path,s,g.u,g.y);
  return{load,big,part,side:g.u>0?-1:1,
    over:on?sst(.03,.15,g2-g0)*(1-soon):0,under:on?sst(.03,.15,g0-g2):0,steep:sst(.26,.44,g1),
    cliff:on&&t<0?sst(-3,-1.3,t):0,out:mix(.4,1,long)*(g.wing?1:1-sst(mix(.5,1.1,long),mix(1.7,2.9,long),off)),fork,
    skid:g.slideW||0,ice:kind.ice,loose:kind.loose,past:g.done?max(0,s-FINISH):0,
    room:room(g,P,h),down:x=>path.at(s+x).g*C,
    // how high the ground is at a place beside him, a ahead and b to the right, seen the way he goes. with what one rides over, and with the walls and banks beside the piste
    land:(a,b)=>{const s1=s+a*C-b*S,u1=g.u+a*S+b*C;return path.at(s1).z+profile(s1,u1)+(g.ramps?.high(s1,u1)||0)}}};
// ---------- pictures that stand on their own, where he has nothing to steer: c, where it stands, F, where it looks. id: another one is a real cut
const to=(c,at,fov,x=0,y=0,tall=1.5)=>{const T=tan(fov*PI/360),d=at.map((x,i)=>x-c[i]),h=atan2(d[0],d[1])-atan(x*T),z=atan2(d[2],hypot(d[0],d[1]))-atan(y*T*.5625),F=[sin(h)*cos(z),cos(h)*cos(z),sin(z)],R=[cos(h),-sin(h),0];return{c,F,R,U:cross(R,F),fov}};
const free=(g,s,u,up)=>{const c=place(g.path,s,u,0);c[2]=max(c[2],g.path.at(s).z+profile(s,u))+up;return c};
// AWAY: metres after the line until the cut to the picture from the front. WAIT: seconds before the start, from the picture of the course to him, and from him to the camera he rides with
export const AWAY=25,WAIT=[-3.4,-1.3];
export const shot=g=>{if(!RUN.GATE||g.crash)return null;
  // waiting for friends: the way down from above, sinking slowly to the riders, then low in front of him
  if(g.party&&g.time<WAIT[1]&&!g.done){const t=g.time;if(t<WAIT[0]){const x=clamp((WAIT[0]-t)/6,0,1),c=free(g,g.s-9-5*x,g.u+2.4,2.6+3.2*x);return{id:'way',...to(c,place(g.path,g.s+16,g.u,1),58)}}
    const x=(t-WAIT[0])/(WAIT[1]-WAIT[0]);return{id:'face',...to(free(g,g.s+4.3-.3*x,g.u+(g.u>0?-1:1)*(1.8-.4*x),.55),place(g.path,g.s,g.u,.95),46,.16,-.04)}}
  // over the line: he brakes toward a camera that stands low where he will stop. a long lens at first, so the gates and the sign stack up behind him, and it opens as he comes. he stands right of the middle, the results are on the left
  if(g.done&&g.s>FINISH+AWAY){const stop=RUN.STOP??FINISH+60,at=stop+7.5,c=free(g,at,1.7,.95),P=place(g.path,g.s,g.u,1.02),d=max(3,hypot(P[0]-c[0],P[1]-c[1]));return{id:'front',...to(c,P,clamp(2*atan(1.75/d)*180/PI*1.5,25,46),.30,-.10)}}
  return null};
