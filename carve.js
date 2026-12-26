// How a snowboard rides on snow, on runs that have a gate onto it (RUN.GATE). The board points somewhere, the travel follows it, and the grip decides how fast: so a bend is steered and not pushed, a board that is turned faster than the edge holds skids, and skidding costs speed.
// The plan (board angle and way of travel kept apart, a board thrown across as the brake, deep slow snow beside the piste) after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT. The numbers and the lines are our own: about 2 g on the edge where theirs holds more than 3
import {RUN,RHW,extra,drop,dip,bed,profile as ground,clamp,mix,sst} from './world.js';
import {snowAt,feel} from './snowkind.js';
import {Lean,Will,heavy,firm,reach} from './lean.js';
import {toLip} from './flights.js';
import {laneAt,at as onLane} from './peak-ways.js';
import {free,hill as hillOf,guide,hits,wall as wallOf,INTO} from './peak-ride.js';
const {sin,cos,abs,sign,min,max,sqrt,asin,atan2,exp,PI}=Math,G=9.81,TAU=2*PI,near=a=>a-TAU*Math.round(a/TAU);
// EDGE: how hard the edge holds on a firm piste, m/s2 (19.6 is two g). BITE: how soon the travel follows the board there, a second. BACK: how soon the board lines up again with where he goes. STOP: how hard a board across brakes
const EDGE=22.4,BITE=9,BACK=2,STOP=10.5,QUICK=2.4;
// ACROSS: how far over the board is thrown with the slide key, alone and while steering into it. FAR: farther than this from the fall line nobody can turn: past it lies the way back up the hill
const ACROSS=[1.50,.82],FAR=1.22;
// SOFT: so many metres of deep snow lie beside the piste before it is a fall. NET, WALL: how fast one may come against them, m/s across, and still slide along
export const SOFT=3.6;const NET=6.5,WALL=5;
// AHEAD: while he goes over to the other edge the board is set into the turn a little before its time, so that the force comes with the lean and not a tenth of a second after it
const TAP=.24,AHEAD=.45;
// is he on snow, with the board on it or right over it
export const snowy=g=>!!RUN.GATE&&g.s>RUN.GATE&&!g.wing;
// what lies beside the piste at s, on the side o: how many metres off its edge something stops him, and what it is. RUN.side belongs to the run (peak-side.js)
const stop=(s,o)=>RUN.side?.(s,o)||null;
// what stands on the land and is hard: trunks and boulders, [x, y, reach, top, r], as main.js finds them (RUN.found). kept in squares of 8 m
let posts=new Map();export const stand=l=>{posts=new Map();for(const T of l||[]){const k=Math.floor(T[0]/8)*4096+Math.floor(T[1]/8);posts.has(k)?posts.get(k).push(T):posts.set(k,[T])}};
// those within some eight metres of a place, for the camera (film.js)
export const around=(x,y)=>{if(RUN.hardNear){const l=[];RUN.hardNear(x,y,T=>{l.push(T)});return l}const l=[],a=Math.floor(x/8),b=Math.floor(y/8);if(posts.size)for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)l.push(...posts.get(i*4096+j)||[]);return l};
const against=(x,y,z)=>{if(!posts.size)return null;const a=Math.floor(x/8),b=Math.floor(y/8);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(const T of posts.get(i*4096+j)||[])if(Math.hypot(T[0]-x,T[1]-y)<min(T[4]??T[2],.9)+.18&&!(T[3]<z+.25))return T;return null};
export class Carve{
  constructor(g){this.yaw=g.slip||0;this.way=asin(clamp(g.vu/max(g.v,1),-.98,.98));this.rate=0;this.a=0;this.drag=0;this.skid=0;this.side=1;this.over=0;this.strain=0;this.deep=0;this.load=0;this.let=9;this.was=false;this.kind=snowAt(g.s,g.u);this.hand=0;this.steer=0;this.stop=0;this.rough=0;this.tilt=new Lean();this.will=new Will();this.wound=0;this.bank=0;this.old=g.lean||0}
  // the keys, before the ride makes anything of them. tuck: whether he is folded up. he has let go of it: how long ago, for the push off a ramp
  keys(g,inp,dt){if(this.was&&!inp.tuck)this.let=0;else this.let+=dt;this.was=!!inp.tuck}
  // how fast he can turn the board at this speed, radians a second. sooner than the edge can follow at full key, so that all of it can be had
  static turn(v,tuck){return min(QUICK,1.40*EDGE/max(v,4))*mix(1,.64,tuck)}
  // one step: the board, then the way he goes. held: thrown across, 1 to the right, -1 to the left, 0 not. gives back what the ride adds to its speed across the path
  force(g,dt,steer,held,p,flies){this.hand=steer;const v=max(g.v,1.5),k=p.k,o=this,S=o.kind=snowAt(g.s,g.u),off=max(0,abs(g.u)-RHW-extra(g.s)),beside=o.deep=sst(0,1.1,off);
    let w=clamp(asin(clamp(g.vu/max(g.v,.5),-.985,.985)),-1.3,1.3);// where all is ground the hill pulls whichever way it falls (peak-ride.js). f: straight down, w0: where the snow leads whoever does nothing, both from the line
    const all=free(g),H=all?hillOf(g,p,w,flies):null,go=v*cos(w)/max(.6,1-k*g.u);let f=0,w0=0;if(H){o.pull=H[0]+(RUN.quick?.(g.s,g.u)||0);o.down=(o.down??H[2])+(H[2]-(o.down??H[2]))*(1-exp(-9*dt));f=o.down*sst(.05,.16,H[3]);w0=o.lead=guide(g,o.down,H[3])}const turn_=H?H[1]:0,hill=H?0:max(0,G*(p.g+dip(g.s))*2.9*(RUN.PULL||1)-(RUN.hold?.(g.s,p.g,g.u)||0)),loose=max(S.loose,beside),ice=S.ice*(1-beside);
    // ice holds half and lets go late, loose snow gives way softly and catches him again
    const hold=EDGE*(1-.50*ice)*(1-.20*loose)*(1-.22*beside)*mix(1,.62,g.tuck),bite=BITE*(1-.42*ice)*(1-.36*loose),brake=STOP*(1-.45*ice)*(1+.12*loose);
    // how far he leans over: the one spring that board, body and picture follow (lean.js). in the air there is no edge to lean on
    const l=o.tilt.step(o.will.step(flies?.12*steer:steer,dt),dt,heavy(v));o.bank=l*reach(.82*Carve.turn(v,g.tuck)*v,hold);
    // a board and two bent knees that are pressed into a turn are wound up like a spring. letting go of that edge gives it back: it throws him over to the other side and a little ahead
    let gives=0;{const press=min(1.2,max(0,o.load/G-1));o.wound=min(.6,o.wound+(flies?0:press*1.4*dt))*exp(-.35*dt);if(!flies&&o.wound>.01&&(o.will.x*l<0||abs(o.will.x)<.5*abs(l))){const m=o.wound*(1-exp(-10*dt));o.wound-=m;o.tilt.v+=sign(o.will.x-l)*m*.9;gives=.9*m*sst(5,12,v)/max(dt,1e-4)}}
    if(flies){o.yaw+=near(w-o.yaw)*(1-exp(-4*dt));o.rate=0;o.a=0;o.drag=0;o.way=w;o.skid*=exp(-8*dt);o.strain=0;return 0}
    let skew=near(o.yaw-w);o.over+=((held?1:0)-o.over)*(1-exp(-(held?13:7)*dt));
    // the board. with the slide key it swings across the way he goes, the more he steers into it the less far: a turn cut short instead of a stop
    // it takes him nearly half a second: hips and shoulders have to come round first
    if(held){const into=clamp(steer*held,0,1),to=held*mix(ACROSS[0],ACROSS[1],into),r=clamp((to-skew)*7,-5.2,5.2);o.rate+=(r-o.rate)*(1-exp(-13*dt))}
    else{const lim=1-sst(FAR-.42,FAR,(o.yaw-f)*sign(l)),want=(l+AHEAD*o.tilt.v/(BITE+BACK))*Carve.turn(v,g.tuck)*lim-BACK*skew*(1+2.4*sst(.35,.9,abs(skew)))*(1-.45*S.ice)-sin(o.yaw-w0)*(.22+.50*(1-min(1,abs(l))));o.rate+=(want-o.rate)*(1-exp(-40*dt))}
    // both angles are counted from the way the piste goes, which turns away under him in a bend
    o.yaw+=(o.rate-k*go)*dt;skew=near(o.yaw-w);if(abs(skew)>1.54){skew=1.54*sign(skew);o.yaw=w+skew}
    // the edge holds square to the board: along the way he goes that brakes, across it it turns him
    const c=cos(skew),z=abs(sin(skew)),deep=feel(g.s,g.u,v),N=firm(v*bite*z,hold*1.09)+deep.push*z,side=N*max(c,0)*sign(skew);
    o.a=side;o.strain=.55*sst(.86,1.05,v*bite*z/hold)*(.35+.65*ice)*(1-o.over)*sst(6,12,v);o.load=N;
    w=clamp(w+((side-hill*sin(w)+turn_)/v-k*go)*dt,-1.3,1.3);o.way=w;
    o.skid=clamp(sst(.16,1.05,abs(skew))*sst(1.5,5,v),0,1);if(abs(skew)>.1)o.side=sign(skew);
    // what slows him: the board askew, less of the slope when he goes across it, and the snow he has to push aside, the more the deeper he lies in it (snowkind.js, feel). it also gives a skidding board a wall to lean on. ice hardly brakes at all
    o.drag=min(N,brake)*z*mix(.5,1,sst(.10,.45,z))+hill*(1-cos(w))+deep.drag-.45*ice+beside*(1.4+.13*v)*sst(2.5,6,v)-gives;
    return (v*sin(w)-g.vu)/dt}
  // metres beyond what he may ride on, more than .2 is a fall. beside the piste there is deep snow first; what stands there stops him or throws him
  beside(g){this.into='';
    if(free(g)){if(abs(g.u)>RUN.reach&&!g.done){this.into='over the rim';return 1}const q=hits(g);if(q&&q!=='brush'){this.into=INTO[q]||'into a rock';return 1}const n=wallOf(g);if(n>0){if(n>8.5&&!g.alone&&!(g.safe>0)&&!g.done){this.into=RUN.what(g.s,g.u)===4?'into the rock':'into the snow wall';return 1}/* along it he slides */g.v=max(3,g.v-n*.35);g.vu*=.4;this.yaw*=.5;if(!this.stop){g.hit=max(g.hit||0,.10+.05*n);if(!g.alone)g.events.push(['knock',min(1,.1*n)])}this.stop=1}else this.stop=0;return-1}const o=sign(g.u),t=abs(g.u)-RHW-extra(g.s);if(t<=0){this.stop=0;return-1}const q=stop(g.s,o),out=g.vu*o;
    if(q&&t>q.at+.25&&out<(q.kind==='net'?NET:WALL)&&!g.air&&!g.done){g.vu=-o*min(7,6*(t-q.at));return-1}if(q&&t>q.at&&out>0){if(out>(q.kind==='net'?NET:WALL)&&!g.done){this.into=q.kind==='net'?'into the net':'into the snow wall';return 1}g.u=o*max(RHW+extra(g.s)+q.at,abs(g.u)-.05);g.vu=-.22*g.vu;/* never more than a hand in one step: up on a wall a metre to the side is three down */g.v=max(3,g.v*(1-.05*out));this.yaw*=.4;if(!this.stop){g.hit=max(g.hit||0,.10+.07*out);if(!g.alone)g.events.push(['knock',min(1,.12*out)])}this.stop=1;return-1}
    if(!q||t<q.at-.4)this.stop=0;if(t>SOFT)return 1;
    if(posts.size&&!g.alone){const r=g.root().P,T=against(r[0],r[1],r[2]);if(T&&!g.done&&!(g.safe>0)){this.into=/^boul/.test(T[5])?'into a rock':'into a tree';return 1}}return-1}
  // how the ride looks to everybody who asks: picture, tracks, spray, sound
  show(g,dt){const a=this.a;g.acc=a;this.old+=(clamp(atan2(a,G),-1.02,1.02)*(1-.75*this.skid)-this.old)*(1-exp(-11*dt));g.lean=mix(clamp(this.bank,-1.02,1.02),this.old,this.over);g.slip=this.way;g.slideW=this.skid;if(this.skid>.02&&g.moves.state==='tuck')g.moves.clip=this.side<0?1:0}
  // how far the board points away from where he goes. gone soon once he hangs under the wing
  aside(g){return near(this.yaw-this.way)*(g.wing?exp(-5*g.wing.t):1)}
  // whoever films him on snow stands a little inside of the bend, out of the spray, and tips no more than ten degrees. he follows with some weight, so that the mountain stays calm and the rider moves in the picture
  film(g,c,dt){const n=this.lens=(this.lens||0)+(Math.tanh(g.lean*1.2)*(1-this.over)-(this.lens||0))*(1-exp(-2.4*dt)),on=c.lv*(1-(c.fly||0));this.cu??=c.u;const side=clamp(g.path.at(g.s+4).k*44,-1,1);const m_=RUN.lane&&g.s>RUN.GATE?RUN.lane(g.s,g.u).c:0,in_=clamp(g.u-m_,-14,14);this.cu+=(g.u-in_*.06+g.vu*.105+.7*n-.5*side-this.cu)*(1-exp(-6*dt));c.u=mix(c.u,this.cu,on);c.roll=clamp(c.roll,-.17,.17);c.back+=.35*abs(n)*on*(1-exp(-2.6*dt))}
  // the push off a ramp: folded up until just before the lip and then up, all at once. the later the better, but not after it. m/s more than the ramp gives, and only as much as leaves him snow to come down on
  push(g,up){if(this.let>.25||!up)return 0;const x=mix(1.5,1,this.let/.25),T=(up+x+sqrt((up+x)**2+2*8.6*1.4))/8.6,room=toLip(g.s)-12-g.v*T;return x*sst(0,8,room)}
}
// ---------- whoever rides it by himself: the rival, the rider behind the menu, and friends of nobody. he looks half a second ahead at the line he wants and turns the board so that the way he goes passes through it.
// g.zeal: how hard he rides, 0 to 1: calm, that is wide turns and up on the board, or straight and folded up
// SOON: a body takes its time to lean over (lean.js), so he steers for where he will be by then and not for where he is. MORE: and asks for a little more than he needs, as everybody does who throws himself into a turn
const SOON=.25,MORE=.3;
// how hard the way he takes bends at metre x: the line, and his lane on it
const bendAt=(g,x)=>{const k=g.path.at(x).k;if(!RUN.LANES||x<RUN.GATE)return k;const L=laneAt(x,g.lane_||0);return k+onLane(L,x,4)};
export const carver=(g,dodge)=>{const P=g.path,v=g.v,z=g.zeal??.72,C=g.edge,l=C&&!g.air?C.tilt.x:0,w0=C?C.way:asin(clamp(g.vu/max(v,1),-.98,.98)),w=clamp(w0+(l*.82*Carve.turn(v,g.tuck)-P.at(g.s+v*SOON*.5).k*v)*SOON,-1.2,1.2),s=g.s+v*cos(w0)*SOON,u0=g.u+v*sin((w0+w)/2)*SOON,H=RHW+extra(s),L=min(H-2.1,6);
  let km=0;for(let a=0;a<v*2.2;a+=5){const k=bendAt(g,s+a);if(abs(k)>abs(km))km=k}
  const far=max(8,v*.62),swing=mix(4.2,.55,z)*(1-sst(.004,.014,abs(km)))*sst(0,60,s-RUN.GATE)*sst(8,75,toLip(s));
  const line_=x=>{const k=P.at(x).k,b=sst(.004,.016,abs(k));let a=clamp(mix(0,sign(k)*L*.62,b)+swing*sin(TAU*x/88),-L,L);if(g.aside)a=g.aside(a,b);if(dodge)a=dodge(g,a);if(g.keep)a=g.keep(a);return clamp(a,.9-H,H-.9)},line=line_(s+far),to=atan2(line-u0,far);
  // the turn that takes him there, with the bend of the piste itself, and what he has to give to have it: the board turns back by itself
  const k=bendAt(g,s+v*.16),S=snowAt(s+v*.3,u0),need=2*sin(near(to-w))/far*v*1.15+k*v*cos(w),W=Carve.turn(v,g.tuck);let steer=(need*(BITE+BACK)/BITE+.3*sin(w-(C?.lead||0)))/W;steer=clamp(steer+MORE*(steer-l),-1,1);
  // too fast for a bend that comes: up on the board, and if that is not enough, across with it
  const hold=EDGE*(1-.5*S.ice)*(1-.2*S.loose)*.80;let slide=false,free=true,kk=km;for(let a=0;a<v*2.4;a+=6){const k=bendAt(g,s+a),m=sqrt(hold*mix(.82,1,z)/max(1e-4,abs(k)));if(v>m){const b=(v*v-m*m)/2/max(a,4);if(b>(g.held?1.8:4.2)&&v>12){slide=true;kk=k;break}if(v>m*mix(.93,.86,g.tuck))free=false}}
  const tuck=free&&!slide&&abs(steer)<(g.tuck>.5?.62:.42)&&v<mix(21,42,z);if(slide)steer=clamp(steer+.35*sign(kk),-1,1);
  return{steer,slide,tuck,side:sign(slide?kk:steer)||1,to:steer,line,need:v*v*abs(k),free,sure:slide}};
// how much higher than the piste he stands beside it, on what lies there
export const bank=g=>{if(!snowy(g)||g.fall||RUN.lay)return 0;const t=abs(g.u)-RHW-extra(g.s);return t>0?ground(g.s,g.u)+drop(g.s)-bed(g.s,g.u):0};
