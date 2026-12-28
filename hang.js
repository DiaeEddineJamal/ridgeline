// How a body works on the way over the cliff: reaching for the small chute, the step off the edge, the short fall, the shock of the opening, the look up, both hands to the handles, hanging, steering, braking, diving, the flare, and the first seconds back on the snow.
// Set after how people do it: a slider-down jump with the chute in the hand (moab.baseaccess.org), weight shift with the outer knee up (NZHGPA TM02), elbows back as the hands come down, then pushed straight (USPA school, E). Poses are numbers added to the one he has in the air, as in stunt.js, with some of their own (MORE)
import {PARTS} from './stunt.js';
import {clamp,mix,sst} from './world.js';
import {tillLip} from './flights.js';
const {sin,min,max,abs,exp,PI}=Math;
// sa, sb: left and right shoulder up, sf: both forward.   P: the left wrist, seen from its shoulder, in the way his chest stands: x out to its side, y ahead, z up, in metres. e: where the elbow points, 0 out, 1.57 down. f: and how much ahead (minus: behind him). m: where the palm looks, 0 ahead, 1 down, 2 inward. g: how far the fist is closed.   Q: the right one, the same way
export const MORE=['sa','sb','sf','Px','Py','Pz','Pe','Pf','Pm','Pg','Qx','Qy','Qz','Qe','Qf','Qm','Qg'];
const ALL=[...PARTS,...MORE],N=ALL.length,K=PARTS.length,at=Object.fromEntries(ALL.map((k,i)=>[k,i]));
const pose=(...l)=>{const a=new Float64Array(N);for(const o of l)for(const k in o){if(k==='P'||k==='Q'||k==='both'){for(const s of k==='both'?['P','Q']:[k])'xyzefmg'.split('').forEach((c,i)=>{if(o[k][i]!==undefined)a[at[s+c]]=o[k][i]})}else{if(!(k in at))throw new Error('no such part: '+k);a[at[k]]=o[k]}}return a};
// how quickly each of the new ones follows, and how much it is held back
const FAST=MORE.map(k=>/^[PQ][xyz]/.test(k)?[k[0]==='P'?3.9:3.6,.74]:/^[PQ]g/.test(k)?[7,.95]:/^[PQ]/.test(k)?[3.4,.85]:[4.6,.72]);
// ---------- hanging: hips and chest square to the way he flies, legs out ahead of him with the board nearly along his way, hands at the handles before his face, where he sees them himself (eyes.js)
const HANG={hz:.07,hp:.12,ht:.60,cp:.10,ct:.62,cr:-.04,np:-.02,nt:-.10,bt:.34,by:.62,bz:.42,br:.14,bp:.12,sa:.12,sb:.12,sf:.08,both:[.07,.43,.10,.80,-.05,.25,1]};
// what is added for each thing he does under it. all of them can be there at once, in part
const LEFT={hr:-.06,cr:-.09,ct:.10,hz:.01,bx:.05,bp:-.17,bt:.10,br:.02,nt:.42,np:-.06,sa:-.20,sb:.10,Px:-.03,Py:.00,Pz:-.24,Pe:.35,Pf:-.45,Pm:.45,Qx:.02,Qy:-.03,Qz:.12},
  RIGHT={hr:.06,cr:.11,ct:-.12,hz:.01,bx:-.05,bp:.17,bt:-.12,br:.02,nt:-.46,np:-.06,sa:.10,sb:-.20,Qx:-.03,Qy:.00,Qz:-.24,Qe:.35,Qf:-.45,Qm:.45,Px:.02,Py:-.03,Pz:.12},
  BRAKE={hp:.10,cp:-.02,by:.12,bz:.04,br:-.10,np:-.04,sa:-.28,sb:-.28,sf:-.05,Px:-.03,Qx:-.03,Py:-.02,Qy:-.02,Pz:-.30,Qz:-.30,Pe:.45,Qe:.45,Pf:-.60,Qf:-.60,Pm:.65,Qm:.65},
  DIVE={hz:.02,hp:-.20,cp:-.34,by:-.20,bz:.09,br:.34,np:.26,sa:.12,sb:.12,sf:.16,Px:.01,Qx:.01,Py:.03,Qy:.03,Pz:.10,Qz:.10,Pe:-.45,Qe:-.45},
  // the ground is near: he stands up out of the seat, legs long, the board turns along the way he goes, eyes on the spot
  REACH={hz:.03,hp:-.06,ht:-.30,cp:-.02,ct:-.18,by:-.45,bz:-.41,bt:-.22,br:-.12,bp:-.02,np:-.14},
  FLARE={hp:.03,cp:-.02,sa:-.44,sb:-.44,sf:-.04,Px:-.03,Qx:-.03,Py:-.24,Qy:-.24,Pz:-.60,Qz:-.60,Pe:.40,Qe:.40,Pf:-.95,Qf:-.95,Pm:1.1,Qm:1.1};
// under the wing he looks where he flies with all of him: the board that is strapped to his feet lies across below him, one boot beside the other, legs hanging, toes a little down. FACE turns him there out of the way he rides and is gone half a second before he touches down. TURNS: the parts of it that turn, the rest goes as soon as he reaches for the ground
const FACE={ht:.16,bt:1.17,bx:-.01,by:-.27,bz:-.37,br:.16,bp:-.10,nt:-.04},TURNS=/^[hbn]t$|^b[rpx]$/;
// along the snow under the wing: low in the knees, and leaning over until the inner hand draws through it
const SKIM={hz:-.26,hp:.10,cp:.06,by:.04,np:-.02},HANDS={hz:-.24,hr:.62,cr:1.08,ct:-.10,np:-.05,Qx:.50,Qy:-.24,Qz:-.36,Qe:.2,Qf:-.7,Qm:.8,Qg:-.6,sb:-.30,sa:.12},HANDL={hz:-.24,hr:-.62,cr:-1.10,ct:.10,np:-.05,Px:.50,Py:-.26,Pz:-.36,Pe:.2,Pf:-.7,Pm:.8,Pg:-.6,sa:-.30,sb:.12};
// the wing has let go of the air: legs fly forward, arms up after the lines
const DROPS={hp:.14,cp:.16,by:.16,bz:.10,br:-.16,np:.18,Pz:.16,Qz:.16,sa:.16,sb:.16};
const FC=pose(FACE),SK=pose(SKIM),HR=pose(HANDS),HL=pose(HANDL),DR=pose(DROPS),TN=ALL.map(k=>TURNS.test(k));
const L=pose(LEFT),R=pose(RIGHT),B=pose(BRAKE),D=pose(DIVE),T=pose(REACH),F_=pose(FLARE);
// ---------- the way there. seconds since the edge, before it below nothing. what is left out stands as in the line before it, so that nothing is forgotten on the way
const FREE={both:[.17,.10,-.24,.9,-.3,1.4,.25]};   // arms beside him
const build=l=>{let o={};return l.map(([t,q,clean])=>{o=clean?{...q}:{...o,...q};for(const k of['P','Q'])if(q.both){o[k]=q.both.slice()}delete o.both;return[t,pose(o)]})};
const WAY=build([
  // riding: he comes up out of the crouch, looks for the edge, and the right hand goes back to the pouch under the pack
  [-1.25,{...FREE,ht:.05}],
  [-.86,{hz:.02,cp:.03,cr:.10,ct:-.10,np:-.10,sb:-.10,P:[.20,.24,-.16,.6,-.1,1.2,.2],Q:[.02,-.20,-.38,.35,-1,1.6,.2]}],
  [-.58,{hz:.00,ct:-.14,cr:.12,Q:[-.05,-.27,-.43,.25,-1,1.7,.9],np:-.14}],
  // chute in the fist. down into the knees, both arms back
  [-.24,{hz:-.17,hr:.10,cr:.24,cp:-.05,ct:-.04,np:.04,sa:-.06,sb:-.04,P:[.22,-.16,-.30,.5,-.8,1.5,.3],Q:[.20,-.24,-.32,.5,-.9,1.5,1]}],
  // off: long from the heels to the crown, the left arm leads up and ahead, the right one is out with the chute
  [.02,{hz:.10,hp:.08,hr:.02,cr:.04,cp:.14,ht:.16,ct:.10,np:.06,bp:.16,sa:.26,sb:.12,sf:0,P:[.10,.36,.22,.35,.1,.6,.3],Q:[.36,-.02,.10,.4,-.4,.9,1]}],
  // the throw, from the shoulder through the elbow to the wrist, and the chest goes the other way
  [.13,{hz:.08,hp:.10,cp:.12,ct:.24,ht:.26,bp:.10,sb:.30,P:[.24,.34,.12,.3,0,.8,.25],Q:[.30,-.26,.32,.1,-.6,.5,1]}],
  [.24,{ct:-.02,ht:.34,cp:.08,bt:.20,bz:.06,sb:.16,P:[.33,.26,.06,.2,-.1,.9,.2],Q:[.47,-.10,.14,.4,-.3,.8,.05]}],
  // the short fall: chest open, hips ahead, arms out and bent, legs behind him, chin up
  [.46,{hz:.04,hp:.24,ht:.48,cp:.36,cr:-.02,ct:.30,np:.16,nt:-.04,bt:.46,by:-.30,bz:.22,br:.42,bp:.04,sa:.12,sb:.12,sf:-.08,P:[.36,.13,.16,.75,-.2,.7,.15],Q:[.36,.09,.14,.75,-.2,.7,.15]}],
  // the lines are out: a tug at the shoulders. then the shock: shoulders up to the ears, chin on the chest, hands thrown forward and down, legs flying out ahead of him
  [.66,{hp:.20,cp:.26,np:.06,by:-.26,sa:.20,sb:.20,P:[.32,.22,.14,.7,-.1,.7,.15],Q:[.32,.18,.12,.7,-.1,.7,.15]}],
  [.90,{hz:.03,hp:.16,ht:.58,cp:-.16,ct:.40,np:-.24,bt:.64,by:.22,bz:.14,br:-.12,sa:.44,sb:.44,sf:.12,P:[.22,.40,-.08,.8,.0,1.0,.2],Q:[.24,.38,-.12,.8,.0,1.0,.2]}],
  [1.10,{hp:.24,cp:-.18,np:-.20,by:.36,bz:.30,br:-.34,sa:.40,sb:.40,P:[.16,.36,-.20,.9,-.1,1.1,.3],Q:[.18,.35,-.22,.9,-.1,1.1,.3]}],
  // he swings back under it, and the first look goes up: is all of it open. the left hand is on its way already
  [1.36,{hp:.12,ht:.62,cp:.08,ct:.42,np:.36,by:.22,bz:.17,br:.02,bt:.74,sa:.28,sb:.26,sf:.02,P:[.08,.24,.20,.9,.15,.5,.4],Q:[.12,.28,.04,.9,.05,.8,.3]}],
  [1.62,{hp:.04,cp:.22,np:.98,by:.00,bz:.10,br:.22,sa:.34,sb:.32,P:[.06,.10,.44,.6,.25,.1,.5],Q:[.07,.14,.36,.7,.2,.2,.4]}],
  // fists round the handles, and one short pull to free them, elbows back and down
  [1.84,{hp:.08,cp:.18,np:.80,by:.07,sa:.36,sb:.36,P:[.08,.10,.43,.6,.2,.1,1],Q:[.08,.11,.43,.6,.2,.1,1]}],
  [2.12,{hp:.13,cp:.09,np:.16,by:.24,sa:-.02,sb:-.02,P:[.11,.19,.06,1.05,-.45,.6,1],Q:[.11,.18,.05,1.05,-.45,.6,1]}],
  [2.45,{...HANG,hp:.08,by:.09,np:.08,sa:.20,sb:.20,both:[.10,.16,.37,.7,.12,.1,1]}],
  [2.85,HANG,true]]);
// opened in a jump there is no time for all that: the right hand tears it off his back and throws, both hands go up after the lines, and before it carries he has the handles. on the same clock, which runs faster until it flies (glide.js, start)
const QUICK=build([
  [.30,{hz:.02,hp:.06,hr:.02,ht:.20,cp:.12,cr:.10,ct:-.12,np:-.06,bt:.10,bz:.16,by:.02,br:.10,sb:.10,P:[.24,.26,.06,.6,-.1,.8,.3],Q:[.10,-.20,-.10,.4,-.8,1.3,.9]}],
  [.66,{hp:.12,ht:.40,cp:.14,cr:.02,ct:.18,np:.10,bt:.24,sa:.24,sb:.30,P:[.24,.30,.22,.6,.0,.6,.3],Q:[.34,.06,.28,.4,-.4,.6,.6]}],
  [1.10,{hp:.14,ht:.56,cp:.04,ct:.46,cr:-.02,np:.10,bt:.36,by:.26,bz:.30,br:.06,sa:.34,sb:.34,sf:.06,P:[.12,.30,.36,.7,.1,.4,.7],Q:[.14,.26,.36,.7,.1,.4,.7]}],
  [1.55,{...HANG,bz:.40,sa:.20,sb:.20,both:[.09,.36,.24,.75,.02,.2,1]}],
  [2.0,HANG,true]]);
// knees up to the chest while he turns over, elbows in: small is quick
const FOLD=pose({hp:-.16,cp:-.22,bz:.13,by:-.10,br:.16,np:.10,sa:.10,sb:.10,Py:-.10,Qy:-.10,Pz:-.10,Qz:-.10,Pe:.25,Qe:.25});
const SET=WAY.at(-1)[1],OFF=WAY[0][0];
// ---------- down again. seconds since the snow: the board slaps flat, ankles, knees and hips give way one after the other, the hands let go and come up in front of him, and he rides off
const DOWN=build([
  [0,{hz:-.02,ht:.16,ct:.10,cr:.04,cp:-.02,np:-.12,sa:-.20,sb:-.20,P:[.09,.10,-.42,.9,-.9,1.2,1],Q:[.09,.10,-.42,.9,-.9,1.2,1]}],
  [.10,{hz:-.17,hr:.08,cr:.22,cp:-.04,np:-.02,sa:-.10,sb:-.10,P:[.18,.20,-.38,.7,-.5,1.3,.5],Q:[.17,.18,-.38,.7,-.5,1.3,.5]}],
  [.24,{hz:-.33,hr:.18,cr:.52,ht:.08,ct:.04,cp:.02,np:.12,sa:.10,sb:.06,sf:.10,P:[.30,.30,-.16,.5,-.1,1.1,.2],Q:[.28,.22,-.20,.6,-.2,1.1,.2]}],
  [.46,{hz:-.24,hr:.12,cr:.38,cp:.04,ct:-.06,np:.10,sa:.12,sb:.10,P:[.36,.20,.02,.4,-.1,.9,.2],Q:[.36,.06,-.04,.5,-.2,.9,.2]}],
  [.80,{hz:-.08,hr:.04,cr:.16,ht:.02,ct:.02,cp:.02,np:.02,sa:.02,sb:.02,sf:0,P:[.27,.12,-.16,.7,-.3,1.2,.2],Q:[.27,.02,-.18,.7,-.3,1.2,.2]}],
  [1.30,{hz:0,hr:0,cr:0,cp:0,ct:0,ht:0,np:0,sa:0,sb:0,...FREE}]]);
export const AFTER=1.30;
// ---------- a line through poses that never stops on the way (as in stunt.js), each part a little before or after the plan: the head first, hips and legs last, and the right arm not with the left
const LAG=ALL.map(k=>k[0]==='n'?-.07:k[0]==='s'?-.03:k[0]==='P'?-.05:k[0]==='Q'?-.02:k[0]==='c'?-.03:k[0]==='b'?-.01:-.02);
const line=l=>{const T=l.map(q=>q[0]),P=l.map(q=>q[1]),n=l.length,M=P.map((p,i)=>{const m=new Float64Array(N);if(i>0&&i<n-1)for(let k=0;k<N;k++){const a=(p[k]-P[i-1][k])/(T[i]-T[i-1]),b=(P[i+1][k]-p[k])/(T[i+1]-T[i]);if(a*b>0){const w=(T[i+1]-T[i])/(T[i+1]-T[i-1]),c=3*min(abs(a),abs(b));m[k]=clamp(w*a+(1-w)*b,-c,c)}}return m});return{T,P,M,n}};
const read=({T,P,M,n},x,k)=>{if(x<=T[0])return P[0][k];if(x>=T[n-1])return P[n-1][k];let i=1;while(T[i]<x)i++;const h=T[i]-T[i-1],s=(x-T[i-1])/h,r=s*s,c=r*s;return(2*c-3*r+1)*P[i-1][k]+(c-2*r+s)*h*M[i-1][k]+(3*r-2*c)*P[i][k]+(c-r)*h*M[i][k]};
const FAST_=line(QUICK),UPWARD=line(WAY),DOWNWARD=line(DOWN);
const wave=(t,k)=>sin(t*(1.3+.31*k)+k*2.4)*.6+sin(t*(2.7-.17*k)+k*4.1)*.4;
// where all of him wants to be. q: {t: seconds since the edge, bank, brake, dive, load, high: metres over the ground, sink: how fast that shrinks}. down: seconds since he touched it, hard: how hard, 1 for a usual landing. o: a number for every part
const o=new Float64Array(N);
export const aimHang=(q,t,down,hard)=>{
  if(!q){for(let i=0;i<N;i++)o[i]=read(DOWNWARD,down+LAG[i],i)*(i<K&&/^h[zr]|^c[rp]/.test(ALL[i])?mix(.55,1.15,clamp(hard,0,1)):1);return o}
  for(let i=0;i<N;i++)o[i]=read(q.quick?FAST_:UPWARD,q.t-LAG[i],i);const on=q.quick?sst(1.2,1.9,q.t):sst(2.0,2.7,q.t);
  // how far he is turned to the front: as soon as the wing has caught him, and out of it again just before he is down
  const left=q.high/max(1.5,q.sink),turned=(q.quick?sst(.62,1.5,q.t):sst(.55,1.5,q.t))*sst(.26,.80,left)*(1-(q.skim||0));if(on<=0){if(turned>0)for(let i=0;i<N;i++)if(TN[i])o[i]+=turned*FC[i];o[at.bt]=min(o[at.bt],1.55);return o}
  // steering, brakes and dive each with a weight, the flare on top when the ground comes: half of it he does by himself
  const l=sst(0,1,clamp(-q.bank/.62,0,1))*on,r=sst(0,1,clamp(q.bank/.62,0,1))*on,near=on*(1-sst(.8,2.6,left)),fl=on*(1-sst(.34,1.05,left))*mix(.62,1,q.brake),b=q.brake*on*(1-near*.35)*(1-fl),d=q.dive*on*(1-near);
  for(let i=0;i<N;i++)o[i]+=(l*L[i]+r*R[i])*(1-.6*near)*(1-.8*fl)+b*B[i]+d*D[i]+near*T[i]+fl*F_[i]+(q.fold||0)*FOLD[i]+turned*(TN[i]?1:on*(1-near))*FC[i]+(q.skim||0)*SK[i]+max(0,q.hand||0)*HR[i]+max(0,-(q.hand||0))*HL[i]+(q.stall||0)*DR[i];
  o[at.bt]=min(o[at.bt],mix(1.6,1.52,turned));   // on the way there the legs swing round farther than that
  // he never hangs still: legs swing after every turn, hands feel for the wing, he breathes. more weight pulls the shoulders up and the legs down
  const w=on*(1-.7*near),n=q.load-1;o[at.bx]+=clamp(.30*(q.lag||0),-.14,.14)*w;o[at.by]+=w*.035*wave(t,1);o[at.bt]+=w*.07*wave(t,2);o[at.bp]+=w*.05*wave(t,3);o[at.br]+=w*.06*wave(t,4);o[at.hr]+=w*.02*wave(t,5);o[at.nt]+=w*.09*wave(t,6)*(1-max(l,r));o[at.np]+=w*.04*wave(t,7);
  o[at.Pz]+=w*(.028*wave(t*1.4,8)-.05*n);o[at.Qz]+=w*(.028*wave(t*1.4,9)-.05*n);o[at.Py]+=w*.018*wave(t*1.3,10);o[at.Qy]+=w*.018*wave(t*1.3,11);o[at.sa]+=w*(.012*sin(t*1.9)+.10*clamp(n,-.5,1));o[at.sb]+=w*(.012*sin(t*1.9)+.10*clamp(n,-.5,1));o[at.bz]-=w*.05*clamp(n,-.6,1);
  return o};
// falling free, without the wing: folded up like somebody who dives (up held), or arms and legs out against the air (space held). added to the pose of a jump (stunt.js, aim). a trick has its own
const SPREAD=pose({hp:.20,cp:.26,np:.10,hz:.05,bz:.05,by:-.10,br:.12,Aa:.62,Ba:.70,Ae:-.25,Be:-.25,Ao:-.12,Bo:.12}),DIVES=pose({hz:-.06,hp:-.14,cp:-.30,cr:.10,np:.22,bz:.20,by:-.06,Aa:-.42,Ba:-.42,Ae:.20,Be:.20});
export const falls=(A,l)=>{const w=A.wide_||0,s=A.turn||A.grab?0:A.small_||0;if(w+s>.01)for(let i=0;i<K;i++)l[i]+=w*SPREAD[i]+s*DIVES[i]};
// is any of this wanted now, and how much. g: the ride. before the edge from OFF seconds on, after the snow for AFTER seconds
export const early=g=>{if(g.wing||g.air||g.crash||!(g.v>6))return null;const t=tillLip(g.s,g.v);return t>OFF?t:null};
export {FAST,ALL,K,at as PART,SET,pose};
