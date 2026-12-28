// The land under the sea of clouds (peak-clouds.js, landFrom), out of the heights that land.mjs leaves in build/cache/peak: assets-peak/clouds_land.dat. to be made again whenever the land or the sun (peak-const.js) changes.   node build/peak/clouds.mjs
import fs from 'node:fs';import {deflateSync} from 'node:zlib';import {fileURLToPath,pathToFileURL} from 'node:url';
const here=fileURLToPath(new URL('../../',import.meta.url)),ROOT=fs.existsSync(here+'peak-clouds.js')?here:'C:/Users/Luziv/Desktop/Low Sun (Copy)/.claude/worktrees/six-riders/',{landGrids,landFrom,SEA}=await import(pathToFileURL(ROOT+'peak-clouds.js').href);
const T_=process.env.PEAKTIME?'-'+process.env.PEAKTIME:'';if(T_)(await import(pathToFileURL(ROOT+'peak-const.js').href)).lightOf(T_.slice(1));
const read=n=>{const b=fs.readFileSync(ROOT+`build/cache/peak${T_}/`+n+'.f32');return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
// where the sea is worked out: nine kilometres round the long course
const BOX={...SEA,mid:[800,3700],span:9216};
// the grids of land.mjs, finest first: numbers a side, metres between them, where the first one lies
const M=[300,3400],G=[...[0,1,2,3].map(q=>['A'+q,2049,1,-684,-200+q*2048]),['L1',1024,10,M[0]-5120+5,M[1]-5120+5],['L2',1024,40,M[0]-20480+20,M[1]-20480+20]].map(([f,n,c,x0,y0])=>{const h=read(f);if(h.length!==n*n)throw new Error(f+'.f32 has '+h.length+' heights, not '+n*n+': land.mjs has changed');return(x,y)=>{const u=(x-x0)/c,v=(y-y0)/c;if(u<0||v<0||u>=n-1||v>=n-1)return null;const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*n+i;return(h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+n]*(1-a)+h[k+n+1]*a)*b}});
const height=(x,y)=>{for(const g of G){const z=g(x,y);if(z!==null)return z}return -900};
const l=landGrids(height,BOX),{n}=l,N=n*n,o=new Uint8Array(16+4*N);new Float32Array(o.buffer,0,4).set([...l.mid,l.span,n]);
[l.G,l.B].forEach((a,q)=>{const v=Uint16Array.from(a,z=>Math.min(65535,Math.max(0,Math.round((z+3000)*4)))),at=16+q*2*N;for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){const d=(v[k]-(i?v[k-1]:0)-(j?v[k-n]:0)+(i&&j?v[k-n-1]:0))&65535;o[at+k]=d&255;o[at+N+k]=d>>8}});
const z=deflateSync(o,{level:9}),back=await landFrom(z);for(const q of['G','B'])for(let i=0;i<N;i++)if(Math.abs(back[q][i]-Math.max(-3000,l[q][i]))>.13)throw new Error('does not come back: '+q+i);
fs.mkdirSync(ROOT+'assets-peak'+T_,{recursive:true});fs.writeFileSync(ROOT+`assets-peak${T_}/clouds_land.dat`,z);console.log('clouds_land.dat',(z.length/1024).toFixed(0),'KB,',n,'x',n,'cells of',l.span/n,'m; under the top of the clouds lies',(100*l.G.reduce((a,v)=>a+(v<SEA.top),0)/N).toFixed(0)+' %');
