// Builds the added road of a run and lays the whole of it out in pieces that can be loaded one by one.   node build/world.mjs coast [quick]
// Everything the game came with stays as it is baked, only cut up and counted from the new start. In front of it comes the new road: ground strips, asphalt, plants and stones (taken over from places of the old road that are alike), the land round it, and the light on all of it (build/tracer).
import fs from 'fs';import {land} from './land.mjs';import * as W from '../world.js';
import {decode,source,scene,trace,skyOf,h2f,f2h,e9,toE9,pack} from './lib.mjs';
const {sin,cos,sqrt,hypot,floor,ceil,round,min,max,abs,PI,atan2}=Math,{clamp,mix,sst,fbm,crown,place,RHW}=W;
const name=process.argv[2]||'coast',QUICK=process.argv.includes('quick'),dir=name==='coast'?'assets':'assets-canyon',T0=Date.now(),say=(...a)=>console.log(((Date.now()-T0)/1e3).toFixed(1).padStart(6),...a);
export const PLEN=240;
const L=await land(name),{path,J,B,N,run}=L,DS=.6,rocky=!!J.mesh.rockR,m_=(s,o)=>run.shape.side(s,...(name==='coast'?[]:[o]))*(name==='coast'?o:1);say('land',L.info);
// ---------- where the road is nearest
const CELL=16,H=new Map(),key=(i,j)=>i*65536+j;for(let s=0;s<path.len;s+=1){const p=path.at(s),k=key(floor(p.x/CELL),floor(p.y/CELL));(H.get(k)||H.set(k,[]).get(k)).push([p.x,p.y,s])}
const near=(x,y,R=130)=>{const a=floor(x/CELL),b=floor(y/CELL);let d=R,s=-1;for(let r=0;r<=ceil(R/CELL);r++){if((r-1)*CELL>d)break;for(let i=-r;i<=r;i++)for(let j=abs(i)===r?-r:-r;j<=r;j+=abs(i)===r?1:max(1,2*r)){const l=H.get(key(a+i,b+j));if(l)for(const q of l){const e=hypot(q[0]-x,q[1]-y);if(e<d){d=e;s=q[2]}}}}return{d,s}};
// ---------- the lie of the land, smoothed over its cells
const spline=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6],ground=(x,y)=>{const X=clamp((x-L.x0)/L.C,1,L.gx-2.001),Y=clamp((y-L.y0)/L.C,1,L.gy-2.001),i=floor(X),j=floor(Y),a=spline(X-i),b=spline(Y-j);let h=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++)h+=a[p]*b[q]*L.F[min(L.gy-1,j-1+q)*L.gx+min(L.gx-1,i-1+p)];return h};
const rough=(x,y)=>1.5*fbm(x*.055+7,y*.055,4)+.5*fbm(x*.21,y*.21+3,3);
// ---------- how far the ground beside the road reaches before it would run into another leg, or into itself inside a bend
const rows=round(N/DS)+1,old={R:J.mesh.terrR,L:J.mesh.terrL},colsOf={};for(const k of['R','L']){const m=old[k],V=new Float32Array(B,m.off,m.n*12);colsOf[k]=Array.from({length:m.grid.cols},(_,c)=>abs(V[c*12+7]))}
const reach={};for(const[k,o]of[['R',1],['L',-1]]){const U=colsOf[k],top=U.at(-1),a=new Float32Array(ceil(N/3)+2);for(let i=0;i<a.length;i++){const s=min(i*3,N),p=path.at(s);let u=5;for(;u<top;u+=1.5){const x=p.x+cos(p.h)*o*u,y=p.y-sin(p.h)*o*u,n=near(x,y,u+2);if(n.d<u*.975-.4)break}a[i]=max(6.5,min(top,u-(u<top?2.5:0)))}
  const b=a.map((_,i)=>{let v=1e9;for(let j=max(0,i-3);j<=min(a.length-1,i+3);j++)v=min(v,a[j]);return v});reach[k]=s=>{const f=clamp(s/3,0,a.length-1.001);let v=0,w=0;for(let j=-3;j<=3;j++){const q=clamp(f+j,0,a.length-1.001),i=floor(q);v+=mix(b[i],b[i+1],q-i);w++}return v/w}}
// the height beside the road, and the point there
const over=(s,o,u,lim)=>{const p=path.at(s),x=p.x+cos(p.h)*o*u,y=p.y-sin(p.h)*o*u,w=u<8?0:sst(min(lim*.6,28),min(lim,46),u);let z=p.z+W.profile(s,o*u);if(w>0)z=mix(z,ground(x,y)+rough(x,y)*sst(20,46,u),w);return[x,y,z]};
// ---------- the strips
const strip=(k,o)=>{const m=old[k],C=m.grid.cols,U=colsOf[k],V=new Float32Array(rows*C*12),O=new Float32Array(B,m.off,C*12*24),top=U.at(-1);
  // what the first row of the old road has that this one would not: taken along and lost over the last metres
  const last=[];for(let c=0;c<C;c++)last.push(over(N,o,U[c],top));
  for(let r=0;r<rows;r++){const s=min(N,r*DS),lim=mix(reach[k](s),top,sst(N-40,N-6,s)),w=sst(N-26,N,s),q=(lim-U[0])/(top-U[0]);let way=0;for(let c=0;c<C;c++){const t=c/(C-1),u=c<6?mix(U[c],min(U[c],lim*U[c]/top*4),0):mix(U[c],U[0]+(U[c]-U[0])*q,sst(4,20,c)),v=min(u,lim),P=over(s,o,v,lim),i=(r*C+c)*12;if(c===C-1&&w<1)P[2]-=1.6*(1-w);
      if(w>0)for(let j=0;j<3;j++)P[j]+=(O[c*12+j]-last[c][j])*w;V.set(P,i);if(c)way+=hypot(P[0]-V[i-12],P[1]-V[i-11],P[2]-V[i-10]);const h=m_(s,o);
      V[i+6]=s;V[i+7]=rocky?o*v:v*(h>=0?1:-1);V[i+8]=way;V[i+9]=rocky?sst(-.15,.15,h):1}}
  const nz=V;for(let r=0;r<rows;r++)for(let c=0;c<C;c++){const a=(max(0,r-1)*C+c)*12,b=(min(rows-1,r+1)*C+c)*12,d=(r*C+max(0,c-1))*12,e=(r*C+min(C-1,c+1))*12;let n=W.nrm(W.cross([0,1,2].map(j=>nz[b+j]-nz[a+j]),[0,1,2].map(j=>nz[e+j]-nz[d+j])));if(n[2]<0)n=n.map(x=>-x);V.set(n,(r*C+c)*12+3)}
  for(let c=0;c<C;c++)V.set(O.subarray(c*12,c*12+6),((rows-1)*C+c)*12);return{V,C,rows,ds:DS,flip:o<0?1:0,o}};
const S={terrR:strip('R',1),terrL:strip('L',-1)};say('strips',rows,'rows');
{const LN=[-4.1,-RHW,-2.475,-1.2375,0,1.2375,2.475,RHW,4.1],R=round(N/.5)+1,V=new Float32Array(R*9*12);for(let r=0;r<R;r++){const s=r*.5,p=path.at(s),g=(path.at(max(0,s-.5)).z-path.at(min(path.len-1,s+.5)).z)/(min(path.len-1,s+.5)-max(0,s-.5)),k=1/hypot(1,g);LN.forEach((u,c)=>{V.set([p.x+cos(p.h)*u,p.y-sin(p.h)*u,p.z+crown(u),sin(p.h)*g*k,cos(p.h)*g*k,k,s,u,sin(p.h),cos(p.h)],(r*9+c)*12)})}S.road={V,C:9,rows:R,ds:.5,flip:0}}
if(rocky){const{walls}=await import('./rock.mjs');Object.assign(S,walls({path,N,run,J,B,W}))}
// ---------- the land round it: squares that grow with the distance, down to the old land where that had been drawn
const far=(()=>{const{x0,y0,C,gx,gy,F,fix,seen}=L,m=J.mesh.far,OV=L.V,OI=L.I,at=(x,y)=>{const i=round((x-x0)/C),j=round((y-y0)/C);return i<0||j<0||i>=gx||j>=gy?-1:j*gx+i},P=[];for(let s=0;s<path.len;s+=15){const p=path.at(s);P.push([p.x,p.y,s])}
  const dist=(x,y,a=0,b=1e9)=>{let d=1e9;for(const p of P)if(p[2]>=a&&p[2]<b)d=min(d,hypot(p[0]-x,p[1]-y));return d};
  // which cells are drawn anew
  const mine=new Uint8Array(gx*gy);for(let k=0;k<mine.length;k++)if(!(fix[k]&&seen[k]))mine[k]=1;for(let j=0;j<gy;j+=1)for(let i=0;i<gx;i+=1){const k=j*gx+i;if(mine[k]&&L.D[k]<150&&L.S[k]>=N&&dist(x0+i*C,y0+j*C,0,N)>60)mine[k]=0}
  const leaves=[],root=64/C;const cut=(i,j,n)=>{let any=0;for(let b=max(0,j-1);b<=min(gy-1,j+n+1)&&!any;b++)for(let a=max(0,i-1);a<=min(gx-1,i+n+1);a++)if(mine[b*gx+a]){any=1;break}if(!any)return;const x=x0+(i+n/2)*C,y=y0+(j+n/2)*C,d=dist(x,y)-n*C*.7,want=d<150?1:d<480?2:d<1000?4:8;if(n>want){const h=n/2;cut(i,j,h);cut(i+h,j,h);cut(i,j+h,h);cut(i+h,j+h,h)}else leaves.push([i,j,n])};for(let j=0;j+root<gy;j+=root)for(let i=0;i+root<gx;i+=root)cut(i,j,root);
  // every corner of a square, and the middle of each: a fan round it that takes in the corners of smaller neighbours
  const id=new Map(),V=[],I=[],h=(i,j)=>{i=clamp(i,0,gx-1);j=clamp(j,0,gy-1);const a=floor(i),b=floor(j),c=min(gx-1,a+1),d=min(gy-1,b+1);return mix(mix(F[b*gx+a],F[b*gx+c],i-a),mix(F[d*gx+a],F[d*gx+c],i-a),j-b)};
  const cor=new Set(),K=(i,j)=>(j*2)*8192+i*2;for(const[i,j,n]of leaves)for(const[a,b]of[[0,0],[n,0],[0,n],[n,n]])cor.add(K(i+a,j+b));
  const pt=(i,j,n)=>{const k=K(i,j);if(id.has(k))return id.get(k);const x=x0+i*C,y=y0+j*C,e=max(1,n/2);let z=h(i,j);const q=dist(x,y)<150?near(x,y):{d:1e9,s:-1};let low=0;if(q.s>=0&&q.s<N){const p=path.at(q.s),o=(x-p.x)*cos(p.h)-(y-p.y)*sin(p.h)>0?'R':'L',l=reach[o](q.s);if(q.d<l-5){low=1;z=1e9;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)z=min(z,h(i+a*.7,j+b*.7));z-=.8}}
      const g=[(h(i+e,j)-h(i-e,j))/(2*e*C),(h(i,j+e)-h(i,j-e))/(2*e*C)],l=1/hypot(1,...g),sl=hypot(...g),grow=clamp(.27+.85*fbm(x*.006+11,y*.006,5)-.05*sl,0,1),v=V.length/12;V.push(x,y,z,-g[0]*l,-g[1]*l,l,z+150,grow,5,sst(.62,1.25,sl),low,0);id.set(k,v);return v};
  for(const[i,j,n]of leaves){const E=[];for(const[a,b,dx,dy]of[[0,0,1,0],[n,0,0,1],[n,n,-1,0],[0,n,0,-1]])for(let t=0;t<n;t++){const p=i+a+dx*t,q=j+b+dy*t;if(cor.has(K(p,q)))E.push(pt(p,q,n))}const c=pt(i+n/2,j+n/2,n);for(let e=0;e<E.length;e++)I.push(c,E[e],E[(e+1)%E.length])}
  // old land inside what is drawn anew goes
  // ... and so does every piece of it that reaches over the new road, wherever its corners are
  const across=(a,b,c)=>{const P=[a,b,c].map(q=>[OV[q*12],OV[q*12+1]]),big=hypot(P[0][0]-P[1][0],P[0][1]-P[1][1])+hypot(P[2][0]-P[1][0],P[2][1]-P[1][1]),m=Math.min(8,ceil(big/14)+1);if(dist(P[0][0],P[0][1],0,N)>big+90)return false;for(let i=0;i<=m;i++)for(let j=0;i+j<=m;j++){const u=i/m,v=j/m,x=P[0][0]*(1-u-v)+P[1][0]*u+P[2][0]*v,y=P[0][1]*(1-u-v)+P[1][1]*u+P[2][1]*v,q=near(x,y,60);if(q.s>=0&&q.s<N-.5&&(q.s>2||q.d<30))return true}return false};
  const keep=[];let gone=0,hid=0;for(let t=0;t<OI.length;t+=3){if(across(OI[t],OI[t+1],OI[t+2])){gone++;continue}let n=0;for(let e=0;e<3;e++){const o=OI[t+e]*12,k=at(OV[o],OV[o+1]);if(k>=0&&mine[k]&&seen[k])n++}if(n===3){gone++;continue}keep.push(OI[t],OI[t+1],OI[t+2]);if(t<L.HI)hid=keep.length}
  say('land:',leaves.length,'squares,',V.length/12,'points,',I.length/3,'triangles; old ones gone',gone,'of',OI.length/3);const lid=[];for(let t=0;t<(m.lid||[]).length;t+=3){const q=m.lid.slice(t,t+3);if(!across(...q)&&!q.some(v=>{const k=at(OV[v*12],OV[v*12+1]);return k>=0&&mine[k]||OV[v*12+1]<200}))lid.push(...q)}say('hidden land',hid/3,'lids',lid.length/3,'of',(m.lid||[]).length/3);return{V:new Float32Array(V),I,OV,lid,hid,OI:keep,at,mine,dist}})();
// ---------- all of it as triangles for the tracer
const AL={ground:[.30,.21,.13],road:[.13,.125,.12],rock:[.34,.23,.14]},tris=[];{const put=(V,I,al)=>{const T=new Float32Array(I.length*4);let n=0;for(let t=0;t<I.length;t+=3){for(let e=0;e<3;e++){const o=I[t+e]*12;T[n++]=V[o];T[n++]=V[o+1];T[n++]=V[o+2]}T[n++]=al[0];T[n++]=al[1];T[n++]=al[2]}tris.push(T);return T.length/12};
  const grid=({V,C,rows,mask},a=1,b=1)=>{const I=[],R=[],Q=[];for(let r=0;r<rows;r+=a)R.push(r);if(R.at(-1)!==rows-1)R.push(rows-1);for(let c=0;c<C;c+=b)Q.push(c);if(Q.at(-1)!==C-1)Q.push(C-1);for(let i=1;i<R.length;i++)for(let j=1;j<Q.length;j++){const w=R[i-1]*C+Q[j-1],x=R[i-1]*C+Q[j],y=R[i]*C+Q[j-1],z=R[i]*C+Q[j];I.push(w,x,z,w,z,y)}return I};
  far.first=put(far.V,far.I,AL.ground);far.second=put(far.OV,far.OI,AL.ground);
  for(const[k,q]of Object.entries(S))put(q.V,grid(q),k==='road'?AL.road:/rock/.test(k)?AL.rock:AL.ground);
  for(const[k,m]of Object.entries(J.mesh)){if(!m.grid&&!/tunnel|stacks/.test(k))continue;const V=new Float32Array(B,m.off,m.n*12);put(V,m.grid?grid({V,C:m.grid.cols,rows:m.grid.rows}):new Uint32Array(B,m.ioff,m.ni),k==='road'?AL.road:/rock/.test(k)?AL.rock:AL.ground)}}
const all=new Float32Array(tris.reduce((a,t)=>a+t.length,0));{let o=0;for(const t of tris){all.set(t,o);o+=t.length}}tris.length=0;const sc=scene('world-'+name,{tri:all,...skyOf(J,B),sun:J.sun,sunE:J.sunE});say('scene',all.length/12,'triangles');
const GAIN=name==='coast'?[.92,1.085,1.035]:[1,1,1],lit=(q,rays=QUICK?36:144)=>{const R=trace(sc,0,q.length/6,q,rays,3);for(let i=0;i<R.length;i+=4)for(let j=0;j<3;j++)R[i+j]*=GAIN[j];return R};
// ---------- light on strips and road: traced at every third row, laid over the rest
for(const[k,q]of Object.entries(S)){const{V,C,rows}=q,a=k==='road'?6:3,b=k==='road'?1:2,R=[],Q=[];for(let r=0;r<rows;r+=a)R.push(r);if(R.at(-1)!==rows-1)R.push(rows-1);for(let c=0;c<C;c+=b)Q.push(c);if(Q.at(-1)!==C-1)Q.push(C-1);
  const p=new Float32Array(R.length*Q.length*6);let n=0;for(const r of R)for(const c of Q){const i=(r*C+c)*12;for(let e=0;e<6;e++)p[n++]=V[i+e];if(c===C-1&&k!=='road')p[n-4]+=1.7;p[n-4]+=.05}const l=lit(p),o=q.l=new Float32Array(rows*C*4);
  for(let r=0;r<rows;r++){const i=min(R.length-2,floor(r/a)),f=(r-R[i])/(R[i+1]-R[i]);for(let c=0;c<C;c++){const j=min(Q.length-2,floor(c/b)),g=(c-Q[j])/(Q[j+1]-Q[j]),w=Q.length;for(let e=0;e<4;e++)o[(r*C+c)*4+e]=mix(mix(l[(i*w+j)*4+e],l[(i*w+j+1)*4+e],g),mix(l[((i+1)*w+j)*4+e],l[((i+1)*w+j+1)*4+e],g),f)}}
  // the last metres go over to the light of the old road's first row
  const m=J.mesh[k],D=new Uint16Array(B,m.off,C*24),z=(rows-1)*C;for(let c=0;c<C;c++){const d=[0,1,2,3].map(e=>h2f(D[c*24+20+e])-o[(z+c)*4+e]);for(let r=max(0,rows-1-round(24/q.ds));r<rows;r++){const w=sst(N-24,N,r*q.ds);for(let e=0;e<4;e++)o[(r*C+c)*4+e]=max(0,o[(r*C+c)*4+e]+d[e]*w)}}say('light',k)}
const finish=({V,l})=>{const U=new Uint16Array(V.buffer,V.byteOffset,V.length*2);for(let i=0;i<V.length/12;i++)for(let e=0;e<4;e++)U[i*24+20+e]=f2h(l[i*4+e]);return V};
// ---------- the land: light, and what nobody sees goes
{const n=far.V.length/12,q=new Float32Array(n*6);for(let i=0;i<n;i++){q.set(far.V.subarray(i*12,i*12+6),i*6);q[i*6+2]+=.6+(far.V[i*12+10]?1.2:0)}const l=far.l=lit(q,QUICK?25:100);
  // points under other ground are black, but the triangles that reach up from them can be seen: they take the light of their neighbours
  const dark=i=>l[i*4]+l[i*4+1]+l[i*4+2]<.03;for(let pass=0;pass<40;pass++){const a=new Float32Array(n*5);let left=0;for(let t=0;t<far.I.length;t+=3)for(let e=0;e<3;e++){const i=far.I[t+e];if(!dark(i))continue;left++;for(const j of[far.I[t+(e+1)%3],far.I[t+(e+2)%3]])if(!dark(j)){for(let c=0;c<4;c++)a[i*5+c]+=l[j*4+c];a[i*5+4]++}}for(let i=0;i<n;i++)if(a[i*5+4])for(let c=0;c<4;c++)l[i*4+c]=a[i*5+c]/a[i*5+4];if(!left)break}
  const E=[];for(let s=0;s<path.len;s+=20){const p=path.at(s);E.push(p.x,p.y,p.z+2.6)}const seen=trace(sc,3,E.length/3,new Float32Array(E),(far.I.length+far.hid)/3),I=[];let lo=0;for(let t=0;t<far.I.length;t+=3){const o=far.I[t]*12,d=far.dist(far.V[o],far.V[o+1],0,N);if(seen[t/3]||d<260)I.push(far.I[t],far.I[t+1],far.I[t+2]);else lo++}say('land unseen',lo,'of',far.I.length/3);const n0=far.I.length/3,O=far.OI.filter((_,i)=>i>=far.hid||seen[n0+(i-i%3)/3]);say('hidden land seen now',(O.length-far.OI.length+far.hid)/3);far.OI=O;far.I=I;far.seen=seen}
// ---------- plants, stones and rocks: from places of the old road where the slope is like the one here
const {copies,signs,trees}=await import('./scatter.mjs');const surface=(s,u,o)=>{const k=o>0?'R':'L',lim=reach[k](s);return u<=lim?over(s,o,u,lim)[2]:null};
const G={L,W,J,B,N,path,run,S,near,surface,ground,rough,reach,lit,m_,name,far,say,colsOf,DS,h2f,f2h,rocky,PLEN};
const inst=copies(G);signs(G,inst);const wood=trees(G);
// ---------- light for whatever moves, and what it mirrors
const PR=JSON.parse(fs.readFileSync(source(dir)+'/probes.json')),probes=(()=>{const n=round(N/PR.ds),q=[];for(let i=0;i<n;i++)for(const h of PR.h)for(const u of PR.u){const g=place(path,i*PR.ds,u,crown(u)+h);q.push(...g)}const R=trace(sc,1,q.length/3,new Float32Array(q),QUICK?36:144,3),o=new Uint32Array(R.length/3+0);for(let i=0;i<o.length;i++)o[i]=toE9([0,1,2].map(j=>R[i*3+j]*GAIN[j]));
  const was=new Uint32Array(Uint8Array.from(atob(PR.light),c=>c.charCodeAt(0)).buffer),a=new Uint32Array(o.length+was.length);a.set(o);a.set(was,o.length);return{...PR,n:n+PR.n,light:Buffer.from(a.buffer).toString('base64')}})();say('probes',probes.n);
const env=(()=>{const n=round(N/20),q=[];for(let i=0;i<n;i++)q.push(...place(path,i*20,0,1.1));const R=trace(sc,2,n,new Float32Array(q),QUICK?64:256,2),w=64,h=32,o=new Uint32Array(n*w*h*6),dirs=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=((y+.5)/h-.5)*PI,a=(x+.5)/w*2*PI;dirs.push([sin(a)*cos(e),cos(a)*cos(e),sin(e),cos(e)])}
  // the blurred versions: weights once for each row and step, turned round for every place
  const wt=[];for(let l=0;l<6;l++){wt[l]=[];if(l===1)continue;const r=(l-1)/4,al=max(.02,r*r);for(let y=0;y<h;y++){const d=dirs[y*w],k=[];let t=0;for(let i=0;i<w*h;i++){const e=dirs[i],c=d[0]*e[0]+d[1]*e[1]+d[2]*e[2];if(c<=0)continue;let v;if(!l)v=c*e[3];else{const hh=sqrt((1+c)/2),g=al*al/(hh*hh*(al*al-1)+1)**2;v=c*g*e[3]}if(v>1e-4){k.push(i,v);t+=v}}let m=0;for(let i=1;i<k.length;i+=2)m=max(m,k[i]);const f=[];let s=0;for(let i=0;i<k.length;i+=2)if(k[i+1]>m*.002){f.push(k[i],k[i+1]);s+=k[i+1]}for(let i=1;i<f.length;i+=2)f[i]/=s;wt[l][y]=f}}
  for(let i=0;i<n;i++){const P=R.subarray(i*w*h*3,(i+1)*w*h*3);for(let l=0;l<6;l++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){let c=[0,0,0];if(l===1)c=[0,1,2].map(j=>P[(y*w+x)*3+j]);else{const f=wt[l][y];for(let e=0;e<f.length;e+=2){const q=f[e],yy=q>>6,xx=(q&63)+x&63,p=(yy*w+xx)*3,v=f[e+1];c[0]+=P[p]*v;c[1]+=P[p+1]*v;c[2]+=P[p+2]*v}}o[((i*6+l)*h+y)*w+x]=toE9(c.map((v,j)=>v*GAIN[j]))}}return{data:o,n}})();say('surroundings',env.n);
// ---------- written out
const {write}=await import('./write.mjs');write({...G,inst,wood,probes,env,finish,dir,rows,DS});say('done');
