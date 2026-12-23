// What a rider does in the air: which tricks there are, how far each of them has got, and how he comes down. Knows nothing of the road or of the picture.
import {clamp,mix,sst} from './world.js';
const {min,max,PI,round}=Math;
// key: which arrow, alt: with the slide key held. pts: what it is worth, a grab pays by the second as well (more)
// grab: a hand on the edge of the board. arm: 1 the right one, on the edge under his toes, 0 the left one, on the edge under his heels
// board: it leaves his feet and turns under them, yaw and roll in whole turns. body: all of him turns with the board, about an axis (right, ahead, up). fold: how small he makes himself for it
// secs: how long one turn takes when there is time for it. the number of a trick goes over the net to friends (net.js), so a new one is only ever added at the end
export const TRICKS=[null,
  {name:'Indy grab',key:'up',kind:'grab',arm:1,pts:150,more:260},
  {name:'Method grab',key:'up',alt:1,kind:'grab',arm:0,pts:180,more:300},
  {name:'360 shove-it',key:'left',kind:'board',yaw:-1,roll:0,secs:.62,pts:300},
  {name:'Kickflip',key:'left',alt:1,kind:'board',yaw:0,roll:-1,secs:.56,pts:400},
  {name:'360 spin',key:'right',kind:'body',axis:[0,0,-1],fold:.35,secs:.84,pts:350},
  {name:'Cork 360',key:'right',alt:1,kind:'body',axis:[.36,-.52,-.78],fold:.7,secs:.98,pts:550},
  {name:'Backflip',key:'down',kind:'body',axis:[1,0,0],fold:1,secs:.94,pts:600},
  {name:'Front flip',key:'down',alt:1,kind:'body',axis:[-1,0,0],fold:1,secs:.98,pts:700}];
TRICKS.forEach((q,i)=>{if(q)q.id=i});
export const trickOf=(key,alt)=>TRICKS.find(q=>q&&q.key===key&&!q.alt===!alt).id;
const HURRY=1.4,LATE=.57,DARE=.40;   // HURRY: how much quicker than usual he turns when time is short. LATE: with less than this share of a turn's time left he doesn't begin it any more, so that a key pressed for the bend after the landing never throws him off. DARE: the same for a flip, which can go wrong
const REACH=.20,LET=.24;     // how long a hand takes to the board, and back
const BAD=62/360,ROUGH=22/360;   // that much of a turn missing when he comes down is a fall, and that much a landing that only just holds
// how fast he or the board turns after a share p of the time, against its fastest. the board stands still under his feet until they have thrown it, then turns by itself at one speed, as whatever flies does, until they stop it.
// a body begins with what the shoulders gave it, turns faster once it is small, and slower again when it opens for the landing
const pace=(q,p,n)=>q.kind==='board'?sst(.085,.14,p)*(1-sst(n-.17,n-.09,p)):(.36+.64*sst(0,.24,p))*(1-.68*sst(n-.20,n,p));
const rest=(q,p,n)=>{let a=0;const m=18,h=(n-p)/m;for(let i=0;i<m;i++)a+=pace(q,p+(i+.5)*h,n)*h;return a};
export class Jump{
  // T: how many seconds it will last. big: off a ramp
  constructor(T,big=true){this.t=0;this.T=T;this.big=big;this.turn=null;this.grab=null;this.done=[];this.top=0;this.cars=0}
  // a key goes down. left: how many seconds are left. says whether anything came of it
  press(id,left){const q=TRICKS[id];if(!q)return false;const n=this.turn;
    if(q.kind==='grab'){if(this.grab||left<REACH+LET+.1||n&&n.q.kind==='board')return false;this.grab={q,t:0,w:0,held:true,on:0};return true}
    if(left<q.secs*(q.key==='down'?DARE:LATE))return false;
    // another turn on top of the one he is in: whoever asks for it knows what they do, so it may well be one too many
    if(n){if(n.q!==q||n.p/n.n<.3||left<(n.n+1-n.p)*q.secs/HURRY*(q.key==='down'?.72:1.15))return false;n.n++;n.rate=clamp((n.n-n.p)*q.secs/max(.05,left-.07),1,HURRY);return true}
    if(q.kind==='board'&&this.grab)this.grab.held=false;
    this.turn={q,p:0,a:0,n:1,rate:clamp(q.secs/max(.05,left-.07),1,HURRY)};return true}
  step(dt,left,hold){this.t+=dt;const n=this.turn,g=this.grab;
    // a: whole turns so far. another turn asked for on the way only makes it turn faster from there
    if(n){const d=dt*n.rate/n.q.secs,l=rest(n.q,n.p,n.n);n.a=l>1e-3?min(n.n,n.a+(n.n-n.a)*min(1,pace(n.q,n.p+d/2,n.n)*d/l)):n.n;n.p+=d;if(n.q.kind==='board'&&!n.met&&n.p>n.n-.12)n.met=this.met=true;if(n.p>=n.n){this.done.push([n.q,n.n]);this.turn=null}}
    // he lets go of the board by himself when the ground comes near
    if(g){g.t+=dt;if(!hold&&g.t>.25||left<LET+.06)g.held=false;g.w=clamp(g.w+(g.held?dt/REACH:-dt/LET),0,1);if(g.w>.9)g.on+=dt;if(!g.held&&g.w<=0){if(g.on>.03)this.done.push([g.q,g.on]);this.grab=null}}}
  // which trick is on, for friends to see
  get id(){return this.turn?.q.id||this.grab?.held&&this.grab.q.id||0}
  // whole turns so far, and the part of the one he is in
  get round(){return this.turn?.a||0}
  // how the whole of him is turned: axis and angle
  get body(){const n=this.turn;return n?.q.kind==='body'?{axis:n.q.axis,a:this.round*2*PI}:null}
  // how the board is turned under him. w: how far it has left his feet
  get board(){const n=this.turn;if(n?.q.kind!=='board')return null;return{yaw:n.q.yaw*n.a*2*PI,roll:n.q.roll*n.a*2*PI,w:sst(.08,.18,n.p)*(1-sst(n.n-.15,n.n-.07,n.p))}}
  // how small he makes himself: first the throw, then the knees come up, and he opens in time
  get fold(){const n=this.turn;return n?.q.kind==='body'?n.q.fold*sst(.05,.28,n.p)*(1-sst(n.n-.30,n.n-.05,n.p)):0}
  // he is down. how: 0 clean, 1 it only just held, 2 a fall. names: what he did. pts: what it pays
  land(){const n=this.turn,g=this.grab;let how=0;if(n){const miss=n.n-this.round;how=miss>BAD?2:miss>ROUGH?1:0;if(how<2)this.done.push([n.q,n.n])}if(g&&g.on>.03){if(g.w>.6)how=max(how,1);this.done.push([g.q,g.on])}
    const l=this.done,names=l.map(([q,k])=>q.kind==='grab'?q.name:k===1?q.name:q.name==='360 spin'?`${360*k} spin`:q.name==='360 shove-it'?`${360*k} shove-it`:['','','Double ','Triple '][min(3,k)]+q.name.toLowerCase());
    let pts=l.reduce((a,[q,k])=>a+(q.kind==='grab'?q.pts+q.more*k:q.pts*(k===1?1:k*1.3)),0)*(1+.25*(l.length-1)*(l.length>1));if(this.big)pts+=100*this.t;if(this.cars){names.push(this.cars>1?'Over two cars':'Over the car');pts+=600*this.cars}if(how===1)pts*=.5;
    return{how,names,pts:l.length||this.big?round(pts/10)*10:0,t:this.t,top:this.top}}
}
// what somebody who isn't steered by hand shows in the air: Nico, and the rider behind the menu. inp: his keys (game.js)
const SHOW=[[1],[5],[7],[2],[3],[1,3],[4],[7],[6],[8]];
export const perform=(r,inp)=>{const A=r.air;if(!A?.big||r.done)return inp;if(!A.plan)A.plan=[...SHOW[(r.jumps*7+(r.salt||0)+(r.alone?3:0))%SHOW.length]];if(A.t>.10&&A.plan.length&&!A.turn&&!A.grab){const id=A.plan.shift();if((A.left||0)>(TRICKS[id].secs||.7)*.85)inp.trick=id}inp.hold=A.t<A.T*.62;return inp};
