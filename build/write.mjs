// The finished world as files: world.json and world.bin hold what is there on the whole road, p00, p01 ... each a stretch of it.
import fs from 'fs';import {execFileSync} from 'child_process';import {ROOT,CACHE,encode,strip,loose,many,list} from './lib.mjs';
const {floor,ceil,round,min,max}=Math;
export function write(G){const{J,B,N,S,inst,wood,probes,env,far,finish,dir,run,path,say,PLEN,rocky}=G,packed=JSON.parse(fs.readFileSync(`${ROOT}/${dir}/packed.json`)),A=`${ROOT}/${dir}/`;
  class File{constructor(){this.l=[];this.plan=[];this.n=0}add(a,p){const off=this.n;this.l.push([off,a]);this.n+=ceil(a.byteLength/4)*4;if(p&&a.byteLength)this.plan.push(p(off));return off}get u8(){const o=new Uint8Array(this.n);for(const[q,a]of this.l)o.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),q);return o}}
  // ---------- the stretches
  const strips={};for(const[k,q]of Object.entries(S))strips[k]={...q,V:finish(q)};
  const old=k=>{const m=J.mesh[k],V=new Float32Array(B.slice(m.off,m.off+m.n*48));for(let i=0;i<m.n;i++){V[i*12+6]+=N;if(S[k].way)V[i*12+9]+=S[k].way}return{V,C:m.grid.cols,rows:m.grid.rows,ds:m.grid.ds,flip:m.grid.flip}},olds=Object.fromEntries(Object.keys(S).map(k=>[k,old(k)]));
  const end=N+Math.max(...Object.values(olds).map(q=>(q.rows-1)*q.ds)),pieces=[];let bytes=0,raw=0;
  for(let s0=0,i=0;s0<end-1;i++){const s1=min(s0+PLEN,s0<N?N:end),f=new File(),P={s0,s1,mesh:{},inst:{}};
    for(const k of Object.keys(S)){const q=s0<N?strips[k]:olds[k],b=s0<N?0:N,r0=round((s0-b)/q.ds),r1=min(q.rows-1,round((s1-b)/q.ds));if(r1<=r0)continue;const V=q.V.slice(r0*q.C*12,(r1+1)*q.C*12);P.mesh[k]={off:f.add(V,o=>strip(o,V.length/12,q.C)),n:V.length/12,stride:48,grid:{rows:r1-r0+1,cols:q.C,ds:q.ds,flip:q.flip}}}
    const nb=ceil((s1-s0)/4),last=s1>=end-1;for(const k of new Set([...Object.keys(inst),...Object.keys(J.inst)])){if(J.inst[k]?.all)continue;let D,bins;if(s0<N){const l=(inst[k]||[]).filter(q=>q[0]>=s0&&q[0]<s1).sort((a,b)=>a[0]-b[0]);if(!l.length)continue;const F=new Float32Array(l.length*7),I=new Int32Array(F.buffer);l.forEach((q,j)=>{F.set(q.slice(1,5),j*7);I.set(q.slice(5),j*7+4)});D=F;bins=[];for(let b=0,j=0;b<=nb;b++){while(j<l.length&&l[j][0]<s0+b*4)j++;bins.push(j)}bins[nb]=l.length}
      else{const q=J.inst[k];if(!q)continue;const b0=round((s0-N)/4),at=b=>q.bins[min(q.bins.length-1,b)],a=b0?at(b0):0,z=last?q.n:at(b0+nb);if(z<=a)continue;D=new Float32Array(B.slice(q.off+a*28,q.off+z*28));bins=[];for(let b=0;b<=nb;b++)bins.push(b?at(b0+b)-a:0);if(last)bins[nb]=z-a;
        // whose land has been drawn anew
        const has=Array.from({length:z-a},(_,i)=>!G.lost(k,D,i));if(has.includes(false)){const I=new Int32Array(D.buffer),n=[0];let j=0;for(let i=0;i<z-a;i++){if(has[i]){I.copyWithin(j*7,i*7,i*7+7);j++}n.push(j)}D=D.slice(0,j*7);bins=bins.map(i=>n[i]);if(!j)continue}}
      P.inst[k]={off:f.add(D,o=>many(o,D.length/7)),n:D.length/7,bins}}
    const n='p'+String(i).padStart(2,'0');packed[n]=encode(dir,n,f.u8,f.plan);bytes+=packed[n].bytes;raw+=f.n;P.bytes=packed[n].bytes;delete packed[n].bytes;pieces.push({name:n,...P});s0=s1}
  say('pieces',pieces.length,(raw/1e6).toFixed(1),'MB, packed',(bytes/1e6).toFixed(1));
  // ---------- what belongs to the whole
  const f=new File(),M={},I={},P0=new Map(packed.world.plan.map(p=>[p[0],p])),plan=o=>{const p=P0.get(o);return p&&(q=>[q,...p.slice(1)])};
  for(const[k,m]of Object.entries(J.mesh)){if(m.grid)continue;if(k==='far'){const n0=far.OV.length/12,V=new Float32Array(far.OV.length+far.V.length);V.set(far.OV);for(let i=0;i<far.V.length/12;i++)far.V[i*12+10]=0;V.set(finish({V:far.V,l:far.l}),far.OV.length);const X=new Uint32Array(far.OI.length+far.I.length);X.set(far.OI);for(let i=0;i<far.I.length;i++)X[far.OI.length+i]=far.I[i]+n0;M.far={...m,lid:far.lid,off:f.add(V,o=>loose(o,V.length/12)),n:V.length/12,ioff:f.add(X,o=>list(o,X.length)),ni:X.length};continue}
    const V=new Float32Array(B.slice(m.off,m.off+m.n*m.stride));if(/tunnel|lamps/.test(k))for(let i=0;i<m.n;i++)V[i*12+6]+=N;M[k]={...m,off:f.add(V,plan(m.off)),ioff:f.add(new Uint32Array(B.slice(m.ioff,m.ioff+m.ni*4)),plan(m.ioff))}}
  for(const[k,q]of Object.entries(J.inst)){if(!q.all)continue;if(k==='wires'){I[k]=q;continue}const l=wood[k],D=new Uint32Array(l.length*7);l.forEach((r,i)=>D.set(r,i*7));I[k]={all:q.all,n:l.length,off:f.add(D,o=>many(o,l.length))}}
  const cliff={};for(const[k,q]of Object.entries(J.cliff||{}))cliff[k]={...q,off:f.add(new Uint8Array(B.slice(q.off,q.off+q.n*28)),plan(q.off)),loff:f.add(new Uint8Array(B.slice(q.loff,q.loff+q.llen)),plan(q.loff)),s:q.s.map(x=>x+N)};
  const{w,h}=J.env,E=new Uint32Array(env.data.length+w*h*J.env.layers);E.set(env.data);E.set(new Uint32Array(B,J.env.off,w*h*J.env.layers),env.data.length);
  const wall={};for(const k of['R','L'])if(J.wall?.[k])wall[k]=[...(G.wall?.[k]||Array(N/2).fill(99)),...J.wall[k]];
  const W={...J,wall,cliff,mesh:M,inst:I,sky:{...J.sky,off:f.add(new Uint32Array(B.slice(J.sky.off,J.sky.off+J.sky.w*J.sky.h*4)),plan(J.sky.off))},env:{w,h,layers:E.length/w/h,off:f.add(E,o=>list(o,E.length))},ns:E.length/w/h/6-0,from:N,pieces};
  const u8=f.u8,b0=packed.world.parts.length;packed.world=encode(dir,'world',u8,f.plan);const wb=packed.world.bytes;delete packed.world.bytes;for(let i=packed.world.parts.length;i<b0;i++)fs.rmSync(`${A}world_${i}.png`,{force:true});
  fs.writeFileSync(A+'world.json',JSON.stringify(W));fs.writeFileSync(A+'packed.json',JSON.stringify(packed));fs.writeFileSync(A+'probes.json',JSON.stringify(probes));say('the whole',(u8.length/1e6).toFixed(1),'MB, packed',(wb/1e6).toFixed(1))}
