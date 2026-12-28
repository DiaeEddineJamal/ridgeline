// A race against friends. Each of them rides on their own computer; what is seen of them here is a rider who is given the same keys a moment later and is drawn gently to where they say they are.
import {Ride,START} from './game.js';
import {winged} from './wing.js';
import {over} from './glide.js';
import {RHW,RUN,extra,clamp,sst} from './world.js';
import {pack,packBump} from './net.js';
import {touch,thrown} from './contact.js';
import {FALL} from './ramps.js';
import {TRICKS} from './tricks.js';
const {abs,min,max,exp}=Math;
export const PUSH=6,EVERY=1/15;   // PUSH: the speed everybody sets off with, m/s. EVERY: how often one says where one is, in seconds
const QUIET=4;   // seconds without news after which a friend is no longer drawn: their line is down
// SAME: two reports of a touch within so many seconds are about the same one. FELL: for so long somebody who was thrown by it here is believed to be down before they say so themselves
const SAME=1.3,FELL=1;
// where on the road the first to the last stand: up to four as ever, so that versions from before there were six see them where they are, and six a little closer together
export const GRID=[.35,-1.05,1.75,-2.4],GRID6=[.35,-.66,1.36,-1.67,2.37,-2.68];
// how long each round took, from the seconds at which the line was crossed, and the quickest of them
export const splits=l=>(l||[]).map((t,i)=>t-(i?l[i-1]:0)),best=l=>l?.length?min(...splits(l)):0;
// how much farther out than on a road one can be: the snow, and the deep snow beside it
const out=s=>RUN.GATE&&s>RUN.GATE?extra(s)+3.6:0;
class Friend{
  constructor(g,at,p,u){Object.assign(this,{g,at,id:p.id,name:p.name,who:p.who,wear:p.wear,full:p.v>=4,q:null,time:0,best:0,gone:false,lost:false,ds:0,du:0});const r=this.r=new Ride(g.path,true);r.who=p.who;r.party={friends:[]};r.told=true;r.rounds=g.rounds;r.traffic={list:[],step(){},clear(){}};r.ramps=g.ramps;r.camera=()=>{};r.tumble=()=>{const e=RHW+.15+out(r.s);r.u=clamp(r.u,-e,e);r.vu*=.3};r.toss=()=>{};this.touched=-9;this.felled=-9;this.rest=this.idle=this.on=this.had=0;this.base=60*at;this.put(START[0]+.01,0,u)}
  // a new beginning somewhere on the road. the rounds ridden so far stay
  put(s,v,u){const r=this.r,{laps,lines,done}=r;const up=!!r.crash;r.reset(s,v,u);r.stand();if(up)r.safe=1.5;if(lines)Object.assign(r,{laps,lines,done})}
  // the metres they say they have ridden, as a place on the road: the one closest to the player, since on a closed road each place comes again every round (L metres)
  near(q){const r=this.r,e=r.path.ring;if(!e)return q.s;const n=Math.round((q.s-this.g.s)/e.L);if(n!==r.laps){r.s+=(r.laps-n)*e.L;r.laps=n;r.ps=r.s;if(r.crash)this.lost=true}return q.s-n*e.L}
  // the player has come round to the beginning of the road (Ride.wrap). somebody lying in the road just then is not drawn until they are up again
  round(L){const r=this.r;r.s-=L;r.ps-=L;r.laps++;if(r.crash)this.lost=true}
  get gap(){return this.r.s-this.g.s}
  get seen(){const d=this.gap;return!this.gone&&!this.lost&&!(this.still>QUIET)&&d>-6&&d<140}
  // news of them. up: how fast they rise or fall over the ground, out of the last two heights
  hear(q){const a=this.q;if(q.h!==undefined)q.up=a?.h!==undefined&&q.t>a.t+.01&&q.t-a.t<.6?clamp((q.h-a.h)/(q.t-a.t),-60,20):a?.up||0;this.q=q}
  // as high as they are, on a soft spring too. once they are down here they are let down as well
  lift(q,old,dt){const r=this.r;if(!RUN.lay||r.crash||!(r.air||r.wing)||r.s<RUN.GATE||q.h===undefined&&q.air){this.dz=0;return}const to=q.h===undefined?0:max(0,q.h+(q.up||0)*min(old,.3)),e=clamp(to-over(r),-12,12),w=5;this.dz=clamp((this.dz||0)+(w*w*e-2*w*(this.dz||0))*dt,-14,14);r.y+=max(this.dz*dt,.03-over(r))}
  // t: second of the race
  step(dt,t){const r=this.r,q=this.q;if(t<=0||!q){r.wait(dt);return}this.still=t-q.t;if(r.v<1)r.v=PUSH;const at=this.near(q);
    if(q.down){if(!r.crash){Object.assign(r,{s:at,u:q.u,v:q.v,vu:q.vu});Ride.prototype.tumble.call(r)}r.step(dt,q);r.events.length=0;return}
    if(r.crash&&t-this.felled<FELL&&t>=this.felled){r.step(dt,q);r.events.length=0;return}
    if(r.crash||abs(at-r.s)>45){this.base+=r.time+1;this.lost=false;this.put(r.path.ring?at:max(at,START[0]+.01),q.v,q.u);r.vu=q.vu;this.ds=this.du=0}
    // where they are by now, if they went on as they last said
    const old=clamp(t-q.t,0,.7),go=r.edge&&!r.wing?Math.sqrt(max(0,q.v*q.v-q.vu*q.vu)):q.v,s=at+go*old,u=clamp(q.u+q.vu*min(old,.25),-RHW-.15-out(at),RHW+.15+out(at));r.v+=(q.v-r.v)*(1-exp(-dt*7));r.vu+=(q.vu-r.vu)*(1-exp(-dt*5));const air_=winged(r,q);if(!air_)this.fly(q,old,dt);r.step(dt,air_||{...q,trick:this.ask,hold:!!this.grip});r.events.length=0;this.lift(q,old,dt);
    // the rest of the way there on a soft spring: news that comes late or in a bunch moves them over without a jolt
    const pull=(k,e,w)=>{const c=this[k]=clamp(this[k]+(w*w*e-2*w*this[k])*dt,-9,9);return c*dt};r.s+=pull('ds',s+go*dt-r.s,3.6);r.u+=pull('du',u+q.vu*dt-r.u,6)}
  // they go over the same ramps here and leave the ground by themselves. whoever is said to be in the air and came past the ramp here is put where the jump would have them by now. a trick begins when they are first heard to do it, and again if they are still at it when it is over here. a turn and a grab go on side by side. grip: the grab they are holding
  fly(q,old,dt){const r=this.r;this.ask=0;const grab=TRICKS[q.trick]?.kind==='grab',turn=grab?0:q.trick,grip=this.grip=q.air?this.full?q.grip:grab?q.trick:0:0;if(!q.air){this.on=this.had=0;return}
    if(!r.air&&old<.3&&!r.ramps.on(r.s,r.u)){const b=r.ramps.list.find(b=>{const d=r.s-b.s-b.len;return !b.little&&d>0&&d<60});if(b){const t=(r.s-b.s-b.len)/max(8,r.v),vy=min(b.up,r.ramps.slope(b.s+b.len-.05,b.u)*r.v),y=b.h+vy*t-FALL*t*t/2;if(y>.4){r.y=y;r.vy=vy-FALL*t;r.flung=true}}}
    const A=r.air,at=A?.turn?.q.id||0,has=A?.grab?.held&&A.grab.q.id||0;if(!turn)this.on=0;if(!grip)this.had=0;this.rest=at||turn!==this.on?0:this.rest+dt;this.idle=has||grip!==this.had?0:this.idle+dt;if(!A)return;A.loose=true;if(turn&&at&&turn!==at&&A.next!==turn){A.follow(turn);this.on=turn;return}
    if(turn&&!at&&!A.next&&(turn!==this.on||this.rest>.21)){this.ask=turn;this.on=turn}else if(turn&&turn===at&&this.full&&q.turns>A.turn.n)this.ask=turn;if(!this.ask&&grip&&grip!==has&&!A.next&&!(A.grab&&A.grab.to)&&(grip!==this.had||this.idle>.15)){this.ask=grip;this.had=grip}}
  view(){const r=this.r,f=r.fall;return{...(r.canopy?.()?{wing:r.canopy(),down:!r.wing}:{}),at:this.at,who:this.who,wear:this.wear,t:this.base+r.time,r:f?r.root():r.turned(),cur:f?f.cur:r.moves.cursors(),life:f?f.life:r.life(),lean:f?f.lean:r.tilt,fall:f,v:r.v,s:r.s,grit:f?0:sst(2.45,2.95,r.u)*r.slideW,depth:r.slideW,side:r.moves.clip?-1:1,...(r.ski?{ski:true,acc:r.acc||0,slip:r.slip}:{})}}
}
export class Room{
  // d: what the server said for the start, see worker.js
  constructor(net,g,d){this.net=net;this.g=g;this.d=d;this.at=d.at;this.sent=0;this.friends=[];this.trail=new Map();const me=net.state.you,l=net.state.list.filter(p=>d.grid.includes(p.id));const G=d.grid.length>GRID.length?GRID6:GRID;this.grid=G[d.grid.indexOf(me)]??0;
    l.filter(p=>p.id!==me).forEach((p,i)=>this.friends.push(new Friend(g,i+1,p,G[d.grid.indexOf(p.id)]??0)))}
  get t(){return(this.net.now-this.at)/1000}
  // who is in the room has changed, or somebody has come down
  news(l){for(const f of this.friends){const p=l.find(p=>p.id===f.id);f.gone=!p||!p.in&&!f.time;if(p?.time){f.time=p.time;f.best=p.best||0}}}
  place(id,q){const f=this.friends.find(f=>f.id===id);if(f&&(!f.q||q.t>=f.q.t))f.hear(q)}
  step(dt,t){const g=this.g;for(const f of this.friends){f.step(dt,t);
      // shoulder to shoulder (contact.js). each computer moves its own rider, and tells the other one what push they got. who has hardly any news to go by is not touched
      const c=t>0&&!f.gone&&!f.lost&&!(f.still>.6)&&!g.done&&touch(g,f.r,dt,true);if(c){g.felt(c,f.name);if(c.fresh||c.hard){f.touched=t;this.net.say(packBump(f.id,t,c))}if(c.hard){g.tumble(null,thrown(g,c.side,c.ahead));this.fell(f,c.side,c.ahead)}}}
    if(t>0){this.pass(0,g.way,t);for(const f of this.friends)this.pass(f.id,f.r.way,t)}}
  // they go down here as well, at once, not only when they say so
  fell(f,side,ahead){f.felled=this.t;Ride.prototype.tumble.call(f.r,null,thrown(f.r,-side,-ahead));f.r.events.length=0}
  // somebody says that they have touched the player (q.to: whom). if it was seen here too, only a fall is still news: what threw one of them threw both. else the push comes now, a moment late
  bump(id,q){const g=this.g,f=this.friends.find(f=>f.id===id);if(!f||q.to!==this.net.state.you||g.crash||g.done||g.safe>0||abs(this.t-q.t)>2.5)return;const known=abs(q.t-f.touched)<SAME;f.touched=max(f.touched,q.t);
    if(!known){g.vu+=q.side;g.v=max(3,g.v+q.ahead);g.bal.push(q.side,q.ahead);if(!f.r.crash)f.r.bal.push(-q.side,-q.ahead);g.felt({dv:Math.hypot(q.side,q.ahead),fresh:true},f.name)}
    if(q.hard){g.tumble(null,thrown(g,q.side,q.ahead));if(!f.r.crash)this.fell(f,q.side,q.ahead)}}
  send(a,now){if(now-this.sent<EVERY)return;this.sent=now;this.net.say(pack(this.g,a))}
  // at which second each of them came past every 10 m of the race, to tell how far apart they are
  pass(id,d,t){let l=this.trail.get(id);if(!l)this.trail.set(id,l={d,t,at:[]});if(d<=l.d)return;for(let i=Math.ceil(l.d/10);i*10<=d;i++)l.at[i]=l.t+(t-l.t)*(i*10-l.d)/(d-l.d);l.d=d;l.t=t}
  when(id,d){const l=this.trail.get(id)?.at,i=Math.floor(d/10),a=l?.[i],b=l?.[i+1];return a===undefined?undefined:b===undefined?a:a+(b-a)*(d/10-i)}
  get rounds(){return this.g.rounds}
  // everybody in the order they are in: by their times who has come in, then by how far they have come. gap: seconds behind the first. down: rounds behind the first
  // all: those as well who have left without coming in
  get board(){return this.table()}
  table(all){const g=this.g,L=g.path.ring?.L,l=[{id:0,own:true,name:'',who:g.who,time:g.done?.t||0,best:best(g.lines),way:g.way,round:g.round},...this.friends.filter(f=>all||!f.gone).map(f=>({gone:f.gone,id:f.id,name:f.name,who:f.who,time:f.time,best:f.best,way:f.r.way,round:f.time?g.rounds:f.r.round}))].sort((a,b)=>a.time&&b.time?a.time-b.time:a.time?-1:b.time?1:b.way-a.way),a=l[0];
    l.forEach((q,i)=>{q.at=i+1;const t=this.when(a.id,q.way);q.gap=!i?0:q.time?q.time-a.time:t===undefined?undefined:max(0,this.t-t);q.down=L&&i&&!q.time&&!a.time?max(0,Math.floor((a.way-q.way)/L)):0});return l}
  // which place the player is in right now
  get rank(){return this.board.find(q=>q.own).at}
  get of(){return 1+this.friends.filter(f=>!f.gone).length}
}
// so that his own best run can ride along as one more of them (ghost.js)
export {Friend};
