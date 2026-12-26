// The first run: a dry coast road at sunset, falling toward the sea. A run hands the game everything that belongs to one place, and only that:
//   name, title                    how it is called in the address (?run=coast) and on the page
//   dir, own                       which of the files lie in a folder of its own. all others come from assets/
//   make(kit)                      COURSE, TOP, FINISH, PARK, JOINT (see Path in world.js), hillAt(s), ledgeAt(s), profile(s,u). the kit holds the arithmetic of world.js
//   START, OPEN, ENTRY             where a ride begins: metre, speed in m/s, metres right of the middle. ENTRY 'tuck': folded up, on a straight. left out: dropping into the first slide, and the picture opens a moment later, at OPEN
//   OPENING                        how the camera stands while the first slide is held, and after it (back, level, room: always)
//   CARS                           who comes along on the very first ride. dir -1: comes up the road toward the rider
//   MEET, PAIRS                    places where one sees far enough. from the second ride on the cars are drawn anew from these, each a little earlier or later. PAIRS: where one may be overtaken just as another comes the other way
//   EVENTS                         what else a ride may hold: one of these, with calm road around it. rocks: falls worth having, found by build/falls.mjs: where, which throw of the dice, after how many seconds everything lies, between which places across the road one gets past, and how fast riders usually come up to it
//                                  the best places for rocks are the outer side of a bend: there one looks straight at the slope. works: cones close the right lane. slow: somebody creeps through a bend. queue: two cars going the rider's way
//   FLOCKS, GULLS                  where gulls stand on the seaward edge of the road. GULLS: where the road turns to face the sea: from which place on it the gulls over the water are looked at, then for each one compass direction, height and distance, and circle//   FLY                            where the camera flies while the rider is tucked, by place on the road: metres to the rider's right, height, metres behind. it glides from one to the next
//   MIDDLE                         the middle of the course, x and y. far things are put in order as seen from there
//   PLACES, TWICE, SURVEY, TEST    places drawn once before the start, those of them that are drawn as on the second ride, those that are timed, and those in the speed test (key T)
//   STOP                           where a rider who is through the finish has rolled to a stop
//   CROWNS                         where along the road trees stand in front of much of the picture, so that cutting their leaves out first saves work [from, to]. left out: everywhere
//   BENDS, TIPS                    bends that a newcomer is warned of [at, end, v: fast enough to fall], and where the hints for tucking and sliding come up
//   MILD                           [from, to]: up to the first place the wheels only shake under a rider who stays folded up in a bend, from the second on they let go. left out: they let go everywhere
//   NICO                           what the other rider knows of this road, in seconds and metres. FIRST: his time on the very first ride, one that a careful beginner just misses. FASTEST: what he can ride without being pushed. SLOWEST: he never sets out slower than that
//                                  NEAR: best times between which he goes from a little quicker than the player to a little slower. TIGHT: goal times between which his head start grows to all of it. DEMO: his goal while nobody is at the keys. NERVE: how late he brakes here, if not as in game.js
//                                  OWN: where he stops waiting on the first road. RISE: where he builds up his head start. TIRE: where he loses it again. MOST: a time in which even the slowest is down, 75 if left out
//   PACE                           how long the other rider needs from every place to the line, worked out by build/pace.mjs. to be made anew whenever the road or the way he rides changes. left out: found when the ride begins
//   LEE, HIDDEN                    LEE false: no plants or earth are added on the bank below the road for somebody who falls down it. HIDDEN: the file with the land that nobody on the road sees (build/lee.mjs), drawn only in such a fall. left out: none
//   PULL                           how much harder than on the coast the slope pulls. real roads are flatter than those the game began with: with this one is as fast on them and their heights stay true. left out: 1
//   SHADE                          true: land and rocks on other legs of the road, the road itself and the far hills throw shade on riders, cars and ground as well. left out: only what stands along the stretch being ridden. for roads that wind back and forth or run between hills
//   GLOOM                          how dark the traced light round a rider must be (probes.json, mean of twelve, .08 to .15) before he counts as deep in a gorge and is given more of it. left out: .084, darker than any place on the coast
//   WOODS                          true: plants are chosen by how far they really are (woods.js). 'fine': only on High and Ultra on a computer, everywhere else the road is drawn as it always was. LUSH, GROVE, SCRUB: what is sown on the strip beside the road, its woods, and what is sown on the land behind (wild.js; SCRUB is called WILD on the real roads)
//   WINDS                          true: the road runs back and forth, so that the leg above, long passed, is still in sight and has to be drawn
//   LOOP                           how the road closes to a ring for an endless ride: through which tunnel, see close() in world.js. cape: a headland is raised over its first mouth. far: from here on the ground beside the road is left out then
//   shaders(name, source)          may change parts of a shader and gives it back. a mark that is no longer there has to stop with an error
import {LINING} from './lining.js';
import {air} from './air.js';
import {crowns} from './wild.js';
import {weather} from './weather.js';
import {finish,numbers} from './finish.js';
import {lay} from './course.js';
import {PACE} from './pace-coast.js';
// ---------- the upper road, added before the first metre of the road the game began with. told in pieces (course.js). from metre N on everything is as it was, only counted from the new start: old(s) turns a metre of that road into one of the whole
export const N=2880,ROAD=[
  [150,.16],[130,55,.14],[110,.18],                             // 0  the line, a wide sweeper
  [48,-70,.13],[20,.13],[46,75,.13],[50,-60,.13],[150,.18],      // 3  three bends in a row
  [27,-165,.05],[70,.165],[29,165,.05],[80,.17],               // 8  the first two hairpins
  [170,60,.13],[265,.145],                                      // 12 the long sweeper, and the long straight
  [60,-80,.125],[60,.165],[42,80,.12],[125,.175],[26,-160,.05],[70,.16],[36,150,.055],[115,.165],   // 14 an S, and two more hairpins
  [100,-75,.135],[55,.155],[75,60,.14],[100,.17],[55,-70,.135],[86,.16],[52,45,.14],[160,.12]],     // 22 wide bends down to the old start
  UP=lay(ROAD),on=(i,t=.5)=>Math.round(UP.at[i].from+UP.at[i].len*t),old=s=>s+N,olds=l=>l.map(q=>typeof q==='number'?old(q):Array.isArray(q)?[old(q[0]),...q.slice(1)]:{...q,at:old(q.at),...(q.end?{end:old(q.end)}:{})});
if(Math.abs(UP.end-N)>.5)throw new Error('the upper road is '+UP.end+' m long');
const RIGHT=[1.95,1.08,2.6],LOW=[1.75,.66,2.45],BEHIND=[-.70,1.08,2.95],SEA=[1.95,1.34,2.5],COAST=[1.95,1.14,2.5];
const shore=(x,y,fbm)=>y<-150?-430+(130+(-150-y)*.05)*fbm(y*.0021+5,2.3,4)+(y+150)*.38:y<430?-440+(y+150)*.80:24+(y-430)*.95;
export default{...weather,WEATHER:{from:300,odds:{clear:4,wind:3,rain:2,storm:1},first:'clear',gale:.9},name:'coast',EV:.72,title:'Ridgeline',dir:'assets/',own:null,BENDS:[{at:384,end:590,v:19},{at:722,end:820,v:15},{at:870,end:972,v:15},{at:1624,end:1696,v:18},{at:1806,end:1896,v:15},{at:1950,end:2058,v:17},...olds([{at:322,end:470,v:20},{at:480,end:625,v:18.5}])],TIPS:[88,372],MILD:[380,470],CROWNS:[[0,old(405)],[595,690].map(old)],
// a ride begins folded up on the straight at the top, with the sea far below
START:[40,20,-.3],ENTRY:'tuck',OPENING:{up:1.04,back:3.0,level:.6,room:.45},
CARS:[
  {at:210,dir:-1,v:14,col:[.34,.045,.028]},{at:345,dir:-1,v:15,col:[.09,.10,.12]},{at:655,dir:-1,v:14,col:[.58,.52,.40]},{at:1040,dir:-1,v:15,col:[.030,.13,.16]},{at:1165,dir:-1,v:14,col:[.42,.30,.10]},
  {at:1335,dir:1,v:12.5,col:[.52,.21,.025]},{at:1335,dir:-1,v:15,col:[.050,.10,.050]},          // the long straight
  {at:1500,dir:-1,v:15,col:[.40,.40,.38]},{at:1765,dir:-1,v:14,col:[.16,.035,.05]},{at:2125,dir:-1,v:15,col:[.030,.13,.16]},{at:2350,dir:-1,v:14,col:[.58,.52,.40]},{at:2500,dir:-1,v:15,col:[.34,.045,.028]},{at:2690,dir:-1,v:14,col:[.09,.10,.12]},{at:2830,dir:-1,v:15,col:[.42,.30,.10]},
  ...olds([
  {at:117,dir:-1,v:14,col:[.34,.045,.028]},            // round the first bend, in the middle of the opening slide
  {at:204,dir:-1,v:15,col:[.40,.40,.38]},
  {at:356,dir:-1,v:14,col:[.58,.52,.40]},              // out of the sun, between the trees
  {at:650,dir:-1,v:15,col:[.030,.13,.16]},
  {at:914,dir:1,v:12.5,col:[.52,.21,.025]},            // the last straight: one to overtake just as another comes the other way
  {at:914,dir:-1,v:15,col:[.050,.10,.050]}])],
MEET:[190,265,340,410,500,572,650,730,890,1040,1110,1180,1260,1340,1420,1505,1640,1760,1815,1960,2125,2200,2350,2490,2550,2680,2800,2870,...olds([204,330,480,560,650,780,914,1000])],PAIRS:[340,665,1290,1410,1765,2125,2490,2830,...olds([914,1000,650])],
EVENTS:{rocks:olds([{at:716,n:13,seed:229,skip:4,t:3.84,free:[-3.63,-.12],v:22},{at:810,n:13,seed:229,t:3.67,free:[-3.63,.36],v:25},{at:816,n:13,seed:666,t:3.63,free:[-3.63,.25],v:25}]),works:[{at:1300,len:42,u:.75},{at:2805,len:42,u:.70},...olds([{at:300,len:42,u:.75},{at:872,len:42,u:.70}])],slow:[{at:1530,v:8},{at:2230,v:8.5},...olds([{at:592,v:7.5}])],queue:[{at:1130,len:42},{at:2130,len:42},...olds([{at:726,len:42}])]},
FLOCKS:[1180,340,2230,...olds([985,872,655])],
GULLS:[[60,[[-34,-8,96,16],[-20,-12,120,22],[-48,-6,80,14]]],[1130,[[-12,-6,82,16],[4,-9,116,22],[-28,-4,68,13]]],[1480,[[14,-5,86,17],[28,-8,118,24]]],[2235,[[-26,3,78,15],[-12,5,104,20],[-40,2,64,12]]],...olds([[82,[[25,5.4,74,15],[36,7.4,112,22],[12,4.4,58,11],[47,9.6,96,19],[29,9.5,135,26]]],[448,[[-30,5,70,16],[-43,3.4,110,22],[-18,6.5,92,18]]],[558,[[27,5.8,82,17],[41,6.2,104,22],[14,5.2,66,13],[52,5,130,25]]],[1102,[[25,13,88,18],[38,11.5,116,24],[49,17,72,14],[31,13.5,140,26]]]])],
// from the right the whole tuck shows against the sun and the sea; from behind the road rushes at you, which is best with traffic
FLY:[[0,RIGHT],[250,RIGHT],[330,BEHIND],[380,BEHIND],[440,LOW],[600,LOW],[660,RIGHT],[1000,RIGHT],[1080,SEA],[1230,SEA],[1290,BEHIND],[1400,BEHIND],[1470,LOW],[1600,LOW],[1700,RIGHT],[2060,RIGHT],[2130,COAST],[2300,COAST],[2380,LOW],[2520,LOW],[2640,SEA],[2780,SEA],...olds([[0,RIGHT],[200,RIGHT],[238,LOW],[256,LOW],[284,BEHIND],[392,BEHIND],[440,SEA],[560,SEA],[590,COAST],[850,RIGHT],[884,BEHIND],[936,BEHIND],[972,RIGHT]])],
// for the builder: the shore below the upper road, where no land had been drawn, and the mountain the upper road runs along. T: the way the road takes on the whole, h: what the old land would give. null: this place is left to what lies round it
SHORE:(x,y,fbm)=>{const edge=shore(x,y,fbm);if(x>(y<0?110:edge+(y<200?260:20)))return null;const d=x-edge;return d<0?Math.max(-194,-150+d*.5):Math.min(-150+d*.62,-150+90+(d-145)*.3)},
RANGE:(x,y,T,h,fbm)=>{if(y>250)return null;const S=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)};let a=T[0],b=T[1],i=1;while(i<T.length-1&&T[i][1]<y){i++;a=T[i-1];b=T[i]}
  const t=Math.min(1,Math.max(0,(y-a[1])/Math.max(1,b[1]-a[1]))),up=Math.max(0,T[1][1]-y),X=(y>0?0:a[0]+(b[0]-a[0])*t),Z=(y>0?108-y*.15:a[2]+(b[2]-a[2])*t)+110*S(0,260,up)-.45*Math.max(0,up-420),d=x-X,edge=shore(x,y,fbm);
  let g;if(d<0){const w=Math.max(80,X-edge),q=Math.min(1.4,-d/w);g=q<1?-150+(Z+150)*(1-q)**1.35:-150-(q-1)*w*.5;g=Math.max(-194,g+22*fbm(x*.008,y*.008+9,4)*S(0,.15,q)*S(1,.8,q))}
  else g=Z+(80+40*fbm(y*.004+3,1.5,3))*S(0,240,d)-.16*Math.max(0,d-240)+34*fbm(x*.006+20,y*.006,5)*S(40,200,d);
  return g+(h-g)*Math.max(S(430,1000,d),S(-260,10,y))},
// where the old land may be drawn anew. d: metres to the old road
WINDS:true,
// woods of pine, oak and olive with scrub and stones below them, on High and Ultra on a computer only (wild.js; WOODS 'fine': main.js). where the land falls to the sea they open now and then (gap)
WOODS:'fine',LUSH:[[['shrub4','shrub5','shrub6'],1.8,6,40,.5,1.35,110,8,1],[['shrub1','shrub2','shrub3'],.9,6.5,44,.5,1.6,150,13,1],[['rockA','rockB'],.35,6,36,.45,1.4,90,16,1],[['gA','gB','gD'],3,14,44,.8,1.6,95,9,1]],
GROVE:{kinds:[['tree4',2.2,.62,1.3],['tree5',1.1,.45,.95],['tree1',1.5,.55,1.1],['tree2',.9,.6,1.15],['tree3',.5,.6,1.1]],cover:[.24,.38],step:5.7,steep:.63,lo:6.8,land:120,far:800,near:[20,68],gap:.16,edge:.97},
SCRUB:[[['gA','gB','gD'],10,.8,1.6,100,0,70],[['shrub4','shrub5','shrub6'],3.6,.55,1.5,170,0,150,13],[['shrub1','shrub2','shrub3'],2.2,.6,1.9,240,0,190,20]],
WILD_:(x,y)=>y<0||y<160&&x<-180,WILD:(x,y,d)=>y<0?d>60:y<160&&x<-50&&d>130,
MIDDLE:[190,-580],HIDDEN:'lee.js',PLACES:[60,150,230,300,370,430],TWICE:[300],SURVEY:[0,150,280,430],TEST:[70,430,850,1300,1900,2250,...olds([70,330,600,1030])],STOP:old(1178),
PAR:205,PACE,NICO:{FIRST:184,FASTEST:157,SLOWEST:204,NEAR:[158,173],TIGHT:[157,169],DEMO:180,OWN:[1650,2475],RISE:[60,420],TIRE:[2160,3620],MOST:260},
// where the road goes on an endless ride (see close() in world.js): under the headland at its end, round a long bend to the left and out again above
LOOP:{in:old(1196),from:old(1209),tail:[[13,0,.22],[24,-1/220,.12]],lead:[[132,-1/220,.10],[24,.005,.09],[14,.005,.09],[20,0,.10],[12,0,.12]],x:[1,2],cape:true},
shaders(name,s0){const s=air(name,s0,{old:!this.WOODS,low:20,ridges:[4,6.5,9],land:[25,190]});return finish(name,name==='world'?(this.WOODS?crowns(s):s)+LINING:s,numbers('coast'))},
make({RHW,clamp,mix,sst,noise,fbm}){
// ---------- the course: [length, curvature at the end (1/m, + = right), grade at the end]
const COURSE=[...UP.course,[34,0,.12],[28,0,.17],[16,1/44,.17],[50,1/44,.145],[22,0,.16],[46,0,.215],[24,-1/72,.20],[40,-1/72,.16],[22,0,.145],[34,0,.15],[78,0,.225],[18,-1/36,.18],[38,-1/36,.13],[20,0,.15],[34,0,.21],[20,1/38,.17],[80,1/38,.125],[24,0,.15],[40,0,.22],[20,-1/58,.19],[44,-1/58,.155],[22,0,.17],[30,0,.18],[18,-1/64,.165],[14,-1/64,.165],[20,0,.18],[30,0,.165],[62,0,.215],[22,1/70,.19],[4,1/70,.185],[24,0,.18],[60,0,.205],[72,0,.155],[30,0,.23],[70,0,.25]];
const TOP=108;                          // the road starts this high above the level the land was first drawn to, the sea lies 150 m below that level
const JOINT={at:N,x:0,y:0,z:108,h:0};   // the old road stays where it is in the world
const FINISH=N+1088;                      // where a ride ends, still heading into the sun: the road beyond goes over a crest
const PARK=[FINISH+21,-(RHW+1.72)];         // a car waits here, off the road
const tab=(T,s)=>{let i=0;while(i<T.length-2&&s>T[i+1][0])i++;const[a,b]=T[i],[c,d]=T[i+1];return mix(b,d,sst(a,c,s))};
const HILL=[[-2880,.55],[-2740,.42],[-2600,.22],[-2500,.18],[-2420,.55],[-2330,.75],[-2250,.35],[-2150,.3],[-2060,.62],[-1950,.8],[-1840,.45],[-1720,.24],[-1600,.16],[-1420,.14],[-1330,.4],[-1230,.7],[-1130,.42],[-1050,.55],[-960,.75],[-850,.5],[-740,.6],[-640,.3],[-520,.15],[-400,.2],[-310,.5],[-200,.34],[-120,.6],[-40,.95],[0,1],[150,1],[195,.85],[230,.7],[268,.34],[300,.14],[375,.08],[440,.07],[478,.12],[515,.45],[545,1],[620,1],[690,.9],[740,.55],[790,.45],[838,.55],[900,.42],[960,.36],[1010,.22],[1090,.10],[1240,.04]];   // how high the land side stands
const LEDGE=[[-2880,.3],[-2700,.25],[-2620,.7],[-2500,.2],[-2300,0],[-1750,0],[-1650,.6],[-1480,.7],[-1380,0],[-620,0],[-520,.6],[-410,.5],[-330,0],[0,0],[262,0],[292,1],[384,1],[412,0],[835,0],[880,.8],[1040,.7],[1110,.45],[1240,.45]];                                                                                        // how far the seaward side stays level
const hillAt=s=>tab(HILL,s-N),ledgeAt=s=>tab(LEDGE,s-N);
// which side of the upper road the mountain is on: 1 right, -1 left, between them it goes up or down along the road and the ground beside it is level. it stands to the right of the way the road takes on the whole, CALM metres of it taken together, so in a hairpin the sides change. on the old road always right
const CALM=260,H=[];{let h=0,k0=0;for(const[len,k1]of COURSE){const n=Math.round(len);for(let i=0;i<n;i++){H.push(h);h+=mix(k0,k1,sst(0,1,(i+.5)/n))}k0=k1}}
const SIDE=(()=>{const n=N+200,cx=[0],cy=[0],o=new Float32Array(N+1);for(let i=0;i<n;i++){cx.push(cx[i]+Math.sin(H[i]));cy.push(cy[i]+Math.cos(H[i]))}for(let i=0;i<=N;i++){const a=Math.max(0,i-CALM),b=Math.min(n,i+CALM),to=Math.atan2(cx[b]-cx[a],cy[b]-cy[a]);o[i]=Math.cos(H[i]-to)}
  return s=>{if(s>=N-90)return s>=N?1:mix(soft(N-90),1,sst(N-90,N-30,s));return soft(s)};function soft(s){let a=0;for(let j=-16;j<=16;j+=4)a+=o[clamp(Math.round(s)+j,0,N)]/9;return clamp(a*1.35,-1,1)}})();
// ---------- ground shape beside the road: height above the road edge at lateral offset u (right +), at distance s
function profile(s0,u){const s=s0-N;   // counted as on the old road, where the noise began
  const w=RHW+.35;
  if(u>=-w&&u<=w)return -.02-.05*sst(RHW-.05,w,Math.abs(u));
  if(s>=0)return u>0?rises(s,u,s0):falls(s,u,s0);
  const m=SIDE(s0)*Math.sign(u),a=Math.abs(u),k=sst(.02,.55,Math.abs(m)),flat=-.05-.05*Math.min(a-w,3)+.3*fbm(s*.35+7,u*.4,4)*sst(1.5,5,a-w);return mix(flat,m>0?rises(s,a,s0):falls(s,-a,s0),k)}
function rises(s,u,s0){ // cut bank and hillside on the land side. gullies let bands of sun through
    const d=u-RHW-.35,n=fbm(s*.07+3,u*.09,5),r=fbm(s*.31,u*.35+40,4),A=hillAt(s0);
    const gul=1-.93*sst(1,5,d)*(Math.exp(-Math.pow((s-46)/8,4))+Math.exp(-Math.pow((s-487)/7,4))+Math.exp(-Math.pow((s+905)/9,4))+Math.exp(-Math.pow((s+1880)/9,4)));
    const ditch=-.16*Math.exp(-Math.pow((d-.55)/.35,2)),st=(.8+.5*n)*A*gul;
    const hgt=ditch+st*Math.pow(Math.max(0,d-.9),1.12)*(1-.45*sst(6,24,d))+r*.55*sst(.8,3.5,d)*(.4+.6*A)+n*2.4*sst(3,14,d)*A*gul;
    return -.05+hgt}
function falls(s,u,s0){
  const d=-u-RHW-.35,n=fbm(s*.05+90,u*.07,5),r=fbm(s*.35+7,u*.4,4),L=ledgeAt(s0),e=mix(1.3,24,L); // seaward shoulder, then the drop
  return -.05-.05*d*sst(0,1.2,d)*(1-.5*L)-.86*Math.max(0,d-e)*(1+.25*n)+r*.45*sst(1.5,5,d)+n*.8*L*sst(2,8,d)+.16*Math.exp(-Math.pow((d-1.1)/.4,2))}
this.shape={side:SIDE};   // for the builders
return{COURSE,TOP,FINISH,PARK,JOINT,hillAt,ledgeAt,profile}}};
