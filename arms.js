// What makes an arm an arm and no rod. It has weight and hangs on a soft shoulder: in a bend the hand stays behind, it sinks as the ground comes up and floats as it falls away, it feels for the balance all the time, each hand in its own way, and now and then it catches it with a quick swing. Elbow, wrist and fingers follow from how the hand moves.
// This is only what is added to where the hands are wanted (stance.js, before his own eyes and seen from behind). It follows from the ride alone, so a replay and a friend's computer have it as well
import {RUN,clamp,sst} from './world.js';
const {sin,floor,min,max,exp,ceil,hypot,tanh,PI}=Math;
// SWING: how often such an arm swings by itself, a second, left and right, and how soon that dies away. LAG: how much of what the ride does to him the hand feels: to the side, ahead, up. FEEL: how far it feels about for the balance, metres. FAR: how far off it gets at most
const SWING=[1.55,1.38],DIES=.46,LAG=[.62,.45,.62],FEEL=[.115,.095,.120],FAR=[.20,.17,.21];
const wave=(t,k)=>sin(t*(1.7+.37*k)+k*2.4)*.6+sin(t*(3.1-.21*k)+k*4.1)*.4,hum=(t,k)=>.64*wave(t*.60,k)+.36*wave(t*1.35,k+5),dice=n=>{const v=sin(n*127.1+11.7)*43758.5453;return v-floor(v)},soft=(x,m)=>m*tanh(x/m);
export class Arms{
  constructor(){this.p=[[0,0,0],[0,0,0]];this.v=[[0,0,0],[0,0,0]];this.push=[0,0,0];this.was=null;this.elbow=[[0,0],[0,0]];this.palm=[0,0];this.bend=[[0,0],[0,0]];this.curl=[[0,0,0,0,0],[0,0,0,0,0]]}
  // t: his own clock. lean: into the bend, right more than 0.  p: to the right, ahead, up, metres. elbow: farther out, farther ahead. palm: turned inward. bend: the hand up against the forearm and to the right, curl: each finger, thumb last, all radians
  step(dt,g,t,lean){if(!(dt>0))return this;dt=min(dt,.05);const air=!!g.air,w=g.wing,up=air?g.vz??g.vy??0:g.rise??0,on=(w?1:0)+(air?2:0),b=this.was,live=.22+.78*sst(3,20,g.v);
    // what he feels, out of how his way changes, eased: a jolt gets to the hand through a whole body. where he leaves the ground or comes down the numbers begin anew, and the knock is a push of its own
    const a=b&&b.on===on?[air||w?0:clamp(g.acc||0,-12,12),clamp((g.v-b.v)/dt,-8,8),clamp((up-b.up)/dt,-16,16)]:[0,0,0],tip=b?clamp((lean-b.lean)/dt,-3,3):0,k=1-exp(-dt*9);for(let j=0;j<3;j++)this.push[j]+=(a[j]-this.push[j])*k;const knock=b&&b.on===2&&!on?-min(2.2,.35*max(0,-b.up)):b&&!b.on&&on===2?.5:0;this.knock=(this.knock||0)+knock;const hit_=this.knock*(1-exp(-dt*16));this.knock-=hit_;this.was={v:g.v,up,lean,on};
    const n=max(1,ceil(dt*120)),h=dt/n,r=1-exp(-dt*10);for(let i=0;i<2;i++){const o=i?1:-1,p=this.p[i],v=this.v[i],W=2*PI*SWING[i];
      // the balance: every second or so perhaps a quick one, over a quarter of a second, and never both hands at once
      const c=t/1.7+i*.5,m=floor(c),f=(c-m)*1.7,catch_=dice(m*2+i)<.45&&f<.30?sin(PI*f/.30)*live*(4+4*dice(m+7)):0,way=[(dice(m+31*i)-.3)*o,(dice(m+57*i)-.5)*.7,dice(m+83*i)-.3];
      // the arm on the outside of the bend goes up and out as he tips over, the inner one down
      const to=[FEEL[0]*live*hum(t,i*3+1),FEEL[1]*live*hum(t*.9,i*3+2),FEEL[2]*live*hum(t*1.1,i*3+3)],F=[-LAG[0]*this.push[0],-LAG[1]*this.push[1],-LAG[2]*this.push[2]-o*1.6*tip];
      for(let s=0;s<n;s++)for(let j=0;j<3;j++){v[j]+=(W*W*(to[j]-soft(p[j],FAR[j]*1.6))-2*DIES*W*v[j]+F[j]+catch_*way[j])*h;p[j]+=v[j]*h}v[2]+=hit_;
      const E=this.elbow[i],B=this.bend[i],C=this.curl[i],go=(l,j,y)=>l[j]+=(y-l[j])*r,fast=hypot(...v);
      go(E,0,clamp(p[2]*1.8+.16*hum(t*.8,i*4+9),-.35,.45));go(E,1,.16*hum(t*.7,i*4+2)-.22*clamp(v[1],-1,1));go(this.palm,i,.20*hum(t*.75,i*4+6)+.14*clamp(o*v[0],-1,1)-.18*o*clamp(lean,-1,1));
      go(B,0,clamp(-.50*v[2]+.11*hum(t,i*4+4)-.010*this.push[2],-.40,.45));go(B,1,clamp(-.36*v[0]+.10*hum(t*.9,i*4+8),-.32,.32));for(let j=0;j<5;j++)go(C,j,clamp(.03+.25*hum(t*.85,i*5+j+2)-.04*j*hum(t*.5,i+3)+.14*sst(.25,.9,fast)-.8*max(0,p[2]),-.12,.28))}
    return this}
}
