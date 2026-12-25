// A course in plain grey, to judge how it rides before anybody paints it: the ground, the light and the shapes are made here when it is loaded, and there are no files of its own. only run-peak.js uses it, and neither is part of what is released (tools/dist.mjs, tools/web.mjs)
import {Path,place,crown,cross,nrm,mix,clamp,RHW} from './world.js';
const half=x=>{const f=new Float32Array([x]),v=new Uint32Array(f.buffer)[0],e=(v>>>23&255)-112;return x<=0||e<=0?0:Math.min(e,30)<<10|v>>>13&1023};
const e9=c=>{const m=Math.max(...c,1e-9),e=clamp(Math.floor(Math.log2(m))+16,0,31),k=2**(e-24);return(c.reduce((a,x,i)=>(a|Math.min(511,Math.round(x/k))<<9*i),0)|e<<27)>>>0};
// what main.js otherwise reads from world.json, world.bin and probes.json.   ground: how high the land lies over the line of the path at metre s, u to the side. shade: its grey. rows: at which metres a row of points lies. blocks: boxes {c: middle, b: half its size to the right, ahead and up, h: heading, g: grey}
export function grey({ground,kind,shade,rows,blocks=[],sun,sunE,Es,low=[.30,.30,.31],baked}){
  const path=new Path(),V=[],I=[],put=(P,N,a)=>{V.push(P[0],P[1],P[2],N[0],N[1],N[2],a[0],a[1],a[2],a[3],0,0);return V.length/12-1};
  // across: hung on the road as far as no bend folds it, and beyond that straight out
  const U=[0,1.9,RHW,RHW+.02,5.5,7.5,9,10.5,12,14,18,22,25,27.5,32,40,50],O=[12,35,80,150,300,700,1600],E=U.at(-1),C=[];for(let i=U.length-1;i>0;i--)C.push([-U[i],0]);for(const u of U)C.push([u,0]);for(const o of O){C.push([E,o]);C.unshift([-E,-o])}
  const n=C.length,m=rows.length,P=[];for(const s of rows)for(const[u,x]of C){const q=place(path,s,u,0);P.push([q[0]+x,q[1],q[2]+ground(s,u+x)])}
  for(let r=0;r<m;r++)for(let c=0;c<n;c++){const at=(j,i)=>P[clamp(j,0,m-1)*n+clamp(i,0,n-1)],a=at(r-1,c),b=at(r+1,c),d=at(r,c-1),e=at(r,c+1);let N=nrm(cross([e[0]-d[0],e[1]-d[1],e[2]-d[2]],[b[0]-a[0],b[1]-a[1],b[2]-a[2]]));if(N[2]<0)N=N.map(v=>-v);const u=C[c][0]+C[c][1];put(at(r,c),N,[rows[r],u,...(kind?kind(rows[r],u):[5,shade(rows[r],u)*(N[2]<.75?.55:1)])])}
  for(let r=0;r<m-1;r++)for(let c=0;c<n-1;c++){const a=r*n+c;I.push(a,a+1,a+n+1,a,a+n+1,a+n)}
  for(const{c,b,h=0,g}of blocks){const A=[[Math.cos(h),-Math.sin(h),0],[Math.sin(h),Math.cos(h),0],[0,0,1]];for(let a=0;a<3;a++)for(const o of[1,-1]){const N=A[a].map(v=>v*o),p=(a+1)%3,q=(a+2)%3,v=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>put([0,1,2].map(t=>c[t]+N[t]*b[a]+A[p][t]*b[p]*i+A[q][t]*b[q]*j),N,[i*b[p],j*b[q],kind?9:5,g]));o>0?I.push(v[0],v[1],v[2],v[0],v[2],v[3]):I.push(v[0],v[2],v[1],v[0],v[3],v[2])}}
  const F=new Float32Array(V),H=new Uint16Array(F.buffer),one_=half(1);for(let i=0;i<F.length/12;i++){const up=.5+.5*F[i*12+5];for(let j=0;j<3;j++)H[i*24+20+j]=half(mix(low[j],Es[j],up));H[i*24+23]=one_}
  // the sky, the light that comes from all round, and the light round a rider: the same everywhere
  const X=new Uint32Array(I),ns=Math.ceil(path.len/20)+1,SW=256,SH=128,EW=64,EH=32,sky=new Uint32Array(SW*SH),one=new Uint32Array(EW*EH*6),env=new Uint32Array(EW*EH*6*ns),air=z=>z<0?low:Es.map(v=>v*mix(1.12,.80,Math.sqrt(z)));
  for(let y=0;y<SH;y++){const t=(y+.5)/SH*2-1;sky.fill(e9(air(Math.sin(Math.sign(t)*t*t*Math.PI/2))),y*SW,y*SW+SW)}
  for(let l=0;l<6;l++)for(let y=0;y<EH;y++){const z=Math.sin(((y+.5)/EH-.5)*Math.PI),k=l===1?(z>0?1:0):l===0?.5+.5*z:clamp(.5+z/(.15*l),0,1);one.fill(e9(k===1?air(z):low.map((v,j)=>mix(v,Es[j],k))),(l*EH+y)*EW,(l*EH+y)*EW+EW)}
  for(let i=0;i<ns;i++)env.set(one,i*one.length);
  // a sky that was worked out beforehand, with the light it gives from all round (build/peak): the small picture first, then the six of the light
  if(baked){const b=new Uint32Array(baked.buffer,baked.byteOffset,baked.byteLength/4);sky.set(b.subarray(0,SW*SH));one.set(b.subarray(SW*SH,SW*SH+one.length));for(let i=0;i<ns;i++)env.set(one,i*one.length)}
  const parts=[F,X,sky,env];let at=0;const off=parts.map(a=>{const o=at;at+=a.byteLength;return o}),B=new Uint8Array(at);parts.forEach((a,i)=>B.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),off[i]));
  const six=[0,0,0,0].map(()=>low.map((v,j)=>mix(v,Es[j],.5)*1.02)).concat([Es,low]).map(e9),pr=new Uint32Array(48);for(let i=0;i<8;i++)pr.set(six,i*6);let t='';for(const b of new Uint8Array(pr.buffer))t+=String.fromCharCode(b);
  return{WJ:{sun,sunE,Es,ns,mesh:{far:{off:off[0],n:F.length/12,stride:48,ioff:off[1],ni:X.length}},inst:{},sky:{off:off[2],w:SW,h:SH},env:{off:off[3],w:EW,h:EH,layers:ns*6}},WB:B.buffer,LJ:{ds:Math.ceil(path.len),n:2,u:[-3.6,3.6],h:[.22,1.25],light:btoa(t)}}}
// ---------- one plain surface for land, boxes and ramps, with a line every two metres and a stronger one every twenty, to see speed and height by. under whoever flies lies a dark spot (F.mate[1]: where, how wide, how dark)
export const plain=(l,s)=>{const swap=(a,b)=>{if(s.split(a).length!==2)throw new Error('grey: not in the shaders ('+l+'): '+a);s=s.replace(a,()=>b)};
  // on snow the longboard is gone, and the pucks on his gloves (F.mate[0].x)
  if(l==='rider'){swap('o.p.z*=o.p.w/(o.p.w+bk);return o;}','o.p.z*=o.p.w/(o.p.w+bk);if(F.mate[0].x>.5&&o.id>5u&&o.id<11u){o.p=vec4f(0.,0.,2.,1.);}return o;}');swap('@vertex fn vsS(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{','@vertex fn vsS(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{let id_=u32(rst[i].w+.5);if(F.mate[0].x>.5&&id_>5u&&id_<11u){return vec4f(0.,0.,2.,1.);}');return s}
  if(l!=='world')return s;const a=s.indexOf('@fragment fn fsFar(o:VO)->FO{'),b=s.indexOf('\n// gulls: thirteen',a);if(a<0||b<0)throw new Error('grey: no fsFar');
  s=s.slice(0,a)+`fn rule_(x:f32,e:f32,w:f32)->f32{let f=abs(fract(x-.5)-.5);return 1.-smoothstep(0.,1.,(f-w)/max(e,1e-4));}
fn greyed(o:VO,g:f32)->FO{let L=F.sun.xyz;let E=F.sunE.rgb;let N=normalize(o.n);let P=o.w;let e=fwidth(o.a.xy)*F.cF.w;near_(F.brd.x,.5);
 let l1=max(rule_(o.a.x/2.,e.x/2.,.012),rule_(o.a.y/2.,e.y/2.,.012))*smoothstep(.5,.1,max(e.x,e.y));let l2=max(rule_(o.a.x/20.,e.x/20.,.006),rule_(o.a.y/20.,e.y/20.,.006))*smoothstep(6.,1.,max(e.x,e.y));
 var alb=vec3f(g)*(1.-.13*l1)*(1.-.24*l2);let q=F.mate[1];if(q.w>0.&&N.z>.5){alb*=1.-.62*q.w*smoothstep(1.,.35,distance(P.xy,q.xy)/q.z);}
 let un=under(P,N);let sr=shadowR(P,N,o.p.xy).x*bodS(P)*pressed(un);let sh=shadowW(P,N,noiseT(o.p.xy),6,1.)*carS(P)*looS(P)*sr*sailS(P);
 let am=alb*vec3f(1.06,1.,.90)*mix(.34,.62,.5+.5*N.z)*mix(un,1.,.72*sh)*looAO(P,N);let c=alb/PI*E*sat(dot(N,L))*sh+am;var fo:FO;fo.v=vel(o,1.,shr(am,c));fo.c=vec4f(fog(c,P),1.);return fo;}
@fragment fn fsFar(o:VO)->FO{return greyed(o,o.a.w);}`+s.slice(b);
  swap('@fragment fn fsRamp(o:VO)->FO{','@fragment fn fsRamp(o:VO)->FO{return greyed(o,.34);}\n@fragment fn fsRampOld(o:VO)->FO{');
  swap('c*=exp2((textureSampleLevel(tSkyD','c*=exp2(0.*(textureSampleLevel(tSkyD');return s};
// ---------- the wing and what replaces the wheels. 10 floats a corner: place, normal, grey, grey, 9, grey (painted in fsMisc, shaders.js)
// wing: x right, y ahead, z up, from the point between his shoulders where the lines meet. nineteen cells, every second rib puffed up, and lines as thin tubes
export const wing=({cells=19,span=5.6,chord=1.75,high=4.6,arc=1.9,loop=20,g=.30}={})=>{const V=[],I=[],n=cells*2,rows=[];
  // a profile: nose at 0, tail at 1, first along the top, then back below
  const prof=Array.from({length:loop},(_,k)=>{const a=k/loop*2*Math.PI,c=(1+Math.cos(a))/2,t=.17*2.6*(.2969*Math.sqrt(c)-.126*c-.3516*c*c+.2843*c**3-.1036*c**4);return[c,Math.sin(a)>=0?t:-t*.45]});
  for(let i=0;i<=n;i++){const x=i/n*2-1,A=x*arc/2,R=span/arc,puff=i%2?1.10:1,c=chord*(1-.42*x*x);rows.push(prof.map(([p,z])=>{const h=z*c*puff,r=R+h;return[Math.sin(A)*r,(.30-p)*c+.10,high-R+Math.cos(A)*r]}))}
  const sub=(a,b)=>a.map((x,i)=>x-b[i]),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nr=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},put=(p,N)=>{V.push(...p,...N,g,g,9,g);return V.length/10-1};
  rows.forEach((r,i)=>r.forEach((p,k)=>{const a=rows[Math.max(0,i-1)][k],b=rows[Math.min(n,i+1)][k],c=r[(k+loop-1)%loop],d=r[(k+1)%loop];put(p,nr(cr(sub(d,c),sub(b,a))))}));
  for(let i=0;i<n;i++)for(let k=0;k<loop;k++){const a=i*loop+k,b=i*loop+(k+1)%loop,c=a+loop,d=b+loop;I.push(a,b,c,b,d,c)}
  for(const i of[0,n]){const m=rows[i].reduce((s,p)=>s.map((x,j)=>x+p[j]/loop),[0,0,0]),N=i?[1,0,0]:[-1,0,0],o=put(m,N),b=rows[i].map(p=>put(p,N));for(let k=0;k<loop;k++)i?I.push(o,b[(k+1)%loop],b[k]):I.push(o,b[k],b[(k+1)%loop])}
  const canopy=I.length/3;const line=(a,b,r=.005)=>{const d=nr(sub(b,a)),u=nr(cr(d,[0,1,0])),w=cr(d,u),A=[],B=[];for(let k=0;k<3;k++){const q=k/3*2*Math.PI,N=u.map((x,j)=>x*Math.cos(q)+w[j]*Math.sin(q));A.push(put(a.map((x,j)=>x+N[j]*r),N));B.push(put(b.map((x,j)=>x+N[j]*r),N))}for(let k=0;k<3;k++){const l=(k+1)%3;I.push(A[k],A[l],B[k],A[l],B[l],B[k])}};
  const under=(i,p)=>rows[i].reduce((q,x,k)=>k>loop/2&&Math.abs(prof[k][0]-p)<Math.abs(prof[q][0]-p)?k:q,loop-1);
  for(let i=1;i<n;i+=4)for(const p of[.08,.42]){const o=i<n/2?-1:1;line([o*.20,.02,.02],rows[i][under(i,p)])}
  for(const o of[-1,1])for(const f of[.12,.28,.44])line([o*.32,o<0?.20:.10,.46],rows[Math.round(n/2+o*n*f)][under(0,.97)]);
  return{v:new Float32Array(V),i:new Uint32Array(I),canopy}};
// a short ski under the deck of the board, on two blocks: its sole lies where the wheels touched the road. x to the right, y ahead, z up, from the middle of the deck
export const ski=(g=.16)=>{const V=[],I=[],put=(p,N)=>{V.push(...p,...N,g,g,9,g);return V.length/10-1},box=(c,b)=>{for(let a=0;a<3;a++)for(const o of[1,-1]){const N=[0,0,0];N[a]=o;const p=(a+1)%3,q=(a+2)%3,v=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const x=c.slice();x[a]+=o*b[a];x[p]+=i*b[p];x[q]+=j*b[q];return put(x,N)});o>0?I.push(v[0],v[1],v[2],v[0],v[2],v[3]):I.push(v[0],v[2],v[1],v[0],v[3],v[2])}};
  // the sole, bent up at both ends
  const n=14,L=.60,W=.075,at=i=>{const y=(i/n*2-1)*L,k=Math.max(0,(Math.abs(y)-.42)/(L-.42));return[y,-.118+.085*k*k]};
  for(const[z0,o]of[[0,-1],[.016,1]]){const r=[];for(let i=0;i<=n;i++){const[y,z]=at(i),[a,b]=at(Math.max(0,i-1)),[c,d]=at(Math.min(n,i+1)),l=Math.hypot(c-a,d-b),N=[0,-(d-b)/l*o,(c-a)/l*o];r.push([put([-W,y,z+z0],N),put([W,y,z+z0],N)])}for(let i=0;i<n;i++){const[a,b]=r[i],[c,d]=r[i+1];o>0?I.push(a,b,d,a,d,c):I.push(a,d,b,a,c,d)}}
  for(const o of[-1,1]){const r=[];for(let i=0;i<=n;i++){const[y,z]=at(i);r.push([put([o*W,y,z],[o,0,0]),put([o*W,y,z+.016],[o,0,0])])}for(let i=0;i<n;i++){const[a,b]=r[i],[c,d]=r[i+1];o>0?I.push(a,c,d,a,d,b):I.push(a,d,c,a,b,d)}}
  for(const y of[-.30,.30])box([0,y,-.057],[.04,.055,.045]);return{v:new Float32Array(V),i:new Uint32Array(I)}};
