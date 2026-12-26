// Khenifra, in the Middle Atlas: the real road RP7311 from the plateau near the lake of Azigza through cedars and holm oaks, on red earth, down to the springs of the Oum er-Rbia. Mountains all round, no sea.
// What a run may hold is told in run-coast.js. The road itself is in line-khenifra.js, see real.js
import LINE from './line-khenifra.js';
import STAGE from './stage-khenifra.js';
import {PACE} from './pace-khenifra.js';
import {real,pictures,rival,par} from './real.js';
const F=LINE.finish;
import {weather} from './weather.js';
import {over} from './finish.js';
import {turned} from './wild.js';
export default{...weather,PLAN:true,SAT:true,WOODS:true,WEATHER:{from:285,odds:{clear:2,rain:4,wind:2,storm:1},first:'rain',gale:.85},LUSH:[[['gA','gB','gD'],30,4.45,17,.7,1.5,58],[['gE'],2.2,5,17,.6,1.15,70],[['shrub4','shrub5','shrub6'],2.6,6,40,.55,1.5,110,7],[['shrub1','shrub2','shrub3'],.95,7,44,.55,1.8,150,12],[['rockA','rockB','boulA'],.55,6,40,.5,1.7,90,17,1],[['gA','gB','gD'],4,17,44,.8,1.7,95,9,1]],
// the cedar forest, with holm oaks and a few trees that have turned, on top of the trees that really stand there (wild.js)
GROVE:{kinds:[['tree9',1,.5,.95],['tree8',2.6,.34,1.05],['tree1',.9,.55,1.05],['tree5',.5,.5,.95]],cover:[.37,.53],step:5.6,lo:6.6,land:130,far:900,turn:[['tree1','tree5'],.24,.52]},
// mountain grass, broom and young holm oak on the slopes (wild.js)
MAP_:[1500,1650,2700],WILD:[[['gA','gB','gD'],24,.8,1.7,110,0,85],[['gE'],2.4,.6,1.15,115,0,100],[['shrub4','shrub5','shrub6'],5.5,.6,1.6,170,0,170,13],[['shrub1','shrub2','shrub3'],3.6,.6,2.1,260,0,240,21]],
name:'khenifra',EV:.72,title:'Ridgeline',dir:'assets-khenifra/',own:/^(far\.bin|rel_|world|probes|p\d\d[._]|sky\.jpg|clouds\.jpg|air\.dat|shore\.png|plan\.png|sat_|t[an]_6\.)/,sheets:7,LINE,
START:[40,18,-.3],ENTRY:'tuck',OPENING:{up:1.04,back:3.0,level:.6,room:.45},PULL:1.9,
...STAGE,PACE,
FLOCKS:[],GULLS:[],
MIDDLE:[1500,1500],PLACES:[60,150,230,300,370,430],SURVEY:[0,150,280,430],TEST:[70,430,1100,2100,3000,3600,4300],STOP:F+37,WINDS:true,SHADE:true,LEE:false,EVEN:true,WALLS:true,LOD:[[/^shrub/,[24,58]],[/^tree[89]/,[30,105]],[/^tree[15]/,[26,95]],[/^dome/,[12,34]],[/^(pear|agave)/,[22]],[/^tree[67]/,[17,72]]],
// for an endless ride the road goes under a hill behind the finish and comes out again at the top
LOOP:{in:F+82,from:F+95,tail:[[13,0,0.08],[24,-1/220,0.08]],lead:[[190,-.010,0.08],[22,0,0.08],[16,0,0.08]],x:[0],cape:true},
NICO:rival(PACE,40,F),PAR:par(PACE),
shaders:over('khenifra',(l,c)=>turned(l,PAINT(l,c))),
make:real(LINE,{calm:()=>0,bank:1.5})};
const PAINT=pictures({olive:.4,sat:[1473,1627,7200],far:16000,skyline:'khenifra',needle:.30,plan:[1500,1650,2700],low:1010,ridges:[2.2,3.4,4.6],earth:['.300,.165,.095','.215,.125,.075'],grass:['.200,.192,.092','.146,.152,.070'],bush:['.034,.046,.022','.060,.072,.034','.085,.092,.050','.105,.088,.048'],rockA:'.225,.185,.145',rockB:'.150,.112,.086',tint:'.98,.98,.72',leaf:'1.0,1.05,.86',straw:'.98,1.10,.46',bank:'1.75,.86,.50',walls:['.62,.50,.36','.66,.44,.34','.70,.64,.54','.60,.47,.34','.72,.69,.62','.58,.36,.27'],trim:['.045,.15,.26','.07,.20,.17','.17,.095,.050','.05,.13,.22']});
