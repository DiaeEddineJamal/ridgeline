// The baked land of the snow course as the game needs it: what run-peak.js takes over from here, and how high the snow stands beside the piste, for whoever falls into it. The land itself is made by build/peak/make.mjs and lies in assets-peak.
//   run-peak.js:  import {LAND_,profile_,painted} from './peak-land.js';   ...LAND_ among its fields, painted(l,s) round its shaders, profile:profile_(ground,{...}) in make()
import {MAPS,rocky} from './peak-rock.js';
import {iced} from './peak-ice.js';
import {wooded} from './peak-trees.js';
import {housed} from './peak-town.js';
import {crown} from './world.js';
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
// ---------- how high the ground lies at a place, over the line of the path: the one ground there is (peak-ground.js), beyond its rim as at the rim
export const profile_=(lay,{drop,half,GATE})=>(s,u)=>s<GATE&&Math.abs(u)<=3.75?crown(u):lay(s,Math.max(-198,Math.min(198,u)))-drop(s);
