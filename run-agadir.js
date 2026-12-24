// Agadir: the real road from the gate of the old Kasbah round its hill, with the port, the bay and the white city below, and down to the marina.
// What a run may hold is told in run-coast.js. The road itself is in line-agadir.js, see real.js
import LINE from './line-agadir.js';
import STAGE from './stage-agadir.js';
import {PACE} from './pace-agadir.js';
import {real,pictures,rival,par} from './real.js';
const F=LINE.finish;
import {weather} from './weather.js';
export default{...weather,PLAN:true,SAT:true,LAMPS:true,WOODS:true,WEATHER:{from:315,odds:{clear:3,wind:4,rain:2},first:'wind',gale:1.1,sand:true},LUSH:[[['gA','gB','gD'],14,4.5,16,.55,1.2,58],[['gE'],1.8,5,16,.5,.95,65],[['dome'],.55,6,44,.5,1.35,130],[['shrub4','shrub5','shrub6'],.62,6,44,.6,1.3,120],[['shrub1','shrub2','shrub3'],.16,7,44,.6,1.3,140]],REAL:{tree1:'tree7',tree2:'tree6'},MAP_:[1350,1550,2400],WILD:[[['gA','gB','gD'],13,.7,1.5,105,0,80],[['gE'],2.2,.5,1.05,110,0,100],[['dome'],1.1,.45,1.25,230,0,230],[['shrub4','shrub5','shrub6'],1.3,.55,1.35,230,0,230],[['shrub1','shrub2','shrub3'],.45,.6,1.3,230,0,230]],
name:'agadir',title:'Ridgeline',dir:'assets-agadir/',own:/^(world|probes|p\d\d[._]|sky\.jpg|shore\.png|lamps\.json|plan\.png|sat_|t[an]_6\.)/,LINE,
// the low white wall where the ground falls away beside the road (Q.edge in build/places.mjs, drawn by build/town.mjs): from and to how far from the middle, and how high
RAIL(s,o){return s>=60&&s<=2600&&this.shape.side(s,o)<-.10&&Math.sin(s*.011+o)>-.72?[4.62,4.94,.62]:null},
START:[40,18,-.3],ENTRY:'tuck',OPENING:{up:1.04,back:3.0,level:.6,room:.45},PULL:1.75,
...STAGE,PACE,
FLOCKS:[2900,3300],GULLS:[[90,[[215,-9,96,16],[190,-12,126,22],[238,-8,80,14]]],[1250,[[205,-8,92,16],[180,-10,128,23]]],[2300,[[190,-3,84,15],[215,1,108,20]]]],
MIDDLE:[1500,1500],PLACES:[60,150,230,300,370,430],SURVEY:[0,150,280,430],TEST:[70,430,1100,2100,3000,3600,4300],STOP:F+37,WINDS:true,SHADE:true,LEE:false,EVEN:true,WALLS:true,LOD:[[/^shrub/,[24,58]],[/^tree[89]/,[32,120]],[/^dome/,[12,34]],[/^(pear|agave)/,[22]],[/^tree[67]/,[20,95]]],
// for an endless ride the road goes under a hill behind the finish and comes out again at the top
LOOP:{in:F+94,from:F+107,tail:[[13,0,0.035],[24,-1/220,0.035]],lead:[[190,-.010,0.035],[22,0,0.035],[16,0,0.035]],x:[0],cape:true},
NICO:rival(PACE,40,F),PAR:par(PACE),
shaders:pictures({olive:.6,sat:[1205,1689,7200],far:20000,skyline:'agadir',plan:[1350,1550,2400],low:-120,ridges:[2.6,3.8,5.0],land:[-45,170],walls:['.80,.79,.765','.78,.765,.73','.76,.74,.70','.70,.60,.47','.80,.785,.76','.66,.47,.35'],trim:['.20,.13,.075','.045,.13,.24','.10,.105,.11','.06,.16,.13'],earth:['.370,.285,.195','.290,.212,.142'],grass:['.250,.225,.130','.175,.165,.092'],bush:['.050,.060,.032','.080,.086,.046','.098,.100,.062','.112,.092,.055']}),
sheets:7,
make:real(LINE,{calm:s=>s<2640?0:s>2740?1:(s-2640)/100})};
