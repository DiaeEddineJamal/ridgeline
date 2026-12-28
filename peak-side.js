// What stands along the edge of the middle piste and stops whoever comes off it: the walls cut through the snow, for the camera and the tests. the ground itself holds them as well (build/peak/mount.mjs), so the ride needs no word of them. There are no nets any more: the open land begins where the piste ends
import {sst} from './world.js';
// how high the wall is there, without the unevenness of the drawn one
const cut=(CUTS,s,o)=>{let h=0;for(const[a,b,q,H]of CUTS)if(q===o)h=Math.max(h,H*sst(a-2,a+16,s)*sst(b+2,b-18,s)*.9);return h};
// gives, for a metre and a side, how far off the edge of the piste it stands and what it is, or nothing
export const sides=(path,{CUTS})=>(s,o)=>cut(CUTS,s,o)>.55?{at:.12,kind:'wall'}:null;
