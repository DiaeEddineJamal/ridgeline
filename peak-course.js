// What there is to do on the snow of the snow course: how steep it is where, the gates, the fork, the jumps, and what stands in the way. All of it is told by tables of places [metre of the course, metres to the right of its middle], in here and nowhere else.
// The ground, the trees and the stones are baked (node build/peak/make.mjs after a change of SLOPE, BLOCKS or FORK). the gates are put in their places when the course is loaded (furnish), so GATES and WIDE can be changed without baking, as long as there are not more of them.
// Gates, a fork with a quick and a high side, and things to dodge: the idea is after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT. places, numbers and code are ours
const mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},{abs,max,min,sign,round}=Math;
// WIDE: how far the gates stand out to the sides, 1 is what the board of today makes easily at 90 km/h. a board that carves tighter can have more. HALF: half the room between the two flags
export const WIDE=1,HALF=2.7;
export const course=({GATE,LIP,LAND,FINISH})=>{
  // ---------- how steep. between two places it goes over softly. rolls and knolls of 45 to 70 m, and one brow where the ground falls away under him (DROP): who comes fast leaves it there by himself (gates.js, brow)
  const DROP=GATE+246,L=LAND,SLOPE=[[GATE-16,.15],[GATE+16,.20],[GATE+48,.37],[GATE+84,.31],[GATE+112,.21],[GATE+146,.38],[GATE+186,.29],[GATE+214,.20],[DROP,.19],[DROP+7,.50],[DROP+17,.50],[DROP+33,.35],[DROP+60,.23],[DROP+88,.38],[DROP+118,.27],[DROP+142,.23],[DROP+170,.40],[DROP+202,.27],[DROP+228,.21],[DROP+256,.37],[DROP+290,.25],[LIP-52,.20],[LIP,.20]],
    REST=[[L,.25],[L+50,.245],[L+80,.185],[L+108,.20],[L+136,.36],[L+164,.36],[L+200,.29],[L+222,.24],[L+250,.42],[L+286,.30],[L+322,.22],[L+356,.36],[L+392,.25],[L+420,.22],[L+452,.36],[L+490,.24],[L+520,.21],[L+552,.35],[L+590,.24],[FINISH,.19],[FINISH+60,.08]];
  const on=(l,s)=>{let i=1;while(i<l.length-1&&l[i][0]<s)i++;const[a,x]=l[i-1],[b,y]=l[i];return mix(x,y,sst(a,b,s))},among=(l,s)=>s>l[0][0]&&s<l.at(-1)[0];
  // the grade the line of the path has at a place, where g is what its pieces say (world.js, Path)
  const slope=(s,g)=>among(SLOPE,s)?on(SLOPE,s):among(REST,s)?on(REST,s):g;
  // the ride pulls 2.9 times as hard as a real slope does (game.js), which is right for a road of 8 %. on ground as steep as this it would end at 150 km/h: a part of the pull is taken back here, m/s2. steep places stay the quick ones. fast: on the quick side of the fork the snow is pressed hard and holds back less
  const EVEN=.19,MEAN=.29,KEEP=.42,hold=(s,g,u)=>{if(s<GATE||s>LIP&&s<LAND)return 0;const k=s<LIP?sst(GATE,GATE+30,s):sst(LAND,LAND+30,s),e=EVEN+KEEP*(g-MEAN),quick=u>4?sst(FORK.from,FORK.from+20,s)*(1-sst(FORK.to-15,FORK.to+10,s)):0;return k*(9.81*2.9*max(0,g-e)-1.7*quick)};
  // ---------- the fork: a wood in the middle, the high side on the left, the quick one on the right. nose: where the sign stands. room: how much wider than elsewhere it is there
  const FORK={from:LAND+146,to:LAND+326,nose:LAND+142,isle:3.6,left:-10.6,right:10.2,room:6};
  // ---------- the gates. way: only for who has chosen that side, -1 left and 1 right. col: B blue, R red, O orange. mark: no gate, only where the line goes that the rival and the autopilot ride
  const G=(s,u,col,way=0)=>({s,u:way?u:u*WIDE,w:HALF,col,way}),M=(s,u,way=0)=>({s,u,way,mark:true});
  const GATES=[M(GATE+4,0),G(GATE+68,-1.8,'B'),G(GATE+114,2.3,'R'),G(GATE+156,-1.2,'B'),G(GATE+202,1.6,'R'),M(DROP-14,-.6),G(DROP+72,-2.7,'B'),G(DROP+114,1.2,'R'),G(DROP+152,-2.6,'B'),G(DROP+200,2.9,'R'),G(DROP+260,-1.9,'B'),G(DROP+304,1.9,'R'),M(LIP-34,0),M(LIP,0),
    M(LAND+60,0),G(LAND+108,-5.6,'B',-1),G(LAND+108,5.6,'O',1),M(FORK.from+14,FORK.left,-1),M(FORK.from+66,FORK.left,-1),G(FORK.from+148,FORK.left+1.4,'B',-1),
    G(FORK.from+34,FORK.right-1.8,'O',1),G(FORK.from+82,FORK.right+2.2,'O',1),G(FORK.from+130,FORK.right-1.4,'O',1),M(FORK.to+6,-8,-1),M(FORK.to+6,7.6,1),G(FORK.to+52,0,'R'),G(FORK.to+98,-3.2,'B'),G(FORK.to+144,3.2,'R'),G(FORK.to+204,-2.2,'B'),G(FORK.to+252,2.4,'R'),M(FINISH-20,0),M(FINISH+60,0)].sort((a,b)=>a.s-b.s);
  // ---------- jumps. a kick onto the snow, side hits near the edge, the big one on the left of the fork
  const JUMPS=[{kind:'kick',s:GATE-6,len:6,h:.9,w:3.96,air:1.5},{kind:'hump',round:1,s:GATE+115,len:8.6,h:1.05,w:2.3,u:6.4,air:1.6},{kind:'hump',round:1,s:DROP+93,len:8.6,h:1.05,w:2.3,u:-6.5,air:1.6},{kind:'ramp',s:DROP+196,len:7,h:1.3,w:2.5,u:2.9*WIDE,air:1.9},
    {kind:'ramp',s:FORK.from+80,len:9,h:2.1,w:3.2,u:FORK.left,air:2.3},{kind:'hump',round:1,s:FORK.from+52,len:8.2,h:.8,w:2.4,u:14.8,air:1.3},{kind:'ramp',s:FORK.to+142,len:7,h:1.2,w:2.5,u:3.2*WIDE,air:1.8},{kind:'hump',round:1,s:FORK.to+213,len:8.6,h:1.05,w:2.3,u:-9.0,air:1.6}];
  // ---------- what stands in the way: t a tree, r a rock. size: 1 is a spruce of 5.6 m, a boulder of 1.4 m
  const B=(k,s,u,size=1)=>({k,s,u,size,r:k==='t'?.30:.62*size,hi:k==='t'?5*size:.85*size}),isle=[];
  for(let i=0,s=FORK.from+4;s<FORK.to-10;i++){const h=a=>{const v=Math.sin(i*127.1+a*311.7)*43758.5453;return v-Math.floor(v)},w=FORK.isle*sst(FORK.from-14,FORK.from+30,s)*sst(FORK.to+6,FORK.to-34,s);isle.push(B(h(1)<.4&&i<4?'r':'t',s,(h(2)*2-1)*w,h(1)<.4&&i<4?1.1+.5*h(3):.8+.75*h(3)));if(w>2.6&&h(5)>.45)isle.push(B('t',s+3.1,(isle.at(-1).u>0?-1:1)*(1.2+1.6*h(4)),.55+.5*h(6)));s+=7+4*h(7)}
  const BLOCKS=[{k:'s',s:FORK.nose,u:0,size:1,r:.45,hi:4.6},B('t',GATE+72,-6.8,.8),B('t',GATE+76,-7.7,1.05),B('r',GATE+100,-5.9,1.05),B('t',GATE+152,-6.4,.95),B('r',GATE+206,7.0,1.2),B('t',DROP+84,5.6,.9),B('t',DROP+88,6.9,1.2),B('r',DROP+126,7.1,1.0),B('t',DROP+172,-7.0,1.15),B('t',DROP+177,-6.0,.8),B('r',DROP+222,-6.6,1.15),B('t',DROP+226,6.9,1.0),B('t',DROP+268,5.4,.9),B('r',DROP+272,6.6,.9),B('t',DROP+300,-6.6,1.1),
    ...isle,B('t',FORK.to+76,7.4,1.2),B('t',FORK.to+80,8.8,.8),B('r',FORK.to+72,-7.6,1.3),B('t',FORK.to+122,-8.4,1.0),B('t',FORK.to+126,8.9,1.1),B('t',FORK.to+166,8.4,1.25),B('t',FORK.to+170,-8.8,.9),B('r',FORK.to+236,7.6,1.2)];
  return{DROP,SLOPE,slope,hold,FORK,GATES,JUMPS,BLOCKS}};
// where the flags stand: two for every gate. [kind, metre, metres to the right, turned]
export const flags=l=>l.filter(q=>!q.mark).flatMap(q=>[-1,1].map(o=>['door'+q.col,q.s,q.u+o*q.w,o]));
// the baked flags are put where the table wants them now. WJ, WB: world.json and world.bin, path: the course
export const furnish=(RUN,WJ,WB,path)=>{const by={};for(const f of flags(RUN.GATES))(by[f[0]]??=[]).push(f);for(const[k,l]of Object.entries(by)){const q=WJ.inst?.[k];if(!q)continue;const F=new Float32Array(WB,q.off,q.n*7),I=new Uint32Array(WB,q.off,q.n*7),at=[];
  l.sort((a,b)=>a[1]-b[1]);if(l.length!==q.n)console.warn('gates: '+l.length+' flags '+k+', baked are '+q.n+' (node build/peak/make.mjs)');for(let i=0;i<q.n;i++){const f=l[min(i,l.length-1)],p=path.at(f[1]);F.set([p.x+Math.cos(p.h)*f[2],p.y-Math.sin(p.h)*f[2],p.z-RUN.drop(f[1])-.02],i*7);I[i*7+4]=(I[i*7+4]&~255|flat(p.h,f[3]))>>>0;at.push(f[1])}
  for(let b=0,i=0;b<q.bins.length;b++){while(i<at.length&&at[i]<b*4)i++;q.bins[b]=b===q.bins.length-1?q.n:i}}};
// which way a flag looks, in 256 parts of a turn: across the course, its cloth to the outside
export const flat=(h,o)=>round(((((-h/(2*Math.PI))+(o<0?.5:0))%1+1)%1)*256)&255;
