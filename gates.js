// Gates, the fork and what stands in the way on the snow course: what happens when he comes to one of them, and the line the rival and the autopilot ride. Where they stand is told by the run (RUN.GATES, FORK, BLOCKS: peak-mount.js). a run without them never comes in here
// A gate fills the flow and pays by the chain there is already (Ride.link). one that is missed costs nothing but the chain. for friends nothing is counted: each game counts its own rider
import {RUN,clamp,mix,sst,drop,extra,RHW} from './world.js';
import {dare} from './dare.js';
// the fork he is at, or comes to next: a course may have several (RUN.FORKS)
export const forkAt=s=>RUN.FORKS?RUN.FORKS.find(f=>s<f.to)||null:RUN.FORK;
const {abs,sign,min,max,sqrt}=Math;
const PAYS=30,FILLS=.045,SIDE=.24,G=9.81;   // PAYS: points for a gate, times the chain. FILLS: how much of the flow. SIDE: half his width
// ---------- the line. o: which side of the fork, -1 or 1
let of=null,ways={};const line=o=>{if(of!==RUN.GATES){of=RUN.GATES;ways={}}return ways[o]??=RUN.GATES.filter(q=>!q.way||q.way===o)};
export const along=(s,o)=>{const l=line(o);let i=0;while(i<l.length&&l[i].s<=s)i++;const b=l[i],a=l[i-1];if(!b)return a.u;if(!a)return b.u;const n=min(b.s-a.s,64);return mix(a.u,b.u,sst(0,1,(s-b.s+n)/n))};
// which side he takes: whoever stands clearly on one of them stays there. else the rival on Hard takes the quick one, and the two of them part, now this way, now that
export const side=g=>{const F=forkAt(g.s);if(!F)return 1;if(g.s>F.nose-46&&g.s<F.to&&abs(g.u)>2.2)return sign(g.u);const n=(g.foe?.ride??g.ride??1)+(g.foe?.salt??g.salt??0);return g.alone?(g.foe?.skill==='hard'||n%2?1:-1):n%2?-1:1};
// the place across the course to steer for. it is looked for .7 s ahead, which is what steering takes
export const lead=(g,soon=.7)=>{let u=along(g.s+g.v*soon,side(g));if(g.aside)u=g.aside(u,0);
  // round what stands there, on the side where he is
  for(const b of RUN.BLOCKS||[]){const d=b.s-g.s;if(d<-1||d>g.v*1.9)continue;const r=b.r+SIDE+.75,now=g.u+g.vu*min(.5,d/max(6,g.v))-b.u;if(abs(u-b.u)<r)u=b.u+(sign(now)||1)*r}
  const w=RHW+extra(g.s)-.9;return clamp(u,-w,w)};
// ---------- a brow so sharp that he leaves it by himself: how hard the ground falls away under him, m/s2, against what pulls him down
const bend=g=>(g.path.at(g.s+1.2).g-g.path.at(g.s-1.2).g)/2.4*g.v*g.v;
export const brow=g=>g.s>RUN.GATE+8&&drop(g.s)<=0&&bend(g)>G*1.15;
// in the air the ground goes on falling away or comes up: what the ride itself does not count beyond 3 m/s2
export const falls=g=>{if(drop(g.s)>0)return 0;if(wild(g.s)){const q=(g.path.at(g.s+1).g-g.path.at(g.s-1).g)/2*g.v*g.v;return q-clamp(q,-3,3)}
  const a=bend(g);return a>3?min(a,26)-3:0};
// off a natural lip (RUN.LIPS) and over what lies behind it he flies as a stone does: the ground may fall away and come up again as steeply as it likes
const wild=s=>(RUN.LIPS||[]).some(q=>s>q.s-3&&s<q.s+q.len+70);
// seconds until he is down again, over ground that is no plane
export const until=(g,F)=>{const P=g.path,p=P.at(g.s);let y=g.y,vy=g.vy,s=g.s,t=0,g0=p.g;while(t<4){const g1=P.at(s+=g.v*.05).g;vy+=(wild(s)?(g1-g0)*g.v:clamp((g1-g0)*g.v,-.15,1.3))-F*.05;y+=vy*.05;t+=.05;g0=g1;if(y<=-drop(s)&&(vy<0||drop(s)>0))break}return t};
// ---------- in every step on the snow. says whether he has fallen
export const heads=(g,dt)=>{const s0=g.ps,s1=g.s;
  // up again after a fall: not in the middle of a wood
  if(g.safe>2.3){if(!g.placed){g.placed=true;const F=forkAt(s1);if(F&&s1>F.from-12&&s1<F.to)g.u=g.u>0?F.right:F.left}}else g.placed=false;
  if(!g.alone&&!g.done)for(const q of RUN.GATES){if(q.mark||q.s<=s0||q.s>s1||q.way&&q.way*g.u<0)continue;
    if(abs(g.u-q.u)<q.w+.1){g.run=g.chain?(g.run||0)+1:1;const n=g.link(),pts=PAYS*n;g.score+=pts;g.passes+=pts;g.flow?.add(g,FILLS+.008*min(5,g.run));g.events.push(['heads',g.run,pts])}else if(g.run){g.run=0;g.chain=0}}
  if(g.safe>0||g.done)return false;
  dare(g,s0,s1);   // close past something, and a long time in the air: worth flow (dare.js)
  for(const b of RUN.BLOCKS||[]){const d=b.s-s1;if(d<-2||d>2||g.y+drop(s1)>b.hi)continue;const r=b.r+SIDE,x=g.u-b.u,a=abs(x);if(a*a+d*d>r*r)continue;
    // the rival gives way at the last moment, as he does before everything else
    if(g.alone){g.u=b.u+(sign(x)||1)*r;g.v*=.97;continue}
    // full on, or only brushed: then it costs a quarter of the speed and pushes him off
    if(a<r*.62&&g.v>5){g.was=x;g.tumble();if(g.fall)g.fall.rock={what:{t:'into a tree',r:'into a rock',s:'into the sign',i:'into the ice'}[b.k]};return true}
    if(g.brushed!==b){g.brushed=b;g.v*=.74;g.hit=max(g.hit||0,.6);g.events.push(['knock',.45])}g.u=b.u+(sign(x)||1)*r;g.vu=(sign(x)||1)*max(2.2,abs(g.vu)*.5)}
  return false};
