// the large pictures of the skies once more, at 8192 x 1280, out of the 8k scans in build/cache/ma/hdr. the light, which is baked into the land, stays as it is.   node build/skies.mjs taghazout [file.jpg]
import {sky} from './sky.mjs';import {PLACES} from './places.mjs';const n=process.argv[2],Q=PLACES[n],BIG={hilly:'hilly_terrain_01_puresky_8k',wasteland:'wasteland_clouds_puresky_8k',table_mountain_2:'table_mountain_2_puresky_8k'};
sky(Q.sky,{az:Q.sun[0],el:Q.sun[1],...(Q.light||{})},process.argv[3]||`assets-${n}/sky.jpg`,BIG[Q.sky]);
