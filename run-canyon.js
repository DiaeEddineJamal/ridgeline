// The upper run of the coast: a canyon road that comes down from the rim through three hairpins and a gorge, and ends sixty metres before the first metre of the coast road, on the same mountain and under the same sun.
// What a run may hold is told in run-coast.js. Everything here follows from ROAD: change a radius there and cars, events, camera and walls move along. Only Nico's times have to be found again (test/nico.mjs)
import ROCKS from './run-canyon-rocks.js';
import {LINING} from './lining.js';
import {air} from './air.js';
import {crowns} from './wild.js';
import {weather} from './weather.js';
import {finish,numbers} from './finish.js';
import {lay} from './course.js';
import {PACE} from './pace-canyon.js';
const D=Math.PI/180;
// ---------- the road, piece by piece. [length in m, grade]: straight. [radius in m, degrees round, + to the right, grade]: a bend
// the hairpins lie almost flat: whoever has braked for them must not gain speed again halfway round. the fast bends turn by 45 to 55 degrees: in a longer one riders fold up again before its end and are carried out
const ROAD=[
  [90,.20],                                     // 0  the rim, open to the sea on the right
  [85,50,.17],[60,.21],
  [45,-75,.155],[40,.20],                       // 3
  [32,160,.045],[85,.215],                      // 5  the first hairpin: folded up with a slide at its beginning, or a late one all the way
  [30,-165,.045],[110,.22],                     // 7  the second
  [34,150,.05],[55,.205],                       // 9  the third, and the gorge closes in
  [70,-50,.17],[30,.17],[80,45,.17],[130,.215],  // 11 a fast S, and the long straight
  [95,-45,.175],[45,.20],[75,50,.17],[70,.20]]; // 15 the last S, and the line
// ---------- the upper road, added before the first metre of the canyon the game began with, and N metres long. told in pieces as below (course.js)
export const UPPER=[
  [150,.15],[110,-60,.135],[160,.17],                                                     // 0  the line, and a wide bend
  [55,70,.13],[50,-75,.13],[65,.17],[30,165,.045],[115,.185],[32,-160,.045],[95,.18],      // 3  an S, and the first two hairpins
  [180,70,.135],[330,.15],                                                                // 10 the long sweeper, and the long straight
  [60,-65,.135],[45,.16],[58,70,.135],[95,.18],[28,-165,.045],[100,.185],[30,170,.045],[75,.18],[36,-150,.05],[95,.175],   // 12 an S, and three hairpins
  [130,80,.135],[65,.165],[80,-60,.145],[50,.155],[70,65,.14],[200,.17],                   // 22 fast bends, and a straight
  [34,-140,.055],[85,.165],[95,60,.135],[65,.165],[60,60,.135],[100,.15],[85,-45,.145],[128,.14]],   // 28 the last hairpin, and wide bends down to the old start
  UP=lay(UPPER),N=UP.end;
if(N%60)throw new Error('the upper road has to be a multiple of 60 m long, for the light: '+N);
const LEAD=60,EASE=18,EASE0=16;                 // road before the first piece, and over how many metres a bend tightens and a grade changes
const COURSE=[...UP.course,[LEAD,0,.14]],AT=[];{let s=N+LEAD;for(const p of ROAD){const[a,b,c]=p,bend=p.length>2,len=Math.max(bend?EASE+2:EASE0+2,bend?Math.abs(b)*D*a:a),k=bend?Math.sign(b)/a:0,g=bend?c:b,e=bend?EASE:EASE0;COURSE.push([e,k,g],[len-e,k,g]);AT.push({from:s,to:s+len,len,bend,R:a,deg:bend?b:0});s+=len}}
const FINISH=Math.round(AT.at(-1).to);
// the run-out has the shape of the coast's first metres, which it is
COURSE.push([20,0,.12],[40,0,.12],[34,0,.12],[28,0,.17],[16,1/44,.17],[12,1/44,.165]);
const on=(i,t=.5)=>Math.round(AT[i].from+AT[i].len*t),part=x=>Math.round(START+x*(FINISH-START)),START=40,up=(i,t=.5)=>Math.round(UP.at[i].from+UP.at[i].len*t);   // a place on piece i of the road below, on piece i of the upper one (up), 0 at its beginning, 1 at its end. a place at this share of the whole ride
const tight=AT.filter(p=>p.bend&&p.R<50);
const RIGHT=[1.95,1.08,2.6],LEFT=[-1.95,1.08,2.6],BEHIND=[-.70,1.08,2.95],HIGH=[1.2,1.45,2.9];
export default{...weather,
// dry pines and oaks on the ledges, on top of the walls and on the floor, with tufts and thorn scrub below them, on High and Ultra on a computer only (wild.js; WOODS 'fine': main.js). never on rock, and open now and then where the depth begins (gap)
WOODS:'fine',LUSH:[[['gE'],1.8,5,20,.45,.95,65,6,1],[['shrub4','shrub5','shrub6'],1.6,6,40,.5,1.3,110,9,1],[['shrub1','shrub2','shrub3'],.6,6.5,44,.5,1.5,150,15,1],[['gE'],1.6,18,44,.5,1.05,80,9,1]],
GROVE:{kinds:[['tree4',3,.55,1.2],['tree5',.6,.45,.8],['tree1',1,.5,.95],['tree2',.9,.55,1.05],['tree3',.7,.6,1.1]],cover:[.24,.38],step:5.7,steep:.63,lo:6.8,land:120,far:800,near:[20,68],gap:.16,edge:.97,over:16.5},
SCRUB:[[['gE'],1.6,.5,1.05,105,0,80],[['shrub4','shrub5','shrub6'],3,.55,1.4,170,0,150,14],[['shrub1','shrub2','shrub3'],1.6,.6,1.8,240,0,190,21]],
WEATHER:{from:255,odds:{clear:4,wind:4,rain:1.5,storm:1},first:'clear',gale:1.05,sand:true},name:'canyon',EV:.72,N,WINDS:true,title:'Ridgeline',dir:'assets-canyon/',own:/^(far\.bin|rel_|world|probes|clouds\.jpg|air\.dat|p\d\d[._])/,ROAD:AT,
START:[START,20,-.3],ENTRY:'tuck',GUIDED:up(1,.5),OPENING:{up:1.04,back:3.0,level:.6,room:.45},
// only the first sharp bend is announced in words. after that the signs and the shake are enough
BENDS:[UP.at[6]].map(p=>({at:Math.round(p.from-20),end:Math.round(p.to-10),v:.92*Math.sqrt(15*p.R)})),TIPS:[START+20,up(2,.45)],
CARS:[
  {at:300,dir:-1,v:14,col:[.09,.10,.12]},{at:790,dir:-1,v:13,col:[.58,.52,.40]},{at:1120,dir:-1,v:15,col:[.030,.13,.16]},
  {at:1400,dir:1,v:12.5,col:[.52,.21,.025]},{at:1400,dir:-1,v:15,col:[.40,.40,.38]},      // the long straight
  {at:1810,dir:-1,v:14,col:[.34,.045,.028]},{at:2190,dir:-1,v:13,col:[.42,.30,.10]},{at:2500,dir:-1,v:15,col:[.050,.10,.050]},{at:2920,dir:-1,v:14,col:[.16,.035,.05]},{at:3500,dir:-1,v:15,col:[.58,.52,.40]},{at:3690,dir:-1,v:14,col:[.030,.08,.13]},
  {at:on(6,.92),dir:-1,v:13,col:[.34,.045,.028]},      // comes out of the second hairpin
  {at:on(8,.94),dir:-1,v:14,col:[.55,.50,.42]},        // and out of the third
  {at:on(14,.6),dir:1,v:12.5,col:[.030,.08,.13]},     // the long straight in the gorge: one to overtake as another comes up
  {at:on(14,.6),dir:-1,v:15,col:[.05,.10,.06]},
  {at:on(16,.9),dir:-1,v:14,col:[.42,.42,.40]}],
// where one sees 85 m and more (build/sight.mjs). never where a hairpin lets go: a rider comes out of it wide and sees 40 m. never in or right after a bend to the right: whoever is too fast there drifts into the lane that comes up
MEET:[205,300,380,440,790,1000,1100,1200,1300,1400,1500,1810,2010,2190,2360,2450,2550,2640,2900,3000,3190,3350,3500,3650,3710,on(3,.55),on(6,.92),on(8,.94),on(11,.45),on(14,.6),on(15,.3),on(16,.9)],PAIRS:[380,1310,1430,2900,3690,on(14,.6)],FLOCKS:[],
// rockfalls: build/throws.mjs looks for them at the places in FALLS (piece, share of it, side) and writes them down
FALLS:[[3,.65,-1],[9,.4,-1],[9,.65,1],[15,.15,1],[16,.65,1],[17,.15,1]],
EVENTS:{rocks:ROCKS.map(q=>({...q,at:q.at+N})),works:[{at:1290,len:42,u:.75},{at:2890,len:42,u:.72},{at:on(14,.35),len:42,u:.75},{at:on(8,.55),len:42,u:.72}],slow:[{at:1600,v:8},{at:3560,v:8.5},{at:on(3,.8),v:7.5},{at:on(9,.9),v:7}],queue:[{at:1420,len:42},{at:2400,len:42},{at:on(14,.45),len:42}]},
// from the outer side of the road, so that the hairpin ahead stays in the picture
FLY:[[0,RIGHT],[up(5),RIGHT],[up(6,.1),BEHIND],[up(6,.9),BEHIND],[up(7),HIGH],[up(8,.1),BEHIND],[up(9,.5),BEHIND],[up(10,.3),RIGHT],[up(11,.15),RIGHT],[up(11,.4),BEHIND],[up(11,.8),BEHIND],[up(12),RIGHT],[up(15),RIGHT],[up(16,.1),BEHIND],[up(16,.9),BEHIND],[up(17),HIGH],[up(18,.1),BEHIND],[up(20,.9),BEHIND],[up(22),RIGHT],[up(26),RIGHT],[up(27,.3),BEHIND],[up(28,.9),BEHIND],[up(30),RIGHT],[N,RIGHT],[on(4),RIGHT],[on(5,.1),BEHIND],[on(5,.9),BEHIND],[on(6),HIGH],[on(7,.1),BEHIND],[on(9,.9),BEHIND],[on(12),RIGHT],[on(14,.2),RIGHT],[on(14,.6),BEHIND],[on(16),RIGHT]],
MIDDLE:[1300,-700],PLACES:[60,150,230,300,370,430],SURVEY:[0,150,280,430],TEST:[60,430,860,1400,2100,2900,on(5),on(9),on(14)],STOP:FINISH+37,PAR:275,PACE,EVEN:true,LEE:false,HIDDEN:'lee-canyon.js',SHADE:true,GLOOM:.12,
NICO:{FIRST:241,FASTEST:200.5,SLOWEST:270,NEAR:[202,222],TIGHT:[200.5,217],DEMO:228,NERVE:{fear:[.85,-.2],brake:[10.5,8,7],up:1.07},OWN:[part(.41),part(.62)],RISE:[60,450],TIRE:[part(.54),part(.91)],MOST:330},
// for the builder (build/land.mjs): the mountain the upper road comes down from, where the old land lay lower. every stretch of the road stands for a slope that falls the way it says (down), and near ones count for more. above the road the slope rounds off to a ridge. d: metres to the old road, turn: which way the road heads at its first metre
WILD:(x,y,d)=>d>75&&x>560,
RANGE(x,y,T,h,fbm,d,turn){const S=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)};let w=0,z=0,q=0,near=1e9;for(let i=1;i<T.length;i+=2){const t=T[i],X=x-t[0],Y=y-t[1],e=X*X+Y*Y,a=1/(e+90*90)**2.2,f=this.shape.down(Math.max(0,t[3]))+turn;near=Math.min(near,e);w+=a;z+=a*t[2];q-=a*(X*Math.sin(f)+Y*Math.cos(f))}z/=w;q/=w;near=Math.sqrt(near);
  const n=fbm(x*.0042+5,y*.0042,5),m=fbm(x*.011,y*.011+9,4),up=q>0?230*(1-Math.exp(-q*.52/230)):q*.47,far=S(60,260,Math.abs(q));return h+(z+up+(70*n+16*m)*far-h)*S(1200,420,near)*S(75,420,d)*S(560,960,x)},
// the way back to the top (see close() in world.js): on through the tunnel behind the line and to the left, down into the mountain, in one long bend
LOOP:{in:FINISH+70,from:FINISH+93,tail:[[8,0,.12],[24,-1/130,.10]],lead:[[248,-1/130,.10],[26,0,.10],[14,0,.14]],x:[0],far:FINISH+123},
// the shaders of the coast, with what is different up here, and the lining of the tunnel (fsTun).
// steep ground is papered along the road, which draws the picture out where a face runs across it, as inside these bends: there it goes by the distance from the road
shaders(name,s){return finish(name,this.painted(name,s),numbers('canyon'))},
painted(name,s){s=air(name,s,{old:!this.WOODS,low:120,ridges:[4.5,7,10],land:[15,255]});if(name!=='world')return s;if(this.WOODS)s=crowns(s);const swap=(a,b)=>{if(!s.includes(a))throw new Error('canyon: not in the shaders: '+a);s=s.replace(a,()=>b)};
  // slopes across a bend are seen from close by: the ground scan laid on them is bent out of line, or its tiles show. only gently, over tens of metres: a bend steeper than the scan's own scale (1/14 a metre) draws it out into rings
  swap('let q=P/9.;let ga=dpdx(q)*F.cF.w;','let q=P/14.+vec3f(.7*(n1-.5)+.15*(n2-.5),1.6*(big-.5)-.15*(n2-.5),.7*(.5-n1))+.5*P.yzx/14.;let ga=dpdx(q)*F.cF.w;');
  // up here the land is dry earth. the coast's yellow grass begins farther off
  swap('var alb=mix(vec3f(.325,.216,.078),vec3f(.205,.144,.058),sat(n2*.7+big*.6-.15))*(.80+.40*n3);','let dry=smoothstep(900.,250.,d)*.55*(1.-smoothstep(.10,.42,o.a.y));var alb=mix(mix(vec3f(.325,.216,.078),vec3f(.300,.222,.140),dry),mix(vec3f(.205,.144,.058),vec3f(.215,.158,.100),dry),sat(n2*.7+big*.6-.15))*(.80+.40*n3);');
  // and close by it has the colour of the earth beside the road, or the two would part along a line
  swap('N=normalize(N-cd.yzw*(2.3*veg','alb=mix(alb,lum3(alb)*vec3f(1.22,1.02,.78),.85*(1.-.6*veg)*smoothstep(170.,55.,d)*f32(!stk));N=normalize(N-cd.yzw*(2.3*veg');swap('vec3f(1.12,.96,.70),nr*','vec3f(1.12,.96,.70),nr*(1.-.8*smoothstep(170.,55.,d))*');
  // the last value of a point tells what it is: 0 falls away from the road, 1 rises beside it, 2 and more a rock wall: what is over 2 is the way along its foot, which runs shorter than the road inside a bend, and its third value is the colour of its bed
  swap('let ru=vec2f(o.a.x,o.a.z);let P1=o.w;','let wall=o.a.w>1.5;let rise=sat(o.a.w);let ru=vec2f(select(o.a.x,o.a.w-2.,wall),select(o.a.z,o.w.z*1.1,wall));let P1=o.w;');
  swap('(nz-.45)*1.3)*step(0.,o.a.y)','(nz-.45)*1.3)*rise');swap('*(1.-gv)*step(0.,o.a.y)','*(1.-gv)*rise');swap('max(stp*1.25-.12,rk))*step(0.,o.a.y)','max(stp*1.25-.12,rk))*rise');swap('(n2-.5)*2.2)*step(o.a.y,0.)','(n2-.5)*2.2)*(1.-rise)');
  swap(' // right before the camera the same earth',' if(wall){let bd=mix(vec3f(.98,.76,.62),vec3f(1.62,1.50,1.32),o.a.z);alb*=mix(vec3f(1.),bd,smoothstep(.10,.45,1.-G.z));}\n // right before the camera the same earth');
  swap('uv=vec2f(ru.x,P1.z*1.1);ga=vec2f(max(max(abs(gx.x),abs(gy.x)),bl*.22),0.);','let al=abs(ax.x)+abs(ay.x)>=abs(ax.y)+abs(ay.y);uv=vec2f(select(o.a.y,ru.x,al),P1.z*1.1);ga=vec2f(max(select(max(abs(ax.y),abs(ay.y))*F.cF.w,max(abs(gx.x),abs(gy.x)),al),bl*.22),0.);');
  // rock walls are split by their beds and joints (build/rock.mjs). the round stones that the coast sets into its steep earth would repeat on them
  swap('let far_=smoothstep(.55,.10,wide);','let far_=smoothstep(.55,.10,wide)*f32(!wall);');
  // above the walls dry grass takes over from bare earth
  swap('let st=smoothstep(.36,.54,n1+.10*(n2-.5))','let high=rise*smoothstep(7.,14.,d)*f32(!wall);let st=smoothstep(.36,.54,n1+.10*(n2-.5)+.16*high)');swap('alb/=w;nn/=w;','alb/=w;nn/=w;alb=mix(alb,alb*vec3f(.92,.80,.50),high*st*.75);');
  // the tunnel: sprayed concrete with water stains down its walls, none over the vault and no joints (from the stop either would make it a ribbed pipe), nearly smooth, for the sun only grazes it, and lit as it was traced (nothing that moves comes between), a lamp in the crown at every twelfth metre of the road, a front of cut stone, and the earth over it
  return s+LINING},
make({RHW,clamp,mix,sst,noise,fbm}){
const TOP=0,PARK=[FINISH+21,-(RHW+1.72)],JOINT={at:FINISH+60,x:0,y:0,z:108,h:0};
// ---------- the ground beside the road. on the way down the stack the hill is on one side and the drop on the other: which, follows from where the road heads
const H=[];{let h=0,k0=0;for(const[len,k1]of COURSE){const n=Math.round(len);for(let i=0;i<n;i++){H.push(h);h+=mix(k0,k1,sst(0,1,(i+.5)/n))}k0=k1}}
const spot=s=>{let x=0,y=0;for(let i=0;i<s;i++){x+=Math.sin(H[i]);y+=Math.cos(H[i])}return[x,y]},A=spot(on(5,0)),B=spot(on(9,1)),FALL=Math.atan2(B[0]-A[0],B[1]-A[1]),FIRST=H[up(5)]+82*D,SUN=31*D+H[Math.min(H.length-1,JOINT.at)];   // the way the stack goes down, and where the sun is, both as headings of this road
const smooth=(s,f)=>{const i=clamp(Math.round(s),0,H.length-1);let a=0,w=0;for(let j=-24;j<=24;j+=4){a+=f(H[clamp(i+j,0,H.length-1)],i+j);w++}return a/w};
const GORGE=[on(9,.55),on(10,.9)];// up there it cuts through a spur once
const CUT=[up(27,.12),up(27,.38),up(27,.72),up(27,.98)],gorge=s=>s<N?sst(CUT[0],CUT[1],s)*sst(CUT[3],CUT[2],s):sst(GORGE[0],GORGE[1],s);
// how much hill stands on the right (+) or left (-) side, -1 a drop, 1 a wall. in the gorge there is one on both sides, with gaps toward the sun
// the upper road goes round the mountain: at first it falls away to the right of the first legs (FIRST), from the long sweeper on the way it does below (FALL)
const down=s=>s>=N?FALL:mix(FIRST,FALL,sst(up(10,.1),up(10,.95),s)),side=(s,o)=>smooth(s,(h,i)=>mix(-Math.sin(down(i)-h)*o,1,gorge(i)));
const GAP=[[on(10,.6),20],[on(14,.4),48],[on(15,.75),76],[FINISH-46,70],[FINISH+60,110]],gap=(s,o)=>{const i=clamp(Math.round(s),0,H.length-1),t=Math.sin(SUN-H[i])*o;return t<=0?0:Math.max(...GAP.map(([a,w])=>Math.exp(-(((s-a)/w)**4))))*sst(.05,.3,t)};
// how much of a bank is bare rock, 0 to 1: all of it in the gorge, most of it in the stack, less up on the rim. how high it stands before the slope above it begins, and how steep
const STACK=on(4),rock=(s,o)=>sst(.06,.36,side(s,o))*mix(s<N?mix(.5,mix(.35,.95,sst(-.12,.22,fbm(s*.011,8.3,3))),sst(N-20,N-120,s)):mix(.5,.85,sst(STACK-50,STACK,s)),1,gorge(s)),TUNNEL=[FINISH+70,FINISH+142],under=s=>sst(TUNNEL[0]-5,TUNNEL[0]-.6,s)*sst(TUNNEL[1]+5,TUNNEL[1]+.6,s),FOOT=(s,o)=>mix(1.1+1.3*rock(s,o),2.6,under(s));   // under: where a tunnel runs beneath the ground
const bank=(s,o)=>{const n=fbm((s-N)*.021+31*o,4.7,3),k=rock(s,o);return{k,top:mix(mix(6.5,9,k),11,gorge(s)*k)*(1+.55*n),steep:mix(1.25,2.7,k)}};
// how high the rock stands above the road, gaps included. from the last bend to the tunnel no more than a low bank is left of it on the side of the sun, which shines in across the line and the place where he stops. beside the tunnel the ground is as high as its front, and no higher
const brow=(s,o)=>mix(bank(s,o).top,mix(mix(2.4,1,sst(FINISH-110,FINISH-80,s)),7.8,sst(TUNNEL[0]-13,TUNNEL[0]-1,s)),gap(s,o));
const hillAt=s=>Math.max(side(s,1),side(s,-1)),ledgeAt=s=>0;
function profile(s,u){const w=RHW+.35;if(u>=-w&&u<=w)return -.02-.05*sst(RHW-.05,w,Math.abs(u));
  const o=Math.sign(u),d=Math.abs(u)-w,m=side(s,o),n=fbm((s-N)*.05+31*o,d*.07,5),r=fbm((s-N)*.33+7*o,d*.4,4);
  // uphill a ditch, then a cut bank as steep as rock stands, that eases into the slope. downhill a narrow shoulder, then the slope falls away
  const ditch=-.18*Math.exp(-(((d-.7)/.42)**2)),c=Math.max(0,d-FOOT(s,o)),b=bank(s,o),top=brow(s,o),c1=top/b.steep,e=.9,over=c-c1,soft=over>e?over:over<-e?0:(over+e)**2/(4*e),cut=b.steep*(c-soft)+(.42+.1*n)*soft,fall=-(.62+.12*n)*Math.max(0,d-1.4),q=1-.94*gap(s,o),up=c>c1?mix(1,q,sst(0,4,over)):1;
  const slope=m>0?cut*mix(.2,1,sst(.05,.7,m))*up:fall*mix(.3,1,sst(.05,.7,-m));
  return -.05+ditch*sst(-.4,.2,m)-.05*d*sst(0,1.2,d)*sst(.3,-.2,m)+slope+r*.5*sst(1,4,d)+n*1.6*sst(3,14,d)}
this.shape={rock,down,side,gap,bank,brow,FOOT,gorge,under,TUNNEL};   // for the builders
return{COURSE,TOP,FINISH,PARK,JOINT,hillAt,ledgeAt,profile}}};
