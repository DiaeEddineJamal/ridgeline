// What kind of snow lies where on the snow course. One answer for everybody: how the board holds and how fast it runs (game.js), what is seen (snow.js), how deep one sinks and how far it throws (tracks.js, powder.js), and what is heard (snow-sound.js)
import {RUN,sst,fbm} from './world.js';
const NONE={ice:0,loose:0,deep:0};
// s: metre of the course, u: metres to the right of its middle.   ice: 0 to 1, blue and hard, the edge slips.   loose: 0 to 1, powder, it slows, holds and flies high.   deep: metres one can sink in at most
export const snowAt=(s,u)=>{if(!RUN.GATE||s<RUN.GATE)return NONE;const wide=(RUN.wider?.(s)||0)+3.75,x=Math.abs(u)/wide,n=fbm(s/38,u/9+17,3),m=fbm(s/61+40,u/13,3);
  const ice=sst(.16,.34,n)*(1-sst(.72,.95,x)),loose=Math.max(sst(.70,1.02,x),sst(.14,.36,m))*(1-ice);return{ice,loose,deep:.02+.17*loose}};
