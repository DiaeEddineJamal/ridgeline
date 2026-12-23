// How a body works in the air. The clips know nothing of it: here are the poses of a jump and of every trick, as numbers added to the pose he rides in, each with the moment it belongs to.
// Feel (motion.js) lets springs run after them, every part of him at its own pace: the feet are quick, the shoulders slower, the arms last. That is what makes one flowing movement of it. Figure lays the bones.
import {clamp,mix,sst} from './world.js';
const {sin,max,min}=Math;
// b: the board with the feet on it: p nose up, r right edge down, t nose to the left, and shifted by x (to the right, where his toes point), y (ahead), z (up)
// L, R: the left foot, in front, and the right one, over the tail: shifted x y z off the board, p toes up, t turned to the left, r rolled
// h: hips, c: chest (p leaning back, r leaning to the right, t turned to the left, and the hips up and down z). n: head (p back, t to the left). A, B: left and right arm: a up, o round to the left, e bent at the elbow
export const PARTS=['bp','br','bt','bx','by','bz','Lx','Ly','Lz','Lp','Lt','Lr','Rx','Ry','Rz','Rp','Rt','Rr','hz','hp','hr','ht','cp','cr','ct','np','nt','Aa','Ao','Ae','Ba','Bo','Be'];
const at=Object.fromEntries(PARTS.map((k,i)=>[k,i])),pose=o=>{const a=new Float64Array(PARTS.length);for(const k in o)a[at[k]]=o[k];return a};
// how fast the spring of each part is (a second) and how much it is held back: less than 1 swings past and comes back
export const SPRING=PARTS.map(k=>/^[LR]/.test(k)?[8.5,.86]:k[0]==='b'?[7,.74]:k[0]==='h'?[4.6,.70]:k[0]==='c'?[3.7,.62]:k[0]==='n'?[3.6,.72]:[3.3,.52]);
// a jump with nothing in it is an ollie: he stretches off the lip and the tail goes down, then the knees come up with the board under them, and before the ground comes the legs reach for it
const POP=pose({hz:.09,hp:.10,cp:.20,np:.08,bp:.46,bz:.07,Lz:.03,Lp:.12,Rp:-.10,Aa:.85,Ba:.75,Ae:-.10,Be:-.10}),
  UP=pose({hz:-.07,hp:-.12,cp:-.24,np:.05,bp:.05,bz:.24,bt:.05,ct:-.10,Aa:.46,Ba:.55,Ao:-.10,Bo:.12,Ae:.10,Be:.14}),
  DOWN=pose({hz:.03,hp:-.02,cp:-.10,np:-.10,bp:-.07,bz:-.01,Aa:.70,Ba:.66,Ao:.10,Bo:-.05,Ae:-.05});
// the end of every trick with the board: the feet come down on it, front foot first, and it presses the knees together a little
const CATCH=[[.76,{Lz:.19,Rz:.21,Ly:.04,Ry:-.04,Lp:.10,Rp:.06,hz:.03,cp:-.26,np:-.42,Aa:.42,Ba:.40}],[.89,{Rz:.02,hz:-.05,cp:-.20,np:-.24,Aa:.02,Ba:.05,Ae:.20,Be:.20}],[1,{}]];
// by the number of the trick (tricks.js): how he stands after which share of it
const KEYS=[null,null,null,
  // shove-it: the shoulders wind up with the board, the back foot scoops the tail round behind him, and everything over the hips turns against it
  [[0,{}],[.09,{ct:-.34,ht:-.14,Ao:-.30,Bo:-.30,Rz:-.01,Rp:-.32,bp:.20,np:-.28,Lz:.04,hz:-.05}],[.21,{ct:.40,ht:.26,Rx:-.30,Ry:.04,Rz:.05,Rp:-.55,Rt:.35,Lz:.22,Ly:.05,Lp:.18,Aa:.35,Ba:.62,Ao:.35,Bo:.35,np:-.42,hz:.05,cp:-.10,cr:.10}],[.48,{ct:.26,ht:.12,Lz:.33,Rz:.35,Rx:-.06,Lx:.03,Ly:.07,Ry:-.06,Lp:-.16,Rp:-.26,hz:.08,hp:-.10,cp:-.30,np:-.50,Aa:.30,Ba:.46,Ao:.22,Bo:.20}],...CATCH],
  // kickflip: the front foot slides up and flicks off the edge behind his heels, ahead and out, the chest leans the other way
  [[0,{}],[.09,{Lx:.03,Ly:-.05,Rp:-.30,bp:.26,np:-.28,ct:.20,cp:-.10,Ao:.2,hz:-.05}],[.21,{Lx:-.32,Ly:.20,Lz:.13,Lp:-.55,Lt:.45,Lr:.25,Rz:.20,Rx:.03,ct:-.26,cr:.22,ht:-.20,hz:.06,Aa:.52,Ba:.30,Ao:-.25,Bo:-.15,np:-.44}],[.48,{Lx:-.10,Ly:.09,Lz:.36,Rz:.35,Lp:-.12,Rp:-.22,Ry:-.05,ct:-.14,cr:.06,hp:-.10,hz:.08,cp:-.30,np:-.52,Aa:.42,Ba:.34,Ao:-.12,Bo:-.10}],...CATCH],
  // spin: wound up to the left, thrown to the right, arms in to turn fast, arms out to stop it. he looks where he is going to be
  [[0,{}],[.09,{ct:.55,ht:.20,Ao:.50,Bo:.45,hz:-.06,Aa:.1,Ba:.1,nt:.15}],[.26,{ct:-.55,ht:-.20,Ao:-.55,Bo:-.35,Aa:-.05,Ba:-.10,Ae:.75,Be:.75,nt:-.50,bt:-.14,bz:.05}],[.52,{ct:-.32,ht:-.10,Aa:-.40,Ba:-.40,Ae:1.35,Be:1.35,nt:-.60,cp:-.08,bz:.06}],[.80,{ct:.18,Aa:.55,Ba:.60,nt:-.15,np:-.20,Ae:-.05,Be:-.05,bt:.10}],[1,{}]],
  // cork: the same, thrown over the shoulder
  [[0,{}],[.09,{ct:.50,cr:-.25,ht:.18,Aa:.45,Ba:.35,Ao:.35,Bo:.35,hz:-.05}],[.28,{ct:-.45,cr:.30,cp:-.05,Aa:.2,Ao:-.4,Ae:.6,nt:-.45,np:.15,bz:.08}],[.58,{ct:-.25,cr:.18,Aa:.30,Ae:.55,nt:-.55,bz:.08}],[.84,{ct:.12,Aa:.75,Ba:.65,np:-.22,nt:-.1}],[1,{}]],
  // backflip: arms and head go up and back, then he makes himself small, then he looks for the road over his forehead and opens
  [[0,{}],[.09,{hz:.07,hp:.20,cp:.46,np:.42,Aa:.95,Ba:.90,bp:.12}],[.28,{cp:.05,np:.30,bz:.06,Aa:.35,Ae:.4}],[.66,{np:.42,bz:.06,Aa:.2,Ae:.6}],[.86,{cp:.14,np:.30,Aa:.72,Ba:.70}],[1,{}]],
  // front flip: chest and chin go down between the knees
  [[0,{}],[.09,{hz:.06,hp:-.10,cp:-.42,np:-.40,Aa:.80,Ba:.80,bp:-.10}],[.28,{cp:-.14,np:-.45,bz:.06,Aa:-.35,Ae:.5}],[.66,{np:-.40,bz:.06,Aa:-.3,Ae:.7}],[.86,{cp:.16,np:.10,Aa:.60,Ba:.64}],[1,{}]]
].map(l=>l&&l.map(([p,o])=>[p,pose(o)]));
// grabs: how he goes down to it, and what he does with it the longer he holds on. indy: the front leg pushes the board out. method: the board comes up behind him, he arches his back and the free arm goes up
const GRAB=[null,[pose({hz:.02,bz:.02,cp:-.10,ct:-.12,Aa:.70,Ao:.15,Ae:-.15,np:-.05}),pose({bt:.36,bp:.16,by:.09,bx:.03,cr:.05,ct:-.12,Aa:.30,Ao:.25,nt:.25})],[pose({hz:.02,bz:.04,ct:.20,Ba:.75,Bo:-.15,Be:-.15}),pose({br:.42,bx:-.14,bz:.05,bt:-.16,cp:.26,ct:.22,hp:.10,Ba:.30,Bo:-.30,np:.16,nt:.18})]];
// where all of him wants to be at this moment. A: the jump (tricks.js), or nothing. t: a clock for what never keeps still
export const aim=(A,t,o)=>{o.fill(0);if(!A)return o;const left=A.left??1,k=mix(.38,1,sst(.45,1.0,A.T)),p=1-sst(.06,.24,A.t),d=1-sst(.10,.40,left),f=(1-p)*(1-d);
  for(let i=0;i<o.length;i++)o[i]=k*(POP[i]*p*(1-d)+UP[i]*f+DOWN[i]*d);
  // he balances all the while
  const w=k*f;o[at.Aa]+=w*.17*sin(t*3.3);o[at.Ba]-=w*.17*sin(t*3.0+.6);o[at.Ao]+=w*.12*sin(t*2.3);o[at.ct]+=w*.09*sin(t*2.6+1);o[at.cr]+=w*.05*sin(t*2.1);o[at.bp]+=w*.05*sin(t*2.8);o[at.br]+=w*.06*sin(t*2.2+2);
  const n=A.turn;if(n&&KEYS[n.q.id]){const l=KEYS[n.q.id],q=n.p<.5?n.p:n.p>n.n-.5?n.p-n.n+1:.5;let i=1;while(i<l.length-1&&l[i][0]<q)i++;const[a,x]=l[i-1],[b,y]=l[i],m=clamp((q-a)/(b-a),0,1),s=m*m*(3-2*m);
    // while the board turns by itself it stays where it was thrown: it is the feet that go up from it
    if(n.q.kind==='board')o[at.bz]*=.45;for(let i=0;i<o.length;i++)o[i]+=mix(x[i],y[i],s)}
  const g=A.grab;if(g){const[x,y]=GRAB[g.q.id],w=g.w*g.w*(3-2*g.w),h=w*sst(.05,.55,g.on);for(let i=0;i<o.length;i++)o[i]+=x[i]*w+y[i]*h}
  return o};
