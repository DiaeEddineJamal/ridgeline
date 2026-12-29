// Through his own eyes. The player says which of the two views it is, on every road and on the snow (C, VIEW): from behind him, which is how the game begins, or through his eyes. Under the wing it is his eyes in any case, from just before the edge of a cliff or from the moment he opens it until he rides on the snow again. From behind on snow is near.js, on a road game.js.
// game.js says how far in it is (want) and what the ride does (gaze), main.js, which knows where his neck is, puts the camera there (Eyes)
// How he looks (the lens by speed, how much the horizon tips with him, the springs for load, landing, take-off and speed, the look into the turn) after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission. Our lens is narrower, and it shakes less
import {RUN,clamp,mix,sst,cross,nrm,add,mul,dot,drop} from './world.js';
import {tillLip} from './flights.js';
import {spin,spun,calmed,WAIT} from './wing.js';
import {Near} from './near.js';
import {tell,shot,falling} from './film.js';
const {sin,cos,atan,atan2,asin,tan,tanh,max,min,abs,exp,PI}=Math,TAU=2*PI;
// ---------- which of the two views it is
const KEY='low-sun-view',OF=/[?&#]view=(near|eyes|wing)/;// 'wing': from behind, his eyes under the wing only. 'eyes': always his. ?view=eyes: the same for test pictures, ?view=near: never his eyes
// off: whoever looks on, in the menu or in a ride that steers itself, sees him from outside
// turned: C under the wing is for this one flight only: it is forgotten when he is on the snow again, and what the player has chosen stays. again: he has been in his eyes in this ride or the one before it, so the next one begins there at once
// room: how far to each side the window lets him see, as a tangent: in a narrow one his hands come closer together (stance.js)
export const VIEW={off:false,room:1.2,turned:false,again:false,k:(()=>{try{return OF.exec(location.search+location.hash)?.[1]||(localStorage.getItem(KEY)==='eyes'?'eyes':'wing')}catch(e){return'wing'}})(),set(k){this.k=k;try{localStorage.setItem(KEY,k)}catch(e){}},other(){this.again=false;this.set(this.k==='eyes'?'wing':'eyes');return this.k},
  // C: the other view. g: the ride. says what is seen from now on and whether that is for this flight only
  turn(g){if(there(g)&&flying(g)){this.turned=!this.turned;return{eyes:!this.turned,flight:true}}return{eyes:this.other()==='eyes',flight:false}}};
// seconds: how long the way in and the way out take, and out of a fall. SOON: before the edge of a cliff the way in begins, STAY: so long he has been on the snow when the way out begins. FIRST: the first ride begins from behind him, and so long after its start the camera goes into his head
const IN=.85,OUT=.95,FELL=.30,SOON=.74,STAY=.3,FIRST=.7;
const there=g=>!!RUN.GATE&&!g.crash&&!g.done&&(g.s>RUN.GATE||!!g.air?.big&&g.s>RUN.GATE-9);
// the camera behind him begins sooner, on the way up to the first jump onto the snow, and stays with him over the finish
const behind=g=>!!RUN.GATE&&!g.crash&&g.s>RUN.GATE-45;
// is he flying? also while he has let go of the wing in the air, for it opens again before the ground
// but over an edge by hand he falls first (wing.js, falls_): the way in begins there, and whoever does his tricks all the way down is seen from behind, as in any jump
const flying=g=>!!g.wing||!!g.air?.free&&!g.air.own||g.kite?.t<STAY||!g.air&&g.v>6&&!g.byHand&&tillLip(g.s,g.v)>-SOON;
// how far in, 0 to 1. g: the ride. was: the same a moment ago, nothing after a cut: then it is there at once
export const want=(g,was,dt)=>{const fly=there(g)&&flying(g);if(!g.alone){if(!fly&&!g.crash)VIEW.turned=false;if(VIEW.off)VIEW.again=false}const on=fly&&VIEW.k!=='near'?!VIEW.turned:VIEW.k==='eyes'&&!VIEW.off&&!g.crash&&!g.done&&g.time>(VIEW.again?-1:FIRST);if(on&&was>=1&&VIEW.k==='eyes'&&!g.alone)VIEW.again=true;return was===undefined?+on:clamp(was+(on?dt/IN:-dt/(g.crash?FELL:OUT)),0,1)};
// and how much of the camera close behind him there is. it is worked out all the time on snow, so that nothing jumps when C is pressed
export const close=(g,was,dt)=>{const on=behind(g);return was===undefined?+on:clamp(was+(on?dt/.8:-dt/(g.crash?FELL:.9)),0,1)};
// where he looks, up or down from the way he flies, seconds since the edge: over the edge, down into the valley, up at the wing while it opens, and out over the land
const LOOK=[[-.7,-.12],[-.1,-.30],[.35,-.62],[.75,-.50],[1.02,-.34],[1.30,.18],[1.58,.98],[1.86,.92],[2.30,-.05],[2.9,-.42]];
const along=(l,t)=>{if(t<=l[0][0])return l[0][1];for(let i=1;i<l.length;i++)if(t<=l[i][0]){const x=(t-l[i-1][0])/(l[i][0]-l[i-1][0]);return mix(l[i-1][1],l[i][1],x*x*(3-2*x))}return l.at(-1)[1]};
// reach: his hand is on its way to the road or back up: he looks after it. how far he looks down at himself, radians: standing and creeping, at the hand on his board, in a jump once he is on his way down, and a glance at the hand that goes to the road
const reach=g=>{const f=g.feel;if(RUN.GATE||!f)return 0;const x=clamp(f.touch.x,0,1);return sst(0,.45,x)*(1-.45*sst(.70,1,x))},down=g=>{const A=g.air,back=A?.hold&&A.grab&&behind_(A)?(A.hold.at[0]?.48:.62)*A.hold.w*sst(.10,.35,A.left??1):0,v=max(g.v,0),slow=.50*(1-sst(1.2,7,v))*(A||g.wing?0:1),land=A&&!g.wing&&A.T>.55?.24*sst(.35,.60,1-A.left/A.T)*sst(0,.16,A.left):0,slide=RUN.GATE||A?0:.30*reach(g);return max(slow,land,slide,back)};
// what he looks at himself in the air, and how much: 0, 1: the hand that has the board, 2: the board that turns under his feet, 3: his knees, when he is folded up and goes over. low: how far under the middle of the picture he keeps it, radians. so the trick is in the picture, and the road is back in it before he lands
// a hand behind him, on the tail or round behind his heels, is in the picture as soon as he looks down: turned toward it he would have the lens in his own legs
const behind_=A=>A.hold.arm===1&&A.hold.at[0]<1;
// with the wheels thrown across, on a road: the board that slides sideways under him stands at the lower edge of the picture, and the road he steers the slide along above it. least: he never looks farther down than that, side: nor far away from where he goes
const sees=g=>{const A=g.air,n=A?.turn;if(!A&&!g.wing&&!RUN.GATE&&g.slideW>.02)return{of:2,w:sst(.05,.75,g.slideW),low:.02,side:.58,least:-.66};if(!A||g.wing)return null;const late=sst(.10,.35,A.left??1);if(A.grab&&A.hold?.w>0)return behind_(A)?null:{of:A.hold.arm,w:A.hold.w*late,low:.26,side:.95};if(n?.q.kind==='board'){const p=n.p/n.n;return{of:2,w:sst(.02,.20,p)*(1-sst(.74,.96,p)),low:.34,side:.55}}if(n&&A.fold>0&&n.q.fold>.6)return{of:3,w:sst(.10,.50,A.fold)*late,...(n.q.axis[0]<0?{low:.26,side:.82}:{low:.12,side:.92})};return null};
// what the ride tells about it, for the picture. h, z: which way he goes, over the ground and up. bank: how far he leans, the one spring of the ride (lean.js). load: how heavy he is, 1 standing still. up: how fast he rises, m/s
export const gaze=g=>{const F=g.wing,snow=!!RUN.GATE,w=g.cam.eye||0,near=g.cam.near||0,own=shot(g);if(!w&&!near)return own?{w:0,near:0,shot:own}:null;const p=g.path.at(g.s),v=max(g.v,1),all_=RUN.lay&&g.s>RUN.GATE,up=F?F.w:all_?g.air?g.vz??0:g.rise??-falling(g,0)*v:(g.vy||0)-p.g*v*cos(g.slip),to=snow&&!g.byHand?tillLip(g.s,g.v):-9,t=F?F.t:g.air?.edge&&!g.air.own?Math.min(0,g.air.t-g.air.since-WAIT):to>-.7?to:9,off=g.kite?g.kite.t:g.shed?g.shed.t:9,low=F&&t>2.5?1-sst(1,9,g.y+drop(g.s)):0,air=!!g.air||!!F,body=F?null:g.air?.body;
  const load=F?F.load??1:air?.1:clamp(1-(all_?falling(g,1.5)-falling(g,-1.5):g.path.at(g.s+1.5).g-g.path.at(g.s-1.5).g)/3*v*v/9.81+.8*abs(g.lean),0,3);
  return{shot:own,film:snow?tell(g):null,w:sst(0,1,w),near:sst(0,1,near),h:p.h+g.slip+(snow?0:.7*atan(g.vu/max(v,5))),z:atan2(up,v),up,air,bank:F?F.bank:g.lean,load,v:g.v,tuck:g.tuck||0,over:g.edge?.over||0,aside:g.edge?clamp(g.edge.aside(g),-1,1):0,k:g.path.at(g.s+v*.7).k,ahead:snow?0:clamp(near_(g.path.at(g.s+clamp(v*.95,8,30)).h-p.h),-.8,.8),down:down(g),sees:sees(g),slid:snow||g.air||g.wing?0:sst(.05,.75,g.slideW||0),hand:(g.moves?.clip?-1:1)*(.20*(g.slideW||0)+.60*reach(g)),wing:F?sst(.3,1.6,F.t):1-sst(0,.8,off),strain:g.strain||0,
    flip:spin(g),nod:F?.quick?mix(-.16,-.34,sst(0,.6,F.age))+.05*F.brake-.13*F.dive+.12*low:(F||t<0?along(LOOK,t)+(F?(.05*F.brake-.13*F.dive)*sst(2,3,t)+.14*low:0):0),set:F?1:sst(-.7,-.1,t<0?t:-9),hit:g.cam.hit||0,t,body:body&&body.a?[body.axis,body.a]:null,flat:body&&body.a?g.root():null}};
// a weight on a spring
class Spring{constructor(k,d){this.k=k;this.d=d;this.x=this.v=0}step(to,dt){for(let n=Math.ceil(dt*200)||1,h=dt/n,i=0;i<n;i++){this.v+=((to-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h}return this.x}}
// STILL to FAST: how wide he sees, degrees from left to right, standing and at 180 km/h. REST: how far below the way he goes he looks, on the ground and in the air. DOWN: and how far below that when he looks at himself, for each radian of it (down). LEVEL: the horizon never tips farther than this
const STILL=96,SLOW=99,FAST=105,REST=[-.235,-.20],FOLLOW=[.66,.62],DOWN=-1,LEVEL=25*PI/180,near_=a=>a-TAU*Math.round(a/TAU);
// from the top of his neck to his eyes, ahead and up. it goes with the way he looks: whoever looks down has his eyes out over his chest, and sees his knees and not his collar
export const NOSE=.115,BROW=.125;
// from one camera to the other, w: how much of his eyes. it is one push: from where it stands up to him and over the top of his helmet, so that he sinks out of the lower edge of the picture, and only then down into his head. on the way out the same the other way round. so it never goes through him and nothing of him has to melt away: the head is taken off (OVER) while it lies below the picture
const HIGH=.40,OVER=.74;
const blend=(a,b,w)=>{if(w<=0)return a;if(w>=1)return b;const yaw=atan2(b.F[0],b.F[1]),S=sin(yaw),C=cos(yaw),d=a.c.map((x,i)=>x-b.c[i]),back=-(d[0]*S+d[1]*C),side=d[0]*C-d[1]*S,q=min(1,w/.80),go=(1-q)*(1-q)*(1+.6*q),y=back*go,x=side*(1-sst(0,.66,w)),z=mix(d[2],HIGH,sst(0,.56,w))*(1-sst(OVER,1,w)),t=sst(.10,.92,w),
  c=[b.c[0]-S*y+C*x,b.c[1]-C*y-S*x,b.c[2]+z],F=nrm(a.F.map((x,i)=>mix(x,b.F[i],t))),U0=nrm(a.U.map((x,i)=>mix(x,b.U[i],t))),R=nrm(cross(F,U0));return{...a,c,F,R,U:cross(R,F),fov:2*atan(mix(tan(a.fov*PI/360),tan(b.fov*PI/360),t))*360/TAU}};
// where his neck carries his head, and the bars of him his eyes must not come into: both arms, the shoulders, back and legs, each with how far off its middle the eye has to stay: what he wears and a hand's breadth. Q: his bones, xf: moves a place with its bone, bone(name), J: the joints at rest, to: from his own axes to metres right, ahead and up from his feet
const ROUND=[['upperarm_l','lowerarm_l',.075],['upperarm_r','lowerarm_r',.075],['lowerarm_l','hand_l',.050],['lowerarm_r','hand_r',.050],['upperarm_l','upperarm_r',.080],['spine_03','pelvis',.20],['thigh_l','calf_l',.090],['thigh_r','calf_r',.090],['calf_l','foot_l',.070],['calf_r','foot_r',.070]],CLEAR=.130;
export const neckOf=(Q,xf,bone,J,to)=>{const at=n=>to(xf(Q[bone(n)],J[n])),n=to(xf(Q[bone('head')],[0,-.02,1.50]));n.bars=ROUND.map(([a,b,r])=>[at(a),at(b),r+CLEAR]);const half=(a,b)=>{const p=at(a),q=at(b);return p.map((x,i)=>(x+q[i])/2)};n.sees=[at('hand_l'),at('hand_r'),half('foot_l','foot_r'),half('calf_l','calf_r')];return n};
// a place moved out of them, softly: the nearer the more, and never by a jerk. up and to the side as he looks (F, U), never back: behind his eyes is his neck, and he would look down into his collar
const outOf=(p,bars,F,U)=>{for(let k=0;k<3;k++)for(const[a,b,r]of bars){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],t=clamp(dot(u,v)/(dot(u,u)||1),0,1),d=v.map((x,i)=>x-u[i]*t),l=Math.hypot(...d)||1e-6,x=r-l;if(x<-.06)continue;const s=.012*Math.log(1+exp(x/.012)),back=min(0,dot(d,F)),e=nrm(d.map((y,i)=>(y-F[i]*back)/l+.35*U[i])),k=max(dot(e,d)/l,.35);p=p.map((y,i)=>y+e[i]*s/k)}return p};
export class Eyes{
  // what main.js draws of him and of the others. head: his own is taken off. pass: how much the lines of his wing go while the lens flies through them. of: another rider: nearer to the lens than 2.2 metres, or between it and the player, he dissolves within a quarter of a second: by time and not by distance, or somebody who rides along there would stay half there. near: how much of the picture is the one from close behind on snow. cords: how much the lines of a small wing go, which are in the way only where the wing itself does not fit into the picture. to: where in it he is going, parts of its width from the middle
  get veil(){const e=this.now,w=e?.w||0,n=e?.near||0;return{head:w>OVER,pass:sst(.30,.45,w)*(1-sst(.80,.97,w)),near:n*(1-w),cords:n*(1-w)*sst(.75,1.15,this.wide||2),to:.11*(this.near.to||0)*n*(1-w),of:v=>n>0?(1-w)*sst(0,1,this.gone[v.at]?.k||0):0}}
  hide(v,c,dt){const chest=q=>{const w=q.air||q.wing&&!q.down?0:q.lean||0;return q.r.P.map((x,i)=>x+1.15*sin(w)*q.r.r[i]+(i===2?1.15*cos(w):0)-c.c[i])},A=chest(v),L=Math.hypot(...A)||1;for(const m of v.mates||[]){const P=m.r.P,z=clamp(c.c[2]-P[2],.1,1.6),d=Math.hypot(c.c[0]-P[0],c.c[1]-P[1],c.c[2]-P[2]-z),q=this.gone[m.at],B=chest(m),b=Math.hypot(...B)||1,on=d<(q?.on?2.6:2.2)||!v.fall&&L<7&&b<L-.3&&dot(A,B)>L*b*(q?.on?.955:.970);this.gone[m.at]={on,k:!q||c.cut?+on:clamp(q.k+(on?dt:-dt)/.25,0,1)}}return c}
  // less: so many degrees narrower, for a weak graphics card: a wide view holds more to draw
  constructor(less=0){this.less=less;this.gone={};this.near=new Near();this.fresh()}
  fresh(){this.p=null;this.on=false}
  // v: what is shown now. neck: where his head sits on his neck (right, ahead, up from his feet, in the metres of his body), as he was drawn last. tall: how the window is shaped
  // shot: a picture that stands on its own (film.js). cut: nothing of the picture before belongs to this one, for main.js
  see(v,neck,dt,tall){this.wide=tall/.85;let s=v.look?.shot;const c=this.both(v,neck,dt,tall),cut=s?.id!==this.shot;this.shot=s?.id;if(s?.turns){this.age=cut?0:this.age+(s.still?dt:0);s=s.turns(this.age)}return this.hide(v,s||cut?{...c,...s,...(s?{fov:2*atan(tan(s.fov*PI/360)*min(1,(tall/1.511)**.55))*360/TAU}:{}),cut}:c,dt)}
  both(v,neck,dt,tall){{const P=v.fall&&(v.fall.P||v.fall.root?.P);if(P)v={...v,r:{...v.r,P}}}/* where his body lies, and not the place on the piste below it */const e=this.now=v.look;if(!e){if(this.on){this.fresh();this.near.fresh()}return v.c}this.on=true;let c=v.c;
    if(e.near>0){const b=this.near.see(e.flip?{...v,r:spun(v.r,e.flip,-1)}:v,e,dt,tall),w=e.near;c=w>=1?{...c,...b}:{...c,...slow_(c,b,w)}}else this.near.fresh();
    if(e.w>0&&neck)c=blend(c,{...c,...this.inside(v,e,neck,dt,tall)},e.w);else this.p=null;
    // the lens keeps clear of poles and trunks wherever it is on the way, only not in his eyes. on a spring of its own: it is an answer to what comes in the next third of a second
    if(e.near>0&&e.w<1&&e.film){const h=atan2(c.F[0],c.F[1]),x=this.near.go('poles',e.film.poles(c.c,h,this.near.q.way?.v)*e.near*(1-sst(.3,.7,e.w)),11,dt);c={...c,c:[c.c[0]+cos(h)*x,c.c[1]-sin(h)*x,c.c[2]]}}
    return c}
  inside(v,e,neck,dt,tall){const r=v.r,k=a=>1-exp(-a*max(dt,0)),new_=!this.p;
    if(new_){this.yaw=e.h;this.pitch=e.z*FOLLOW[0]+REST[0];this.lean=0;this.aloft=+e.air;this.pace=e.v;this.fov=SLOW;this.was=e;this.down=this.down_=(e.down||0)*(1-e.set);this.on_=this.on1=0;this.to=[0,1,-1];this.low=.3;this.least=-1.2;this.side=.5;this.slid=0;this.T=this.shock=0;this.p=neck.slice();Object.assign(this,{fall:new Spring(95,14),dip:new Spring(80,13),gape:new Spring(26,7.5),lag:new Spring(120,17)})}
    // the neck takes the small shocks out of it, but never so much that his collar comes up before his eyes
    this.p=this.p.map((x,i)=>{const n=x+(neck[i]-x)*k(i===2?20:24);return clamp(n,neck[i]-.035,neck[i]+.035)});this.T+=dt;const L=this.was;this.was=e;
    // off the ground: the lens opens a little and he comes up. down again: knees and neck give way by how hard it was
    if(e.air&&!L.air){this.fall.v+=.5;this.dip.v-=.40;this.gape.v+=14}else if(!e.air&&L.air){const x=clamp(e.up-L.up,0,11);this.fall.v-=x*.08;this.dip.v-=x*.065;this.shock=min(1,this.shock+x*.05)}
    this.aloft+=(+e.air-this.aloft)*k(e.air?7:12);this.shock*=exp(-2.6*dt);const A=this.aloft,rush=sst(12,50,e.v),drive=1-e.set;
    // where he looks: the way he goes and not the way the board points, turned into the bend he leans into, and a little to where the slope goes next. on a road to where it is in a second (ahead), before he is there, and in a slide a little toward the hand on the road
    const to=e.h+e.bank*mix(.13,.30,e.wing)+(1-A)*(clamp(e.k*7,-.12,.12)*(e.ahead?0:1)+.52*(e.ahead||0)+.42*(e.hand||0)*(1-this.slid)+.16*e.aside*(1-e.over));this.yaw+=near_(to-this.yaw)*k(e.ahead!==undefined?9:12);
    // down at himself: slowly there, a little quicker back up. not under the wing, which has looks of its own
    {const n=(e.down||0)*(1-e.set);this.down_+=(n-this.down_)*k(n>this.down_?9:13);this.down+=(this.down_-this.down)*k(n>this.down?9:13)}
    const on=e.z*mix(FOLLOW[0],FOLLOW[1],A)+mix(REST[0],REST[1],A)+(1-A)*(abs(e.bank)*.05-.05*e.tuck),wing=.45*e.z+e.nod;this.pitch+=(clamp(mix(on,wing,e.set),-1.15,1.1)-this.pitch)*k(mix(mix(9,5.5,A),11,e.set));
    const tip=e.bank*mix(.36,.52,A),flat=LEVEL*tanh(tip/LEVEL);this.lean+=(mix(flat,tip,.4*e.wing)-this.lean)*k(9);
    // his weight: his body sinks and rises by itself, and this is only what the neck adds to it
    const fall=this.fall.step(clamp((1-e.load)*.02,-.03,.03),dt),dip=this.dip.step(clamp((e.load-1)*-.028,-.07,.05),dt),gain=dt>0?clamp((e.v-this.pace)/dt,-14,14):0;this.pace=e.v;const lag=this.lag.step(clamp(-gain*.002,-.02,.02),dt),gape=this.gape.step(0,dt);
    // at the hand on his board, at the board under his feet, at his knees (sees): not by an angle but at the thing itself, wherever it is
    {const s=neck.sees&&e.sees,w=s?s.w:0;if(s){const d=neck.sees[s.of].map((x,i)=>x-this.p[i]-[0,NOSE*.5,BROW][i]),l=Math.hypot(...d)||1,q=this.on1<.02?1:k(12);this.to=this.to.map((x,i)=>x+(d[i]/l-x)*q);this.low+=(s.low-this.low)*q;this.least+=((s.least??-1.2)-this.least)*q;this.side+=(s.side-this.side)*q}this.on_+=(w-this.on_)*k(w>this.on_?20:18);this.on1+=(this.on_-this.on1)*k(w>this.on1?20:18)}const at_=this.on1;this.slid+=((e.slid||0)-this.slid)*k(9);
    // what comes up from the ground through his legs, and the wind. little, or it is felt in the stomach
    const t=this.T,q=(f,i)=>sin(t*f+i*1.7)*.6+sin(t*f*1.618+i*2.9)*.4,j=(1-A)*rush*(.22+.20*abs(e.bank))+this.shock*this.shock*2.0+.5*e.hit+.5*e.strain,wind=A*rush*rush*.25;
    let h=this.yaw+.0030*j*q(9,5),z=max(-1.25,this.pitch+DOWN*this.down+dip)+.0038*j*q(29,6)+.005*wind*q(3.3,7);const o=this.lean+.0030*j*q(19,8);
    if(at_>.001){const f=e.flat||r,d=nrm(add(add(mul(f.r,this.to[0]),mul(f.f,this.to[1])),mul(f.up,this.to[2]))),down=Math.hypot(d[0],d[1]);h+=clamp(near_(atan2(d[0],d[1])-h),-this.side,this.side)*sst(.12,.5,down)*at_;z+=(clamp(asin(clamp(d[2],-1,1))+this.low,this.least,.2)-z)*at_}
    let F=[sin(h)*cos(z),cos(h)*cos(z),sin(z)],R=[cos(h),-sin(h),0],U=cross(R,F);{const c=cos(o),s=sin(o),R1=add(mul(R,c),mul(U,-s));U=add(mul(U,c),mul(R,s));R=R1}
    // a turn in the air turns the world round him, all the way
    if(e.body){const f=e.flat,[x,w]=e.body,n=nrm(add(add(mul(f.r,x[0]),mul(f.f,x[1])),mul(f.up,x[2]))),c=cos(w),s=sin(w),go=v=>add(add(mul(v,c),mul(cross(n,v),s)),mul(n,dot(n,v)*(1-c)));F=go(F);R=go(R);U=go(U)}
    [R,U,F]=calmed(e.flip,R,U,F);   // a roll or a loop under the wing: he looks as if he were not turning, and then the whole picture turns
    // the eyes sit in a head that turns on its neck
    const P=add(add(r.P,mul(r.r,this.p[0])),add(mul(r.f,this.p[1]),mul(r.up,this.p[2]))),S=sin(this.yaw),C=cos(this.yaw),a=lag+.003*j*q(24,3),b=.006*j*q(26,1);for(let i=0;i<3;i++)P[i]+=F[i]*(NOSE-.09*at_)+U[i]*(BROW+.03*at_);P[0]+=S*a+C*b;P[1]+=C*a-S*b;P[0]+=S*.05*this.slid;P[1]+=C*.05*this.slid;P[2]+=.16*this.slid;P[2]+=clamp(fall,-.06,.06)+.007*j*q(31,2)+.012*wind*q(5,4);
    // out over his own shoulder, looking down past it, he would have the lens in his sleeve
    if(neck.bars){const A=[r.r,r.f,r.up],d=P.map((x,i)=>x-r.P[i]),own=v=>A.map(a=>dot(a,v)),x=outOf(own(d),neck.bars,own(F),own(U));for(let i=0;i<3;i++)P[i]=r.P[i]+A[0][i]*x[0]+A[1][i]*x[1]+A[2][i]*x[2]}
    // as wide as a look through goggles, wider the faster he goes. a narrow window shows less to the sides and not more above
    this.fov+=(mix(mix(STILL,SLOW,sst(0,15,e.v)),FAST,sst(8,50,e.v))-this.fov)*k(3.6);const wide=clamp(this.fov+gape-this.less+17*this.slid,60,120);
    const room=tan(wide*PI/360)*min(1,tall);VIEW.room=room;/* for his hands (motion.js, before): where the lens is and which way it looks, as his own body stands. not from his neck: the lens follows that softly, up to a hand's breadth behind */{const A=[r.r,r.f,r.up],own=v=>A.map(a=>dot(a,v)),n=own(P.map((x,i)=>x-r.P[i]));/* always the same object: he is laid after this, so his hands go by the very picture they are seen in */Object.assign(VIEW.lens??={},{slim:tall<.8,high:tan(wide*PI/360),E:n,F:own(F),R:own(R)})}return{c:P,F,R,U,fov:2*atan(room)*360/TAU}}
}
// from the camera of the road to the one on the snow, straight over
const slow_=(a,b,w)=>{const F=nrm(a.F.map((x,i)=>mix(x,b.F[i],w))),U0=nrm(a.U.map((x,i)=>mix(x,b.U[i],w))),R=nrm(cross(F,U0));return{c:a.c.map((x,i)=>mix(x,b.c[i],w)),F,R,U:cross(R,F),fov:2*atan(mix(tan(a.fov*PI/360),tan(b.fov*PI/360),w))*360/TAU}};
