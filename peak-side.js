// What stands along the edge of the snow course and stops whoever comes off it: the nets and the walls cut through the snow. By the same rules as build/peak/plant.mjs and site.mjs put them there: whoever moves them there has to move them here
import {sst} from './world.js';
// from, to, side (1 right), height of the wall: CUTS of build/peak/site.mjs
const CUTS=[[545,655,-1,6.0],[584,664,1,3.9],[846,912,1,4.6],[930,985,-1,3.6],[1496,1572,-1,4.4],[1536,1590,1,2.4],[1668,1742,1,3.2]];
// how high the wall is there, without the unevenness of the drawn one
const cut=(s,o)=>{let h=0;for(const[a,b,q,H]of CUTS)if(q===o)h=Math.max(h,H*sst(a-2,a+16,s)*sst(b+2,b-18,s)*.9);return h};
// path: the line of the course. gives, for a metre and a side, how far off the edge of the piste it stands and what it is, or nothing
export const sides=(path,{GATE,LIP,LAND,FINISH})=>(s,o)=>{const h=cut(s,o);if(h>.55)return{at:.12,kind:'wall'};if(h>.3||s<GATE+28||s>FINISH-10||s>LIP-3&&s<LAND+18)return null;
  const b=path.at(Math.min(path.len-2,s+12)).h-path.at(Math.max(0,s-12)).h;return(s>LIP-44&&s<LIP||abs_(b)>=.16&&o===(b>0?-1:1))?{at:1.55,kind:'net'}:null};
const abs_=Math.abs;
