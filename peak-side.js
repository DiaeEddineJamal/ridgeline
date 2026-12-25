// What stands along the edge of the snow course and stops whoever comes off it: the nets and the walls cut through the snow. By the same rules as build/peak/plant.mjs puts them there: whoever moves them there has to move them here
import {sst} from './world.js';
import {wildAt} from './peak-mount.js';
// how high the wall is there, without the unevenness of the drawn one
const cut=(CUTS,s,o)=>{let h=0;for(const[a,b,q,H]of CUTS)if(q===o)h=Math.max(h,H*sst(a-2,a+16,s)*sst(b+2,b-18,s)*.9);return h};
// path: the line of the course. gives, for a metre and a side, how far off the edge of the piste it stands and what it is, or nothing
export const sides=(path,{GATE,FLIGHTS,FINISH,CUTS})=>(s,o)=>{const h=cut(CUTS,s,o);if(h>.55)return{at:.12,kind:'wall'};if(h>.3||s<GATE+28||s>FINISH-10||FLIGHTS.some(f=>s>f.lip-3&&s<f.land+18))return null;
  const b=path.at(Math.min(path.len-2,s+12)).h-path.at(Math.max(0,s-12)).h;return(FLIGHTS.some(f=>s>f.lip-44&&s<f.lip)||wildAt(s)<=.5&&abs_(b)>=.16&&o===(b>0?-1:1))?{at:1.55,kind:'net'}:null};
const abs_=Math.abs;
