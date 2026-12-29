// How the riders' bodies move on top of the stored clips. Feel is what a body does from moment to moment: it follows the ride with springs, so that hips lead, shoulders come after and arms swing last.
// Figure puts that on the bones: feet stay on the board, a hand that is down stays on the road, hands in the tuck stay on the back. Neither knows of the graphics card, both run in Node (test/motion.mjs).
import {aim,PARTS,SPRING,LANDING} from './stunt.js';
import {aimHang,early,AFTER,MORE,FAST,falls} from './hang.js';
import {aimRide,leans,rise,watch,alive} from './stance.js';
import {RUN,drop,bed,clamp,mix,sst,cross,nrm,sub,add,mul,dot,place,crown} from './world.js';
import {Skeleton} from './skeleton.js';
const {sin,cos,abs,min,max,sqrt,atan2,exp,floor,PI}=Math,G=9.81;
// ---------- how each of them rides. a style of his own goes in here: every number is a share of what the other one does, seed sets when things happen to him
export const STYLES={
  rider:{seed:1,lean:1,sink:1,arms:1,loose:1,slide:1,turn:1,crouch:0,head:0,keys:1},
  nico:{seed:2,lean:.92,sink:1.12,arms:.88,loose:1.12,slide:1.06,turn:1.1,crouch:.012,head:.03,keys:0},
  aicha:{seed:3,lean:1.08,sink:.95,arms:1.12,loose:.95,slide:1.02,turn:1.14,crouch:-.004,head:-.01,keys:0}};
// right hand down: how far the trunk comes up over the hand in the hold, on top of the stored clip, which hangs lower and reaches farther out. 0 leaves the clip as it is
const TRUNK=1;
// smooth and without a beat: -1 to 1, a new place to go to with every whole x. k: which one of many
const h1=(i,k)=>{const a=sin(i*127.1+k*311.7)*43758.5453;return(a-floor(a))*2-1};
export const drift=(x,k)=>{const i=floor(x),f=x-i;return mix(h1(i,k),h1(i+1,k),f*f*(3-2*f))};
// up from a, highest at b, gone at c
const hump=(a,b,c,x)=>x<b?sst(a,b,x):1-sst(b,c,x);
// a number that follows another as a weight on a spring does. f: swings a second, z: how soon it is still, 1 without swinging past. kick: speed that a knock gives it, over a twentieth of a second and not all at once
class Spring{constructor(){this.x=0;this.v=0;this.kick=0}to(goal,f,z,dt){const w=6.2832*f,k=this.kick*min(1,dt*28);this.kick-=k;this.v+=k+(w*w*(goal-this.x)-2*z*w*this.v)*dt;this.x+=this.v*dt;return this.x}}
// the number of each part of him in the air (stunt.js), and how much of the ground's pose there still is
const IX=Object.fromEntries(PARTS.map((k,i)=>[k,i])),six=l=>['x','y','z','p','r','t'].map(k=>IX[l+k]),BOARD=six('b'),FEET=[six('L'),six('R')],WHOLE=['wp','wr','wt'].map(k=>IX[k]);
export class Feel{
  constructor(style=STYLES.rider){this.k=style;const t0=this.t=style.seed*37.7;this.n=style.seed*7919;for(const s of['bank','side','touch','turn','dip','stay','high','lift','hang','quick','start','late','hip','top','z','nod','x','y','yaw','roll','board','up','back','bend','chin','eye','elbow','pre'])this[s]=new Spring();this.fly=PARTS.map(()=>new Spring());this.more=MORE.map(()=>new Spring());this.flown=false;this.mine=0;this.goal=new Float64Array(PARTS.length);this.since=9;this.hard=0;this.bow=0;this.bend_=0;this.short=0;this.way=[0,1,0];this.wayTo=[0,1,0];
    this.bump=this.t+.4;this.grip=0;this.move=this.t;this.to=[0,0];this.push=0;this.was='tuck';this.held=0;this.free=-9;this.eager=0;this.tk=0;this.tall=0;this.sg=1;this.side.x=1;this.want=[0,0,0,0,0,0];this.next=[0,0,0,0,0,0];this.look=t0;this.eyes=[0,0];this.lean=[.5,-.5,.5,-.5,.5];this.due=[0,.2,.4,.6,.8].map(x=>x+t0)}
  // each of these numbers goes over to the other side in its own time, after lo to hi seconds: never still, and no beat either
  turns(l,due,t,lo,hi){for(let i=0;i<l.length;i++)if(t>due[i]){l[i]=(l[i]>0?-1:1)*(.40+.60*this.any());due[i]=t+mix(lo,hi,this.any())}}
  any(){this.n=(this.n*48271+11)%2147483647;return this.n/2147483647}
  // everything here follows from the ride and changes nothing in it
  step(dt,g){watch(this,g,dt);const snow=aimRide(this,g,this.t+dt,dt);   // on snow he stands as a snowboarder does (stance.js)
    const k=this.k,m=g.moves,d=g.slideW,q=sst(6,24,g.v),stand=m.up*(1-m.show),fold=(1-m.up)*(1-m.show),still=g.done?.45:1,t=this.t+=dt,S=this;
    // the wheels are about to let go: the board shakes from side to side under him, five to six times a second, and his shoulders work against it
    this.shake=(this.shake||0)+(g.strain-(this.shake||0))*min(1,dt*(g.strain>(this.shake||0)?14:6));
    // off a ramp his legs push him up, and where he comes down they give way
    const A=g.air,J=S.fly,kick=(k,x)=>{J[IX[k]].kick+=x};
    {const to=1-sst(.3,1,d);S.toes=S.toes===undefined?to:S.toes+(to-S.toes)*(1-Math.exp(-14*dt))}/* a slide that is taken up again starts from one picture to the next, a foot does not */
    S.aloft=clamp((S.aloft||0)+(A?dt:-dt),0,.5);/* up to half a second: a wheel that touches down for one picture between two hops does not call the hand back */if(A?.hold&&A.grab)S.held_=[A.hold.arm,A.hold.w,[...A.hold.at]];else if(S.held_){S.held_[1]-=dt/.24;if(S.held_[1]<=0||A||g.crash||!g.wing)S.held_=null}if(!!A!==!!S.flew){S.flew=!!A;if(A)S.z.kick+=.25;S.since=9}S.since+=dt;
    // own: on snow the knock goes into the body of stance.js, which has its own way of taking it
    const own=snow?0:1;if(S.thump){const h=S.thump;S.z.kick-=.22*h;S.nod.kick-=.16*h*own;S.roll.kick+=(this.any()-.5)*.25*h;kick('Aa',-.22*h*own);kick('Ba',-.30*h*own);S.since=0;S.hard=clamp(h/6.4,0,1.2);S.thump=0}
    // the board comes back up against his soles: the knees give, the arms drop
    if(A?.met){A.met=false;S.z.kick-=.75;S.nod.kick-=.5;kick('Aa',-2.2);kick('Ba',-1.8);kick('bz',-.8);kick('br',(this.any()-.5)*1.6);kick('bp',(this.any()-.5)*1.4)}
    // over the cliff all of him follows the plan in hang.js: a second before the edge, under the wing, and until he has got his balance back on the snow
    {const w=g.wing,e=early(g,RUN.LIP),high=g.y+drop(g.s);if(w){S.sink=w.t>.3?mix(S.sink??1,((S.over??high)-high)/dt,min(1,dt*8)):1;S.over=high}const all=w?aimHang({...w.body,t:w.t,bank:w.bank,brake:w.brake,dive:w.dive,load:mix(1,w.load??1,sst(1.6,2.6,w.t)),lag:w.roll-w.bank,high,sink:S.sink},t):e!==null?aimHang({t:e,bank:0,brake:0,dive:0,load:1,high:9,sink:1},t):S.flown&&S.since<AFTER&&!A&&!g.crash?aimHang(null,t,S.since,S.hard):!A?snow:null;
      if(all&&snow&&all!==snow&&!w&&e===null){const k=sst(.40,1.05,S.since);for(let i=0;i<all.length;i++)all[i]+=(snow[i]-all[i])*k}   // out of the landing and into the ride, without standing up on the way
      if(w)S.flown=true;else if(A||g.crash||S.since>AFTER&&S.since<8)S.flown=false;if(all){for(let i=0;i<S.goal.length;i++)S.goal[i]=all[i];if(all===snow&&S.since<1.2){aim(null,t,S.down??=new Float64Array(PARTS.length),S.since,S.hard);for(let i=0;i<S.goal.length;i++)S.goal[i]+=S.down[i]*own}}else aim(A,t,S.goal,S.since,S.hard);
      if(A?.free)falls(A,S.goal);   // he has let go of the wing (hang.js)
      // own: how much of him is laid as a snowboarder stands (Body in stance.js): not on the way over the cliff, and again from the moment the snow has him back
      {const to=snow&&(all===snow||!w&&e===null&&S.flown&&S.since<AFTER&&!A&&!g.crash)?1:0;{const B=snow&&S.snow?.body;if(!to&&!A&&B?.got){B.got=false;S.own=1}}S.own=clamp((S.own??to)+(to?dt/.45:-dt/.30),0,1)}
      // the first time these springs start where they are wanted
      if(all&&!S.mine)S.more.forEach((s,i)=>{s.x=all[PARTS.length+i];s.v=0});S.mine=clamp(S.mine+(all?dt/.40:-dt/.60),0,1);
      // on the snow again the hands go on from where they were in the air, seen from his chest, and these springs bring them back. near: how much of their place comes from here
      if(!A&&S.hands){if(all===snow&&S.mine<1&&t-S.hands.t<.1){S.hands.at.forEach((p,i)=>p.forEach((x,j)=>{const s=S.more[(i?10:3)+j];s.x=x;s.v=0}));S.near=1}S.hands=null}S.near=all?max(S.near||0,S.mine):clamp((S.near??S.mine)-dt/.60,0,1);// what tells the hands where to be has changed: they set off gently, and are as quick as ever a third of a second later
      const src=!all?0:w?1:e!==null?2:all===snow?3:4;if(src!==S.src){S.fresh_=src===3&&S.src!==2?9:0;S.src=src}S.fresh_=(S.fresh_??9)+dt;const soft=(all===snow?mix(1,mix(.62,1,sst(.15,.60,S.since)),1-own):1)*mix(.40,1,sst(0,.36,S.fresh_));if(all)S.more.forEach((s,i)=>s.to(all[PARTS.length+i],FAST[i][0]*soft,FAST[i][1],dt))}
    for(let i=0;i<J.length;i++)J[i].to(S.goal[i],SPRING[i][0],SPRING[i][1],dt);
    // how far he bends down to the board in his hand: as fast as a person does, and back up by himself when he lets go
    {const h=A?.hold,want=h?.firm?clamp(S.short*20*h.w,-2.0,3.6):-2.6;S.bend_+=(want-S.bend_)*min(1,dt*16);S.bow=clamp(S.bow+S.bend_*dt,0,1.2);if(S.bow===0)S.bend_=max(0,S.bend_);const k=S.bow<.05?1:min(1,dt*9);for(let i=0;i<3;i++)S.way[i]+=(S.wayTo[i]-S.way[i])*k}
    // before a ramp he goes down, to have something to push off with
    {const q=!A&&!g.crash?g.ramps?.list.find(q=>q.s+q.len>g.s&&q.s-g.s<30&&abs(g.u-q.u)<q.w):null,w=q?(q.s+q.len-g.s)/max(6,g.v):9;S.pre.to(1-sst(.10,.66,w),3.4,.85,dt)}
    // which way the bend pushes, a moment before the board and the body have followed
    const push=clamp(atan2(g.acc,G),-.55,.55)*(1-sst(0,.85,d)),load=abs(push)/.55,sg=this.sg=m.state==='tuck'?this.sg:m.clip?-1:1,mt=m.t,into=m.state==='in',out=m.state==='out';
    if(m.state!==this.was){
      if(into){S.z.kick+=.42*k.slide;this.held=0;this.grip=t+.55;this.next.fill(0);this.want=[-.6,.5*sg,.6,.7,.5,.9*sg]}   // light on his feet for a moment, so that the board comes round
      if(m.state==='hold'){S.board.kick-=sg*1.5*k.slide;S.z.kick-=.26;if(sg>0)S.up.kick+=.4;this.grip=t+.30+.3*this.any()}   // it swings past where it should stop, and he drops into it
      if(out){S.z.kick+=.10;S.y.kick+=.30;this.free=t+1.2;this.eager=t+.15}   // the wheels bite again: that throws him up and forward
      this.was=m.state}
    if(m.state==='hold')this.held+=dt;const far=1-exp(-this.held/.95);
    // rolling: the road comes up through the knees every now and then
    if(t>this.bump){const a=(.35+.65*this.any())*(this.any()<.14?1.7:1)*q*(1-d);S.z.kick-=(.46-.34*fold)*a*k.loose;S.nod.kick-=(.8-.5*fold)*a*k.loose;S.x.kick+=(this.any()-.5)*.34*a;S.roll.kick+=(this.any()-.5)*1.1*a;this.bump=t+mix(.30,1.15,this.any())/(.55+.6*q)}
    // sliding: the wheels catch and let go. it goes from the board into the hips, from there into the shoulders and the free arm
    if(d>.6&&t>this.grip){const a=(.45+.55*this.any())*k.slide,o=this.any()<.5?-1:1;S.board.kick+=o*.95*a;S.z.kick+=(this.any()<.6?.36:-.30)*a;S.x.kick-=o*.20*a;S.yaw.kick-=o*.75*a;S.up.kick+=o*.9*a;S.back.kick-=o*1.0*a;this.grip=t+mix(.26,.72,this.any())}
    // in the slide he works on: hips up and down, weight on the hand or on the board, shoulders open or shut, the arm high or low, the board more or less across. each in its own time and every time to the other side, so that he is never still and never does the same twice
    if(m.state==='hold')this.turns(this.want,this.next,t,.34,.78);const[hz,hx,hy,ch,ar,bo]=this.want;
    // rolling he works too, more slowly, and faster the faster it goes: the back leans, turns and gives, the elbows are never quite level
    this.turns(this.lean,this.due,t,.55-.15*q,1.30-.35*q);const[rl,ty,nd,ri,el]=this.lean,w=(1-d)*k.loose*(.45+.55*q);
    // he never stands still: every second or two the weight goes somewhere else
    if(t>this.move){this.to=this.to.map(x=>(x>0?-1:1)*(.45+.55*this.any()));this.move=t+mix(.6,1.6,this.any())}
    // and every now and then he lifts his chin and has a look down the road
    if(t>this.look){const up=this.eyes[0]<.5;this.eyes=[up?.6+.4*this.any():.3*this.any(),this.any()*2-1];this.look=t+(up?mix(.5,1.1,this.any()):mix(.6,1.4,this.any()))}S.chin.to(this.eyes[0],1.5,.75,dt);S.eye.to(this.eyes[1],1.2,.75,dt);
    const wind=into?hump(1.18,1.46,1.86,mt):0,thrown=into?hump(1.72,2.12,2.6,mt):0,rise=out?hump(3.55,4.00,4.50,mt):0,land=out?hump(4.25,4.60,5.05,mt):0,n=(f,i)=>drift(t*f,i),D=d*k.slide;
    // how far the whole of him leans, board and all: he can't be tipped over any faster than his weight goes, and on the way into a slide he only ever goes to the side of the hand
    this.push+=clamp(((into?sg*max(0,sg*push):push)-this.push)*min(1,dt*20),-3.2*dt,3.2*dt);S.side.to(sg,2.4,1,dt);S.bank.to(this.push,1.8,.9,dt);S.hip.to(this.push*k.lean,2.1,.72,dt);S.top.to(S.bank.x*k.lean,1.55,.68,dt);
    // into a slide he looks round first. then the shoulder on that side goes down, so that the hand is on the road before the board swings. out of it he stays low, and the hand stays down until the wheels roll again
    S.turn.to(into?-sg*.38*(1-sst(1.70,2.25,mt)):0,2.5,.9,dt);S.dip.to((into?hump(1.15,1.68,2.25,mt)*(sg>0?1.15:1.5):out?hump(3.15,3.70,4.45,mt):0)*k.slide,2.4,.85,dt);S.stay.to(out?sst(3.30,3.72,mt)*(1-.45*sst(4.15,5.00,mt)):m.state==='tuck'&&t<this.free-.35?.55*(1-sst(.05,.5,m.up)):0,t<this.free?1.6:2.2,.95,dt);S.touch.to(m.show*(into?sst(1.27,1.70,mt):out?1-sst(sg>0?3.76:3.86,sg>0?4.08:4.16,mt):m.state==='hold'?1:0),3.2,1,dt);
    // when the wheels roll again both arms hang down beside the shins and take their time to the back. whoever presses the key for the tuck only then doesn't wait for that
    if(t>this.eager&&g.tuck>this.tk&&this.tk<.02)this.free=min(this.free,t);
    // the first answer to a key is there in the first picture: the chest goes toward the bend and the head turns there, chest and chin come up or go down. it is small, and gone when the weight has followed. keys: only whoever has keys needs that
    if(g.tuck!==this.tk)this.tall=g.tuck<this.tk?1:0;S.quick.to(((into?sg*max(0,sg*push):push)-S.bank.x)*(1-d)*k.keys,3.6,.85,dt);S.start.to(into||m.state==='hold'?0:(this.tall-m.up)*(1-m.show)*still*k.keys,3.6,.9,dt);this.tk=g.tuck;S.late.to(m.up,2.2,1,dt);
    S.hang.to((out?sst(3.40,3.85,mt):m.state==='tuck'?1:0)*(1-sst(0,.35,t-this.free))*(1-sst(.35,.85,m.up*(1-m.show))),t<this.free?2.0:1.5,.95,dt);
    // down into the bend, up between two bends. in the slide down at first, then he works his way up over the board
    const W=min(1,this.held*2.5)*D;
    S.z.to(w*mix(.022,.012,fold)*ri+still*(-load*k.sink*(fold*.016+stand*.070)-k.crouch*(1-d)+.034*stand*min(1,abs(S.hip.v)/2.2))+D*(-.022+.040*far)+S.high.x*.080+S.lift.x*.035+W*.062*hz+.050*wind-.032*thrown+.060*rise-.045*land,1.55+.40*fold,.56-.06*fold,dt);
    S.high.to(m.state==='hold'&&sg>0?sst(0,.6,this.held)*k.slide:0,1.4,.8,dt);
    S.lift.to(sg>0?(m.state==='hold'?.72*sst(-.08,.38,this.held)+.28*sst(.3,1.8,this.held):0)*TRUNK:0,1.9,.85,dt);
    S.nod.to(w*(.054-.034*fold)*nd-.10*load*(1-d)-1.1*(S.z.x-.03*q*stand)*(1-d)-.05*stand+W*(.07*n(.75,2)-.05*hz)-.05*far*D-.10*thrown+.10*rise,1.25,.60,dt);
    S.x.to((1-d)*mix(.016,.030,stand)*this.to[0]*k.loose+D*sg*(-.018*far+.03*thrown)+W*sg*.040*hx,.70+.5*d,.80-.25*d,dt);
    S.y.to((1-d)*mix(.026,.036,stand)*this.to[1]*k.loose+D*.012*far+W*.040*hy+.050*rise,.65+.5*d,.80-.25*d,dt);
    // the shoulders turn away first, then with the throw, and open the longer it lasts
    S.yaw.to(w*(.075+.03*fold)*ty+k.turn*(-.36*S.top.x+.24*(S.hip.x-S.top.x))+sg*(.24*wind-.17*thrown-.16*rise)+D*sg*mix(.10,.03,S.lift.x)*far+W*sg*mix(.17,.10,S.lift.x)*ch-.40*S.board.x,1.50,.60,dt);
    S.roll.to(w*(.060+.035*fold)*rl+D*sg*-.03*far+W*sg*.085*hx,1.25,.62,dt);
    S.board.to(D*sg*(.055-.130*far)+W*.115*bo,1.50,.52,dt);
    // the free arm: drawn in, flung up as the board comes round, right hand down more than left, and down again at once. from there it works along at the height of the shoulder and below
    const toe=sg>0?1:0,peak=into?sst(1.80,2.10,mt):m.state==='hold'?1-sst(.04,.36,this.held):0;S.up.to(peak*mix(-.05,.34,toe)*k.arms+D*(1-peak)*(mix(-.22,-.42,toe)+.17*ar)-.14*wind,1.5,.68,dt);S.back.to(D*(.05+.16*far)+peak*.30*toe+W*(1-peak)*.26*(.6*ch+.4*ar)-.22*wind,1.2,.62,dt);S.elbow.to(w*mix(.22,.09,fold)*el,1.1,.6,dt);S.bend.to(W*(1-peak)*(.26*n(.8,11)-.12*ar)+.22*wind-.40*peak*toe,1.4,.6,dt)}
  // how all of him is tipped in the air, board and all: nose up, over his toes, to the left. gone before the wheels are down. left: seconds until then
  whole(air,left){const f=air*air*(3-2*air)*sst(.03,.26,left);return f>1e-3?WHOLE.map(i=>this.fly[i].x*f):null}
  // the body at this moment, for Figure. metres (right, ahead, up) and radians (nod back, lean to the right, turn to the left)
  life(g){const S=this,k=this.k,m=g.moves,t=this.t,d=g.slideW,q=sst(6,24,g.v),w=1-d,stand=m.up*(1-m.show),fold=(1-m.up)*(1-m.show),sg=S.side.x,n=(f,i)=>drift(t*f,i),L=S.bank.x,lead=(S.hip.x-L)*(1-.8*d),lag=(S.top.x-L)*(1-.6*d),dip=S.dip.x*(1-.85*clamp(sg*L/.45,0,1)),lift=S.lift.x,gaze=g.gaze,l=k.loose,bend=sst(.04,.30,abs(gaze));
    const gust=q*q*(.55+.45*n(.42,20))*stand,air=sin(t*2.7+k.seed+2.4*n(.35,58))*(.55+.45*n(.3,59)),z=clamp(S.z.x-stand*(.060+.030*q)*(g.done?.45:1)-.055*dip-.15*S.stay.x+w*l*mix(1,.45,fold)*(.024*n(.9,21)+q*(.016*n(2.1,22)+.0060*n(3.6,23)))+.003*air*w,-mix(.12,.26,max(m.up,S.stay.x)),.16);
    // in the air: knees up under him, arms out. small for a flip, and down to the board for a grab
    const f0=m.air||0,F=f0*f0*(3-2*f0),A=g.air,hold=A?.hold,gw=hold&&A.grab?hold.w:0,small=A?.ball||0,E=max(F,1-sst(LANDING,LANDING+.3,S.since),sst(0,1,S.mine)),J=k=>S.fly[IX[k]].x*E,pre=S.pre.x*(1-F),dn=-J('hz')+pre*mix(.05,.22,stand);   // hold: which hand has the board, where, and how firmly. small: turning over he holds on to a shin as well. E: what the landing asks of him goes on when the air is over
    const buzz=d*k.slide,sk=(this.shake||0)*w,wag=sk*(.8*sin(t*35.2)+.35*n(7.5,61)),hip=[.35*S.nod.x+w*.03*n(.8,24)+J('hp')+.30*J('cp'),-mix(.14,.03,stand)*L+.40*lead+(.5*d-.45*w)*S.roll.x+sg*.10*dip-.12*lift+w*.03*n(.6,25)+J('hr')+.42*J('cr'),J('ht')+clamp(-mix(.16,.26,m.up)*S.hip.x*k.turn+(.25*d-.15*w)*S.yaw.x+.35*S.board.x,-.35,.35)];
    const body=[clamp(S.nod.x+w*l*mix(1,.4,fold)*(.055*n(.7,26)+q*.028*n(2.2,27))+mix(.014,.008,fold)*air+.075*gust+fold*.022*S.chin.x,-.36,.30)+.34*lift+.042*S.start.x+J('cp')-.04*pre*stand,J('cr')+.24*pre*stand+clamp(-mix(.25,-.22,stand)*L*k.lean+.45*lag+S.roll.x+sg*(.30*dip+.16*S.high.x)+w*l*.065*n(.6,28)-.055*wag,-.50,.50)+mix(.17,.10,m.show)*S.quick.x*k.lean-lift*(.40-(z-.075)/.50),J('ct')+clamp(S.yaw.x-.07*wag-.18*gaze*w+w*l*.08*n(.5,29),-.45,.45)];
    // the head stays quieter than what carries it, and looks where the road goes
    const head=[.30*body[0]+k.head+.12*lift+w*(.04*n(.55,30)+q*.016*n(2.4,31)+fold*(.20*S.chin.x+.12*bend))+.07*S.start.x+J('np')+.10*pre,.30*body[1]-.22*L,J('nt')*(J('nt')>0?.55:.85)+.6*min(0,J('ct'))+clamp(.22*body[2]-1.05*gaze*mix(1,.6,d)+(.14*w+.07*d)*S.eye.x+S.turn.x-.30*S.quick.x,-.75,.75)];
    // the arms balance: the one outside the bend goes up and back, the one inside reaches down and forward. a hand in the slide is on the road, the other one is free
    const x=S.top.x-.05*S.top.v,a=stand*k.arms,arm=(o,i)=>{const s=o*x,free=clamp(.5+.5*o*sg,0,1),k=i?'B':'A',e=a*(1-.6*F);return[J(k+'a')-.30*pre*stand+e*((s>0?1.15:.62)*s+.13*n(.55,34+i)+.05*q*n(1.9,36+i)+.10*gust)+free*.80*Math.tanh(S.up.x/.80),J(k+'o')+.50*o*pre*stand+a*(.42*x+o*(.16*gust+.12*n(.5,38+i)))+free*o*S.back.x,J(k+'e')+a*(.24*abs(s)+.14*n(.6,40+i)+.07*gust*n(2.7,42+i)-.05)+free*S.bend.x,a*(.10*n(.9,44+i)+.09*gust*n(3.1,46+i)-.05*o*S.top.v)-free*.07*S.up.v]};
    // rolling, board, shins and thighs lean as one piece, the knees stay where they are between hips and feet, and the body on top of them does the work
    return{d:[-.15*gw*F*(1-sst(.2,.6,S.fly[IX.br].x))+lead*mix(mix(.20,.45,m.up),mix(.55,.80,m.up),m.show)+L*(.05+.025*stand-.04*fold)*k.lean+S.x.x+mix(.04,.17,m.show)*S.quick.x*k.lean,S.y.x-.02*gust+buzz*.004*n(3.1,51),z-dn+.007*sk*n(6.5,62)+.015*S.start.x+.12*max(0,S.late.x-m.up)*w+buzz*.006*n(3.7,50)],hip,body,head,deck:clamp(S.board.x+.014*n(3.8,52),-.28,.28)*d+.15*wag,one:(1-sst(0,.5,m.show))*(1-sst(0,.5,d)),knees:sst(0,1,S.mine)*F,knee:[[.9,48,1],[.8,49,-1]].map(([f,i,o])=>.03*w*n(f,i)+.30*S.hip.x*m.show+.35*S.board.x+o*d*sg*(.08+1.1*(S.z.x-.05))),low:.104+max(0,S.fly[IX.bz].x*F)*(1-sst(.2,.6,abs(S.fly[IX.br].x)))*(1-sst(.12,.36,max(abs(S.fly[IX.Lx].x),abs(S.fly[IX.Rx].x)))),close:mix(.25,.39,F),arch:sst(.2,.6,S.fly[IX.br].x),over:F*mix(.34,.23,gw)*(1-.45*sst(.2,.6,abs(S.fly[IX.br].x))),touch:clamp(S.touch.x,0,1)*(1-F),sky:F,foot:RUN.KIT?null:[(S.toes??1)*(1-sst(0,.5,S.mine)),AHEAD+INTO*Math.tanh(1.7*S.bank.x)],board:A?.board,wing:S.mine>0?{...(S.live>.002?{bend:S.arms.bend.map(b=>b.map(x=>x*S.live)),curl:S.arms.curl.map(c=>c.map(x=>x*S.live))}:{}),up:!!g.wing,w:sst(0,1,S.mine),at:sst(0,1,S.near??S.mine),m:S.live>.002?alive(S.more.map(s=>s.x),S.arms,S.live):S.more.map(s=>s.x)}:null,grab:hold?[hold.arm,hold.w,hold.at]:S.held_&&g.wing?[S.held_[0],sst(0,1,S.held_[1]),S.held_[2]]:null,also:A?.grab&&A.also?[A.also.arm,A.also.w,A.also.at]:null,hug:small,tilt:F>0?BOARD.map((i,j)=>j===2?max(S.fly[i].x*F,-(g.y||0)-drop(g.s)):S.fly[i].x*F):null,bow:{x:S.bow,way:S.way,tell:(e,way)=>{S.short=e;if(way)S.wayTo=way}},step:F>0?FEET.map(l=>l.map(i=>S.fly[i].x*F)):null,see:S.see,side:this.sg,hand:[-.08*lift,.08*lift+.13*(S.see?.on||0)],arm:[arm(1,0),arm(-1,1)],flare:[S.elbow.x+q*.05*n(2.3,53),q*.05*n(2.1,54)-S.elbow.x],
      // how firmly the hands lie on his back. on the way down they get there first, then the hips follow
      hang:clamp(S.hang.x,0,1)*(1-F),sway:[S.top.x-.12*S.top.v,.16*n(.7,55),.16*n(.8,56),.10*n(1.1,57)],/* off a ramp the hands leave his back in a third of a second, not in a tenth */rest:(1-sst(.15,1,m.up))*(1-sst(0,.35,m.show))*(1-clamp(S.hang.x,0,1))*(1-sst(0,.50,S.aloft||0))*(A?1:1-F)}}
}
// ---------- turning bones. a bone is seven numbers: turn (w x y z) and place
export const rotv=(q,a)=>{const w=q[0],x=q[1],y=q[2],z=q[3],u0=2*(y*a[2]-z*a[1]),u1=2*(z*a[0]-x*a[2]),u2=2*(x*a[1]-y*a[0]);return[a[0]+w*u0+y*u2-z*u1,a[1]+w*u1+z*u0-x*u2,a[2]+w*u2+x*u1-y*u0]};
export const xf=(q,a)=>{const r=rotv(q,a);r[0]+=q[4];r[1]+=q[5];r[2]+=q[6];return r};
export const qm=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
export const arc=(a,b)=>{const c=cross(a,b),w=1+dot(a,b),l=1/Math.hypot(w,c[0],c[1],c[2]);return[w*l,c[0]*l,c[1]*l,c[2]*l]}; // shortest turn from one direction to another
export const about=(q,R,at,to)=>{const n=qm(R,q),t=rotv(R,[q[4]-at[0],q[5]-at[1],q[6]-at[2]]);q[0]=n[0];q[1]=n[1];q[2]=n[2];q[3]=n[3];q[4]=t[0]+to[0];q[5]=t[1]+to[1];q[6]=t[2]+to[2]}; // turn a bone by R about a point, and carry that point to another
// the turn that brings a bone from q to w
const off=(w,q)=>qm(w,[q[0],-q[1],-q[2],-q[3]]);
const spin=(a,g)=>{const s=sin(g/2);return[cos(g/2),a[0]*s,a[1]*s,a[2]*s]},len=a=>sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]),UPW=[0,0,1],DOWN=[0,0,-1];
const turnBy=(p,r,y)=>qm([cos(y/2),0,0,sin(y/2)],qm([cos(r/2),0,sin(r/2),0],[cos(p/2),sin(p/2),0,0])); // nod about x, lean about the direction of travel, turn about the upright
const part=(e,n)=>{const k=dot(e,n);return nrm([e[0]-n[0]*k,e[1]-n[1]*k,e[2]-n[2]*k])}; // what of e stands square to n
// the turn that takes direction a to b and, with it, the hinge of the joint from g to h: a knee bends in one plane only
const hinged=(a,g,b,h)=>{a=nrm(a);b=nrm(b);const q=arc(a,b),c=part(rotv(q,g),b),e=part(h,b);return qm(spin(b,atan2(dot(cross(c,e),b),dot(c,e))),q)};
// how high a point of the rider is over the road, which slopes to both sides
const aloft=(r,path,p,up)=>{const m=r.m,P=[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);let s=r.s,u=r.u;for(let i=0;i<3;i++){const H=path.at(s).h,q=place(path,s,u,0),x=P[0]-q[0],y=P[1]-q[1];s+=x*sin(H)+y*cos(H);u+=x*cos(H)-y*sin(H)}return P[2]-place(path,s,u,bed(s,u)-(up?0:drop(s)))[2]};
const NEAR=.526; // the shoulder is this far above the road at most while the hand is on it, else the hand comes off
const TURN=[.663,.122,.6]; // the back turns freely this far, then ever less, and never by the second number more. what is left over: this share of it the hips turn along, the rest the shoulder blades
const DROP=.05,EDGE_=.135,TIP=.40,SHRUG=.055,WRIST=1.35;   // how far the board sinks while it turns by itself, and how far from its middle a hand takes hold of it, at the side and at the ends. SHRUG: how much farther an arm reaches when the shoulder blade goes along. WRIST: how far a hand turns against the forearm, both ways together
// how near two pieces of the body come to each other
export const apart=(a,b,c,d)=>{const u=sub(b,a),v=sub(d,c),r=sub(a,c),A=dot(u,u),B=dot(v,v),f=dot(v,r),k=dot(u,r),m=dot(u,v),D=A*B-m*m;let s=D>1e-9?clamp((m*f-k*B)/D,0,1):0,t=(m*s+f)/B;if(t<0){t=0;s=clamp(-k/A,0,1)}else if(t>1){t=1;s=clamp((m-k)/A,0,1)}return len(add(r,sub(mul(u,s),mul(v,t))))};
// where his front foot looks, radians from straight ahead to the side of his toes. in a tuck downhill riders have it at 15 to 30 degrees (ridingboards.com), others say 45: never quite straight, for he stands sideways. INTO: how much farther into a bend at most, PIVOT: from ball to heel, where it turns
const AHEAD=.32,INTO=.38,PIVOT=.8;
const LEGS=.14,GIVE=.6;   // how far the back leg stays from the front shin, from bone to bone, metres, and how much of the turn the front knee takes
const BENT=.955,KNEE=.075;   // on snow: how long a leg gets at most, of all it has, so that no knee is ever straight, and how high it stays over the snow
const PV=.118;   // the lean of a carve turns about the travel axis at this height, that of the deck
// how his hands are when he holds them out before his own eyes (before), as anybody does who feels for his balance: shoulders, then for each arm where the elbow points (down and a little out), how the palm lies (down, the thumb's side a little lower) and how far the hand is closed. as in hang.js, but said in the way he goes and not in the way his chest stands
// COCK: the hand is raised that much against the forearm. LOOSE: a hand that holds nothing, first finger to little finger: how far each of the three pieces of a finger points down out of the flat hand, and how far the finger stands to the side of the little one, radians. nearly straight, each a little more bent than the one before. these are where they end up and not turns added to the model, whose fingers are bent by fifty degrees as it stands
// THUMB: beside the hand: ahead, toward the palm, away from the fingers
const HELD=[.02,.02,.10, 0,0,.0,1.30,-.10,1.04,0, 0,0,.0,1.30,-.10,1.04,0],COCK=.04,LOOSE=[[.12,.34,.46,-.07],[.18,.45,.60,0],[.24,.53,.70,.07],[.28,.58,.76,.16]],THUMB=[.80,.24,.55];
export class Figure{
  // names, joints: from the rider's file. spots: the four wheels and the two pucks, each with its bone and its middle at rest
  constructor(names,joints,spots){const b=n=>names.indexOf(n),J=joints;this.n=names.length;this.J=J;this.bone=b;this.skel=new Skeleton(names,J,Object.fromEntries(spots.slice(0,4).map(q=>[names[q.b],q.c])));this.acc=new Float64Array(this.n*7);this.Q=names.map(()=>new Float64Array(7));
    // how much each bone joins the lean of a carve: the wheels stay on the road, the deck tilts on its trucks, the feet with it, the legs come after
    this.leanOf=names.map(n=>/^wheel/.test(n)?0:n==='deck'?.42:/foot|ball/.test(n)?.46:/calf/.test(n)?.68:/thigh/.test(n)?.9:1);
    this.snowOf=leans(names);
    this.arms=['l','r'].map((k,i)=>{const a=n=>b(n+'_'+k);return{cl:a('clavicle'),C:this.skel.J[a('clavicle')],up:a('upperarm'),ut:a('upperarm_twist'),lo:a('lowerarm'),lt:[[a('lowerarm_twist1'),.46],[a('lowerarm_twist2'),.94]],hand:a('hand'),fingers:names.map((n,j)=>[n,j]).filter(([n])=>/^(index|middle|pinky|ring|thumb)/.test(n)&&n.endsWith('_'+k)).map(q=>q[1]),S:J['upperarm_'+k],E:J['lowerarm_'+k],W:J['hand_'+k],puck:spots[4+i].c,side:i?-1:1,...((x,p,W)=>({along:nrm(sub(mul(add(x,p),.5),W)),palm:mul(nrm(cross(sub(x,W),sub(p,W))),i?1:-1)}))(this.skel.J[a('index_01')],this.skel.J[a('pinky_01')],J['hand_'+k]),A:len(sub(J['lowerarm_'+k],J['upperarm_'+k])),B:len(sub(J['hand_'+k],J['lowerarm_'+k])),digits:['index','middle','ring','pinky','thumb'].map(n=>[1,2,3].map(j=>a(n+'_0'+j)).map(b=>[b,this.skel.J[b]])),down:0,flat:new Float64Array(7),at:null,wrist:null}});
    this.legs=['l','r'].map(k=>({th:b('thigh_'+k),ca:b('calf_'+k),ft:b('foot_'+k),ba:b('ball_'+k),toe:this.skel.J[b('ball_'+k)],S:J['thigh_'+k],E:J['calf_'+k],W:J['foot_'+k],A:len(sub(J['calf_'+k],J['thigh_'+k])),B:len(sub(J['foot_'+k],J['calf_'+k]))}));
    this.back=['pelvis','spine_01','spine_02','spine_03'].map(n=>[b(n),J[n]]);this.upper=names.map((n,i)=>[n,i]).filter(([n])=>/^(clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/.test(n)).map(q=>q[1]);this.board=names.map((n,i)=>[n,i]).filter(([n])=>/^(deck|wheel|foot|ball)/.test(n)).map(q=>q[1]);this.plank=this.board.filter(i=>/^(deck|wheel)/.test(names[i]));this.sideOf=names.map(n=>n.endsWith('_r')?1:0);this.neck=b('neck_01');this.head=b('head');this.root=b('Root');this.deck=b('deck')}
  mix(list,bq,bt){this.skel.mix(list,bq,bt,this.acc)}
  // one bone of the mixed clips, with the lean of the ride
  leaned(lean,b,r){const A=this.acc,o=b*7;let w=A[o],x=A[o+1],y=A[o+2],z=A[o+3];const l=1/sqrt(w*w+x*x+y*y+z*z);w*=l;x*=l;y*=l;z*=l;let t0=A[o+4],t2=A[o+6];const an=lean*(this.snow?this.snowOf:this.leanOf)[b];if(this.snow)t2+=this.up;
    if(an){const c=cos(an/2),s=sin(an/2),W=c*w-s*y,X=c*x+s*z,Y=c*y+s*w,Z=c*z-s*x,ca=cos(an),sa=sin(an),h=t2-PV,n0=t0*ca+h*sa;t2=-t0*sa+h*ca+PV;t0=n0;w=W;x=X;y=Y;z=Z}
    r[0]=w;r[1]=x;r[2]=y;r[3]=z;r[4]=t0;r[5]=A[o+5];r[6]=t2;return r}
  // all bones of the rider as he is in this view: v.lean, v.life, v.r (where he is on the road) and v.fall. path: the road under his hand
  pose(v,path){this.snow=!!v.ski&&(!v.wing||!!v.down);this.up=this.snow?rise(v.lean,PV):0;
    const Q=this.Q;for(let b=0;b<this.n;b++)this.leaned(v.lean,b,Q[b]);
    const sky=v.life?.sky||0,on=v.life?.wing?1-sst(0,.45,sky):1;for(const a of this.arms){const z=v.r&&!v.fall?xf(this.leaned(0,a.hand,a.flat),a.puck)[2]:1;a.near=(1-sst(.02,.14,z))*(1-sky)*on;a.touch=v.r&&!v.fall&&v.life?.side===-a.side?v.life.touch*on:0;a.down=max(a.near,a.touch);if(a.down>0){a.at=xf(Q[a.hand],a.puck);a.wrist=xf(Q[a.hand],a.W);if(a.touch>0)for(let i=0;i<2;i++){a.at[i]+=v.life.hand[i];a.wrist[i]+=v.life.hand[i]}const road=a.at[2]-aloft(v.r,path,a.at,v.life?.wing?.up);a.wrist[2]+=road;a.foot=.05+road}}
    if(v.life?.foot?.[0]>.001)this.points(Q,...v.life.foot);
    this.flat=null;if(v.life?.tilt)this.air(Q,v.life);if(v.life)v.life.bow&&!v.fall&&(v.life.grab?.[1]>0||v.life.bow.x>0)?this.stoop(Q,{...v.life,hip:v.life.hip.slice(),body:v.life.body.slice()}):this.live(Q,v.life);
    if(v.life?.board)this.under(Q,v.life.board);if(v.life?.also)this.seize(Q,...v.life.also);if(v.life?.grab)this.seize(Q,...v.life.grab);if(v.life?.hug>0)this.hug(Q,v.life.grab?.[0]===0?1:0,v.life.hug);if(v.life?.wing&&!v.fall)this.grips(Q,v.life.wing);v.life?.stand?.reach?.(this.arms.map(a=>{const T=Q[this.back[3][0]],d=sub(xf(Q[a.hand],a.W),xf(Q[a.up],a.S));return[-a.side*dot(d,rotv(T,[-1,0,0])),dot(d,rotv(T,[0,-1,0])),dot(d,rotv(T,UPW))]}));if(v.life?.see&&!v.fall)this.before(Q,v.life.see);
    // a hand that the lean brings down to the road anyway stops there
    if(sky<.5)for(const a of this.arms)if(a.down>0||v.r&&!v.fall&&xf(Q[a.hand],a.puck)[2]<.2)this.plant(a,v,Q,path);return Q}
  // with a hand on the board he bends as far as the arm is short of it, and no farther. which way depends on where the hand goes: forward for the edge under his toes, to the side of that hand for the others, and the shoulders turn along. arch: how far the board is behind him, then he doesn't fold
  // most of it comes out of the hips and not out of the back. what the arm is short of is told to Feel, which lets him bend at the speed of a person (bow)
  stoop(Q,life){const[arm,w,at]=life.grab||[0,0,null],{x,way:W,tell}=life.bow;if(x>0){const k=x/(len(W)||1);for(let i=0;i<3;i++){life.body[i]=clamp(life.body[i]+W[i]*k,-[.75,.6,.9][i],[.75,1.15,.9][i]);life.hip[i]+=W[i]*k*[.60,.62,.35][i]}}
    this.live(Q,life);if(!(w>0)){tell(0);return}const[o]=at,s=arm?1:-1,a=this.arms[arm],c=1-.9*life.arch;tell(len(sub(this.holds(Q,arm,at)[0],xf(Q[a.up],a.S)))-a.A-a.B+.065-SHRUG,o>0?[.30*s,1,.30*s]:o<0?[.58*s,.78*c,-.45*s-.25*s*life.arch]:[.95*s,.55*c,0])}
  live(Q,{d,hip,body,head,deck,knee,knees=0,one,low,close=.25,over=0,arm,flare,rest,hang,sway,stand}){
    if(deck){const D=Q[this.deck],c=[D[4],D[5],D[6]],R=spin(UPW,deck);for(const b of this.board)about(Q[b],R,c,c)}
    // hips and chest, and the back bent evenly between them. he can't go down any farther than his heels: the lower he sits already, the less room there is
    const at=this.back.map(([b,j])=>xf(Q[b],j)),R=[0,.35,.72,1].map(w=>turnBy(mix(hip[0],body[0],w),mix(hip[1],body[1],w),mix(hip[2],body[2],w))),room=max(.03,at[0][2]-.36),to=[add(at[0],[d[0],d[1],d[2]<0?d[2]/sqrt(1+(d[2]/room)**2):d[2]])],blades_=R[3];
    // hips and chest turned against each other about the length of the chest: that takes away from the turn alone, the back stays as bent as it is
    const ax=i=>a=>rotv(R[i],rotv(Q[this.back[i][0]],a)),px=ax(0)([1,0,0]),turn=atan2(-dot(px,ax(3)([0,1,0])),dot(px,ax(3)([1,0,0]))),far=abs(turn)-TURN[0];
    if(far>0){const u=ax(3)(UPW),x=Math.sign(turn)*(far-TURN[1]*(1-exp(-far/TURN[1])));[0,.35,.72,1].forEach((w,i)=>R[i]=qm(spin(u,x*(TURN[2]-w)),R[i]))}
    // on a snowboard hips and back go where the stance has them, from the ankles up
    // w: how much of back and head, hw: of the hips, kw: of the knees. where he comes down the three go over at different times
    const sw=stand?.w||0,hw=stand?.hw||0,kw=stand?.kw||0;if(sw)this.back.forEach(([b],i)=>R[i]=between(R[i],off(stand.back[i],Q[b]),sw));if(hw){const A=this.legs.map(g=>xf(Q[g.ft],g.W)),h=stand.hips;for(let i=0;i<3;i++)to[0][i]=mix(to[0][i],(A[0][i]+A[1][i])/2+h[i]+(i===2?stand.bump-stand.z:0),hw)}
    const blades=sw?between(blades_,R[3],sw):blades_;for(let i=1;i<4;i++)to[i]=add(to[i-1],rotv(R[i-1],sub(at[i],at[i-1])));
    const go=(i,x)=>add(to[i],rotv(R[i],sub(x,at[i]))),leg=this.legs.map(g=>({S:xf(Q[g.th],g.S),E:xf(Q[g.th],g.E),W:xf(Q[g.ft],g.W),K:xf(Q[g.ca],g.E),F:xf(Q[g.ca],g.W)}));
    // no farther than legs and the arm on the road reach, and no deeper than knees fold
    const e=[0,0,0],hold=(p,q,lo,hi,k)=>{const v=sub(q,add(p,e)),l=len(v),o=l>hi?l-hi:l<lo?l-lo:0;if(o)for(let i=0;i<3;i++)e[i]+=v[i]/l*o*k},held=(p,q,hi)=>{const v=sub(q,p),l=len(v),x=max(0,l-hi+.03),o=x*x/(x+.03);return mul(v,.16*Math.tanh(o/.16)/l)},soft=(p,q,hi)=>{const l=len(sub(q,p)),x=l-hi+.04;return x>0?hi-.04*exp(-x/.04):hi},deep=(p,q,lo)=>{const x=lo+.05-len(sub(q,p));return x>0?lo+.05*exp(-x/.05):lo};
    const hips=leg.map(l=>go(0,l.S));
    if(over){const up=over+(leg[0].W[2]+leg[1].W[2])/2-to[0][2]-e[2];if(up>-.05)e[2]+=up>.05?up:(up+.05)**2/.2}   // in the air his weight stays where it flies, and the board comes up under him
    for(const a of this.arms)if(a.down>0){const o=held(go(3,xf(Q[a.up],a.S)),[a.wrist[0],a.wrist[1],mix(a.wrist[2],min(a.wrist[2],a.foot),a.touch)],a.A+a.B-.012);for(let i=0;i<3;i++)e[i]+=o[i]*a.down}
    const long=this.legs.map((g,j)=>soft(add(hips[j],e),leg[j].W,(g.A+g.B)*mix(.985,BENT,hw))),short=this.legs.map((g,j)=>deep(add(hips[j],e),leg[j].W,close));for(let i=0;i<4;i++)this.legs.forEach((g,j)=>hold(hips[j],leg[j].W,short[j],long[j],1));
    for(const p of to)for(let i=0;i<3;i++)p[i]+=e[i];
    // the body on snow is told where his hips are, so that it can take them over where he touches down
    stand?.tell?.([0,1,2].map(i=>to[0][i]-(leg[0].W[i]+leg[1].W[i])/2));
    // the knees bend to suit, in the plane they were in, and are pushed to one side with the turn
    const bent=this.legs.map((g,j)=>{const{S,E,W,K,F}=leg[j],S1=add(hips[j],e),v=sub(W,S1),l=len(v),n=mul(v,1/l),D=min(l,g.A+g.B-.0015),c=clamp((g.A*g.A+D*D-g.B*g.B)/(2*g.A*D),-1,1),s=sqrt(1-c*c),n0=nrm(sub(W,S)),
      // when the hips go to the side over the feet the leg tilts with them about the line of travel. the shortest turn would twist it, and the knee would swing out
      t0=atan2(n0[0],-n0[2])-atan2(n[0],-n[2]),tilt=spin([0,1,0],atan2(sin(t0),cos(t0))*one);
      let u=part(rotv(qm(spin(n,knee[j]),qm(arc(rotv(tilt,n0),n),tilt)),part(sub(E,S),n0)),n),o=cross(n,u),r=Math.hypot(u[2],o[2]),need=(low-S1[2]-n[2]*g.A*c)/(g.A*s);if(u[2]<need&&r>1e-3){const top=atan2(o[2],u[2]),a=abs(top),f=need<r?Math.acos(need/r):0;u=rotv(spin(n,Math.sign(top)*(a-min(a,f))*(1-sst(2.7,PI,a))),u)}   // a knee doesn't go through the board or into the road: it swings out just as far as it has to
      if(knees>0){const F=Q[g.ft],t=sub(xf(Q[g.ba],g.toe),xf(F,g.W)),h=rotv(R[0],rotv(Q[this.back[0][0]],[0,-1,0])),x=rotv(R[0],rotv(Q[this.back[0][0]],[j?-1:1,0,0])),p=part([0,1,2].map(i=>t[i]/len(t)+.7*h[i]+.16*x[i]),n);u=part(add(mul(u,1-knees),mul(p,knees)),n)}
      // strapped to the board each knee goes the way its foot points, and a little apart, and never falls in toward the other
      if(kw){const F=Q[g.ft],t=nrm(sub(xf(Q[g.ba],g.toe),xf(F,g.W)));let p=part([t[0],t[1]+stand.knee[j],t[2]],n),q=cross(n,p),r=Math.hypot(p[2],q[2]),need=(KNEE-S1[2]-n[2]*g.A*c)/(g.A*s);if(p[2]<need&&r>1e-3){const top=atan2(q[2],p[2]),a=abs(top),f=need<r?Math.acos(need/r):0;p=rotv(spin(n,Math.sign(top)*(a-min(a,f))),p)}u=part(add(mul(u,1-kw),mul(p,kw)),n)}
      return{g,S1,n,u,c:g.A*c,s:g.A*s,n0}});
    // folded up, the back knee was just where the front shin is: it goes past it on the side of his toes, and the front one gives way a little to the other side, no farther than they need
    const free=1-max(kw,knees);if(free>.01){const[f,b]=bent,at=(p,a)=>{const u=rotv(spin(p.n,a),p.u);return add(p.S1,add(mul(p.n,p.c),mul(u,p.s)))},short=a=>{const Ef=at(f,-GIVE*a),Eb=at(b,a),W=leg[0].W,V=leg[1].W;return LEGS-min(apart(b.S1,Eb,Ef,W),apart(Eb,V,Ef,W))};
      if(short(0)>-.03){const want=x=>x>.03?x:(x+.03)**2/.12;let lo=0,hi=1.1;const x0=short(0),goal=x0-want(x0);for(let i=0;i<14;i++){const m=(lo+hi)/2;short(m)>goal?lo=m:hi=m}b.u=rotv(spin(b.n,hi*free),b.u);f.u=rotv(spin(f.n,-GIVE*hi*free),f.u)}}
    bent.forEach(({g,S1,n,u,c,s,n0},j)=>{const{S,E,W,K,F}=leg[j],E1=add(S1,add(mul(n,c),mul(u,s)));
      const h0=nrm(cross(n0,sub(E,S))),h1=cross(n,u);about(Q[g.th],hinged(sub(E,S),h0,sub(E1,S1),h1),S,S1);about(Q[g.ca],hinged(sub(F,K),h0,sub(W,E1),h1),K,E1)});
    const N=xf(Q[this.neck],this.J.neck_01),H=xf(Q[this.head],this.J.head),N1=go(3,N),Rh=sw?between(turnBy(head[0],head[1],head[2]),off(stand.head,Q[this.head]),sw):turnBy(head[0],head[1],head[2]),Rn=sw?between(turnBy((head[0]+body[0])/2,(head[1]+body[1])/2,(head[2]+body[2])/2),off(between(stand.back[3],stand.head,.5),Q[this.neck]),sw):turnBy((head[0]+body[0])/2,(head[1]+body[1])/2,(head[2]+body[2])/2),H1=add(N1,rotv(Rn,sub(H,N)));
    const lay=rest>.001?this.arms.map(a=>({W:go(1,xf(Q[a.hand],a.W)),q:qm(R[1],Q[a.hand])})):null;
    about(Q[this.root],R[0],at[0],to[0]);this.back.forEach(([b],i)=>about(Q[b],R[i],at[i],to[i]));const cs=this.arms.map(a=>{const C=xf(Q[a.cl],a.C);return[C,go(3,C)]});for(const b of this.upper){const[C,C1]=cs[this.sideOf[b]];about(Q[b],blades,C,C1)}about(Q[this.neck],Rn,N,N1);about(Q[this.head],Rh,H,H1);
    this.arms.forEach((a,i)=>{if(rest<1)this.swing(Q,a,arm[i],1-rest);if(lay){const h=Q[a.hand],W=xf(h,a.W),p=lay[i];this.reach(Q,a,[0,1,2].map(j=>mix(W[j],p.W[j],rest)),between(h,p.q,rest),flare[i]*rest)}if(hang>.001)this.hang(Q,a,hang,sway,sway[1+i])})}
  // in the air his feet carry the board: up under him, nose up or down, an edge up. then each foot goes its own way off it, turned about the ankle. the legs follow from that
  air(Q,{tilt:[x,y,z,p,r,t],step}){const D=Q[this.deck],c=[D[4],D[5],D[6]],R=this.flat=qm(spin(UPW,t),qm(spin([1,0,0],p),spin([0,1,0],r))),to=[c[0]+x,c[1]+y,c[2]+z];for(const b of this.board)about(Q[b],R,c,to);
    this.legs.forEach((g,j)=>{const[x,y,z,p,r,t]=step[j],F=Q[g.ft],W=xf(F,g.W),k=xf(Q[g.ba],g.toe),d=nrm([k[0]-W[0],k[1]-W[1],0]),R=qm(spin(UPW,t),qm(spin([d[1],-d[0],0],p),spin(d,r))),to=add(W,[x,y,z]);about(F,R,W,to);about(Q[g.ba],R,W,to)})}
  // his front foot looks the way he goes, and into the bend. it turns flat on the board, on its ball. w: how much, to: which way, from straight ahead to the side of his toes
  points(Q,w,to){const g=this.legs[0],D=Q[this.deck],up=rotv(D,UPW),t=xf(Q[g.ba],g.toe),h=xf(Q[g.ft],g.W),a=sub(t,h),c=add(t,mul(a,-PIVOT)),y=part([0,1,0],up),x=cross(y,up),R=spin(up,(atan2(dot(a,x),dot(a,y))-to)*w);for(const b of[g.ft,g.ba])about(Q[b],R,c,c)}
  // the board turns by itself under his feet, rolling about its own length, however steep that stands
  under(Q,{yaw,roll,w}){const D=Q[this.deck],c=[D[4],D[5],D[6]],R=qm(spin(UPW,yaw),spin(this.flat?rotv(this.flat,[0,1,0]):[0,1,0],roll)),to=[c[0],c[1],c[2]-DROP*w];for(const b of this.plank)about(Q[b],R,c,to)}
  // the outermost of a hand, each with how thick it is there: wrist, first and little finger
  edges(Q,a){return[[xf(Q[a.hand],a.W),.055],...[0,3].flatMap(k=>[[a.digits[k][0],.035],[a.digits[k][2],.02]]).map(([[b,at],k])=>[xf(Q[b],at),k])]}
  // a hand takes hold of the board, the fingers round under it. at: on which edge (1 under his toes, -1 under his heels) and how far ahead, or 0 and the nose (1) or the tail (-1). holds: where the wrist and the hand have to be for that
  holds(Q,arm,[o,y]){const a=this.arms[arm],h=Q[a.hand],D=Q[this.deck],B=x=>this.flat?rotv(this.flat,x):x,r=qm(hinged(rotv(h,a.along),rotv(h,a.palm),nrm(B(o?[-.35*o,.10,-1]:[0,-.45*y,-1])),B(o?[-o,0,.25]:[0,-y,.25])),h);return[sub(add([D[4],D[5],D[6]],B(o?[EDGE_*o,y,.01]:[0,TIP*y,.03])),rotv(r,sub(a.puck,a.W))),r]}
  seize(Q,arm,w,at){const a=this.arms[arm],h=Q[a.hand],[T,r]=this.holds(Q,arm,at);
    {const C=xf(Q[a.cl],a.C),S=xf(Q[a.up],a.S),s=sub(S,C),u=sub(T,S),x=cross(s,u),l=len(x),short=min(SHRUG+.02,max(0,len(u)-a.A-a.B+.03));if(short>0&&l>1e-6){const R=spin(mul(x,1/l),short*w/len(s));for(const b of[a.cl,a.up,a.ut,a.lo,...a.lt.map(q=>q[0]),...a.fingers,a.hand])about(Q[b],R,C,C)}}
    const W=xf(h,a.W);this.miss=max(0,len(sub(T,xf(Q[a.up],a.S)))-a.A-a.B)*(w>.98);this.reach(Q,a,[0,1,2].map(i=>mix(W[i],T[i],w)),r,0,w)}
  // his own hands before his own eyes (watch in stance.js): each wrist to its place, said from the top of his neck in the way he goes, the elbow low, the hand loosely closed
  before(Q,{w,at,yaw,free=[],open=w,m=HELD,bend,curl,lens,room,keep=1,low=[0,0],ask=[0,0],side=[0,0],more=[0,0]}){const N=xf(Q[this.neck],this.J.neck_01),c=cos(yaw),s=sin(yaw);const E=[N[0]-.12*s,N[1]+.12*c,N[2]+.12],W=[...w],to=at.map(([x,y,z],i)=>{let T=[N[0]+x*c-y*s,N[1]+x*s+y*c,N[2]+z];const a=this.arms[i],h=xf(Q[a.hand],a.W),q=[0,1,2].map(j=>mix(h[j],T[j],w[i]));
      const d=sub(q,E),l=len(d)||1,near=(free[i]??1)*(1-sst(.30,.44,l));const out=near>.003?q.map((v,j)=>mix(T[j],E[j]+d[j]/l*max(l,.42),near)):T;
      // whatever the arm is about, it never swings right through before his face
      if(near>.003)W[i]=max(w[i],near);if(!lens||w[i]<.01)return out;
      // a narrow window looks round the bend before he does, and leans with it: each hand comes along on its own side of the middle, as far as the arm goes, and is not left over at the edge
      const S=xf(Q[a.up],a.S),far=a.A+a.B-.02,o=i?1:-1,U=cross(lens.R,lens.F),is=out.map((x,j)=>mix(h[j],x,W[i]));/* where the hand comes to be, which is not all the way where it is wanted */let p=is;for(let n=0;n<3;n++){const v=sub(p,S),r=len(v);if(r>far)p=S.map((x,j)=>x+v[j]*far/r);const e=p.map((x,j)=>x-lens.E[j]),f=max(.12,dot(e,lens.F)),x_=o*dot(e,lens.R),lim=max(.05,f*room-.055),by=o*(clamp(x_,.85*lim,lim)-x_);p=p.map((x,j)=>x+lens.R[j]*by)}
      // so near his eyes that it would hide the road: then it stays low, as an arm does that is not needed
      {const f=dot(p.map((x,j)=>x-lens.E[j]),lens.F),dn=low[i];ask[i]=.26*(1-sst(.24,.35,f));p=p.map((x,j)=>x-U[j]*dn)}
      const by=sub(p,is),g=keep*sst(0,.6,w[i])*min(1,.34/(len(by)||1))/max(W[i],.5);return out.map((x,j)=>x+by[j]*g+lens.R[j]*side[i]*g)});this.grips(Q,{w:W,m,to,way:[[c,s,0],[-s,c,0]],open,bend,curl});
    // shoulder, elbow and what else the arm is about leave the wrist some way off: what is still missing is told, and he makes up for it (stance.js, watch)
    if(lens)this.arms.forEach((a,i)=>{const o=i?1:-1;let over=0;for(const[p,skin]of this.edges(Q,a)){const e=p.map((x,j)=>x-lens.E[j]);over=max(over,o*(dot(e,lens.R)-side[i])-max(.05,max(.12,dot(e,lens.F))*room-skin))}more[i]=w[i]>.3?-o*min(over,.18):0;/* a hand that is low comes up when it is in its place, and not across the edge */if(low[i]>.03&&over+o*side[i]>.012)ask[i]=max(ask[i],min(.26,low[i]+.05))});
    // and while the other one is still passing, the one that comes up waits
    if(lens){const P=this.arms.map(a=>[xf(Q[a.hand],a.W),...a.digits.map(l=>xf(Q[l[2][0]],l[2][1]))]);let gap=9;for(const p of P[0])for(const q of P[1])gap=min(gap,len(sub(p,q)));const i=low[1]>=low[0]?1:0;ask[i]=max(ask[i],.26*(1-sst(.11,.17,gap)))}}
  // both arms where the flight wants them (hang.js, MORE): first the shoulder blade, then the wrist to its place, the elbow to its side, the palm the way it looks, and the fist round what it holds. all of it goes by the way his chest stands
  grips(Q,{w:w0,m,at:at0=w0,to,way,open,bend,curl}){const T=Q[this.back[3][0]],X=rotv(T,[-1,0,0]),Y=rotv(T,[0,-1,0]),Z=rotv(T,UPW);this.arms.forEach((a,i)=>{const w=to?w0[i]:w0,at=to?w:at0;if(to&&w<.003&&!(way&&open[i]>.003))return;const o=-a.side,[x,y,z,e,f,pm,g]=m.slice(i?10:3,i?17:10),h=Q[a.hand],C=xf(Q[a.cl],a.C);
    // an arm over the shoulder takes the blade along, a third of the way
    {const R=qm(spin(Z,o*m[2]*w),spin(Y,-o*clamp(m[i]+.34*sst(.02,.50,z),-.30,.62)*w));for(const b of[a.cl,a.up,a.ut,a.lo,...a.lt.map(q=>q[0]),...a.fingers,a.hand])about(Q[b],R,C,C)}
    const S=xf(Q[a.up],a.S),E=xf(Q[a.up],a.E),W=xf(h,a.W),go=to?sub(to[i],S):add(add(mul(X,o*x),mul(Y,y)),mul(Z,z)),A=a.A,B=a.B,v=sub(add(mul(W,1-at),mul(add(S,go),at)),S),d0=len(v),far=A+B-.012,d=d0>far-.04?far-.04*exp(-(d0-far+.04)/.04):max(d0,.17),n=mul(v,1/d0),end=add(S,mul(n,d));
    const pole=part(way?add(add(mul(way[0],o*cos(e)),[0,0,-sin(e)]),mul(way[1],f)):add(add(mul(X,o*cos(e)),mul(Z,-sin(e))),mul(Y,f)),n),was=part(sub(E,S),n),p=part(add(mul(was,1-w),mul(pole,w+1e-4)),n),c=clamp((A*A+d*d-B*B)/(2*A*d),-1,1),E1=add(S,add(mul(n,A*c),mul(p,A*sqrt(1-c*c)))),u=nrm(sub(E1,S)),r=nrm(sub(end,E1)),wh=way?max(min(1,w*1.6)*min(1,open[i]*4),open[i]):w,hx=mul(cross(n,p),-1);
    // each bone with the hinge of the elbow, halfway from how it was as long as w is not whole
    const u0=sub(a.E,a.S),f0=sub(a.W,a.E),h0=nrm(cross(u0,f0)),bone=(b,from,to,p0,h1)=>{const q=Q[b],s=Array.from(q).slice(0,4),near=qm(arc(nrm(rotv(s,p0)),to),s);return between(near,hinged(p0,h0,to,h1),w)},inv=q=>[q[0],-q[1],-q[2],-q[3]],qu=bone(a.up,null,u,u0,hx),qf=bone(a.lo,null,r,f0,hx);
    // the palm: ahead, down, inward. the forearm lets it turn a good quarter to either side of how it hangs, and no more
    const k=clamp(pm,0,2),look=way?add([0,0,k-2],mul(way[0],-o*(k-1))):k<1?add(mul(Y,1-k),mul(Z,-k)):add(mul(Z,k-2),mul(X,-o*(k-1))),al=nrm(add(add(r,mul(look,(way?-COCK:-.10*g)-(bend?bend[i][0]:0))),bend?mul(way?way[0]:X,bend[i][1]):[0,0,0])),want=hinged(a.along,a.palm,al,look),rel=qm(want,inv(qf)),ax=r,tw0=2*atan2(rel[1]*ax[0]+rel[2]*ax[1]+rel[3]*ax[2],rel[0]),tw=tw0-2*PI*Math.round(tw0/(2*PI)),qh=between(Array.from(h).slice(0,4),qm(spin(ax,1.35*Math.tanh(tw/1.35)-tw),want),wh);
    this.turn(Q,a,S,E,W,qm(qu,inv(Q[a.up])),E1,qm(qf,inv(Q[a.lo])),end,qm(qh,inv(h)));this.fist(Q,a,clamp(g,0,1),wh,way&&(a.open??=this.opened(a)),curl?.[i])})}
  // closes a hand: every finger bends in its three joints, the thumb comes across. g: how far, w: how much of that
  // the turns that bring the fingers of the model, as it stands, into a loose hand (LOOSE, THUMB)
  opened(a){const sd=cross(a.along,a.palm),hinge=nrm(sd),inv=q=>[q[0],-q[1],-q[2],-q[3]],tilt=v=>atan2(dot(v,a.palm),dot(v,a.along));return a.digits.map((l,j)=>{const p=l.map(q=>q[1]),s=[sub(p[1],p[0]),sub(p[2],p[1])];if(j===4){const to=nrm(add(add(mul(a.along,THUMB[0]),mul(a.palm,THUMB[1])),mul(hinge,-a.side*THUMB[2])));return[arc(nrm(sub(p[2],p[0])),to),[1,0,0,0],[1,0,0,0]]}
    const b=[tilt(s[0]),tilt(s[1])];b.push(b[1]+.7*(b[1]-b[0]));const out=atan2(dot(s[0],hinge)*a.side,dot(s[0],a.along)),o=LOOSE[j],all=b.map((x,i)=>qm(spin(a.palm,(out-o[3])*a.side),spin(hinge,o[i]-x)));return all.map((q,i)=>i?qm(inv(all[i-1]),q):q)})}
  fist(Q,a,g,w,loose,curl){const h=Q[a.hand],hinge=nrm(cross(a.along,a.palm));a.digits.forEach((l,j)=>{let up=h;const thumb=j===4;l.forEach(([b,J],i)=>{const ax=thumb?nrm(add(mul(a.along,a.side*1.),mul(hinge,.35))):hinge,k=(loose?0:(curl?.[j]||0)*(thumb?.5:.8))+(thumb?[.85,.75,.70][i]*g:mix([.10,.18,.12][i],[1.15,1.45,.85][i]-.08*(j===0?1:0),g)),q=loose?qm(qm(Array.from(up).slice(0,4),loose[j][i]),spin(hinge,(curl?.[j]||0)*(thumb?.4:[.5,.8,.6][i]))):qm(Array.from(up).slice(0,4),spin(ax,k)),P=xf(up,J),was=Q[b],qw=between(Array.from(was).slice(0,4),q,w),t=rotv(qw,J),n=new Float64Array(7);for(let c=0;c<4;c++)n[c]=qw[c];for(let c=0;c<3;c++)n[4+c]=P[c]-t[c];was.set(n);up=was})})}
  // the other hand holds the shin in front of him
  hug(Q,arm,w){const a=this.arms[arm],g=this.legs[arm],h=Q[a.hand],o=arm?1:-1,K=xf(Q[g.ca],g.E),A=xf(Q[g.ca],g.W),H=xf(Q[g.th],g.S),n=nrm(sub(K,mul(add(A,H),.5))),s=nrm(sub(A,K)),P=add(add(K,mul(s,.15)),mul(n,.075)),r=qm(hinged(rotv(h,a.along),rotv(h,a.palm),nrm(cross(mul(n,o),s)),mul(n,-1)),h),W=xf(h,a.W),T=sub(P,rotv(r,sub(a.puck,a.W)));this.reach(Q,a,[0,1,2].map(i=>mix(W[i],T[i],w)),r,0,w)}
  // an arm that is free: up, round (to the left, seen from above), bent at the elbow, and the hand after it. the shoulder blade comes along a little
  swing(Q,a,[up,round,bend,hand],w){const C=xf(Q[a.cl],a.C),S=xf(Q[a.up],a.S),E=xf(Q[a.up],a.E),W=xf(Q[a.hand],a.W),u=sub(E,S),f=sub(W,E),x=cross(u,UPW),ax=mul(x,1/max(len(x),.4*a.A)),k=len(ax),R=qm(spin(UPW,round*w),spin(mul(ax,1/(k||1)),up*w*k)),Rc=qm(spin(UPW,round*w*.18),spin(mul(ax,1/(k||1)),up*w*k*(up>0?.32:.08))),S1=add(C,rotv(Rc,sub(S,C))),E1=add(S1,rotv(R,u));
    const h=cross(u,f),l=len(h),now=atan2(l,dot(u,f)),g=clamp(now+bend*w,.16,2.3)-now,hx=rotv(R,mul(h,1/(l||1))),F=qm(spin(hx,g),R),W1=add(E1,rotv(F,f)),P=qm(spin(hx,clamp(hand*w,-.35,.35)),F);
    about(Q[a.cl],Rc,C,C);about(Q[a.up],R,S,S1);about(Q[a.ut],R,S,S1);about(Q[a.lo],F,E,E1);for(const[b]of a.lt)about(Q[b],F,E,E1);for(const b of a.fingers)about(Q[b],P,W,W1);about(Q[a.hand],P,W,W1)}
  // an arm that hangs: down beside the shin, the elbow a little bent, the palm inward, swinging a little with the lean. w: how much of that. the elbow only ever bends as an elbow does
  hang(Q,a,w,[lean,,,nod],own){const h=Q[a.hand],S=xf(Q[a.up],a.S),E=xf(Q[a.up],a.E),W=xf(h,a.W),o=-a.side,u=sub(E,S),f=sub(W,E),x=cross(u,f),l=len(x),id=[1,0,0,0],hx=mul(x,1/(l||1)),
      R1=between(id,hinged(u,hx,[o*.30-.35*lean,.10+own,-1],[1,0,0]),w),E1=add(S,rotv(R1,u)),R2=qm(spin(rotv(R1,hx),(.42+nod-atan2(l,dot(u,f)))*w),R1),fd=rotv(R2,f),q=qm(R2,h),R3=qm(between(id,hinged(rotv(q,a.along),rotv(q,a.palm),fd,[-o,.25,0]),w),R2);this.turn(Q,a,S,E,W,R1,E1,R2,add(E1,fd),R3)}
  // brings the wrist to a place and the hand to a turn r: elbow and shoulder give way. flare: how far the elbow is turned up or down
  reach(Q,a,wt,r,flare=0,easy=0){const h=Q[a.hand],S=xf(Q[a.up],a.S),E=xf(Q[a.up],a.E),W=xf(h,a.W),A=a.A,B=a.B,v=sub(wt,S),d0=len(v),far=A+B-.055,d=easy&&d0>far?far+.05*(1-exp(-(d0-far)/.05)):clamp(d0,abs(A-B)+.02,A+B-.0015),n=mul(v,1/d0),n0=nrm(sub(W,S)),end=add(S,mul(n,d)),e=part(rotv(qm(spin(n,flare),arc(n0,n)),part(sub(E,S),n0)),n),c=clamp((A*A+d*d-B*B)/(2*A*d),-1,1),E1=add(S,add(mul(n,A*c),mul(e,A*sqrt(1-c*c))));
    const R1=arc(nrm(sub(E,S)),nrm(sub(E1,S))),w1=rotv(R1,sub(W,E)),R2=qm(arc(nrm(w1),nrm(sub(end,E1))),R1);if(easy){const q=qm(R2,h),k=2*Math.acos(min(1,abs(q[0]*r[0]+q[1]*r[1]+q[2]*r[2]+q[3]*r[3])));r=between(q,r,easy*min(1,WRIST/max(k,.01))*sst(PI,PI*.72,k))}const R3=qm(r,[h[0],-h[1],-h[2],-h[3]]);
    this.turn(Q,a,S,E,W,R1,E1,R2,end,R3)}
  turn(Q,a,S,E,W,R1,E1,R2,end,R3){about(Q[a.up],R1,S,S);about(Q[a.ut],R1,S,S);about(Q[a.lo],R2,E,E1);
    // the forearm's skin turns with the hand, more and more towards the wrist (see bl/armshape.py)
    const ax=nrm(sub(end,E1)),X=qm(R3,[R2[0],-R2[1],-R2[2],-R2[3]]),tw=2*atan2(X[1]*ax[0]+X[2]*ax[1]+X[3]*ax[2],X[0]),tn=tw-2*PI*Math.round(tw/(2*PI));for(const[b,w]of a.lt)about(Q[b],qm(spin(ax,tn*w),R2),E,E1);
    for(const b of a.fingers)about(Q[b],R3,W,end);about(Q[a.hand],R3,W,end)}
  // the slide was posed on flat ground. in the game the body also leans and moves and the road is cambered, so the hand that is near the road stays where it was posed, at the height it was posed at.
  // near: how close to the road the clip has it. touch: how much the ride wants it on the road, sooner and longer than the clip does
  plant(a,v,Q,path){const h=Q[a.hand],k=a.down,p=xf(h,a.puck);if(k>0)for(let i=0;i<3;i++)p[i]=mix(p[i],a.at[i],k);
    const z0=xf(a.flat,a.puck)[2],z=aloft(v.r,path,p,v.life?.wing?.up),T=[p[0],p[1],p[2]-z+mix(.02+(z-.02+Math.hypot(z-.02,.03))/2,mix(z0,min(z0,.018),a.touch)+.009,k)];let r=between(h,a.flat,k);
    // on the road the palm lies flat
    const pn=rotv(r,a.palm),c=clamp(-pn[2],-1,1),tip=Math.acos(c)-.30;if(tip>0)r=qm(spin(nrm(cross(pn,DOWN)),tip*a.touch*(1-a.near)),r);
    // what the arm can't reach out there it takes closer in: the hand rather slides nearer than comes off the road
    const S=xf(Q[a.up],a.S),L=a.A+a.B-.010,go=()=>{const w=sub(T,rotv(r,sub(a.puck,a.W))),x=w[0]-S[0],y=w[1]-S[1],z=w[2]-S[2],l=Math.hypot(x,y),o=-z-NEAR+.02,d=o>0?NEAR-.02*exp(-o/.02):-z,n=sqrt(L*L-d*d);if(o>0)w[2]=S[2]-d;if(l>n){w[0]=S[0]+x*n/l;w[1]=S[1]+y*n/l}this.reach(Q,a,w,r)};go();
    // on a phone held upright a hand on its way down to the road leaves the picture at the bottom and not through the side: it goes out to its place once it is below
    const c_=v.life?.see,lens=c_?.lens,mine=lens?c_.on*c_.keep:0;if(mine>.01){const i=a.side>0?0:1,aside=x=>{for(let j=0;j<3;j++)T[j]+=lens.R[j]*a.side*x;go()};let by=0;for(let n=0;n<2;n++){let over=0;for(const[q,skin]of this.edges(Q,a)){const e=sub(q,lens.E),f=dot(e,lens.F);if(f>.03)over=max(over,(-a.side*dot(e,lens.R)-max(.05,f*c_.room-skin))*sst(-.45,-.02,dot(e,cross(lens.R,lens.F))+f*lens.high)*sst(.03,.26,f))}if(over<.001)break;by+=over*mine;aside(over*mine)}/* and it lets go of that little by little (stance.js, watch) */const held=c_.past[i]*sst(0,.1,k);if(held>by+.001){aside(held-by);by=held}c_.past[i]=by}
    // the hand lies as it was posed, but turns on the road after the forearm before the wrist has to bend sideways any farther than it can
    const f=sub(xf(h,a.W),xf(Q[a.up],a.E)),al=rotv(r,a.along),fl=Math.hypot(f[0],f[1])/len(f),up=rotv(r,a.palm)[2]>0?1:-1,b=-up*a.side*atan2(f[0]*al[1]-f[1]*al[0],f[0]*al[0]+f[1]*al[1]),over=b>.45?b-.45:b<-.30?b+.30:0;
    if(over){r=qm(spin(UPW,up*a.side*clamp(over,-.75,.75)*sst(.05,.25,fl)*k),r);go()}}
}
const between=(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-t:t,q=[a[0]*(1-t)+b[0]*s,a[1]*(1-t)+b[1]*s,a[2]*(1-t)+b[2]*s,a[3]*(1-t)+b[3]*s],l=1/Math.hypot(q[0],q[1],q[2],q[3]);return[q[0]*l,q[1]*l,q[2]*l,q[3]*l]};
