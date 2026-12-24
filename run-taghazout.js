// Taghazout, on the Atlantic north of Agadir: the real road that comes down from the plateau of Ait Bihi, through argan trees and dry ochre hills, round eight hairpins and into the main street of the fishing village, with the sea ahead all the way.
// What a run may hold is told in run-coast.js. The road itself is in line-taghazout.js, see real.js
import LINE from './line-taghazout.js';
import STAGE from './stage-taghazout.js';
import {PACE} from './pace-taghazout.js';
import {real,pictures,rival,par} from './real.js';
const F=LINE.finish;
import {weather} from './weather.js';
export default{...weather,PLAN:true,SAT:true,LAMPS:true,WOODS:true,WEATHER:{from:305,odds:{clear:3,wind:5,rain:1},first:'wind',gale:1,sand:true},LUSH:[[['gA','gB','gD'],13,4.5,16,.55,1.2,58],[['gE'],1.8,5,16,.5,.95,65],[['dome'],.30,6,42,.45,1.2,120],[['shrub4','shrub5','shrub6'],.42,6,42,.5,1.2,120]],REAL:{tree1:'tree7',tree2:'tree6'},MAP_:[650,-650,1500],WILD:[[['gA','gB','gD'],13,.7,1.5,105,0,80],[['gE'],2.2,.5,1.05,110,0,100],[['dome'],0.8,.45,1.25,230,0,230],[['shrub4','shrub5','shrub6'],1.3,.55,1.35,230,0,230],[['shrub1','shrub2','shrub3'],.45,.6,1.3,230,0,230]],
name:'taghazout',title:'Ridgeline',dir:'assets-taghazout/',own:/^(world|probes|p\d\d[._]|sky\.jpg|shore\.png|lamps\.json|plan\.png|sat_|t[an]_6\.)/,LINE,
START:[40,18,-.3],ENTRY:'tuck',OPENING:{up:1.04,back:3.0,level:.6,room:.45},PULL:1.6,
...STAGE,PACE,
FLOCKS:[4250,3420,4620],GULLS:[[1060,[[248,-3,90,15],[232,-6,120,22],[262,-2,76,12]]],[3150,[[240,-5,84,16],[222,-7,118,23]]],[4180,[[235,-2,78,15],[250,3,104,20],[218,1,66,12]]],[4760,[[240,8,74,15],[222,10,112,22],[256,7,60,11]]]],
MIDDLE:[1500,1500],PLACES:[60,150,230,300,370,430],SURVEY:[0,150,280,430],TEST:[70,430,1100,2100,3000,3600,4300],STOP:F+37,WINDS:true,SHADE:true,LEE:false,EVEN:true,WALLS:true,LOD:[[/^shrub/,[24,58]],[/^tree[89]/,[32,120]],[/^dome/,[12,34]],[/^(pear|agave)/,[22]],[/^tree[67]/,[20,95]]],
// for an endless ride the road goes under a hill behind the finish and comes out again at the top
LOOP:{in:F+94,from:F+107,tail:[[13,0,0.035],[24,-1/220,0.035]],lead:[[190,-.010,0.035],[22,0,0.035],[16,0,0.035]],x:[0],cape:true},
NICO:rival(PACE,40,F),PAR:par(PACE),
shaders:pictures({olive:.6,sat:[1348,787,7200],far:20000,skyline:'taghazout',plan:[650,-650,1500],low:-20,ridges:[3.2,4.4,5.8],land:[-65,135]}),
sheets:7,
make:real(LINE,{calm:s=>s<4430?0:s>4560?1:(s-4430)/130})};
