// What all scripts of the world build share: reading the baked files, writing them again, and asking the tracer.
import fs from 'fs';import zlib from 'zlib';import path from 'path';import {execFileSync} from 'child_process';import {fileURLToPath} from 'url';
import {unpack} from '../unpack.js';
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),CACHE=path.join(ROOT,'build','cache');fs.mkdirSync(CACHE,{recursive:true});
export const h2f=h=>{const s=h>>15?-1:1,e=h>>10&31,m=h&1023;return s*(e?2**(e-15)*(1+m/1024):2**-14*m/1024)};
export const f2h=(()=>{const f=new Float32Array(1),u=new Uint32Array(f.buffer);return x=>{f[0]=x;const v=u[0],s=v>>>16&0x8000,e=(v>>>23&255)-112;return s|(e<=0?0:Math.min(e,30)<<10|v>>>13&1023)}})();
export const e9=v=>{const k=2**((v>>>27)-24);return[(v&511)*k,(v>>>9&511)*k,(v>>>18&511)*k]};
export const toE9=c=>{const m=Math.max(...c,1e-9),e=Math.min(31,Math.max(0,Math.floor(Math.log2(m))+16)),k=2**(e-24);return(c.reduce((a,x,i)=>(a|Math.min(511,Math.max(0,Math.round(x/k)))<<9*i),0)|e<<27)>>>0};
// the world as it was baked for the old, shorter roads. the scripts that made it are lost, so every build starts from these files, taken from the last commit that had them
const FROM='fa915c1';export const source=dir=>{const o=path.join(CACHE,'src',dir);if(!fs.existsSync(path.join(o,'done'))){fs.mkdirSync(o,{recursive:true});const get=f=>fs.writeFileSync(path.join(o,f),execFileSync('git',['show',`${FROM}:${dir}/${f}`],{cwd:ROOT,maxBuffer:1e8}));for(const f of['world.json','packed.json','probes.json'])get(f);JSON.parse(fs.readFileSync(path.join(o,'packed.json'))).world.parts.forEach((_,i)=>get(`world_${i}.png`));fs.writeFileSync(path.join(o,'done'),'')}return o};
// a big file out of the pictures it is published as (see pixels in main.js)
export function decode(dir,n,from=source(dir)){const J=JSON.parse(fs.readFileSync(path.join(from,"packed.json")))[n],o=new Uint8Array(J.size),row=J.w*3+1;
  J.parts.forEach(([h,at],i)=>{const f=fs.readFileSync(path.join(from,`${n}_${i}.png`)),id=[];for(let p=8;p<f.length;){const l=f.readUInt32BE(p);if(f.toString('latin1',p+4,p+8)==='IDAT')id.push(f.subarray(p+8,p+8+l));p+=l+12}
    const r=zlib.inflateSync(Buffer.concat(id));for(let y=0;y<h;y++){const to=at+y*(row-1);if(to>=J.size)break;o.set(r.subarray(y*row+1,y*row+1+Math.min(row-1,J.size-to)),to)}});
  if(J.plan)unpack(o,J.plan);return o.buffer}
// scene: {tri: Float32Array of 12 a triangle, sky: Float32Array, w, h, sun, sunE, sea}
export function scene(name,{tri,sky,w,h,sun,sunE,sea=-150}){const n=tri.length/12,b=Buffer.alloc(44+tri.length*4+sky.length*4);b.writeUInt32LE(n,0);b.writeUInt32LE(w,4);b.writeUInt32LE(h,8);[...sun,...sunE,sea,0].forEach((x,i)=>b.writeFloatLE(x,12+i*4));Buffer.from(tri.buffer,tri.byteOffset,tri.byteLength).copy(b,44);Buffer.from(sky.buffer,sky.byteOffset,sky.byteLength).copy(b,44+tri.length*4);const f=path.join(CACHE,name+'.scene');fs.writeFileSync(f,b);return f}
export function trace(sc,kind,n,data,rays=128,bounces=2){const q=Buffer.alloc(8+data.length*4);q.writeUInt32LE(kind,0);q.writeUInt32LE(n,4);Buffer.from(data.buffer,data.byteOffset,data.byteLength).copy(q,8);const a=sc.replace(/scene$/,'q'),o=sc.replace(/scene$/,'out');fs.writeFileSync(a,q);
  execFileSync(path.join(ROOT,'build/tracer/target/release/tracer.exe'),[sc,a,o,String(rays),String(bounces)],{stdio:'inherit'});const r=fs.readFileSync(o);return kind===3?new Uint8Array(r):new Float32Array(r.buffer.slice(r.byteOffset,r.byteOffset+r.length))}
export const skyOf=(J,B)=>{const{off,w,h}=J.sky,S=new Uint32Array(B,off,w*h),o=new Float32Array(w*h*3);for(let i=0;i<w*h;i++)o.set(e9(S[i]),i*3);return{sky:o,w,h}};
// the way back of unpack.js: the columns of every array apart, as differences. plan as there
export function pack(u8,plan){const out=new Uint8Array(u8),F=new Float32Array(u8.buffer,u8.byteOffset,u8.byteLength>>2),I=new Int32Array(u8.buffer,u8.byteOffset,u8.byteLength>>2),H=new Uint16Array(u8.buffer,u8.byteOffset,u8.byteLength>>1);
  for(const[off,n,stride,cols]of plan){const b=new Uint8Array(n*stride);let p=0;for(const[at,w,k,g]of cols){const x=new Int32Array(n),a=off+at;for(let i=0;i<n;i++){const q=a+i*stride;x[i]=w===4?k===null?I[q>>2]:Math.round(F[q>>2]*2**k):w===2?H[q>>1]:u8[q]}
      if(g){const d=new Int32Array(n);for(let i=0;i<n;i++){const v=g>0?i<g?0:x[i-g]:i===0?0:i<-g?x[i-1]:i%-g?x[i-1]+x[i+g]-x[i+g-1]:x[i+g];let e=(x[i]-v)|0;if(w===2)e=e<<16>>16;d[i]=(e<<1)^(e>>31)}x.set(d)}
      for(let y=0;y<w;y++)for(let i=0;i<n;i++)b[p+y*n+i]=x[i]>>>y*8;p+=w*n}out.set(b,off)}return out}
// how the arrays of the world files are laid out: strips of c columns, loose points, instances, lists
export const strip=(off,n,c)=>[off,n,48,[[0,4,11,-c],[4,4,11,-c],[8,4,11,-c],[12,4,11,-c],[16,4,11,-c],[20,4,11,-c],[24,4,11,1],[28,4,11,-c],[32,4,12,-c],[36,4,12,1],[40,2,null,-c],[42,2,null,-c],[44,2,null,-c],[46,2,null,-c]]],
  loose=(off,n)=>[off,n,48,[[0,4,7,1],[4,4,7,1],[8,4,7,1],[12,4,11,1],[16,4,11,1],[20,4,11,1],[24,4,7,1],[28,4,7,1],[32,4,12,1],[36,4,12,1],[40,2,null,1],[42,2,null,1],[44,2,null,1],[46,2,null,1]]],
  many=(off,n)=>[off,n,28,[[0,4,10,1],[4,4,10,1],[8,4,10,1],[12,4,11,0],[16,1,null,0],[17,1,null,0],[18,1,null,0],[19,1,null,0],[20,2,null,0],[22,2,null,0],[24,2,null,0],[26,2,null,0]]],list=(off,n)=>[off,n,4,[[0,4,null,1]]];
const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[i]=c>>>0}return b=>{let c=~0;for(const x of b)c=t[(c^x)&255]^c>>>8;return~c>>>0}})();
// a file as pictures, at most 1431 rows each. gives back its entry in packed.json
export function encode(dir,n,u8,plan){const w=4096,row=w*3,H=Math.max(1,Math.ceil(u8.length/row)),P=Math.ceil(H/1431),parts=[],d=plan?pack(u8,plan):u8,chunk=(t,b)=>{const o=Buffer.alloc(b.length+12);o.writeUInt32BE(b.length,0);o.write(t,4,'latin1');Buffer.from(b).copy(o,8);o.writeUInt32BE(CRC(o.subarray(4,8+b.length)),8+b.length);return o};let y=0,bytes=0;
  for(let i=0;i<P;i++){const h=Math.ceil((H-y)/(P-i)),r=Buffer.alloc(h*(row+1));for(let j=0;j<h;j++)r.set(d.subarray((y+j)*row,Math.min(d.length,(y+j+1)*row)),j*(row+1)+1);const hd=Buffer.alloc(13);hd.writeUInt32BE(w,0);hd.writeUInt32BE(h,4);hd[8]=8;hd[9]=2;const f=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hd),chunk('IDAT',zlib.deflateSync(r,{level:globalThis.HASTE?3:9})),chunk('IEND',Buffer.alloc(0))]);fs.writeFileSync(path.join(ROOT,dir,`${n}_${i}.png`),f);bytes+=f.length;parts.push([h,y*row]);y+=h}
  return{size:u8.length,w,parts,...(plan?{plan}:{}),bytes}}
