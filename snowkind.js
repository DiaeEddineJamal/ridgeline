// What kind of snow lies where on the snow course. One answer for everybody: how the board holds and how fast it runs (game.js), what is seen (snow.js), how deep one sinks and how far it throws (tracks.js, powder.js), and what is heard (snow-sound.js)
// that one map drives picture, ride, spray and sound: after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT. where our patches lie, and how they are kept, is our own
// It is worked out once into a table, two metres along the course (ALONG) and half a metre across. the script reads that table, and the card gets the very same one (packed), read with the very same slope between its points: what is seen is what is felt
import {RUN,FINISH,Path,sst,fbm,clamp,mix} from './world.js';
import {flights,flightAt} from './flights.js';
const {abs,min,max,floor,ceil,hypot,sign,sin,cos}=Math,NONE={ice:0,loose:0,deep:0},WIDE=30,DU=.5,ALONG=2,ROWS=WIDE/DU*2+1,EDGE=3.75;
// ---------- where it lies. bends are found on the course itself, so that ice and powder go along when it changes; the rest is placed by hand, so that every one of them can be seen in time and has a way round it
//   ICE    [middle, metres right of the middle of the piste, half its length, half its width]. long, because from a rider's eye 30 m of it are a finger's breadth high. they lie where everybody brakes and nobody's new snow stays: on the steep straights and along the inner line of the bends
//   LANES  powder: [from, to, side (1 right), how much of the piste it takes there, metres]. along both edges it always lies, and on the inside of a bend it is wide: that is the short way, and the slow one
const lines=()=>{const p=new Path(),{GATE:G,LIP:E,LAND:L}=RUN,ice=[],lanes=[],bends=[];let b=null;for(let s=G+30;s<FINISH;s+=2){if(flightAt(s))continue;const k=p.at(s).k;if(abs(k)>.004){if(!b)b={a:s,o:sign(k)};b.b=s}else if(b){if(b.b-b.a>24)bends.push(b);b=null}}
  const clear=(s,l)=>(RUN.RAMPS||[]).every(r=>s-l>r.s+r.len+34||s+l<r.s-24||0)&&flights().every(f=>s+l<f.lip-22||s-l>f.land+18),put=(s,u,l,w)=>{if(clear(s,l)||abs(u)-w>3.6)ice.push([s,u,l,w])};
  if(RUN.KINDS)return told(bends,ice,lanes,put,clear);   // a course that says itself where they lie (peak-mount.js)
  for(const{a,b,o}of bends){const m=(a+b)/2,W=(RUN.wider?.(m)||0)+EDGE;put(m+4,o*W*.36,(b-a)*.27,2.3);lanes.push([a-22,b+16,o,W*.52])}
  put(G+100,-3.4,17,2.6);put(G+252,-4.2,18,2.5);put(G+462,5.6,18,2.0);put(E-42,-3.6,15,2.4);put(L+72,5.0,20,3.1);put(L+232,-4.6,20,2.9);put(L+296,3.8,17,2.7);put(L+356,-3.8,18,2.8);put(L+436,3.9,18,2.7);put(L+588,3.4,18,2.7);
  // a drift across the piste now and then: a soft tongue one can cut through or go round
  const tongues=[[G+178,3.8,15,2.0],[G+440,-6.4,20,2.2],[L+118,-5,16,2.6],[L+262,5.6,14,2.2]];return{ice,lanes,tongues}};
// bends: on the inside powder, wide. the rest out of RUN.KINDS: ice, tongues, and where the powder at both edges is wider than elsewhere
const told=(bends,ice,lanes,put,clear)=>{const K=RUN.KINDS;for(const{a,b,o}of bends){const W=(RUN.wider?.((a+b)/2)||0)+EDGE;lanes.push([a-22,b+16,o,W*.46])}for(const q of K.ice)if(clear(q[0],q[2])||abs(q[1])-q[3]>3.6)ice.push(q);for(const[a,b,w]of K.wide)for(const o of[-1,1])lanes.push([a,b,o,3+w]);return{ice,lanes,tongues:K.tongues}};
// how much ice and how much powder. n makes their outlines ragged, along the course more than across it
const patch=(q,s,u,n)=>{const x=(s-q[0])/q[2],y=(u-q[1]-.9*sin((s-q[0])/q[2]*1.9))/q[3],r=hypot(x,y);return r>1.7?0:sst(-.10,.14,1-r+.34*n)};
const work=(P,s,u,wide)=>{const a=abs(u),D=RUN.drop?.(s)||0,floor_=flightAt(s)?sst(.25,1.8,D):0;if(floor_>=1||a>wide+3)return[0,1];
  const n=fbm(s/11,u/3.2+17,3),m=fbm(s/19+40,u/7+sign(u)*9,3);let ice=0,loose=0;for(const q of P.ice)if(abs(s-q[0])<q[2]*1.8)ice=max(ice,patch(q,s,u,n));for(const q of P.tongues)if(abs(s-q[0])<q[2]*1.8)loose=max(loose,patch(q,s,u,m));
  // the lane along the edge: two to three metres, wide inside a bend. at the run-out of the flight, where all is as wide as the valley, it keeps to its edge
  let take=2.3+1.5*m;for(const[f,t,o,w]of P.lanes)if(o===sign(u))take=max(take,mix(0,w+1.2*m,sst(f,f+26,s)*(1-sst(t-26,t,s))));loose=max(loose,sst(wide-take-.45,wide-take+.55,a)*sst(RUN.GATE+14,RUN.GATE+40,s));
  // a ramp, the way up to it and where one comes down stay groomed, or nobody could tell what he lands on
  for(const r of RUN.RAMPS||[]){const k=sst(r.s-26,r.s-14,s)*(1-sst(r.s+r.len+22,r.s+r.len+36,s))*(1-sst(r.w+.4,r.w+1.6,a));ice*=1-k;loose*=1-k}
  ice*=1-sst(wide-.9,wide-.2,a);loose=max(loose*(1-ice),floor_);return[ice*(1-floor_),loose]};
let T=null;
// S0: its first metre, n: how many of them, d: ice and loose of every point, one row of 121 for every ds metres
export const table=()=>{if(T?.run===RUN)return T;if(!RUN.GATE)return null;const S0=floor(RUN.GATE)-2,n=ceil((FINISH+130-S0)/ALONG),d=new Float32Array(n*ROWS*2),P=lines();for(let i=0;i<n;i++){const s=S0+i*ALONG,wide=(RUN.wider?.(s)||0)+EDGE;for(let j=0;j<ROWS;j++){const[a,b]=s<RUN.GATE?NIL:work(P,s,j*DU-WIDE,wide);d[(i*ROWS+j)*2]=a;d[(i*ROWS+j)*2+1]=b}}return T={run:RUN,S0,ds:ALONG,n,d,...P}};
const NIL=[0,0],look=(t,s,u,k)=>{const x=clamp((s-t.S0)/ALONG,0,t.n-1.001),y=clamp((u+WIDE)/DU,0,ROWS-1.001),i=floor(x),j=floor(y),f=x-i,g=y-j,o=(i*ROWS+j)*2+k,R=ROWS*2,d=t.d;return(d[o]*(1-g)+d[o+2]*g)*(1-f)+(d[o+R]*(1-g)+d[o+R+2]*g)*f};
// s: metre of the course, u: metres to the right of its middle.   ice: 0 to 1, blue and hard, the edge slips.   loose: 0 to 1, powder, it slows, holds and flies high.   deep: metres one can sink in at most
export const snowAt=(s,u)=>{if(!RUN.GATE||!(s>=RUN.GATE))return NONE;const t=table(),ice=look(t,s,u,0),loose=look(t,s,u,1);return{ice,loose,deep:max(.004,.02*(1-ice)+.17*loose)}};
// how far a board rides below the top of the snow, metres. v: the faster, the higher it floats
export const sink=(s,u,v=16)=>.062*sst(.25,.95,snowAt(s,u).loose)*(1.2-.5*clamp(v/30,0,1));
// board and rider lower by that much, both at once, so that his feet never leave it. R: the class Ride (game.js): root() is where everybody else learns where he is. eased by the ride's own clock, for the edge of a drift is no kerb
export const sinking=R=>{const root=R.prototype.root;R.prototype.root=function(){const q=root.call(this);if(!RUN.GATE||this.s<RUN.GATE||this.fall)return q;const up=this.air||this.wing||this.y>.03,t=this.time,k=this.sunk??=[0,t],dt=t-k[1];if(dt!==0){const to=up?0:sink(this.s,this.u,this.v);k[0]=dt<0||dt>.3?to:k[0]+(to-k[0])*(1-Math.exp(-dt*(up?9:16)));k[1]=t}if(k[0]>1e-4){q.P=[q.P[0],q.P[1],q.P[2]-k[0]];q.m[14]-=k[0]}return q}};
// ---------- the same table for the card: strips of STRIP places one under the other, so that it fits into the smallest picture there is (tracks.js lays it behind its windows). ice, loose, how the loose snow rises to the right and ahead, a metre
export const STRIP=1000;
export const packed=(levels=4)=>{const t=table(),k=ceil(t.n/STRIP),w=STRIP+4,h=k*(ROWS+3),out=[];let d=new Float32Array(w*h*4);const g=(i,j,c)=>t.d[(clamp(i,0,t.n-1)*ROWS+clamp(j,0,ROWS-1))*2+c];
  for(let q=0;q<k;q++)for(let j=-1;j<ROWS+2;j++)for(let x=0;x<w;x++){const i=q*STRIP+x-1,o=((q*(ROWS+3)+j+1)*w+x)*4;d[o]=g(i,j,0);d[o+1]=g(i,j,1);d[o+2]=(g(i,j+1,1)-g(i,j-1,1))/(2*DU);d[o+3]=(g(i+1,j,1)-g(i-1,j,1))/2/ALONG}
  for(let l=0,W=w,H=h;l<levels;l++){out.push({w:W,h:H,d});const a=W>>1,b=H>>1,e=new Float32Array(a*b*4);for(let y=0;y<b;y++)for(let x=0;x<a;x++)for(let c=0;c<4;c++)e[(y*a+x)*4+c]=(d[(y*2*W+x*2)*4+c]+d[(y*2*W+x*2+1)*4+c]+d[((y*2+1)*W+x*2)*4+c]+d[((y*2+1)*W+x*2+1)*4+c])/4;d=e;W=a;H=b}return out};
const f1=x=>x.toFixed(1);
// kind_(s and u, how much one dot covers): the same as snowAt, x: ice, y: loose, z, w: how the loose snow rises across and along
export const KIND=()=>{const t=table();return/*wgsl*/`
fn kind_(su:vec2f,px:f32)->vec4f{let x=clamp((su.x-${f1(t.S0)})/${f1(ALONG)},0.,${f1(t.n-1)});let k=floor(x/${f1(STRIP)});let y=clamp(su.y/${f1(DU)}+${f1(WIDE/DU)},0.,${f1(ROWS-1)});return textureSampleLevel(tSea,sW,(vec2f(x-k*${f1(STRIP)},y+k*${f1(ROWS+3)})+1.5)/f32(textureDimensions(tSea).x),i32(textureNumLayers(tSea))-1,clamp(log2(max(px,1e-3)),0.,3.))*step(${f1(RUN.GATE)},su.x);}
`};
