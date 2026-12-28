// How a board rides a mountain that is all ground (RUN.lay): which way the hill pulls and how hard, when he leaves the ground and how he flies, what he runs into, where the world ends, and where he gets up again. game.js and carve.js ask here on such a run and nowhere else
// The ground has one height at every place (peak-ground.js) and he goes by it wherever he is, so no piste holds him: he falls by hitting something, by a landing nobody could stand, or by riding off the rim
import {RUN,RHW,clamp,mix,sst,drop,bed,extra,tiltAt} from './world.js';
import {flightAt,toLip} from './flights.js';
import {snowAt} from './snowkind.js';
const {abs,min,max,sin,cos,atan,atan2,hypot,sqrt,sign,floor}=Math,G=9.81,FALL=8.6;
export const free=g=>!!RUN.lay&&g.s>=RUN.GATE;
// ---------- the pull of the hill. a real slope pulls less than the ride does (2.9 times), and a steep one is not the quicker by as much as it is steeper: a face as steep as a wall counts as a steep slope and no more. going up only the real weight holds him back, so a bump does not stop him, and a wall does
const EVEN=.165,AT=.29,KEEP=.42,MOST=.30,HARD=2.9,UP=1.2;
export const pulls=m=>min(m,EVEN+KEEP*(m-AT),MOST);
// at the way he goes, w radians to the right of the line: [m/s2 along it, m/s2 to its right, which way is straight down, radians, how steep it is]
// in the air it is the line that pulls, as steep as the course runs there: he keeps what he took off with
const o_=[0,0,0,0],LINE=[0,0];export const hill=(g,p,w,flies)=>{LINE[0]=-p.g;const[a,b]=flies?LINE:tiltAt(p,g.s,g.u),m=hypot(a,b);if(m<1e-5){o_[0]=o_[1]=o_[2]=o_[3]=0;return o_}
  const S=sin(w),C=cos(w),P=G*HARD*(RUN.PULL||1)*mix(m,pulls(m),sst(RUN.GATE,RUN.GATE+30,g.s))/m,down=-(a*C+b*S);o_[0]=down>=0?P*down:G*UP*down/sqrt(1+m*m);o_[1]=P*(a*S-b*C);o_[2]=clamp(atan2(-b,-a),-1.25,1.25);o_[3]=m;return o_};
// where the snow leads whoever only stands on his board: along the lane while he is on one, else straight down the hill
export const guide=(g,f,m)=>{const L=RUN.lane(g.s,g.u),k=sst(-1.5,1.5,L.ins);return mix(f*sst(.05,.16,m),atan(L.tan),k)};
// ---------- up and down. how high the ground is in the world, with what is built on it
export const groundAt=(g,s,u)=>g.path.at(s).z-drop(s)+bed(s,u)+(g.ramps?.high(s,u)||0);
// how fast it rises under him, m/s
export const climb=(g,p=g.path.at(g.s))=>{const[a,b]=tiltAt(p,g.s,g.u),vs=sqrt(max(0,g.v*g.v-g.vu*g.vu));return a*vs+b*g.vu};
const ahead=(g,t)=>{const p=g.path.at(g.s),vs=sqrt(max(0,g.v*g.v-g.vu*g.vu))/max(.6,1-p.k*g.u);return[g.s+vs*t,g.u+g.vu*t]};
// the ground falls away faster than he does: in a sixth of a second he would be a hand's breadth over it. the knees take what is less
// g.rise: how fast he himself goes up or down, m/s. it follows the ground, but down no quicker than knees and weight can press him onto it: at an edge the ground is gone and he goes on as he was
const SOON=.16,GAP=.075,PRESS=45,BLINK=.38;
export const leaves=(g,dt)=>{const r=g.ramps,c=climb(g);g.rise=g.rise===undefined||c>g.rise?c:max(c,g.rise-PRESS*dt);if(r?.on(g.s,g.u))return false;const vz=g.rise,z=groundAt(g,g.s,g.u),[s,u]=ahead(g,SOON);if(r?.on(s,u))return false;const gap=z+vz*SOON-FALL*SOON*SOON/2-groundAt(g,s,u);if(gap<=GAP||gap>12)return false;   // more than that is the edge of a cliff: he rides right up to it, and there the wing opens (edged)
  // a hop shorter than a blink stays in the knees
  for(let t=.2;t<BLINK+.01;t+=.06){const[s,u]=ahead(g,t);if(z+vz*t-FALL*t*t/2<=groundAt(g,s,u))return false}return true};
// one step in the air, reckoned in the world: he falls as a stone does whatever lies under him. s0, u0: where he was
export const falls=(g,dt,s0,u0)=>{const P=g.path,p=P.at(g.s);g.vz??=g.vy+climb(g,p);const z=P.at(s0).z+bed(s0,u0)+g.y+g.vz*dt-FALL*dt*dt/2;g.vz-=FALL*dt;g.y=z-p.z-bed(g.s,g.u);g.vy=g.vz-climb(g,p)};
// seconds until he is down, over the ground as it lies along his way
export const until=(g,F=FALL)=>{const p=g.path.at(g.s),vs=sqrt(max(0,g.v*g.v-g.vu*g.vu))/max(.6,1-p.k*g.u);let z=p.z+bed(g.s,g.u)+g.y,vz=g.vz??g.vy+climb(g,p),s=g.s,u=g.u,t=0;while(t<6){vz-=F*.05;z+=vz*.05;t+=.05;s+=vs*.05;u+=g.vu*.05;if(z<=g.path.at(s).z-drop(s)+bed(s,u)&&t>.06)break}return t};
// how hard he comes down, square to the ground, m/s. ROUGH: from the first number on it is a rough landing, from the second nobody stands it, on bare rock much sooner. SOFT: loose snow takes so much of it.
// one pair for a jump, a cliff and a fall out of the wing: his legs do not know where he fell from. 20, for the great cornices of the red way put whoever rides them well down with 18 to 19.7
export const ROUGH=[15,20],ROCKY=[3,7],SOFT=1.5;
export const stands=(hard,s,u)=>{const L=RUN.what?.(s,u)===4?ROCKY:ROUGH,soft=L===ROUGH?SOFT*snowAt(s,u).loose:0;return hard>L[1]+soft?2:hard>L[0]+soft?1:0};
export const blow=(g,vy)=>{const[a,b]=tiltAt(g.path.at(g.s),g.s,g.u);return-vy/sqrt(1+a*a+b*b)};
export const lands=(g,vy)=>stands(blow(g,vy),g.s,g.u);
// over the edge of a cliff: he was on the ground and is high over it now, right before or behind the metre of a lip. there the wing opens by itself
export const edged=g=>!g.wing&&!g.crash&&(toLip(g.s)<70||!!flightAt(g.s)&&g.s-flightAt(g.s).lip<40)&&g.y+drop(g.s)>14;
// on the level and in hollows he pushes himself along: nobody stands still because the snow is flat. m/s2
export const skates=(g,slide)=>slide||g.done?0:4.5*sst(8,5,g.v)*(1-sst(.12,.45,climb(g)/max(g.v,2)));
// ---------- what stops him
const SIDE=.24;
// says what he has run into, 'brush' if he only touched it, or nothing. full on is a fall, on its outer side it costs him speed and pushes him off
export const hits=g=>{if(!RUN.hardNear||g.done||g.safe>0)return null;const p=g.path.at(g.s),S=sin(p.h),C=cos(p.h),x=p.x+C*g.u,y=p.y-S*g.u,z=p.z+bed(g.s,g.u)+g.y;let what=null;RUN.hardNear(x,y,T=>{const dx=x-T[0],dy=y-T[1],r=T[2]+SIDE;if(dx*dx+dy*dy>r*r||T[3]<z+.25)return;
    // how far beside its middle he goes by, seen along his way
    const h=p.h+g.slip,cx=dx*cos(h)-dy*sin(h),fw=dx*sin(h)+dy*cos(h);if(g.alone){g.u+=(sign(cx)||1)*.05;g.v*=.995;return false}
    if(abs(cx)<r*.62&&fw<.2&&g.v>5){what=T[5];return false}
    const out=sign(dx*C-dy*S)||1;g.u+=out*(r-hypot(dx,dy)+.02);if(g.brushed!==T){g.brushed=T;g.v*=.78;g.hit=max(g.hit||0,.6);g.events.push(['knock',.45])}g.vu=out*max(1.8,abs(g.vu)*.4);what='brush';return false});return what};
export const INTO={tree:'into a tree',rock:'into a rock',ice:'into the ice',needle:'into the rock',house:'into a house',pylon:'into a pylon'};
// a step in the ground too sudden to ride up: the wall of a cut, the foot of a rock. along it he slides, straight into it he falls. gives how hard he comes against it, m/s, or 0
export const wall=g=>{if(g.air||g.wing||g.v<4)return 0;const p=g.path.at(g.s),[a,b]=tiltAt(p,g.s,g.u),w=asin_(g),vs=cos(w),d=.75,s=g.s+vs*d,u=g.u+sin(w)*d,here=(a*vs+sin(w)*b)*d,z=bed(g.s,g.u)-drop(g.s)+p.z,up=g.path.at(s).z-drop(s)+bed(s,u)-z-here;if(up<.62)return 0;
  const[c,e]=tiltAt(g.path.at(s),s,u),m=hypot(c,e)||1,n=(vs*c+sin(w)*e)/m;return n>.05?g.v*n:0};
const asin_=g=>Math.asin(clamp(g.vu/max(g.v,1),-.98,.98));
// ---------- where he gets up again: on the lane if one is near, else on the nearest place that is not steep and has nothing standing on it, never on rock
export const upAt=(g,s,u)=>{const L=RUN.lane(s,u);if(L.ins>-24)return clamp(u,L.c-L.w*.5,L.c+L.w*.5);const p=g.path.at(s);for(let d=0;d<24;d+=2)for(const o of[-1,1]){const x=clamp(u+o*d,-RUN.reach+20,RUN.reach-20),[a,b]=tiltAt(p,s,x);if(hypot(a,b)>.75||RUN.what(s,x)===4)continue;let ok=true;for(const e of[0,5,10,16,23]){const q=g.path.at(s+e);RUN.hardNear(q.x+cos(q.h)*x,q.y-sin(q.h)*x,T=>{if(hypot(T[0]-q.x-cos(q.h)*x,T[1]-q.y+sin(q.h)*x)<T[2]+2){ok=false;return false}})}if(ok)return x}return L.c};
// the frame of the ground under him: how it rises ahead and to the right, eased, for a board bridges what is smaller than it
export const lie=(g,dt)=>{const[a,b]=tiltAt(g.path.at(g.s),g.s,g.u),q=g.lies;if(!q||!(dt>0)||dt>.2){g.lies=[a,b];return}const k=1-Math.exp(-dt*22);q[0]+=(a-q[0])*k;q[1]+=(b-q[1])*k};
