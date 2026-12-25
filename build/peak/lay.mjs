// Reads the heights beside the piste out of the baked strip and writes them into peak-lay.js, for whoever falls there.   node build/peak/lay.mjs
import {ROOT,RUN,path,place,crown,RHW,LIP,FINISH,drop,half,abs,round,floor,lap} from './base.mjs';import {H} from './land.mjs';import fs from 'node:fs';
const OUTS=[.4,1,2,3.5,6,10,16,23],ROW=3,n=Math.ceil((FINISH+70)/ROW),o=new Int16Array(n*2*OUTS.length);let k=0;
for(let i=0;i<n;i++)for(const q of[-1,1])for(const t of OUTS){const s=i*ROW,u=q*(half(s)+t),p=place(path,s,u);o[k++]=Math.max(-32000,Math.min(32000,round((H(p[0],p[1],[s,u,path.at(s).z])-path.at(s).z)*100)))}
const f=ROOT+'/peak-lay.js',s=fs.readFileSync(f,'utf8'),b=Buffer.from(o.buffer).toString('base64'),r=s.replace(/^export const LAY='[^']*';$/m,()=>`export const LAY='${b}';`);if(r===s&&!s.includes(b))throw new Error('no place for it in peak-lay.js');fs.writeFileSync(f+'.new',r);fs.renameSync(f+'.new',f);lap(`heights beside the piste, ${n} rows`);
