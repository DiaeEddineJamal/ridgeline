// How a snowboarder stands on his board: low, knees bent and apart, shoulders along the board, all of him tipped into the bend with the hips farther in than the head, the arms working against it. Toe side and heel side are two different things: on his toes he pushes hips and knees over the edge and keeps his chest up, on his heels he sits down behind it and holds his arms out over his toes.
// Poses are numbers added to the one he stands up in, as in hang.js, and the same springs of motion.js run after them. All of it follows from the ride (carve.js), so a friend's rider does it as well.
// The stance of Downhill by ethanplusai (github.com/ethanplusai/downhill, MIT) was the example for how deep he leans and how his arms differ from edge to edge. The figure and every number here are our own
import {pose,ALL,PART as at} from './hang.js';
import {RUN,clamp,mix,sst} from './world.js';
const {sin,cos,abs,sign,min,max,atan2,PI}=Math,N=ALL.length,G=9.81;
// what the board is like, for whoever builds another one. half: half its width where he stands, wide: the same for the board with bindings (a run with KIT), sole: how high its underside lies over the snow in the rider's file, dig: how deep the edge goes in, in metres. knees: how far they are turned apart
export const BOARD={half:.085,wide:.122,sole:.0,dig:.030,knees:.30};
// TIP: how far over he goes at most, radians. the rest of a hard bend he bends in the hips
const TIP=.78;
//            riding along, ready for anything: the wrists out over nose and tail, the front one a little ahead
const EASY=pose({hz:-.15,hr:.10,cr:.16,ct:.10,ht:.04,cp:.02,np:.02,P:[.33,.20,-.27,.65,-.15,1.05,.18],Q:[.31,.06,-.27,.60,-.30,1.05,.18]});
// each of these is added, more or less of it. TOE, HEEL: the two edges. DOWN: folded up for speed. STOPT, STOPH: across the hill on the toes, looking over his shoulder, and on the heels, facing down it. SOFT: in deep snow he sits back
const TOE=pose({hz:-.10,hr:-.20,cr:-.30,cp:.02,ht:-.06,ct:-.10,np:.06,sa:-.08,sb:.10,P:[-.02,.16,-.13,.05,.10,.05,0],Q:[.09,-.17,.29,-.35,-.35,-.20,0]}),
  HEEL=pose({hz:-.15,hr:.20,cr:.36,cp:.00,ht:.14,ct:.24,np:-.02,sa:.02,sb:.03,sf:.10,P:[.10,-.04,.17,-.25,-.10,-.10,0],Q:[-.08,.32,.20,.10,.30,-.15,0]}),
  DOWN=pose({hz:-.13,hr:.24,cr:.62,cp:-.10,ct:.26,ht:.12,np:.26,sf:.10,P:[-.19,.14,.05,.40,.15,.35,.35],Q:[-.20,-.02,-.02,.30,-.40,.35,.35]}),
  STOPT=pose({hz:-.05,hr:-.10,cr:-.08,ct:.34,ht:.16,np:.02,P:[.10,-.10,.28,-.35,-.1,-.2,0],Q:[.10,.06,.24,-.35,.0,-.2,0]}),
  STOPH=pose({hz:-.12,hr:.12,cr:.20,ct:-.16,ht:-.08,np:-.04,P:[.10,.10,.26,-.35,.1,-.2,0],Q:[.08,.18,.22,-.35,.1,-.2,0]}),
  SOFT=pose({hz:.03,cp:.10,hp:.05,np:-.03,P:[.03,.02,.10,0,0,0,0],Q:[.04,-.05,.12,0,0,0,0]});
// what he sees of himself: through his own eyes the chest is open toward the way he goes and both hands are up in front of him, whatever the rest of him does, so that sleeves and gloves stand at the lower edge of the picture. BACK: and he sits a hand farther back, so that the nose of the board comes into view when he folds up, metres
const SEEN=pose({ct:.52,ht:-.12,cp:.15,sf:.10,P:[.31,.49,-.18,.60,-.05,1.15,.85],Q:[.07,.54,-.13,.65,.05,1.15,.85]}),ARMS=ALL.map((k,i)=>/^[PQ]|^c[tpr]$|^ht$|^sf$/.test(k)?i:-1).filter(i=>i>=0),BACK=.31;
const wave=(t,k)=>sin(t*(1.7+.37*k)+k*2.4)*.6+sin(t*(3.1-.21*k)+k*4.1)*.4;
const spring=(o,goal,f,z,dt)=>{const w=2*PI*f;o.v+=(w*w*(goal-o.x)-2*z*w*o.v)*dt;o.x+=o.v*dt;return o.x},new_=()=>({x:0,v:0});
// what of it all is wanted now. S: his Feel, where the springs of the lean are kept (S.snow). g: the ride. gives the poses, or nothing where he isn't on snow
const o=new Float64Array(N);
export const aimRide=(S,g,t,dt)=>{const C=g.edge,B=S.snow??={tip:new_(),hip:new_(),fore:new_(),stop:new_(),fold:new_(),soft:new_(),look:new_(),in:0};
  B.on=!!C;if(!C||g.crash||g.wing){if(C&&g.wing)spring(B.tip,S.bank.x,1.5,1,dt);else{B.tip.x=S.bank.x;B.tip.v=S.bank.v}for(const k of['hip','fore','stop','fold','soft','look'])spring(B[k],0,2,1,dt);B.in=0;B.old=null;return null}
  // the lean goes by what the edge gives, seen from the board: in a stop he leans back up the hill. the key itself is felt a moment before the board has answered
  const skew=C.aside(g),push=g.air?0:C.load*(abs(skew)>.01?sign(skew):0),want=clamp(atan2(push,G)*.94+.10*C.hand*(1-C.over),-TIP,TIP),across_=spring(B.old??={x:B.tip.x,v:B.tip.v},want,2.35,.80,dt);
  // carving, he leans by the very spring that turns the board (lean.js), so body, board and picture move as one. only with the board thrown across does his weight go its own way. in: the first moment on snow, over from however he stood before
  B.in=min(1,B.in+dt/.25);const one=sst(0,1,B.in)*(1-C.over),was=B.tip.x,l=B.tip.x=mix(across_,clamp(C.bank*.74,-TIP,TIP),one),e=l/TIP;B.tip.v=dt>0?(l-was)/dt:0;
  const turn=clamp(abs(e)*1.05,0,1)**1.25,across=spring(B.stop,sst(.35,1.1,abs(skew)),3,.9,dt),toe=l>0?1:0,edge=turn*(1-across),fold=spring(B.fold,g.tuck*(1-.55*turn),2.2,.9,dt),soft=spring(B.soft,sst(.3,1,max(C.kind.loose,C.deep)),1.4,1,dt),q=sst(4,24,g.v);
  // hips: into the bend before the shoulders, over the nose as it begins, over the tail as it ends and in deep snow
  spring(B.hip,(e>0?.085:.115)*e*(1-.55*across),2.0,.72,dt);spring(B.fore,.35*clamp(B.tip.v*sign(l)*.10,-.10,.12)-.07*soft*q-.03*across+.03*fold,1.7,.8,dt);spring(B.look,skew,3.4,1,dt);
  const E=toe?TOE:HEEL,X=toe?STOPT:STOPH;for(let i=0;i<N;i++)o[i]=EASY[i]+edge*E[i]+across*X[i]+fold*DOWN[i]+soft*SOFT[i];
  {const w=g.alone?0:(g.cam?.eye||0)*(1-.8*across);if(w>0){for(const i of ARMS)o[i]+=(SEEN[i]-o[i])*.85*w;const tip=.26*l*w;o[at.Pz]-=tip;o[at.Qz]+=tip;if(g.air){const up=w*sst(.18,.60,g.air.left??0);o[at.Pz]+=.14*w;o[at.Qz]+=.14*w;o[at.bz]+=.24*up;o[at.by]+=.18*up;o[at.bp]+=.32*up}}}
  // never still: the snow comes up through the knees, the hands feel for the balance. on ice the edge chatters
  const w=(.35+.65*q)*(1-.4*turn),r=C.strain;o[at.hz]+=w*(.016*wave(t*2.1,1)+.010*soft*wave(t*1.2,2))+r*.012*sin(t*61);o[at.cr]+=w*.035*wave(t,3);o[at.ct]+=w*.05*wave(t*.8,4);o[at.Pz]+=w*.035*wave(t*1.3,5);o[at.Qz]+=w*.035*wave(t*1.3,6);o[at.Py]+=w*.025*wave(t,7);o[at.Qy]+=w*.025*wave(t,8);
  // between two bends he comes up, and the arms swing through
  o[at.hz]+=.05*(1-turn)*min(1,abs(B.tip.v)*.35)*(1-fold);
  return o};
// the lean of all of him, board and body
export const tipped=S=>S.snow?.on?S.snow.tip.x:S.bank.x;
// what the poses have no number for: the hips to the side and ahead, the knees apart, the eyes down the hill however the board stands. l: life() of motion.js
export const posed=(l,g)=>{const B=g.feel.snow,k=g.feel.mine*(1-(g.moves.air||0));if(!B||!(k>0))return l;l.d[0]+=B.hip.x*k;l.d[1]+=(B.fore.x-(g.alone?0:BACK*(g.cam?.eye||0)*(1-B.stop.x)))*k;const a=BOARD.knees*k;l.knee[0]+=a;l.knee[1]-=a;l.head[2]=clamp(l.head[2]+.62*B.look.x*k,-1.15,1.15);return l};
// ---------- for Figure: on snow board, feet and legs tip as one piece about the travel axis, and the board stands on its edge instead of on trucks. of: how much each bone joins in. rise: how far all of it comes up so that the lower edge lies in the snow and not half the board
export const leans=names=>names.map(n=>n==='deck'||/foot|ball|wheel/.test(n)?1:/calf/.test(n)?.97:/thigh/.test(n)?.95:.93);
export const rise=(lean,pv)=>{const s=abs(sin(lean));return max(0,(RUN.KIT?BOARD.wide:BOARD.half)*s-(pv-BOARD.sole)*(1-cos(lean))-BOARD.dig*s)};
// a jump without a trick, seen through his own eyes: he keeps standing as he rides, hands up in front of him, so that one sees them against the sky
export const quiet=(g,A)=>!g.alone&&(g.cam?.eye||0)>.5&&!A.turn&&!A.grab;
