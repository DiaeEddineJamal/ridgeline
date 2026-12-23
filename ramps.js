// Ramps and bumps: where they stand on this ride, how high the road is on them, and the shape they are drawn with. A ramp stands in the middle of the road and can be ridden round on both sides, a bump goes all the way across.
import {RUN,RHW,FINISH,clamp,sst,place,crown,cross,nrm,sub} from './world.js';
import {dice} from './rocks.js';
const {abs,sin,cos,min,max,sqrt,PI}=Math;
// how each kind is built, in metres: half its width, its length, its height, and how many seconds somebody who comes fast is in the air at most. a ramp gets steeper all the way up to its lip. a kicker is a small one, for where the next bend is near
export const KIND={ramp:{w:1.35,len:5.4,h:.98,air:1.6},kick:{w:1.25,len:4.3,h:.68,air:1.28},bump:{w:RHW-.12,len:3.8,h:.17,air:.8}},FALL=8.6;   // FALL: how hard the ground pulls somebody in the air, m/s2. a little less than it does, there is more to see that way
for(const q of Object.values(KIND))q.up=FALL*q.air/2-q.h/q.air;   // so no faster than this off the lip
const flat=q=>q.kind==='bump';
const CURVE=1.65;
// nobody brakes or leans in the air, so a jump only stands where whoever comes as fast as the road allows still has room to brake for the next bend after it
// quick: how fast that is, metre by metre: the slope pulls, the wind holds back, and every bend has a speed that one has to be down to by then, braking with BRAKE m/s2
const BRAKE=4.4,G=9.81;
const spots=new WeakMap(),sites=path=>{let o=spots.get(path);if(o)return o;const n=FINISH+160|0,most=[],quick=[];for(let s=0;s<n;s++)most.push(min(42,sqrt(13/max(1e-4,abs(path.at(s).k)))));for(let s=n-2;s>=0;s--)most[s]=min(most[s],sqrt(most[s+1]**2+2*BRAKE));
  let v=20;for(let s=0;s<n;s++){v=min(most[s],sqrt(max(9,v*v+2*(G*path.at(s).g*2.9-.0028*v*v))));quick.push(v)}
  o={};for(const k in KIND){const l=[];for(let s=170;s<FINISH-90;s+=3){const v=quick[s]+.5,to=Math.round(s+KIND[k].len+v*KIND[k].air);if(to>FINISH-25||quick[s]<17)continue;let ok=v<=most[min(n-1,to+5)]+.5;for(let d=-24;ok&&d<to-s+4;d+=3)ok=abs(path.at(s+d).k)<(d<8?.006:.013);if(ok)l.push(s)}o[k]=l}spots.set(path,o);return o};
export class Ramps{
  constructor(path){this.path=path;this.list=[]}
  // drawn with dice of their own, so that cars and stones are the same as for somebody whose game knows no ramps. n: which ride, 1 is the first ever. shut: stretches [from, to] where nothing may stand
  set(n,salt,lap,shut){const r=dice(n*7393+salt*4801+lap*131+17),S=sites(this.path),l=[];r();const put=(kind,many,apart)=>{const free=S[kind].filter(s=>!shut.some(q=>s>q[0]-KIND[kind].air*34-10&&s<q[1]+24));for(let i=0;i<40&&many>0&&free.length;i++){const s=free[r()*free.length|0]+r()*3;if(l.some(q=>abs(q.s-s)<apart))continue;l.push({kind,s,u:0,...KIND[kind]});many--}};
    put('kick',1,110);put('ramp',n<=1?1:1+(r()*1.99|0),110);put('kick',1,110);put('bump',n<=1?1:1+(r()*1.99|0),75);this.list=l.sort((a,b)=>a.s-b.s);return this}
  // how much higher than the bare road it is at a place, and how steep, going up
  high(s,u){for(const q of this.list){const d=s-q.s;if(d<=0||d>=q.len||abs(u-q.u)>q.w)continue;return rise(q,d)}return 0}
  slope(s,u){for(const q of this.list){const d=s-q.s;if(d<=0||d>=q.len||abs(u-q.u)>q.w)continue;return!flat(q)?q.h*CURVE/q.len*(d/q.len)**(CURVE-1):q.h*PI/q.len*sin(2*PI*d/q.len)}return 0}
  // the one somebody stands on
  on(s,u){return this.list.find(q=>s>q.s&&s<q.s+q.len&&abs(u-q.u)<=q.w)}
  // the next ramp that somebody at s comes to within so many metres
  next(s,far){return this.list.find(q=>!flat(q)&&q.s+q.len>s&&q.s-s<far)}
  // how far out a car drives here: it passes beside a ramp
  wide(s){let w=0;for(const q of this.list)if(!flat(q)){const d=abs(s-q.s-q.len/2);if(d<44)w=max(w,1-sst(9,44,d))}return w}
}
export const rise=(q,d)=>!flat(q)?q.h*(d/q.len)**CURVE:q.h*sin(PI*d/q.len)**2;
// all of them as one mesh, twelve numbers a point: place, normal, then across, along, height (metres) and which face: 0 the way up, 1 a side, 2 the back, 3 a bump, and two that are not used
export const shape=(path,list)=>{const V=[],I=[],quad=(p,face,N)=>{const b=V.length/12;for(const[P,u,d,z,n]of p)V.push(...P,...(n||N),u,d,z,face,0,0);I.push(b,b+1,b+2,b,b+2,b+3)};
  for(const q of list){const n=!flat(q)?14:16,at=(d,u,z=rise(q,clamp(d,0,q.len)))=>place(path,q.s+d,u,crown(u)+z),up=(d,u)=>{const e=.05,a=at(max(0,d-e),u),b=at(min(q.len-1e-6,d+e),u),c=at(d,u-e),f=at(d,u+e);return nrm(cross(sub(f,c),sub(b,a)))};
    const us=!flat(q)?[-q.w,0,q.w]:Array.from({length:9},(_,i)=>-q.w+2*q.w*i/8),far=q.len-1e-6;
    for(let i=0;i<n;i++)for(let j=0;j<us.length-1;j++){const a=far*i/n,b=far*(i+1)/n,p=[[a,us[j]],[a,us[j+1]],[b,us[j+1]],[b,us[j]]].map(([d,u])=>{const P=at(d,u);P[2]+=.004;return[P,u,d,rise(q,d),up(d,u)]});quad(p,flat(q)?3:0)}
    if(flat(q))continue;const h=path.at(q.s+q.len/2).h,R=[cos(h),-sin(h),0],F=[sin(h),cos(h),0];
    for(const o of[-1,1])for(let i=0;i<n;i++){const a=far*i/n,b=far*(i+1)/n,N=[R[0]*o,R[1]*o,0],x=q.w*o,l=[[at(a,x,-.03),x,a,-.03],[at(b,x,-.03),x,b,-.03],[at(b,x),x,b,rise(q,b)],[at(a,x),x,a,rise(q,a)]];quad(o>0?l:l.reverse(),1,N)}
    {const l=[[at(far,q.w,-.03),q.w,far,-.03],[at(far,-q.w,-.03),-q.w,far,-.03],[at(far,-q.w,q.h),-q.w,far,q.h],[at(far,q.w,q.h),q.w,far,q.h]];quad(l,2,F)}}
  return{v:new Float32Array(V),I:new Uint32Array(I)}};
