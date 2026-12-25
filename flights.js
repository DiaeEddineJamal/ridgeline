// Where one can fly on a run with cliffs. A run says it with FLIGHTS: [{lip, land}], in metres of the course, one after the other: lip is where the ground falls away, land where the line of the course and the ground meet again. LIP and LAND are the first of them, for whoever knows only one
import {RUN} from './world.js';
export const flights=()=>RUN.FLIGHTS||(RUN.LIP?[{lip:RUN.LIP,land:RUN.LAND}]:[]);
// the one he is over at metre s, or nothing.   the next one whose lip lies ahead of s, or nothing
export const flightAt=s=>flights().find(f=>s>=f.lip&&s<f.land)||null;
export const nextFlight=s=>flights().find(f=>f.lip>s)||null;
// metres to the next lip, 1e9 behind the last of them
export const toLip=s=>(nextFlight(s)?.lip??1e9)-s;
// the one whose lip he has come over between two moments
export const crossed=(s0,s1)=>flights().find(f=>s0<f.lip&&s1>=f.lip)||null;
// seconds until he comes to the edge, as a number below nothing. -9: it is far, or there is none
export const tillLip=(s,v)=>Math.max(-9,-toLip(s)/Math.max(6,v));
// where whoever has fallen there gets up again. a fall is no way past a flight: he begins it once more, a little before its edge, unless he was down on the far side already. down: he fell as he landed, at: where
export const back=(s,{down=false,at=s}={})=>{const f=flights().find(f=>s>f.lip-70&&s<f.land+4);return!f?s:down&&at>f.land-40?f.land+4:f.lip-70};
// the stretches of snow between two metres that lie under no flight, for whoever lays tracks or poles: [from, to]
export const stretches=(from,to)=>{const l=[];let a=from;for(const f of flights()){if(f.lip-2>a)l.push([a,Math.min(to,f.lip-2)]);a=Math.max(a,f.land+10)}if(to>a)l.push([a,to]);return l.filter(([a,b])=>b>a+1)};
