// How a snowboarder stands on his board: low, knees bent and apart, shoulders along the board, all of him tipped into the bend with the hips farther in than the head, the arms working against it. Toe side and heel side are two different things: on his toes he pushes hips and knees over the edge and keeps his chest up, on his heels he sits down behind it and holds his arms out over his toes.
// Poses are numbers added to the one he stands up in, as in hang.js, and the same springs of motion.js run after them. All of it follows from the ride (carve.js), so a friend's rider does it as well.
// The stance of Downhill by ethanplusai (github.com/ethanplusai/downhill, MIT) was the example for how deep he leans and how his arms differ from edge to edge. The figure and every number here are our own
import {pose,ALL,PART as at,early} from './hang.js';
import {RUN,clamp,mix,sst} from './world.js';
import {Arms} from './arms.js';
const {sin,cos,abs,sign,min,max,sqrt,exp,atan2,PI}=Math,N=ALL.length,G=9.81;
// what the board is like, for whoever builds another one. half: half its width where he stands, wide: the same for the board with bindings (a run with KIT), sole: how high its underside lies over the snow in the rider's file, dig: how deep the edge goes in, in metres. knees: how far they are turned apart
export const BOARD={half:.085,wide:.122,sole:.0,dig:.030,knees:.30};
// TIP: how far over he goes at most, radians. the rest of a hard bend he bends in the hips
const TIP=.78;
// ---------- what is added to the clip he rides in. hips, back, head and hands are laid anew on top of it (Body, below)
//            riding along, ready for anything: the wrists out over nose and tail, the front one a little ahead
const EASY=pose({hz:-.15,hr:.10,cr:.16,ct:.10,ht:.04,cp:.02,np:.02,P:[.33,.20,-.27,.65,-.15,1.05,.18],Q:[.31,.06,-.27,.60,-.30,1.05,.18]});
// each of these is added, more or less of it. TOE, HEEL: the two edges. DOWN: folded up for speed. STOPT, STOPH: across the hill on the toes, looking over his shoulder, and on the heels, facing down it. SOFT: in deep snow he sits back
const TOE=pose({hz:-.10,hr:-.20,cr:-.30,cp:.02,ht:-.06,ct:-.10,np:.06,sa:-.08,sb:.10,P:[-.02,.16,-.13,.05,.10,.05,0],Q:[.09,-.17,.29,-.35,-.35,-.20,0]}),
  HEEL=pose({hz:-.15,hr:.20,cr:.36,cp:.00,ht:.14,ct:.24,np:-.02,sa:.02,sb:.03,sf:.10,P:[.10,-.04,.17,-.25,-.10,-.10,0],Q:[-.08,.32,.20,.10,.30,-.15,0]}),
  DOWN=pose({hz:-.13,hr:.24,cr:.62,cp:-.10,ct:.26,ht:.12,np:.26,sf:.10,P:[-.19,.14,.05,.40,.15,.35,.35],Q:[-.20,-.02,-.02,.30,-.40,.35,.35]}),
  STOPT=pose({hz:-.05,hr:-.10,cr:-.08,ct:.34,ht:.16,np:.02,P:[.10,-.10,.28,-.35,-.1,-.2,0],Q:[.10,.06,.24,-.35,.0,-.2,0]}),
  STOPH=pose({hz:-.12,hr:.12,cr:.20,ct:-.16,ht:-.08,np:-.04,P:[.10,.10,.26,-.35,.1,-.2,0],Q:[.08,.18,.22,-.35,.1,-.2,0]}),
  SOFT=pose({hz:.03,cp:.10,hp:.05,np:-.03,P:[.03,.02,.10,0,0,0,0],Q:[.04,-.05,.12,0,0,0,0]});
const wave=(t,k)=>sin(t*(1.7+.37*k)+k*2.4)*.6+sin(t*(3.1-.21*k)+k*4.1)*.4;
const spring=(o,goal,f,z,dt)=>{const w=2*PI*f;o.v+=(w*w*(goal-o.x)-2*z*w*o.v)*dt;o.x+=o.v*dt;return o.x},new_=()=>({x:0,v:0});
// what of it all is wanted now. S: his Feel, where the springs of the lean are kept (S.snow). g: the ride. gives the poses, or nothing where he isn't on snow
const o=new Float64Array(N);
export const aimRide=(S,g,t,dt)=>{const C=g.edge,B=S.snow??={tip:new_(),hip:new_(),fore:new_(),stop:new_(),fold:new_(),soft:new_(),look:new_(),in:0};
  B.on=!!C;if(!C||g.crash||g.wing){if(C&&g.wing)spring(B.tip,S.bank.x,1.5,1,dt);else{B.tip.x=S.bank.x;B.tip.v=S.bank.v}for(const k of['hip','fore','stop','fold','soft','look'])spring(B[k],0,2,1,dt);B.in=0;B.old=null;B.body=null;return null}
  // the lean goes by what the edge gives, seen from the board: in a stop he leans back up the hill. the key itself is felt a moment before the board has answered
  const skew=C.aside(g),push=g.air?0:C.load*(abs(skew)>.01?sign(skew):0),want=clamp(atan2(push,G)*.94+.10*C.hand*(1-C.over),-TIP,TIP),across_=spring(B.old??={x:B.tip.x,v:B.tip.v},want,2.35,.80,dt);
  // carving, he leans by the very spring that turns the board (lean.js), so body, board and picture move as one. only with the board thrown across does his weight go its own way. in: the first moment on snow, over from however he stood before
  B.in=min(1,B.in+dt/.25);const one=sst(0,1,B.in)*(1-C.over),was=B.tip.x,l=B.tip.x=mix(across_,clamp(C.bank*.74,-TIP,TIP),one),e=l/TIP;B.tip.v=dt>0?(l-was)/dt:0;
  const turn=clamp(abs(e)*1.05,0,1)**1.25,across=spring(B.stop,sst(.35,1.1,abs(skew)),3,.9,dt),toe=l>0?1:0,edge=turn*(1-across),fold=spring(B.fold,g.tuck*(1-.55*turn),2.2,.9,dt),soft=spring(B.soft,sst(.3,1,max(C.kind.loose,C.deep)),1.4,1,dt),q=sst(4,24,g.v);
  // hips: into the bend before the shoulders, over the nose as it begins, over the tail as it ends and in deep snow
  spring(B.hip,(e>0?.085:.115)*e*(1-.55*across),2.0,.72,dt);spring(B.fore,.35*clamp(B.tip.v*sign(l)*.10,-.10,.12)-.07*soft*q-.03*across+.03*fold,1.7,.8,dt);spring(B.look,skew,3.4,1,dt);
  const E=toe?TOE:HEEL,X=toe?STOPT:STOPH;for(let i=0;i<N;i++)o[i]=EASY[i]+edge*E[i]+across*X[i]+fold*DOWN[i]+soft*SOFT[i];
  // never still: the snow comes up through the knees, the hands feel for the balance. on ice the edge chatters
  const w=(.35+.65*q)*(1-.4*turn),r=C.strain;o[at.hz]+=w*(.016*wave(t*2.1,1)+.010*soft*wave(t*1.2,2))+r*.012*sin(t*61);o[at.cr]+=w*.035*wave(t,3);o[at.ct]+=w*.05*wave(t*.8,4);o[at.Pz]+=w*.035*wave(t*1.3,5);o[at.Qz]+=w*.035*wave(t*1.3,6);o[at.Py]+=w*.025*wave(t,7);o[at.Qy]+=w*.025*wave(t,8);
  // the body for itself, and his hands where that body wants them
  {const H=(B.body??=new Body()).step(dt,g,t,l,{skew,across,fold,soft,q,since:S.thump?0:S.since,hard:S.flown?max(S.hard,.55):S.thump?clamp(S.thump/6.4,0,1.2):S.hard,sky:B.sky,pre:S.pre.x});for(let i=0;i<HANDS.length;i++)o[HANDS[i]]=H[i]}
  // between two bends he comes up, and the arms swing through
  o[at.hz]+=.05*(1-turn)*min(1,abs(B.tip.v)*.35)*(1-fold);
  return o};
// the lean of all of him, board and body
export const tipped=S=>S.snow?.on?S.snow.tip.x:S.bank.x;
// what the poses have no number for: the hips to the side and ahead, the knees apart, the eyes down the hill however the board stands. l: life() of motion.js
export const posed=(l,g)=>{const B=g.feel.snow;/* the fall begins with the very pose he had: it asks for it in its first instant (tumble in game.js) */if(B?.body&&!(g.crash>.005)){l.stand=B.body.now(g);if(!g.crash)l.stand.tell=at=>{B.sky={at,t:g.feel.t}};if(g.air&&!g.crash)l.stand.reach=at=>{g.feel.hands={at,t:g.feel.t}}}const k=g.feel.mine*(1-(g.moves.air||0));if(!B||!(k>0))return l;l.d[0]+=B.hip.x*k;l.d[1]+=(B.fore.x)*k;const a=BOARD.knees*k;l.knee[0]+=a;l.knee[1]-=a;l.head[2]=clamp(l.head[2]+.62*B.look.x*k,-1.15,1.15);return l};
// ---------- the body as others see it. Where hips, back, head, hands and knees are is said outright here, in the way the board goes (x to the side of his toes, y ahead, z up), and Figure (motion.js) lays the bones there.
// What drives what: the lean of the ride tips the board first, the hips follow it, the back follows the hips, the arms come last. So he comes over his board from the feet up, and never as one stiff pole
// how each edge is ridden, for a whole turn. all angles in radians.   shin: how far the shins stand forward over the toes, against the board: a boot gives way about thirty degrees and no more, and on the heels its back holds the calf. knee: how far the knees are bent. hip, back: how much of the lean pelvis and chest join in, so the back stays the more upright of the two. bow, fold: pelvis and chest bent forward over the thighs. open: chest turned toward the way he goes
const RIDE={tip:1.28,shin:.44,knee:1.12,bow:.20,fold:.44,open:.76},
  TOES={shin:.02,knee:.14,hip:.76,back:.34,bow:-.16,fold:-.19,open:-.14,P:[-.03,.02,-.08,0,0,.05,0],Q:[.04,-.12,.10,-.15,-.2,-.1,0]},
  HEELS={tip:.88,shin:-.10,knee:.04,hip:.52,back:.34,bow:.02,fold:.10,open:.08,P:[-.02,.14,.16,-.05,.10,-.1,0],Q:[.02,.27,.17,-.05,.15,-.1,0]};
// shin and thigh as they are seen from ahead, metres: a little less than they are long, for his feet stand apart
const SHIN=.428,THIGH=.402;
// SEAT: how near his hip joints come to the snow at most, SOLE: how high his ankles are over it
const SEAT=.28,SOLE=.12;
// hands, from the shoulders (as in hang.js). LOOSE: slow and easy, READY: at speed, TUCK: folded up, the front hand ahead of the front knee and the back one beside the back thigh, OVER: with the board across, SOFTLY: in deep snow, DROP, CATCH: what they do when he comes down, first and then
const LOOSE=[.17,.20,-.36,.95,-.25,1.25,.25,.23,.08,-.36,.95,-.35,1.25,.25],READY=[.19,.27,-.28,.80,-.15,1.10,.28,.30,.12,-.25,.80,-.30,1.10,.28],TUCK=[-.05,.31,.22,1.10,-.75,1.15,.55,.20,.00,-.36,.60,-.45,1.10,.50],OVER=[.26,.28,-.10,.55,.0,.95,.2,.32,.20,-.10,.55,-.1,.95,.2],
  HANDS=['P','Q'].flatMap(k=>'xyzefmg'.split('').map(c=>at[k+c]));
// how fast a person moves at most: board, legs and back tipping, radians a second, and hips up and down, metres a second
const QUICK={board:4.6,legs:2.8,back:2.4,knee:4.2};
// how quickly the knees take up a landing, in swings a second
const LAND=2.8;
// a spring that is never quicker than most
const go=(o,goal,f,z,most,dt)=>{const n=max(1,Math.ceil(dt*150)),h=dt/n,w=2*PI*f;for(let i=0;i<n;i++){o.v=clamp(o.v+(w*w*(goal-o.x)-2*z*w*o.v)*h,-most,most);o.x+=o.v*h}return o.x};
export class Body{
  constructor(){for(const k of['board','legs','back','shin','knee','y','open','look','hand','bump','float','give'])this[k]=new_();this.H=new Float64Array(14);this.fresh=true;this.z=null;this.vn=0;this.t=0;this.jar=0;this.even=1;this.off=[0,0,0];this.flew=false;this.got=false;this.had=0;this.by=9;this.ready=0;this.out=0;this.held=0}
  // l: the lean of the ride, radians, right more than 0
  step(dt,g,t,l,{skew,across,fold,soft,q,since,hard,pre,sky}){const C=g.edge,o=this,H=o.H,n=l/TIP,air=!!g.air,rate=o.rate=(o.rate||0)+((dt>0?(l-(o.was??l))/dt:0)-(o.rate||0))*(1-exp(-16*dt));o.was=l;o.t=t;const first=o.fresh;if(first){o.fresh=false;o.board.x=o.legs.x=o.back.x=l;o.shin.x=RIDE.shin;o.knee.x=RIDE.knee;o.open.x=RIDE.open}
    // the board: over a little before him
    const lean=l*(l>0?RIDE.tip:RIDE.tip*HEELS.tip)*(1-.22*across);o.roll=go(o.board,lean+clamp(.05*rate,-.13,.13),6,1,QUICK.board,dt);
    const legs=go(o.legs,lean,4.0,.92,QUICK.legs,dt),back=go(o.back,legs,1.9,.90,QUICK.back,dt),e=clamp(legs/TIP/1.2,-1,1),b=clamp(back/TIP/1.2,-1,1),w=e*e*(3-2*min(1,abs(e))),wb=min(1,b*b*(3-2*min(1,abs(b)))),E=e>0?TOES:HEELS,Eb=b>0?TOES:HEELS,k=1-.6*across;
    // the moment between two edges: light, and everything passes over the board. the knees fold there, or he would shoot up out of the one turn and drop into the next: his head goes on nearly level and the board swings through under him
    // out of his heels it takes more: there the thighs lie level, and as the legs come upright they would lift him a good half metre. so he folds from the moment the board turns back until his hips are over it
    const cross=sst(.6,2.2,abs(o.legs.v))*(1-sst(.15,.75,abs(e))),out=o.out+=(sst(.25,1.3,max(o.legs.v,.6*o.board.v))*sst(-.98,-.72,e)*(1-sst(.10,.60,e))*(1-fold)*(o.sat>.3?1:0)-o.out)*(1-exp(-14*dt));o.cross=max(cross,out);o.sat=max(e<0?w:0,(o.sat||0)-dt*1.4);
    // held for long a turn presses him a little deeper, slowly, and lets him up as it ends
    o.held+=((w>.55&&!air?sst(.5,.9,w)*(1-fold):0)-o.held)*(1-exp(-(w>.55?2.0:3.4)*dt));
    // what he weighs in the turn presses him down, and a landing goes into the knees at once and comes up slowly
    const G_=air?0:max(0,C.load/G-1),fell=air?0:hard*(1-sst(.20,1.25,since)),down=fell*(e<0?1-.6*w:1),slow=1-sst(4,13,g.v);o.down=down;
    o.land=air||g.wing?0:(o.land??9)+dt;o.by+=dt;if(o.land>.5)o.got=false;o.ready=clamp(o.ready+(!air||(g.air.left??1)<.22?dt/.22:-dt/.25),0,1);const soft_=x=>x>1.95?1.95+.33*(1-exp((1.95-x)/.33)):x;
    if(air)o.flew=true;else if(o.flew){o.flew=false;o.touch(sky,t,LAND*2.3*1.05*min(1.15,down))}go(o.give,down,2.6,.95,9,dt);
    go(o.knee,soft_(RIDE.knee-.26*slow+.12*q+w*k*E.knee+.10*min(1,G_)+(e<0?.20:.11)*o.held+.82*fold*(1-.5*w)+.16*across+.04*soft+(.24*cross+.58*out)*(1-fold)+1.05*min(1.15,down)+.34*pre*(1-fold)+.05*C.strain),o.land<.35?mix(LAND,2.0,sst(.20,.35,o.land)):cross>.2||out>.2?3.4:2.0,o.land<.35?1:.90,QUICK.knee*(o.land<.35?3:1),dt);
    go(o.shin,RIDE.shin-.10*slow+w*k*E.shin+.14*fold+.16*min(1,o.give.x)+.05*pre-.04*across-.06*soft*q+(e>0?.08*o.held:0),2.2,.92,2.5,dt);
    // over the nose as a turn begins, over the tail as it ends, and back in deep snow
    go(o.y,(air?0:clamp(.030*rate*sign(l||1),-.035,.045))-.10*soft*q-.035*across+.045*fold-.012,1.8,.85,1.2,dt);
    // chest and eyes: open toward where he goes. across the hill he turns to see down it, on his heels over his toes and on his toes over the front shoulder
    go(o.open,clamp(RIDE.open+wb*Eb.open+.16*fold+clamp(.42*skew,-.62,.36)*across+.07*wave(t*.9,4)*(1-.5*wb),.05,1.22),1.7,.85,2.2,dt);go(o.look,clamp(.85*skew-(.42*l+.42*clamp(g.gaze||0,-.42,.42)*(1-wb))*(1-across)-.10*C.hand*(1-across),-1.2,1.0),2.2,.95,3,dt);
    // bumps stay in the knees: his hips go on as they went, the board goes up and down under him. the knock of a landing is none of them, it has a place of its own (down)
    {const r=g.root(),P=r.P,d=o.z&&dt>0?((P[0]-o.z[0])*r.up[0]+(P[1]-o.z[1])*r.up[1]+(P[2]-o.z[2])*r.up[2])/dt:0;o.z=P;if(!air&&abs(d)<6&&!first){if(!(o.land>dt*1.5)){o.vn=d;o.dn=0}o.vn+=(d-o.vn)*(1-exp(-mix(14,2.2,sst(.1,.7,o.land))*dt));const f=5.2;o.bump.v+=((-(d-o.vn)-(o.dn||0))-f*f*o.bump.x*dt-1.7*f*o.bump.v*dt);o.dn=-(d-o.vn);o.bump.v=clamp(o.bump.v,-1.6,1.6);o.bump.x=clamp(o.bump.x+o.bump.v*dt,-.13,.10)}else{o.vn=d;o.dn=0;o.bump.x*=exp(-6*dt);o.bump.v=0}o.even+=((air?0:1)-o.even)*(1-exp(-(air?9:2.6)*dt))}
    // hard snow chatters, small and quick, in board and shins. deep snow lifts the board and lets it sink, slowly
    const hard_=clamp(.18+.9*C.kind.ice+.5*C.skid+.8*C.strain,0,1.4)*(1-soft)*sst(5,20,g.v)*(air?0:1);o.jar+=(hard_-o.jar)*(1-exp(-7*dt));go(o.float,soft*(air?0:1),1.1,1,3,dt);
    // never still: he works for his balance all the time, the more the faster it goes and the rougher the snow is. less where the edge carries him and folded up
    o.live=(.40+.60*q)*(.85+.45*min(1,o.jar))*(1-.45*w)*(1-.45*fold)*(1-.5*across);
    // the hands
    {const s=slow*(1-w),live=o.live;for(let i=0;i<14;i++){const h=i<7?Eb.P[i]:Eb.Q[i-7];H[i]=mix(mix(mix(READY[i],LOOSE[i],s),OVER[i],.8*across),TUCK[i],fold*(1-.6*wb))+wb*k*h*(1-.5*fold)}
      // as he sits down onto his heels the thighs come up under them, so they go up before the back has followed
      if(e<0){const up=max(0,w-wb)*(1-fold);H[2]+=.08*up;H[9]+=.16*up;H[8]+=.12*up}
      // they go out and up when he is light and when he comes down hard, and feel for the balance all the time
      const drop=air?0:hard*sst(0,.10,since)*(1-sst(.14,.40,since)),out=air?0:min(1,hard)*sst(.12,.38,since)*(1-sst(.5,1.3,since)),bal=g.bal?.on||0,up=.05*cross+.04*soft-.04*drop+.10*o.give.x+.13*out+.22*bal;H[2]+=up+.06*o.give.x+.045*live*wave(t*1.2,5);H[9]+=up*1.1+.045*live*wave(t*1.2,6);H[0]+=.10*out+.03*cross+.05*bal;H[7]+=.11*out+.03*cross+.05*bal;H[1]+=.040*live*wave(t*1.0,7)+.02*drop;H[8]+=.040*live*wave(t*1.0,8)+.02*drop}
    o.e=e;o.b=b;o.w=w;o.wb=wb;o.k=k;o.fold=fold;o.soft=soft;o.q=q;o.slow=slow;o.across=across;return H}
  // where he touches down: legs and hips go on from where they were in the air, sinking as fast as he fell, and from there on the springs alone carry him. sky: where his hips were, from the feet (told by Figure). v: how fast the knees give
  touch(sky,t,v){const o=this;o.got=!!sky&&abs(t-sky.t)<.1;o.off=[0,0,0];o.by=0;if(!o.got)return;const[x,y,z]=sky.at,d=clamp(Math.hypot(x,z),.25,SHIN+THIGH-.02),A=SHIN,B=THIGH,sh=atan2(x,z)+Math.acos((A*A+d*d-B*B)/(2*A*d)),kn=PI-Math.acos(clamp((A*A+B*B-d*d)/(2*A*B),-1,1));
    o.knee.x=kn;o.knee.v=v;o.shin.x=clamp(sh-o.legs.x,.05,.60);o.shin.v=0;const s=o.roll+bend(o.legs.x+o.shin.x-o.roll,.05,.60),h=s-kn;o.off=[x-A*sin(s)-B*sin(h),y-o.y.x,z-A*cos(s)-B*cos(h)]}
  // what that could not say is made up for softly
  rest(p){const k=1-sst(0,.5,this.by);return p.map(x=>x*k)}
  // how much he is laid this way now: not in the air, not under the wing
  now(g){const S=g.feel,f=clamp(1-(g.moves.air||0),0,1),own=this.fresh?0:this.got&&!g.air?mix(this.had,1,sst(0,.38,this.land)):sst(0,1,S.own||0)*max(f*f*(3-2*f),g.air?0:sst(0,.32,this.land??9)),w=own,
      // the hips are his from the first moment on the snow, for they were taken over there (touch). the knees stand over the feet a moment before
      hw=this.got&&!g.air?1:w,kw=max(w,g.air||this.got?sst(0,1,this.ready):0);if(g.air)this.had=own;if(!(max(w,hw,kw)>1e-3))return{w:0,hw:0,kw:0};
    const o=this,{e,b,w:W,wb,k,fold,soft,q,slow,across,t}=o,E=e>0?TOES:HEELS,Eb=b>0?TOES:HEELS,bal=g.bal?.on?g.bal.x:0,live=o.live,u=wave(t*1.5,1)*live,v=wave(t*1.25,3)*live,z_=wave(t*1.35,2)*live;
    const legs=o.legs.x+.5*bal,sh=o.roll+bend(legs+o.shin.x-o.roll,.05,.60)+.036*u,kn=sh-o.knee.x-.085*v,open=o.open.x,face=[cos(open),sin(open)],pel=.50*open+.06*z_;
    const bow=RIDE.bow-.06*slow+.05*q+W*k*E.bow+.42*fold+.14*across*(e<0?1:.3)+.22*min(1,o.give.x),fl=RIDE.fold-.16*slow+.06*q+wb*k*Eb.fold+.66*fold+.10*across*(b<0?1:0)+.42*min(1.1,o.give.x)-.10*o.cross+(.045-.025*clamp(b*3,-1,1))*o.held+.045*v;
    const tilt=(f,a,side,nose)=>[f*cos(a)+side,f*sin(a)+nose],P=tilt(bow,pel,o.legs.x*mix(1,E.hip,min(1,abs(e)*3)),-.03*soft),T=tilt(fl,open,o.back.x*mix(1,Eb.back,min(1,abs(b)*3))-.6*bal-.045*u,-.05-.05*soft*q-.10*wb*(b<0?1:0)+.045*z_);
    const[ox,oy,oz]=o.rest(o.off),
      // sitting down he never comes as far as the snow, and what counts is the snow round him and not the board that lies in it: before that the knees open again
      z0=SHIN*cos(sh)+THIGH*cos(kn),low=SEAT-SOLE+min(.30,g.sunk?.[0]||0)-min(0,o.bump.x*o.even),z=z0+.035*Math.log(1+exp((low-z0)/.035)),th=kn<0&&z-z0>1e-4?max(kn,-Math.acos(clamp((z-SHIN*cos(sh))/THIGH,-1,.97))):kn;
    const jar=o.jar,shake=.0035*jar*(sin(t*83)+.7*sin(t*131+1)),rock=.006*jar*sin(t*101+2),fz=o.float.x*q;
    const look=PI/2+clamp(o.look.x,open-PI/2-1.25,open-PI/2+1.35);
    return{w,hw,kw,roll:o.roll,z:shake+fz*.022*wave(t*1.15,2),nose:rock+fz*(.045+.040*wave(t*1.0,5)),
      hips:[SHIN*sin(sh)+THIGH*sin(th)+ox,o.y.x+.026*z_+oy,z+oz],bump:o.bump.x*o.even,
      back:[body(pel,...P),body(mix(pel,open,.35),...mid(P,T,.35)),body(mix(pel,open,.72),...mid(P,T,.72)),body(open,...T)],
      head:body(look,.10*o.back.x+.05*cos(look),.05*sin(look)+.05*fold),knee:[.22+.10*live*wave(t*1.1,6)+.03*jar*sin(t*71),-.20+.10*live*wave(t*1.25,7)+.03*jar*sin(t*77+1)]}}
}
// a joint comes to its end softly
const bend=(x,lo,hi)=>{const m=.10;return x>hi-m?hi-m*exp((hi-m-x)/m):x<lo+m?lo+m*exp((x-lo-m)/m):x};
const mid=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
// the turn of a part of him that faces the way a (radians from the side of his toes toward the nose) and whose upper end leans x to the side of his toes and y ahead. at rest he faces -y
const body=(a,x,y)=>{const l=Math.hypot(x,y),s=l>1e-6?sin(l/2)/l:.5,c=cos(l/2),h=(a+PI/2)/2,w=cos(h),z=sin(h),p=-y*s,r=x*s;return[c*w,p*w+r*z,r*w-p*z,c*z]};
// ---------- for Figure: on snow board, feet and legs tip as one piece about the travel axis, and the board stands on its edge instead of on trucks. of: how much each bone joins in. rise: how far all of it comes up so that the lower edge lies in the snow and not half the board
export const leans=names=>names.map(n=>n==='deck'||/foot|ball|wheel/.test(n)?1:/calf/.test(n)?.97:/thigh/.test(n)?.95:.93);
export const rise=(lean,pv)=>{const s=abs(sin(lean));return max(0,(RUN.KIT?BOARD.wide:BOARD.half)*s-(pv-BOARD.sole)*(1-cos(lean))-BOARD.dig*s)};
// ---------- through his own eyes (eyes.js) he sees the very body the others see. only his free hands come up in front of him, into the lower corners of the picture, as those of somebody who feels for his balance: where they are is said from the top of his neck, in the way he goes: to the right, ahead, up, metres. all but a hand that has the board, a handle or the road: that stays there
// SEE: left and right hand, riding. SLIDE: the one that stays free while the other is on the road, farther in and ahead (for the left one). LOW: added when he is slow, AIR: in a jump, FOLD: folded up. on a road the back hand lies on his back then and only the front one leads
const SEE=[[-.43,.50,-.20],[.45,.44,-.18]],LOW=[[.03,-.10,-.16],[-.03,-.12,-.18]],AIR=[[-.05,.02,.13],[.04,.06,.14]],FOLD=[[.09,.05,-.07],[-.06,.02,-.08]],SLIDE=[-.03,-.10,.05];
// HELD: how elbow and palm are there: down and a little out, the palm down. what moves them is said in arms.js
const HELD=[1.30,-.10,1.04];
// seen from behind, on snow: the same arms, added to where the hands of the stance are (shoulders 3, then seven numbers an arm, as in hang.js). k: how much of it, less of it folded up
export const alive=(m,Z,k)=>{for(let i=0;i<2;i++){const s=i?1:-1,q=i?10:3,p=Z.p[i];m[q]+=s*p[0]*k;m[q+1]+=p[1]*k;m[q+2]+=p[2]*k;m[q+3]-=.45*Z.elbow[i][0]*k;m[q+4]+=.7*Z.elbow[i][1]*k;m[q+5]-=.8*Z.palm[i]*k;m[i]+=.3*max(0,p[2])*k}return m};
export const swings=(S,g,dt)=>{const Z=(S.arms??=new Arms()).step(dt,g,S.t,g.edge?g.lean:S.bank.x),to=g.edge&&!g.wing&&!g.air&&!g.crash&&!(early(g,RUN.LIP)!==null)&&S.since>.45?1-.55*g.tuck:0,k=1-exp(-7*max(dt,0));S.live_=(S.live_||0)+(to-(S.live_||0))*k;S.live=(S.live||0)+(S.live_-(S.live||0))*k;return Z};
export const watch=(S,g,dt)=>{const Z=swings(S,g,dt);const on=g.alone||g.crash||g.wing||g.done?0:g.cam?.eye||0,q=S.see;if(!(on>0)&&!q)return;const m=g.moves,A=g.air,e=g.edge,t=S.t,l=e?g.lean:S.bank.x,slow=(1-sst(2,9,g.v))*(A?0:1),fly=A?.big?1:0,busy=early(g,RUN.LIP)!==null||g.kite?.t<.6||g.shed?.t<.6?1:0,k=1-exp(-(q?9:1e3)*dt),c=S.see??={room:g.cam.room??1.2,w:[0,0],go:[0,0],soft:[0,0],at:[[0,0,0],[0,0,0]],aim:[[0,0,0],[0,0,0]],ease:[0,0],wide:[0,0],base:[[0,0,0],[0,0,0]],m:[.02,.02,.10,0,0,0,...HELD,0,0,0,0,...HELD,0],bend:Z.bend,curl:Z.curl};let any=0;/* a phone held upright stays one, however wide the lens opens in a slide */const thin=c.room<.9||!!g.cam?.lens?.slim;
  for(let i=0;i<2;i++){const o=i?1:-1,has=A?.hold&&(A.hold.arm===i?A.hold.w:0)||A?.also&&A.also.arm===i&&A.also.w||0,down=g.slideW>.02&&!e?(m.clip?0:1)===i?g.slideW:.15*g.slideW:0,fold=e?g.tuck:1-sst(.25,.85,m.up),w=on*(1-busy)*(1-down)*(i&&!e?1-fold:1-.15*fold)*(A?.body?A.fold>0?mix(.35,.95,sst(.3,.7,A.fold)):.35:1)*(e?1-.6*abs(clamp(e.aside(g),-1,1)):1);any=max(any,w);(c.free??=[1,1])[i]=on*(1-has)*(1-down)*(g.kite?.t<.3?0:1);c.open??=[0,0];c.ease[i]+=(c.free[i]*(i&&!e?1-fold:1)-c.ease[i])*k;c.wide[i]+=(c.ease[i]-c.wide[i])*k;c.open[i]=c.wide[i]*(1-has);// open: a hand that holds nothing is loose, whatever its arm is about. not the one that lies on his back
    // the one on the outside of a bend goes up and out, the one inside goes down. and neither is ever quite still
    const sl=e?0:g.slideW,x=[SEE[i][0]-o*sl*SLIDE[0]+slow*LOW[i][0]+fly*AIR[i][0]+fold*FOLD[i][0]+o*(.03+.06*(o*l<0))*abs(l),SEE[i][1]+sl*SLIDE[1]+slow*LOW[i][1]+fly*AIR[i][1]+fold*FOLD[i][1]-.04*o*clamp(l,-1,1),SEE[i][2]+sl*SLIDE[2]+(e?.04:0)+slow*LOW[i][2]+fly*AIR[i][2]+fold*FOLD[i][2]-o*.11*clamp(l,-1,1)];
    // a phone held upright: farther ahead and nearer the middle, so that the whole hand is in the picture and never half of one
    if(thin){x[1]+=.20*max(0,1-c.room/.9);const lim=max(.07,.80*(x[1]-.13)*c.room-.05);x[0]=clamp(x[0],-lim,lim)}
    /* eased twice over: a hand that is given something else to do sets off gently and is there gently */c.go[i]+=(w-c.go[i])*k;c.soft[i]+=(c.go[i]-c.soft[i])*k;c.w[i]=c.soft[i]*(1-has);/* a hand that goes to the board is let go of as fast as it goes there, or it would never get there */for(let j=0;j<3;j++){c.aim[i][j]+=(x[j]-c.aim[i][j])*k;c.base[i][j]+=(c.aim[i][j]-c.base[i][j])*k;c.at[i][j]=c.base[i][j]+Z.p[i][j]*(j||!thin?1:.5)}if(thin){const lim=max(.07,.80*(c.at[i][1]-.13)*c.room-.05);c.at[i][0]=clamp(c.at[i][0],-lim,lim)}const n=i?13:6;c.m[i]=.02+.4*clamp(Z.p[i][2],-.1,.15);c.m[n]=HELD[0]-Z.elbow[i][0]-.5*clamp(c.base[i][2]-SEE[i][2],-.2,.2);c.m[n+1]=HELD[1]+Z.elbow[i][1];c.m[n+2]=HELD[2]-Z.palm[i]}
  c.room=g.cam.room??1.2;c.lens=c.room<.9||g.cam?.lens?.slim?on>0&&g.cam.lens||c.lens:null;/* low: how far a hand is lowered that would hide the road. the pose asks for it (motion.js, before), and it goes there as a hand goes */c.low??=[0,0];c.ask??=[0,0];c.side??=[0,0];c.more??=[0,0];c.past??=[0,0];for(const i of[0,1])c.past[i]*=exp(-9*dt);for(const i of[0,1])c.side[i]+=((c.lens?c.more[i]:0)-c.side[i])*(1-exp(-24*dt));for(const i of[0,1])c.low[i]+=((c.lens?c.ask[i]:0)-c.low[i])*(1-exp(-(c.ask[i]>c.low[i]?12:6)*dt));c.keep=(c.keep||0)+((c.lens&&!A?.body?1:0)-(c.keep||0))*k;c.on=on;c.yaw=e?e.aside(g):0;if(!on&&max(...c.soft,...c.wide)<.004)S.see=null};
