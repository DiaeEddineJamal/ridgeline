// The replay of the best moment of a ride: what is kept while riding (Tape, Reel), which moment is best (Reel), and the cameras it is shown with afterwards (Film). Knows nothing about the page: buttons, sound and the video are in replay-show.js.
// the idea, the order of the shots, picking the less hidden side once, and time that slows down in the air and most at the landing are after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT
import {centre,RUN,RHW,BORE,FINISH,place,profile,crown,drop,extra,clamp,mix,sst,cross,nrm,sub,add,mul,dot} from './world.js';
import {flights,toLip} from './flights.js';
const {min,max,abs,sin,cos,exp,atan,atan2,tan,hypot,floor,trunc,PI}=Math;
// ---------- a picture as a row of numbers. what view() gives is walked once, and what it looks like (which names, how many numbers) is remembered as a shape. as long as the next picture looks the same, only its numbers are written down. so whatever is added to view() later is kept as well, without a word about it here
// a name that is told by reference: things that stay the same for the whole ride. left out: what belongs to the player's own camera, and what main.js writes into a picture while it draws it
const REF=new Set(['o','ramps','wear','bone']),OUT=new Set(['m_','look','slow','see'/* how he holds his hands before his own eyes: a replay shows him from outside, as he rode */]),NOP=()=>{};
const plain=v=>{const p=Object.getPrototypeOf(v);return p===Object.prototype||p===null};
const shape=(v,k)=>{if(typeof v==='number')return{t:'n',n:1};if(REF.has(k))return{t:'k',v,n:0};if(typeof v==='function')return{t:'x',n:0};if(v===null||typeof v!=='object')return{t:'k',v,n:0};
  if(v instanceof Float32Array)return{t:'f',l:v.length,n:v.length};if(ArrayBuffer.isView(v))return{t:'a',l:v.length,n:v.length};
  if(Array.isArray(v)){if(v.every(x=>typeof x==='number'))return{t:'a',l:v.length,n:v.length};const c=v.map(x=>shape(x,''));return{t:'l',c,l:c.length,n:c.reduce((a,q)=>a+q.n,0)}}
  if(!plain(v))return{t:'k',v,n:0};const keys=[],c=[];for(const q in v)if(!OUT.has(q)){keys.push(q);c.push(shape(v[q],q))}return{t:'o',keys,c,n:c.reduce((a,q)=>a+q.n,0)}};
// writes v into d from i on. gives the place after it, or -1 when v looks different from the shape
const put=(q,v,d,i)=>{switch(q.t){case'n':if(typeof v!=='number')return-1;d[i]=v;return i+1;case'k':return v===q.v?i:-1;case'x':return typeof v==='function'?i:-1;
  case'f':case'a':{if(!v||v.length!==q.l||typeof v==='string')return-1;for(let j=0;j<q.l;j++){const x=v[j];if(typeof x!=='number')return-1;d[i+j]=x}return i+q.l}
  case'l':if(!Array.isArray(v)||v.length!==q.l)return-1;for(let j=0;j<q.l;j++)if((i=put(q.c[j],v[j],d,i))<0)return-1;return i;
  default:{if(v===null||typeof v!=='object'||Array.isArray(v))return-1;let j=0;for(const k in v){if(OUT.has(k))continue;if(q.keys[j]!==k||(i=put(q.c[j],v[k],d,i))<0)return-1;j++}return j===q.keys.length?i:-1}}};
let at_=0;const get=(q,d)=>{switch(q.t){case'n':return d[at_++];case'k':return q.v;case'x':return NOP;case'f':at_+=q.l;return d.slice(at_-q.l,at_);case'a':at_+=q.l;return Array.from(d.subarray(at_-q.l,at_));
  case'l':return q.c.map(c=>get(c,d));default:{const o={};for(let j=0;j<q.keys.length;j++)o[q.keys[j]]=get(q.c[j],d);return o}}};
const BLOCK=1<<16;   // numbers in one piece of tape, a quarter of a megabyte: a second or so
export class Tape{
  constructor(){this.shapes=[];this.pieces=[];this.free=[]}
  // T: the second of the ride. used: pieces a kept moment still needs are left alone (hold), the others are written over again, so nothing new is asked for while somebody rides
  write(T,v){const S=this.shapes;let p=this.pieces.at(-1);const room=n=>{if(p&&p.i+n<=BLOCK)return;p=this.free.pop()||{d:new Float32Array(BLOCK),f:[],i:0,hold:0};p.i=0;p.f=[];this.pieces.push(p)};
    for(let k=0;k<S.length;k++){const q=S[k];room(q.n);if(put(q,v,p.d,p.i)<0)continue;if(k){S.splice(k,1);S.unshift(q)}p.f.push({T,q,d:p.d,i:p.i});p.i+=q.n;return}
    const q=shape(v,'');S.unshift(q);if(S.length>10)S.pop();room(q.n);put(q,v,p.d,p.i);p.f.push({T,q,d:p.d,i:p.i});p.i+=q.n}
  // throws away the pieces nobody needs: need(from, to) says whether that stretch of time is still wanted
  trim(need){this.pieces=this.pieces.filter((p,i)=>{if(i===this.pieces.length-1||!p.f.length||need(p.f[0].T,p.f.at(-1).T))return true;if(!p.hold&&this.free.length<8)this.free.push(p);return false})}
  // the pictures between two seconds. kept: they belong to a moment now, and their pieces are never written over
  cut(a,b,parts){const l=[];for(const p of this.pieces){const f=p.f.filter(q=>q.T>=a&&q.T<=b&&(!parts||parts.some(([x,y])=>q.T>=x&&q.T<=y)));if(f.length){p.hold++;l.push(...f)}}return l}
  get size(){return this.pieces.length*BLOCK*4}
}
export const open=f=>{at_=f.i;return get(f.q,f.d)};
// ---------- between two pictures. whole numbers stay whole (which clip, whose car), what jumps by more than three jumps (a clock, an angle that begins again), everything else goes over evenly
const NAME=q=>q.id??q.at??q.o,mate_=(a,b,i)=>{if(!a||typeof a!=='object'||Array.isArray(a)||ArrayBuffer.isView(a))return b[i];/* a list in a list (his two arms, the turns of his back) has its place and no name: .at would be the method every list has, and all of them would go over into the first */const k=NAME(a);return k===undefined||typeof k==='object'&&Array.isArray(k)?b[i]:b.find(q=>q&&NAME(q)===k)};
const far_={k:3},num=(a,b,f)=>{const d=b-a;return!d||d>far_.k||d<-far_.k||d!==d||a===trunc(a)&&b===trunc(b)?a:a+d*f};
// the clips that are mixed in two pictures, each with the one it goes on as: the one in the same place first, else the nearest in time, and none of them twice, for the same clip may be there two times over
const clips=l=>Array.isArray(l)&&l[0]?.clip!==undefined&&l[0].w!==undefined,pairs=(a,b)=>{const of=a.map(()=>null),free=new Set(b.keys()),fit=(x,y)=>x.clip===y.clip&&abs(x.t-y.t)<.2;a.forEach((x,i)=>{if(b[i]&&fit(x,b[i])){of[i]=b[i];free.delete(i)}});a.forEach((x,i)=>{if(of[i])return;let m=-1,n=.2;for(const j of free)if(fit(x,b[j])&&abs(x.t-b[j].t)<n){n=abs(x.t-b[j].t);m=j}if(m>=0){of[i]=b[m];free.delete(m)}});return[of,[...free].map(j=>b[j])]};
// AWAY: places in the world. what is a leap for an angle is a tenth of a second's ride for them, when one picture took long (at)
const AWAY=new Set(['m','P','s','V','c']);
// JOINTS: where the joints of somebody's bones lie at rest, for a body that has fallen (main.js says it)
export const JOINTS={of:null};
// what he does with his hands and hips is told as a place and how much it counts (life of motion.js, stand of stance.js). where one of them begins to count or ceases to, the place goes over by as much as it counts in each of the two, or it would pull at him before it is his
const weigh=(o,a,b,f)=>{const w=(p,q,s,k,l)=>{if(!p||!q||!s||!(k in s))return;const x=p[k]||0,y=q[k]||0,z=x+(y-x)*f;s[k]=z;if(z>1e-4)for(const n of l)if(p[n]&&q[n])s[n]=s[n].map((_,i)=>(x*p[n][i]*(1-f)+y*q[n][i]*f)/z)};if(!a.wing!==!b.wing){const q=a.wing||b.wing,k=a.wing?1-f:f;o.wing={...blend(q,q,0),at:(q.at||0)*k,w:(q.w||0)*k}}w(a.wing,b.wing,o.wing,'at',['m']);w(a.wing,b.wing,o.wing,'w',[]);w(a.stand,b.stand,o.stand,'hw',['hips']);w(a.stand,b.stand,o.stand,'w',[]);w(a.stand,b.stand,o.stand,'kw',[]);return o};
export const blend=(a,b,f)=>{if(typeof a==='number')return typeof b==='number'?num(a,b,f):a;if(a===null||typeof a!=='object')return a;
  if(ArrayBuffer.isView(a)){const o=a.slice();if(b&&b.length===a.length)for(let i=0;i<o.length;i++)o[i]=num(a[i],b[i],f);return o}
  if(clips(a)&&clips(b)){const[of,more]=pairs(a,b),part=(q,k)=>({...q,w:q.w*k,...(q.a!==undefined?{a:q.a*k}:{})});return[...a.map((x,i)=>of[i]?blend(x,of[i],f):part(x,1-f)),...more.map(y=>part(y,f))]}
  if(Array.isArray(a))return a.map((x,i)=>blend(x,Array.isArray(b)?mate_(x,b,i):undefined,f));
  if(!plain(a))return a;const o={};for(const k in a){const y=b&&typeof b==='object'?b[k]:undefined;if(k==='life'&&a[k]&&y&&f>0){o[k]=weigh(blend(a[k],y,f),a[k],y,f);continue}const w=far_.k;if(AWAY.has(k))far_.k=far_.m||3;o[k]=REF.has(k)?a[k]:blend(a[k],y,f);far_.k=w}
  // what only the later one has is needed as soon as it has any weight: how he stands, in the moment he comes down (stand in stance.js)
  if(b&&typeof b==='object'&&plain(b))for(const k in b)if(!(k in a))o[k]=REF.has(k)?b[k]:blend(b[k],b[k],0);return o};

// ---------- what is worth seeing again. BEFORE, AFTER: seconds kept on either side of it
export const BEFORE=3.3,AFTER=2.5,WORDS={jump:'Best jump',flight:'The flight',carve:'Hardest turn',fall:'The fall'};
const NEAR=90;   // friends farther away than this are left out
// what a sail looks like right now, as numbers. the object itself lives on and changes
const SAIL=['t','now','b','c','d','q','off'],sailed=w=>{if(!w)return w;const o={...w,sail:{}};for(const k of SAIL){const x=w.sail?.[k];if(x!==undefined)o.sail[k]=x}return o};
// a body that has fallen moves by dice (fall.js), so it can't be reckoned again: where every joint and bone is gets written down. Q: the bones of the figure, just drawn
const fallen=(f,Q)=>{const S=f?.sim;if(!S||!Q)return null;return{s:f.s,u:f.u,off:f.off||0,t0:f.t0||0,P:S.P,V:S.V,car:!!f.by,sim:{rest:S.rest||0,apart:S.apart||0,go:S.go?1:0,t:S.t,bone:S.bone,Q:Float32Array.from({length:Q.length*7},(_,i)=>Q[i/7|0][i%7]),N:Object.fromEntries(Object.entries(S.N).map(([k,p])=>[k,[...p.x,...p.v,p.on?1:0,p.g?p.g.z:-1e4,p.g?.soft?1:0,p.soil||0,p.r,...(p.g?.n||[0,0,1])]]))}}};
export class Reel{
  // rate: pictures a second that are kept
  constructor({rate=60}={}){this.step=1/rate-.004;this.tape=new Tape();this.clear();this.last=[]}
  clear(){this.tape.trim(()=>false);this.T=-1e9;this.P=null;this.up=null;this.down=null;this.wait=[];this.best={};this.turn=0;this.peak=null;this.loud=[]}
  // the moments of this ride, the best first
  get list(){return Object.values(this.best).sort((a,b)=>b.score-a.score)}
  // once a picture, with what is about to be drawn, or has just been drawn when he has fallen. Q: his bones then
  keep(g,v,Q){const T=g.time;if(T<this.T-.5){this.break(this.T);const l=this.list;if(l.length)this.last=l;this.clear()}
    if(v.thuds?.length)this.loud.push(...v.thuds);if(T-this.T<this.step)return false;
    const f=g.crash?fallen(g.fall,Q):null;if(g.crash&&!f)return false;const P=f?f.P:v.r.P,was=this.P,dt=min(.2,T-this.T);
    // he has been set back on the road, or come round to its beginning: what was before is another piece
    if(was&&(this.lay&&!g.crash||hypot(P[0]-was[0],P[1]-was[1],P[2]-was[2])>3+dt*90))this.break(this.T);
    this.T=T;this.lay=!!g.crash;this.P=[P[0],P[1],P[2]];const o={...v,wing:sailed(v.wing),fall:null,thuds:this.loud,mates:(v.mates||[]).filter(m=>!m.ghost&&!m.fall&&hypot(m.r.P[0]-P[0],m.r.P[1]-P[1])<NEAR).map(m=>m.wing?{...m,wing:sailed(m.wing)}:m),
      down:f,ear:{v:g.v,slide:g.slideW,snow:!!g.snow,deep:g.deep,crash:g.crash||0,s:g.s,u:g.u,lean:g.lean||0,acc:g.acc||0,hand:g.moves?.clip?1:0,strain:g.strain||0,big:!!g.air?.big,wing:g.wing?[g.wing.t,g.wing.w,g.wing.bank,g.wing.brake,g.wing.dive,g.wing.open0,g.wing.open]:null,cars:(g.traffic?.list||[]).filter(q=>!q.parked&&abs(q.s-g.s)<140).map(q=>({id:q.id,s:q.s,u:q.u,v:q.v,dir:q.dir,stop:q.stop?1:0}))}};
    this.tape.write(T,o);this.loud=[];this.watch(g,T,dt);return true}
  // which moment is it
  watch(g,T,dt){const up=g.crash?null:g.wing?.big?'flight':g.wing||g.air?'jump':null,U=this.up;
    if(U&&up!==U.kind){this.up=null;const air=T-U.t0,pts=max(0,(g.passes||0)-U.pts);if(!g.crash&&(U.kind==='flight'?air>3:air>.5))this.wait.push({kind:U.kind,t0:U.t0,t1:T,score:U.kind==='flight'?900+4*air+.05*pts:pts+260*min(air,4)**1.3,pts,air})}
    if(up&&!this.up)this.up={kind:up,t0:T,pts:g.passes||0};
    // the turn that pulls hardest, over most of a second
    const h=up||g.crash||g.done||g.v<13?0:abs(g.acc||0);this.turn+=(h-this.turn)*(1-exp(-dt/.45));const K=this.peak;if(K&&T-K.t1>1.2){this.peak=null}else if(K&&this.turn*20>K.score&&T-K.t0<3)Object.assign(K,{t1:T,score:this.turn*20});if(!this.peak&&this.turn>6.5&&this.turn*20>(this.best.carve?.score||0)){this.peak={kind:'carve',t0:T-.9,t1:T,score:this.turn*20};this.wait.push(this.peak)}
    if(g.crash&&!this.down){this.down={kind:'fall',t0:T,t1:T+.8,score:120,by:!!g.fall?.by};this.wait=this.wait.filter(q=>T-q.t1>.7);this.wait.push(this.down)}
    for(const q of this.wait.slice())if(T>=q.t1+AFTER)this.take(q,T);
    const from=min(T-BEFORE-1.6,...this.wait.map(q=>q.t0-BEFORE-.2),this.up?this.up.t0-BEFORE-.2:1e9),W=[...this.wait,this.up].filter(q=>q?.kind==='flight');
    this.tape.trim((a,b)=>b>=from&&!W.some(q=>a>q.t0+4.8&&b<(q.t1??T)-5))}
  take(q,T){this.wait.splice(this.wait.indexOf(q),1);if(q.kind==='fall')this.down=null;const was=this.best[q.kind];if(was&&was.score>q.score)return;const a=q.t0-BEFORE,b=min(T,q.t1+AFTER),f=this.tape.cut(a,b,q.kind==='flight'&&q.t1-q.t0>10?[[a,q.t0+4.6],[q.t1-4.8,b]]:null);
    if(f.length<30||f[0].T>q.t0-.4)return;
    this.best[q.kind]=new Clip({...q,word:WORDS[q.kind],a:f[0].T,b:f.at(-1).T,f})}
  // the tape is broken off here: what had not yet waited long enough is taken as it is, or not at all
  break(T){for(const q of this.wait.slice())if(q.kind==='fall'||T-q.t1>.7)this.take(q,T);this.wait=[];this.up=this.down=this.peak=null;this.turn=0;this.tape.trim(()=>false);const p=this.tape.pieces.pop();if(p&&!p.hold)this.tape.free.push(p)}
  get bytes(){const s=new Set(this.tape.pieces.map(p=>p.d));for(const c of[...this.list,...this.last])for(const f of c.f)s.add(f.d);return s.size*BLOCK*4}
}
// one moment, ready to be shown. a, b: its first and last second. t0, t1: when he leaves the ground and when he is down again
export class Clip{
  constructor(o){Object.assign(this,o);this.kept=new Map()}
  index(T){let a=0,b=this.f.length-1;while(a<b){const m=(a+b+1)>>1;this.f[m].T<=T?a=m:b=m-1}return a}
  raw(i){let v=this.kept.get(i);if(!v){v=open(this.f[i]);this.kept.set(i,v);if(this.kept.size>6)this.kept.delete(this.kept.keys().next().value)}return v}
  // the picture at a second. two that are farther apart than a fifth of a second don't belong together
  at(T){const i=this.index(T),A=this.f[i],B=this.f[i+1],f=B&&B.T-A.T<.2?clamp((T-A.T)/(B.T-A.T),0,1):0;const a=this.raw(i),b=f?this.raw(i+1):undefined;far_.m=b?3+70*(B.T-A.T):3;const o=blend(a,b,f);far_.m=3;if(b?.down&&a.down){const p=a.down.sim.Q,q=b.down.sim.Q,r=o.down.sim.Q,joints=JOINTS.of?.(a.who);for(let j=0;j<p.length;j+=7){let d=0,l=0;for(let k=0;k<4;k++)d+=p[j+k]*q[j+k];for(let k=0;k<4;k++){r[j+k]=p[j+k]+((d<0?-q[j+k]:q[j+k])-p[j+k])*f;l+=r[j+k]**2}l=Math.sqrt(l)||1;for(let k=0;k<4;k++)r[j+k]/=l;
      // a bone is a turn and a shift, and the shift is that of a place a metre and more away from it. so it is the joint that goes over evenly, or hands and feet come off in the middle of a quick turn
      const J=joints?.[j/7];if(J){const at_=(Q,i)=>{const w=Q[i],x=Q[i+1],y=Q[i+2],z=Q[i+3],u=2*(y*J[2]-z*J[1]),v=2*(z*J[0]-x*J[2]),n=2*(x*J[1]-y*J[0]);return[J[0]+w*u+y*n-z*v,J[1]+w*v+z*u-x*n,J[2]+w*n+x*v-y*u]},A_=at_(p,j),B_=at_(q,j),R_=at_(r,j);for(let k=0;k<3;k++){const x=A_[k]+p[j+4+k],y=B_[k]+q[j+4+k];r[j+4+k]=x+(y-x)*f-R_[k]}}}}return o}
}

const RAIL=4.78;   // how far out the low walls stand (RUN.RAIL)
// ---------- the ground, for whoever stands about with a camera
class Land{
  // wall: how far off the rock beside the road is, every two metres. things: trunks and poles [x, y, , top, radius]. town: the houses, as they are drawn. all from the world as it was built (main.js). ramps: of this ride
  constructor(path,{wall,things=[],ramps=[],town}={}){Object.assign(this,{path,wall,ramps,town});this.houses=new Map();this.all=things;this.things=[];
    // the flags of the gates: cloth as wide as a man, higher than one
    if(RUN.GATES)this.all=things.concat(RUN.GATES.filter(q=>!q.mark).flatMap(q=>[-1,1].map(o=>{const p=place(path,q.s,q.u+o*q.w,-drop(q.s));return[p[0],p[1],0,p[2]+3.2,.85,'flag']})))}
  // only what stands near this ride
  around(P,far=120){this.things=this.all.filter(t=>P.some(p=>abs(t[0]-p[0])<far&&abs(t[1]-p[1])<far));
    // the walls of the houses: which square metres they stand on, and from how high to how high. along the edges of every triangle is enough, since whoever looks into a house looks through its wall
    const T=this.town,H=this.houses;if(!T||!P.length)return;const{V,I}=T,x0=min(...P.map(p=>p[0]))-75,x1=max(...P.map(p=>p[0]))+75,y0=min(...P.map(p=>p[1]))-75,y1=max(...P.map(p=>p[1]))+75;for(let t=0;t+2<I.length;t+=3){const a=I[t]*12;if(V[a]<x0||V[a]>x1||V[a+1]<y0||V[a+1]>y1)continue;for(let e=0;e<3;e++){const p=I[t+e]*12,q=I[t+(e+1)%3]*12,dx=V[q]-V[p],dy=V[q+1]-V[p+1],dz=V[q+2]-V[p+2],n=Math.ceil(hypot(dx,dy)/.6)||1;if(n>200)continue;for(let i=0;i<=n;i++){const f=i/n,k=floor(V[p]+dx*f)*1e5+floor(V[p+1]+dy*f),z=V[p+2]+dz*f,h=H.get(k);if(!h)H.set(k,[z,z]);else{if(z<h[0])h[0]=z;if(z>h[1])h[1]=z}}}}}
  // something of a house there
  built(x,y,z,low=.2){const h=this.houses.get(floor(x)*1e5+floor(y));return!!h&&h[1]-h[0]>.7&&z>h[0]-.3&&z<h[1]+low}
  // where a place is as seen from the road, s: a guess. the nearest leg of the road counts
  find(x,y,s){const P=this.path;let p;for(let i=0;i<3;i++){p=P.at(s);const d=(x-p.x)*sin(p.h)+(y-p.y)*cos(p.h);s+=clamp(d,-25,25)}p=P.at(s);return{s,u:(x-p.x)*cos(p.h)-(y-p.y)*sin(p.h),p}}
  high({s,u,p}){let z=p.z+(abs(u)<RHW&&!RUN.lay?crown(u)-drop(s):profile(s,u));if(abs(u)<RHW+1)for(const q of this.ramps||[])if(s>q.s-.3&&s<q.s+q.len+.4&&abs(u-(q.u||0))<q.w+.4)z+=q.h*clamp((s-q.s)/q.len+.25,0,1);return z}
  // how far out one may stand there
  room(s,o){if(this.path.under(s)>0)return BORE-1.1;const l=this.wall?.[o>0?'R':'L'],i=clamp(s/2|0,0,(l?.length||1)-1);return l?min(l[i],l[max(0,i-1)],l[min(l.length-1,i+1)])-.9:RUN.lay?RUN.reach:99}
  half(s){return RHW+extra(s)}
  // 0: a good place for a camera. low: how high over the ground it has to be
  stand(at,s,low=.3){const q=this.find(at[0],at[1],s),g=this.high(q);let bad=0;if(at[2]<g+low)bad+=1+(g+low-at[2]);if(abs(q.u)>this.room(q.s,q.u))bad+=2+abs(q.u)-this.room(q.s,q.u);if(this.path.under(q.s)>0&&at[2]>q.p.z+3.6)bad+=3;for(const t of this.things)if(at[2]<t[3]+1.2){const d=hypot(at[0]-t[0],at[1]-t[1]);if(d<t[4]+1.5)bad+=t[4]+1.5-d+.5}if(this.houses.size)for(const[i,j]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(this.built(at[0]+i,at[1]+j,at[2],.6))bad+=1;
    // the arches one flies through: under them, and not into them
    for(const c of RUN.ARCHES||[])if(abs(q.s-c.at)<2.6&&(abs(q.u-c.u)>c.w-1&&abs(q.u-c.u)<c.w+3||at[2]-q.p.z>c.hi-1)&&at[2]-q.p.z<c.hi+3)bad+=3;return bad}
  // how much of the way from the camera to him is shut: 0 to 1
  shut(at,to,s0,s1,cars=[]){const n=12,L=hypot(to[0]-at[0],to[1]-at[1],to[2]-at[2]);let bad=0,was=null;for(let i=0;i<n;i++){const k=i/n;if((1-k)*L<.9)break;const x=[0,1,2].map(j=>at[j]+(to[j]-at[j])*k),q=this.find(x[0],x[1],s0+(s1-s0)*k),g=this.high(q);if(i&&(x[2]<g+.06||abs(q.u)>this.room(q.s,q.u)+.7&&x[2]<g+9))bad+=1/3;
      // over a low wall beside the road, or against it
      if(RUN.RAIL&&was){const a=abs(was.u)-RAIL,b=abs(q.u)-RAIL;if(a*b<0&&was.u*q.u>0){const f=a/(a-b),s=was.s+(q.s-was.s)*f,R=RUN.RAIL(s,q.u>0?1:-1);if(R&&was.z+(x[2]-was.z)*f<this.path.at(s).z+R[2]+.12)bad+=1}}was={s:q.s,u:q.u,z:x[2]}}
    const dx=to[0]-at[0],dy=to[1]-at[1],l=dx*dx+dy*dy||1;if(this.houses.size)for(let i=.5;i<L-1.2&&bad<1;i+=.7){const k=i/L;if(this.built(at[0]+dx*k,at[1]+dy*k,at[2]+(to[2]-at[2])*k,0))bad+=.5}for(const t of this.things){const k=((t[0]-at[0])*dx+(t[1]-at[1])*dy)/l;if(k<=0||k>=1)continue;const z=at[2]+(to[2]-at[2])*k;if(z>t[3]+1)continue;const d=hypot(at[0]+dx*k-t[0],at[1]+dy*k-t[1]),tree=/^(tree|fir)/.test(t[5])?1.1:.12;if(d<t[4]+tree)bad+=.5}
    for(const c of cars){const k=((c.P[0]-at[0])*dx+(c.P[1]-at[1])*dy)/l;if(k>0&&k<1&&hypot(at[0]+dx*k-c.P[0],at[1]+dy*k-c.P[1])<1.7&&at[2]+(to[2]-at[2])*k<c.P[2]+1.5)bad+=.5}return min(1,bad)}
}

// ---------- the film: which camera sees which stretch of it, and how fast time runs
// the last one before that second
const near=(f,T)=>{let a=0,b=f.length-1;while(a<b){const m=(a+b+1)>>1;f[m].T<=T?a=m:b=m-1}return a};
const smooth=(f,k,T,r)=>{let w=0,o=null;for(let i=near(f,T-2.5*r);i<f.length;i++){const q=f[i],d=(q.T-T)/r;if(d<-2.5)continue;if(d>2.5)break;const e=exp(-d*d);w+=e;const x=q[k];if(typeof x==='number')o=(o||0)+x*e;else{o??=[0,0,0];for(let j=0;j<3;j++)o[j]+=x[j]*e}}if(!w)return f[near(f,T)][k];return typeof o==='number'?o/w:o.map(x=>x/w)};
export class Film{
  // world: {path, wall, things}. calm: no slow motion, for whoever asked the system for less movement
  constructor(clip,world,{calm=false}={}){this.clip=clip;this.calm=calm;const path=this.path=world.path;path.round?.(!!clip.raw(0).ring);const land=this.land=new Land(path,{...world,ramps:clip.raw(0).ramps||[]});
    // where he is, thirty times a second. C: the middle of him, which stays where it is however he turns
    this.way=[];let n=-1e9;for(let i=0;i<clip.f.length;i++){if(clip.f[i].T-n<.03&&i<clip.f.length-1)continue;n=clip.f[i].T;const v=clip.raw(i),D=v.down;this.way.push({T:n,C:D?D.P.map((x,j)=>x+(j===2?.15:0)):v.r.P.map((x,j)=>x+v.r.up[j]*.85),s:v.r.s,u:v.r.u,v:v.v,w:v.wing&&!v.down?1:0,air:v.air||v.wing&&!v.down?1:0,cars:(v.cars||[]).map(c=>({P:c.P})),mates:(v.mates||[]).map(m=>m.r.P)})}
    land.around(this.way.filter((_,i)=>i%15===0).map(q=>q.C));this.shots=[];this.cut();
    // the way time runs, worked out once: how many seconds of film each hundredth of the moment takes
    this.clock=[];let t=0;for(const s of this.shots){s.from=t;const m=Math.ceil((s.b-s.a)*100);for(let i=0;i<m;i++){const T=s.a+(s.b-s.a)*i/m;this.clock.push([t,T]);t+=(s.b-s.a)/m/this.rate(T)}s.end=t}this.clock.push([t,this.shots.at(-1).b]);this.len=t}
  // how fast time runs at a second of the ride: half in the air, a third as he touches down
  rate(T){if(this.calm)return 1;const{kind,t0,t1}=this.clip,on=(a,b,e)=>sst(a-e,a,T)*(1-sst(b,b+e,T));if(kind==='carve')return 1-.55*on(t0+.1,t1+.1,.35);if(kind==='fall')return 1-.62*on(t0-.05,t0+.75,.3);const A=t1-t0;return min(kind==='flight'?1-.25*on(t0-.1,t0+.5,.4):1-.48*on(t0+.02,t1,.22),1-.66*on(t1-.12,t1+.16,.24))}
  // from a second of the film to the second of the ride and the shot that shows it
  when(t){const l=this.clock;let a=0,b=l.length-1;while(a<b){const m=(a+b+1)>>1;l[m][0]<=t?a=m:b=m-1}const[t0,T0]=l[a],n=l[a+1],T=n&&n[1]-T0<.05&&n[1]>=T0?T0+(n[1]-T0)*clamp((t-t0)/(n[0]-t0||1),0,1):T0;let i=this.shots.findIndex(s=>t<s.end);if(i<0)i=this.shots.length-1;return{T:clamp(T,this.shots[i].a,this.shots[i].b),shot:i}}
  C(T,r=.10){return smooth(this.way,'C',T,r)}
  s(T,r=.30){return smooth(this.way,'s',T,r)}
  u(T,r=.45){return smooth(this.way,'u',T,r)}
  // what comes after another moment has begun belongs to that one: a jump just before the cliff ends at its edge
  cut(){const{kind,t0,t1,a}=this.clip,over=kind==='flight'?null:this.way.find(q=>q.T>t1&&(q.w||flights().some(f=>q.s>f.lip-2&&this.way[0].s<f.lip))),b=min(this.clip.b,over?max(over.T-.1,t1+.7):1e9),A=t1-t0,add_=(from,to,...ways)=>{from=max(from,a+.05);to=min(to,b-.02);const was=this.shots.at(-1);if(was)from=max(from,was.b);if(to-from<.25){if(was&&to>was.b)was.b=to;return}this.shots.push(this.best(from,to,ways))};
    if(kind==='flight'){add_(t0-1.7,t0+.9,this.edge(t0));add_(t0+.9,t0+4.3,this.wing(1));add_(t1-4.4,t1-1.5,this.wing(-1));add_(t1-1.5,t1+.8,this.low(t1,.55));add_(t1+.8,b,this.far(t1+.8,b))}
    else if(kind==='carve'){const low=this.way.findLast(q=>q.air&&q.T<t0+.3)?.T??-1e9;/* not out of the jump before it */add_(max(t0-1.6,low+.1),t0-.1,this.lead());add_(max(t0-.1,low+.1),t1+.35,this.low(t1,.30),this.side());add_(t1+.35,b,this.far(t1+.35,b),this.side())}
    else if(kind==='fall'){add_(t0-1.8,t0-.15,this.side(),this.lead());add_(t0-.15,t0+1.5,this.low(t0+.7,.45),this.side());add_(t0+1.5,b,this.far(t0+1.5,b),this.side())}
    else{add_(t0-2.2,t0-.45,this.lead());add_(t0-.45,t1-min(.42,A*.38),this.side());add_(t1-min(.42,A*.38),t1+.46,this.low(t1,.42));add_(t1+.46,b,this.far(t1+.46,b))}
    if(!this.shots.length)this.shots.push({a:a+.05,b:b-.02,...this.behind()[0]})}
  // the best of all the places one could film this stretch from. every one is tried at several moments, and the first good ones are worth a little more. follows him from behind where nothing else can see him
  best(a,b,ways){const n=clamp(Math.ceil((b-a)*6),4,14),Ts=Array.from({length:n},(_,i)=>a+(b-a)*(i+.02)/(n-.96)),L=this.land;let top=null,least=1e9;
    ways.push(this.behind());ways.forEach((w,j)=>w.forEach((q,i)=>{let bad=i*.012*n/4+(j===ways.length-1?.34*n:j*.10*n);for(const T of Ts){if(bad>=least)return;const at=q.at(T),C=this.C(T),s=this.s(T,.1),k=this.way[near(this.way,T)],guess=q.s?.(T)??s;bad+=2.5*min(2,L.stand(at,guess,q.low??.3))+1.3*L.shut(at,C,guess,s,k.cars);for(const c of k.cars)if(hypot(at[0]-c.P[0],at[1]-c.P[1])<3.2&&at[2]<c.P[2]+2.2)bad+=3;for(const m of k.mates)if(hypot(at[0]-m[0],at[1]-m[1],at[2]-m[2]-.9)<1.5)bad+=1.5}
      if(bad<least){least=bad;top=q}}));return{a,b,bad:least/n,...top}}
  // a place on the road's own measure, z over the ground there
  spot(s,u,z){const p=place(this.path,s,u,0);p[2]=this.land.high({s,u,p:this.path.at(s)})+z;return p}
  // rides ahead of him and looks back
  lead(){const o=[],side=this.u(this.clip.t0)>0?-1:1;for(const[D,h]of[[5.2,.75],[6.4,1.0],[7.5,1.5]])for(const x of[side*1.1,-side*1.1,side*2.2,-side*2.2,.25])o.push({name:'lead',s:T=>this.s(T)+D,at:T=>{const s=this.s(T)+D,H=this.land.half(s)-.45,c=RUN.lay?this.u(T):0,m=RUN.lay?centre(this.s(T),c):0,u=clamp(m+(this.u(T)-m)*.6+x,-H,H),z=smoothed(q=>this.spot(q,u,0)[2],s,1.2);const p=place(this.path,s,u,0);p[2]=max(z,this.spot(s,u,0)[2]-.05)+h;return p},wide:3.5,up:.10});return o}
  // beside him, a long lens, at his own pace
  side(){const o=[],T0=(this.clip.t0+this.clip.t1)/2,R=o_=>this.land.room(this.s(T0),o_),first=R(1)>R(-1)?1:-1;for(const out of[7.5,6,9.5,4.6])for(const w of[first,-first])for(const a of[1.6,-1.6,4,0])o.push({name:'side',s:T=>this.s(T)+a,at:T=>{const s=this.s(T)+a,c=this.C(T,.35),u=clamp(this.u(T)*.8+w*out,-this.land.room(s,-1),this.land.room(s,1)),p=place(this.path,s,u,0),g=this.land.high(this.land.find(p[0],p[1],s));p[2]=max(g+.55,c[2]-.15+a*-this.path.at(s).g*.5);return p},wide:2.7,up:.05});return o}
  // on the ground beside where he comes down, very low, and he goes by. ahead: seconds after that until he is level with it
  low(t,ahead){const o=[],v=smooth(this.way,'v',t,.2),s1=this.s(t,.1),u1=this.u(t,.2);for(const more of[2,0,4.5])for(const x of[2.0,-2.0,2.9,-2.9,3.8,-3.8,5.5,-5.5]){const s=s1+v*ahead+more,H=this.land.half(s)+(RUN.GATE&&s>RUN.GATE?0:.9),u=u1+x;if(abs(u)>H+(abs(x)>5?2:0))continue;const at=this.spot(s,u,.42);o.push({name:'low',s:()=>s,at:()=>at,wide:3.1,up:.22,near:.85,low:.25})}return o}
  // far away on the slope or beside the road, the longest lens, and he comes towards it
  far(a,b){const o=[],s1=this.s(b),snow=!!RUN.GATE&&s1>RUN.GATE;for(const[D,z]of snow?[[34,3],[48,6],[26,2],[60,9],[22,6],[5,3],[-12,4]]:[[26,1.7],[38,3.2],[18,1.6],[52,5]])for(const x of snow?[6,-6,13,-13,2,-2]:[1.2,-1.2,3,-3,-.6,.6]){const s=min(s1+D,this.path.len-4,s1+toLip(s1-.1)-2,s1<FINISH-9?FINISH-5:1e9),H=this.land.half(s),u=snow?(RUN.lay?centre(s,this.u(b)):0)+x:(x>0?1:-1)*(H-.4)+x,at=this.spot(s,clamp(u,-this.land.room(s,-1),this.land.room(s,1)),z);o.push({name:'far',s:()=>s,at:()=>at,wide:4.3,up:.35,slowly:.22,low:.8})}return o}
  // beside the edge of the cliff: he comes, and goes out over it
  edge(t){const o=[],s=flights().reduce((a,f)=>abs(f.lip-this.s(t))<abs(a-this.s(t))?f.lip:a,1e9),s_=this.s(t);if(abs(s-s_)>30)return this.side();for(const x of[4.2,-4.2,5.8,-5.8,3,-3])for(const d of[-1.5,-4])o.push({name:'edge',s:()=>s+d,at:(at=>()=>at)(this.spot(s+d,this.u(t,.2)+x,.7)),wide:4.6,up:.4});return o}
  // flies along with him under the wing. o_: 1 beside and a little behind, so that one sees where he is going, -1 ahead of him and lower, with the mountain he came from behind him
  wing(o_){const o=[];for(const w of[1,-1])for(const[a,b,z]of o_>0?[[-13,4,3.2],[-11,7,2.4],[-15,2,4.5]]:[[14,6,-1.5],[11,9,0],[16,3,1.5]])o.push({name:o_>0?'beside':'ahead',s:T=>this.s(T)+a,low:1.6,at:T=>{const s=this.s(T,.4)+a,p=place(this.path,s,this.u(T,.6)+w*b,0),g=this.land.high(this.land.find(p[0],p[1],s));p[2]=max(g+1.8,this.C(T,.4)[2]+z);return p},wide:7.5,up:2.3});return o}
  behind(){return[[4.8,1.9],[6,2.6]].map(([D,h])=>({name:'behind',s:T=>this.s(T)-D,at:T=>{const s=this.s(T)-D,H=this.land.half(s),m=RUN.lay?centre(s,this.u(T)):0,u=clamp(m+(this.u(T)-m)*.7,-H,H),p=this.spot(s,u,0);p[2]=max(p[2]+h,this.C(T,.3)[2]+h-.9);return p},wide:3.2,up:.1}))}
  // the camera at a second of the ride. wide: how many metres to either side of him the picture shows, so a lens for every distance. a picture that is higher than wide shows less at the sides and more above and below
  camera(T,shot,aspect=16/9,t=T){const q=this.shots[shot],at=q.at(T).slice(),k=(T-q.a)/(q.b-q.a||1),c=this.C(T,q.name==='low'?.07:.12),to=[c[0],c[1],c[2]+q.up],d=sub(to,at),D=hypot(...d)||1;let w=q.wide*(1-(q.slowly||.05)*k)/D;w=clamp(w,.10,q.near||.72);w*=(aspect/(16/9))**(aspect<16/9?.45:.7);
    // the hand of whoever films: it drifts a little, and more the longer the lens
    const h=this.calm?0:.0045,F0=nrm(d),R0=nrm(cross(F0,[0,0,1])),U0=cross(R0,F0),F=nrm(add(F0,add(mul(R0,h*(sin(t*1.3)+.6*sin(t*2.9+1))),mul(U0,h*(sin(t*1.1+2)+.5*sin(t*3.7)))))),R=nrm(cross(F,[0,0,1]));return{c:at,R,U:cross(R,F),F,fov:2*atan(w)*180/PI}}
}
const smoothed=(f,s,r)=>(f(s-r)+2*f(s)+f(s+r))/4;
