// A race against friends. Each of them rides on their own computer; what is seen of them here is a rider who is given the same keys a moment later and is drawn gently to where they say they are.
import {Ride,START} from './game.js';
import {RHW,clamp,sst} from './world.js';
import {pack} from './net.js';
const {abs,min,max,exp}=Math;
export const PUSH=6,EVERY=1/15;   // PUSH: the speed everybody sets off with, m/s. EVERY: how often one says where one is, in seconds
const QUIET=4;   // seconds without news after which a friend is no longer drawn: their line is down
const GRID=[.35,-1.05,1.75,-2.4];   // where on the road the first to the fourth stand
class Friend{
  constructor(g,at,p,u){Object.assign(this,{g,at,id:p.id,name:p.name,who:p.who,wear:p.wear,q:null,time:0,gone:false,ds:0,du:0});const r=this.r=new Ride(g.path,true);r.who=p.who;r.party={friends:[]};r.traffic={list:[],step(){},clear(){}};r.camera=()=>{};r.tumble=()=>{r.u=clamp(r.u,-RHW-.15,RHW+.15);r.vu*=.3};this.base=60*at;r.reset(START[0]+.01,0,u);r.stand()}
  get gap(){return this.r.s-this.g.s}
  get seen(){const d=this.gap;return!this.gone&&!(this.still>QUIET)&&d>-6&&d<140}
  // t: second of the race
  step(dt,t){const r=this.r,q=this.q;if(t<=0||!q){r.wait(dt);return}this.still=t-q.t;if(r.v<1)r.v=PUSH;
    if(q.down){if(!r.crash){Object.assign(r,{s:q.s,u:q.u,v:q.v,vu:q.vu});Ride.prototype.tumble.call(r)}r.step(dt,q);r.events.length=0;return}
    if(r.crash||abs(q.s-r.s)>45){this.base+=r.time+1;const d=r.done;r.reset(max(q.s,START[0]+.01),q.v,q.u);r.stand();r.vu=q.vu;r.done=d;this.ds=this.du=0}
    // where they are by now, if they went on as they last said
    const old=clamp(t-q.t,0,.7),s=q.s+q.v*old,u=clamp(q.u+q.vu*min(old,.25),-RHW-.15,RHW+.15);r.v+=(q.v-r.v)*(1-exp(-dt*7));r.vu+=(q.vu-r.vu)*(1-exp(-dt*5));r.step(dt,q);r.events.length=0;
    // the rest of the way there on a soft spring: news that comes late or in a bunch moves them over without a jolt
    const pull=(k,e,w)=>{const c=this[k]=clamp(this[k]+(w*w*e-2*w*this[k])*dt,-9,9);return c*dt};r.s+=pull('ds',s+q.v*dt-r.s,3.6);r.u+=pull('du',u+q.vu*dt-r.u,6)}
  view(){const r=this.r,f=r.fall;return{at:this.at,who:this.who,wear:this.wear,t:this.base+r.time,r:r.root(),cur:f?f.cur:r.moves.cursors(),life:f?f.life:r.life(),lean:f?f.lean:r.feel.bank.x,fall:f,v:r.v,s:r.s,grit:f?0:sst(2.45,2.95,r.u)*r.slideW,depth:r.slideW,side:r.moves.clip?-1:1}}
}
export class Room{
  // d: what the server said for the start, see worker.js
  constructor(net,g,d){this.net=net;this.g=g;this.d=d;this.at=d.at;this.sent=0;this.friends=[];const me=net.state.you,l=net.state.list.filter(p=>d.grid.includes(p.id));this.grid=GRID[d.grid.indexOf(me)]??0;
    l.filter(p=>p.id!==me).forEach((p,i)=>this.friends.push(new Friend(g,i+1,p,GRID[d.grid.indexOf(p.id)]??0)))}
  get t(){return(this.net.now-this.at)/1000}
  // who is in the room has changed, or somebody has come down
  news(l){for(const f of this.friends){const p=l.find(p=>p.id===f.id);f.gone=!p||!p.in&&!f.time;if(p?.time)f.time=p.time}}
  place(id,q){const f=this.friends.find(f=>f.id===id);if(f&&(!f.q||q.t>=f.q.t))f.q=q}
  step(dt,t){const g=this.g;for(const f of this.friends){f.step(dt,t);
      // shoulder to shoulder: each computer pushes its own rider aside, and it is felt
      const e=f.gap,x=f.r.u-g.u;if(t>0&&!f.gone&&!g.crash&&!g.done&&!f.r.crash&&abs(e)<1.15&&abs(x)<.62){const o=x<0?-1:1,k=.62-abs(x);g.vu-=o*k*30*dt;g.hit=max(g.hit||0,.22)}}}
  send(a,now){if(now-this.sent<EVERY)return;this.sent=now;this.net.say(pack(this.g,a))}
  // which place the player is in right now
  get rank(){const g=this.g,mine=g.done?.t;return 1+this.friends.filter(f=>!f.gone&&(mine?f.time&&f.time<mine:f.time||f.r.s>g.s)).length}
  get of(){return 1+this.friends.filter(f=>!f.gone).length}
}
