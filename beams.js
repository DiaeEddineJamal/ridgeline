// Beams: sunlight that falls through trees, between houses and past ridges and is caught by the haze, several hundred metres far, and the cones of lamps in the dark. High and Ultra on a computer; every other level keeps the short walk of shaders.js (fsV)
// It takes the place of fsV and writes the same picture, so that fsU lays it over the scene as before (what finish.js and mist.js have changed there stays as it is).
//   beams(text)          what is put behind the text of FX (main.js, fM)
//   new Beams({..})      .size() with the pictures, .map() among the shade maps, .draw() instead of the pass 'haze'
// The light of the air stays as strong as it was; the beams move it about: taken from the shade, given to the gaps (fsGap, beamAt). More haze showed no beams and hid the end of the road.
// One walk along each line of sight, at a quarter of the size. Each picture starts it a little further on, and what the pictures before it have found counts seven times as much as this one: so sixteen looks are as good as a hundred.
// The shade maps of the picture end 130 m off. Here is a third one, a metre a dot, from the sun down on all that is large within some 900 m: land, rock, woods in their plainest shapes, houses. It is drawn a few things a picture and changed for the next one every fifty metres.
// looks: along each line. map: dots a side. parts: over how many pictures the map is spread. far: metres of the walk
const LEVEL={high:{looks:16,map:1024,parts:16,far:620},ultra:{looks:22,map:1536,parts:20,far:760}};
export const beaming=(L,phone,q)=>!phone&&q!=='old'?LEVEL[L.name]||null:null;
const LAMPS=6,WIDE=520,HIGH=330,BACK=1150,FRONT=950,STEP=50,BEAM=2,f=v=>Number(v).toFixed(3);
const {hypot,round,min,max,abs}=Math;
// under the drifting clouds of the day the air is in shade as well (finish.js, cloudS)
export const beams=(q,text)=>/*wgsl*/`
struct Ray{sun:mat4x4f,how:vec4f,lamp:array<vec4f,${LAMPS}>}; // how: whether the far map is there, whether there is a picture before this one, how plain the beams are, how bright lamps burn in the air
@group(2) @binding(0) var<uniform> Y:Ray;@group(2) @binding(1) var shF:texture_depth_2d;@group(2) @binding(2) var was:texture_2d<f32>;@group(2) @binding(3) var wasG:texture_2d<f32>;
struct VV{@location(0) c:vec4f,@location(1) h:vec4f};
const WAY=${f(q.far)};
// does the sun get to this place in the air
fn free1(P:vec3f)->f32{var v=1.;let q=F.sunW*vec4f(P,1.);if(max(abs(q.x),abs(q.y))<.985&&q.z>0.&&q.z<1.){v=textureSampleCompareLevel(shW,sC,q.xy*vec2f(.5,-.5)+.5,q.z-.001);}
 if(v>.01&&Y.how.x>.5){let g=Y.sun*vec4f(P,1.);let e=max(abs(g.x),abs(g.y));if(e<.99&&g.z>0.&&g.z<1.){v*=mix(textureSampleCompareLevel(shF,sC,g.xy*vec2f(.5,-.5)+.5,g.z-.0009),1.,smoothstep(.90,.99,e));}}return v;}
// light of a lamp at p on the way from the eye along dir, up to far metres: looked for where the way comes nearest to it. ax: where it points, wide: how far it opens (cosine), n: looks
fn lampAir(p:vec3f,ax:vec3f,wide:f32,dir:vec3f,far:f32,j:f32,n:i32)->f32{let v=p-F.cam.xyz;let t0=dot(v,dir);let h=max(length(v-dir*t0),.12);if(h>26.||t0<-22.){return 0.;}let a=atan(-t0/h);let b=atan((far-t0)/h);var s=0.;
 for(var i=0;i<n;i++){let t=t0+h*tan(mix(a,b,(f32(i)+j)/f32(n)));let w=F.cam.xyz+dir*t-p;let l=length(w)+.05;let c=dot(w,ax)/l;s+=smoothstep(wide,mix(wide,1.,.7),c)*(.35+hg(dot(w,-dir)/l,.45)*3.)*exp(-l*.035);}return s*(b-a)/h/f32(n);}
fn lampsAir(dir:vec3f,far:f32,j:f32)->vec3f{var o=vec3f(0.);
 for(var i=0;i<3;i++){let a=F.carA[i];if(a.z<-9e3||distance(a.xyz,F.cam.xyz)>170.){continue;}let g=-F.carC[i].w;let fw=vec3f(sin(a.w),cos(a.w),g);let up=vec3f(0.,0.,.70);let r=vec3f(fw.y,-fw.x,0.);let ax=normalize(fw+vec3f(0.,0.,-.03));
  for(var k=0;k<2;k++){let s=f32(k)*2.-1.;o+=vec3f(1.,.92,.78)*.95*lampAir(a.xyz+fw*2.45+r*.61*s+up,ax,.93,dir,far,j,select(4,9,distance(a.xyz,F.cam.xyz)<60.));}
  o+=vec3f(1.,.05,.02)*.045*lampAir(a.xyz-fw*2.45+up,-fw,-.2,dir,far,j,2)*select(1.,2.4,F.carC[i].x>1.5);}
 for(var i=0;i<${LAMPS};i++){let l=Y.lamp[i];if(l.w>0.){o+=vec3f(1.,.68,.38)*1.5*l.w*lampAir(l.xyz,vec3f(0.,0.,-1.),.25,dir,far,j,3);}}return o;}
// beams as the eye knows them: from the sun outward through every gap in crowns and ridges, dark where something stands before it. asked of the picture itself, a quarter of its size, along the way from each dot to the sun
// it does not matter how far off a dot is, so there is nothing to tremble at the rims of leaves. x: how much of the way is open sky, y: how far the sun can be told to be in the picture at all
fn sunAt_()->vec3f{let S=F.vpN*vec4f(F.sun.xyz,0.);return vec3f(S.xy/max(S.w,.02)*vec2f(.5,-.5)+.5,S.w);}
@fragment fn fsGap(o:SO)->@location(0) vec4f{let c=sunAt_();if(c.z<.05){return vec4f(0.);}let on=1.-smoothstep(.50,.72,max(abs(c.x-.5),abs(c.y-.5)));if(on<=0.){return vec4f(0.);}let uv=vec2f(o.q.x,-o.q.y)*.5+.5;let j=noiseT(o.p.xy);
 let mx=vec2i(F.res.xy)-1;let to=c.xy-uv;let ex=select((vec2f(.004)-uv),(vec2f(.996)-uv),to>vec2f(0.))/select(min(to,vec2f(-1e-5)),max(to,vec2f(1e-5)),to>vec2f(0.));let far=clamp(min(ex.x,ex.y),0.,.97); // as far as the picture reaches
 var a=0.;var w=0.;var W=0.;for(var i=0;i<28;i++){let t=1.-pow(1.-(f32(i)+j)/28.,1.6);let p=clamp(uv+to*t*far,vec2f(0.),vec2f(.9999));let q=textureLoad(dep,min(vec2i(p*F.res.xy),mx),0);let e=.10+t;W+=e;if(q>.006){continue;}/* the rider himself, right before the camera, only smeared the air below him */a+=e*step(q,2e-6);w+=e;}
 var g=a/max(w,1e-3);let q=textureLoad(wasG,vec2i(o.p.xy),0);if(Y.how.y>.5&&q.y>0.&&q.x>=0.&&q.x<=1.){g=mix(g,q.x,.86);}return vec4f(g,on*smoothstep(.35,.90,w/W),0.,1.);}
fn gapAt(uv:vec2f)->vec2f{let z=vec2f(textureDimensions(wasG));let p=uv*z-.5;let b=floor(p);let f=p-b;let m=vec2i(z)-1;let i=vec2i(b);let O=vec2i(0);let k=vec2i(1,0);return mix(mix(textureLoad(wasG,clamp(i,O,m),0).xy,textureLoad(wasG,clamp(i+k,O,m),0).xy,f.x),mix(textureLoad(wasG,clamp(i+k.yx,O,m),0).xy,textureLoad(wasG,clamp(i+k.xx,O,m),0).xy,f.x),f.y);}
// how much more light comes this way than to both sides of it, across the way to the sun: more: a beam, less: the dark between two
fn beamAt(uv:vec2f)->f32{var g=gapAt(uv);if(g.y<=0.){return 0.;}let as_=length(F.cR.xyz)/length(F.cU.xyz);let r=(uv-sunAt_().xy)*vec2f(as_,1.);let l=max(length(r),1e-4);let q=vec2f(-r.y,r.x)/l*clamp(l*.32,.02,.17)/vec2f(as_,1.);
 // air has no edges: each beam runs out softly to both sides, the farther from the sun the wider
 {var x=g.x*1.4;var u=1.4;for(var i=0;i<6;i++){let k=(f32(i>>1u)+1.)*.085*select(-1.,1.,(i&1)==1);let e=1.-abs(k)*2.6;let v=gapAt(clamp(uv+q*k,vec2f(.004),vec2f(.996)));x+=v.x*v.y*e;u+=v.y*e;}g.x=x/u;}
 var a=g.x*.6;var w=.6;
 for(var i=0;i<8;i++){let k=(f32(i>>1u)+1.)*.25*select(-1.,1.,(i&1)==1);let e=1.-.5*abs(k);let v=gapAt(clamp(uv+q*k,vec2f(.004),vec2f(.996)));let t=v.x*v.y;a+=t*e;w+=e*v.y;}a/=w;let d=(g.x-a)/(.30+2.6*a*(1.-a));return d*g.y*smoothstep(.02,.14,l);}
@fragment fn fsRay(o:SO)->VV{let d0=F.cF.xyz+F.cR.xyz*o.q.x+F.cU.xyz*o.q.y;let l=length(d0);let dir=d0/l;let z=lz(vec2i(o.p.xy*4.));let c=dot(dir,F.sun.xyz);let j=noiseT(o.p.xy);let real=z*l;
 // the light of the air is as strong as it always was (fsV): near by it is walked, beyond that it is known. what is new is who gets it
 let end=min(real,WAY);let n=min(6+i32(end*.09),${q.looks});var s=0.;var m=0.;var mw=1e-4;var ff=0.;var fw=1e-4;let gl=mix(.46,1.,smoothstep(.90,.996,c));
 for(var i=0;i<n;i++){let t=(f32(i)+j)/f32(n);let d=end*t*t;let P=F.cam.xyz+dir*d;var v=free1(P);${text.includes('fn cloudS(')?'if(v>.01){v*=cloudS(P);}':''}
  let k=smoothstep(100.,160.,d);let w=2.*t*(.62+.76*vn2(P.xy*.031+vec2f(F.t.x*.11,P.z*.05)))*exp(-clamp((P.z-F.cam.z)/THIN,-.55,9.)-tau(dir.z,d));s+=w*(1.-k)*v;let e=t*k*exp(-tau(dir.z,d));ff+=e*v;fw+=e;
  let h=w*(.05+v);m+=h*d;mw+=h;}
 let sun_=warm()*(1.-.85*F.wx[1].x);let d=reachS_(dir,z,real);let T=seen_(dir.z,d);let T1=seen_(dir.z,min(d,FAR_));near_(F.brd.x,.5);let sk=env(normalize(vec3f(dir.xy,max(dir.z,.05))),4);
 var L=warm()*(hg(c,.74)+.024)*gl*sig0()*1.75*s*end/f32(n)+sun_*(hg(c,.58)*.55+.012)*(T1-T)*select(1.,.25+.75*ff/fw,fw>.02);
 var g=0.;if(Y.how.w>0.){let a=lampsAir(dir,min(real,260.),j)*dot(env(vec3f(0.,0.,1.),0),vec3f(.2126,.7152,.0722))*Y.how.w*(.42+3800.*F.wx[1].z+1500.*F.wx[3].z);g=dot(a,vec3f(.33));L+=a;}
 L+=sk*(1.-T)*.92;if(!(L.r+L.g+L.b<1e4)){L=vec3f(0.);} // no number at all would stay in the memory and spread
 // the same air a picture ago: where most of this light comes from, seen from where the camera was. what stood before something else then does not count
 if(Y.how.y>.5){let at=clamp(m/mw,min(real,12.),max(min(real,WAY),1.));let h=F.vpP*vec4f(F.cam.xyz+dir*select(at,real,real<60.),1.);if(h.w>.05){let sz=vec2f(textureDimensions(was));let p=(h.xy/h.w*vec2f(.5,-.5)+.5)*sz-.5;let b=floor(p);let fr=p-b;
  if(all(p>vec2f(-.5))&&all(p<sz-.5)){var a=vec3f(0.);var w=0.;let zt=min(z,900.);for(var i=0;i<4;i++){let k=vec2i(i&1,i>>1u);let y_=clamp(vec2i(b)+k,vec2i(0),vec2i(sz)-1);let q=textureLoad(was,y_,0);if(!(q.r>=0.&&q.r<1e4)){continue;}let e=mix(1.-fr,fr,vec2f(k));let y=e.x*e.y*(1.-smoothstep(.06,.20,abs(min(q.a,900.)-zt)/max(zt,1.)));a+=q.rgb*y;w+=y;}
   if(w>.02){L=mix(L,a/w,.87*smoothstep(.02,.45,w)*mix(1.,.93,sat(g*4./max(dot(L,vec3f(.33)),1e-5))));}}}}
 var u:VV;u.h=vec4f(L,z);
 // beams: light taken from the shaded air and given to the lit, so that all of it together stays as much as it was and the distance does not pale
 let uv=vec2f(o.q.x,-o.q.y)*.5+.5;let D_=clamp(beamAt(uv),-.5,.5);let much=.62*Y.how.z*(1.-exp(-real*.020))*(min(hg(c,.60),.42)+.05)*mix(.25,1.,smoothstep(.9992,.985,c))*mix(1.,select(1.,.30,D_>0.),smoothstep(120.,900.,z)); // hills far off and the sky keep what they are, or the end of the road goes white
 L=max(L+sun_*D_*much,L*.52);
 u.c=vec4f(L,z);return u;}`;
export class Beams{
  // sbgOf, lbgOf: the two ways the shade maps are told where the light stands, for a set of numbers of our own
  constructor({D,q,FN,fM,fgl,dgl,pl,hdrF,jobs,sbgOf,lbgOf,lamps}){const VF=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,BU=GPUBufferUsage,TU=GPUTextureUsage;Object.assign(this,{D,q,lamps});
    this.tex=[0,1].map(()=>D.createTexture({size:[q.map,q.map],format:'depth32float',usage:TU.RENDER_ATTACHMENT|TU.TEXTURE_BINDING}));this.v=this.tex.map(t=>t.createView());
    this.uS=D.createBuffer({size:FN,usage:BU.UNIFORM|BU.COPY_DST});this.sbg=sbgOf(this.uS);this.lbg=lbgOf(this.uS);this.u=D.createBuffer({size:80+LAMPS*16,usage:BU.UNIFORM|BU.COPY_DST});this.a=new Float32Array(20+LAMPS*4);
    this.gl=D.createBindGroupLayout({entries:[{binding:0,visibility:VF,buffer:{}},{binding:1,visibility:VF,texture:{sampleType:'depth'}},{binding:2,visibility:VF,texture:{}},{binding:3,visibility:VF,texture:{}}]});
    jobs.push(D.createRenderPipelineAsync({layout:pl(fgl,dgl,this.gl),vertex:{module:fM,entryPoint:'vsV'},fragment:{module:fM,entryPoint:'fsGap',targets:[{format:'rg16float'}]},primitive:{topology:'triangle-list'}}).then(p=>this.pG=p));
    jobs.push(D.createRenderPipelineAsync({layout:pl(fgl,dgl,this.gl),vertex:{module:fM,entryPoint:'vsV'},fragment:{module:fM,entryPoint:'fsRay',targets:[{format:hdrF},{format:hdrF}]},primitive:{topology:'triangle-list'}}).then(p=>this.p=p));
    this.cur=0;this.s=-1e9;this.M=null;this.next=null;this.k=0;this.fresh=true}
  // vol: the picture fsU reads. make: as in setSize (main.js), which also throws them away
  size(w,h,vol,make){const V=x=>x.createView(),two=(k,f)=>[0,1].map(()=>V(make(Math.ceil(w/k),Math.ceil(h/k),f)));this.vol=vol;this.h=two(1,'rgba16float');this.b=two(1,'rg16float');
    // the walk reads the gaps of this picture, the gaps those of the one before
    const g=(c,k,b)=>this.D.createBindGroup({layout:this.gl,entries:[{buffer:this.u},this.v[c],this.h[k],this.b[b]].map((resource,binding)=>({binding,resource}))});this.g=[0,1].map(c=>[0,1].map(k=>g(c,k,k^1)));this.gG=[0,1].map(k=>g(0,k,k));this.fresh=true}
  // where the light looks from: the middle lies ahead of the rider and moves by whole dots of the map, or every beam would tremble when the next one takes over
  aim(P,F,sun){const l=hypot(sun[0],sun[1])||1,X=[-sun[1]/l,sun[0]/l,0],Z=sun.map(v=>-v),Y=[Z[1]*X[2]-Z[2]*X[1],Z[2]*X[0]-Z[0]*X[2],Z[0]*X[1]-Z[1]*X[0]].map(v=>-v),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],n=hypot(F[0],F[1])||1,c=[P[0]+F[0]/n*310,P[1]+F[1]/n*310,P[2]+20],
      grid=(a,h)=>{const u=2*h/this.q.map;return round(dot(c,a)/u)*u},x=grid(X,WIDE),y=grid(Y,HIGH),z=dot(c,Z),M=new Float32Array(16);
    [[X,1/WIDE,-x/WIDE],[Y,1/HIGH,-y/HIGH],[Z,1/(BACK+FRONT),(BACK-z)/(BACK+FRONT)]].forEach(([a,k,d],r)=>{for(let i=0;i<3;i++)M[i*4+r]=a[i]*k;M[12+r]=d});M[15]=1;return M}
  // among the shade maps of a picture. s: where the rider is, P, F: the camera and which way the road goes on, list(): all there is to draw, in as many parts as the map takes, put(k,part,s): draws one of them, fA: the numbers of the picture, see: See
  map(e,{s,P,F,sun,list,put,fA,see}){const D=this.D,q=this.q,turned=this.sun&&hypot(...sun.map((v,i)=>v-this.sun[i]))>.002,jump=!this.M||abs(s-this.s)>4*STEP;
    if(jump||!this.next&&(turned||abs(s-this.s)>STEP)){this.next={s,M:this.aim(P,F,sun),l:list(q.parts),k:0,all:jump};this.sun=[...sun]}
    const m=this.next;if(!m)return;const b=fA.slice();b.set(m.M,64);D.queue.writeBuffer(this.uS,0,b);see.light(m.M);
    const k=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:this.v[this.cur^1],depthClearValue:1,depthLoadOp:m.k?'load':'clear',depthStoreOp:'store'}});do put(k,m.l[m.k++],m.s);while(m.all&&m.k<m.l.length);k.end();
    if(m.k>=m.l.length){this.cur^=1;this.s=m.s;this.M=m.M;this.next=null}}
  // moved: the ride has gone back to the beginning of its ring (main.js, move)
  move(d,l){for(const m of[this,this.next])if(m?.M){for(let r=0;r<4;r++)m.M[12+r]+=m.M[r]*d[0]+m.M[4+r]*d[1]+m.M[8+r]*d[2];m.s-=l}}
  // low: how low the sun stands makes the haze plain to see. at noon there is hardly any of it
  draw(e,{fbg,dep0,c,F,sun,night,cloud=0,cut,strong=1}){const a=this.a;if(this.M)a.set(this.M);const low=max(0,min(1,(.42-sun[2])/.34)),lit=max(max(0,min(1,night*9))*(.16+2.6*max(0,min(1,(night-.15)/.85))),.10*max(0,min(1,(cloud-.3)/.35)));a.set([this.M?1:0,this.fresh||cut?0:1,strong*BEAM*(.25+.75*low),lit],16);
    a.fill(0,20);if(night>0&&this.lamps.length){const l=[];for(const[x,y,z,h]of this.lamps){const d=hypot(x-c[0],y-c[1]);if(d<170&&(x-c[0])*F[0]+(y-c[1])*F[1]>-14)l.push([d,x,y,z,h])}l.sort((p,q)=>p[0]-q[0]).slice(0,LAMPS).forEach(([d,x,y,z,h],i)=>a.set([x+Math.sin(h)*1.36,y+Math.cos(h)*1.36,z+5.52,max(0,1-d/170)],20+i*4))}
    this.D.queue.writeBuffer(this.u,0,a);this.k^=1;const w=this.k^1;{const k=e.beginRenderPass({colorAttachments:[{view:this.b[this.k],loadOp:'clear',storeOp:'store'}]});k.setPipeline(this.pG);k.setBindGroup(0,fbg);k.setBindGroup(1,dep0);k.setBindGroup(2,this.gG[w]);k.draw(3);k.end()}
    const k=e.beginRenderPass({colorAttachments:[this.vol,this.h[this.k]].map(view=>({view,loadOp:'clear',storeOp:'store'}))});k.setPipeline(this.p);k.setBindGroup(0,fbg);k.setBindGroup(1,dep0);k.setBindGroup(2,this.g[this.cur][w]);k.draw(3);k.end();this.fresh=false}
}
