// Gates, the fork and what stands in the way on the snow course: what happens when he comes to one of them, and the line the rival and the autopilot ride. Where they stand is told by the run (RUN.GATES, FORK, BLOCKS: peak-mount.js). a run without them never comes in here
// A gate fills the flow and pays by the chain there is already (Ride.link). one that is missed costs nothing but the chain. for friends nothing is counted: each game counts its own rider
import {RUN,clamp,mix,sst,drop,extra,RHW} from './world.js';
import {laneAt,at as onLane,choiceAt,CHOICES,lane} from './peak-ways.js';
// the fork he is at, or comes to next: a course may have several (RUN.FORKS)
export const forkAt=s=>RUN.FORKS?RUN.FORKS.find(f=>s<f.to)||null:RUN.FORK;
const {abs,sign,min,max,sqrt}=Math;
const PAYS=30,FILLS=.045,SIDE=.24,G=9.81;   // PAYS: points for a gate, times the chain. FILLS: how much of the flow. SIDE: half his width
// ---------- the line. o: which side of the fork, -1 or 1
// r: on which of the lanes, -1 left, 0 middle, 1 right (peak-ways.js). told as metres to the right of the line
let of=null,ways={};const line=(o,r)=>{if(of!==RUN.GATES){of=RUN.GATES;ways={}}return ways[r?r+':':o]??=RUN.GATES.filter(q=>(q.r||0)===r&&(!q.way||q.way===o))};
const off=(q,L)=>q.o??q.u,run=(s,o,r)=>{const l=line(o,r);let i=0;while(i<l.length&&l[i].s<=s)i++;const b=l[i],a=l[i-1];if(!b)return off(a);if(!a)return off(b);const n=min(b.s-a.s,64);return mix(off(a),off(b),sst(0,1,(s-b.s+n)/n))};
export const along=(s,o,r=0)=>{if(!RUN.LANES)return run(s,o,0);const L=laneAt(s,r);return onLane(L,s,0)+(L.r===r?run(s,o,r):run(s,o,0))};
// ---------- which way somebody takes who rides by himself, at every choice there is: the player's autopilot one, the rival mostly another. whoever is well on a lane stays there. g.routes {summit: -1, ...}: told by whoever sets him off
const SAID=/[?&]ways=([-\d,]+)/.exec(globalThis.location?.search||'')?.[1].split(',').map(Number);   // &ways=-1,0,1,0 in the address: for tests and pictures
const pick=(g,c,i)=>{if(SAID)return SAID[i]||0;if(g.routes&&g.routes[c.id]!==undefined)return g.routes[c.id];const f=g.foe;if(g.alone&&!f)return 0;const q=f||g,n=(q.ride||1)*5+(q.salt||0)*3+i*7,a=((n*2654435761>>>8)%3+3)%3;return(f?(a+1+(n>>1&1))%3:a)-1};
export const wayOf=g=>{const c=RUN.LANES&&choiceAt(g.s);if(!c||g.s<c.at)return g.lane_=0;const i=CHOICES.indexOf(c),k=g.picked;if(!k||k[0]!==c.id||k[2]!==(g.foe||g).ride)g.picked=[c.id,pick(g,c,i),(g.foe||g).ride];if(g.s>c.at+190){const L=lane(g.s,g.u);if(L.ins>-14)g.picked[1]=L.r}return g.lane_=g.picked[1]};
// the line he rides: along his lane, and from one to the next over the open land between them
const CROSS=130,his=(g,s)=>{const r=wayOf(g),o=side(g);if(!RUN.LANES)return along(s,o);const c=choiceAt(s);if(!c||s<c.at)return along(s,o,0);const i=CHOICES.indexOf(c),k=i&&CHOICES[i-1].to===c.at?CHOICES[i-1]:null;if(k&&s<c.at+CROSS){const was=g.came??=0;return mix(along(s,o,was),along(s,o,r),sst(c.at,c.at+CROSS,s))}return along(s,o,r)};
const mind=g=>{if(!RUN.LANES)return;const c=CHOICES.find(c=>c.id==='saddle');if(g.s<c.at-4&&g.s>c.at-60)g.came=lane(g.s,g.u).r};
// which side he takes: whoever stands clearly on one of them stays there. else the rival on Hard takes the quick one, and the two of them part, now this way, now that
export const side=g=>{const F=forkAt(g.s);if(!F)return 1;const x=g.u-(RUN.mid?.(g.s)||0);if(g.s>F.nose-46&&g.s<F.to&&abs(x)>2.2&&abs(x)<20)return sign(x);const n=(g.foe?.ride??g.ride??1)+(g.foe?.salt??g.salt??0);return g.alone?(g.foe?.skill==='hard'||n%2?1:-1):n%2?-1:1};
// the place across the course to steer for. it is looked for .7 s ahead, which is what steering takes
export const lead=(g,soon=.7)=>{mind(g);let u=his(g,g.s+g.v*soon);if(g.aside)u=g.aside(u,0);
  // round what stands there, on the side where he is
  for(const b of RUN.BLOCKS||[]){const d=b.s-g.s;if(d<-1||d>g.v*1.9)continue;const r=b.r+SIDE+.75,now=g.u+g.vu*min(.5,d/max(6,g.v))-b.u;if(abs(u-b.u)<r)u=b.u+(sign(now)||1)*r}
  if(RUN.lay)return u;const w=RHW+extra(g.s)-.9;return clamp(u,-w,w)};
// ---------- a brow so sharp that he leaves it by himself: how hard the ground falls away under him, m/s2, against what pulls him down
const bend=g=>(g.path.at(g.s+1.2).g-g.path.at(g.s-1.2).g)/2.4*g.v*g.v;
export const brow=g=>g.s>RUN.GATE+8&&drop(g.s)<=0&&bend(g)>G*1.15;
// in the air the ground goes on falling away or comes up: what the ride itself does not count beyond 3 m/s2
export const falls=g=>{if(drop(g.s)>0)return 0;if(wild(g.s)){const q=(g.path.at(g.s+1).g-g.path.at(g.s-1).g)/2*g.v*g.v;return q-clamp(q,-3,3)}
  const a=bend(g);return a>3?min(a,26)-3:0};
// off a natural lip (RUN.LIPS) and over what lies behind it he flies as a stone does: the ground may fall away and come up again as steeply as it likes
const wild=s=>(RUN.LIPS||[]).some(q=>s>q.s-3&&s<q.s+q.len+70);
// seconds until he is down again, over ground that is no plane
export const until=(g,F)=>{const P=g.path,p=P.at(g.s);let y=g.y,vy=g.vy,s=g.s,t=0,g0=p.g;while(t<4){const g1=P.at(s+=g.v*.05).g;vy+=(wild(s)?(g1-g0)*g.v:clamp((g1-g0)*g.v,-.15,1.3))-F*.05;y+=vy*.05;t+=.05;g0=g1;if(y<=-drop(s)&&vy<0)break}return t};
// ---------- in every step on the snow. says whether he has fallen
export const heads=(g,dt)=>{const s0=g.ps,s1=g.s;
  // up again after a fall: not in the middle of a wood
  if(g.safe>2.3){if(!g.placed){g.placed=true;const F=forkAt(s1);const m=RUN.mid?.(s1)||0;if(F&&s1>F.from-12&&s1<F.to&&abs(g.u-m)<14)g.u=m+(g.u>m?F.right:F.left)}}else g.placed=false;
  if(!g.alone&&!g.done)for(const q of RUN.GATES){if(q.mark||q.s<=s0||q.s>s1||q.way&&q.way*(g.u-(RUN.mid?.(q.s)||0))<0)continue;
    // a gate of another way is none of his, and whoever rides over the open land misses nothing
    if(RUN.LANES){const L=lane(q.s,g.u);if(L.r!==(q.r||0)||L.ins<-5)continue}
    if(abs(g.u-q.u)<q.w+.1){g.run=g.chain?(g.run||0)+1:1;const n=g.link(),pts=PAYS*n;g.score+=pts;g.passes+=pts;g.flow?.add(g,FILLS+.008*min(5,g.run));g.events.push(['heads',g.run,pts])}else if(g.run){g.run=0;g.chain=0}}
  if(g.safe>0||g.done)return false;
  for(const b of RUN.BLOCKS||[]){const d=b.s-s1;if(d<-2||d>2||g.y+drop(s1)>b.hi)continue;const r=b.r+SIDE,x=g.u-b.u,a=abs(x);if(a*a+d*d>r*r)continue;
    // the rival gives way at the last moment, as he does before everything else
    if(g.alone){g.u=b.u+(sign(x)||1)*r;g.v*=.97;continue}
    // full on, or only brushed: then it costs a quarter of the speed and pushes him off
    if(a<r*.62&&g.v>5){g.was=x;g.tumble();if(g.fall)g.fall.rock={what:{t:'into a tree',r:'into a rock',s:'into the sign',i:'into the ice'}[b.k]};return true}
    if(g.brushed!==b){g.brushed=b;g.v*=.74;g.hit=max(g.hit||0,.6);g.events.push(['knock',.45])}g.u=b.u+(sign(x)||1)*r;g.vu=(sign(x)||1)*max(2.2,abs(g.vu)*.5)}
  return false};
