// The long mountain: what the snow course is made of, from the road at the top to the frozen lake. Every part, jump, fork and flight is a line in a table in here and nowhere else. The ground is baked out of the same tables (node build/peak/make.mjs after a change of anything but GATES)
// a place is always [metre of the course, metres to the right of its middle]
// The idea of parts that follow one another, each with its own width and walls: after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (src/world/track.ts). places, numbers and code are ours
import {lay} from './course.js';
import {read,LANES,wide,mid,middleOf,lane,laneAt,REACH,CHOICES,ROUTES,at as onLane,on as laneOn} from './peak-ways.js';
export {read,LANES,mid,middleOf,lane,laneAt,REACH,CHOICES,ROUTES};
const {abs,max,min,sign,sin,cos,round,floor,exp,PI}=Math,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)},hash=(a,b=0)=>{const v=sin(a*127.1+b*311.7)*43758.5453;return v-floor(v)};
const RHW=3.75;
// ---------- the way, in pieces (course.js): [metres, grade] straight, [radius, degrees to the right, grade] a bend. the grades of the snow come from SLOPE below. between them the flights: a line that falls as a wing does
const ROAD=lay([[100,.13],[110,24,.13],[95,.15]]),GATE=ROAD.end;
// the line bends gently, never harder than a radius of 560 m: the piste swings about on it (peak-ways.js), and the whole mountain 190 m to each side is told by metre and side of this one line. every part is as long as it always was: its last straight fills it
const part=(len,g,from,...l)=>{const b=l.map(p=>p.length>1?[...p,g]:[p[0],g]),n=b.reduce((a,p)=>a+(p.length>2?Math.round(abs(p[1])*PI/180*p[0]):p[0]),0);return lay([...b,[len-n,g]],from,30,24)};
const RIDGE=part(609,.2,GATE,[90],[560,-27],[60],[560,15]);
const GULLY=part(585,.3,RIDGE.end,[90],[620,-21],[60],[620,9]),LIP1=GULLY.end;
// straight: whoever lets go of the keys under the wing shall not drift into a rock. steeper than a wing needs to fall, for the floor below falls with it: whoever comes down early rides on, quick, all the way
const air=len=>[[14,0,.24],[36,0,.46],[40,0,.42],[len-190,0,.37],[60,0,.325],[40,0,.29]],long=a=>a.reduce((n,q)=>n+q[0],0);
const AIR1=air(690),LAND1=LIP1+long(AIR1);
const ICE=part(518,.26,LAND1,[120],[560,16]),GLACIER=part(585,.26,ICE.end,[90],[620,-25]),FOREST=part(551,.26,GLACIER.end,[110],[560,18]);
const VILLAGE=part(562,.24,FOREST.end,[150],[700,-15]),EDGES=part(525,.28,VILLAGE.end,[100],[560,16]),GORGE=part(558,.28,EDGES.end,[90],[600,-20]),LIP2=GORGE.end;
const AIR2=air(660),LAND2=LIP2+long(AIR2),SHELF=part(252,.24,LAND2,[60],[560,10]),LIP3=SHELF.end,AIR3=[[14,0,.24],[34,0,.44],[36,0,.42],[126,0,.40],[40,0,.335],[30,0,.29]],LAND3=LIP3+long(AIR3);
const LAST=part(635,.2,LAND3,[120],[620,-12],[80],[620,12]),FINISH=round(LAST.end),K=l=>l.map(([n,k,g])=>[n,k,g]);
export const COURSE=[...ROAD.course,...RIDGE.course,...GULLY.course,...K(AIR1),...ICE.course,...GLACIER.course,...FOREST.course,...VILLAGE.course,...EDGES.course,...GORGE.course,...K(AIR2),...SHELF.course,...K(AIR3),...LAST.course,[90,0,.05],[200,0,.02],[200,0,.01]];
export const FLIGHTS=[{lip:LIP1,land:LAND1,deep:52},{lip:LIP2,land:LAND2,deep:52},{lip:LIP3,land:LAND3,deep:24}];
// the parts by name, and from which metre each of them is
export const PARTS=[['road',0],['ridge',GATE],['gully',RIDGE.end],['flight1',LIP1],['icefall',LAND1],['glacier',ICE.end],['forest',GLACIER.end],['village',FOREST.end],['cornices',VILLAGE.end],['gorge',EDGES.end],['flight2',LIP2],['shelf',LAND2],['flight3',LIP3],['meadow',LAND3],['end',FINISH+90]].map(([name,at])=>({name,at}));
export const P_=Object.fromEntries(PARTS.map(q=>[q.name,q.at])),partAt=s=>{let i=0;while(i<PARTS.length-1&&PARTS[i+1].at<=s)i++;return PARTS[i].name};
// how much of a part holds at s, 0 to 1, going over within e metres at both ends
export const inPart=(n,s,e=30)=>{const i=PARTS.findIndex(q=>q.name===n);return sst(PARTS[i].at-e,PARTS[i].at+e,s)*(1-sst(PARTS[i+1].at-e,PARTS[i+1].at+e,s))};
export {GATE,FINISH};
// ---------- natural lips: at s the ground falls away by h metres, down a face, and takes him up again on a steep run-out. what is behind one of them cannot be seen before it, so nothing stands there
const R=P_.ridge,U=P_.gully,I=P_.icefall,G=P_.glacier,F=P_.forest,V=P_.village,E=P_.cornices,O=P_.gorge,S3=P_.shelf,M=P_.meadow;
export const LIPS=[[R+118,3.2],[R+262,4.2],[R+404,5],[U+64,4],[U+300,5.5],[I+150,4],[I+410,6],[G+128,3.4],[G+330,4.2],[G+500,3.4],[F+372,3.6],[V+236,4.6],[V+470,4],[E+52,6.5],[E+172,9],[E+300,12],[E+424,15],[O+262,6],[S3+122,3.6],[M+170,3.6],[M+436,3.4]].map(([s,h])=>{const g=h<6?.85:1.12,len=h/g+3;return{s,h,g,len}});
const near=(s,a,b)=>LIPS.find(q=>s>q.s-a&&s<q.s+q.len+b);
// ---------- how steep it is. between the lips every part has its own mean, with rolls of some fifty metres in it
const MEAN=read([[GATE,.17],[R+60,.21],[U-60,.21],[U+40,.315],[LIP1-90,.32],[LIP1-50,.20],[LIP1,.20],[LAND1,.32],[LAND1+90,.33],[I+110,.26],[G,.26],[G+100,.27],[F,.26],[F+60,.27],[V-40,.26],[V+40,.23],[E-20,.23],[E+30,.25],[O,.27],[O+80,.315],[LIP2-90,.30],[LIP2-50,.20],[LIP2,.20],[LAND2,.32],[LAND2+95,.34],[LIP3-50,.20],[LIP3,.20],[LAND3,.32],[LAND3+100,.34],[LAND3+150,.24],[M+300,.23],[FINISH-190,.17],[FINISH-90,.15],[FINISH-30,.012],[FINISH-8,0],[FINISH+400,0]]);
const ROLL=read([[GATE,0],[R+50,.05],[U,.05],[U+60,.07],[LIP1-90,.05],[LIP1-50,0],[LAND1+80,0],[LAND1+130,.07],[G,.06],[G+80,.085],[F,.07],[V,.05],[E,.03],[O,.07],[LIP2-90,.05],[LIP2-50,0],[LAND2+70,0],[LAND2+100,.04],[LIP3-60,0],[LAND3+80,0],[LAND3+130,.07],[FINISH-190,.05],[FINISH-110,0]]);
const flying=s=>FLIGHTS.some(f=>s>f.lip&&s<f.land);
const grade=s=>{let g=MEAN(s)*.81+ROLL(s)*(sin(s/8.7+1.3*sin(s/61))*.75+.45*sin(s/19.3+2));for(const q of LIPS){if(s<q.s-30||s>q.s+q.len+64)continue;
  const up=q.h<4?.16:.14,out=min(.47,.34+q.h*.011);g=mix(g,up,sst(q.s-30,q.s-12,s)*(1-sst(q.s-1.5,q.s+1.5,s)));   // level before it, so that he sees the edge and leaves it flat
  if(s>q.s-1.5){const w=sst(q.s-1.5,q.s+1.5,s),face=mix(q.g,out,sst(q.s+q.len-1.5,q.s+q.len+2.5,s));g=mix(g,mix(face,g,sst(q.s+q.len+14,q.s+q.len+64,s)),w)}}return g};
export const slope=(s,g)=>s>FINISH-8?0:s<GATE-12||flying(s)?g:s<GATE+20?mix(g,grade(max(s,GATE)),sst(GATE-12,GATE+20,s)):grade(s);
// the ride pulls 2.9 times as hard as a real slope does (game.js): a part of it is taken back, m/s2. steep places stay the quick ones, and a face as steep as a wall counts as a steep slope and no more
const EVEN=.165,AT=.29,KEEP=.42;
// the quick side of a fork: a little more pull there, m/s2
export const quick=(s,u)=>{const q=forkAt(s);if(!q)return 0;const x=u-mid(s);return x*q.quick>4&&abs(x)<16?1.7*q.quick*sst(q.from,q.from+20,s)*(1-sst(q.to-15,q.to+10,s)):0};
export const hold=(s,g,u)=>{if(s<GATE||flying(s))return 0;const e=min(EVEN+KEEP*(g-AT),.30),k=min(sst(GATE,GATE+30,s),1),q=forkAt(s),quick=q&&u*q.quick>4?sst(q.from,q.from+20,s)*(1-sst(q.to-15,q.to+10,s)):0;return k*(9.81*2.9*max(0,g-e)-1.7*quick*(q?.quick||1))};
// ---------- forks: something that stands in the middle, a high side on the left with a jump, a quick one on the right. isle: how wide that is, half of it. what: i ice, t trees
export const FORKS=[{from:I+240,to:I+376,nose:I+234,isle:3.4,left:-10.4,right:10.2,room:6,quick:1.7,what:'i'},{from:F+128,to:F+318,nose:F+124,isle:3.8,left:-10.6,right:10.4,room:6,quick:1,what:'t'},{from:M+262,to:M+390,nose:M+258,isle:3.4,left:-10.4,right:10.2,room:6,quick:1,what:'t'}];
export const forkAt=s=>FORKS.find(f=>s>f.from-60&&s<f.to+20)||null;
// ---------- how much farther than the road one can ride, to each side
const WIDER=read([[GATE,0],[GATE+26,4.2],[R+90,3.6],[R+230,4.6],[R+330,3.5],[U-50,3.9],[U+40,6.4],[LIP1-110,6.0],[LIP1-60,5.25],[LIP1,5.25],[LIP1+2,21.25],[LAND1+30,21.25],[LAND1+130,9.5],[I+200,9],[I+320,9.4],[I+404,7.4],[G-10,8.2],[G+80,14.5],[G+470,14.5],[F-10,8.6],[F+60,7.6],[F+118,9.4],[F+318,9.4],[F+350,6.2],[V-10,6.4],[V+60,5.6],[V+260,6.4],[E-30,6],[E+40,7.4],[O-40,7.4],[O+30,4.9],[LIP2-120,4.9],[LIP2-60,5.25],[LIP2,5.25],[LIP2+2,21.25],[LAND2+30,21.25],[LAND2+110,8.4],[LIP3-60,7],[LIP3-24,5.25],[LIP3,5.25],[LIP3+2,21.25],[LAND3+30,21.25],[LAND3+130,10],[M+230,9],[FINISH-170,9.5],[FINISH-60,13],[FINISH+300,15]]);
const NARROW=(()=>{const n=floor(FINISH+900)*2,a=new Float32Array(n);for(let i=0;i<n;i++){const s=i/2;let w=WIDER(s);for(const f of FORKS)w=max(w,14.6*sst(f.from-60,f.from-10,s)*(1-sst(f.to-6,f.to+50,s)));for(const f of FLIGHTS){if(s>f.lip+.4&&s<f.lip+4)w=21.25;if(s<=f.lip+.4&&s>f.lip-3)w=5.25}a[i]=w}return a})();
export const wider=s=>s<GATE?0:NARROW[min(NARROW.length-1,floor(s*2+.5))]+(((s*2+.5)%1)-.5)*0;
export const half=s=>RHW+wider(s);wide(half);
// ---------- what the snow does across the way: it rises to both sides like a pipe where walls stand close, and falls off a little on a ridge. metres over the line, and how steep that is, u to the right. peak-pipe.js makes the ride follow it
const PIPE=read([[U-20,0],[U+50,1],[LIP1-110,1],[LIP1-62,0],[I+390,0],[O-10,0],[O+44,.9],[LIP2-120,.9],[LIP2-66,0]]),HUMP=read([[GATE+30,0],[R+80,1],[U-60,1],[U-10,0],[E-10,0],[E+40,.7],[O-60,.7],[O-10,0]]);
export const across=(s,u)=>{const p=PIPE(s),h=HUMP(s),a=abs(u);if(p<=0&&h<=0)return[0,0];const x=max(0,a-3.6),H=half(s),k=.105*(6.4/max(4.4,H-3.6))**2;return[p*k*x*x-h*.011*u*u,(p*2*k*x-h*.022*a)*sign(u)]};
// ---------- the ground under the line of a flight: the cliff, a short scree, a floor that falls some 27 % all the way, and the line comes down to it where he lands. how long the scree is is found so that the two meet
const ST=.5,LINE=(()=>{const l=[];for(const f of FLIGHTS){const A=f===FLIGHTS[0]?AIR1:f===FLIGHTS[1]?AIR2:AIR3,o=[];let g0=.20;for(const[n,,g]of A){const m=round(n/ST);for(let i=0;i<m;i++)o.push(g0+(g-g0)*sst(0,1,(i+.5)/m));g0=g}l.push(o)}return l})();
const FLOORS=FLIGHTS.map((f,q)=>{const line=LINE[q],N=line.length,L=N*ST,big=L>500,S0=big?.55:.45,tab=(m)=>{const h=[f.deep];for(let i=0;i<N;i++){const x=i*ST,low=mix(S0,m,sst(16,big?90:50,x)),g=mix(low,.29,sst(L-(big?190:110),L-40,x));h.push(h[i]+(g-line[i])*ST)}return h};let a=-.4,b=.8;for(let i=0;i<50;i++){const c=(a+b)/2;tab(c).at(-1)>0?b=c:a=c}return tab((a+b)/2)});
// how it comes out there: m, the slope of the floor. where it is negative the flight is too short for so deep a cliff
export const drop=s=>{for(let q=0;q<FLIGHTS.length;q++){const f=FLIGHTS[q];if(s<=f.lip||s>=f.land)continue;const x=(s-f.lip)/ST,h=FLOORS[q],i=min(h.length-2,floor(x));return max(0,mix(h[i],h[i+1],x-i))}return 0};
// ---------- jumps somebody built, side hits, roofs to ride over
// told as metres to the right of the middle of their lane (r: which one), and given out as metres to the right of the line
export const JUMPS=[{kind:'kick',s:GATE-6,len:6,h:.9,w:3.96,air:1.5},{kind:'ramp',s:I+306,len:9,h:2.0,w:3.1,u:FORKS[0].left,air:2.2},{kind:'hump',round:1,s:G+60,len:8.6,h:1.1,w:2.4,u:-8,air:1.6},{kind:'ramp',s:G+236,len:9,h:2.0,w:3.2,u:7.5,air:2.2},{kind:'hump',round:1,s:G+420,len:8.6,h:1.1,w:2.4,u:9.5,air:1.6},
  {kind:'ramp',s:F+214,len:9,h:2.1,w:3.2,u:FORKS[1].left,air:2.3},{kind:'hump',round:1,s:F+190,len:8.2,h:.8,w:2.4,u:14.6,air:1.3},{kind:'ramp',s:V+92,len:8,h:1.7,w:3,u:-4.6,air:2.1},{kind:'ramp',s:V+352,len:9,h:2.1,w:3,u:4.8,air:2.3},{kind:'hump',round:1,s:O+150,len:8.6,h:1.05,w:2.2,u:0,air:1.6},{kind:'ramp',s:M+326,len:9,h:2.1,w:3.2,u:FORKS[2].left,air:2.3},{kind:'ramp',s:M+512,len:7.5,h:1.5,w:3,u:2.6,air:2},
  // on the ways at the sides, each where its lane runs straight
  {kind:'hump',round:1,s:R+576,len:8.6,h:1.2,w:2.8,u:0,r:-1,air:1.7},{kind:'ramp',s:U+108,len:8,h:1.7,w:3,u:0,r:1,air:2.1},{kind:'ramp',s:F+368,len:8,h:1.7,w:3,u:0,r:1,air:2.1},{kind:'hump',round:1,s:F+508,len:8.4,h:1.1,w:2.6,u:0,r:-1,air:1.6},{kind:'ramp',s:V+288,len:8.5,h:1.9,w:3,u:0,r:1,air:2.2},{kind:'ramp',s:M+460,len:9,h:2.0,w:3.2,u:0,r:1,air:2.3},{kind:'hump',round:1,s:M+460,len:8.6,h:1.1,w:2.6,u:0,r:-1,air:1.6}].map(q=>({...q,r:q.r||0,o:q.u||0,u:(q.u||0)+middleOf(q.s+q.len/2,q.r||0)}));
// ---------- can it be seen 1.6 s before he is there? the line of the ground out of the table above, half a metre a step
export const LEVEL=(()=>{const n=floor(FINISH+80)*2,z=new Float32Array(n);let h=0;for(let i=0;i<n;i++){z[i]=h;h-=slope(i/2,flying(i/2)?.33:.14)*.5}return z})(),lev=s=>LEVEL[min(LEVEL.length-1,max(0,round(s*2)))];
export const plain=(s,hi)=>{const from=s-45,z0=lev(from)+1.4,z1=lev(s)+hi*.75;for(let x=from+3;x<s-2;x+=1.5)if(lev(x)+.08>z0+(z1-z0)*(x-from)/45)return false;return true};
const nearJump=(s,a,b,r=0)=>JUMPS.some(q=>q.r===r&&s>q.s-a&&s<q.s+q.len+b),open=s=>!near(s,24,46)&&!FLIGHTS.some(f=>s>f.lip-40&&s<f.land+46);
// ---------- gates. way: only for who has chosen that side of a fork, -1 left and 1 right. col: B blue, R red, O orange. mark: no gate, only where the line goes that the rival and the autopilot ride
export const WIDE=1,HALF=2.7;
// r: the lane it stands on. o: metres to the right of the middle of that lane, u: of the line
export const GATES=(()=>{const l=[],g=(s,u,col,way=0,r=0)=>l.push({s,u,w:r?HALF+.5:HALF,col,way,r}),m=(s,u,way=0,r=0)=>l.push({s,u,way,r,mark:true});m(GATE+4,0);let o=-1;
  // [from, to, how far apart, how far out to the sides]
  for(const[a,b,d,w]of[[R+62,U-20,62,1.6],[U+40,LIP1-80,66,2.2],[I+66,I+150,58,2.6],[G+40,F-24,64,4.6],[F+36,F+100,52,2.4],[V+20,E-20,60,2.2],[E+20,O-20,56,2.0],[O+24,LIP2-70,62,1.8],[S3+60,LIP3-50,56,2.0],[M+60,FINISH-60,60,3.0]])for(let s=a,i=0;s<b;s+=d,i++){if(FORKS.some(f=>s>f.from-30&&s<f.to+32))continue;o=-o;const u=o*w*(.72+.5*hash(i,a));open(s)&&!nearJump(s,18,56)&&plain(s,1.9)?g(s,u,o>0?'R':'B'):m(s,u*.35)}
  for(const f of FORKS){m(f.from-58,0);for(const[c,k]of[['B',-1],['O',1]]){const u=k<0?f.left:f.right;m(f.from+14,u,k);for(let s=f.from+36,i=0;s<f.to-14;s+=44,i++){const x=u+(i%2?1:-1)*(k<0?.7:1.6);open(s)&&!JUMPS.some(q=>!q.r&&abs(q.o-u)<3&&s>q.s-12&&s<q.s+q.len+44)&&plain(s,1.9)?g(s,x,c,k):m(s,k<0?u:x,k)}m(f.to+4,u*.74,k)}m(f.to+40,0)}
  for(const f of FLIGHTS){m(f.lip-30,0);m(f.lip,0);m(f.land+44,0)}m(FINISH-20,0);m(FINISH+60,0);
  // the ways at the sides: few, wide apart, now left and now right on their lane, none where it still lies beside the middle one
  for(const L of LANES)if(L.r){const a=L.from+40,b=min(L.to,FINISH)-(L.to<9999?70:40),col=L.r<0?'B':'O',free=s=>abs(onLane(L,s,0)-mid(s))>onLane(L,s,1)+half(s)+5;m(L.from+20,0,0,L.r);let o=L.r,i=0;for(let s=a;s<b;s+=84+26*hash(i,L.from),i++){o=-o;const u=o*(onLane(L,s,1)*.15)*(.6+.5*hash(i,a));free(s)&&!nearJump(s,16,52,L.r)?g(s,u,col,0,L.r):m(s,u*.3,0,L.r)}m(b+30,0,0,L.r)}
  return l.sort((a,b)=>a.s-b.s)})();
// ---------- what stands in the way: t a tree, r a rock, i a block of ice, s the sign of a fork. size: 1 is a spruce of 5.6 m, a boulder of 1.4 m, a block of 2 m. where it could not be seen in time it is left out
const line=(s,o)=>{const l=GATES.filter(q=>!q.r&&(!q.way||q.way===o));let i=0;while(i<l.length&&l[i].s<=s)i++;const b=l[i],a=l[i-1];if(!b)return a.u;if(!a)return b.u;const n=min(b.s-a.s,64);return mix(a.u,b.u,sst(0,1,(s-b.s+n)/n))};
export const BLOCKS=(()=>{const B=(k,s,u,size=1)=>({k,s,u,size,r:k==='t'?.30:k==='i'?1.0*size:.62*size,hi:k==='t'?5*size:k==='i'?2.2*size:.85*size}),l=[];
  for(const f of FORKS){l.push({k:'s',s:f.nose,u:0,size:1,r:.45,hi:4.6});for(let i=0,s=f.from+4;s<f.to-10;i++){const h=a=>hash(i+f.from,a),w=f.isle*sst(f.from-14,f.from+30,s)*sst(f.to+6,f.to-34,s);if(f.what==='i'){l.push(B('i',s,(h(2)*2-1)*w*.7,.9+.7*h(3)));if(w>2.6)l.push(B('i',s+3.4,(h(4)<.5?-1:1)*w*(.5+.4*h(5)),.6+.6*h(6)));s+=7.5+4*h(7)}else{l.push(B(h(1)<.4&&i<4?'r':'t',s,(h(2)*2-1)*w,h(1)<.4&&i<4?1.1+.5*h(3):.8+.75*h(3)));if(w>2.6&&h(5)>.45)l.push(B('t',s+3.1,(l.at(-1).u>0?-1:1)*(1.2+1.6*h(4)),.55+.5*h(6)));s+=7+4*h(7)}}}
  // the rest at the sides, now left, now right, never within 2.6 m of the line one rides. [from, to, how far apart, what]
  for(const[a,b,d,k]of[[R+60,U-30,58,'r'],[I+60,G-20,34,'i'],[G+30,F-10,37,'r'],[F+20,V-20,21,'t'],[E+30,O-20,52,'r'],[S3+50,LIP3-40,40,'t'],[M+50,FINISH-90,30,'t']])for(let s=a,i=0;s<b;s+=d*(.8+.4*hash(i,a+3)),i++){const H=half(s),o=i%2?1:-1,z=k==='r'?.9+.5*hash(i,a):k==='i'?.7+.6*hash(i,a):.8+.5*hash(i,a),q=B(k==='t'&&hash(i,a+9)<.2?'r':k,s,o*(H-1.5-min(3.2,H*.22)*hash(i,a+5)),z);if(FORKS.some(f=>s>f.from-24&&s<f.to+14)||!open(s)||nearJump(s,14,44)||!plain(s,q.hi)||[-1,1].some(w=>abs(q.u-line(s,w))<q.r+2.35))continue;l.push(q);if(k==='t'&&hash(i,a+7)<.5&&plain(s+4,3))l.push(B('t',s+4,o*(abs(q.u)+.9),.7+.4*hash(i,a+8)))}
  return l.sort((a,b)=>a.s-b.s)})();
// from here on everybody hears of them as metres to the right of the line
for(const q of GATES){q.o=q.u;q.u+=middleOf(q.s,q.r)}for(const q of BLOCKS){q.o=q.u;q.u+=mid(q.s)}
// where a way at the side leaves the middle one nothing stands in it
for(let i=BLOCKS.length-1;i>=0;i--){const b=BLOCKS[i];if(b.k!=='s'&&LANES.some(L=>L.r&&laneOn(L,b.s)&&abs(b.u-onLane(L,b.s,0))<onLane(L,b.s,1)+b.r+.8&&abs(b.o)>3.2))BLOCKS.splice(i,1)}
// ---------- what one flies between, as the wing's pilot aims at it: at, u, w half the way through, y over the line, hi how high it is over that. the first of a long flight is an arch of rock, so wide and high that a wing which glides far still goes through it; then pairs of rock with nothing between their heads (open), and last a gate of timber (build/peak/plant.mjs)
export const ARCHES=[[LIP1,LAND1,[.24,.44,.62,.80]],[LIP2,LAND2,[.26,.46,.64,.80]],[LIP3,LAND3,[.42,.72]]].flatMap(([a,b,l],q)=>l.map((x,i)=>({at:a+(b-a)*x,u:q>1?0:[0,-6,6,-3][i]*(q%2?-1:1),w:9.5,y:0,...(i===0&&q<2?{w:16,hi:27}:i===l.length-1?{hi:17}:{hi:14+6*i,open:true}),of:q,i})));
// ---------- ice and powder (snowkind.js): [middle, metres right, half its length, half its width].   lanes of powder: [from, to, side, metres of it]
export const KINDS={ice:[[U+190,-1.8,20,2.6],[U+420,2.0,19,2.6],[I+100,-4.6,19,2.8],[I+308,10.2,44,2.6],[F+230,10.6,70,2.1],[V+170,2.6,20,2.4],[V+420,-3.0,19,2.4],[O+110,-2,18,2.6],[O+360,1.8,22,2.8],[M+110,4.4,19,2.9],[FINISH-120,-4,22,3.2]],tongues:[[R+200,3.6,16,2.0],[I+86,4,15,2.2],[G+190,-9,26,3.4],[G+302,3,17,2.4],[G+452,-9.5,22,3],[F+80,4,14,2],[E+110,-4,16,2.2],[E+246,4,16,2.2],[M+60,-5,16,2.6]],wide:[[GATE+40,U-20,.2],[G+40,F-20,4.6]]};
// walls cut through the snow beside the way: from, to, side (+ right), how high. told once for the bake (site) and for the ride (peak-side.js)
export const CUTS=[[GATE-46,GATE-4,-1,2.6],[GATE-54,GATE-2,1,2.9],[V+14,V+128,-1,5.6],[V+40,V+116,1,4.2],[V+262,V+338,1,4.8],[V+300,V+366,-1,3.8],[V+500,V+556,-1,4.4],[S3+70,S3+140,1,3.6],[M+80,M+150,-1,4.0],[M+400,M+452,1,3.2]];
export const cutAt=(s,o,most=1)=>{let h=0;for(const[a,b,q,H]of CUTS)if(q===o)h=max(h,H*sst(a-2,a+16,s)*sst(b+2,b-18,s)*most);return h};
// up in the rock and on the ice nobody has put up nets and few poles
export const wildAt=s=>max(inPart('ridge',s,10),inPart('gully',s,10),inPart('icefall',s,10),inPart('gorge',s,10));
// how high over sea it begins: the lake at the end lies LAKE over the sea of clouds. CLOUDS: how high that stands
export const CLOUDS=112,LAKE=24;
