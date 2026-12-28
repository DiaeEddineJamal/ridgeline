// The snow mountain in the morning, in the evening and at night: is everything there that is loaded in place of the light of the day, does it fit the land point by point, does the sun stand where the shaders think it does, and does every shader find what it replaces.   node test/peak-times.mjs
import {stub} from './ground.mjs';stub();import fs from 'node:fs';import {decode} from '../build/lib.mjs';
const W=await import('../world.js'),C=await import('../peak-const.js'),{TIMES}=await import('../times.js'),run=(await import('../run-peak.js')).default;W.use(run);
let bad=0;const is=(w,ok,m='')=>{if(!ok)bad++;console.log(ok?'ok  ':'BAD ',w,m)},A=JSON.parse(fs.readFileSync('assets-peak/world.json')),h2f=h=>h>>10?2**((h>>10&31)-15)*(1+(h&1023)/1024):h/2**24;
for(const t of['morning','evening','night']){const dir='assets-peak-'+t,J=JSON.parse(fs.readFileSync(dir+'/light.json'));is(t+': on the list of the mountain',!!TIMES[t].roads.peak);
  C.lightOf(t);is('  sun and shade agree',J.sun.every((v,i)=>Math.abs(v-C.SUN[i])<1e-6)&&J.sunE.every((v,i)=>Math.abs(v-C.SUNE[i])<1e-6),J.sunE.join());
  is('  its files are there',['probes.json','packed.json','map_near0.jpg','map_near1.jpg','map_near2.jpg','map_near3.jpg','map_far.jpg','clouds_land.dat'].every(f=>fs.existsSync(dir+'/'+f)));
  let points=0,wrong=0,lit=0,sum=0;for(const M of[{name:'world',...A},...A.pieces]){const parts=J.parts[M.name],l=new Uint16Array(decode('','l_'+M.name,dir));for(const[k,kind,to,n]of parts){const m=(kind?M.inst:M.mesh)[k];if(!m||m.n!==n||(to+n)*4>l.length){wrong++;continue}for(let i=0;i<n;i+=7){points++;const s=h2f(l[(to+i)*4+3]),v=h2f(l[(to+i)*4+1]);if(!(s>=0&&s<=1.01&&v>=0&&v<40))wrong++;lit+=s>.5;sum+=v}}const all=Object.values(M.mesh).filter(m=>m.stride===48).length+Object.keys(M.inst||{}).length;if(parts.length!==all)wrong++}
  is('  light for every point of the land and everything on it',!wrong,`${points} looked at, ${(lit/points*100).toFixed(0)} % in the sun, ${(sum/points).toFixed(2)} from the sky`)}
C.lightOf('day');is('by day nothing has changed',Math.abs(C.SUN[2]-A.sun[2])<1e-6&&C.SUNE[0]===5.03);
console.log(bad?bad+' BAD':'all good');process.exit(bad?1:0);
