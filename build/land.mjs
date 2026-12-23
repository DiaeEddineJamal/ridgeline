// The lie of the land round a longer road: the old land where it was drawn, the hidden land where it was not, and the mountain drawn up to the new road.
//   const L=await land('coast');  L.at(x,y): height. L.near(x,y): the nearest place on the road {s,u,d}
import {decode,source} from './lib.mjs';import fs from 'fs';import * as W from '../world.js';
const {sqrt,hypot,floor,round,min,max,abs,atan2,PI,exp}=Math,{clamp,mix,sst,fbm}=W;
export async function land(name){const R=(await import(`../run-${name}.js`)),run=R.default,N=R.N,dir=name==='coast'?'assets':'assets-canyon';W.use(run);const path=new W.Path(),J=JSON.parse(fs.readFileSync(source(dir)+'/world.json')),B=decode(dir,'world'),{LAND,lee}=await import('../'+run.HIDDEN);
  // ---------- the old land: the triangles that were drawn, and the hidden part, which is kept as rings and spokes
  // both together are the old land. HI: the triangles of the hidden part
  const m=J.mesh.far,{V,I,HI}=(()=>{const V0=new Float32Array(B,m.off,m.n*12),I0=new Uint32Array(B,m.ioff,m.ni),h=lee(),V=new Float32Array(V0.length+h.V.length),HI=h.I.map(i=>i+m.n),I=new Uint32Array(I0.length+HI.length);V.set(V0);V.set(h.V,V0.length);I.set(HI);I.set(I0,HI.length);return{V,I,HI:HI.length}})(),[cx,cy]=LAND.c;
  const u8=Uint8Array.from(atob(LAND.data),c=>c.charCodeAt(0)),o=Math.ceil(LAND.ni*LAND.nj/8),hid=new Float32Array(LAND.ni*LAND.nj).fill(NaN),need=new Uint8Array(LAND.ni*LAND.nj);for(let k=0;k<LAND.ni*LAND.nj;k++)if(u8[k>>3]>>(k&7)&1)for(const d of[0,1,LAND.ni,LAND.ni+1])need[k+d]=1;{let c=0;for(let k=0;k<need.length;k++)if(need[k]){hid[k]=(u8[o+c]|u8[o+LAND.n+c]<<8)/16-2300;c++}}
  // ---------- a grid over the country of the road
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<path.n;i+=4){x0=min(x0,path.X[i]);x1=max(x1,path.X[i]);y0=min(y0,path.Y[i]);y1=max(y1,path.Y[i])}const C=8,pad=1250;x0=floor((x0-pad)/C)*C;y0=floor((y0-pad)/C)*C;const gx=Math.ceil((x1+pad-x0)/C),gy=Math.ceil((y1+pad-y0)/C),G=gx*gy;
  const known=new Float32Array(G),wt=new Float32Array(G),put=(x,y,h)=>{const i=round((x-x0)/C),j=round((y-y0)/C);if(i>=0&&j>=0&&i<gx&&j<gy){known[j*gx+i]+=h;wt[j*gx+i]++}};
  for(let t=0;t<I.length;t+=3){const p=[0,1,2].map(e=>{const o=I[t+e]*12;return[(V[o]-x0)/C,(V[o+1]-y0)/C,V[o+2]]}),[A,E,K]=p,det=(E[0]-A[0])*(K[1]-A[1])-(E[1]-A[1])*(K[0]-A[0]);if(abs(det)<1e-9)continue;
    for(let j=max(0,Math.ceil(min(A[1],E[1],K[1])));j<=min(gy-1,max(A[1],E[1],K[1]));j++)for(let i=max(0,Math.ceil(min(A[0],E[0],K[0])));i<=min(gx-1,max(A[0],E[0],K[0]));i++){const u=((i-A[0])*(K[1]-A[1])-(j-A[1])*(K[0]-A[0]))/det,v=((E[0]-A[0])*(j-A[1])-(E[1]-A[1])*(i-A[0]))/det;if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001){known[j*gx+i]+=A[2]+(E[2]-A[2])*u+(K[2]-A[2])*v;wt[j*gx+i]++}}}const seen=wt.slice();
  for(let j=0;j<LAND.nj;j++)for(let i=0;i<LAND.ni;i++){const h=hid[j*LAND.ni+i];if(isNaN(h))continue;const a=(LAND.a[0]+LAND.a[1]*i)*PI/180,r=LAND.r[0]*LAND.r[1]**j;const x=cx+Math.sin(a)*r,y=cy+Math.cos(a)*r,p=round((x-x0)/C),l=round((y-y0)/C);if(p>=0&&l>=0&&p<gx&&l<gy&&!wt[l*gx+p])put(x,y,h)}
  // the nearest place on the road for every cell
  const S=new Float32Array(G).fill(-1),D=new Float32Array(G).fill(1e9);for(let s=0;s<path.len;s+=2){const p=path.at(s),a=round((p.x-x0)/C),b=round((p.y-y0)/C),r=Math.ceil(170/C);for(let j=max(0,b-r);j<=min(gy-1,b+r);j++)for(let i=max(0,a-r);i<=min(gx-1,a+r);i++){const d=hypot(x0+i*C-p.x,y0+j*C-p.y);if(d<D[j*gx+i]){D[j*gx+i]=d;S[j*gx+i]=s}}}
  // which cells are given: old land by the old road, and the ground close to the new one, in the shape profile() has
  const F=new Float32Array(G),fix=new Uint8Array(G),pull=new Float32Array(G),base=new Float32Array(G);const sea=run.SHORE;
  const oldNear=(x,y)=>{let d=1e9;for(let s=N;s<path.len;s+=40){const p=path.at(s);d=min(d,hypot(p.x-x,p.y-y))}return d};
  const wild=run.WILD?(x,y)=>run.WILD(x,y,oldNear(x,y)):()=>0,oldFar=new Uint8Array(G);for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const x=x0+i*C,y=y0+j*C;oldFar[j*gx+i]=wild(x,y)?1:0}
  for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const k=j*gx+i,x=x0+i*C,y=y0+j*C;if(wt[k])base[k]=known[k]/wt[k];else base[k]=NaN}

  // holes are filled from coarser and coarser grids
  const fill=(a,w,h)=>{let left=0;for(const v of a)if(isNaN(v))left++;if(!left||w<3||h<3)return a;const W2=Math.ceil(w/2),H2=Math.ceil(h/2),b=new Float32Array(W2*H2);for(let j=0;j<H2;j++)for(let i=0;i<W2;i++){let s=0,n=0;for(const[p,l]of[[0,0],[1,0],[0,1],[1,1]]){const X=i*2+p,Y=j*2+l;if(X<w&&Y<h&&!isNaN(a[Y*w+X])){s+=a[Y*w+X];n++}}b[j*W2+i]=n?s/n:NaN}fill(b,W2,H2);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(isNaN(a[j*w+i])){const X=clamp(i/2-.25,0,W2-1.001),Y=clamp(j/2-.25,0,H2-1.001),p=floor(X),l=floor(Y),u=X-p,v=Y-l;a[j*w+i]=mix(mix(b[l*W2+p],b[l*W2+min(W2-1,p+1)],u),mix(b[min(H2-1,l+1)*W2+p],b[min(H2-1,l+1)*W2+min(W2-1,p+1)],u),v)}return a};
  if(sea)for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const k=j*gx+i;if(isNaN(base[k])){const h=sea(x0+i*C,y0+j*C,fbm);if(h!==null)base[k]=h}}
  fill(base,gx,gy);
  // the country of the new road: drawn from the way the road takes on the whole, not from what lies round it
  if(run.RANGE){const T=[];{const w=260;for(let s=0;s<=N;s+=20){let x=0,y=0,z=0,n=0;for(let q=max(0,s-w);q<=min(path.len,s+w);q+=20){const p=path.at(q);x+=p.x;y+=p.y;z+=p.z;n++}T.push([x/n,y/n,z/n,s])}const p=path.at(0);T.unshift([p.x-20,p.y-60,p.z+20,-60],[p.x,p.y,p.z,0])}
    for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const k=j*gx+i,x=x0+i*C,y=y0+j*C;if(seen[k]&&!oldFar[k])continue;const h=run.RANGE(x,y,T,base[k],fbm,oldFar[k]?oldNear(x,y):1e9,path.at(0).h);if(h!==null)base[k]=h}}
  {const t=new Float32Array(G);for(let n=0;n<24;n++){t.set(base);for(let j=1;j<gy-1;j++)for(let i=1;i<gx-1;i++){const k=j*gx+i;if(!seen[k]||oldFar[k])base[k]=(t[k]*2+t[k-1]+t[k+1]+t[k-gx]+t[k+gx])/6}}}
  for(let k=0;k<G;k++){const i=k%gx,j=(k-i)/gx,x=x0+i*C,y=y0+j*C,s=S[k];F[k]=base[k];if(s>=0&&s<N-2&&D[k]<46){const p=path.at(s),u=(x-p.x)*Math.cos(p.h)-(y-p.y)*Math.sin(p.h),along=(x-p.x)*Math.sin(p.h)+(y-p.y)*Math.cos(p.h);if(abs(along)<6){fix[k]=1;F[k]=p.z+W.profile(s,u)}}else if(seen[k]&&!oldFar[k])fix[k]=1}
  // from there the rest is drawn up or down: the difference to the old land dies away over some hundred metres. coarse to fine, then a last smoothing at full size
  {const d=new Float32Array(G);for(let k=0;k<G;k++)d[k]=fix[k]?F[k]-base[k]:0;const solve=(d,fix,w,h,c)=>{if(w>24&&h>24){const w2=Math.ceil(w/2),h2=Math.ceil(h/2),e=new Float32Array(w2*h2),f=new Uint8Array(w2*h2);for(let j=0;j<h2;j++)for(let i=0;i<w2;i++){let s=0,n=0;for(const[p,l]of[[0,0],[1,0],[0,1],[1,1]]){const X=i*2+p,Y=j*2+l;if(X<w&&Y<h&&fix[Y*w+X]){s+=d[Y*w+X];n++}}if(n){e[j*w2+i]=s/n;f[j*w2+i]=1}}solve(e,f,w2,h2,c*2);for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(!fix[j*w+i])d[j*w+i]=e[(j>>1)*w2+(i>>1)]}
      const k2=(c/260)**2;for(let n=0;n<60;n++)for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const k=j*w+i;if(!fix[k])d[k]+=1.5*((d[k-1]+d[k+1]+d[k-w]+d[k+w])/(4+k2)-d[k])}};solve(d,fix,gx,gy,C);for(let k=0;k<G;k++)if(!fix[k])F[k]=base[k]+d[k]+(D[k]>46?6*fbm((k%gx)*C*.011,floor(k/gx)*C*.011,4)*sst(46,170,D[k])*(seen[k]?0:1):0)}
  const grid=(a,x,y)=>{const X=clamp((x-x0)/C,0,gx-1.001),Y=clamp((y-y0)/C,0,gy-1.001),i=floor(X),j=floor(Y),u=X-i,v=Y-j,k=j*gx+i;return mix(mix(a[k],a[k+1],u),mix(a[k+gx],a[k+gx+1],u),v)};
  return{V,I,HI,name,run,N,path,J,B,F,base,D,S,fix,seen,gx,gy,x0,y0,C,info:`cells of old land ${seen.reduce((a,v)=>a+(v>0),0)}`,at:(x,y)=>grid(F,x,y),dist:(x,y)=>grid(D,x,y)}}
// a picture of it, lit from the north-west so that the shape shows
if(process.argv[1]?.endsWith('land.mjs')){const {execFileSync}=await import('child_process'),t=Date.now(),L=await land(process.argv[2]),{gx,gy,F,C,path,N}=L,im=Buffer.alloc(gx*gy*3);console.log(L.info,`grid ${gx} x ${gy}, ${((Date.now()-t)/1e3).toFixed(1)} s`);
  for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const k=j*gx+i,h=F[k],X=(F[k+(i<gx-1?1:0)]-F[k-(i?1:0)])/C/2,Y=(F[min(F.length-1,k+gx)]-F[max(0,k-gx)])/C/2,l=clamp((.6*X-.6*Y+.8)/sqrt(1+X*X+Y*Y),.1,1.3),t=clamp((h+150)/750,0,1),c=h<-150?[40,80,140]:[mix(90,230,t)*l,mix(120,200,t)*l,mix(70,150,t)*l],o=((gy-1-j)*gx+i)*3;for(let a=0;a<3;a++)im[o+a]=min(255,c[a])}
  let st=0;for(let s=0;s<path.len;s+=2){const p=path.at(s),i=round((p.x-L.x0)/C),j=round((p.y-L.y0)/C),o=((gy-1-j)*gx+i)*3;const c=s<N?[255,255,255]:[255,40,40];for(let a=0;a<3;a++)im[o+a]=c[a]}
  for(let s=0;s<N;s+=5){const p=path.at(s);for(const u of[-30,30])st=max(st,abs(L.at(p.x+Math.cos(p.h)*u,p.y-Math.sin(p.h)*u)-p.z))}console.log('most the ground 30 m aside differs from the road',st.toFixed(0),'m');
  const f=process.argv[3];fs.writeFileSync(f+'.ppm',Buffer.concat([Buffer.from(`P6 ${gx} ${gy} 255\n`),im]));execFileSync('magick',[f+'.ppm','-resize','200%',f]);fs.unlinkSync(f+'.ppm')}
