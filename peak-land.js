// The baked land of the snow course as the game needs it: what run-peak.js takes over from here, and how high the snow stands beside the piste, for whoever falls into it. The land itself is made by build/peak/make.mjs and lies in assets-peak.
//   run-peak.js:  import {LAND_,profile_,painted} from './peak-land.js';   ...LAND_ among its fields, painted(l,s) round its shaders, profile:profile_(ground,{...}) in make()
import {MAPS,rocky} from './peak-rock.js';
import {iced} from './peak-ice.js';
import {wooded} from './peak-trees.js';
import {housed} from './peak-town.js';
import {LAY} from './peak-lay.js';
// rock, trees and furniture, houses. s: the text after snowed(...)
export const painted=(l,s)=>housed(l,wooded(l,iced(l,rocky(l,s))));
export const LAND_={
  // its files lie in assets-peak: the packed world, the light round the riders, the spruce sheet (6), the wall sheets, the maps of shade and woods
  own:/^(snow_|sky\.jpg|alpsky|world|p\d\d|probes|packed|map_|alp_|t[an]_6\.)/,sheets:7,
  TILES:['alp_0','alp_1','alp_2','alp_2','alp_4'],
  // how far ahead a piece of the land is drawn in full, its houses and its walls (main.js, plainly). beyond that its plain copy takes over
  FINE:{far:640,town:1500,cut:560},
  SHADE:true,EVEN:true,WOODS:true,REAL:{},LOD:[[/^tree[789]/,[24,105]],[/^(pylon|chair)/,[60]]],
  // a light wind from the left, across the run (weather.js tells what the sixteen numbers are)
  frame(){const o=new Float32Array(16);o[0]=.20;o[1]=.135;o[2]=1;o[12]=1;o[15]=.3;return o}};
// the sheets of the snow, then the maps, then the two that tracks.js counts from the end
export const sheets_=SHEETS=>[...SHEETS,...MAPS,'snow_piste.jpg','snow_trodden.jpg'];
// ---------- the lie of the snow beside the piste. out of the baked strip: every 3 m of the way, on both sides, so many metres outside of what can be ridden, in centimetres over the line of the path (build/peak/lay.mjs writes it here)
const OUTS=[.4,1,2,3.5,6,10,16,23],ROW=3;
let T=null;const table=()=>{if(T||!LAY)return T;const b=atob(LAY),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return T=new Int16Array(u.buffer)};
// inner(s,u): the ground where one rides. half(s): how far that reaches. lip: there one row ends and the next begins, nothing lies in between
export const profile_=(inner,{half,lips})=>(s,u)=>{const a=Math.abs(u),t=a-half(s),H=table();if(t<=0||!H)return inner(s,u);const N=OUTS.length,n=H.length/2/N,o=u>0?1:0,at=(i,j)=>H[(i*2+o)*N+j]/100;let r=Math.min(n-1.001,Math.max(0,s/ROW)),i=Math.floor(r),f=r-i;for(const lip of lips)if(s>=lip&&i*ROW<lip+.3&&(i+1)*ROW>lip)f=1;else if(s<lip&&(i+1)*ROW>lip+.3&&i*ROW<lip)f=0;
  let j=0;while(j<N-2&&OUTS[j+1]<t)j++;const row=i=>{if(t<OUTS[0]){const z=inner(Math.abs(i*ROW-s)>ROW?s:s,u);return z+(at(i,0)-z)*t/OUTS[0]}return at(i,j)+(at(i,j+1)-at(i,j))*Math.min(1.5,(t-OUTS[j])/(OUTS[j+1]-OUTS[j]))};return row(i)+(row(i+1)-row(i))*f};
