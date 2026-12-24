// What a rider does in the air: which tricks there are, how far each of them has got, and how he comes down. Knows nothing of the road or of the picture.
import {clamp,mix,sst} from './world.js';
const {min,max,PI,round}=Math;
// key: which arrow, alt: 1 with the slide key held, 2 with the Flow key held, none: only from another grab (then). pts: what it is worth, a grab pays by the second as well (more)
// grab: a hand on the board. arm: 1 the right one, 0 the left one, in front. at: where it takes hold, seen from the middle of the board: [the edge under his toes 1 or under his heels -1, how far ahead], or 0 and the nose or the tail. then: the grab he goes over to when the key is pressed again
// board: it leaves his feet and turns under them, yaw and roll in whole turns, late: by how much of a turn the roll begins after the yaw. body: all of him turns with the board, about one axis (right, ahead, up) that stays where it is. fold: how small he makes himself for it
// secs: how long one turn takes when there is no hurry and no time to spare. sleeve: other names when he turns more than once. the number of a trick goes over the net to friends (net.js) in four bits, so there are at most 15
export const TRICKS=[null,
  {name:'Indy grab',key:'up',kind:'grab',arm:1,at:[1,-.03],then:15,pts:150,more:260},
  {name:'Method grab',key:'up',alt:1,kind:'grab',arm:0,at:[-1,.10],then:13,pts:180,more:300},
  {name:'360 shove-it',key:'left',kind:'board',yaw:-1,roll:0,secs:.62,pts:300},
  {name:'Kickflip',key:'left',alt:1,kind:'board',yaw:0,roll:-1,secs:.56,pts:400},
  {name:'Backside 360',key:'right',kind:'body',axis:[0,0,-1],fold:.45,secs:.92,pts:350},
  {name:'Cork 360',key:'right',alt:1,kind:'body',axis:[.36,-.52,-.78],fold:.8,secs:1.0,pts:550},
  {name:'Backflip',key:'down',kind:'body',axis:[1,0,0],fold:.9,secs:.98,pts:600},
  {name:'Front flip',key:'down',alt:1,kind:'body',axis:[-1,0,0],fold:1,secs:1.0,pts:700},
  {name:'Stalefish',key:'up',alt:2,kind:'grab',arm:1,at:[-1,-.05],then:14,pts:220,more:340},
  {name:'360 flip',key:'left',alt:2,kind:'board',yaw:-1,roll:-1,late:.12,secs:.66,pts:650},
  {name:'Frontside 360',key:'right',alt:2,kind:'body',axis:[0,0,1],fold:.45,secs:.92,pts:380},
  {name:'Rodeo',key:'down',alt:2,kind:'body',axis:[.80,.12,.58],fold:.85,secs:1.05,pts:750},
  {name:'Airwalk',kind:'grab',arm:0,at:[0,1],early:.16,pts:350,more:480},
  {name:'Tailgrab',kind:'grab',arm:1,at:[0,-1],pts:240,more:320},
  {name:'Nosegrab',kind:'grab',arm:0,at:[0,1],pts:220,more:320}];
TRICKS.forEach((q,i)=>{if(q)q.id=i});
export const trickOf=(key,alt)=>TRICKS.find(q=>q&&q.key===key&&(q.alt||0)===+(alt||0)).id;
const HURRY=1.4,EASY=.58,LATE=.60,WHOLE=.76,DARE=.40;   // HURRY: how much quicker than usual he turns when time is short, EASY: how much slower when there is plenty of it: nobody is through with a flip half way and then waits for the ground. LATE: with less than this share of a turn's time left he doesn't begin it any more, so that a key pressed for the bend after the landing never throws him off. WHOLE: the same when all of him has to come round. DARE: the same for a flip, which can go wrong
const RUSH=2.6,HEARD=.25;   // a friend, whose tricks are heard of a moment late (loose): RUSH: how much quicker than usual he may turn to be through with it in time all the same, HEARD: how late that can be, seconds
const REACH=.30,LET=.26,SWAP=.17;     // how long a hand takes to the board, and back, and back when it only goes to another place on it
// so many seconds before the ground the hand has to be off the board again, and for so long at least there has to be time before that for a grab to be one
const off=(q,T)=>max(LET+.10+(q.early||0),.21*min(2,T)),TIME=REACH+.10;
const BAD=62/360,ROUGH=22/360;   // that much of a turn missing when he comes down is a fall, and that much a landing that only just holds
const FIT=.17;   // so many seconds before the ground a turn of the whole body is meant to be over: the legs still have to reach for it
// how small he is after a share p of the time: the throw with a long body first, then the knees come up, and over the last third he opens
const size=(p,n)=>sst(.07,.32,p)*(1-sst(n-.40,n-.09,p));
// how fast he or the board turns after a share p of the time, against its fastest. the board stands still under his feet until they have thrown it, then turns by itself at one speed, as whatever flies does, until they stop it.
// a body has what it got from the ramp and no more: long it turns slowly, small it turns fast, by as much as its weight comes closer to the middle
const pace=(q,p,n)=>q.kind==='board'?sst(.085,.14,p)*(1-sst(n-.17,n-.09,p)):(.35+.65*sst(0,.09,p))/(1.75-(.45+.55*q.fold)*size(p,n))*(1-.72*sst(n-.13,n,p));
const rest=(q,p,n)=>{let a=0;const m=18,h=(n-p)/m;for(let i=0;i<m;i++)a+=pace(q,p+(i+.5)*h,n)*h;return a};
export class Jump{
  // T: how many seconds it will last. big: off a ramp. seed: nobody does the same jump twice
  constructor(T,big=true,seed=0){this.t=0;this.T=T;this.big=big;this.turn=null;this.grab=null;this.next=0;this.done=[];this.both=new Set();this.top=0;this.cars=0;this.seed=seed;this.small=0;this.both_=0;this.held_=0;this.loose=false}
  get fast(){return this.loose?RUSH:HURRY}
  // what is still to come when what he is doing now is over, in seconds
  get busy(){const n=this.turn;return n?(n.n-n.p)*n.q.secs/max(1,n.rate):this.grab?LET:0}
  begin(q,left){this.turn={q,p:0,a:0,n:1,rate:clamp(q.secs/max(.05,left-FIT),q.kind==='board'?1:EASY,this.fast)}}
  // a key goes down. left: how many seconds are left. says whether anything came of it
  press(id,left){const q=TRICKS[id];if(!q)return false;if(this.loose)left+=HEARD;const n=this.turn,g=this.grab;
    if(q.kind==='grab'){
      if(g){const to=q===g.q||!g.held?q===g.q?q.then:id:id;if(!to||to===g.q.id||g.on<.08||left<SWAP+TIME+off(TRICKS[to],this.T))return false;g.held=false;g.to=to;return true}
      // the board has to be under his feet before he can take hold of it: the hand waits for that
      if(n?.q.kind==='board'){if(left-this.busy<TIME+off(q,this.T))return false;this.next=id;return true}
      if(left<TIME+off(q,this.T))return false;this.take(q);return true}
    // another turn on top of the one he is in: whoever asks for it knows what they do, so it may well be one too many
    if(n&&n.q===q){if(n.p/n.n<.12||left<(n.n+1-n.p)*q.secs/this.fast*(q.key==='down'?.72:1.15))return false;n.n++;this.next=0;return true}
    // another trick after this one, or once the hand is off the board
    if(n||g&&q.kind==='board'){if(left-this.busy<q.secs*.8)return false;if(g)g.held=false;this.next=id;return true}
    if(left<q.secs*(q.key==='down'?DARE:q.kind==='body'?WHOLE:LATE))return false;
    this.begin(q,left);return true}
  take(q){this.grab={q,t:0,w:0,held:true,on:0}}
  step(dt,left,hold){this.t+=dt;const n=this.turn,g=this.grab;
    // he gets small and opens again no faster than legs move, whatever is asked for on the way, and so does the hand that goes to the shin
    {const f=n?.q.kind==='body'?n.q.fold*size(n.p,n.n):0;this.small+=clamp(f-this.small,-dt/.24,dt/.24);const b=n?.q.kind==='body'&&!g?sst(.3,.75,this.small)*(n.n>1?1:n.q.id===8?.85:0):0;this.both_+=clamp(b-this.both_,-dt/.26,dt/.26);const h=n?.q.fold>.6&&!g?sst(.22,.62,this.small):0;this.firm=h>0&&n.p<n.n-.40;this.held_+=clamp(h-this.held_,-dt/.26,dt/.28)}
    // a: whole turns so far. another turn asked for on the way only makes it turn faster from there
    if(n){if(n.q.kind==='body'){const to=clamp((n.n-n.p)*n.q.secs/max(.05,left-(this.next?TRICKS[this.next].secs||.6:0)-FIT),this.next?this.loose?RUSH:1:EASY,this.fast);n.rate+=(to-n.rate)*min(1,dt*9)}else if(n.n>1)n.rate=max(n.rate,clamp((n.n-n.p)*n.q.secs/max(.05,left-.07),1,this.fast));
      const d=dt*n.rate/n.q.secs,l=rest(n.q,n.p,n.n);n.a=l>1e-3?min(n.n,n.a+(n.n-n.a)*min(1,pace(n.q,n.p+d/2,n.n)*d/l)):n.n;n.p+=d;if(n.q.kind==='board'&&!n.met&&n.p>n.n-.12)n.met=this.met=true;if(n.p>=n.n){this.done.push([n.q,n.n]);this.turn=null}}
    // he lets go of the board by himself when the ground comes near, and earlier in a long jump: after three quarters of it
    if(g){g.t+=dt;if(!hold&&g.t>REACH+.09||left<off(g.q,this.T))g.held=false;g.w=clamp(g.w+(g.held?dt/REACH:-dt/(g.to?SWAP:LET)),0,1);if(g.w>.9)g.on+=dt;if(g.on>.03&&n?.q.kind==='body')this.both.add(n.q).add(g.q);if(!g.held&&g.w<=0){if(g.on>.03)this.done.push([g.q,g.on]);this.grab=null;if(g.to&&left>TIME+off(TRICKS[g.to],this.T)-.03)this.take(TRICKS[g.to])}}
    if(this.next&&!this.turn&&!this.grab){const q=TRICKS[this.next];this.next=0;if(this.loose)left+=HEARD;if(q.kind==='grab'){if(left>TIME+off(q,this.T)-.03)this.take(q)}else if(left>q.secs*(q.key==='down'?.72:q.kind==='body'?WHOLE:LATE))this.begin(q,left)}}
  // a friend is heard to do something else already: he gets through with what is still to be seen of the last one, and goes on
  follow(id){this.next=id}
  // which trick is on, for friends to see, and which grab is on at the same time
  get id(){return this.turn?.q.id||this.grip}
  get grip(){return this.grab?.held&&this.grab.q.id||0}
  // whole turns so far, and the part of the one he is in
  get round(){return this.turn?.a||0}
  // how the whole of him is turned: axis and angle
  get body(){const n=this.turn;return n?.q.kind==='body'?{axis:n.q.axis,a:this.round*2*PI}:null}
  // how the board is turned under him. w: how far it has left his feet
  get board(){const n=this.turn;if(n?.q.kind!=='board')return null;const k=n.q.late||0,x=n.a%1,whole=n.a-x;return{yaw:n.q.yaw*n.a*2*PI,roll:n.q.roll*(whole+clamp((x-k)/(1-k),0,1))*2*PI,w:sst(.08,.18,n.p)*(1-sst(n.n-.15,n.n-.07,n.p))}}
  // how small he makes himself
  get fold(){return this.small}
  // where a hand holds the board and how firmly, and whether it means to stay there (firm). nothing ties his feet to it, so whoever turns over holds it even if no grab was asked for: with the right hand, as for an indy
  get hold(){const g=this.grab,w=g?sst(0,1,g.w):0;return w>0?{arm:g.q.arm,at:g.q.at,w,firm:g.held}:this.also}
  // the same for the hand that lets go while the other one takes over
  get also(){return this.held_>0?{arm:1,at:TRICKS[1].at,w:sst(0,1,this.held_),firm:this.firm}:null}
  // whether the other hand goes to a shin as well: over forwards, and when it has to be quick
  get ball(){return sst(0,1,this.both_)}
  // he is down. how: 0 clean, 1 it only just held, 2 a fall. names: what he did. pts: what it pays
  land(){const n=this.turn,g=this.grab;let how=0;if(n){const miss=n.n-this.round;how=miss>BAD?2:miss>ROUGH?1:0;if(how<2)this.done.push([n.q,n.n])}if(g&&g.on>.03){if(g.w>.6)how=max(how,1);this.done.push([g.q,g.on])}
    // a grab held through a turn makes one trick of the two: a method backflip
    const l=this.done,turned=([q,k])=>k===1?q.name:/360/.test(q.name)?q.name.replace('360',360*k):['','','Double ','Triple '][min(3,k)]+q.name.toLowerCase(),short=q=>q.name.replace(/ grab$/,''),names=[],B=this.both;let mixed=0;
    const with_=l.filter(([q])=>q.kind==='grab'&&B.has(q)),body=l.find(([q])=>q.kind==='body'&&B.has(q));for(const e of l){const[q]=e;if(body&&with_.includes(e))continue;if(e===body){mixed=1;names.push(`${turned(e)} ${with_.map(([q])=>short(q).toLowerCase()).join(' to ')}`)}else names.push(q.kind==='grab'?q.name:turned(e))}
    // different tricks in one jump are worth more together than one by one
    const kinds=new Set(l.map(([q])=>q)).size;let pts=l.reduce((a,[q,k])=>a+(q.kind==='grab'?q.pts+q.more*k:q.pts*(k===1?1:k*1.3)),0)*(1+.25*max(0,kinds-1)+.15*mixed);if(this.big)pts+=100*this.t;if(this.cars){names.push(this.cars>1?'Over two cars':'Over the car');pts+=600*this.cars}if(how===1)pts*=.5;
    return{how,names,pts:l.length||this.big?round(pts/10)*10:0,t:this.t,top:this.top}}
}
// what somebody who isn't steered by hand shows in the air: Nico, and the rider behind the menu. inp: his keys (game.js). tricks in one bracket belong together
const SHOW=[[1],[5],[7],[2],[10],[[7,1]],[9],[4,1],[12],[[5,2]],[8],[3],[13],[[6,9]],[11,1],[4],[15]];
export const perform=(r,inp)=>{const A=r.air;if(!A?.big||r.done)return inp;if(!A.plan){A.plan=SHOW[(r.jumps*7+(r.salt||0)+(r.alone?3:0))%SHOW.length].flat().map(id=>id===13?2:id===15?1:id);A.more=A.plan.length===1&&(r.jumps+(r.salt||0))%2}
  const id=A.plan[0];if(A.t>.10&&id){const q=TRICKS[id],n=A.turn,mixes=q.kind==='grab'&&n?.q.kind==='body';if(!n&&!A.grab||mixes&&n.p>.12){A.plan.shift();if((A.left||0)>(q.secs||.7)*.85)inp.trick=id}}
  // on a long jump the hand goes over to another place on the board
  if(A.more&&A.grab?.on>.28&&A.grab.q.then&&A.left>1){A.more=0;inp.trick=A.grab.q.id}
  inp.hold=(A.left||0)>.5;return inp};
