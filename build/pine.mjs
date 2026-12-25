// The tall pine of the coast for roads whose own files have none: its plainer shape and its flat picture, out of the coast's file into one of their own (assets/pine_0.png). its leaves lie on sheet 2, which every road loads.   node build/pine.mjs   (says what has to stand in PINE, wild.js)
import fs from 'fs';import path from 'path';import {ROOT,decode,encode} from './lib.mjs';
const D=path.join(ROOT,'assets'),J=JSON.parse(fs.readFileSync(D+'/world.json')),B=decode('assets','world',D),out={},parts=[];let at=0;
for(const k of['tree41','tree42']){const m=J.mesh[k],V=new Float32Array(B.slice(m.off,m.off+m.n*40)),I=new Uint32Array(B.slice(m.ioff,m.ioff+m.ni*4));if(k==='tree42')for(let i=8;i<V.length;i+=10)V[i]=Math.floor(V[i]+.01)+.2;   // the fraction says: a flat picture (real.js)
  out[k]={off:at,n:m.n,stride:40,ioff:at+V.byteLength,ni:m.ni};parts.push(Buffer.from(V.buffer),Buffer.from(I.buffer));at+=V.byteLength+I.byteLength}
const{bytes,...entry}=encode('assets','pine',new Uint8Array(Buffer.concat(parts))),P=JSON.parse(fs.readFileSync(D+'/packed.json'));P.pine=entry;fs.writeFileSync(D+'/packed.json',JSON.stringify(P));console.log(JSON.stringify(out),bytes,'bytes');
