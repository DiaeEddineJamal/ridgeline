// What kind of snow lies where on the snow course. One answer for everybody: how the board holds and how fast it runs (game.js), what is seen (snow.js), how deep one sinks and how far it throws (tracks.js, powder.js), and what is heard (snow-sound.js)
// that one map drives picture, ride, spray and sound: after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT. where our patches lie, and how they are kept, is our own
// It is worked out once into a table, two metres along the course (ALONG) and half a metre across. the script reads that table, and the card gets the very same one (packed), read with the very same slope between its points: what is seen is what is felt
import {RUN,FINISH,Path,sst,fbm,clamp,mix} from './world.js';
import {flights,flightAt} from './flights.js';
import {Lean} from './lean.js';
import {LANES,mid,insideOf,lane,on as laneOn,at as onLane,BAND} from './peak-ways.js';
const {abs,min,max,floor,ceil,hypot,sign,sin,cos,exp}=Math,NONE={ice:0,loose:0,deep:0},WIDE=30,DU=.5,ALONG=2,ROWS=WIDE/DU*2+1,EDGE=3.75;
// ---------- where it lies. bends are found on the course itself, so that ice and powder go along when it changes; the rest is placed by hand, so that every one of them can be seen in time and has a way round it
//   ICE    [middle, metres right of the middle of the piste, half its length, half its width]. long, because from a rider's eye 30 m of it are a finger's breadth high. they lie where everybody brakes and nobody's new snow stays: on the steep straights and along the inner line of the bends
//   LANES  powder: [from, to, side (1 right), how much of the piste it takes there, metres]. along both edges it always lies, and on the inside of a bend it is wide: that is the short way, and the slow one
const lines=()=>{const p=new Path(),{GATE:G,LIP:E,LAND:L}=RUN,ice=[],lanes=[],bends=[];let b=null;for(let s=G+30;s<FINISH;s+=2){if(flightAt(s))continue;const k=p.at(s).k+(RUN.LANES?onLane(LANES[0],s,4):0);if(abs(k)>.004){if(!b)b={a:s,o:sign(k)};b.b=s}else if(b){if(b.b-b.a>24)bends.push(b);b=null}}
  const clear=(s,l)=>(RUN.RAMPS||[]).filter(r=>!r.r).every(r=>s-l>r.s+r.len+34||s+l<r.s-24||0)&&flights().every(f=>s+l<f.lip-22||s-l>f.land+18),put=(s,u,l,w)=>{if(clear(s,l)||abs(u)-w>3.6)ice.push([s,u,l,w])};
  if(RUN.KINDS)return told(bends,ice,lanes,put,clear);   // a course that says itself where they lie (peak-mount.js)
  for(const{a,b,o}of bends){const m=(a+b)/2,W=(RUN.wider?.(m)||0)+EDGE;put(m+4,o*W*.36,(b-a)*.27,2.3);lanes.push([a-22,b+16,o,W*.52])}
  put(G+100,-3.4,17,2.6);put(G+252,-4.2,18,2.5);put(G+462,5.6,18,2.0);put(E-42,-3.6,15,2.4);put(L+72,5.0,20,3.1);put(L+232,-4.6,20,2.9);put(L+296,3.8,17,2.7);put(L+356,-3.8,18,2.8);put(L+436,3.9,18,2.7);put(L+588,3.4,18,2.7);
  // a drift across the piste now and then: a soft tongue one can cut through or go round
  const tongues=[[G+178,3.8,15,2.0],[G+440,-6.4,20,2.2],[L+118,-5,16,2.6],[L+262,5.6,14,2.2]];return{ice,lanes,tongues}};
// bends: on the inside powder, wide. the rest out of RUN.KINDS: ice, tongues, and where the powder at both edges is wider than elsewhere
const told=(bends,ice,lanes,put,clear)=>{const K=RUN.KINDS;for(const{a,b,o}of bends){const W=(RUN.wider?.((a+b)/2)||0)+EDGE;lanes.push([a-22,b+16,o,W*.46])}for(const q of K.ice)if(clear(q[0],q[2])||abs(q[1])-q[3]>3.6)ice.push(q);for(const[a,b,w]of K.wide)for(const o of[-1,1])lanes.push([a,b,o,3+w]);return{ice,lanes,tongues:K.tongues}};
// how much ice and how much powder. n makes their outlines ragged, along the course more than across it
const patch=(q,s,u,n)=>{const x=(s-q[0])/q[2],y=(u-q[1]-.9*sin((s-q[0])/q[2]*1.9))/q[3],r=hypot(x,y);return r>1.7?0:sst(-.10,.14,1-r+.34*n)};
// the floor of a valley under a flight is ridden by whoever comes down early or lets go of the wing: a lane as wide as three pistes lies packed down its middle, soft snow only at its sides, so that nobody crawls there. LANE: half its width, metres
const LANE=20,valley=(s,u)=>sst(-1.1,1.3,abs(u-1.8*sin(s/47))-LANE-2.6*fbm(s/23+7,u/9+31,3));
const work=(P,s,u,wide)=>{const a=abs(u),D=RUN.drop?.(s)||0,below=flightAt(s)?sst(.25,1.8,D):0,floor_=below?below*valley(s,u):0;if(below>=1)return[0,floor_];if(a>wide+3)return RUN.lay?open(s,u+mid(s)):[0,1];
  const n=fbm(s/11,u/3.2+17,3),m=fbm(s/19+40,u/7+sign(u)*9,3);let ice=0,loose=0;for(const q of P.ice)if(abs(s-q[0])<q[2]*1.8)ice=max(ice,patch(q,s,u,n));for(const q of P.tongues)if(abs(s-q[0])<q[2]*1.8)loose=max(loose,patch(q,s,u,m));
  // the lane along the edge: two to three metres, wide inside a bend. at the run-out of the flight, where all is as wide as the valley, it keeps to its edge
  let take=2.3+1.5*m;for(const[f,t,o,w]of P.lanes)if(o===sign(u))take=max(take,mix(0,w+1.2*m,sst(f,f+26,s)*(1-sst(t-26,t,s))));loose=max(loose,sst(wide-take-.45,wide-take+.55,a)*sst(RUN.GATE+14,RUN.GATE+40,s));
  // a ramp, the way up to it and where one comes down stay groomed, or nobody could tell what he lands on
  for(const r of RUN.RAMPS||[]){if(r.r)continue;const k=sst(r.s-26,r.s-14,s)*(1-sst(r.s+r.len+22,r.s+r.len+36,s))*(1-sst(r.w+.4,r.w+1.6,r.o===undefined?a:abs(u-r.o)));ice*=1-k;loose*=1-k}
  ice*=1-sst(wide-.9,wide-.2,a);loose=max(loose*(1-ice)*(1-below),floor_);return[ice*(1-below),loose]};
// ---------- the open mountain, away from the middle lane: powder, but for the lanes at the sides, which are groomed, and for what the wind, the ice and the rock have made of it (RUN.what, peak-ground.js)
const LIES=[[0,1],[0,.05],[.10,.30],[.86,0],[.25,.05],[0,.85],[.12,.34]];
export const open=(s,u)=>{const k=LIES[RUN.what(s,u)]||LIES[0];let ins=-99,id='';for(const l of LANES)if(l.r&&laneOn(l,s)){const i=onLane(l,s,1)-abs(u-onLane(l,s,0));if(i>ins){ins=i;id=l.id}}const n=ins>-4?1.1*fbm(s/19+40,u/7+9,3):0,g=sst(-1.0,1.3,ins-.6+n),c=(id==='crest'||id==='high')&&k[1]>.2&&k[1]<.5?.8:0;return[mix(k[0],k[0]*c,g),mix(k[1],k[1]*c+.02,g)]};
// the same as a table of its own, wide and coarse, for the script and for the card: every four metres along and two and a half across. of each: loose less ice, how far to the right the middle lane lies, metres inside the nearest lane, metres to the right of its middle
const CS=4,CU=2.5,CR=2*BAND/CU+1,CROW=560;let C_=null;
export const coarse=()=>{if(C_?.run===RUN&&C_.of===RUN.grounds?.())return C_;const S0=floor(RUN.GATE)-4,n=ceil((FINISH+130-S0)/CS),d=new Float32Array(n*CR*4);for(let i=0;i<n;i++){const s=S0+i*CS,c=mid(s);for(let j=0;j<CR;j++){const u=j*CU-BAND,q=lane(s,u),o=(i*CR+j)*4,[a,b]=open(s,u);d[o]=b-a;d[o+1]=c;d[o+2]=max(-40,q.ins);d[o+3]=clamp(u-q.c,-60,60)}}return C_={run:RUN,of:RUN.grounds?.(),S0,n,d}};
const far=(s,u)=>{const t=coarse(),x=clamp((s-t.S0)/CS,0,t.n-1.001),y=clamp((u+BAND)/CU,0,CR-1.001),i=floor(x),j=floor(y),f=x-i,g=y-j,o=(i*CR+j)*4,R=CR*4,d=t.d,k=(d[o]*(1-g)+d[o+4]*g)*(1-f)+(d[o+R]*(1-g)+d[o+R+4]*g)*f;return[max(0,-k),max(0,k)]};
let T=null;
// S0: its first metre, n: how many of them, d: ice and loose of every point, one row of 121 for every ds metres
export const table=()=>{if(T?.run===RUN&&T.of===RUN.grounds?.())return T;if(!RUN.GATE)return null;const S0=floor(RUN.GATE)-2,n=ceil((FINISH+130-S0)/ALONG),d=new Float32Array(n*ROWS*2),P=lines();for(let i=0;i<n;i++){const s=S0+i*ALONG,wide=(RUN.wider?.(s)||0)+EDGE;for(let j=0;j<ROWS;j++){const[a,b]=s<RUN.GATE?NIL:work(P,s,j*DU-WIDE,wide);d[(i*ROWS+j)*2]=a;d[(i*ROWS+j)*2+1]=b}}return T={run:RUN,of:RUN.grounds?.(),S0,ds:ALONG,n,d,...P}};
const NIL=[0,0],look=(t,s,u,k)=>{const x=clamp((s-t.S0)/ALONG,0,t.n-1.001),y=clamp((u+WIDE)/DU,0,ROWS-1.001),i=floor(x),j=floor(y),f=x-i,g=y-j,o=(i*ROWS+j)*2+k,R=ROWS*2,d=t.d;return(d[o]*(1-g)+d[o+2]*g)*(1-f)+(d[o+R]*(1-g)+d[o+R+2]*g)*f};
// s: metre of the course, u: metres to the right of its middle.   ice: 0 to 1, blue and hard, the edge slips.   loose: 0 to 1, powder, it slows, holds and flies high.   deep: metres one can sink in at most
export const snowAt=(s,u)=>{if(!RUN.GATE||!(s>=RUN.GATE))return NONE;const t=table(),x=RUN.lay?u-mid(s):u,[ice,loose]=abs(x)>29?far(s,u):[look(t,s,x,0),look(t,s,x,1)];return{ice,loose,deep:max(.016,.16*(1-ice)*(1-loose)+.42*loose)}};
// how far a board rides below the top of the snow, metres: 6 to 9 cm where it is groomed, 17 to 29 in loose snow, nothing on ice. v: the faster, the higher it planes. one number for the rider, the track he leaves (tracks.js) and the shape of the snow round him (deep.js)
export const depthOf=(loose,ice,v)=>{const p=sst(4,24,v);return mix(.088-.026*p,.29-.12*p,sst(.12,.90,loose))*(1-ice)+.002};
export const sink=(s,u,v=16)=>{const k=snowAt(s,u);return k===NONE?0:depthOf(k.loose,k.ice,v)};
// what the snow does to a board, for the ride (carve.js). depth: metres it lies in it. drag: m/s2 it is slowed by, for loose snow has to be pushed aside: most while he is slow and deep, little once he planes. lift: 0 to 1, how much of him the snow carries by his speed. push: m/s2 to the side for every radian the board stands across, as long as it has a wall of snow to lean on. soft: seconds a blow is drawn out over
export const feel=(s,u,v)=>{const k=snowAt(s,u);if(k===NONE)return{depth:0,drag:0,lift:0,push:0,soft:0};const depth=depthOf(k.loose,k.ice,v),lift=sst(4,24,v)*k.loose;return{depth,drag:(1-k.ice)*(2.6*max(0,depth-.06)*(1-.45*lift)+.0009*v*v*depth)*4,lift,push:26*max(0,depth-.02),soft:.02+.55*depth}};
// the tracks somebody has already left, as the ride feels them: how high the snow stands at s, u against what lies round it (metres, below 0 in the bed) and how steep it is across. one list for every metre of the course. add() while he rides on it, felt() before that
export class Ruts{constructor(){this.at=new Map()}clear(){this.at.clear()}add(s,u,w,d,t){const k=floor(s),l=this.at.get(k);if(!l)this.at.set(k,[[u,w,d,t]]);else if(t-l.at(-1)[3]>1){l.push([u,w,d,t]);if(l.length>6)l.shift()}}
  felt(s,u,t){let h=0,slope=0;for(const[c,w,d,b]of this.at.get(floor(s))||[]){if(t-b<1.5)continue;const f=x=>{const a=abs(x-c)/w;return d*(.45*exp(-(((a-1.28)/.24)**2))-(1-sst(.6,1.05,a)))},y=f(u);if(abs(y)>abs(h)){h=y;slope=(f(u+.03)-f(u-.03))/.06}}return{h,slope}}}
// board and rider lower by that much, both at once, so that his feet never leave it. R: the class Ride (game.js): root() is where everybody else learns where he is. eased by the ride's own clock, for the edge of a drift is no kerb
export const sinking=R=>{const root=R.prototype.root;R.prototype.root=function(){const q=root.call(this);if(!RUN.GATE||this.s<RUN.GATE||this.fall)return q;const up=this.air||this.wing||this.y>.03,t=this.time,k=this.sunk??=[0,t,0,0,0],dt=t-k[1];if(dt!==0){const jump=dt<0||dt>.3;
  // he comes down: the longer he was in the air, the deeper the snow gives, and it lets him up again within half a second
  if(jump)k[2]=k[3]=0;else if(up)k[2]+=dt;else{if(k[2]>.25)k[3]=min(1.6,k[2]);k[2]=0;k[3]*=Math.exp(-dt*3.2)}const n=up?0:sink(this.s,this.u,this.v),to=n*(1+.85*k[3]);const w=up?13:k[3]>.1?14:8.5;if(jump){k[0]=to;k[4]=0}else{const q=new Lean(k[0],k[4]);q.step(to,dt,w,mix(.98,.46,up?0:snowAt(this.s,this.u).loose));k[0]=max(0,q.x);k[4]=q.v}/* he sinks in softly, as fast as the snow lets him: on the piste without swinging over, in powder he comes up again and floats, once or twice */k[1]=t}if(k[0]>1e-4){q.P=[q.P[0],q.P[1],q.P[2]-k[0]];q.m[14]-=k[0]}return q}};
// ---------- the same table for the card: strips of STRIP places one under the other, so that it fits into the smallest picture there is (tracks.js lays it behind its windows). ice, loose, how the loose snow rises to the right and ahead, a metre
export const STRIP=1000;
export const packed=(levels=4)=>{const t=table(),k=ceil(t.n/STRIP),w=STRIP+4,h=k*(ROWS+3),out=[];let d=new Float32Array(w*h*4);const g=(i,j,c)=>t.d[(clamp(i,0,t.n-1)*ROWS+clamp(j,0,ROWS-1))*2+c];
  for(let q=0;q<k;q++)for(let j=-1;j<ROWS+2;j++)for(let x=0;x<w;x++){const i=q*STRIP+x-1,o=((q*(ROWS+3)+j+1)*w+x)*4;d[o]=g(i,j,0);d[o+1]=g(i,j,1);d[o+2]=(g(i,j+1,1)-g(i,j-1,1))/(2*DU);d[o+3]=(g(i+1,j,1)-g(i-1,j,1))/2/ALONG}
  for(let l=0,W=w,H=h;l<levels;l++){out.push({w:W,h:H,d});const a=W>>1,b=H>>1,e=new Float32Array(a*b*4);for(let y=0;y<b;y++)for(let x=0;x<a;x++)for(let c=0;c<4;c++)e[(y*a+x)*4+c]=(d[(y*2*W+x*2)*4+c]+d[(y*2*W+x*2+1)*4+c]+d[((y*2+1)*W+x*2)*4+c]+d[((y*2+1)*W+x*2+1)*4+c])/4;d=e;W=a;H=b}return out};
export const packedFar=(levels=4)=>{if(!RUN.lay)return[];const t=coarse(),k=ceil(t.n/STRIP),w=STRIP+4,h=k*(CR+3),out=[];let d=new Float32Array(w*h*4);for(let q=0;q<k;q++)for(let j=-1;j<CR+2;j++)for(let x=0;x<w;x++){const a=(clamp(q*STRIP+x-1,0,t.n-1)*CR+clamp(j,0,CR-1))*4,o=((q*(CR+3)+j+1)*w+x)*4;for(let c=0;c<4;c++)d[o+c]=t.d[a+c]}
  for(let l=0,W=w,H=h;l<levels;l++){out.push({w:W,h:H,d,y:CROW>>l});const a=W>>1,b=H>>1,e=new Float32Array(a*b*4);for(let y=0;y<b;y++)for(let x=0;x<a;x++)for(let c=0;c<4;c++)e[(y*a+x)*4+c]=(d[(y*2*W+x*2)*4+c]+d[(y*2*W+x*2+1)*4+c]+d[((y*2+1)*W+x*2)*4+c]+d[((y*2+1)*W+x*2+1)*4+c])/4;d=e;W=a;H=b}return out};
const f1=x=>x.toFixed(1);
// kind_(s and u, how much one dot covers): the same as snowAt, x: ice, y: loose, z, w: how the loose snow rises across and along
export const KIND=()=>{const t=table(),all=!!RUN.lay,w=all&&coarse();return/*wgsl*/`
${all?`const GATEM_=${f1(RUN.GATE)};
// the open mountain: loose less ice, where the middle lane lies, metres inside the nearest lane, metres to the right of its middle
fn lanes_(su:vec2f,px:f32)->vec4f{let x=clamp((su.x-${f1(w.S0)})/${f1(CS)},0.,${f1(w.n-1)});let k=floor(x/${f1(STRIP)});let y=clamp((su.y+${f1(BAND)})/${f1(CU)},0.,${f1(CR-1)});return textureSampleLevel(tSea,sW,(vec2f(x-k*${f1(STRIP)},y+k*${f1(CR+3)}+${f1(CROW)})+1.5)/f32(textureDimensions(tSea).x),i32(textureNumLayers(tSea))-1,clamp(log2(max(px/3.,1e-3)),0.,3.));}
fn kind_(su:vec2f,px:f32)->vec4f{let w=lanes_(su,px);let v=su.y-w.y;if(abs(v)>28.6){return vec4f(max(-w.x,0.),max(w.x,0.),0.,0.)*step(${f1(RUN.GATE)},su.x);}return kindly_(vec2f(su.x,v),px);}`:''}
fn ${all?'kindly_':'kind_'}(su:vec2f,px:f32)->vec4f{let x=clamp((su.x-${f1(t.S0)})/${f1(ALONG)},0.,${f1(t.n-1)});let k=floor(x/${f1(STRIP)});let y=clamp(su.y/${f1(DU)}+${f1(WIDE/DU)},0.,${f1(ROWS-1)});return textureSampleLevel(tSea,sW,(vec2f(x-k*${f1(STRIP)},y+k*${f1(ROWS+3)})+1.5)/f32(textureDimensions(tSea).x),i32(textureNumLayers(tSea))-1,clamp(log2(max(px,1e-3)),0.,3.))*step(${f1(RUN.GATE)},su.x);}
// how wild the snow looks at su, deep: as the land says. on the floor of a valley the packed lane down the middle is none of that
fn wilds_(su:vec2f,deep:f32)->f32{if(${flights().map(f=>`(su.x>${f1(f.lip)}&&su.x<${f1(f.land)})`).join('||')||'false'}){return deep*smoothstep(.12,.80,kind_(su,.5).y);}return deep;}
`};
