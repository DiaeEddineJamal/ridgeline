// Flow: riding well makes fast. Carving from side to side in a rhythm, letting a slide go when the board points down the road again, landing a trick clean, passing close and riding in somebody's slipstream all fill it, the edge of the road and falls empty it. Spent (Shift or E, on a phone by itself when it is full), he folds up tighter and shoots ahead for some seconds.
// Only for whoever plays: the others ride by their own plan. all of it follows from the ride, so nothing here is drawn or random
const {abs,min,max,sign}=Math,sst=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
import {extra,RUN} from './world.js';
const RHYTHM=[.45,1.9],BURN=.27,PUSH=2.6,DRAFT=[2,17],CHAINED=.3;
export class Flow{
  constructor(){Object.assign(this,{x:0,on:0,side:0,at:-9,peak:0,beat:0,held:0,deep:0,draft:0,told:-9,score:0})}
  add(g,v,word){this.x=min(1,this.x+v);if(word&&g.time-this.told>2.2){this.told=g.time;g.events.push(['flow',word])}}
  // gives back how much harder he is pulled along, in m/s2
  step(dt,g,want,auto){if(g.done){this.on=0;this.draft=0;return 0}const v=g.v,t=g.time,d=g.slideW;
    // carving: each time the board goes over to the other side, after neither too short nor too long a turn, and well leaned
    const l=g.lean*(1-d);if(abs(l)>abs(this.peak)&&sign(l)===sign(this.peak||l))this.peak=l;if(abs(l)>.10&&sign(l)!==this.side){const gap=t-this.at;if(this.side&&gap>RHYTHM[0]&&gap<RHYTHM[1]&&abs(this.peak)>.17){this.beat++;const k=sst(.17,.40,abs(this.peak));this.add(g,.035+.045*k+.01*min(4,this.beat),this.beat===3?'Rhythm':0);g.v+=.10+.22*k}else this.beat=0;this.side=sign(l);this.at=t;this.peak=l}
    // a slide that was worth it, and out of it straight down the road
    if(d>.6){this.held+=dt;this.deep=max(this.deep,v*v*abs(g.path.at(g.s).k))}else if(d<.12&&this.held){if(this.held>.45&&abs(g.slip)<.085&&this.deep>4){this.add(g,.10+.10*min(1,this.held/1.4),'Clean exit');g.v+=.5}this.held=this.deep=0}
    // the still air behind somebody who rides or drives the same way
    let q=0;const near=(s,u,w)=>{const a=s-g.s;if(a>DRAFT[0]&&a<DRAFT[1])q=max(q,w*(1-sst(.6,1.5,abs(u-g.u)))*(1-sst(8,DRAFT[1],a))*sst(9,17,v))};if(g.mate&&!g.mate.gone)near(g.mate.r.s,g.mate.r.u,1);if(g.foe&&!g.foe.crash)near(g.foe.s,g.foe.u,1);for(const f of g.party?.friends||[])if(f.r)near(f.r.s,f.r.u,1);for(const c of g.traffic.list)if(!c.parked&&c.dir>0&&c.v>6)near(c.s-2.2,c.u,1.25);
    this.draft+=(q-this.draft)*min(1,dt*4);if(this.draft>.35){this.x=min(1,this.x+.055*dt*this.draft);if(q>.6&&t-(this.drafted??-9)>14){this.drafted=t;this.add(g,.02,'Slipstream')}}
    // the white line costs some of it
    if(abs(g.u)>3.72+extra(g.s))this.x=max(0,this.x-.35*dt);this.x=max(0,this.x-(this.on>.05?0:.006)*dt);
    if(auto&&this.x>=1&&g.tuck>.6)this.auto=true;if(this.auto&&(this.x<=.02||d>.3))this.auto=false;const go=(want||this.auto)&&this.x>0&&d<.3&&(this.on>.05||this.x>.12);
    if(go){if(this.on<.05)g.events.push(['flow','go']);this.x=max(0,this.x-BURN*dt)}this.on+=((go?1:0)-this.on)*min(1,dt*(go?6:2.5));
    // on the mountain it pushes harder the longer the chain he has going: gates in a row, close passes and tricks, each within some seconds of the one before
    return this.on*PUSH*(RUN.GATES?1+CHAINED*(min(3,g.chain||1)-1):1)*sst(4,14,v)*(1-.45*sst(33,46,v))+this.draft*.95}
  // a car or the rival passed close by, or a flight of stones
  close(g,k){this.add(g,.06+.12*k)}
  view(){return{x:this.x,on:this.on,draft:this.draft}}}
