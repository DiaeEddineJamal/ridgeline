// How a body works in the air. The clips know nothing of it: here are the poses of a jump and of every trick, as numbers added to the pose he rides in, each with the moment it belongs to.
// They were set after slow motion pictures of real riders: skaters on a mega ramp, snowboarders over big jumps, kickflips at a thousand pictures a second. Between the poses every part runs on without stopping, and not all of them at once:
// the head goes first, then shoulders, hips and legs, the arms trail behind (LAG). Feel (motion.js) lets springs run after that, every part of him at its own pace. Figure lays the bones.
import {clamp,mix,sst} from './world.js';
const {sin,max,min,PI}=Math;
// w: the whole of him with the board, tipped about the middle of his body: p nose up, r over his toes, t to the left
// b: the board with the feet on it: p nose up, r right edge down, t nose to the left, and shifted by x (to the right, where his toes point), y (ahead), z (up)
// L, R: the left foot, in front, and the right one, over the tail: shifted x y z off the board, p toes up, t turned to the left, r rolled
// h: hips, c: chest (p leaning back over the tail, r bent forward over his toes, t turned to the left, and the hips up and down z). n: head (p back, t to the left). A, B: left and right arm: a up, o round to the left (the left one behind him, the right one in front of him), e bent at the elbow
export const PARTS=['bp','br','bt','bx','by','bz','Lx','Ly','Lz','Lp','Lt','Lr','Rx','Ry','Rz','Rp','Rt','Rr','hz','hp','hr','ht','cp','cr','ct','np','nt','Aa','Ao','Ae','Ba','Bo','Be','wp','wr','wt'];
const N=PARTS.length,at=Object.fromEntries(PARTS.map((k,i)=>[k,i])),pose=o=>{const a=new Float64Array(N);for(const k in o){if(!(k in at))throw new Error('no such part: '+k);a[at[k]]=o[k]}return a};
// how fast the spring of each part is (a second) and how much it is held back: less than 1 swings past and comes back. the two arms are not alike
export const SPRING=PARTS.map(k=>/^[LR]/.test(k)?[7.2,.88]:k[0]==='b'?[5.6,.84]:k[0]==='h'?[4.4,.80]:k[0]==='c'?[3.6,.76]:k[0]==='n'?[3.8,.84]:k[0]==='w'?[2.6,.88]:k[0]==='A'?[3.2,.70]:[2.8,.74]);
// by how many seconds each part is behind the plan, against the ones that lead
const LAG=PARTS.map(k=>({n:-.05,c:-.02,w:0,h:.03,b:.03,L:.03,R:.045,A:.03,B:.07})[k[0]]);
// ---------- a line through poses that never stops on the way: [when, pose] one after the other, evaluated part by part, each a little later than the plan says (late: how much of a unit a second is)
const track=l=>{const T=l.map(q=>q[0]),P=l.map(q=>q[1]),n=l.length,M=P.map((p,i)=>{const m=new Float64Array(N);if(i>0&&i<n-1)for(let k=0;k<N;k++){const a=(p[k]-P[i-1][k])/(T[i]-T[i-1]),b=(P[i+1][k]-p[k])/(T[i+1]-T[i]);
    // it goes round a turning point without shooting far past it
    if(a*b>0){const w=(T[i+1]-T[i])/(T[i+1]-T[i-1]);m[k]=w*a+(1-w)*b;const c=3*min(Math.abs(a),Math.abs(b));m[k]=clamp(m[k],-c,c)}}return m});return{T,P,M,n}};
const read=({T,P,M,n},x,k)=>{if(x<=T[0])return P[0][k];if(x>=T[n-1])return P[n-1][k];let i=1;while(T[i]<x)i++;const h=T[i]-T[i-1],s=(x-T[i-1])/h,r=s*s,c=r*s;return(2*c-3*r+1)*P[i-1][k]+(c-2*r+s)*h*M[i-1][k]+(3*r-2*c)*P[i][k]+(c-r)*h*M[i][k]};
// ---------- the jump itself: he stretches off the lip with a swing of both arms from behind him to the front and up, the knees come up with the board under them, he floats, opens, and the legs reach for the road
const LIP=pose({hz:.05,cp:.06,cr:-.04,bp:.16,Aa:.22,Ao:-.55,Ae:.40,Ba:.10,Bo:.45,Be:.45}),
  POP=pose({hz:.10,hp:.05,cp:.12,cr:-.08,np:.05,bp:.42,bz:.05,Lz:.03,Lp:.12,Rp:-.12,Aa:.78,Ao:-.50,Ae:.35,Ba:.42,Bo:.42,Be:.62}),
  UP=pose({hz:-.04,hr:.10,cp:-.04,cr:.34,ct:.08,np:.02,bp:.12,bz:.25,bt:-.10,Aa:.40,Ao:-.22,Ae:.60,Ba:.34,Bo:.30,Be:.45}),
  AIR=pose({hz:-.03,hr:.10,cp:.06,cr:.34,ct:.22,np:.02,bp:-.05,bz:.26,bt:-.32,by:.04,Aa:.02,Ao:.10,Ae:.85,Ba:.56,Bo:-.05,Be:.15,wr:.08,wp:.06}),
  OPEN=pose({hz:.01,cp:-.02,cr:.20,ct:.05,np:-.10,bp:-.05,bz:.12,bt:-.06,Aa:.36,Ao:-.10,Ae:.40,Ba:.18,Bo:.25,Be:.55}),
  DOWN=pose({hz:.05,cp:-.03,cr:.10,np:-.08,bp:-.05,bz:-.01,Aa:.22,Ao:-.22,Ae:.38,Ba:.36,Bo:.26,Be:.28});
const BASE=[LIP,POP,UP,AIR,OPEN,DOWN];
// when each of them comes in a jump of T seconds: getting up and coming down take as long as they take, only the floating gets longer
const when=T=>{const a=min(.10,.13*T),b=min(.30,.30*T),e=max(.80*T,T-.16),d=max(.60*T,min(e-.12,T-.46));return[0,a,b,mix(b,d,.55),d,e]};
// ---------- once he is down the knees and hips give way, deepest after a fifth of a second, the arms sink after that and swing out, and he comes up again, all of it in proportion to how hard he came down
const LAND=track([[0,pose({hz:.02,cr:.08,Aa:.20,Ba:.32,Ae:.35,Be:.25})],[.07,pose({hz:-.14,hr:.06,cr:.26,cp:-.05,np:-.05,Aa:.02,Ba:.18,Ae:.35,Be:.25})],[.18,pose({hz:-.30,hr:.16,cr:.56,cp:.03,ct:.10,np:.10,Aa:-.38,Ba:-.30,Ao:-.25,Bo:.30,Ae:.50,Be:.45})],[.36,pose({hz:-.23,hr:.12,cr:.42,cp:.05,ct:-.06,np:.12,Aa:.10,Ba:.26,Ao:-.12,Ae:.30,Be:.12})],[.62,pose({hz:-.05,cr:.10,cp:.02,Aa:.18,Ba:.14,Ae:.08})],[.95,pose({})]].map(q=>q));
export const LANDING=.95;
// ---------- by the number of the trick (tricks.js): how he stands after which share of it
// the board comes back up against his feet, first: the one that stops it
const caught=(one,two)=>[[.74,{Lz:.24,Rz:.24,Ly:.03,Ry:-.03,Lp:.06,Rp:.02,hz:.05,cr:.30,np:-.34,Aa:.34,Ae:.35,Ba:.40,Be:.30}],[.86,{[one+'z']:.03,[two+'z']:.17,[two+'p']:.10,hz:-.01,cr:.36,np:-.26,Aa:.02,Ae:.55,Ba:.10,Be:.50}],[.94,{[two+'z']:.03,hz:-.06,cr:.34,np:-.12,Aa:-.12,Ae:.50,Ba:-.06,Be:.45}],[1,{}]];
const KEYS=[null,null,null,
  // 360 shove-it: the back foot scoops the tail round behind him and ends up there, the front one goes straight up over the board. his shoulders stay where they were, only the arms answer
  [[0,{}],[.09,{ct:-.16,cr:.10,Ao:-.20,Bo:-.35,Rz:-.01,Rp:-.32,bp:.30,np:-.24,Lz:.05,hz:-.03}],[.20,{ct:.14,ht:.10,Rx:-.34,Ry:-.10,Rz:.08,Rp:-.60,Rt:.35,Lz:.20,Ly:.03,Lp:.20,bp:.34,Aa:.55,Ao:.20,Ae:.35,Ba:.62,Bo:.55,Be:.30,np:-.36,hz:.06,cr:.16,cp:.05}],[.46,{ct:.08,Lz:.27,Rz:.42,Rx:-.10,Lx:.03,Ly:.05,Ry:-.04,Lp:-.06,Rp:-.30,bp:.16,hz:.09,cr:.26,np:-.44,Aa:.70,Ao:.05,Ae:.20,Ba:.48,Bo:.25,Be:.50}],...caught('L','R')],
  // kickflip: the nose comes up, the front foot slides to its corner and out past it, up and out behind his heels, and comes back over the board while that rolls. the back foot is the one that stops it
  [[0,{}],[.09,{Lx:.02,Ly:-.02,Rp:-.30,bp:.38,np:-.26,ct:.10,cr:.08,Ao:.1,hz:-.02}],[.19,{Lx:-.34,Ly:.24,Lz:.17,Lp:-.50,Lt:.45,Lr:.25,Rz:.22,Rx:.03,Rp:-.1,bp:.40,ct:-.12,cr:.16,cp:.10,ht:-.10,hz:.07,Aa:.42,Ao:.25,Ae:.50,Ba:.72,Bo:.30,Be:.10,np:-.38}],[.44,{Lx:-.08,Ly:.08,Lz:.44,Rz:.33,Lp:-.05,Rp:-.20,Ry:-.04,bp:.20,ct:-.04,cr:.30,hz:.09,np:-.46,Aa:.72,Ao:-.05,Ae:.15,Ba:.50,Bo:.10,Be:.45}],...caught('R','L')],
  // backside 360: thrown to the right, the left arm across him, the shoulders before the board. arms in to turn fast. he sees the road again after two thirds of it: from there the head stays with it, and the shoulders brake while hips and board come round
  [[0,{ct:.18,nt:-.10}],[.06,{ct:-.45,ht:-.10,nt:-.45,Ao:-.80,Bo:-.55,Aa:.10,Ae:.30,bt:.12,hz:.03}],[.22,{ct:-.42,ht:-.16,nt:-.62,cr:.12,Ao:-.75,Aa:-.05,Ae:1.0,Bo:-.10,Ba:-.25,Be:1.0,bt:.12,bz:.05}],[.46,{ct:-.20,ht:-.08,nt:-.62,cr:.18,Aa:-.35,Ao:-.45,Ae:1.35,Ba:-.42,Bo:.30,Be:1.25,bz:.08,bt:.05}],[.64,{ct:.02,nt:.10,cr:.12,Aa:.05,Ae:.85,Ba:.10,Be:.60,bz:.05,np:-.06}],[.80,{ct:.24,ht:-.08,nt:.34,np:-.08,Aa:.60,Ao:.15,Ae:.05,Ba:.70,Bo:-.10,Be:.10,bt:-.12}],[.92,{ct:.14,nt:.20,Aa:.40,Ba:.34,bt:-.05}],[1,{}]],
  // cork 360: the front arm and shoulder are thrown down toward the back foot, that is what tips him over. the head goes over the right shoulder and finds the road under him
  [[0,{ct:.15,Aa:.35}],[.07,{ct:-.42,cp:.16,cr:.18,nt:-.40,Aa:-.30,Ao:-.95,Ae:.10,Ba:.45,Bo:-.35,hz:.04}],[.24,{ct:-.40,cp:.12,cr:.30,nt:-.60,Aa:-.40,Ao:-.80,Ae:.85,bz:.08}],[.48,{ct:-.22,cp:.05,cr:.32,nt:-.58,np:.12,Aa:.10,Ao:-.30,Ae:.80,bz:.10}],[.66,{ct:-.04,cr:.16,nt:-.10,np:.26,Aa:.55,Ao:.10,Ae:.25,Ba:.10,bz:.04}],[.82,{ct:.18,cr:.04,nt:.26,np:.05,Aa:.82,Ae:0,Ba:.66,Be:.05,hz:.03}],[.93,{ct:.08,nt:.10,Aa:.45,Ba:.42}],[1,{}]],
  // backflip: first he gets long, arms and hips go up, chest and head lie back over the tail, only then the knees come up to the hand. the front arm stays stretched out all the way round. past the top the head is far back and has the road, he opens and floats the rest
  [[0,{}],[.07,{hz:.08,hp:.10,cp:.20,np:.10,Aa:.75,Ao:-.20,Ba:.35,Bo:.10,bp:.10}],[.17,{hz:.09,hp:.14,cp:.46,np:.36,cr:-.10,Aa:1.0,Ao:.10,Ae:-.05,Ba:.15,bp:.12,bz:-.04}],[.34,{cp:.12,np:.22,cr:.30,bz:.12,Aa:.62,Ao:.28,Ae:.05}],[.52,{cp:.06,np:.42,nt:.20,cr:.26,bz:.10,Aa:.52,Ao:.02,Ae:.12}],[.68,{hz:.04,cp:.16,np:.46,nt:.22,cr:.05,bz:-.03,bp:.06,Aa:.86,Ao:-.18,Ba:.20,Be:.15}],[.84,{hz:.06,cp:.12,np:.20,Aa:.74,Ao:-.20,Ba:.62,Bo:.15,bz:-.05}],[.94,{hz:.02,Aa:.40,Ba:.45}],[1,{}]],
  // front flip: the front arm goes up high and is thrown down over the nose, chest and chin after it. a tight ball, and the legs shoot out of it early, for he sees the road late
  [[0,{Aa:.55,cp:.08}],[.07,{hz:.09,hp:-.06,cp:.10,np:-.10,Aa:1.05,Ao:-.15,Ba:.45,bp:-.12}],[.17,{hp:-.16,cp:-.46,cr:.10,np:-.42,Aa:-.35,Ao:-.45,Ae:.15,Ba:.80,Bo:.10,bp:-.14}],[.34,{cp:-.24,cr:.34,np:-.46,bz:.11,Aa:-.40,Ae:.55}],[.52,{cp:-.18,cr:.36,np:-.44,bz:.11,Aa:-.25,Ae:.70}],[.68,{hz:.03,cp:-.20,cr:.16,np:-.24,bz:-.04,bp:-.10,Aa:.62,Ao:.05,Ae:.10,Ba:.70,Bo:-.05}],[.84,{hz:.05,cp:-.10,cr:.06,np:.04,Aa:.78,Ba:.82,Ao:.10,bz:-.05}],[.94,{cp:.04,np:.05,Aa:.45,Ba:.45}],[1,{}]],
  null,
  // 360 flip: the scoop of the shove-it a little deeper, and the front foot flicks forward off the nose and stays out there until it catches the board
  [[0,{}],[.09,{cp:.12,cr:.10,Rz:-.01,Rp:-.36,Ry:-.04,bp:.36,np:-.26,Lz:.04,hz:-.03,Bo:-.30}],[.20,{cp:.16,cr:.12,Rx:-.38,Ry:-.12,Rz:.10,Rp:-.60,Rt:.40,Lx:-.05,Ly:.28,Lz:.16,Lp:-.35,bp:.42,ct:.06,hz:.07,Aa:.48,Ao:.10,Ae:.40,Ba:.78,Bo:.60,Be:.10,np:-.38}],[.46,{cp:.06,cr:.26,Rx:-.08,Rz:.46,Ry:-.02,Rp:-.25,Ly:.18,Lz:.32,Lp:-.10,bp:.20,hz:.10,np:-.46,Aa:.74,Ao:.05,Ae:.10,Ba:.52,Bo:.25,Be:.45}],...caught('L','R')],
  // frontside 360: thrown to the left with the chest open. he comes round blind, so the head stays over the left shoulder to the end and looks down at the road
  [[0,{ct:-.18,nt:.10}],[.06,{ct:.42,ht:.10,nt:.40,Ao:.70,Bo:.85,Aa:.25,Ba:.20,Ae:.20,Be:.20,bt:-.12,hz:.03}],[.22,{ct:.40,ht:.14,nt:.58,cr:.14,Ao:.60,Aa:.10,Ae:.55,Bo:.90,Ba:-.10,Be:.90,bt:-.14,bz:.05}],[.46,{ct:.22,ht:.06,nt:.56,np:-.14,cr:.24,Aa:-.05,Ao:.40,Ae:.95,Ba:-.40,Bo:.45,Be:1.25,bz:.08}],[.66,{ct:.02,nt:.52,np:-.24,cr:.20,Aa:.30,Ao:.25,Ae:.50,Ba:.05,Bo:.15,Be:.70,bz:.04}],[.82,{ct:-.18,ht:.06,nt:.42,np:-.24,cr:.10,Aa:.72,Ao:-.10,Ae:.05,Ba:.64,Bo:.10,Be:.10,bt:.10}],[.93,{ct:-.08,nt:.20,np:-.10,Aa:.40,Ba:.36}],[1,{}]],
  // rodeo: over backwards and round to the left in one: the head goes over the left shoulder and up, the chest opens to the sky, then he curls up round the hand
  [[0,{ct:-.12}],[.07,{hz:.08,cp:.18,ct:.28,nt:.30,np:.15,Aa:.70,Ao:.45,Ba:.40,Bo:.40,bp:.08}],[.18,{hz:.08,cp:.34,ct:.40,cr:-.14,nt:.48,np:.36,Aa:.90,Ao:.75,Ae:.10,Ba:.20,bz:-.03}],[.36,{cp:.12,ct:.24,cr:.26,nt:.46,np:.24,Aa:.55,Ao:.45,Ae:.35,bz:.11}],[.54,{cp:.06,ct:.10,cr:.26,nt:.42,np:.36,Aa:.50,Ao:.10,Ae:.25,bz:.10}],[.70,{hz:.04,cp:.12,cr:.06,nt:.26,np:.34,Aa:.84,Ao:-.15,Ba:.25,Be:.15,bz:-.03}],[.85,{hz:.05,cp:.06,nt:.08,np:.10,Aa:.72,Ba:.66,Bo:.15,bz:-.05}],[.94,{hz:.02,Aa:.40,Ba:.42}],[1,{}]]
].map(l=>l&&track(l.map(([p,o])=>[p,pose(o)])));
// ---------- grabs, by number: how he is when the hand has the board, and what he makes of it while he holds on. the board comes up to the hand, not the back down to the board. one leg gets long and the other one folds, the shoulders turn against the board, and the free arm goes far out against all that
const GRAB=[null,
  // indy: the front leg pushes the nose out and down
  [pose({hz:-.04,bz:.30,cr:.52,cp:.18,ct:.20,bt:-.12,np:.16,nt:.10,Aa:.34,Ao:.42,Ae:.30}),pose({bp:-.26,by:.13,bx:.04,bt:-.26,br:-.10,cp:.10,ct:.12,hp:.08,Aa:.16,Ao:.40,Ae:.05,nt:.16,wp:.16,wr:-.10,wt:-.08})],
  // method: from small to wide open. the hips go forward, the knees point down and the board comes up behind his back, with all of him lying on the air
  [pose({hz:-.06,bz:.31,cr:.40,cp:-.14,ct:.16,bt:-.10,Ba:.55,Bo:-.05,Be:.20,nt:.10}),pose({br:.72,bx:-.18,bz:.07,bt:-.34,cr:-.52,hr:-.14,hz:.02,ct:.30,cp:-.08,np:.12,nt:.26,Ba:.62,Bo:-.35,Be:-.10,wr:.62,wp:.22,wt:-.12})],
  null,null,null,null,null,null,
  // stalefish: the right hand goes down behind the back leg, the shoulders shut, the back leg pokes the tail
  [pose({hz:-.04,bz:.31,cr:.44,cp:.34,ct:-.24,ht:-.08,bt:.10,bx:-.03,np:.12,Aa:.55,Ao:-.35,Ae:.20}),pose({bp:.24,by:-.10,bx:-.05,br:.16,bt:.34,cp:.06,ct:-.12,cr:-.04,Aa:.60,Ao:-.20,Ae:.05,nt:.22,wp:.10,wr:-.22,wt:.10})],
  null,null,null,
  // airwalk: the hand has the nose and carries the board, and both feet step off it, one to the front and one to the back
  [pose({hz:-.03,bz:.32,bp:.38,cr:.40,cp:-.26,ct:-.10,Ba:.55,Bo:.05,Be:.15}),pose({bp:.30,by:.05,bz:.14,hz:.06,Lx:.40,Ly:-.04,Lz:-.02,Lp:-.20,Rx:-.38,Ry:.02,Rz:-.06,Rp:-.75,cr:-.06,cp:.10,ct:-.12,Ba:.45,Bo:-.10,Be:-.05,np:.05,wp:.12,wr:.05})],
  // tailgrab: the tail comes up behind him to the hand, the front leg kicks out
  [pose({hz:-.04,bz:.28,bp:-.36,cr:.34,cp:.42,ct:-.06,Aa:.50,Ao:-.35,Ae:.25}),pose({bp:-.12,by:.15,bt:-.24,ct:.10,cp:.06,Aa:.34,Ao:-.25,Ae:.05,nt:.12,wp:.26,wt:-.10})],
  // nosegrab: the front knee comes up tight and the back leg pushes the tail away
  [pose({hz:-.04,bz:.29,bp:.40,cr:.40,cp:-.30,ct:-.10,Ba:.50,Bo:.05,Be:.15}),pose({bp:.10,by:-.12,bt:.18,cp:-.04,ct:-.08,Ba:.44,Bo:-.20,Be:.02,nt:.08,wp:-.14,wr:.06,wt:.06})]];
const wave=(t,k)=>sin(t*(2.1+.37*k)+k*2.4)*.6+sin(t*(3.4-.21*k)+k*4.1)*.4;
// where all of him wants to be at this moment. A: the jump (tricks.js), or nothing. t: a clock for what never keeps still. down: how long ago he came down, hard: how hard, 1 for a usual jump
export const aim=(A,t,o,down=9,hard=0)=>{o.fill(0);if(!A){if(down<LANDING&&hard>0)for(let i=0;i<N;i++)o[i]=read(LAND,down-max(0,LAG[i])*.5,i)*hard;return o}
  const left=A.left??1,T=max(.2,A.t+left),big=mix(.32,1,sst(.5,1.1,T)),s=A.seed||0;
  if(!A.base||Math.abs(A.span-T)>.02){A.base=track(when(T).map((x,i)=>[x,BASE[i]]));A.span=T}
  // what the trick itself asks for counts more than the pose of the jump, as long as it is on
  const n=A.turn,g=A.grab,gw=g?g.w*g.w*(3-2*g.w):0,q=n?n.p:0,tw=n?sst(0,.08,q)*(1-sst(n.n-.16,n.n,q)):0,own=max(.85*tw,.80*gw),arm=max(.92*tw,.85*gw);
  for(let i=0;i<N;i++){const k=PARTS[i];o[i]=big*read(A.base,A.t-LAG[i],i)*(1-(k[0]==='A'||k[0]==='B'?arm:k==='bz'?.35*max(tw,gw):own))}
  // no two jumps are alike
  o[at.Aa]+=big*.13*sin(s*3.1)*(1-arm);o[at.Ba]+=big*.13*sin(s*4.7+1)*(1-arm);o[at.Ae]+=big*.16*sin(s*2.3+2)*(1-arm);o[at.ct]+=big*.07*sin(s*5.3);o[at.bt]+=big*.10*sin(s*1.9+.5)*sst(.15,.4,A.t)*sst(.12,.4,left);
  // he never keeps still: he balances with the arms, and drifts. more the longer he floats, and none of it off the lip and on the way down
  const w=big*sst(.12,.45,A.t)*sst(.10,.45,left);o[at.Aa]+=w*.13*wave(t,1+s);o[at.Ba]+=w*.13*wave(t,2+s);o[at.Ao]+=w*.12*wave(t,3+s);o[at.Bo]+=w*.12*wave(t,4+s);o[at.Ae]+=w*.12*wave(t,5+s);o[at.Be]+=w*.12*wave(t,6+s);o[at.ct]+=w*.05*wave(t,7+s);o[at.cr]+=w*.04*wave(t,8+s);o[at.bp]+=w*.05*wave(t,9+s);o[at.br]+=w*.05*wave(t,10+s);o[at.bt]+=w*.05*wave(t,11+s);
  if(n&&KEYS[n.q.id]){const l=KEYS[n.q.id],late=n.rate/n.q.secs,on=sst(0,.10,n.p/late),free=n.q.kind==='board'?1:1-.45*gw;
    // more than one turn: he stays as small as he is in the middle of it
    for(let i=0;i<N;i++){const p=q-LAG[i]*late,x=p<.48?p:p>n.n-.52?p-n.n+1:.48,k=PARTS[i];o[i]+=read(l,x,i)*(k[0]==='A'||k[0]==='B'?free:1)*on}
    if(n.q.kind==='body')o[at.bz]=min(o[at.bz],.36)}
  if(g){const[x,y]=GRAB[g.q.id]||GRAB[1],h=gw*(1-Math.exp(-max(0,g.on)/.20))*(.86+.10*sin(g.on*2.6+s)+.04*sin(g.on*5.3+s*2)),whole=n?.q.kind==='body'?sst(0,.12,q)*(1-sst(n.n-.24,n.n,q)):0,turning=1-.45*whole;
    // while he turns over as well he leaves out part of the show, and all of him is tipped already
    for(let i=0;i<N;i++){const k=PARTS[i][0];o[i]+=x[i]*gw+y[i]*h*(k==='w'?1-whole:turning)}}
  // a second arrow has made another trick of the one he was in: he goes over to that from how he is, and doesn't jump there
  {const id=n?.q.id||0;if(A.last&&id&&A.was&&id!==A.was){A.gap??=new Float64Array(N);for(let i=0;i<N;i++)A.gap[i]=A.last[i]-o[i];A.gapAt=A.t}const k=A.gap?1-sst(0,.26,A.t-A.gapAt):0;if(k>0)for(let i=0;i<N;i++)o[i]+=A.gap[i]*k;A.last??=new Float64Array(N);A.last.set(o);A.was=id}
  // nobody bends any farther than this
  o[at.cr]=clamp(o[at.cr],-.45,.85);o[at.cp]=clamp(o[at.cp],-.55,.55);o[at.ct]=clamp(o[at.ct],-.65,.65);o[at.np]=clamp(o[at.np],-.45,.34-.14*gw);o[at.nt]=clamp(o[at.nt],-.62,.50);o[at.Ae]=clamp(o[at.Ae],-.3,1.5);o[at.Be]=clamp(o[at.Be],-.3,1.5);o[at.bz]=min(o[at.bz],n?.q.kind==='body'?mix(.41,.34,sst(0,.12,q)*(1-sst(n.n-.24,n.n,q))):.41);
  return o};
