// Through his own eyes: as long as he hangs under the wing the picture is in the rider's head, from just before the edge of a cliff or from the moment he opens it until he rides on the snow again. All the riding is seen from close behind him (near.js). With C one can have his eyes for the whole of the snow; which of the two it is, is kept (VIEW).
// game.js says how far in it is (want) and what the ride does (gaze), main.js, which knows where his head is, puts the camera there (Eyes)
// How he looks (the lens by speed, how much the horizon tips with him, the springs for load, landing, take-off and speed, the look into the turn) after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission. Our lens is narrower, and it shakes less
import {RUN,clamp,mix,sst,cross,nrm,add,mul,dot,drop} from './world.js';
import {tillLip} from './flights.js';
import {spin,spun,calmed} from './wing.js';
import {Near} from './near.js';
import {tell,shot,falling} from './film.js';
const {sin,cos,atan,atan2,asin,tan,tanh,max,min,abs,exp,PI}=Math,TAU=2*PI;
// ---------- which of the two views it is
const KEY='low-sun-snow-view';// 'wing': his eyes under the wing only. 'eyes': all the way down. ?view=eyes: the same for test pictures, ?view=near: never his eyes
export const VIEW={k:(()=>{try{return /[?&#]view=(near|eyes)/.exec(location.search+location.hash)?.[1]||(localStorage.getItem(KEY)==='eyes'?'eyes':'wing')}catch(e){return'wing'}})(),set(k){this.k=k;try{localStorage.setItem(KEY,k)}catch(e){}},other(){this.set(this.k==='eyes'?'wing':'eyes');return this.k}};
// a run where one rides on snow has both views, any other neither
export const seen=()=>!!RUN.GATE;
// seconds: how long the way in and the way out take, and out of a fall. SOON: before the edge of a cliff the way in begins, STAY: so long he has been on the snow when the way out begins
const IN=.75,OUT=.85,FELL=.30,SOON=.74,STAY=.3;
const there=g=>!!RUN.GATE&&!g.crash&&!g.done&&(g.s>RUN.GATE||!!g.air?.big&&g.s>RUN.GATE-9);
// the camera behind him begins sooner, on the way up to the first jump onto the snow, and stays with him over the finish
const behind=g=>!!RUN.GATE&&!g.crash&&g.s>RUN.GATE-45;
// is he flying? also while he has let go of the wing in the air, for it opens again before the ground
const flying=g=>!!g.wing||!!g.air?.free||g.kite?.t<STAY||!g.air&&g.v>6&&tillLip(g.s,g.v)>-SOON;
// how far in, 0 to 1. g: the ride. was: the same a moment ago, nothing after a cut: then it is there at once
export const want=(g,was,dt)=>{const on=there(g)&&(VIEW.k==='eyes'||VIEW.k==='wing'&&flying(g));return was===undefined?+on:clamp(was+(on?dt/IN:-dt/(g.crash?FELL:OUT)),0,1)};
// and how much of the camera close behind him there is. it is worked out all the time on snow, so that nothing jumps when C is pressed
export const close=(g,was,dt)=>{const on=behind(g);return was===undefined?+on:clamp(was+(on?dt/.8:-dt/(g.crash?FELL:.9)),0,1)};
// where he looks, up or down from the way he flies, seconds since the edge: over the edge, down into the valley, up at the wing while it opens, and out over the land
const LOOK=[[-.7,-.12],[-.1,-.30],[.35,-.62],[.75,-.50],[1.02,-.34],[1.30,.18],[1.58,.98],[1.86,.92],[2.30,-.05],[2.9,-.42]];
const along=(l,t)=>{if(t<=l[0][0])return l[0][1];for(let i=1;i<l.length;i++)if(t<=l[i][0]){const x=(t-l[i-1][0])/(l[i][0]-l[i-1][0]);return mix(l[i-1][1],l[i][1],x*x*(3-2*x))}return l.at(-1)[1]};
// what the ride tells about it, for the picture. h, z: which way he goes, over the ground and up. bank: how far he leans, the one spring of the ride (lean.js). load: how heavy he is, 1 standing still. up: how fast he rises, m/s
export const gaze=g=>{const F=g.wing,w=g.cam.eye||0,near=g.cam.near||0,own=shot(g);if(!w&&!near)return own?{w:0,near:0,shot:own}:null;const p=g.path.at(g.s),v=max(g.v,1),all_=RUN.lay&&g.s>RUN.GATE,up=F?F.w:all_?g.air?g.vz??0:g.rise??-falling(g,0)*v:(g.vy||0)-p.g*v*cos(g.slip),to=tillLip(g.s,g.v),t=F?F.t:to>-.7?to:9,off=g.kite?g.kite.t:g.shed?g.shed.t:9,low=F&&t>2.5?1-sst(1,9,g.y+drop(g.s)):0,air=!!g.air||!!F,body=F?null:g.air?.body;
  const load=F?F.load??1:air?.1:clamp(1-(all_?falling(g,1.5)-falling(g,-1.5):g.path.at(g.s+1.5).g-g.path.at(g.s-1.5).g)/3*v*v/9.81+.8*abs(g.lean),0,3);
  return{shot:own,film:tell(g),w:sst(0,1,w),near:sst(0,1,near),h:p.h+g.slip,z:atan2(up,v),up,air,bank:F?F.bank:g.lean,load,v:g.v,tuck:g.tuck||0,over:g.edge?.over||0,aside:g.edge?clamp(g.edge.aside(g),-1,1):0,k:g.path.at(g.s+v*.7).k,wing:F?sst(.3,1.6,F.t):1-sst(0,.8,off),strain:g.strain||0,
    flip:spin(g),nod:F?.quick?mix(-.16,-.34,sst(0,.6,F.age))+.05*F.brake-.13*F.dive+.12*low:(F||t<0?along(LOOK,t)+(F?(.05*F.brake-.13*F.dive)*sst(2,3,t)+.14*low:0):0),set:F?1:sst(-.7,-.1,t<0?t:-9),hit:g.cam.hit||0,t,body:body&&body.a?[body.axis,body.a]:null,flat:body&&body.a?g.root():null}};
// a weight on a spring
class Spring{constructor(k,d){this.k=k;this.d=d;this.x=this.v=0}step(to,dt){for(let n=Math.ceil(dt*200)||1,h=dt/n,i=0;i<n;i++){this.v+=((to-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h}return this.x}}
// STILL to FAST: how wide he sees, degrees from left to right, standing and at 180 km/h. REST: how far below the way he goes he looks, on snow and in the air. LEVEL: the horizon never tips farther than this
const STILL=98,SLOW=102,FAST=110,REST=[-.225,-.18],FOLLOW=[.66,.62],LEVEL=25*PI/180,near_=a=>a-TAU*Math.round(a/TAU);
// two cameras in one, w: how much of the second. on the way from one to the other it goes out past his shoulder and over it, and not through his back
const blend=(a,b,w,over=0)=>{if(w<=0)return a;if(w>=1)return b;const o=over*4*w*(1-w),c=a.c.map((x,i)=>mix(x,b.c[i],w)+(i===2?.60*o:0)+1.3*o*a.R[i]),F=nrm(a.F.map((x,i)=>mix(x,b.F[i],w))),U0=nrm(a.U.map((x,i)=>mix(x,b.U[i],w))),R=nrm(cross(F,U0));return{...a,c,F,R,U:cross(R,F),fov:2*atan(mix(tan(a.fov*PI/360),tan(b.fov*PI/360),w))*360/TAU}};
export class Eyes{
  // what of him and of the others is not drawn, 0 to 1. own: his body, and his limbs with the board. of: another rider. nearer to the lens than 2.2 metres, or between it and the player, he dissolves within a quarter of a second: by time and not by distance, or somebody who rides along there would stay half there. near: how much of the picture is the one from behind. cords: how much the lines of a small wing go, which are in the way only where the wing itself does not fit into the picture. to: where in it he is going, parts of its width from the middle
  get veil(){const e=this.now,w=e?.w||0,out=sst(.42,.64,w);return{own:[out*(1-sst(.95,.99,w)),out*(1-sst(.90,.98,w))],near:(e?.near||0)*(1-w),cords:(e?.near||0)*(1-w)*sst(.75,1.15,this.wide||2),to:.11*(this.near.to||0)*(e?.near||0)*(1-w),of:v=>(1-w)*sst(0,1,this.gone[v.at]?.k||0)}}
  hide(v,c,dt){const chest=q=>{const w=q.air||q.wing&&!q.down?0:q.lean||0;return q.r.P.map((x,i)=>x+1.15*sin(w)*q.r.r[i]+(i===2?1.15*cos(w):0)-c.c[i])},A=chest(v),L=Math.hypot(...A)||1;for(const m of v.mates||[]){const P=m.r.P,z=clamp(c.c[2]-P[2],.1,1.6),d=Math.hypot(c.c[0]-P[0],c.c[1]-P[1],c.c[2]-P[2]-z),q=this.gone[m.at],B=chest(m),b=Math.hypot(...B)||1,on=d<(q?.on?2.6:2.2)||!v.fall&&L<7&&b<L-.3&&dot(A,B)>L*b*(q?.on?.955:.970);this.gone[m.at]={on,k:!q||c.cut?+on:clamp(q.k+(on?dt:-dt)/.25,0,1)}}return c}
  // less: so many degrees narrower, for a weak graphics card: a wide view holds more to draw
  constructor(less=0){this.less=less;this.gone={};this.near=new Near();this.fresh()}
  fresh(){this.p=null;this.on=false}
  // v: what is shown now. head: where his eyes are on him (right, ahead, up from his feet, in the metres of his body), as he was drawn last. tall: how the window is shaped
  // shot: a picture that stands on its own (film.js). cut: nothing of the picture before belongs to this one, for main.js
  see(v,head,dt,tall){this.wide=tall/.85;let s=v.look?.shot;const c=this.both(v,head,dt,tall),cut=s?.id!==this.shot;this.shot=s?.id;if(s?.turns){this.age=cut?0:this.age+(s.still?dt:0);s=s.turns(this.age)}return this.hide(v,s||cut?{...c,...s,...(s?{fov:2*atan(tan(s.fov*PI/360)*min(1,(tall/1.511)**.55))*360/TAU}:{}),cut}:c,dt)}
  both(v,head,dt,tall){{const P=v.fall&&(v.fall.P||v.fall.root?.P);if(P)v={...v,r:{...v.r,P}}}/* where his body lies, and not the place on the piste below it */const e=this.now=v.look;if(!e){if(this.on){this.fresh();this.near.fresh()}return v.c}this.on=true;let c=v.c;
    if(e.near>0)c=blend(c,{...c,...this.near.see(e.flip?{...v,r:spun(v.r,e.flip,-1)}:v,e,dt,tall)},e.near);else this.near.fresh();
    if(e.w>0&&head)c=blend(c,{...c,...this.inside(v,e,head,dt,tall)},e.w,.5);else this.p=null;
    // the lens keeps clear of poles and trunks wherever it is on the way, only not in his eyes. on a spring of its own: it is an answer to what comes in the next third of a second
    if(e.near>0&&e.w<1){const h=atan2(c.F[0],c.F[1]),x=this.near.go('poles',e.film.poles(c.c,h,this.near.q.way?.v)*e.near*(1-sst(.6,1,e.w)),11,dt);c={...c,c:[c.c[0]+cos(h)*x,c.c[1]-sin(h)*x,c.c[2]]}}
    return c}
  inside(v,e,head,dt,tall){const r=v.r,k=a=>1-exp(-a*max(dt,0)),new_=!this.p;
    if(new_){this.yaw=e.h;this.pitch=e.z*FOLLOW[0]+REST[0];this.lean=0;this.aloft=+e.air;this.pace=e.v;this.fov=SLOW;this.was=e;this.T=this.shock=0;this.p=head.slice();Object.assign(this,{fall:new Spring(95,14),dip:new Spring(80,13),gape:new Spring(26,7.5),lag:new Spring(120,17),squat:new Spring(60,14)})}
    // the neck takes the small shocks out of it
    this.p=this.p.map((x,i)=>x+(head[i]-x)*k(i===2?16:20));this.T+=dt;const L=this.was;this.was=e;
    // off the ground: the lens opens a little and he comes up. down again: knees and neck give way by how hard it was
    if(e.air&&!L.air){this.fall.v+=.8;this.dip.v-=.40;this.gape.v+=14}else if(!e.air&&L.air){const x=clamp(e.up-L.up,0,11);this.fall.v-=x*.15;this.dip.v-=x*.065;this.shock=min(1,this.shock+x*.05)}
    this.aloft+=(+e.air-this.aloft)*k(e.air?7:12);this.shock*=exp(-2.6*dt);const A=this.aloft,rush=sst(12,50,e.v),drive=1-e.set;
    // where he looks: the way he goes and not the way the board points, turned into the bend he leans into, and a little to where the slope goes next
    const to=e.h+e.bank*mix(.13,.30,e.wing)+(1-A)*(clamp(e.k*7,-.12,.12)+.16*e.aside*(1-e.over));this.yaw+=near_(to-this.yaw)*k(12);
    const on=e.z*mix(FOLLOW[0],FOLLOW[1],A)+mix(REST[0],REST[1],A)+(1-A)*(abs(e.bank)*.05-.07*e.tuck),wing=.45*e.z+e.nod;this.pitch+=(clamp(mix(on,wing,e.set),-1.15,1.1)-this.pitch)*k(mix(mix(9,5.5,A),11,e.set));
    const tip=e.bank*mix(.36,.52,A),flat=LEVEL*tanh(tip/LEVEL);this.lean+=(mix(flat,tip,.4*e.wing)-this.lean)*k(9);
    // his weight: heavy in a dip and in a hard turn he sinks, light over a crest he comes up. thrown back while he gains speed
    const fall=this.fall.step(clamp((1-e.load)*.045,-.08,.07),dt),dip=this.dip.step(clamp((e.load-1)*-.028,-.07,.05),dt),gain=dt>0?clamp((e.v-this.pace)/dt,-14,14):0;this.pace=e.v;const lag=this.lag.step(clamp(-gain*.0045,-.05,.05),dt),squat=this.squat.step(-(1-A)*(.11+.04*e.tuck),dt),gape=this.gape.step(0,dt);
    // what comes up from the snow through his legs, and the wind. little, or it is felt in the stomach
    const t=this.T,q=(f,i)=>sin(t*f+i*1.7)*.6+sin(t*f*1.618+i*2.9)*.4,j=(1-A)*rush*(.30+.25*abs(e.bank))+this.shock*this.shock*2.2+.5*e.hit+.6*e.strain,wind=A*rush*rush*.25;
    const P=add(add(add(r.P,mul(r.r,this.p[0])),mul(r.f,this.p[1])),mul(r.up,this.p[2])),S=sin(this.yaw),C=cos(this.yaw),a=lag+.004*j*q(24,3),b=.008*j*q(26,1);P[0]+=S*a+C*b;P[1]+=C*a-S*b;P[2]+=fall+squat+.009*j*q(31,2)+.014*wind*q(5,4);
    const h=this.yaw+.0035*j*q(9,5),z=this.pitch+dip+.0045*j*q(29,6)+.005*wind*q(3.3,7),o=this.lean+.0035*j*q(19,8);let F=[sin(h)*cos(z),cos(h)*cos(z),sin(z)],R=[cos(h),-sin(h),0],U=cross(R,F);{const c=cos(o),s=sin(o),R1=add(mul(R,c),mul(U,-s));U=add(mul(U,c),mul(R,s));R=R1}
    // a turn in the air turns the world round him, all the way
    if(e.body){const f=e.flat,[x,w]=e.body,n=nrm(add(add(mul(f.r,x[0]),mul(f.f,x[1])),mul(f.up,x[2]))),c=cos(w),s=sin(w),go=v=>add(add(mul(v,c),mul(cross(n,v),s)),mul(n,dot(n,v)*(1-c)));F=go(F);R=go(R);U=go(U)}
    [R,U,F]=calmed(e.flip,R,U,F);   // a roll or a loop under the wing: he looks as if he were not turning, and then the whole picture turns
    // as wide as a look through goggles, wider the faster he goes. a narrow window shows less to the sides and not more above
    this.fov+=(mix(mix(STILL,SLOW,sst(0,15,e.v)),FAST,sst(8,50,e.v))-this.fov)*k(3.6);const wide=clamp(this.fov+gape-this.less,60,114);
    return{c:P,F,R,U,fov:2*atan(tan(wide*PI/360)*min(1,tall))*360/TAU}}
}
// for the shaders of his body: on the way past him he dissolves before the lens reaches his helmet, first all of him, and close to his eyes legs, arms and board come back, then the rest (F.carC[2], main.js. no cars on snow). what lies round the eye itself is not drawn, or one would look at the inside of his helmet
export const hollow=s=>{const a='@fragment fn fs(o:VO,@builtin(front_facing) ff_:bool)->FO{';if(s.split(a).length!==2)throw new Error('eyes: the shader of his body has changed');return s.replace(a,()=>a+'let me_=distance(F.cam.xyz,o.w);let limb=(o.id>0u&&o.id<4u)||(o.id==5u&&abs(o.r.x)>.17&&o.r.z<1.45)||o.id>11u;if(select(F.carC[2].x,F.carC[2].y,limb)>noiseT(o.p.xy)||me_<select(select(.17,.24,o.id==5u),.42,o.id==4u)){discard;}')};
