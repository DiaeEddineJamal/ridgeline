// Two riders who touch. What passes between them is a push along the line through both, as large as it takes to stop them running into each other, shared by both alike: neither of them gets off better because of who he is.
// A push does two things to somebody on a board: it moves him over, and it tips him, for it meets him at the shoulder while his wheels hold the road. Whether he stays up is a matter of balance (Balance), and what he does with his weight and his steering in the next half second decides it.
// The same for the computer's rider and for friends on their own computers (friends.js). Knows nothing about the graphics card.
import {clamp,mix,sst,drop} from './world.js';
const {abs,min,max,hypot,sqrt,sign,sin,exp}=Math;
// LONG, WIDE: how near the middles of two riders come before they touch, along the road (board to board) and across it (shoulder to shoulder), metres. BACK: how much of the speed they meet with they part with: flesh gives next to nothing back. RUB: friction, cloth on cloth
// LEAST: a touch that hardly pushes still unsettles both by so much, m/s. HARD: from this change of speed on nobody stays on a board, m/s; a rugby tackle is about 3, a shove in a crowd .5
export const LONG=.86,WIDE=.60,BACK=.12,RUB=.35,LEAST=.30,HARD=1.45;
// ---------- somebody who has been pushed is an upside down pendulum: weight at hip height over a narrow board. left alone it tips over ever faster (g over height). he holds against it with ankles, hips and arms, and by steering the board back under himself, which only does so much
// x, v: how far his weight is off to the right of the board, metres, and how fast it goes there. y, w: the same ahead. on: how much of it shows, 0 to 1
const G=9.81,ARMS=3.5,SAVE=1.5,FAR=.40;
export class Balance{
  constructor(){this.x=this.v=this.y=this.w=this.on=this.beat=0;this.t=99}
  // side, ahead: change of speed that the push gives him, m/s, felt at the shoulder
  push(side,ahead){this.v+=side;this.w+=ahead*.45;this.t=0;this.on=max(this.on,.35)}
  // says whether he has lost it. steer: what his hands ask for. toward the side he tips to brings the board under him, away from it finishes him
  step(dt,g,steer){this.t+=dt;if(this.on<=0)return false;const high=mix(1,.72,g.tuck),W=G/high,low=g.slideW,o=sign(this.x+this.v*.3)||1,can=ARMS*mix(1,.85,g.tuck)*(1+.35*low)+SAVE*clamp(steer*o,-1,1);
    const hold=(x,v,most)=>clamp((W+13)*x+3.6*v,-most,most);this.v+=(W*this.x-hold(this.x,this.v,can))*dt;this.x+=this.v*dt;this.w+=(W*this.y-hold(this.y,this.w,ARMS*1.25))*dt;this.y+=this.w*dt;this.beat+=dt;
    const off=clamp(hypot(this.x,this.y)/.16+hypot(this.v,this.w)/1.1,0,1);this.on+=(off-this.on)*min(1,dt*(off>this.on?18:2.6));if(this.on<.02&&this.t>.4){this.on=this.x=this.v=this.y=this.w=0}
    return hypot(this.x,this.y*.8)>FAR}
  // how far he leans with it, radians to the right
  get lean(){return clamp(this.x*1.15,-.5,.5)}
  // what it does to the pose (Feel.life): the hips go with the push, the trunk works against it, the arms go up and out and row, the board shivers
  sway(l){const k=this.on;if(k<.01)return l;const x=this.x,s=clamp(x/.25,-1,1),a=sin(this.beat*10.5)*k,b=sin(this.beat*8.3+1.7)*k,up=(o,q)=>.30*k+.45*k*max(0,-o*s)+.62*q;
    l.d=[l.d[0]+x*.45,l.d[1]+this.y*.6,l.d[2]-.05*k];l.hip=[l.hip[0],l.hip[1]+.25*x,l.hip[2]+.10*a];l.body=[l.body[0]+.10*k-this.y*.5,l.body[1]-1.1*x-.10*b,l.body[2]+.22*a];l.head=[l.head[0]+.05*k,l.head[1]-.5*x,l.head[2]];
    l.arm=l.arm.map((q,i)=>{const o=i?-1:1;return[q[0]+up(o,o*a),q[1]+.60*b*o,q[2]-.20*k+.45*b,q[3]]});l.deck=clamp((l.deck||0)+.10*a-.25*x,-.3,.3);l.rest*=1-k;l.hang*=1-k;return l}
}
// ---------- where a and b touch, or nothing. n: which way a is pushed, along and across the road, deep: how far they are in each other (1 all the way), near: the speed they come together with
const meet=(a,b)=>{const S=a.s-b.s,U=a.u-b.u;if(abs(S)>LONG||abs(U)>WIDE||abs((a.y||0)-(b.y||0))>1.25)return null;const q=hypot(S/LONG,U/WIDE);if(q>=1)return null;let x=S/(LONG*LONG),y=U/(WIDE*WIDE);const l=hypot(x,y);if(l<1e-6){x=0;y=1}else{x/=l;y/=l}
  return{x,y,deep:1-q,near:-((a.v-b.v)*x+(a.vu-b.vu)*y),slip:(a.v-b.v)*-y+(a.vu-b.vu)*x}};
const free=r=>!r.crash&&!r.done&&!(r.safe>0);
// a and b in one moment. moves both, tips both. gives back what a got, {side, ahead, dv, hard, fresh}, or nothing. fresh: they had not touched for a while, so that it is news. only: b belongs to somebody else's computer, which hears of it and moves him itself: here he only sways
export const touch=(a,b,dt,only=false)=>{if(!free(a)||!free(b))return null;const c=meet(a,b);if(!c)return null;const t=a.time,was=a.met??-9,fresh=t-was>.55||t<was;a.met=b.met=t;
  // as fast as they come together, half of it each. what they rub along each other pulls the quicker one back and the slower one on
  const J=max(0,c.near)*(1+BACK)/2,R=clamp(-c.slip/2,-RUB*J,RUB*J);let ahead=J*c.x-R*c.y,side=J*c.y+R*c.x;const dv=hypot(ahead,side);
  // they can't stay in each other: pushed apart as long as they overlap, at no more than a man can shove (about his own weight)
  const p=min(11,24*c.deep)*dt;a.v+=ahead+p*c.x;a.vu+=side+p*c.y;if(!only){b.v-=ahead+p*c.x;b.vu-=side+p*c.y}a.v=max(3,a.v);b.v=max(3,b.v);
  if(fresh&&dv<LEAST){const k=(LEAST-dv);side+=k*(c.y||1);ahead+=k*.3*c.x}
  if(fresh||dv>.04){a.bal.push(side,ahead);b.bal.push(-side,-ahead)}else if(!fresh){a.bal.t=b.bal.t=0}
  // in the air nobody can hold against anything
  return{side,ahead,dv,hard:dv>(a.air||b.air?HARD*.45:HARD),fresh}};
// somebody lies in the road and the other one rides into them: the board stops at the body. how fast, or nothing
export const over=(a,b)=>{const P=b.fall?.P;if(!P||!free(a)||a.y+drop(a.s)>.55||b.crash<.25)return 0;const p=a.path.at(a.s),x=P[0]-p.x,y=P[1]-p.y,S=x*sin(p.h)+y*Math.cos(p.h),U=x*Math.cos(p.h)-y*sin(p.h)-a.u,v=a.v-(b.v||0);return S>-.2&&S<.75&&abs(U)<.52&&v>2.5?v:0};
// what a push means for a body that falls (body.js): the change of speed in the world, and at what height over the board it met him
export const thrown=(r,side,ahead)=>{const p=r.path.at(r.s),S=sin(p.h),C=Math.cos(p.h),k=r.bal;return{dv:[S*ahead+C*side,C*ahead-S*side,0],high:mix(1.28,.86,r.tuck),tip:[C*k.v*.8+S*k.w*.8,-S*k.v*.8+C*k.w*.8,0]}};
