// What stands mirrored in water, ice and a wet road: the scene drawn once more, small, as an eye under the surface sees it. What only the picture itself knows ends at its edge and has no undersides (fsR in air.js); this has both.
// One surface at a time: the wet road under the rider while it rains, else the frozen lake (peak-ice.js), else the sea, on a road that asks for it (RUN.SEAGLASS). None does yet: all five look down on the sea from far above or have the town before it, nothing that stands mirrored shows there, and half a millisecond is half a millisecond. Quality (quality.js): glass {size: share of the picture's width, water: false for no road and no sea}
// The eye is the camera thrown over to the other side of the surface, turned upside down so that nothing changes hands: whatever the picture shows at a height y, the mirror shows at -y. It sees WIDE wider than the picture, for waves look a little past its edge.
// The front plane lies in the surface itself (Lengyel's oblique plane, for depth that counts from 1 down to 0 at endless distance): nothing below it is drawn, whatever it is, and nobody has to ask.
import {See} from './see.js';
import {RUN,RHW,crown} from './world.js';
const {max,min,abs,hypot,exp,ceil,floor}=Math,WIDE=.88,MIPS=6,sst=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// ---------- from the drawn scene to what is looked into: colour with 1 / distance, then ever smaller and softer copies
const SHRINK=/*wgsl*/`
struct Q{f:vec4f,r:vec4f,u:vec4f};@group(0) @binding(0) var<uniform> q:Q;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var t:texture_2d<f32>;@group(0) @binding(3) var d:texture_depth_2d;
struct O{@builtin(position) p:vec4f,@location(0) q:vec2f};@vertex fn vs(@builtin(vertex_index) i:u32)->O{var o:O;o.q=vec2f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.);o.p=vec4f(o.q,0.,1.);return o;}
// f, r, u: the line of sight of a dot, their w: how steeply it climbs from the surface. the disc of the sun is no thing that is mirrored: every surface has a shine of its own for it
@fragment fn first(o:O)->@location(0) vec4f{let i=vec2i(o.p.xy);let z=textureLoad(d,i,0);let c=min(textureLoad(t,i,0).rgb,vec3f(9.));if(z<=0.){return vec4f(c,0.);}let l=length(q.f.xyz+q.r.xyz*o.q.x+q.u.xyz*o.q.y);let k=q.r.w*o.q.x+q.u.w*o.q.y;return vec4f(c,max((q.f.w*(z-1.)+k+STEEP)/(HIGH*l),0.));}
@fragment fn less(o:O)->@location(0) vec4f{let u=o.q*vec2f(.5,-.5)+.5;let e=1./vec2f(textureDimensions(t));return textureSampleLevel(t,s,u,0.)*.36+(textureSampleLevel(t,s,u+e*vec2f(1.2,.6),0.)+textureSampleLevel(t,s,u+e*vec2f(-.6,1.2),0.)+textureSampleLevel(t,s,u-e*vec2f(1.2,.6),0.)+textureSampleLevel(t,s,u+e*vec2f(.6,-1.2),0.))*.16;}
`.replace('u:vec4f};@group','u:vec4f,h:vec4f};@group').replace('STEEP','q.h.x').replace('HIGH','q.h.y');
// ---------- where water lies. every surface that is built says so itself (main.js, surfacing): a corner of the lake has a.z 5.6 and a.w -50 (peak-ice.js), the sea is a sheet of its own
export const water={lake:null,sea:null,seen(name,V){if(name==='sea'){if(V.length>24)this.sea=V[2];return}if(!RUN.SNOW)return;let b=this.lake?.b;const Z=this.lake?.Z||new Map();let n=0;for(let i=0;i<V.length;i+=12)if(abs(V[i+8]-5.6)<.05&&V[i+9]>-70&&V[i+9]<-30){const x=V[i],y=V[i+1];b??=[x,x,y,y];b[0]=min(b[0],x);b[1]=max(b[1],x);b[2]=min(b[2],y);b[3]=max(b[3],y);const z=Math.round(V[i+2]*50)/50;Z.set(z,(Z.get(z)||0)+1);n++}
  // its bed and its rim have corners as well: the ice is where most of them lie
  if(n)this.lake={b,Z,z:[...Z].reduce((a,q)=>q[1]>a[1]?q:a)[0]}}};
// what is drawn of the world, and how far off at most, metres: on a road, on a lake, on the sea. what is small, what lies flat and what grows low is not
const KINDS=[[/^(far|lod\d+|stacks|town|lee_far)$/,[1e9,1e9,1e9]],[/^farther$/,[0,1e9,1e9]],[/^(terr|rock)[LR]$/,[260,900,0]],[/^loop_/,[0,0,0]],[/^cut$/,[0,500,0]],[/^far_tree/,[900,2600,2600]],[/^(lush_|wild_)?tree/,[130,420,0]],[/^(sign|chev|pole$|lamp|stall|cafe|dome|gate|portal|column|door|pylon|pennants|marker)/,[80,300,0]],[/^(lush_)?(boul|crag|block|agave)/,[50,160,0]],[/^(lush_)?shrub/,[34,60,0]]];
export class Mirror{
  // o: what main.js hands over
  constructor(o){Object.assign(this,o);const{D,BU,FN,L}=this,V=GPUShaderStage.VERTEX,F=GPUShaderStage.FRAGMENT;this.G=L.glass;this.on=false;this.k=0;this.what=null;this.see=new See(D,BU,30000);this.F=D.createBuffer({size:FN,usage:BU.UNIFORM|BU.COPY_DST});this.seats=[];this.kinds=null;this.many=-1;
    // the numbers of the mirrored eye, in the order they take their places in a copy of the picture's own numbers (main.js, FL)
    this.M=new Float32Array(112);this.mb=D.createBuffer({size:448,usage:BU.COPY_SRC|BU.COPY_DST});this.say=new Float32Array(28);this.q=new Float32Array(16);this.qb=D.createBuffer({size:64,usage:BU.UNIFORM|BU.COPY_DST});
    const l=this.l=D.createBindGroupLayout({entries:[{binding:0,visibility:F,buffer:{}},{binding:1,visibility:F,sampler:{}},{binding:2,visibility:F,texture:{}},{binding:3,visibility:F,texture:{sampleType:'depth'}}]}),m=D.createShaderModule({code:SHRINK,label:'mirror'});this.s=D.createSampler({magFilter:'linear',minFilter:'linear'});
    for(const e of['first','less'])this.jobs.push(D.createRenderPipelineAsync({layout:D.createPipelineLayout({bindGroupLayouts:[l]}),vertex:{module:m,entryPoint:'vs'},fragment:{module:m,entryPoint:e,targets:[{format:this.hdrF}]},primitive:{topology:'triangle-list'}}).then(p=>this[e]=p))}
  size(RW,RH,all){const{D,hdrF}=this,TU=GPUTextureUsage,w=this.W=max(64,ceil(RW*this.G.size)),h=this.H=max(36,ceil(RH*this.G.size)),n=this.n=min(MIPS,floor(Math.log2(h))-2),T=(f,u=0,mipLevelCount=1)=>{const t=D.createTexture({size:[w,h],format:f,mipLevelCount,usage:TU.RENDER_ATTACHMENT|u});all.push(t);return t},col=T(hdrF,TU.TEXTURE_BINDING),vl=T(hdrF),dep=T('depth32float',TU.TEXTURE_BINDING),out=this.out=T(hdrF,TU.TEXTURE_BINDING|TU.COPY_SRC,n);
    this.col=col.createView();this.vl=vl.createView();this.dep=dep.createView();this.view=out.createView();this.many_=out.createView({dimension:'2d-array'});const lv=this.lv=Array.from({length:n},(_,i)=>out.createView({baseMipLevel:i,mipLevelCount:1}));
    this.steps=lv.map((_,i)=>D.createBindGroup({layout:this.l,entries:[{buffer:this.qb},this.s,i?lv[i-1]:this.col,this.dep].map((resource,binding)=>({binding,resource}))}));this.bgs=this.lit=null;this.k=0}
  // ---------- which surface, and how it lies. c: the camera, eye: the See of the picture, whose planes are set.   gives [normal, height] or null
  road(cur){const{path}=this,s=cur.r.s,u=max(-RHW,min(RHW,cur.r.u||0)),p=path.at(s),x=[p.x+Math.cos(p.h)*u,p.y-Math.sin(p.h)*u,p.z+crown(u)],f=[Math.sin(p.h),Math.cos(p.h)];
    // through the ground under his feet, and from there along the road as it falls over the next metres, the near ones first
    let a=0,b=1e-6;for(let i=-3;i<14;i++){const d=i*2+1,q=path.at(max(0,min(path.len-2,s+d))),w=1/(1+(d/9)**2);a+=w*d*(q.z-p.z);b+=w*d*d}const g=a/b,l=hypot(g,1),n=[-f[0]*g/l,-f[1]*g/l,1/l];return[n,dot(n,x)]}
  find(cur,c,eye){const w=cur.wx?.wet||0,G=this.G,s=cur.r.s;if(this.path.ring&&this.path.under(s)>25)return null;
    if(G.water!==false&&RUN.WEATHER&&this.L.mirror&&w>.06&&!cur.fall?.P)return{what:'road',f:min(1,(w-.06)/.12),at:this.road(cur)};
    const k=water.lake;if(k){const[a,b,d,e]=k.b,x=max(a,min(b,c.c[0])),y=max(d,min(e,c.c[1])),far=hypot(x-c.c[0],y-c.c[1],k.z-c.c[2]),h=c.c[2]-k.z,r=hypot(b-a,e-d)/2;if(h>.05&&far<1500&&eye.ball((a+b)/2,(d+e)/2,k.z,r))return{what:'lake',f:sst(1500,1000,far),at:[[0,0,1],k.z]}}
    if(G.water!==false&&this.ocean&&water.sea!==null&&RUN.SEAGLASS){const h=c.c[2]-water.sea;/* from high above one would look under the land, which has holes wherever nobody can see it from the road */if(h>1&&h<170)return{what:'sea',f:sst(170,90,h),at:[[0,0,1],water.sea]}}return null}
  // one picture. fA: the numbers of the picture, dt: seconds. sets the numbers of the mirror; draws nothing yet
  tell(cur,c,eye,fA,fx,fy,dt,fresh){const w=this.find(cur,c,eye);
    // one surface gives way to another only when nothing is left of the first one
    if(w&&(!this.what||this.k<=.002||fresh))this.what=w.what;const go=w&&w.what===this.what?w.f:0;this.k=fresh?go:this.k+(go-this.k)*(1-exp(-dt*5));if(this.k<.002&&!go){this.k=0;this.what=null}
    const at=w&&w.what===this.what?w.at:this.last;this.last=at;const say=this.say;say.fill(0);this.on=false;const H=at?dot(at[0],c.c)-at[1]:0;
    if(this.k>.002&&at&&H>.04){const n=at[0],turn=(v,k)=>{const d=2*dot(v,n);return v.map((x,i)=>k*(x-d*n[i]))},C=c.c.map((x,i)=>x-2*H*n[i]),R=turn(c.R,1),U=turn(c.U,-1),Z=turn(c.F,1),gx=fx*WIDE,gy=fy*WIDE,M=this.M,CLIP=this.what==='road'?.02:-.08,h=max(H+CLIP,.01);
      // the steepest line of sight away from the surface decides how depth is shared out
      let top=0;for(const x of[-1,1])for(const y of[-1,1])top=max(top,dot(Z,n)+x*dot(R,n)/gx+y*dot(U,n)/gy);if(top>.004){top*=1.02;this.on=true;
        const row=(i,v,s,d)=>{for(let j=0;j<3;j++)M[j*4+i]=v[j]*s;M[12+i]=d};row(0,R,gx,-gx*dot(R,C));row(1,U,gy,-gy*dot(U,C));row(3,Z,1,-dot(Z,C));for(let j=0;j<4;j++)M[j*4+2]=M[j*4+3];for(let j=0;j<3;j++)M[j*4+2]-=n[j]/top;M[14]+=(at[1]-CLIP)/top;
        M.copyWithin(16,0,16);M.copyWithin(32,0,16);const W=this.W,Hh=this.H,o=48;M.set(fA.subarray(112,156),o);M.set(C,o);M.set(C,o+4);M.set([...R.map(x=>x/gx),2/(W*gx),...U.map(x=>x/gy)],o+8);M.set([...Z,1],o+16);M.set([...R.map(x=>x/gx)],o+20);M.set([...U.map(x=>x/gy)],o+24);M.set([...Z,0],o+28);M.set([W,Hh,1/W,1/Hh],o+40);
        this.q.set([...Z,top,...R.map(x=>x/gx),dot(R,n)/gx,...U.map(x=>x/gy),dot(U,n)/gy,dot(Z,n),h,0,0]);this.D.queue.writeBuffer(this.qb,0,this.q);this.D.queue.writeBuffer(this.mb,0,M);
        say.set(M.subarray(0,16));say.set(C,16);say.set([...n,at[1]],20);say.set([this.what==='road'?0:this.k,this.what==='road'?this.k:0,2/(gy*Hh),this.n-1],24);
        this.C=C;this.see.camera({c:C,R,U,F:Z},gx,gy,Hh);this.see.P.set([...n,-at[1]],0)}}
    return say}
  // ---------- the copies of everybody's numbers with the eye thrown over, made by the card itself
  copies(e,all,FE){const go=(from,to,me)=>{e.copyBufferToBuffer(from,0,to,0,this.FN);e.copyBufferToBuffer(this.mb,0,to,0,192);e.copyBufferToBuffer(this.mb,192,to,448,176);
      // in the mirror itself nothing looks into a mirror. no flat tree gives its place to a real one here, and his own head is where it belongs, even when he looks out of it
      e.copyBufferToBuffer(this.mb,432,to,342*4,4);e.copyBufferToBuffer(this.mb,432,to,FE+128,16);if(me)e.copyBufferToBuffer(this.mb,432,to,FE,16)};for(const{i,Z}of all){if(!i){go(Z.f,this.F,true);continue}const q=this.seats[i]??={f:this.D.createBuffer({size:this.FN,usage:this.BU.UNIFORM|this.BU.COPY_DST})};q.bg??=this.bgOf(q.f);go(Z.f,q.f)}}
  // what the world is drawn with while there is a mirror to look into
  look(f,wide,fine){return(this.lit??=this.bgOf(f,this.many_))[wide][fine]}
  // what of the world is wanted. looked through again only when a stretch has come or gone
  sort(world,ring){const j={road:0,lake:1,sea:2}[this.what],key=world.length*8+j*2+(ring?1:0);if(key===this.many)return;this.many=key;this.kinds=[];for(const w of world){const r=KINDS.find(([r])=>r.test(w.name))?.[1][j];if(!r||w.lee&&w.name!=='lee_far'||w.open&&ring||w.name==='far'&&w.to!==undefined&&j===2)continue;this.kinds.push([w,r])}}
  // (what the picture itself has not looked at yet, D_.U, is too far off to matter)   the things of one kind that stand near enough, whole patches at a time.   trees right beside him in their middle shape, all else in the plainest
  pick(w,D_,far,k,out){const{see,C}=this,{B,T,n}=D_,o=see.out,l=w.lod||[w],q0=l[min(1,l.length-1)],q1=l.at(-1),cx=C[0],cy=C[1],cz=C[2],U=D_.U;if(!see.ball(U[0],U[1],U[2],U[3])||hypot(U[0]-cx,U[1]-cy,U[2]-cz)-U[3]>far)return;
    for(const[q,a,b]of q0===q1||!w.leaf||!/tree/.test(w.name)?[[q1,-1e9,far]]:[[q0,-1e9,20],[q1,20,far]]){const at=see.n;for(let i=0;i<n;i++){const x=B[i*4],y=B[i*4+1],z=B[i*4+2],r=B[i*4+3],d=hypot(x-cx,y-cy,z-cz)-r*.5;if(d<a||d>=b||!see.ball(x,y,z,r))continue;const s=T[i*3],m=min(T[i*3+1]-s,see.cap-see.n);if(m<=0)continue;o.set(w.raw.subarray(s*7,(s+m)*7),see.n*7);see.n+=m}if(see.n>at)out.push([w,q,see.n-at,at])}}
  // X: what main.js draws with.   the same ways of drawing as in the picture itself, so that a thing has one colour in both
  draw(e,X){const{see,D}=this,{P,all,flip,world,wide,fine,kit,sails,cars,car,cliffs,wanted,SEG,plainly,s}=X;this.bgs??=this.bgOf(this.F);const bg=this.bgs[wide][fine];this.sort(world,!!this.path.ring);let tris=0;const deep=this.what!=='sea';
    const k=e.beginRenderPass({colorAttachments:[{view:this.col,loadOp:'clear',storeOp:'store'},{view:this.vl,loadOp:'clear',storeOp:'discard'}],depthStencilAttachment:{view:this.dep,depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'store'},...(X.tm||{})});
    // whoever rides, in his plainest body but for the one who stands right over it
    if(deep)for(const{i,Z,v,b,hairs}of all){if(v.ghost||hypot(...[0,1,2].map(j=>v.r.m[12+j]-X.c[j]))>90)continue;k.setBindGroup(0,i?this.seats[i].bg[wide][fine]:bg);k.setPipeline(P.rider);k.setBindGroup(1,Z.rbg[flip]);k.setIndexBuffer(b.ib,'uint32');k.drawIndexed(b.n);tris+=b.n/3;if(kit)tris+=kit.draw(k,i);if(hairs){k.setPipeline(P.hair);k.setBindGroup(1,Z.hair.bg[flip]);k.draw(SEG*6,hairs>>1)}}
    k.setBindGroup(0,bg);if(deep&&cars){k.setPipeline(P.car);k.setVertexBuffer(0,car.vb);k.setIndexBuffer(car.ib,'uint32');k.drawIndexed(car.n,cars);tris+=car.n/3*cars}
    if(deep&&sails?.list.length){k.setBindGroup(1,sails.bg);k.setPipeline(P.sail);const g=sails.far[0];k.setVertexBuffer(0,g.vb);k.setIndexBuffer(g.ib,'uint32');for(const[n]of sails.list)k.drawIndexed(g.n,1,0,0,n)}
    if(deep&&cliffs.length){const far=this.what==='road'?140:700;let on=false;for(const c of cliffs){if(!see.ball(...c.o)||hypot(c.o[0]-this.C[0],c.o[1]-this.C[1],c.o[2]-this.C[2])-c.o[3]>far)continue;if(!on){on=true;k.setPipeline(P.cliff)}const g=c.g[1];k.setVertexBuffer(0,g.vb);k.setIndexBuffer(g.ib,'uint32');k.setVertexBuffer(1,c.inst);k.setVertexBuffer(2,c.lb,c.at[1],g.nv*8);k.drawIndexed(g.n,1,0,0,c.i);tris+=g.n/3}}
    const things=[],go=(p,w,f)=>{k.setPipeline(p);k.setVertexBuffer(0,w.vb);k.setIndexBuffer(w.ib,'uint32');f()};
    const by=X.by?{}:null;let t0=tris;const tell_=w=>{if(by){const n=w.name.replace(/\d+$/,'');by[n]=(by[n]||0)+tris-t0}t0=tris};
    for(const[w,far]of this.kinds){if(w.off||!w.p||!X.on(w.name))continue;
      if(w.all){go(w.p,w,()=>{k.setVertexBuffer(1,w.inst);see.runs(w.ball,w.ni,(a,b)=>{k.drawIndexed(w.n,b-a,0,0,a);tris+=w.n/3*(b-a)})});continue}
      if(w.inst||w.cells){const D_=wanted(w);if(D_?.U)this.pick(w,D_,far,k,things);continue}
      if(RUN.FINE&&plainly(w))continue;if(RUN.FINE&&w.name==='far'&&w.to!==undefined&&(s<w.from-RUN.FINE.far||s>w.to+320))continue;
      go(w.p,w,()=>{if(!w.cut){k.drawIndexed(w.n);tris+=w.n/3}else if(w.ds)tris+=w.cut.C?w.cut.away(k,see,this.C,0,far):w.cut.draw(k,see,0,1e9);else tris+=w.cut.draw(k,see)});tell_(w)}
    t0=tris;const thing=(p,[t_,q,n,at])=>{go(p,q,()=>{k.setVertexBuffer(1,see.vb);k.drawIndexed(q.n,n,0,0,at)});tris+=q.n/3*n;tell_(t_)};for(const t of things)thing(t[0].pz||t[0].p,t);for(const t of things)if(t[0].pz)thing(t[0].p,t);
    k.setPipeline(P.sky);k.draw(3);k.end();see.send();
    this.lv.forEach((view,i)=>{const k=e.beginRenderPass({colorAttachments:[{view,loadOp:'clear',storeOp:'store'}]});k.setPipeline(i?this.less:this.first);k.setBindGroup(0,this.steps[i]);k.draw(3);k.end()});return{what:this.what,k:+this.k.toFixed(2),tris:Math.round(tris/1e3)+'k',things:things.reduce((a,t)=>a+t[2],0),...(by?{by:Object.fromEntries(Object.entries(by).map(([k,v])=>[k,Math.round(v/1e3)]).filter(q=>q[1]>3))}:{})}}
}
