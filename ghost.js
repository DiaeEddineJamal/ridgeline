// His own best ride, riding along: while he rides it is written down, few numbers four times a second and whenever something changes, and the ride that was the quickest is kept in the browser. The next time it rides ahead of him, see-through, by the same clock.
// It is drawn like a friend in an online race (friends.js): a rider who is given the same keys and is held to where he was. Nothing touches it and it touches nobody
import {Friend} from './friends.js';
import {pack,unpack} from './net.js';
import {clamp,sst} from './world.js';
const {round,min,max,abs}=Math;
// EVERY: how often it is written down, seconds. SIZE: how many bytes that takes: how long since the last one, what he does (two bytes as they go to friends, net.js), metres along the course, across, over its line, speed, speed across. VER: which shape these have
const EVERY=.25,SIZE=14,VER=1;
const text=b=>{let s='';for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode(...b.subarray(i,i+4096));return btoa(s)},bytes=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),i16=x=>clamp(round(x),-32767,32767);
export class Tape{
  constructor(){this.clear()}
  clear(){this.b=new Uint8Array(SIZE*512);this.n=0;this.t=0;this.last=-9;this.was=-1}
  // g: the ride, a: what his hands ask for. in every small step
  step(g,a){if(g.time<0||g.done&&g.time>g.done.t+4)return;const p=new Uint8Array(pack(g,a||{steer:0})),as=p[1]|(g.air?.big||g.wing?p[2]<<8:0);if(g.time-this.last<(as!==this.was?.05:EVERY))return;
    if(this.n>=6000)return;if((this.n+1)*SIZE>this.b.length){const b=new Uint8Array(this.b.length*2);b.set(this.b);this.b=b}
    // the time is counted on in whole hundredths, so that nothing adds up
    const dt=clamp(round((g.time-this.t)*100),0,255),v=new DataView(this.b.buffer,this.n*SIZE),s=clamp(round(g.s*100),0,16777215);this.t+=dt/100;this.last=g.time;this.was=as;v.setUint8(0,dt);v.setUint8(1,p[1]);v.setUint8(2,p[2]);v.setUint8(3,s>>16);v.setUint16(4,s&65535);v.setInt16(6,i16(g.u*100));v.setInt16(8,i16(g.y*100));v.setInt16(10,i16(g.v*200));v.setInt16(12,i16(g.vu*200));this.n++}
  out(more){return{...more,ver:VER,n:this.n,d:text(this.b.subarray(0,this.n*SIZE))}}
}
export const readTape=k=>{try{if(k?.ver!==VER)return null;const b=bytes(k.d);if(b.length!==k.n*SIZE||k.n<8)return null;const v=new DataView(b.buffer),l=[];let t=0;const wire=new DataView(new ArrayBuffer(24));wire.setUint8(0,1);
    for(let i=0;i<k.n;i++){const o=i*SIZE;t+=v.getUint8(o)/100;wire.setUint8(1,v.getUint8(o+1));wire.setUint8(2,v.getUint8(o+2));l.push({...unpack(wire.buffer),t,s:(v.getUint8(o+3)*65536+v.getUint16(o+4))/100,u:v.getInt16(o+6)/100,y:v.getInt16(o+8)/100,v:v.getInt16(o+10)/200,vu:v.getInt16(o+12)/200})}return l}catch(e){return null}};
// where he was at second t: between two of them along a curve that has both places and both speeds
export const at=(l,t,from=0)=>{let i=clamp(from,0,l.length-2);while(i>0&&l[i].t>t)i--;while(i<l.length-2&&l[i+1].t<=t)i++;const a=l[i],b=l[i+1],h=max(.01,b.t-a.t),x=clamp((t-a.t)/h,0,1),x2=x*x,x3=x2*x,curve=(p,q,m,n)=>p*(2*x3-3*x2+1)+q*(3*x2-2*x3)+(m*(x3-2*x2+x)+n*(x3-x2))*h,jump=abs(b.s-a.s-(a.v+b.v)/2*h)>6;
  if(jump)return{i,q:{...(x<.5?a:b),t}};const run=q=>Math.sqrt(max(0,q.v*q.v-q.vu*q.vu));return{i,q:{...a,t,steer:a.steer+(b.steer-a.steer)*x,s:max(a.s,min(b.s+.5,curve(a.s,b.s,run(a),run(b)))),u:curve(a.u,b.u,a.vu,b.vu),y:a.y+(b.y-a.y)*x,v:a.v+(b.v-a.v)*x,vu:a.vu+(b.vu-a.vu)*x}}};
// AT: which of the seats for other riders he has (main.js), behind the rival's
const AT=2;
export class Ghost{
  // k: what was kept. who and wear: whom he rode as then
  constructor(g,k){this.g=g;this.l=readTape(k);this.i=0;this.end=k?.t||0;if(this.l)this.f=new Friend(g,AT,{id:-1,name:'',who:k.who||'me',wear:k.wear,v:4},this.l[0].u)}
  get on(){return!!this.l}
  // t: he joins a ride that is under way for so long already, on the way the player has just taken (routes.js)
  begin(t=0){this.i=0;const q=t>0?at(this.l,t).q:this.l[0];this.f.put(q.s,q.v,q.u);this.f.time=t}
  // the same second of its ride as the player's
  step(dt,t){const l=this.l,f=this.f;this.over=t>l.at(-1).t;if(t<=0||this.over)return;const{i,q}=at(l,t,this.i);this.i=i;if(f.q!==q)f.hear(q);f.step(dt,t);const r=f.r;
    // held as high over the line as he was then, or he would come down somewhere else
    if((r.wing||r.air)&&!r.crash&&q.air){r.y+=(q.y-r.y)*min(1,dt*8)}}
  get s(){return this.f.r.s}
  get seen(){return!this.over&&this.f.seen}
  // how much of him one sees: nothing while he is where the player is, then a little more than half
  view(){const d=abs(this.f.gap),k=sst(2.2,8,d);return{...this.f.view(),grit:0,ghost:1-.55*k}}
}
