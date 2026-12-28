// What is ridden into the snow. The tracks are kept as strokes, each from where a board was to where it is, and drawn afresh into a few square pictures that travel along with the camera: which way the snow leans there, how high it stands, and how much of it is touched (snow.js: trk).
// Nothing is painted over what is already there and nothing is moved about in the picture, so a track is as sharp after a minute as at first, however far the window has gone.
// after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: src/world/tracks.ts, patches.ts, wear.ts and src/game/wake.ts. new here: strokes that join without a seam and change width along the way, one board that lies flat, on its edge or across, wind that fills them
import {snowAt,packed,packedFar,KIND,depthOf} from './snowkind.js';
import {dug} from './powder.js';
import {Drifts,LAID,pieces,PIECE,REACH as R_} from './drifts.js';
const {min,max,abs,sin,cos,hypot,floor,round,ceil,exp,atan2,sign,PI,log2}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
// size: dots a side. span: metres across, ahead: how far before the camera its middle lies, turn: drawn every so many pictures
export const WINDOWS=[{span:22,ahead:8,turn:1},{span:72,ahead:28,turn:2},{span:380,ahead:120,turn:6}],ALONE=[{span:40,ahead:15,turn:1}],STROKE=16,CAP=6144,CHUNK=64,GAP=.32,PATCH=12.288;
export const HEAD_TEXT=/*wgsl*/`
struct Win{w:vec4f,t:vec4f}; // w: middle x, y, metres across, metres to a dot. t: time, after how many seconds wind has half filled a track (0: never), 1 in the finest window, the first sheet of what is worn
@group(0) @binding(0) var<uniform> q:Win;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var sh:texture_2d_array<f32>;
const TAU=6.2831853;
fn sqr(x:f32)->f32{return x*x;}
fn hash3(p:vec2f)->vec3f{return fract(sin(vec3f(dot(p,vec2f(127.1,311.7)),dot(p,vec2f(269.5,183.3)),dot(p,vec2f(113.5,271.9))))*43758.5453);}
fn hash1(p:vec2f)->f32{return fract(sin(dot(p,vec2f(127.1,311.7)))*43758.5453);}
// -0.5 to 0.5, smooth
fn uneven(p:vec2f)->f32{let i=floor(p);let f=fract(p);let u=f*f*(3.-2.*f);return mix(mix(hash1(i),hash1(i+vec2f(1.,0.)),u.x),mix(hash1(i+vec2f(0.,1.)),hash1(i+vec2f(1.,1.)),u.x),u.y)-.5;}
fn onto(p:vec2f)->vec4f{let c=(p-q.w.xy)/q.w.z*2.;return vec4f(c.x,-c.y,0.,1.);}`;
// ---------- strokes. a, b: half the width, the depth (metres), how far across it lies (0 to 1, and 2 more for a line that is old), to which side it heaps the snow (-1 left to 1 right), at its start and at its end. h: heading at both ends, metres since the board came down, when it was made
export const STROKES=/*wgsl*/`${HEAD_TEXT}
struct TO{@builtin(position) p:vec4f,@location(0) w:vec2f,@location(1) x:f32,@location(2) r:vec2f,@location(3) m:vec4f,@location(4) l:vec2f,@location(5) @interpolate(flat) old:f32};
// what a board leaves, in metres: half the width of the floor, how broad the wall is that comes down to it, where the bank beside it has its top, and how broad that is. d: how deep. nothing in it is narrower than a dot
fn shape_(w:f32,d:f32,sk:f32)->vec4f{let wall=.034+.72*d+q.w.w*.9;let bk=(.020+.34*d)*(1.+.45*sk)+q.w.w*.6;return vec4f(w,wall,w+.62*wall+.80*bk,bk);}
@vertex fn vs(@builtin(vertex_index) i:u32,@location(0) e:vec4f,@location(1) a:vec4f,@location(2) b:vec4f,@location(3) h:vec4f)->TO{let x=f32((0x32u>>i)&1u);let y=f32((0x2cu>>i)&1u)*2.-1.;var o:TO;o.old=step(1.5,a.z);
 let m=mix(vec4f(a.xy,a.z-2.*o.old,a.w),vec4f(b.xy,b.z-2.*o.old,b.w),x);let hd=mix(h.x,h.y,x);let r=vec2f(cos(hd),-sin(hd));
 // a line narrower than two dots is drawn two dots wide and as much shallower
 let half=max(m.x,q.w.w);let g=shape_(half,m.y,clamp(m.z,0.,1.));let far=g.z+g.w*3.4+.03+.12*m.y+half*.12;let at=mix(e.xy,e.zw,x)+r*y*far;o.p=onto(at);o.w=at;o.x=y*far;o.r=r;o.m=vec4f(half,m.y*m.x/half,m.z,m.w);o.l=vec2f(h.z+distance(e.xy,e.zw)*x,h.w);return o;}
// across a track, x in metres from its middle: a smooth floor, round walls, and the snow it has pushed out as a soft bank, steep inside and drawn out toward the open snow. most of it lies on the side he pushes to, and there the floor is shallower
fn bed_(x:f32,g:vec4f)->f32{return 1.-smoothstep(g.x-.38*g.y,g.x+.62*g.y,abs(x));}
fn rim_(x:f32,g:vec4f)->f32{let a=abs(x)-g.z;return exp(-sqr(a/(g.w*select(1.,1.75,a>0.))));}
fn high(x:f32,g:vec4f,deep:f32,tall:f32,to:f32)->f32{return -bed_(x,g)*deep*(1.-.45*to*clamp(x/g.x,-1.,1.))+rim_(x,g)*tall*max(1.+.95*to*sign(x),.06);}
@fragment fn fs(o:TO)->@location(0) vec4f{let w=o.w;let r=normalize(o.r);let f=vec2f(-r.y,r.x);let sk=clamp(o.m.z,0.,1.);let fine=q.t.z;let oldie=o.old;let d0=o.m.y;
 // its edges wander a little, never in small teeth
 let rag=(uneven(w/.93)*.9+uneven(w/.27)*.6)*(.010+.16*d0)+uneven(w/.075)*(.004+.03*d0)*fine;let broad=1.+(uneven(w/2.3+5.)*.62+uneven(w/.61)*.2)*mix(.22,.8,oldie);let x=o.x+rag*sign(o.x);let half=o.m.x*broad;
 // an old line breaks off here and there where others have crossed it
 let there=mix(1.,smoothstep(-.26,.05,uneven(w/3.1+11.)+uneven(w/.63)*.4),oldie);let age=select(0.,1.-exp(-max(q.t.x-o.l.y,0.)*.693/max(q.t.y,.01)),q.t.y>0.&&oldie<.5);let deep=d0*(1.+.30*uneven(w/1.7))*there*(1.-.75*age);
 var g_=shape_(half,d0,sk);g_.y*=1.+oldie;g_.w*=1.+.6*oldie;let tall=min(deep,.008+.36*deep)*(1.+.55*sk)*(1.+.7*uneven(w/.52+2.))*(1.-.5*oldie);let e=.006+q.w.w*.3;
 var up=high(x,g_,deep,tall,o.m.w);var g=r*((high(x+e,g_,deep,tall,o.m.w)-high(x-e,g_,deep,tall,o.m.w))/(2.*e));let bed=bed_(x,g_);let rim=rim_(x,g_);
 // in deep snow the floor is not pressed flat: it lies in low, soft lumps
 let soft_=smoothstep(.05,.10,d0);up+=deep*soft_*bed*uneven(w/.42)*.16;var on=max(bed,min(rim*1.5,1.));
 if(fine>.5&&oldie<.5){let fresh=1.-age;
  // across: hairlines along the way he goes, and the shudder of the edge every hand's breadth. both only just there: what one sees of a skid is the broad smear and its bank
  let c=sk*bed*fresh;let wide=max(.045,q.w.w*4.);let ph=(dot(w,r)+uneven(w/1.3)*.10)*TAU/wide;let hair=smoothstep(-.20,.35,uneven(vec2f(dot(w,r)/.09,dot(w,f)/1.9)))*c;up+=sin(ph)*.13*wide/TAU*hair;g+=r*(cos(ph)*.13*hair);let sh_=smoothstep(.02,.30,uneven(w/.9+3.)+.10)*c*sk;let ch=(o.l.x+uneven(w/.7)*.16)*TAU/.26+x*9.;up+=sin(ch)*.0016*sh_;g+=f*(cos(ch)*.038*sh_);
  // where he skids some of it falls in clods, on and behind the bank
  let side=max(o.m.w*sign(x),0.);let zone=smoothstep(g_.z-g_.w,g_.z+.5*g_.w,abs(x))*smoothstep(g_.z+g_.w*3.2,g_.z+g_.w,abs(x))*side*max(sk,.62*min(abs(o.m.w)*1.4,1.))*fresh*min(d0*16.,1.);   // and in a turn a little of it, on the side the snow is thrown to
  if(zone>.01){let clump=uneven(w/.31)+uneven(w/.8);for(var k=0;k<2;k++){let pitch=select(.105,.052,k==1);let bent=w+vec2f(uneven(w/(pitch*3.7)),uneven(w/(pitch*3.7)+7.3))*pitch*2.;let c=bent/pitch;let d=hash3(floor(c)+pitch*1000.);let v=fract(c)-(d.xy*.5+.25);let R=(d.z*d.z*.26+.12);let t=step(1.25-.62*zone,fract(d.x*7.7)+clump*.6)*zone;let dome=sqrt(max(R*R-dot(v,v),0.));up+=dome*pitch*.6*t;g-=v/max(dome,.10)*t*step(.001,dome)*.30;}}}
 // it begins softly where he came down, not with a straight cut across whatever lay there
 return vec4f(-g,up,clamp(on,0.,1.)*smoothstep(.0008,.004,d0)*there*max(smoothstep(0.,.55,o.l.x+x*x*.8),oldie));}`;
// ---------- marks of one place: 2 where somebody came down, 3 a boot, 4 a tail of snow behind a pole. e: middle x, y, half its length, half its width.  h: heading, how deep, which mark, a dice
export const MARKS=/*wgsl*/`${HEAD_TEXT}
struct BO{@builtin(position) p:vec4f,@location(0) w:vec2f,@location(1) v:vec2f,@location(2) @interpolate(flat) e:vec4f,@location(3) @interpolate(flat) h:vec4f};
@vertex fn vs(@builtin(vertex_index) i:u32,@location(0) e:vec4f,@location(1) h:vec4f)->BO{let y=vec2f(f32((0x32u>>i)&1u),f32((0x2cu>>i)&1u))*2.-1.;let f=vec2f(sin(h.x),cos(h.x));let r=vec2f(f.y,-f.x);var o:BO;let at=e.xy+(f*y.x*e.z+r*y.y*e.w)*1.6;o.p=onto(at);o.w=at;o.v=y*1.6;o.e=e;o.h=h;return o;}
fn dent(x:f32)->f32{let a=x-1.20;return exp(-sqr(a/select(.17,.27,a>0.)))*.30-(1.-smoothstep(.42,1.08,x));}
@fragment fn fs(o:BO)->@location(0) vec4f{let f=vec2f(sin(o.h.x),cos(o.h.x));let r=vec2f(f.y,-f.x);let v=o.v;let rag=uneven(o.w/.21)*.10+uneven(o.w/.06)*.08;
 if(o.h.z>3.5){let t=clamp((v.x+1.)*.5,0.,1.);let c=v.y/mix(1.,.35,t)+rag;let k=smoothstep(0.,.16,t)*smoothstep(1.,.25,t)*smoothstep(1.,0.,abs(c));return vec4f(r*c*k*3.*o.h.y/o.e.w+f*(t-.3)*k*1.2*o.h.y/o.e.z,k*o.h.y,smoothstep(0.,.2,k));}
 var x=length(v)+rag;if(o.h.z>2.5){let arch=smoothstep(.42,.09,abs(v.x+.19));x=pow(pow(abs(v.x),3.)+pow(abs(v.y)*(1.+arch*.42),3.),1./3.)+rag*.8;}else{x+=uneven(o.w/.34)*.18-uneven(o.w/.06)*.06;}
 let g=(dent(x+.03)-dent(x-.03))/.06*o.h.y;let n=normalize(v+vec2f(1e-5));return vec4f(-(f*n.x/o.e.z+r*n.y/o.e.w)*g,dent(x)*o.h.y,clamp((1.-smoothstep(.8,1.06,x))+exp(-sqr((x-1.22)/.20))*1.4,0.,1.));}`;
// ---------- where a board lies at this moment: pressed in under it, open behind, and in front of it and on the side it pushes to the snow stands up and closes over its nose. drawn last and never kept. e: middle x, y, half its length, half its width.  h: heading, how deep, how far across it slides (-1 left to 1 right), how high the wave before its edge stands (1: as in a plain turn)
export const BOARD=/*wgsl*/`${HEAD_TEXT}
struct AO{@builtin(position) p:vec4f,@location(0) w:vec2f,@location(1) v:vec2f,@location(2) @interpolate(flat) e:vec4f,@location(3) @interpolate(flat) h:vec4f};
@vertex fn vs(@builtin(vertex_index) i:u32,@location(0) e:vec4f,@location(1) h:vec4f)->AO{let y=vec2f(f32((0x32u>>i)&1u),f32((0x2cu>>i)&1u))*2.-1.;let f=vec2f(sin(h.x),cos(h.x));let r=vec2f(f.y,-f.x);var o:AO;o.v=y*(e.zw+.62);let at=e.xy+f*o.v.x+r*o.v.y;o.p=onto(at);o.w=at;o.e=e;o.h=h;return o;}
// n: how its rim wanders. it is as gentle as the net can follow (deep.js), four cells from its foot to its top, or every cell would become a tooth
fn high(v:vec2f,e:vec4f,h:vec4f,n:f32,crest:f32)->vec2f{let c=max(abs(v)-e.zw+e.w,vec2f(0.));let d=length(c)-e.w+n;let at=.07+.32*h.y;let wide=.075+.26*h.y;   // metres outside the rim of the board
 let front=smoothstep(.1,1.,v.x/e.z);let back=smoothstep(-.55,-1.,v.x/e.z);let to=abs(h.z)*smoothstep(-.14,.14,v.y*sign(h.z));
 // the wall begins a finger's breadth inside the edge of the board: so the snow laps over it, and nothing of him lies on top
 let bed=1.-smoothstep(mix(-.050,-.015,back),.034+(.34+.55*front)*h.y,d);let tall=min((.10+.75*h.y)*(.14+.42*front+.62*to*h.w),.06+.72*h.y)*(1.-back)*crest;
 return vec2f(-bed*h.y*(1.-.45*front)+tall*exp(-sqr((d-at)/wide)),max(bed,exp(-sqr((d-at)/(wide+.015)))*(1.-back)*min(1.,.3+front+to)));}
@fragment fn fs(o:AO)->@location(0) vec4f{let f=vec2f(sin(o.h.x),cos(o.h.x));let r=vec2f(f.y,-f.x);let n=uneven(o.w/.85)*(.02+.34*o.h.y)+uneven(o.w/.31)*(.012+.07*o.h.y);let cr=1.+.75*uneven(o.w/.62+9.)+.25*uneven(o.w/.27);let q0=high(o.v,o.e,o.h,n,cr);let e=.012;let sl=vec2f(high(o.v+vec2f(e,0.),o.e,o.h,n,cr).x-q0.x,high(o.v+vec2f(0.,e),o.e,o.h,n,cr).x-q0.x)/e;return vec4f(-(f*sl.x+r*sl.y),q0.x,clamp(q0.y,0.,1.));}`;
// ---------- what many riders have left: baked sheets of 12.3 m, turned, mirrored, stronger and weaker, laid over one another with torn rims, so that no two places are the same. e: middle x, y, which way it points.  h: which sheet, 1 or -1 mirrored, how strong
export const WORN=/*wgsl*/`${HEAD_TEXT}
@group(0) @binding(3) var tSea:texture_2d_array<f32>;@group(0) @binding(4) var sW:sampler;KINDS
struct PO{@builtin(position) p:vec4f,@location(0) v:vec2f,@location(1) @interpolate(flat) e:vec4f,@location(2) @interpolate(flat) h:vec4f,@location(3) su:vec2f};
@vertex fn vs(@builtin(vertex_index) i:u32,@location(0) e:vec4f,@location(1) h:vec4f,@location(2) c:vec4f)->PO{let y=vec2f(f32((0x32u>>i)&1u),f32((0x2cu>>i)&1u))*2.-1.;let r=vec2f(e.w,-e.z);var o:PO;o.p=onto(e.xy+(r*y.x+e.zw*y.y)*${PATCH/2});o.v=y;o.e=e;o.h=h;let to=(r*y.x+e.zw*y.y)*${PATCH/2};o.su=c.xy+vec2f(dot(to,c.zw),dot(to,vec2f(c.w,-c.z)));return o;}
@fragment fn fs(o:PO)->@location(0) vec4f{let v=o.v;let uv=vec2f(v.x*o.h.y,v.y)*.5+.5;let c=textureSampleLevel(sh,s,uv,i32(q.t.w+o.h.x+.5),max(log2(q.w.w/${PATCH}*f32(textureDimensions(sh).x)),0.));let in_=1.-max(abs(v.x),abs(v.y));
 let K=kind_(o.su,.8);let k=smoothstep(.02,.20,in_+(c.b-.5)*.34)*smoothstep(0.,.06,in_)*(1.-smoothstep(.25,.7,K.y+(c.b-.5)*.3))*(1.-.9*smoothstep(.3,.6,K.x));let t=(c.rg-.5)*2.8*.62*o.h.z;let r=vec2f(o.e.w,-o.e.z);return vec4f(r*o.h.y*t.x+o.e.zw*t.y,(c.b-.5)*.2*.62*o.h.z,k)*vec4f(vec3f(.24),.6);}`;
const MIP=/*wgsl*/`@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var o:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8) fn cs(@builtin(global_invocation_id) g:vec3u){let p=vec2i(g.xy)*2;textureStore(o,vec2i(g.xy),(textureLoad(t,p,0)+textureLoad(t,p+vec2i(1,0),0)+textureLoad(t,p+vec2i(0,1),0)+textureLoad(t,p+vec2i(1,1),0))*.25);}`;
export{MIP};
// ---------- strokes and marks, without a graphics card (test/peak.mjs can count them)
export class Ink{
  constructor(){this.data=new Float32Array(CAP*STROKE);this.box=new Float32Array(CAP/CHUNK*4);this.head=0;this.pens=new Map();this.from=CAP;this.to=0;this.marks=[]}
  clear(){this.pens.clear();this.head=0;this.from=CAP;this.to=0;this.box.fill(0);this.marks.length=0}
  // a board at x, y. w: half the width of what touches, d: how deep, k: how far across (0 to 1), o: side it heaps to. a stroke is written when it has gone GAP metres, and hangs on to the one before
  press(id,x,y,w,d,k,o,t,loose=0,h0=0){let p=this.pens.get(id);if(!p||p.up||hypot(x-p.x,y-p.y)>6){const air=p?.up?t-p.t:0;if(air>.5&&hypot(x-p.x,y-p.y)<80)this.marks.push([x,y,.80+.35*loose+.10*min(air,2),.46+.26*loose+.08*min(air,2),h0,min(.17,.085+air*.03)+.17*loose,2,0]);this.pens.set(id,{x,y,w,d:0,k,o,h:null,l:0,t});return}
    const dx=x-p.x,dy=y-p.y,l=hypot(dx,dy);if(l<GAP)return;let h=atan2(dx,dy);if(p.h===null)p.h=h;h=p.h+atan2(sin(h-p.h),cos(h-p.h));
    // the heading at the joint lies between the two strokes: both ends of the seam are the same line. the last stroke is written once more, with its end set right
    const joint=(p.h+h)/2;if(p.at!==undefined&&this.data[p.at*STROKE+15]===p.born){this.data[p.at*STROKE+13]=joint;this.touch(p.at)}
    const i=this.head++%CAP;this.data.set([p.x,p.y,x,y,p.w,p.d,p.k,p.o,w,d,k,o,p.at===undefined?h:joint,h,p.l,t],i*STROKE);this.touch(i);Object.assign(p,{x,y,w,d,k,o,h,l:p.l+l,t,at:i,born:this.data[i*STROKE+15]})}
  lift(id,t){const p=this.pens.get(id);if(p&&!p.up){p.up=true;p.t=t}}
  touch(i){this.from=min(this.from,i);this.to=max(this.to,i+1);const c=floor(i/CHUNK),b=this.box,o=c*4,a=c*CHUNK,e=min(a+CHUNK,min(this.head,CAP));b[o]=b[o+1]=1e9;b[o+2]=b[o+3]=-1e9;for(let j=a;j<e;j++){const q=j*STROKE,D=this.data,m=max(D[q+4],D[q+8])*1.4+max(D[q+5],D[q+9])*2.6+.22;b[o]=min(b[o],D[q]-m,D[q+2]-m);b[o+1]=min(b[o+1],D[q+1]-m,D[q+3]-m);b[o+2]=max(b[o+2],D[q]+m,D[q+2]+m);b[o+3]=max(b[o+3],D[q+1]+m,D[q+3]+m)}}
  // which runs of strokes a window needs, oldest first, so that who comes later rides over who came before
  runs(x,y,half,go){const n=min(this.head,CAP),c=ceil(n/CHUNK),first=this.head>CAP?floor(this.head%CAP/CHUNK):0;for(let j=0;j<c;j++){const k=(first+j)%c,o=k*4,b=this.box;if(b[o]>x+half||b[o+2]<x-half||b[o+1]>y+half||b[o+3]<y-half)continue;go(k*CHUNK,min(n,k*CHUNK+CHUNK)-k*CHUNK)}}}
// what a board does to the snow just now. v: what a view of a ride tells (game.js: view). loose: 0 hard piste to 1 deep snow, there it cuts a real trench, up to 15 cm. ice: there an edge leaves a scratch and no more
// flat it is as wide as the board, on its edge a narrow cut that goes deeper, across a broad scraped lane. never less deep than the board rides (depthOf), or he would stand in snow that is not there
export const footprint=(v,loose=0,ice=0)=>{const k=clamp(v.depth),e=clamp(abs(v.lean)*1.35)*(1-k),flat=(1-e)*(1-k),D=depthOf(loose,ice,v.v);return{w:(.128*flat+.050*e)*(1-.45*ice)+mix(.14,.54,k)*k+loose*(.030*flat+.085*e),d:D*(1.02*flat+1.34*e+1.10*k)+(1-ice)*.006*e,k,o:clamp((k>.05?-(v.side||1)*k:0)-sign(v.lean)*e*1.1,-1,1)}};
// the wave of snow that is pushed along before the edge: the more the edge digs out, the higher it stands (powder.js). whoever only creeps along has a low heap before him and no wall
const wave=(v,loose,ice)=>mix(.30,1,sst(2.5,9,v.v))*(.45+.85*dug({speed:v.v,lean:v.lean||0,slip:v.v*abs(sin((v.r.yaw??v.slip??0)-(v.slip||0))),load:min(26,abs(v.acc||0)*(1+2*v.depth)),deep:loose,ice,depth:depthOf(loose,ice,v.v)}).much);
// a body that slides over the snow ploughs a furrow, broad and shallow where it is hard. on: how much of him touches it
export const furrow=(v,loose=0,ice=0)=>{const q=sst(.4,5,v);return{w:.22+.14*loose,d:(.055*(1-ice)+.17*loose+.004)*(.45+.55*q),k:.62,o:0}};
// ---------- what was there before anybody came: seeded, so the same on every ride. path, half(s): half the width of the piste, from, to: metres.   patches run in the order of the course, and are drawn before everything else
// mid(s): how far to the right of the line its middle lies
export const before=(path,half,from,to,seed=9127,mid=()=>0)=>{let a=seed;const r=()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296},at=(s,u0)=>{const p=path.at(s),u=u0+mid(s);return[p.x+cos(p.h)*u,p.y-sin(p.h)*u,p.h+Math.atan((mid(s+1)-mid(s-1))/2)]},worn=[],strokes=[],marks=[];
  for(let s=from;s<to;s+=6.8){const H=half(s)+4,n=ceil(H*2/8.6);for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*H*2+(r()-.5)*3,[x,y,h]=at(s+(r()-.5)*3,u),g=h+(r()-.5)*.34,rim=sst(half(s)*.45,half(s),abs(u));worn.push([s,x,y,sin(g),cos(g),r()<mix(.75,.35,rim)?0:1,r()<.5?-1:1,mix(.26,.92,r()**1.5),s,u+mid(s),sin(path.at(s).h),cos(path.at(s).h)])}}
  // skis that went down before: two lines side by side, winding
  const line=(s,u,len,w,d,wave,side)=>{for(const o of[-1,1]){let p=null,ph=null;const f=r()*6.3;for(let q=0;q<len;q+=1.5){const S=s+q;if(S>to)break;const[x,y]=at(S,u+side*q+wave*sin(q/11+f)*.8+o*.13);if(p){const at=snowAt(S,u+side*q+mid(S)),hold=at.loose>.3&&w<.05?0:1-.75*at.ice;let h=atan2(x-p[0],y-p[1]);if(ph!==null)h=ph+atan2(sin(h-ph),cos(h-ph));if(hold)strokes.push([p[0],p[1],x,y,w,d*hold,2,0,w,d*hold,2,0,ph===null?h:ph,h,q,0]);ph=h}p=[x,y]}}};
  for(let s=from;s<to;s+=9)line(s+r()*9,(r()-.5)*2*half(s),30+r()*120,.050+.02*r(),.008+r()**2*.024,.5+r()*2.2,(r()-.5)*.08);for(let s=from;s<to;s+=16)line(s,sign(r()-.5)*(half(s)+3+r()*30),40+r()*160,.060,.055+r()*.075,1+r()*3,(r()-.5)*.25);
  // somebody walked along the edge
  for(let s=from+20;s<to;s+=70+r()*90){let S=s,u=sign(r()-.5)*(half(s)+.8+r()*2);const n=12+r()*40;for(let k=0;k<n;k++){S+=.62;u+=(r()-.5)*.10;const[x,y,h]=at(S,u+(k&1?.13:-.13));marks.push([x,y,.155,.058,h+(r()-.5)*.3,.035+r()*.03,3,r()])}}
  return{worn,strokes,marks}};
// ---------- the pictures themselves
export class Tracks{
  // size: dots a side (0: a level without tracks never makes this). many: how many windows. sheets: view of tGN, first: layer of the first worn sheet
  constructor(D,sampler,sheets,first,{size=2048,many=3,fill=0}={}){const BU=GPUBufferUsage,TU=GPUTextureUsage,V=GPUShaderStage.VERTEX,Fr=GPUShaderStage.FRAGMENT;Object.assign(this,{D,size,many,fill,first,tick:0,stale:true,now:0});this.ink=new Ink();const n=this.levels=log2(size)+1|0;
    this.map=D.createTexture({size:[size,size,many+1],format:'rgba16float',mipLevelCount:n,usage:TU.TEXTURE_BINDING|TU.RENDER_ATTACHMENT|TU.STORAGE_BINDING|TU.COPY_DST});this.kinds();const one=(l,m)=>this.map.createView({dimension:'2d',baseArrayLayer:l,arrayLayerCount:1,baseMipLevel:m,mipLevelCount:1});
    this.view=this.map.createView({dimension:'2d-array'});const gl=D.createBindGroupLayout({entries:[{binding:0,visibility:V|Fr,buffer:{}},{binding:1,visibility:Fr,sampler:{}},{binding:2,visibility:Fr,texture:{viewDimension:'2d-array'}},{binding:3,visibility:Fr,texture:{viewDimension:'2d-array'}},{binding:4,visibility:Fr,sampler:{}}]}),kind=this.map.createView({dimension:'2d-array',baseArrayLayer:many,arrayLayerCount:1}),layout=D.createPipelineLayout({bindGroupLayouts:[gl]}),f4=(l,o)=>({shaderLocation:l,offset:o,format:'float32x4'}),over={color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha',operation:'add'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}},
      pipe=(code,label,stride)=>{const m=D.createShaderModule({code,label});return D.createRenderPipelineAsync({layout,vertex:{module:m,entryPoint:'vs',buffers:[{arrayStride:stride,stepMode:'instance',attributes:Array.from({length:stride/16},(_,i)=>f4(i,i*16))}]},fragment:{module:m,entryPoint:'fs',targets:[{format:'rgba16float',blend:label==='worn'||label==='laid'?{color:over.color,alpha:{srcFactor:'zero',dstFactor:'one',operation:'add'}}:over}]},primitive:{topology:'triangle-list'}})};
    this.live=[];this.vB=D.createBuffer({size:16*32,usage:BU.VERTEX|BU.COPY_DST});this.mip=D.createComputePipeline({layout:'auto',compute:{module:D.createShaderModule({code:MIP,label:'track mips'}),entryPoint:'cs'}});const dr=this.drifts=new Drifts(D,size>=1536?1024:512,this.mip),rl=D.createBindGroupLayout({entries:[{binding:0,visibility:Fr,texture:{viewDimension:'2d-array'}}]});this.bR=D.createBindGroup({layout:rl,entries:[{binding:0,resource:dr.view}]});
    const laid=D.createRenderPipelineAsync({layout:D.createPipelineLayout({bindGroupLayouts:[gl,rl]}),vertex:{module:D.createShaderModule({code:LAID.replace('HEAD_',HEAD_TEXT).replace('KINDS_',KIND()),label:'laid'}),entryPoint:'vs',buffers:[{arrayStride:48,stepMode:'instance',attributes:[0,1,2].map(i=>f4(i,i*16))}]},fragment:{module:D.createShaderModule({code:LAID.replace('HEAD_',HEAD_TEXT).replace('KINDS_',KIND()),label:'laid'}),entryPoint:'fs',targets:[{format:'rgba16float',blend:{color:{srcFactor:'one',dstFactor:'one',operation:'add'},alpha:{srcFactor:'zero',dstFactor:'one',operation:'add'}}}]},primitive:{topology:'triangle-list'}}).then(p=>this.pL=p);
    this.made=Promise.all([laid,pipe(BOARD,'board',32).then(p=>this.pB=p),pipe(STROKES,'strokes',64),pipe(MARKS,'marks',32),pipe(WORN.replace('KINDS',KIND()),'worn',48)]).then(p=>{[,,this.pS,this.pM,this.pW]=p;this.on=true});const vb=s=>D.createBuffer({size:s,usage:BU.VERTEX|BU.COPY_DST});this.vS=vb(CAP*STROKE*4);this.vM=vb(512*32);this.nM=0;
    this.W=(many>1?WINDOWS.slice(0,many):ALONE).map((w,l)=>{const u=D.createBuffer({size:32,usage:BU.UNIFORM|BU.COPY_DST});return{...w,l,u,at:[0,0,w.span,0],born:0,bg:D.createBindGroup({layout:gl,entries:[{binding:0,resource:{buffer:u}},{binding:1,resource:sampler},{binding:2,resource:sheets},{binding:3,resource:kind},{binding:4,resource:sampler}]}),to:one(l,0),mips:Array.from({length:n-1},(_,m)=>D.createBindGroup({layout:this.mip.getBindGroupLayout(0),entries:[{binding:0,resource:one(l,m)},{binding:1,resource:one(l,m+1)}]}))}})}
  // the course as it was before (before()). bins: where along each list a window has to look
  lay({worn,strokes,marks},ground=[]){const{D}=this,put=(l,n)=>{const f=new Float32Array(l.flat()),b=D.createBuffer({size:max(16,f.byteLength),usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});D.queue.writeBuffer(b,0,f);const box=[];for(let i=0;i<l.length;i+=CHUNK){const c=l.slice(i,i+CHUNK),x=c.flatMap(q=>n===16?[q[0],q[2]]:[q[0]]),y=c.flatMap(q=>n===16?[q[1],q[3]]:[q[1]]);box.push([i,c.length,min(...x)-9,min(...y)-9,max(...x)+9,max(...y)+9])}return{b,box:Float64Array.from(box.flat())}};
    this.old={W:put(worn.map(([,x,y,a,b,k,m,g,s,u,i,c])=>[x,y,a,b,k,m,g,0,s,u,i,c]),12),S:put(strokes,16),M:put(marks,8),L:ground.length?put(ground,12):null};this.stale=true}
  clear(){this.ink.clear();this.nM=0;this.stale=true}
  // before the numbers of a picture are handed over: which windows are drawn this time, and where they lie. gives the sixteen numbers of F.free
  aim(c,F,wind=0,thaw=1){const out=new Float32Array(16),l=hypot(F[0],F[1])||1;this.tick++;for(const w of this.W){
      // it moves in steps of eight dots: then its smaller copies keep their dots as well, and nothing crawls
      const k=w.span/this.size*8,x=round((c[0]+F[0]/l*w.ahead)/k)*k,y=round((c[1]+F[1]/l*w.ahead)/k)*k,gone=max(abs(x-w.at[0]),abs(y-w.at[1]));w.due=this.on&&(this.stale||!w.at[3]||gone>w.span*.06||this.tick%w.turn===w.turn>>1&&(gone>0||w.behind));if(w.due)w.at=[x,y,w.span,1];out.set(w.at,w.l*4)}
    out.set([wind,thaw,0,0],12);if(this.on)this.stale=false;return out}
  // in the picture's own list of work, before anything that shows snow
  draw(e,pass={}){if(!this.on)return;const{D,ink}=this;if(this.live.length)D.queue.writeBuffer(this.vB,0,new Float32Array(this.live.flat()));if(ink.to>ink.from||ink.marks.length)for(const w of this.W)if(!w.due)w.behind=true;if(ink.to>ink.from){D.queue.writeBuffer(this.vS,ink.from*64,ink.data,ink.from*STROKE,(ink.to-ink.from)*STROKE);ink.from=CAP;ink.to=0}for(const m of ink.marks.splice(0)){D.queue.writeBuffer(this.vM,this.nM++%512*32,new Float32Array(m))}
    const due=this.W.filter(w=>w.due);if(!due.length)return;for(const w of due){const[x,y,span]=w.at,half=span/2;D.queue.writeBuffer(w.u,0,new Float32Array([x,y,span,span/this.size,this.now,this.fill,w.l?0:1,this.first]));const k=e.beginRenderPass({colorAttachments:[{view:w.to,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]});k.setBindGroup(0,w.bg);
      const all=(q,p)=>{if(!q)return;k.setPipeline(p);k.setVertexBuffer(0,q.b);const B=q.box;for(let i=0;i<B.length;i+=6)if(B[i+2]<x+half&&B[i+4]>x-half&&B[i+3]<y+half&&B[i+5]>y-half)k.draw(6,B[i+1],0,B[i])};all(this.old?.W,this.pW);if(this.old?.L&&!Tracks.bare){k.setBindGroup(1,this.bR);const L=this.old.L;k.setPipeline(this.pL);k.setVertexBuffer(0,L.b);const B=L.box,h=half+R_;for(let i=0;i<B.length;i+=6)if(B[i+2]<x+h&&B[i+4]>x-h&&B[i+3]<y+h&&B[i+5]>y-h)k.draw(36,B[i+1],0,B[i])}all(this.old?.S,this.pS);if(w.l<2)all(this.old?.M,this.pM);
      k.setPipeline(this.pS);k.setVertexBuffer(0,this.vS);ink.runs(x,y,half,(at,n)=>k.draw(6,n,0,at));if(this.nM){k.setPipeline(this.pM);k.setVertexBuffer(0,this.vM);k.draw(6,min(512,this.nM))}if(w.l<2&&this.live.length){k.setPipeline(this.pB);k.setVertexBuffer(0,this.vB);k.draw(6,this.live.length)}k.end();w.due=w.behind=false}
    const c=e.beginComputePass(pass);c.setPipeline(this.mip);for(const w of due)w.mips.forEach((g,m)=>{const n=max(1,ceil((this.size>>m+1)/8));c.setBindGroup(0,g);c.dispatchWorkgroups(n,n)});c.end()}
  // the last layer: half numbers, and only the corner of it that is needed
  kinds(){const l=this.many;packed(5).forEach(({w,h,d},m)=>this.D.queue.writeTexture({texture:this.map,origin:[0,0,l],mipLevel:m},half(d),{bytesPerRow:w*8},[w,h]));packedFar(4).forEach(({w,h,d,y},m)=>this.D.queue.writeTexture({texture:this.map,origin:[0,y,l],mipLevel:m},half(d),{bytesPerRow:w*8},[w,h]))}
  // everybody who rides, once a picture. dt 0: nothing moves. the ride has to tell whether he is in the air (v.air). a clock that jumps back is a new ride: then the snow is as it was. sunk(s): how loose the snow is there at least, 0 to 1
  follow(all,dt,sunk=()=>0){if(!(dt>0)||!all.length)return;const c=all[0].v.t;if(c<(this.last??0)-.5)this.clear();this.last=c;const t=this.now+=dt;this.live=[];for(const{i,v}of all){const m=v.r.m,s=v.s??v.r.s,body=v.fall?.sim?.N;if(body&&v.ski){this.ink.lift(i,t);this.plough(i+100,body,t);continue}if(this.ink.pens.size>all.length)this.ink.lift(i+100,t);if(!v.ski||v.fall||v.wing&&!v.down||v.air||v.v<.3){this.ink.lift(i,t);continue}const k=snowAt(s,v.r.u??0),l=max(k.loose,sunk(s)),f=footprint(v,l,k.ice);const F=v.r.f,h0=F?atan2(F[0],F[1]):0;this.ink.press(i,m[12],m[13],f.w,f.d,f.k,f.o,t,l,h0);if(this.live.length<16)this.live.push([m[12],m[13],.80,.150,h0,depthOf(l,k.ice,v.v),f.o,wave(v,l,k.ice)])}}
  // who has fallen: his hips and shoulders, as far as they lie on it (fall.js: N, on), and how broad he lies across the way he slides
  plough(id,N,t){const on=[N.hl,N.hr,N.sl,N.sr].filter(q=>q.on&&q.g);if(!on.length)return this.ink.lift(id,t);const n=on.length,mean=f=>on.reduce((a,q)=>a+f(q),0)/n,x=mean(q=>q.x[0]),y=mean(q=>q.x[1]),vx=mean(q=>q.v[0]),vy=mean(q=>q.v[1]),v=hypot(vx,vy);if(v<.25)return;const k=snowAt(mean(q=>q.s),mean(q=>q.u)),f=furrow(v,k.loose,k.ice),broad=max(...on.map(q=>abs((q.x[0]-x)*vy-(q.x[1]-y)*vx)/v));this.ink.press(id,x,y,f.w+.8*broad,f.d,f.k,f.o,t,k.loose)}
}
// numbers of 32 bits as numbers of 16
export const half=d=>{const o=new Uint16Array(d.length),f=new Float32Array(1),u=new Uint32Array(f.buffer);for(let i=0;i<d.length;i++){f[0]=d[i];const x=u[0],e=(x>>>23&255)-112;o[i]=x>>>16&32768|(e<=0?0:e>30?31743:e<<10|x>>>13&1023)}return o};
