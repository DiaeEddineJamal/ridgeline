// Shows the replay (replay.js): takes over the picture and the sound while it runs, its buttons and keys, and the video of it. play.js hands over what it needs as a few functions, so that all of this can be tried without a page (test/replay.mjs).
import {Reel,Film} from './replay.js';
import {Sail} from './sail.js';
import {Fall} from './fall.js';
const {min,max,hypot,round}=Math,clamp=(x,a,b)=>min(b,max(a,x)),num=x=>round(x).toLocaleString('en'),LEAD=14,RUNIN=1.9;   // LEAD: so many pictures are drawn unseen before the first one, over RUNIN seconds of the ride: his track behind him, his clothes and the snow in the air are there then
// ---------- out of the numbers on the tape comes again what main.js can draw. mem: what goes on from one picture to the next: the sails, and which part of a fallen body lay on the ground
export const revive=(v,mem,rate=1)=>{v.look=null;v.rush=0;v.slow=rate;v.fall=null;
  const sail=(w,k)=>{if(!w)return;const s=mem.sails.get(k)||new Sail();mem.sails.set(k,s);const q=w.sail;Object.assign(s,q);s.off=q.off;s.q=q.q??0;w.sail=s};sail(v.wing,0);for(const m of v.mates||[]){sail(m.wing,m.at);m.fall=null}
  const d=v.down;if(d){const S=d.sim,on=mem.on??={},N={},hits=[],blows=[];for(const k in S.N){const q=S.N[k],n=N[k]={n:k,x:q.slice(0,3),v:q.slice(3,6),on:q[6]>.5,g:q[7]>-9e3?{z:q[7],soft:q[8]>.5,n:q.slice(11,14)}:null,soil:q[9],r:q[10],m:1,big:/^[hsnd]/.test(k)},was=on[k];
      // what strikes the ground just now throws snow or dust, and is heard
      if(n.on&&was&&!was.on){const k_=min(1,Math.abs(was.vz)/5);hits.push({x:n.x.slice(),v:n.v.slice(),k:k_,soft:!!n.g?.soft});blows.push({n:k,x:n.x,v:Math.abs(was.vz),on:n.g?.soft?'earth':'road',t:S.t})}on[k]={on:n.on,vz:n.v[2]}}
    v.fall={by:null,s:d.s,u:d.u,off:d.off,t0:d.t0,P:d.P,V:d.V,v:d.V,trick:false,sim:{N,B:[],C:[],P:d.P,V:d.V,rest:S.rest,apart:S.apart,go:S.go,t:S.t,jolt:0,hits,blows,at:{by:null},bone:S.bone,to(){},among(){},put(Q){Q.forEach((q,i)=>{for(let j=0;j<7;j++)q[j]=S.Q[i*7+j]})},soils:Fall.prototype.soils}}}else mem.on=null;return v};
// what the sound asks of a ride, answered from the tape
export const heard=(v,mem)=>{const e=v.ear,W=e.wing,cars=mem.cars??=new Map(),list=(e.cars||[]).map(c=>{const q=cars.get(c.id)||{};cars.set(c.id,q);return Object.assign(q,c)});return{...e,slideW:e.slide,crash:e.crash||0,air:v.air?{big:e.big}:null,wing:W?{t:W[0],w:W[1],bank:W[2],brake:W[3],dive:W[4],open0:W[5],open:W[6]}:null,moves:{clip:e.hand},traffic:{list},fall:v.fall,cam:{at:v.c.c},wx:v.wx,beside:null}};

// ---------- the player. api: what play.js gives: see where it is made there
export class Replay{
  constructor(api){this.api=api;this.reel=new Reel({rate:api.phone?30:60});this.on=false;this.busy=0;this.saving=null;this.pads=new Map();const{snd,frame}=api;
    // while a replay runs, what the ride draws and sounds like is not seen or heard. a race with friends goes on behind it all the same
    this.draw=frame;this.set=snd.set.bind(snd);snd.set=(...a)=>{if(!this.on)this.set(...a)};this.ui=api.ui?.(this)}
  // stands in the place of frame(): keeps what is drawn, and holds it back while a replay is on the screen
  frame=(v,dt,t)=>{if(this.on)return;const g=this.api.ride(v);if(!g)return this.draw(v,dt,t);if(!g.crash){this.reel.keep(g,v);this.draw(v,dt,t)}else{this.draw(v,dt,t);this.reel.keep(g,v,this.api.bones(v.who||'me'))}};
  // what there is to see: this ride, or the one before while nothing has happened yet on this one
  get clips(){const l=this.reel.list;return l.length?l:this.reel.last}
  get old(){return!this.reel.list.length}
  // may it begin? with friends only once one has come down oneself, since the ride can't wait
  get ready(){return!this.on&&!this.api.busy()&&(!this.api.room()||this.api.ended())&&this.clips.length>0}
  open(from=''){if(!this.ready)return false;const A=this.api;this.from=from;this.room=A.room();this.was=A.paused();this.list=this.clips.slice();this.n=0;this.on=true;if(!this.room)A.pause(true);A.shut();A.snd.rest(false);A.snd.wake();this.start();this.ui?.show(true);A.can?.().then(ok=>{this.able=ok;this.ui?.draw()});return true}
  // stays: something else has already taken the screen
  close(stays){if(!this.on)return;this.stop();this.on=false;this.ui?.show(false);const A=this.api;this.path?.round?.(this.ring);this.path=this.ring=null;A.cut();const held=!this.room&&(this.was||!!stays&&A.menu());if(!this.room)A.pause(held);A.snd.rest(held);if(this.from==='pause'&&!stays)A.pausing()}
  start(){const A=this.api;this.clip=this.list[this.n];const W=A.world();this.path??=W.path;this.ring??=!!W.path.ring;this.film=new Film(this.clip,W,{calm:A.calm});this.mem={sails:new Map()};this.t=0;this.step=0;this.late=0;this.shot=-1;this.seen=-1;this.air=false;this.fell=false;this.dark=1;this.ui?.fade(1);this.ui?.draw()}
  // another moment of the same ride
  turn(d){if(!this.on||this.saving||this.list.length<2)return;this.n=(this.n+d+this.list.length)%this.list.length;this.start()}
  again(){if(this.on&&!this.saving)this.start()}
  // the picture at a second of the ride, as one shot sees it. adds what happened since the last picture
  view(T,shot,t,aspect){const c=this.clip,i=c.index(T),v=revive(c.at(T),this.mem,this.film.rate(T)),thuds=[],knocks=[];if(i<this.seen)this.seen=i-1;for(let k=max(0,max(this.seen+1,i-8));k<=i;k++){const q=c.raw(k);thuds.push(...q.thuds||[]);knocks.push(...(q.knocks||[]).map(x=>({...x})))}this.seen=i;v.thuds=thuds;v.knocks=knocks;v.c=this.film.camera(T,shot,aspect,t);return v}
  // once a picture. gives whether that was all there is to do: with friends the race goes on besides
  loop(now,last){const A=this.api;this.pad();this.ui?.offer(this.ready&&A.ended());if(!this.on)return false;if(A.menu()||A.room()!==this.room||this.room&&!A.ended()){this.close(true);return false}
    if(this.busy<3&&!this.wait)this.tick(min(.1,max(.004,(now-last)/1000)));return!this.room}
  tick(real){const A=this.api,F=this.film,S=this.saving,dt=S?S.dt(real):real,aspect=A.aspect();let v,T;
    if(this.step<LEAD){
      // on a phone the road back there may have been given back: it is waited for, in the dark, but not for ever
      if(!this.step&&A.here&&(this.late=(this.late||0)+real)<6){const T=F.when(0).T;if(![T,this.clip.b].every(T=>A.here(F.s(T)))){v=this.view(T,0,0,aspect);v.thuds=[];this.paint(v,.02,T);return}}
      const k=this.step++,T0=F.when(0).T;T=max(this.clip.a,T0-RUNIN)+min(RUNIN,T0-this.clip.a)*k/LEAD;v=this.view(T,0,0,aspect);v.thuds=[];if(!k)A.jump();if(S&&this.step===LEAD)S.rec.roll();this.paint(v,.1,T);S?.grab(1/30);return}
    this.t+=dt;const w=F.when(this.t);T=w.T;if(w.shot!==this.shot){A.jump();this.shot=w.shot}v=this.view(T,w.shot,this.t,aspect);
    // it comes up out of black and goes back into it
    this.dark=max(1-this.t/.35,clamp((this.t-F.len+.3)/.3,0,1));this.ui?.fade(this.dark);const g=heard(v,this.mem),snow=g.snow;if(!!g.air?.big&&!this.air)A.snd.leap(snow);this.air=!!g.air?.big;for(const k of v.thuds)A.snd.land(clamp(k/9,.12,1),snow&&{hard:k,deep:0,wing:false});if(v.fall&&!this.fell)A.snd.crash({by:null,v:v.fall.V,s:v.fall.s});this.fell=!!v.fall;
    this.paint(v,dt,T);this.set(g,dt,F.rate(T));S?.grab(dt);if(this.t>=F.len){if(S)this.finish();else this.start()}}
  paint(v,dt,T){this.draw(v,dt,T);const D=this.api.D;if(D){this.busy++;const done=()=>{this.busy--};D.queue.onSubmittedWorkDone().then(done,done)}}
  // ---------- the video: it is shown once more from the beginning and goes into the encoder that films a ride as well (clip.js). tall: 9 to 16, for a phone held upright
  async save(tall=false){const A=this.api;if(!this.on||this.saving||!this.able||this.wait)return;const[w,h]=tall?[1080,1920]:[1920,1080];this.wait=true;A.film([w,h]);let rec=null,paper=null;try{paper=A.paper(w,h);rec=await A.clip(paper.cv,w,h,A.snd.stream())}catch(e){}this.wait=false;
    if(!this.on){A.film(null);rec?.stop().catch(()=>{});return}if(!rec){A.film(null);this.able=false;this.ui?.draw();return}
    // whole screen refreshes, as clip.js counts them, so that picture and sound stay together
    this.saving={rec,tall,dt:x=>max(1,round(x*120))/120,grab:dt=>{paper.lay();rec.grab(dt)}};this.start()}
  async finish(){const S=this.saving,A=this.api;if(!S)return;this.saving=null;const sec=S.rec.seconds;A.film(null);this.close();A.offer(null);try{A.offer(await S.rec.stop(),S.rec.ext,sec)}catch(e){A.offer(null,'',0,e)}}
  // given up half way
  stop(){const S=this.saving;if(!S)return;this.saving=null;this.api.film(null);S.rec.stop().catch(()=>{})}
  // ---------- keys. true when it was one of these
  key(code,again){if(!this.on){if(code==='KeyV'&&!again&&!this.api.menu()&&this.api.ended()&&this.ready){this.open('end');return true}return false}
    if(code==='KeyM')return false;if(again)return true;if(code==='Escape'||code==='Backspace'||code==='Space'||code==='Enter'||code==='KeyV'){if(this.saving){this.stop();this.start()}else this.close()}else if(code==='ArrowLeft'||code==='KeyA')this.turn(-1);else if(code==='ArrowRight'||code==='KeyD')this.turn(1);else if(code==='KeyR')this.again();else if(code==='KeyS')this.save(false);else if(code==='KeyU')this.save(true);return true}
  // a gamepad: B or A go back, X saves it wide, Y upright, left and right for another moment. it answers when a button comes up again, so that the same press does nothing on the page behind it
  pad(){for(const p of this.api.pads()){const b=i=>!!p.buttons[i]?.pressed,s={a:b(0)||b(1)||b(9),x:b(2),y:b(3),l:b(14)||p.axes[0]<-.6,r:b(15)||p.axes[0]>.6},w=this.pads.get(p.index)||{};this.pads.set(p.index,{...s,held:(!this.on||w.held)&&(s.a||s.x||s.y)});
    if(!this.on){if(s.y&&!w.y&&!this.api.menu()&&this.api.ended()&&this.ready){this.open('end');this.pads.get(p.index).y=false}continue}this.ui?.hand?.(Object.values(s).some(Boolean));if(!w.held){if(w.a&&!s.a)this.key('Escape');if(w.x&&!s.x)this.key('KeyS');if(w.y&&!s.y)this.key('KeyU')}if(s.l&&!w.l)this.key('ArrowLeft');if(s.r&&!w.r)this.key('ArrowRight')}}
}
// ---------- what is seen of it on the page: a line below with what it is and what one can do, and a black sheet for its beginning and end (index.html, #replay)
export const page=(phone,offer='e_watch')=>R=>{const $=id=>document.getElementById(id),box=$('replay'),text=(e,t)=>{if(e.textContent!==t)e.textContent=t};let stick=false,shown='';
  const buttons=[['r_back','Back',['Esc','B'],()=>R.key('Escape')],['r_turn','Next moment',['→','▸'],()=>R.turn(1)],['r_again','Again',['R',''],()=>R.again()],['r_wide','Save video',['S','X'],()=>R.save(false)],['r_tall','Save upright',['U','Y'],()=>R.save(true)]];
  const draw=()=>{const c=R.clip;if(!c)return;const S=R.saving,pts=c.pts>=50?`   +${num(c.pts)}`:'',air=c.air?`   ${c.air.toFixed(1)} s in the air`:'';text($('r_what'),S?S.tall?'Filming the upright video':'Filming the video':c.word+air+pts);text($('r_of'),S?'':(R.list.length>1?`${R.n+1} of ${R.list.length}`:'')+(R.old?(R.list.length>1?', ':'')+'the ride before':''));
    const see={r_back:true,r_turn:!S&&R.list.length>1,r_again:!S,r_wide:!S&&!!R.able,r_tall:!S&&!!R.able};const now=JSON.stringify([see,stick,!!S]);if(now===shown)return;shown=now;for(const[id,t,k]of buttons){const e=$(id);e.hidden=!see[id];const[kb,w]=e.children;text(kb,k[stick?1:0]);kb.hidden=!k[stick?1:0];text(w,id==='r_back'&&S?'Stop':t)}};
  for(const[id,,,go]of buttons)$(id).onclick=e=>{e.stopPropagation();go()};
  // on a phone a tap on the picture ends it at once
  box.addEventListener('click',e=>{if(e.pointerType==='touch'&&R.on&&!R.saving&&e.target===box)R.key('Escape')});for(const n of['pointerdown','pointerup'])box.addEventListener(n,e=>e.stopPropagation());
  addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||/^F\d/.test(e.code))return;if(R.on)stick=false;if(R.key(e.code,e.repeat)){e.preventDefault();e.stopImmediatePropagation();if(R.on)draw()}},true);
  const w=$(offer);w.onclick=e=>{e.stopPropagation();R.open('end')};let off=true;
  return{show(on){document.body.classList.toggle('replay',on);box.hidden=!on;shown='';if(on)draw()},draw,fade(k){$('r_dark').style.opacity=k<.004?0:k.toFixed(3)},offer(on){if(off===!on)return;off=!on;w.hidden=!on},hand(p){if(p&&!stick){stick=true;draw()}}}};
// the sheet the video is drawn on: the picture, and small in its corner the name of the game. logo: the letters of the menu
export const paper=(cv,logo)=>(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{alpha:false}),k=min(w,h)*.21/584,L=logo&&new Path2D(logo);return{cv:c,lay(){x.setTransform(1,0,0,1,0,0);x.drawImage(cv,0,0,w,h);if(!L)return;x.setTransform(k,0,0,k,w-min(w,h)*.045-584*k,h-min(w,h)*.045-120*k);x.fillStyle='#fff7e8d9';x.shadowColor='#0b1428a0';x.shadowBlur=9;x.fill(L);x.shadowBlur=0}}};
// whether this browser can write such a video at all
let known;export const able=()=>known??=(async()=>{if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined')return false;for(const codec of['avc1.640033','avc1.64002a','avc1.640028','vp09.00.40.08'])try{if((await VideoEncoder.isConfigSupported({codec,width:1920,height:1080,bitrate:48e6,framerate:30})).supported)return true}catch(e){}return false})();
