// Ramps and bumps: where they stand on this ride, how high the road is on them, and the shape they are drawn with. A ramp stands in the middle of the road and can be ridden round on both sides, a bump goes all the way across.
import {RUN,RHW,FINISH,clamp,sst,place,crown,bed,cross,nrm,sub} from './world.js';
import {dice} from './rocks.js';
const {abs,sin,cos,min,max,sqrt,PI}=Math;
// how each kind is built, in metres: half its width, its length, its height, and how many seconds somebody who comes fast is in the air at most. u: where across the road it stands
// little: a bump that shakes nobody out of their line, no time for tricks. round: heaped up of asphalt and not built of wood, so there is no wall at its sides
// kick: for where the next bend is near. mega: only where the road runs free for long. over: in the right lane with a car behind it that has broken down, for flying over it
export const KIND={bump:{w:RHW-.12,len:3.8,h:.20,air:.85,little:1,round:1},hump:{w:1.75,len:8.2,h:.74,air:1.35,round:1},kick:{w:1.25,len:4.3,h:.74,air:1.5},ramp:{w:1.35,len:5.8,h:1.12,air:1.95},mega:{w:1.55,len:9.6,h:1.95,air:2.45},over:{w:1.12,len:5.4,h:1.06,air:1.75,u:2.13}},FALL=8.6;   // FALL: how hard the ground pulls somebody in the air, m/s2. a little less than it does, there is more to see that way
for(const q of Object.values(KIND))q.up=FALL*q.air/2-q.h/q.air;   // so no faster than this off the lip
export const GAP=6.3;   // from the lip of such a ramp to the middle of the car
const CURVE=1.65;
// nobody brakes or leans in the air, so a jump only stands where whoever comes as fast as the road allows still has room to brake for the next bend after it
// quick: how fast that is, metre by metre: the slope pulls, the wind holds back, and every bend has a speed that one has to be down to by then, braking with BRAKE m/s2
const BRAKE=4.4,G=9.81;
const spots=new WeakMap(),sites=path=>{let o=spots.get(path);if(o)return o;const n=FINISH+160|0,most=[],quick=[];for(let s=0;s<n;s++)most.push(min(42,sqrt(13/max(1e-4,abs(path.at(s).k)))));for(let s=n-2;s>=0;s--)most[s]=min(most[s],sqrt(most[s+1]**2+2*BRAKE));
  let v=20;for(let s=0;s<n;s++){v=min(most[s],sqrt(max(9,v*v+2*(G*path.at(s).g*2.9*(RUN.PULL||1)-.0028*v*v))));quick.push(v)}
  // straight where one takes off and nearly so where one lands. on the way the road may turn a little under whoever flies along it
  o={};for(const k in KIND){const l=[],q=KIND[k];for(let s=max(100,RUN.START[0]+80);s<FINISH-60;s+=3){const v=quick[s]+.5,to=Math.round(s+q.len+v*q.air);if(to>FINISH-18||quick[s]<16)continue;let ok=v<=most[min(n-1,to+5)]+.5,turn=0;for(let d=-24;ok&&d<to-s+6;d+=3){const k=abs(path.at(s+d).k);if(d>0)turn+=k*3;ok=k<(d<-10?.0155:d<8?.009:d>to-s-9?.0165:.021)&&turn<.52&&!(q.h>.5&&path.under(s+d)>0)}if(ok)l.push(s)}o[k]=l}spots.set(path,o);return o};
export class Ramps{
  constructor(path){this.path=path;this.list=[]}
  // drawn with dice of their own, so that cars and stones are the same as for somebody whose game knows no ramps. n: which ride, 1 is the first ever. shut: stretches [from, to] where nothing may stand
  // the ones that need most room choose first
  set(n,salt,lap,shut){if(RUN.RAMPS){this.list=RUN.RAMPS.map(q=>({u:0,up:FALL*q.air/2-q.h/q.air,...q}));return this}const r=dice(n*7393+salt*4801+lap*131+17),S=sites(this.path),l=[];r();
    const put=(kind,many,apart)=>{const q=KIND[kind],free=S[kind].filter(s=>!shut.some(x=>s>x[0]-q.air*34-10&&s<x[1]+24));for(let i=0;i<40&&many>0&&free.length;i++){const s=free[r()*free.length|0]+r()*3;if(l.some(q=>abs(q.s-s)<max(apart,s>q.s?q.air*40+30:KIND[kind].air*40+30)))continue;
      // little ones come in twos and threes, as far apart as somebody flies from one to the next
      const more=q.little&&free.some(x=>abs(x-s-40)<4)?1+(r()*2|0):0;for(let j=0;j<=more;j++)l.push({kind,u:0,...q,s:s+j*17});many--}};
    // the car comes on every ride. the others take turns, and what is left over is filled with smaller ones
    const big=n<=1?['hump','ramp','kick']:['mega','ramp','hump','kick'].map(k=>[r()+(k==='mega'?-.25:0),k]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);if(n%2===0)put('mega',1,60);put('over',1,60);for(const k of big)if(!l.some(q=>q.kind===k))put(k,1,60);put('hump',1,60);put('kick',1,60);put('bump',2,45);this.list=l.sort((a,b)=>a.s-b.s);return this}
  // how much higher than the bare road it is at a place, and how steep, going up
  high(s,u){const q=this.on(s,u);return q?rise(q,s-q.s,u-q.u):0}
  slope(s,u){const q=this.on(s,u);if(!q)return 0;const d=s-q.s;return q.round?q.h*side(q,u-q.u)*PI/q.len*sin(2*PI*d/q.len):q.h*CURVE/q.len*(d/q.len)**(CURVE-1)}
  // the one somebody stands on
  on(s,u){return this.list.find(q=>s>q.s&&s<q.s+q.len&&abs(u-q.u)<=q.w)}
  // the next one worth a trick that somebody at s comes to within so many metres
  next(s,far){return this.list.find(q=>!q.little&&q.s+q.len>s&&q.s-s<far)}
  // how far out a car drives here: it passes beside a ramp
  wide(s){let w=0;for(const q of this.list)if(!q.little&&q.u<1){const d=abs(s-q.s-q.len/2);if(d<44)w=max(w,1-sst(9,44,d))}return w}
}
// a hump runs out flat to its sides
const side=(q,x)=>q.little||!q.round?1:1-sst(.45,1,abs(x)/q.w);
export const rise=(q,d,x=0)=>q.round?q.h*side(q,x)*sin(PI*clamp(d/q.len,0,1))**2:q.h*(d/q.len)**CURVE;
// all of them as one mesh, twelve numbers a point: place, normal, then across, along, height (metres) and which face: 0 the way up, 1 a side, 2 the back, 3 heaped up. ten more for every kind in the order of KIND. two are not used
export const shape=(path,list)=>{const V=[],I=[],kinds=Object.keys(KIND);let at_=0;const quad=(p,face,N)=>{const b=V.length/12;for(const[P,u,d,z,n]of p)V.push(...P,...(n||N),u,d,z,face+at_*10,0,0);I.push(b,b+1,b+2,b,b+2,b+3)};
  for(const q of list){at_=kinds.indexOf(q.kind);const n=q.round?18:14,at=(d,x,z=rise(q,clamp(d,0,q.len),x))=>place(path,q.s+d,q.u+x,(RUN.wider?bed(q.s+d,q.u+x):crown(q.u+x))+z),up=(d,u)=>{const e=.05,a=at(max(0,d-e),u),b=at(min(q.len-1e-6,d+e),u),c=at(d,u-e),f=at(d,u+e);return nrm(cross(sub(f,c),sub(b,a)))};
    const us=!q.round?[-q.w,0,q.w]:Array.from({length:13},(_,i)=>-q.w+2*q.w*i/12),far=q.len-1e-6;
    for(let i=0;i<n;i++)for(let j=0;j<us.length-1;j++){const a=far*i/n,b=far*(i+1)/n,p=[[a,us[j]],[a,us[j+1]],[b,us[j+1]],[b,us[j]]].map(([d,u])=>{const P=at(d,u);P[2]+=.004;return[P,u,d,rise(q,d,u),up(d,u)]});quad(p,q.round?3:0)}
    if(q.round)continue;const h=path.at(q.s+q.len/2).h,R=[cos(h),-sin(h),0],F=[sin(h),cos(h),0];
    for(const o of[-1,1])for(let i=0;i<n;i++){const a=far*i/n,b=far*(i+1)/n,N=[R[0]*o,R[1]*o,0],x=q.w*o,l=[[at(a,x,-.03),x,a,-.03],[at(b,x,-.03),x,b,-.03],[at(b,x),x,b,rise(q,b)],[at(a,x),x,a,rise(q,a)]];quad(o>0?l:l.reverse(),1,N)}
    {const l=[[at(far,q.w,-.03),q.w,far,-.03],[at(far,-q.w,-.03),-q.w,far,-.03],[at(far,-q.w,q.h),-q.w,far,q.h],[at(far,q.w,q.h),q.w,far,q.h]];quad(l,2,F)}}
  return{v:new Float32Array(V),I:new Uint32Array(I)}};
