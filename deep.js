// The snow round the rider as a real surface: a net of small triangles that goes with him, drawn in place of the land there. The land gives how high it lies (looked at once from straight above, exactly as it is drawn), the pictures of the tracks give what lies and is ridden into it (drifts.js, tracks.js).
// So he stands in the snow and not on it: walls of his track, the bow in front of his board and drifts hide what lies behind them, and all of it is one shape, light and shade.
// nets inside one another, each twice as coarse as the one within, whose corners slide onto those of the coarser one toward their rim, so that nothing opens and nothing jumps: after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (src/world/terrain.ts, placed, surface, snowLift), and Losasso and Hoppe 2004. the look from above, the hole in the land and the walk of the shade are our own
import {flights} from './flights.js';
import {RUN,tiltAt} from './world.js';
const {floor,round,abs,min,max,hypot,ceil}=Math,f1=x=>Number(x).toFixed(1);
// Deep.off: test only, the land as it was
// n: cells a side (a number that 32 divides), cell: metres of the finest, rings: how many nets, r: metres from its middle to where the land takes over again. more and smaller triangles cost less than what they cover: every one that is but two dots high is coloured twice
export const NETS={low:{n:64,cell:.09,rings:2,r:5},medium:{n:128,cell:.06,rings:2,r:7},high:{n:160,cell:.060,rings:2,r:8.9},ultra:{n:256,cell:.042,rings:2,r:10.1}},
  PHONES={low:{n:64,cell:.09,rings:2,r:5},medium:{n:64,cell:.09,rings:2,r:5},high:{n:96,cell:.075,rings:2,r:6.4},ultra:{n:128,cell:.06,rings:2,r:7}};
const BLOCK=8,DOTS=320,MARGIN=4;
// ---------- the land from above. three pictures: height, metre of the course, metres across, metres inside the piste | its light | which way it faces, what it is
export const ABOVE=/*wgsl*/`
struct Q{q:vec4f,g:vec4f,z:vec4f};@group(0) @binding(0) var<uniform> Q_:Q; // q: middle x, y, height there, metres across.  g: where he is, x, y, and how the way rises from there along x and y.  z: how high the way is there, for he may be in the air
struct AV{@builtin(position) p:vec4f,@location(0) z:f32,@location(1) n:vec3f,@location(2) a:vec4f,@location(3) l:vec4f,@location(4) up:f32};
@vertex fn vs(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) a:vec4f,@location(5) l:vec4f)->AV{var o:AV;let q=Q_.q;let c=(p.xy-q.xy)/q.w*2.;o.p=vec4f(c.x,-c.y,.5+(p.z-q.z)/400.,1.);o.z=p.z;o.n=n;o.a=a;o.l=l;o.up=p.z-Q_.z.x-dot(p.xy-Q_.g.xy,Q_.g.zw);return o;}
struct AO{@location(0) a:vec4f,@location(1) l:vec4f,@location(2) n:vec4f};
// what hangs over the way is no ground: under a bridge of snow or in a tunnel the net would stand up to it like a wall
@fragment fn fs(o:AV)->AO{if(o.up>3.6&&(o.a.z>5.3||o.a.x<GATE_)){discard;}return AO(vec4f(o.z,o.a.x,o.a.y,o.a.w),o.l,vec4f(normalize(o.n),o.a.z));}`;
// ---------- put behind the shaders of the snow (snow.js). F.free[3].zw: the middle of the net, F.free[0].w: 1 and how far it reaches, 1 where there is none
export const deepened=s=>{const cut=flights().map(f=>f.lip),swap=(a,b)=>{if(s.split(a).length!==2)throw new Error('deep: not there exactly once: '+a);s=s.replace(a,()=>b)};
  // the land steps aside where the net lies
  swap('@fragment fn fsSnow(o_:VO)->FO{return snowy(o_);}','@fragment fn fsSnow(o_:VO)->FO{if(F.free[0].w>1.5&&o_.a.z<5.3){if(distance(o_.w.xy,F.free[3].zw)<F.free[0].w-1.2&&laid_(o_.a)>.75){discard;}}return snowy(o_);}');
  return s.replace('// the land of a snow run. o.a:',()=>/*wgsl*/`
// where the net may lie: on snow, past the gate, and not where the ground breaks off
fn laid_(a:vec4f)->f32{var k=smoothstep(3.,6.,a.x-DGATE)*step(a.z,5.3)*step(4.9,a.z);${cut.map(x=>`k*=smoothstep(2.6,4.6,abs(a.x-${f1(x)}));`).join('')}return k;}
struct Net{at:vec4f,nets:array<vec4f,4>,e:vec4f}; // at: the picture from above: middle, metres across.  nets: middle, cell, half its cells.  e: 1 while he is near the ground, metres of a dot of the first picture of tracks, that of the second, how wide the first one is
@group(1) @binding(0) var<uniform> N_:Net;@group(1) @binding(1) var<storage,read> B_:array<u32>;   // the three pictures from above, one after the other: a corner of a triangle may look at no more than sixteen pictures, and all of those are taken
const DOTS_=${DOTS};
fn at0(i:vec2i)->vec4f{let k=u32(i.y*DOTS_+i.x)*4u;return vec4f(bitcast<f32>(B_[k]),bitcast<f32>(B_[k+1u]),bitcast<f32>(B_[k+2u]),bitcast<f32>(B_[k+3u]));}
fn at1(i:vec2i,n:i32)->vec4f{let k=u32((i.y+(2+n)*DOTS_)*DOTS_+i.x)*2u;return vec4f(unpack2x16float(B_[k]),unpack2x16float(B_[k+1u]));}
// seen a little wider than a cell, and wider still in the coarser nets: a wall steeper than the net can follow would get teeth
fn trV(p:vec2f,cell:f32)->f32{let f=F.free[0];let i0=trkIn(0,p);var z=0.;if(i0>0.){z=textureSampleLevel(tSea,sL,(p-f.xy)/f.z+.5,0,max(log2(cell*1.25/N_.e.y),0.)).z*i0;}let g=F.free[1];if(i0<1.&&g.w>.5){z+=textureSampleLevel(tSea,sL,(p-g.xy)/g.z+.5,1,max(log2(cell*1.25/N_.e.z),0.)).z*(1.-i0);}return z;}
@vertex fn vsDeep(@location(0) c:vec2f,@builtin(instance_index) ii:u32)->VO{let g=N_.nets[ii];
 // toward its rim every second corner slides onto the one before it: there the net is the coarser one
 let m=smoothstep(.70,.94,max(abs(c.x),abs(c.y))/g.w);let k=mix(c,floor(c*.5)*2.,m);let p=g.xy+k*g.z;let t=clamp((p-N_.at.xy)/N_.at.w+.5,vec2f(.002),vec2f(.998))*${f1(DOTS)}-.5;let i=vec2i(floor(vec2f(t.x,t.y)));let f=t-floor(t);
 let e=vec2i(1,0);let a=mix(mix(at0(i),at0(i+e.xy),f.x),mix(at0(i+e.yx),at0(i+e.xx),f.x),f.y);let l=mix(mix(at1(i,0),at1(i+e.xy,0),f.x),mix(at1(i+e.yx,0),at1(i+e.xx,0),f.x),f.y);let n=mix(mix(at1(i,1),at1(i+e.xy,1),f.x),mix(at1(i+e.yx,1),at1(i+e.xx,1),f.x),f.y);
 let A=vec4f(a.y,a.z,n.w,a.w);let on=laid_(A);let R=F.free[0].w-1.;let r=distance(p,F.free[3].zw);let fade=1.-smoothstep(R-2.3,R-.35,r);
 // out there it lies a hair over the land, and where it may not lie it sinks under it
 let z=a.x+trV(p,g.z*(1.+m)*select(mix(1.,1.45,m),1.45,ii>0u))*fade*N_.e.x*on+.004-.8*(1.-smoothstep(.05,.5,on))-.5*smoothstep(R-.05,R+.5,r);
 return fin(vec3f(p,z),normalize(n.xyz),vec4f(A.xy,min(A.z,5.25),A.w),vec3f(0.),l);}
@fragment fn fsDeep(o:VO)->FO{net_=1.;return snowy(o);}
// the land of a snow run. o.a:`).replaceAll('DGATE',f1(RUN.GATE))};
export class Deep{
  // o: what main.js hands over. make(name, layout, vertex, fragment, buffers, depth) as there
  constructor({D,L,phone,tracks,bgl,pl,wM,vb,ds,tg,jobs,land,path}){const BU=GPUBufferUsage,TU=GPUTextureUsage,V=GPUShaderStage.VERTEX,K=this.K=(phone?PHONES:NETS)[L.name]||NETS.medium;Object.assign(this,{D,tracks,land,path,at:[0,0,0,0]});
    const n=K.n,q=n/BLOCK,vs=[],I=[];for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)vs.push(x-n/2,y-n/2);
    // corner by corner in blocks of eight cells, block rows one after the other, so that the hole in the middle and what lies behind the camera are left out in whole blocks
    for(let b=0;b<q;b++)for(let a=0;a<q;a++)for(let y=0;y<BLOCK;y++)for(let x=0;x<BLOCK;x++){const i=(b*BLOCK+y)*(n+1)+a*BLOCK+x,j=i+n+1;(x+y)&1?I.push(i,i+1,j,i+1,j+1,j):I.push(i,i+1,j+1,i,j+1,j)}
    const buf=(d,u)=>{const b=D.createBuffer({size:d.byteLength,usage:u|BU.COPY_DST});D.queue.writeBuffer(b,0,d);return b};this.q=q;this.vb=buf(new Float32Array(vs),BU.VERTEX);this.ib=buf(new Uint32Array(I),BU.INDEX);this.ub=D.createBuffer({size:96,usage:BU.UNIFORM|BU.COPY_DST});this.ua=D.createBuffer({size:48,usage:BU.UNIFORM|BU.COPY_DST});this.wide=ceil((K.r+MARGIN)*2);
    const T=(f,u=0)=>D.createTexture({size:[DOTS,DOTS],format:f,usage:u|TU.RENDER_ATTACHMENT}),F=['rgba32float','rgba16float','rgba16float'];this.tex=F.map(f=>T(f,TU.COPY_SRC));this.t=this.tex.map(t=>t.createView());this.dv=T('depth32float').createView();const sb=this.sb=D.createBuffer({size:DOTS*DOTS*32,usage:BU.STORAGE|BU.COPY_DST});
    const al=D.createBindGroupLayout({entries:[{binding:0,visibility:V,buffer:{}}]});this.ag=D.createBindGroup({layout:al,entries:[{binding:0,resource:{buffer:this.ua}}]});const am=D.createShaderModule({code:ABOVE.replace('GATE_',f1(RUN.GATE-20)),label:'above'});
    const gl=D.createBindGroupLayout({entries:[{binding:0,visibility:V,buffer:{}},{binding:1,visibility:V,buffer:{type:'read-only-storage'}}]});this.bg=D.createBindGroup({layout:gl,entries:[{binding:0,resource:{buffer:this.ub}},{binding:1,resource:{buffer:sb}}]});
    jobs.push(D.createRenderPipelineAsync({layout:pl(al),vertex:{module:am,entryPoint:'vs',buffers:vb},fragment:{module:am,entryPoint:'fs',targets:F.map(format=>({format}))},primitive:{topology:'triangle-list'},depthStencil:{format:'depth32float',depthCompare:'greater',depthWriteEnabled:true}}).then(p=>this.pA=p));
    jobs.push(D.createRenderPipelineAsync({layout:pl(bgl,gl),vertex:{module:wM,entryPoint:'vsDeep',buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:'float32x2'}]}]},fragment:{module:wM,entryPoint:'fsDeep',targets:tg},primitive:{topology:'triangle-list'},depthStencil:ds()}).then(p=>this.p=p))}
  // where the nets lie in this picture. cur: what the game shows, c: its camera. gives how far the net reaches, 0: he is too high to see it
  aim(cur,c){const{K,tracks}=this,w=tracks.W[0],s=cur.r.s,P=cur.fall?.P||cur.r.P,low=1-min(1,max(0,(c.c[2]-this.path.at(s).z+(RUN.drop?.(s)||0)-(RUN.lay&&s>=RUN.GATE?RUN.lay(s,cur.r.u??0):0)-5)/6));this.on=!!(!Deep.off&&this.p&&this.pA&&tracks.on&&w.at[3]&&s>RUN.GATE-20&&low>0);if(!this.on)return 0;
    const F=c.F,l=hypot(F[0],F[1])||1,nets=this.nets=[];
    // the whole of it begins two and a half metres behind the eye. whoever is looked at from farther off has it round himself
    const far=hypot(P[0]-c.c[0],P[1]-c.c[1])>K.r*1.5,go=far?0:K.r-2.5,x0=(far?P[0]:c.c[0])+F[0]/l*go,y0=(far?P[1]:c.c[1])+F[1]/l*go;this.mid=[x0,y0];
    // the finest net lies round whoever is looked at, and a little ahead of the eye when it is his own. each one keeps to the blocks of the next coarser one, and inside it
    let near=[c.c[0]+F[0]/l*2.2,c.c[1]+F[1]/l*2.2];{const d=[P[0]-c.c[0],P[1]-c.c[1]],a=hypot(...d);if(a>1.2&&a<9)near=[P[0]+F[0]/l*.8,P[1]+F[1]/l*.8]}
    for(let i=K.rings-1;i>=0;i--){const cell=K.cell*2**i,up=nets[i+1],step=cell*2*(up?BLOCK:1),half=cell*K.n/2;let m=i===K.rings-1?[x0,y0]:near;if(up){const o=up.cell*K.n/2-half-up.cell*BLOCK;m=[0,1].map(k=>min(up.m[k]+o,max(up.m[k]-o,m[k])))}
      nets[i]={cell,m:up?[0,1].map(k=>up.m[k]+round((m[k]-up.m[k])/step)*step):m.map(v=>round(v/step)*step)}}
    this.F=[F[0]/l,F[1]/l,F[2],c.c[0],c.c[1],c.fov,max(0,c.c[2]-this.path.at(s).z+(RUN.drop?.(s)||0))+.5];const a=this.at;// the land comes in pieces: those he is on, and what lies round all of them. when one more has arrived it is looked at again
    const L=this.land().filter(w=>w.to===undefined||w.from<s+45&&w.to>s-45),had=this.lands;this.lands=L;this.fresh=!had||had.length!==L.length||L.some((w,i)=>w!==had[i])||hypot(a[0]-x0,a[1]-y0)>MARGIN*.5||!a[3]||abs(a[2]-P[2])>120;if(this.fresh){this.at=[x0,y0,P[2],this.wide];const p=this.path.at(s),all=RUN.lay&&s>=RUN.GATE,u=cur.r.u??0,[a,b]=all?tiltAt(p,s,u):[-p.g,0],S=Math.sin(p.h||0),C=Math.cos(p.h||0);this.rise=[P[0],P[1],a*S+b*C,a*C-b*S,p.z-(RUN.drop?.(s)||0)+(all?RUN.lay(s,u):0),0,0,0]}
    this.low=low;return K.r}
  // what the shaders have to know of it: put into the numbers of the picture (at: where F.free lies in them)
  tell(cur,c,f,at){const r=this.aim(cur,c);if(!r)return;f[at+3]=1+r;f[at+14]=this.mid[0];f[at+15]=this.mid[1]}
  // the look from above, when he has gone on far enough. the triangles near by out of the heap of the land (see.js)
  base(e){if(!this.on)return;const{D,K,at,tracks}=this,W=tracks.W,k=tracks.size,o=new Float32Array(24);o.set(at);this.nets.forEach((n,i)=>o.set([...n.m,n.cell,K.n/2],4+i*4));o.set([this.low,W[0].span/k,(W[1]||W[0]).span/k,W[0].span],20);D.queue.writeBuffer(this.ub,0,o);if(!this.fresh)return;
    D.queue.writeBuffer(this.ua,0,new Float32Array([...at,...this.rise]));const h=at[3]/2,p=e.beginRenderPass({colorAttachments:this.t.map(view=>({view,loadOp:'clear',storeOp:'store',clearValue:[at[2]-90,0,0,0]})),depthStencilAttachment:{view:this.dv,depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'discard'}});p.setPipeline(this.pA);p.setBindGroup(0,this.ag);for(const w of this.lands){p.setVertexBuffer(0,w.vb);p.setIndexBuffer(w.ib,'uint32');w.cut.draw(p,{ball:(x,y,z,r)=>abs(x-at[0])<h+r&&abs(y-at[1])<h+r})}p.end();
    this.tex.forEach((texture,i)=>e.copyTextureToBuffer({texture},{buffer:this.sb,offset:DOTS*DOTS*[0,16,24][i],bytesPerRow:DOTS*(i?8:16)},[DOTS,DOTS]))}
  // in the middle of the picture's own pass, before the land
  draw(k,bg){if(!this.on)return 0;const{q,K,F}=this,N=BLOCK*BLOCK*6;let tris=0;k.setPipeline(this.p);k.setBindGroup(0,bg);k.setBindGroup(1,this.bg);k.setVertexBuffer(0,this.vb);k.setIndexBuffer(this.ib,'uint32');const wide=Math.tan((F[5]||60)*Math.PI/360)*1.25,steep=max(0,-F[2])*F[6];/* whoever looks down sees the snow beside and behind the place he stands on as well, the more the higher up he is */
    this.nets.forEach((n,i)=>{const b=n.cell*BLOCK,x0=n.m[0]-q*b/2,y0=n.m[1]-q*b/2,u=this.nets[i-1],hole=u&&{x:round((u.m[0]-u.cell*K.n/2-x0)/b),y:round((u.m[1]-u.cell*K.n/2-y0)/b),n:q/2};
      let a=-1,e=0;const go=()=>{if(a>=0){k.drawIndexed((e-a)*N,1,a*N,0,i);tris+=(e-a)*N/3}a=-1};
      for(let y=0;y<q;y++)for(let x=0;x<q;x++){const X=x0+(x+.5)*b-F[3],Y=y0+(y+.5)*b-F[4],f=X*F[0]+Y*F[1],s=abs(X*F[1]-Y*F[0]),out=hole&&x>=hole.x&&x<hole.x+hole.n&&y>=hole.y&&y<hole.y+hole.n||hypot(X+F[3]-this.mid[0],Y+F[4]-this.mid[1])>K.r+b*1.5||F[2]>-.75&&(f<-b-.6-steep||s>(max(f,0)+steep)*wide+b+1.6);if(out){go();continue}const j=y*q+x;if(a<0)a=j;else if(j!==e)go(),a=j;e=j+1}go()});return tris}
}
