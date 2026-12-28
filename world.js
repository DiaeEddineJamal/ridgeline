// The road itself: where it runs, how it falls, and the shape of the ground beside it. Shared by the game and by the offline world build.
import coast from './run-coast.js';
export const RHW=3.75;                       // half width of the asphalt, metres
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---------- noise
function h2(i,j){let x=(Math.imul(i,374761393)+Math.imul(j,668265263))|0;x=Math.imul(x^(x>>>13),1274126177);return((x^(x>>>16))>>>0)/4294967295}
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(h2(i,j),h2(i+1,j),a),mix(h2(i,j+1),h2(i+1,j+1),a),b)*2-1}
export function fbm(x,y,o=5){let s=0,a=.5;for(let k=0;k<o;k++){s+=a*noise(x,y);x=x*2.03+17.1;y=y*2.03-9.7;a*=.5}return s}
// ---------- the place. what differs from run to run is in run-<name>.js, use() puts one in. whoever imports these names always sees the run in use
export let RUN,COURSE,TOP,FINISH,PARK,JOINT,hillAt,ledgeAt,profile;let ring=null;   // ring: the road that is closed right now, see round()
export const use=run=>{RUN=run;let ground;({COURSE,TOP,FINISH,PARK,JOINT,hillAt,ledgeAt,profile:ground}=run.make({RHW,clamp,mix,sst,noise,fbm}));profile=(s,u)=>ring?.under(s)>0?floor(u):ground(s,u)};
// in the tunnel: a gutter, a kerb, a walkway along the wall
export const BORE=5.35,WALK=4.24;const floor=u=>Math.abs(u)<WALK?-.07:.16;
use(coast);
// JOINT: where a road is tied to the world: at which metre of it, at which place and height, and which way it heads there. without one it starts at 0,0, TOP high, heading 0
export class Path{
  constructor(segs=COURSE,step=.5,tie=segs===COURSE&&JOINT){this.step=step;const X=[],Y=[],Z=[],H=[],K=[],G=[];let x=0,y=0,z=TOP,h=0,k0=0,g0=segs[0][2];
    for(const[len,k1,g1]of segs){const n=Math.round(len/step);for(let i=0;i<n;i++){const w=sst(0,1,(i+.5)/n),k=mix(k0,k1,w),g=mix(g0,g1,w);X.push(x);Y.push(y);Z.push(z);H.push(h);K.push(k);G.push(g);h+=k*step;x+=Math.sin(h)*step;y+=Math.cos(h)*step;z-=g*step}k0=k1;g0=g1}
    if(RUN.slope&&segs===COURSE){let z=TOP;for(let i=0;i<Z.length;i++){Z[i]=z;G[i]=RUN.slope(i*step,G[i]);z-=G[i]*step}}   // the snow course has its rolls and brows from a table of its own (peak-course.js)
    if(tie){const i=Math.round(tie.at/step),a=tie.h-H[i],c=Math.cos(a),q=Math.sin(a),x0=X[i],y0=Y[i],z0=Z[i];for(let j=0;j<X.length;j++){const dx=X[j]-x0,dy=Y[j]-y0;X[j]=tie.x+dx*c+dy*q;Y[j]=tie.y-dx*q+dy*c;Z[j]+=tie.z-z0;H[j]+=a}}
    const F=a=>Float64Array.from(a);Object.assign(this,{X:F(X),Y:F(Y),Z:F(Z),H:F(H),K:F(K),G:F(G),n:X.length,len:X.length*step});this.ends=null;if(segs===COURSE&&RUN.LOOP)this.close(RUN.LOOP)}
  // ---------- a ride without an end. the road goes into a tunnel (in: at which metre), and in the middle of a long bend down there, where neither mouth can be seen, its end and its beginning are the same place: the tunnel that leads to metre 0 is
  // built once more behind the end, metre by metre the same, only moved. so whoever comes to the place 'out' is set back by L metres and by D in the world, and nothing in the picture changes (Ride.wrap in game.js, move in main.js)
  // tail: the pieces from metre 'from' to 'out'. lead: the pieces from there to metre 0, x marks the bend whose curvature is found here, so that both ends head the same way. mouth: where the road comes out into the open
  close({in:into,from,tail,lead,x,mouth=.5}){const e=this.step,run=(segs,k0,g0,p)=>{const l=[];let{x,y,z,h}=p;for(const[len,k1,g1]of segs){const n=Math.round(len/e);for(let i=0;i<n;i++){const w=sst(0,1,(i+.5)/n),k=mix(k0,k1,w),g=mix(g0,g1,w);l.push([x,y,z,h,k,g]);h+=k*e;x+=Math.sin(h)*e;y+=Math.cos(h)*e;z-=g*e}k0=k1;g0=g1}l.end={x,y,z,h,k:k0,g:g0};return l};
    const p=this.at(from),T=run(tail,p.k,p.g,p),B=T.end,N=lead.reduce((a,q)=>a+q[0],0),turned=c=>run(lead.map((q,i)=>x.includes(i)?[q[0],c,q[2]]:q),B.k,B.g,{x:0,y:0,z:0,h:B.h});
    // a full turn more or less is the same way: the shorter bend is taken, and headings count on by as much where the ring closes
    const spin=Math.round((this.H[0]-B.h)/(2*Math.PI))*2*Math.PI,goal=this.H[0]-spin;let a=-.03,b=.03;for(let i=0;i<60;i++){const c=(a+b)/2;turned(c).end.h<goal?a=c:b=c}const A=turned((a+b)/2),o=[this.X[0]-A.end.x,this.Y[0]-A.end.y,this.Z[0]-A.end.z];for(const q of A){for(let j=0;j<3;j++)q[j]+=o[j];q[3]+=spin}
    const n=Math.round(from/e),all=[...A,...Array.from({length:n},(_,i)=>[this.X[i],this.Y[i],this.Z[i],this.H[i],this.K[i],this.G[i]]),...T],out=from+T.length*e,first=-N,L=out-first,D=[B.x-A[0][0],B.y-A[0][1],B.z-A[0][2]];all.push([B.x,B.y,B.z,B.h,B.k,B.g]);
    this.ends={into,mouth,out,first,L,D,spin,row:all}}
  // whether the road is closed: only on an endless ride. every other ride has the road as it always was
  round(on){this.ring=on&&this.ends||null;ring=this.ring?this:null}
  // how many metres it is from the place s, under the ground, to the nearest mouth. 0: in the open
  under(s){const q=this.ring;return !q?0:s>q.into?Math.min(s-q.into,q.out+q.mouth-q.first-s):s<q.mouth?q.mouth-s:0}
  at(s){const q=this.ring;if(q){let k=0;if(s>q.out){s-=q.L;k=1}else if(s<q.first){s+=q.L;k=-1}const f=clamp((s-q.first)/this.step,0,q.row.length-1.001),i=Math.floor(f),t=f-i,a=q.row[i],b=q.row[i+1],L=j=>a[j]+(b[j]-a[j])*t;return{x:L(0)+k*q.D[0],y:L(1)+k*q.D[1],z:L(2)+k*q.D[2],h:L(3)-k*q.spin,k:L(4),g:L(5)}}
    const f=clamp(s/this.step,0,this.n-1.001),i=Math.floor(f),t=f-i,{X,Y,Z,H,K,G}=this;return{x:X[i]+(X[i+1]-X[i])*t,y:Y[i]+(Y[i+1]-Y[i])*t,z:Z[i]+(Z[i+1]-Z[i])*t,h:H[i]+(H[i+1]-H[i])*t,k:K[i]+(K[i+1]-K[i])*t,g:G[i]+(G[i+1]-G[i])*t}}   // asked for a thousand times a picture, so nothing is made here but the answer
}
export const crown=u=>.035*(1-(u/RHW)**2)-(Math.abs(u)>RHW?.03:0);
// what one rides on, by place (RUN.GATE: from there on snow), how much wider than the road it is on each side, how far below the line of the path the ground lies (RUN.drop, under a flight), and how much steeper it falls there
export const ROAD={grip:1,slide:15,wind:0,rub:0,scrub:1},SNOW={grip:.86,slide:11.5,wind:.0022,rub:.6,scrub:.75};   // the floor under a flight is no medium of its own: what lies there is told by snowkind.js, as everywhere on the snow
export const medium=s=>RUN.GATE&&s>RUN.GATE?SNOW:ROAD,extra=s=>RUN.reach&&s>=RUN.GATE?RUN.reach-RHW:RUN.wider?RUN.wider(s):0,drop=s=>RUN.drop?RUN.drop(s):0,dip=s=>RUN.drop&&!(RUN.FLIGHTS||[{lip:RUN.LIP}]).some(f=>Math.abs(s-f.lip)<=1)?drop(s+.5)-drop(s-.5):0,bed=(s,u)=>RUN.lay&&s>=RUN.GATE?RUN.lay(s,u):crown(RUN.wider?clamp(u,-RHW,RHW):u);
// RUN.lay: a run whose whole mountain can be ridden says how high the ground lies there over its line (peak-ground.js), RUN.reach: how far to each side.   slope of the ground at a place, metres up for a metre along the line and across it. the middle of the lane he is on, or 0 on a road
export const tiltAt=(p,s,u)=>{const q=RUN.slopes(s,u),k=Math.max(.6,1-p.k*u);return[(q[1]-p.g-dip(s))/k,q[2]]},centre=(s,u)=>RUN.lane&&s>=RUN.GATE?RUN.lane(s,u).c:0;
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function place(path,s,u,dz=0){const p=path.at(s);return[p.x+Math.cos(p.h)*u,p.y-Math.sin(p.h)*u,p.z+dz]}
