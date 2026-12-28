// The line to friends: a room on the server (server/worker.js) that passes on what each one says. A room has a code of five letters and takes six riders.
import {wired} from './wing.js';
import {over} from './glide.js';
import {RUN} from './world.js';
// HOST: where the rooms are. ?net=local in the address: on this very computer, to work on them (npm run dev in server/)
const HOST='ridgeline.ridgeline-game.workers.dev',LOCAL=new URLSearchParams(location.search).get('net')==='local'||location.host==='127.0.0.1:8787';
export const BASE=LOCAL?'http://127.0.0.1:8787':HOST&&`https://${HOST}`,online=!!BASE,MOST=6,CODE=5,ROUNDS=10;
// what a friend is sent: it opens the game in the browser, on a phone or a computer, and goes straight into the room
export const invite=code=>(LOCAL?BASE:`https://${HOST}`)+'/'+code;
const WHY={none:'There is no race with this code.',old:'This race was made with another version of the game. Restart the game on both sides to update it, then make a new race.',full:'This race is full. Six can ride together.',mixed:'This race is full. Somebody in it has an older version of the game, and with that only four can ride together. Once everybody has restarted the game, there is room for six.',lost:'The connection was lost.',off:'The race server can\'t be reached. Check your connection and try again.'};
// MAP: the number of the roads as this version has them. it goes up when a road changes its shape, so that nobody races on another road than the rest. versions from before there was one count as 1
const MAP=3;
export const why=k=>WHY[k]||WHY.off,tidy=s=>String(s||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,CODE);
const ask=async(path,o)=>{const stop=new AbortController(),t=setTimeout(()=>stop.abort(),9000);try{const r=await fetch(BASE+path,{...o,signal:stop.signal}),d=await r.json();if(!r.ok)throw new Error(d.error);return d}catch(e){throw new Error(WHY[e.message]?e.message:'off')}finally{clearTimeout(t)}};
export const open=async road=>(await ask(`/new?road=${road}&m=${MAP}&n=${MOST}`,{method:'POST'})).code,about=code=>ask(`/room/${code}?m=${MAP}&n=${MOST}`);
const QUIET=13e3;   // ms without an answer from the server after which the line counts as down
export class Net{
  // on: what to do with news. room(state), go(start), place(id, where), end(why)
  // seat: the number one had in this room before another road was loaded
  constructor(code,on,seat=0){this.seat=seat;this.code=code;this.on=on;this.state=null;this.pings=[];this.shift=0;this.ended=false}
  join(me){return new Promise((yes,no)=>{let in_=false;const w=this.w=new WebSocket(BASE.replace('http','ws')+`/join/${this.code}?m=${MAP}&n=${MOST}${this.seat?'&seat='+this.seat:''}`),fail=k=>{if(this.ended)return;this.close();if(in_)this.on.end(k);else no(new Error(k))},late=setTimeout(()=>fail('off'),9000);w.binaryType='arraybuffer';
    w.onopen=()=>{this.heard=performance.now();this.tell(me);this.ping();this.beat=setInterval(()=>this.ping(),400);setTimeout(()=>{if(!this.ended){clearInterval(this.beat);this.beat=setInterval(()=>this.ping(),4000)}},4000)};
    w.onmessage=e=>{if(typeof e.data!=='string'){const q=read(e.data);if(q?.bump)this.on.bump?.(q.id,q);else if(q)this.on.place(q.id,q);return}const d=JSON.parse(e.data);if(d.k==='pong')this.pong(d);else if(d.k==='no')fail(d.why);else if(d.k==='go')this.on.go(d);else if(d.k==='room'){this.state=d;if(!in_){in_=true;clearTimeout(late);yes(this)}this.on.room(d)}};
    w.onclose=()=>fail(in_?'lost':'off')})}
  say(o){if(this.w?.readyState===1)this.w.send(typeof o==='string'||o instanceof ArrayBuffer?o:JSON.stringify(o))}
  tell(me){this.say({k:'me',v:4,...me})}   // v: 2 knows races of several rounds, 3 follows the room to another road, 4 says which grab goes with a turn
  // the server's clock is everybody's clock. of the last answers the quickest one says best how far this computer's is off
  ping(){if(performance.now()-this.heard>QUIET){this.w.onclose();return}this.say({k:'ping',t:performance.now()})}
  pong({t,now}){const n=this.heard=performance.now(),q=this.pings;q.push([n-t,now+(n-t)/2-n]);if(q.length>12)q.shift();const b=q.reduce((a,b)=>b[0]<a[0]?b:a);this.shift=b[1];this.trip=b[0]}
  get now(){return performance.now()+this.shift}
  close(){this.ended=true;clearInterval(this.beat);try{this.w?.close()}catch(e){}}
}
// where a rider is and what he is doing, in 24 bytes: kind, flags, steering, who (put in by the server), then second of the race, metres ridden along the road, all rounds together, metres across it, speed, speed across
// in the air (AIR) nobody slides, so there the upper three flags and RIGHT hold the number of the trick (tricks.js). versions from before there were ramps don't look at those and see a rider who goes on along the road. nobody steers in the air either, so there the third byte is the grab that is on, and above it how many turns he means to make if it is more than one (from version 4 on, see tell): somebody can turn over and hold the board at the same time
const S=1,T=2,DOWN=4,RIGHT=8,AIR=16;
// on the snow mountain (kind 3) whoever is in the air says how high as well: his speed and his height over the ground share the place of the speed, in steps of 2 mm/s and a centimetre. only versions that have the mountain ever hear it
const high=(v,g)=>{if(!RUN.lay||!(g.air||g.wing)||g.crash||g.s<RUN.GATE)return;v.setUint8(0,3);v.setUint16(16,Math.round(Math.min(120,Math.max(0,g.v))*500));v.setUint16(18,Math.round(Math.min(650,Math.max(0,over(g)))*100))};
export const pack=(g,a)=>{const b=new ArrayBuffer(24),v=new DataView(b);v.setUint8(0,1);
  // under the wing: numbers of tricks that nobody can do on snow say what it does (wing.js, wired)
  if(g.wing&&!g.crash){const{id,more}=wired(g);v.setUint8(1,AIR|(a.tuck?T:0)|(id&7)<<5|(id&8?RIGHT:0));v.setInt8(2,more);[g.time,g.way,g.u,g.v,g.vu].forEach((x,i)=>v.setFloat32(4+i*4,x));high(v,g);return b}
  const n=g.air?.big&&!g.crash?g.air.id:-1;v.setUint8(1,n>=0?AIR|(a.tuck?T:0)|(n&7)<<5|(n&8?RIGHT:0):(g.held?S:0)|(a.tuck&&!g.held?T:0)|(g.crash?DOWN:0)|(g.held>0?RIGHT:0));v.setInt8(2,n>=0?g.air.grip|Math.min(3,g.air.turn?.n>1?g.air.turn.n:0)<<4:Math.round((a.steer||0)*127));[g.time,g.way,g.u,g.v,g.vu].forEach((x,i)=>v.setFloat32(4+i*4,x));high(v,g);return b};
// two riders have touched, told by the one on whose screen it happened to the other: kind 2, whether it threw both, for whom, who (put in by the server), then second of the race, and the push the other one got across the road and along it, m/s. versions from before this don't know kind 2 and leave it alone
export const packBump=(to,t,c)=>{const b=new ArrayBuffer(24),v=new DataView(b);v.setUint8(0,2);v.setUint8(1,c.hard?1:0);v.setInt8(2,to);[t,-c.side,-c.ahead].forEach((x,i)=>v.setFloat32(4+i*4,x));return b};
const readBump=v=>{const x=[0,1,2].map(i=>v.getFloat32(4+i*4));return x.every(Number.isFinite)?{bump:true,hard:v.getUint8(1)===1,to:v.getInt8(2),id:v.getUint8(3),t:x[0],side:Math.min(9,Math.max(-9,x[1])),ahead:Math.min(9,Math.max(-9,x[2]))}:null};
export const unpack=b=>read(b);
const read=b=>{const v=new DataView(b);if(b.byteLength===24&&v.getUint8(0)===2)return readBump(v);const tall=v.getUint8(0)===3;if(b.byteLength!==24||v.getUint8(0)!==1&&!tall)return null;const f=v.getUint8(1),x=[0,1,2,3,4].map(i=>i===3&&tall?v.getUint16(16)/500:v.getFloat32(4+i*4));if(!x.every(Number.isFinite))return null;const c=(x,a,b)=>Math.min(b,Math.max(a,x));return{id:v.getUint8(3),slide:!!(f&S),tuck:!!(f&T),down:!!(f&DOWN),side:f&RIGHT&&!(f&AIR)?1:-1,air:!!(f&AIR),trick:f&AIR?f>>5|(f&RIGHT?8:0):0,steer:f&AIR?0:v.getInt8(2)/127,grip:f&AIR?v.getUint8(2)&15:0,turns:f&AIR?v.getUint8(2)>>4&3:0,t:x[0],s:c(x[1],0,1e5),u:c(x[2],-220,220),v:c(x[3],0,60),vu:c(x[4],-30,30),...(tall?{h:v.getUint16(18)/100}:{})}};
