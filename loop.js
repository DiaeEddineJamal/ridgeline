// The tunnel that closes a road to a ring on an endless ride: how the ring runs is worked out in world.js (Path.close). Here is what one sees of it: road, lining, kerbs and lamps, a front of cut stone at its mouths, and the headland over the first one.
// It is there twice, metre by metre the same: before the first metre of the road (lead) and behind its end (tail). The rider goes from one to the other in the middle of the bend, where neither mouth can be seen.
import {RHW,BORE,WALK,FINISH,clamp,mix,sst,fbm,crown,place} from './world.js';
const {sin,cos,max,min,abs,hypot,exp,PI}=Math;
// ---------- the light down there: a lamp in the crown at every twelfth metre, and what the walls throw back
const EVERY=12,TOP_=6.7,LAMP=[13.5,8.1,4.0],BACK=[.052,.032,.0165];
// how much of it, by pi, reaches a place. s: metre, counted as in the lead. u, h: across the road and over it. n: the way the surface faces, [across, along, up]. air: how a body in the open takes it, without the wall's own shade
export const lamps=(s,u,h,n)=>{let e=0;const k=Math.round(s/EVERY);for(let i=k-2;i<=k+2;i++){const a=i*EVERY-s,x=-u,z=TOP_-.12-h,d2=x*x+a*a+z*z+.35,d=Math.sqrt(d2),f=(n[0]*x+n[1]*a+n[2]*z)/d;if(f>0)e+=f*max(.10,z/d)/d2}const w=.75+.25*n[2];return LAMP.map((c,j)=>c*e+BACK[j]*w)};
// daylight that still reaches in, by the distance to the mouth
const day=d=>exp(-max(0,d)/6.5);
// the soft light round a rider or a car: into a at o, two heights, six directions each (light.js), in place of what was traced in the open
export function below(path,s,u,hs,a,o){const d=path.under(s);if(!d)return;const q=path.ring,p=path.at(s),S=s>q.into?s-q.L:s,w=day(d-1),c=cos(p.h),e=sin(p.h);
  [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach(([x,y,z],k)=>{for(let h=0;h<2;h++){const l=lamps(S,u,hs[h],[x*c-y*e,x*e+y*c,z]),i=(o+h*6+k)*4;for(let j=0;j<3;j++)a[i+j]=l[j]+a[i+j]*w}})}
// which of the pictures of the surroundings lies nearest (near_ in shaders.js): one every twenty metres of the road, and past the last a dark one for the tunnel
export const around=(path,s,ns)=>{const d=path.under(s);return !d?s/20:s<path.ring.mouth?-min(1,d/14):ns+min(1,d/14)};
// that dark one, 64 x 32 in six steps from all light to a sharp picture, packed as the others are: warm walls, and lamps overhead
export function dark(w,h){const o=new Uint32Array(w*h*6),pack=c=>{const m=max(...c,1e-9),e=clamp(Math.floor(Math.log2(m))+1+15,0,31),k=2**(e-24);return(c.map(x=>clamp(Math.round(x/k),0,511)).reduce((a,x,i)=>a|x<<9*i,0)|e<<27)>>>0};
  for(let l=0;l<6;l++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const el=((y+.5)/h-.5)*PI,z=sin(el);o[(l*h+y)*w+x]=pack(l?[.030,.0185,.0092].map((c,j)=>c*(1+.6*z)+LAMP[j]*.016*exp(-(((1-z)/(.05+.11*(l-1)))**2))/(.6+.5*l)):BACK.map((c,j)=>c+LAMP[j]*.0072*max(0,z+.25)))}return o}
// ---------- the pieces
class Net{constructor(){this.v=[];this.l=[];this.i=[]}
  get n(){return this.l.length}
  // p: place, n: way it faces, a: the four numbers its shader wants, l: soft light and sun
  add(p,n,a,l){this.v.push([...p,...n,...a]);this.l.push(l);return this.n-1}
  quad(a,b,c,d){this.i.push(a,b,c,a,c,d)}
  // rows of points with the same number each
  strip(rows,flip){for(let r=1;r<rows.length;r++)for(let c=1;c<rows[r].length;c++){const a=rows[r-1][c-1],b=rows[r-1][c],d=rows[r][c-1],e=rows[r][c];flip?this.quad(a,d,e,b):this.quad(a,b,e,d)}}
  pack(half){const n=this.n,b=new ArrayBuffer(n*48),f=new Float32Array(b),h=new Uint16Array(b);for(let i=0;i<n;i++){f.set(this.v[i],i*12);for(let j=0;j<4;j++)h[i*24+20+j]=half(this.l[i][j])}return{v:new Uint8Array(b),V:f,I:new Uint32Array(this.i),n}}}
const half=(()=>{const f=new Float32Array(1),i=new Uint32Array(f.buffer);return x=>{f[0]=x;const v=i[0],e=(v>>>23&255)-112;return v>>>16&0x8000|(e<=0?0:min(e,30)<<10|v>>>13&1023)}})();
const WALLS=(()=>{const l=[],y=2.7,b=TOP_-y,N=28;let d=0,o=null;const put=(u,h,n)=>{if(o)d+=hypot(u-o[0],h-o[1]);o=[u,h];l.push([u,h,n,d])};for(let i=0;i<4;i++)put(-BORE,-.6+i*(y+.6)/4,[1,0]);for(let i=0;i<=N;i++){const t=PI*(1-i/N),n=[-cos(t)/BORE,-sin(t)/b],k=1/hypot(...n);put(BORE*cos(t),y+b*sin(t),[n[0]*k,n[1]*k])}for(let i=1;i<=4;i++)put(BORE,y-i*(y+.6)/4,[-1,0]);return l})();
const LANES=[-4.1,-RHW,-2.475,-1.2375,0,1.2375,2.475,RHW,4.1];
// from metre a to metre b of the closed road
function bore(path,a,b,open){const q=path.ring,T=new Net(),R=new Net(),along=(s,u,h)=>{const p=path.at(s),c=cos(p.h),e=sin(p.h);return{P:[p.x+c*u,p.y-e*u,p.z+h],N:(n,m,z)=>[n*c+m*e,-n*e+m*c,z],p}},own=s=>s>=q.into?s-q.L:s,lit=(s,u,h,n)=>{const S=own(s),l=lamps(S,u,h,n),d=day(path.under(s)-.4)*(.55+.45*abs(n[2]));return[...l.map((x,j)=>x+open[j]*d),0]};
  const at=(step,f)=>{const o=[];for(let s=a;s<b+step/2;s+=step)o.push(f(min(s,b)));return o};
  T.strip(at(1.5,s=>WALLS.map(([u,h,n,d])=>{const m=along(s,u,h);return T.add(m.P,m.N(n[0],0,n[1]),[own(s),d,u,0],lit(s,u,h,[n[0],0,n[1]]))})));
  // gutter, kerb and walkway on both sides
  for(const o of[-1,1])for(const[[u0,h0],[u1,h1],n]of[[[4.02,-.065],[WALK,-.06],[0,1]],[[WALK,-.06],[WALK+.02,.14],[-1,0]],[[WALK+.02,.14],[BORE+.02,.17],[0,1]]])T.strip(at(1.5,s=>[[u0,h0],[u1,h1]].map(([u,h])=>{const m=along(s,o*u,h),w=[n[0]*o,0,n[1]];return T.add(m.P,m.N(...w.slice(0,2),w[2]),[own(s),24+u+h,o*u,0],lit(s,o*u,h,w))})),o<0);
  return{T,R,road:(a,b)=>{const rows=[];for(let s=a;s<=b+1e-6;s+=1)rows.push(LANES.map(u=>{const m=along(s,u,crown(u)),g=m.p.g,k=1/hypot(g,1);return R.add(m.P,m.N(0,g*k,k),[own(s),u,sin(m.p.h),cos(m.p.h)],lit(s,u,0,[0,0,1]))}));R.strip(rows)},along}}
// a wall of cut stone round the mouth at metre s, seen from the side o: -1 by who rides in, 1 by who looks back at it from the road
const FRONT=[[-14,-8],[-14,3.2],[-7.6,8.7],[7.6,8.7],[14,3.2],[14,-8]],OUT=.55;
function front(T,path,s,o,l){const p=path.at(s),c=cos(p.h),e=sin(p.h),S=s+o*OUT*0,P=(u,h,d=0)=>[p.x+c*u+e*d*o,p.y-e*u+c*d*o,p.z+h],n=[e*o,c*o,0],put=(u,h,d,n_,v=h)=>T.add(P(u,h,d),n_,[u,v,0,1],l(h)),D=.18;
  const hit=(x,y)=>{let b=9e9;for(let i=1;i<FRONT.length;i++){const[ax,ay]=FRONT[i-1],[bx,by]=FRONT[i],ex=bx-ax,ey=by-ay,w=x*ey-y*ex;if(abs(w)<1e-9)continue;const t=(ax*ey-(ay-1.5)*ex)/w,r=(ax*y-(ay-1.5)*x)/w;if(t>0&&r>=-1e-6&&r<=1+1e-6)b=min(b,t)}return[x*b,1.5+y*b]};
  const rows=WALLS.map(([u,h])=>{const[x,y]=hit(u,h-1.5);return[put(u,h,D,n),put(mix(u,x,.5),mix(h,y,.5),D,n),put(x,y,D,n)]});T.strip(rows,o>0);
  // from there down to the ground on both sides, the reveal of the arch, and slabs along the top
  for(const i of[0,WALLS.length-1]){const[u,h]=WALLS[i],[x,y]=hit(u,h-1.5),a=put(u,h,D,n),b=put(x,y,D,n),d=put(x,y-6,D,n),f=put(u,h-3,D,n);T.quad(a,b,d,f)}
  T.strip(WALLS.map(([u,h,m])=>{const w=[c*m[0],-e*m[0],m[1]];return[put(u,h,D,w,0),put(u,h,-.02,w,D)]}));
  for(let i=1;i<FRONT.length;i++){const[ax,ay]=FRONT[i-1],[bx,by]=FRONT[i];if(ax===bx)continue;const k=1/hypot(bx-ax,by-ay),up=[c*(ay-by)*k,-e*(ay-by)*k,(bx-ax)*k],r=[];for(let t=0;t<=1.001;t+=.25){const u=mix(ax,bx,t),h=mix(ay,by,t);r.push([put(u,h-.45,D+.12,n),put(u,h+.12,D+.12,n),put(u,h+.12,D+.12,up,0),put(u,h+.12,-.9,up,1)])}T.strip(r)}
  // a sill across the road, where the asphalt of the open road ends
  const z=[0,0,1],g=[[-.28,0],[-.2,.012],[.2,.012],[.28,0]].map(([d,h])=>[-4.15,-2,0,2,4.15].map(u=>T.add([p.x+c*u+e*d,p.y-e*u+c*d,p.z-d*p.g+crown(min(abs(u),4.1))+h],z,[u,3+d,9,0],l(0))));T.strip(g)}
// ---------- the headland: a ridge that comes down from the hillside with the road under it and runs out into the sea. sun: which way it stands
function cape(path,sun){const q=path.ring,z0=path.at(q.into).z,N=new Net(),U=[90,74,60,48,38,30,24,19,16,14,11,7.6,4,0,-4,-7.6,-11,-14,-16,-19,-24,-30,-38,-48,-60,-74,-90],rows=[],e=q.out+184,S=[-9,-5,-2,.75,2.5,5,8,12,16,21,26];for(let d=32;q.into+d<e+75;d+=6)S.push(d);
  const lay=(d,u)=>{const s=q.into+d,w=abs(u),into=sst(0,22,d),n=fbm(s*.045+7,u*.045,4),r=fbm(s*.19,u*.19+20,3),k=u<0?.66:.40,top=(7.5*(.8+.5*n)+max(0,z0-.06*d-path.at(s).z))*sst(2,30,d)*(1-.35*sst(60,130,d)),shelf=w<14?mix(3.2,8.7,clamp((14-w)/6.4,0,1)):3.2-(w-14)*.8;
    let z=mix(shelf-.25,9.8+top+3*n*sst(3,30,d)-k*max(0,w-8-4*n)*(1+.4*n)+r*1.1,into);z-=1.5*max(0,s-e)*(1+.2*n);if(d<.75)z=w<14?shelf-.25:z-(.75-d)*(.75+.25*n)-.4;return z};
  const G=S.map(d=>U.map(u=>{const p=path.at(q.into+(d<.75&&abs(u)<14?.75:d)),z=lay(d,u);return[p.x+cos(p.h)*u,p.y-sin(p.h)*u,p.z+z]})),nr=(i,j)=>{const a=G[max(i-1,0)][j],b=G[min(i+1,G.length-1)][j],c=G[i][max(j-1,0)],d=G[i][min(j+1,U.length-1)],x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];const n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=(n[2]<0?-1:1)/(hypot(...n)||1);return n.map(v=>v*l)};
  G.forEach((g,i)=>{let w=0;rows.push(g.map((P,j)=>{const n=nr(i,j);if(j)w+=hypot(P[0]-g[j-1][0],P[1]-g[j-1][1],P[2]-g[j-1][2]);const o=.62+.38*n[2],f=n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2];return N.add(P,n,[960+S[i],U[j]+(U[j]<0?-9:9),w,1],[.235*o,.31*o,.365*o,f>0?1:0])}))});N.strip(rows,true);N.G=G;N.S=S;N.U=U;return N}
// ---------- everything together, for main.js: name, shader, points, and between which metres of the road it is drawn [from, to]
// plants for the headland: where, [across, along, up], size, a turn and a tint by chance, and the light of the ground they stand on
export function growth(N,n,chance,lo,hi,seed){const{G,S,U,l}=N,h=(i,k)=>{const v=sin(i*127.1+k*311.7+seed*74.7)*43758.5453;return v-Math.floor(v)},o=[];for(let i=0;i<n;i++){const d=mix(1,150,h(i,1)**1.3),u=mix(-62,74,h(i,2));let a=0,b=0;while(a<S.length-2&&S[a+1]<d)a++;while(b<U.length-2&&U[b+1]>u)b++;const f=(d-S[a])/(S[a+1]-S[a]),g=(u-U[b])/(U[b+1]-U[b]),P=[0,1,2].map(j=>mix(mix(G[a][b][j],G[a][b+1][j],g),mix(G[a+1][b][j],G[a+1][b+1][j],g),f));if(abs(u)<15&&d<2.5||h(i,3)>chance(fbm(d*.07+3,u*.07,3)))continue;o.push({d,P,k:mix(lo,hi,h(i,4)**1.5),r:h(i,5),t:h(i,6),l:l[(f>.5?a+1:a)*U.length+(g>.5?b+1:b)]})}return o.sort((a,b)=>a.d-b.d)}
export const half_=x=>half(x);
export function tunnels(path,sun,spec){path.round(true);const q=path.ring,l=[],put=(name,fs,net,span)=>{if(!net.n)return;l.push({name:'loop_'+name,fs,span,...net.pack(half)})},H=[.115,.150,.175],shade=h=>[.13,.175,.205,0].map(x=>x*(1+.02*h));
  // the open air in front of both mouths, from the road's own light
  const back=q.first-60,on=q.out+192,A=bore(path,back,q.mouth,H),B=bore(path,q.into,on,H);A.road(back,0);B.road(q.into,on);
  front(A.T,path,q.mouth,1,shade);if(spec.cape)front(B.T,path,q.into,-1,shade);
  put('lead','fsTun',A.T,[back,q.mouth]);put('leadroad','fsRoad',A.R,[back,0]);put('tail','fsTun',B.T,[q.into,on]);put('tailroad','fsRoad',B.R,[q.into,on]);if(spec.cape){const c=cape(path,sun);put('cape','fsTerr',c,[q.into-10,on]);l.cape=c}path.round(false);return l}
// things that stand on that land, in the way of the tunnel: they get the size nothing. f: seven numbers each, place and size first
export function clear(path,f){path.round(true);const q=path.ring,C=[];for(let s=q.first-60;s<q.mouth-2;s+=4)C.push(path.at(s));for(let s=q.into+12;s<q.out+192;s+=4)C.push(path.at(s));path.round(false);for(let i=0;i<f.length;i+=7)for(const p of C){const x=f[i]-p.x,y=f[i+1]-p.y;if(abs(x)<9&&abs(y)<9&&hypot(x,y)<8.5&&f[i+2]-p.z>-6&&f[i+2]-p.z<TOP_+1){f[i+3]=0;break}}return f}
// triangles of far land that would show inside the tunnel: their numbers
// holing: the same in small steps, for whoever has to let the picture go first now and then
export const holes=(...a)=>{const g=holing(...a);for(;;){const{done,value}=g.next();if(done)return value}};
export function*holing(path,V,off,I){path.round(true);const q=path.ring,C=[];for(let s=q.first-60;s<q.mouth;s+=3)C.push(path.at(s));for(let s=q.into;s<q.out+192;s+=3)C.push(path.at(s));path.round(false);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of C){x0=min(x0,p.x);x1=max(x1,p.x);y0=min(y0,p.y);y1=max(y1,p.y)}const out=new Set();
  let did=0;for(let t=0;t<I.length;t+=3){if(++did%64===0)yield;const a=off+I[t]*12,b=off+I[t+1]*12,c=off+I[t+2]*12;if(min(V[a],V[b],V[c])>x1+8||max(V[a],V[b],V[c])<x0-8||min(V[a+1],V[b+1],V[c+1])>y1+8||max(V[a+1],V[b+1],V[c+1])<y0-8)continue;const X=(V[a]+V[b]+V[c])/3,Y=(V[a+1]+V[b+1]+V[c+1])/3,R=max(hypot(V[a]-X,V[a+1]-Y),hypot(V[b]-X,V[b+1]-Y),hypot(V[c]-X,V[c+1]-Y)),n=min(24,Math.ceil(R/1.5)+2);
    for(const p of C){if(hypot(p.x-X,p.y-Y)>R+8)continue;const S=sin(p.h),K=cos(p.h);let hit=false;for(let i=0;i<=n&&!hit;i++)for(let j=0;j<=n-i;j++){const g=i/n,h=j/n,w=1-g-h,x=V[a]*w+V[b]*g+V[c]*h-p.x,y=V[a+1]*w+V[b+1]*g+V[c+1]*h-p.y,z=V[a+2]*w+V[b+2]*g+V[c+2]*h-p.z;if(abs(x*S+y*K)<1.6&&abs(x*K-y*S)<BORE+.3&&z>-.8&&z<TOP_+.3){hit=true;break}}if(hit){out.add(t/3);break}}}
  return out}
