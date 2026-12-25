// The camera close behind the rider on snow, for whoever rather sees him than looks through his eyes (C). Near and low, he in the lower third, the mountains over him. It is one shot that never ends: what the ride does and what is coming (film.js) only pulls at it.
// Every pull goes into one sum for each of the seven things a camera has, and each of these follows its sum on ONE spring. So no two shots can fight, nothing starts or stops with a jerk, and it is the same at every number of pictures a second.
// Everything is kept as a place beside him and not in the world, so speed alone never pulls it away from him. eyes.js puts it into the picture
import {clamp,mix,sst,cross,nrm,add,mul} from './world.js';
const {sin,cos,atan,atan2,tan,tanh,max,min,abs,exp,log,PI}=Math,TAU=2*PI,near=a=>a-TAU*Math.round(a/TAU);
// BACK, UP: how far behind and how high over the slope, metres. LOW: how far below the middle of the picture his hips are, 1 is the edge. LENS: degrees from left to right, slow and fast. SIDE, INTO: in a turn it stands so many metres to the inside of it and looks so far into it. TIP: how far the horizon tips
const BACK=3.2,UP=1.36,LOW=.36,LENS=[73,79],SIDE=.32,INTO=.115,TIP=.145;
// SKY: the horizon stays below this part of the upper half, so that there is sky over the peaks. FEET: and his board stays above this part of the lower one. AIR: metres of nothing between the lens and the snow
const SKY=.62,FEET=.92,AIR=.45;
// goes over softly from one to the other instead of a corner: the lesser of the two
const least=(a,b,w)=>a-w*log(1+exp((a-b)/w));
export class Near{
  constructor(){this.fresh()}
  fresh(){this.on=false;this.q={}}
  // one spring, w: how quick, a second. it never swings past its aim, and it is worked out exactly for an aim that moves evenly from picture to picture
  go(n,to,w,dt){const q=this.q[n]??={x:to,v:0,to};if(!(dt>0))return q.x;const r=(to-q.to)/dt,a=q.x-(q.to-2*r/w),b=q.v-r+w*a,e=exp(-w*dt);q.x=to-2*r/w+(a+b*dt)*e;q.v=r+(q.v-r-w*b*dt)*e;q.to=to;return q.x}
  // and a push on it, the more the faster it goes from there
  push(n,v){const q=this.q[n];if(q)q.v+=v}
  see(v,e,dt,tall){const t=this,P=v.r.P,o=e.film,ratio=tall/.85,upright=clamp((1.2-ratio)/.5,0,1);if(dt>.25)t.fresh();if(!t.on){t.on=true;t.up=e.up;t.air=e.air;t.h=e.h;t.z=P[2]}
    // ---------- what pulls. n: how far he is in a turn, right is more than 0
    const lean=abs(e.bank),n=tanh(1.3*e.bank)*(1-.3*o.skid),turn=sst(.25,.85,lean)*(1-o.skid),dart=e.tuck*sst(18,29,e.v)*(1-turn),rest=1-sst(.08,.30,lean);
    const hang=o.big*sst(.01,.18,o.part)*(1-sst(.52,.90,o.part)),fly=o.big*sst(0,.25,o.part),come=o.big*sst(.48,.95,o.part);
    // his own way of riding: small, and added up
    let back=BACK-.35*dart-.10*turn-.10*o.skid+.35*o.loose-.40*o.load,up=UP-.22*dart-.14*turn-.12*o.skid+.20*o.loose-.14*o.ice+.16*o.steep-.18*o.under-.50*o.load,lens=mix(...LENS,sst(16,30,e.v))+4*dart+3*o.steep-2*o.skid+4*o.load,low=LOW+.10*o.steep+.04*o.over-.04*o.under-.12*o.skid;
    // the big ones: only the strongest of them counts, or it would end up far away
    back+=max(1.6*fly,.25*o.over,1.4*o.cliff,1.9*o.out,.9*o.fork);up+=max(.34*o.over,.95*o.cliff,.95*o.out,.80*o.fork)-1.10*hang+.15*come;lens-=max(9*hang,12*o.cliff,7*o.out,5*o.fork);low+=.06*o.cliff-.30*hang;
    // over the line it lets go of him: he rides out into the valley, the lens goes after him
    const gap=o.past-13*(1-exp(-o.past/13)),free=sst(0,9,o.past);up+=.9*free;low=mix(low,.22,free);
    if(upright){back*=1+.18*upright;up+=.3*upright}else back+=.8*sst(2.2,3.5,ratio)
    // ---------- to the side: into the turn, in the air out of his line, and out of the way of flags and trunks
    let side=mix(SIDE*(1-.4*upright)*n,.95*o.side,fly);const[lo,hi,tight]=o.room;side=lo>hi?clamp((lo+hi)/2,-1,1):clamp(side,max(lo,-1.1),min(hi,1.1));
    // ---------- the springs. the harder he is taken by surprise the quicker they have to be
    const D=t.go('back',clamp(back,2.6,5.6),3.4,dt),X=t.go('side',side,tight?5.5:mix(3.8,1.4,rest*(1-fly)),dt),into=t.go('into',n*(1-fly),mix(3.8,2.0,rest),dt),tip=t.go('tip',TIP*tanh(1.05*e.bank)*(1-.45*o.ice)*(1-.3*e.tuck)*(1-.6*fly),7,dt);
    t.h+=near(e.h-t.h);const h=t.go('way',t.h,11,dt);
    // the ground under it lies as steep as where it stands and not as where he is. looked for as much ahead as the spring is late
    // in a jump, and right before one, it goes the way he goes: the slope that falls away behind the lip comes later
    const jump=e.air?o.big*(1-sst(.5,.9,o.part)):o.load,steep=t.go('steep',mix(o.down(clamp(e.v*.4,0,14)-D/2),e.air?-tan(e.z):o.down(0),jump),5,dt),rise=clamp(steep,-.12,.8)*D;
    // his ups and downs go through him first and through the camera after: it has a weight of its own, so in a landing he drops and it sinks after him, as if it had knees
    {const x=clamp(e.up-t.up,-9,9),hop=P[2]-t.z-e.up*dt;t.z=P[2];if(t.q.knee){t.push('knee',-.95*x);if(abs(hop)<.5)t.q.knee.x-=hop}t.go('knee',0,9,dt);if(!e.air&&t.air){t.push('back',-.25*max(0,x));t.push('lens',1.2*max(0,x))}t.up=e.up;t.air=e.air}
    const y=P[2]+clamp(t.q.knee.x,-.7,.7);
    // never in the snow: the highest of what lies under it, before it and where it will be in a third of a second
    const need=max(o.land(-D,X),o.land(-D,X+.3),o.land(-D,X-.3),o.land(-D*.6,X*.6)-.25,o.land(-D+e.v*.3,X)+steep*e.v*.3)+AIR+.12-(y+rise),Z=t.go('up',clamp(max(up,min(need,3)),.15,3.2),e.air||o.load>.05?6.5:3.4,dt);
    const S=sin(h),C=cos(h),c=[P[0]-S*(D+gap)+C*X,P[1]-C*(D+gap)-S*X,y+rise+Z];
    if(gap>0){const z=o.land(-D-gap,X)+Z+.25;c[2]=mix(c[2],z,sst(0,5,gap))}c[2]=max(c[2],o.land(-D-gap,X)+AIR);
    // ---------- the lens. held upright a window shows less to the sides and more above, a wide one more to the sides: he stays about as large
    const L=t.go('lens',clamp(lens,58,90),3.0,dt)*PI/360,zoom=((BACK+1)/(BACK+1+gap))**.62,TH=min(tan(L)*zoom*(ratio>1.778?(ratio/1.778)**.9:(ratio/1.778)**.55),1.4),T=TH/ratio;
    // ---------- aimed from where it really stands: he in his place, the horizon in the upper third, his board in the picture
    const far=D+gap,l=t.go('low',low,e.air?7:4,dt),hips=-atan2(c[2]-(y+.75),far)+atan(l*T),feet=-atan2(c[2]-y,far)+atan(FEET*T),sky=-atan(SKY*T),aloft=t.go('aloft',max(fly,free),4,dt),z=t.go('aim',mix(least(-least(-hips,-sky,.05),feet,.03),hips,clamp(aloft,0,1)),10,dt);
    const q=h+INTO*into-.55*atan(X/far)*clamp(aloft,0,1),F=[sin(q)*cos(z),cos(q)*cos(z),sin(z)],R0=[cos(q),-sin(q),0],U0=cross(R0,F),a=cos(tip),b=sin(tip),R=nrm(add(mul(R0,a),mul(U0,-b)));t.now={back:far,up:Z,side:X,lens:L*360/PI,aim:z,low:l};return{c,F,R,U:cross(R,F),fov:2*atan(TH)*360/TAU}}
}
