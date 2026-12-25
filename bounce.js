// Light that goes from one thing to the next: red earth glows on the road's edge and on the rider, snow throws blue and gold back, and what lies under something gets as little of the sky as it really sees. And the fine shade of the sun that no shade map is fine enough for: under a wheel, a stone, a blade of grass.
// All of it is found in the finished picture and its depth. It takes the place of the old shade in corners (shaders.js: fsA, fsB) where a level has a bounce (quality.js); Low and phones keep what they had.
//   packing(D,L)     before the first shader is made: from then on every surface also tells how much of its light comes straight from the sun
//   new Bounce(...)  .light(e,S,group)   once a picture, after all that is solid is drawn and before haze and spray are laid over it
// The way it is found is after "Screen Space Indirect Lighting with Visibility Bitmask" (Therrien, Levesque, Gilet 2023), as three.js does it (examples/jsm/tsl/display/SSGINode.js, MIT, itself after SSRT3 by Olivier Therrien, MIT).
// contact shade, the light thrown on by pale things (rebound) and laying the half-size picture over the full one are after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (engine/contact.ts, core/tsl.ts, engine/post.ts)
// a level says: bounce:{slices, steps: looks to either side of a dot, light: whether colour is carried or only shade, touch: looks toward the sun for the fine shade, 0: none}
import {calm} from './calm.js';
// ---------- what a surface tells. the fourth value of the second picture held how much of its light is soft light, which corners may take away. now it holds twice a number from 1 to 15 besides: how much comes from the sun. 0: it does not say, and is left alone
export const SUNS=14;
export const packed=(soft,sunny)=>soft+2*Math.floor(1.5+SUNS*sunny),opened=w=>{const k=Math.floor(w/2);return{soft:w-2*k,sunny:k?(k-1)/SUNS:null}};
export function tells(c){
  if(c.includes('fn shr(a:vec3f,c:vec3f)->f32{')){const swap=(a,b)=>{if(c.split(a).length!==2)throw new Error('bounce: not once in the shaders: '+a);c=c.replace(a,()=>b)};
    swap('fn shr(a:vec3f,c:vec3f)->f32{return sat(lum3(a)/max(lum3(c),1e-6));}',`fn shr(a:vec3f,c:vec3f)->f32{let q=sat(lum3(a)/max(lum3(c),1e-6));sun_=2.*floor(1.5+${SUNS}.*(1.-q));return q;}`);
    swap('fn vel(o:VO,k:f32,sh:f32)->vec4f{let a=o.c.xy/o.c.w;let b=o.q.xy/max(o.q.w,1e-3);return vec4f((a-b)*vec2f(.5,-.5),k,sh);}','var<private> sun_:f32=0.;\nfn vel(o:VO,k:f32,sh:f32)->vec4f{let a=o.c.xy/o.c.w;let b=o.q.xy/max(o.q.w,1e-3);return vec4f((a-b)*vec2f(.5,-.5),k,sh+sun_);}');
    // the ground works out its motion before its light
    c=c.replace(/(fo\.v=vec4f\(vv\.xy,vv\.z\*\(1\.-\.5\*close\(P1\)\),shr\((?:am\+ev,c|r_\[1\],r_\[0\])\))\);/g,'$1+sun_);')}
  // the rider and what he wears shade themselves by better means (light.js), so no corner takes anything from them, but they do get what is thrown at them
  const his=(am)=>`.985,2.*floor(1.5+${SUNS}.*(1.-sat(dot(${am},vec3f(.2126,.7152,.0722))/max(dot(c,vec3f(.2126,.7152,.0722)),1e-6)))));`;
  if(c.includes('@fragment fn fsK('))c=c.replace('fo.v=vec4f((x-y)*vec2f(.5,-.5),.985,0.);',()=>'fo.v=vec4f((x-y)*vec2f(.5,-.5),'+his('m.alb*e0*am'));
  if(c.includes('@fragment fn fsH('))c=c.replace('fo.v=vec4f((a-b)*vec2f(.5,-.5),.985,0.);if(F.dbg.x==1.)',()=>'fo.v=vec4f((a-b)*vec2f(.5,-.5),'+his('m.alb*amb')+'if(F.dbg.x==1.)');
  // the clouds of the snow course ask the same number how much of the land's light their shade takes
  c=c.replace('var am=v.w;if(am<=.01)',`let k_=floor(v.w*.5);var am=select(v.w,1.-(k_-1.)/${SUNS}.,k_>.5);if(am<=.01)`);
  return c}
export function packing(D,L){if(!L.bounce)return;const make=D.createShaderModule.bind(D);D.createShaderModule=o=>make({...o,code:tells(L.calm?calm(o.code):o.code)})}
// ---------- the passes
const TEXT=({slices=1,steps=10,light=true,touch=10})=>/*wgsl*/`
@group(1) @binding(0) var dep:texture_depth_2d;@group(1) @binding(1) var vlT:texture_2d<f32>;
@group(1) @binding(2) var A:texture_2d<f32>;@group(1) @binding(3) var B:texture_2d<f32>;@group(1) @binding(4) var C:texture_2d<f32>;@group(1) @binding(5) var E:texture_2d<f32>;
struct SO{@builtin(position) p:vec4f,@location(0) q:vec2f};
@vertex fn vsV(@builtin(vertex_index) i:u32)->SO{var o:SO;o.q=vec2f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.);o.p=vec4f(o.q,0.,1.);return o;}
const LUM=vec3f(.2126,.7152,.0722);
fn lz(p:vec2i)->f32{return .05/max(textureLoad(dep,clamp(p,vec2i(0),vec2i(F.res.xy)-1),0),1e-6);}
fn tv_()->vec2f{return vec2f(length(F.cR.xyz),length(F.cU.xyz));}
// a place as the camera sees it: x to the right, y up, z away from it. p: dots of the full picture
fn vp(p:vec2f,z:f32,tv:vec2f)->vec3f{let n=(p*F.res.zw*2.-1.)*vec2f(1.,-1.);return vec3f(n*tv*z,z);}
fn toW(d:vec3f,tv:vec2f)->vec3f{return F.cR.xyz/tv.x*d.x+F.cU.xyz/tv.y*d.y+F.cF.xyz*d.z;}
// how much of a hemisphere is open once light that goes from wall to wall is counted: a hole in snow is never dark (Jimenez 2016)
fn rebound(o:vec3f,a:vec3f)->vec3f{return min(max((((a*2.0404-.3324)*o+(a*-4.7951+.6417))*o+(a*2.7552+.6903))*o,o),vec3f(1.));}
// which way things face, how far off they are, and what light they send out, at half size
struct Pre{@location(0) n:vec4f,@location(1) c:vec4f};
@fragment fn fsPre(o:SO)->Pre{var u:Pre;let p=vec2i(o.p.xy)*2;let z=lz(p);u.n=vec4f(0.,0.,-1.,z);if(z>1500.){return u;}let tv=tv_();let f=vec2f(p)+.5;let P=vp(f,z,tv);
 let l=vp(f+vec2f(-2.,0.),lz(p+vec2i(-2,0)),tv);let r=vp(f+vec2f(2.,0.),lz(p+vec2i(2,0)),tv);let t=vp(f+vec2f(0.,-2.),lz(p+vec2i(0,-2)),tv);let d=vp(f+vec2f(0.,2.),lz(p+vec2i(0,2)),tv);
 let dx=select(P-l,r-P,abs(r.z-z)<abs(l.z-z));let dy=select(P-t,d-P,abs(d.z-z)<abs(t.z-z));var N=normalize(cross(dy,dx));if(dot(N,P)>0.){N=-N;}u.n=vec4f(N,z);
 // four dots of the picture in one. what glitters or shines itself counts only so far, or a single dot of it would light a whole wall
 let c=textureSampleLevel(A,sL,(vec2f(p)+1.)*F.res.zw,0.).rgb;let m=max(max(c.r,max(c.g,c.b))*F.cam.w/1.6,1.);
 u.c=vec4f(select(vec3f(0.),max(c,vec3f(0.))/m,m<1e4),fract(textureLoad(vlT,p,0).z));return u;}
// every dot looks along one line of the picture to either side and marks which of 32 parts of what it could see are taken. a thing is so thick and no thicker, so light comes past behind it; and what takes a part of the view sends its own light instead
const STEPS=${steps};const SLICES=${slices};
struct Seen{@location(0) c:vec4f};
@fragment fn fsGi(o:SO)->@location(0) vec4f{let hp=vec2i(o.p.xy);let q0=textureLoad(A,hp,0);let z=q0.w;if(z>600.){return vec4f(0.,0.,0.,1.);}let tv=tv_();let f=vec2f(hp)*2.+.5;let P=vp(f,z,tv);let N=q0.xyz;let V=normalize(-P);let hs=vec2i(textureDimensions(A));
 let R=clamp(1.6+.12*z,1.6,14.);let rp=min(R/(z*tv.x)*F.res.x*.25,.42*f32(hs.y));if(rp<1.5){return vec4f(0.,0.,0.,1.);}
 let j1=noiseT(o.p.xy);let j2=fract(noiseT(o.p.xy+vec2f(31.,17.))*1.618);let thick=clamp(.22+.05*z,.3,2.2);var open=0.;var sum=vec3f(0.);
 for(var s=0;s<SLICES;s++){let a=(f32(s)+j1)*PI/f32(SLICES);let d=vec2f(cos(a),sin(a));let d3=vec3f(d.x,-d.y,0.);let pn=normalize(cross(d3,V));let T=cross(V,pn);let n=atan2(dot(N,T),dot(N,V));var bits=0u;
  for(var e=0;e<2;e++){let sg=select(1.,-1.,e==1);
   for(var i=0;i<STEPS;i++){let k=(f32(i)+j2)/f32(STEPS);let at=vec2i(floor(o.p.xy+d*sg*max(rp*k*k,f32(i)+1.)));if(any(at<vec2i(0))||any(at>=hs)){break;}
    let s0=textureLoad(A,at,0);if(s0.w>1500.){continue;}let S=vp(vec2f(at)*2.+.5,s0.w,tv);let v=S-P;let b=v-V*thick;
    // the ends of what it covers, as shares of the half circle over the surface, weighed by how much each part would light it
    let h=vec2f(atan2(dot(v,T),dot(v,V)),atan2(dot(b,T),dot(b,V)))-n;let g=sin(clamp(h,vec2f(-PI*.5),vec2f(PI*.5)))*.5+.5;let lo=min(g.x,g.y);let hi=max(g.x,g.y);
    let b0=u32(clamp(lo*32.+j2,0.,32.));let b1=u32(clamp(hi*32.+j2,0.,32.));if(b1<=b0){continue;}let w=select((1u<<(b1-b0))-1u,0xffffffffu,b1-b0>31u)<<b0;let new_=w&~bits;if(new_==0u){continue;}bits|=w;
    ${light?`let dir=normalize(v);let near=smoothstep(.7,1.6,s0.w);sum+=textureLoad(B,at,0).rgb*(f32(countOneBits(new_))/32.*smoothstep(-.05,.35,-dot(s0.xyz,dir))*near);`:''}}}
  open+=1.-f32(countOneBits(bits))/32.;}
 return vec4f(sum/f32(SLICES),open/f32(SLICES));}
// one look a picture is a coarse thing: what the last pictures found is carried along with every surface and added up. a place that was hidden a picture ago begins anew, so nothing drags a trail of light behind it
struct Kept{@location(0) c:vec4f,@location(1) z:vec4f};
@fragment fn fsKeep(o:SO)->Kept{let hp=vec2i(o.p.xy);let hs=vec2i(textureDimensions(A));let q0=textureLoad(A,hp,0);let z=q0.w;var u:Kept;u.z=vec4f(z,0.,0.,1.);if(z>1500.){u.c=vec4f(0.,0.,0.,1.);return u;}
 let tv=tv_();let f=vec2f(hp)*2.+.5;let P=vp(f,z,tv);var m=vec4f(0.);var m2=vec4f(0.);var w=0.;
 for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let at=clamp(hp+vec2i(x,y),vec2i(0),hs-1);let zq=textureLoad(A,at,0).w;let e=abs(dot(vp(vec2f(at)*2.+.5,zq,tv)-P,q0.xyz))/z;let k=exp(-e*140.)*select(.6,1.,x==0&&y==0);let c=textureLoad(B,at,0);m+=c*k;m2+=c*c*k;w+=k;}}
 m/=w;m2/=w;let sd=sqrt(max(m2-m*m,vec4f(0.)));u.c=m;if(F.cU.w<0.||F.t.w<1.){return u;}
 let mv=textureLoad(vlT,hp*2,0).xy;let was=(f-mv*F.res.xy-.5)*.5;let b=floor(was);let t=was-b;
 // how far off this very place was a picture ago
 let W=F.cam.xyz+F.cF.xyz*z+F.cR.xyz*((f.x*F.res.z*2.-1.)*z)+F.cU.xyz*((1.-f.y*F.res.w*2.)*z);let zb=dot(W-F.camP.xyz,F.pF.xyz);
 var h=vec4f(0.);var n=0.;var hw=0.;
 for(var i=0;i<4;i++){let k=vec2i(i&1,i>>1);let at=vec2i(b)+k;if(any(at<vec2i(0))||any(at>=hs)){continue;}let zo=textureLoad(E,at,0);let ok=min(abs(zo.x-zb),abs(zo.x-z))<.045*z+.02;let a=mix(1.-t,t,vec2f(k));let g=(a.x*a.y+1e-3)*select(0.,1.,ok);h+=textureLoad(C,at,0)*g;n+=zo.y*g;hw+=g;}
 if(hw<.05){return u;}h/=hw;n/=hw;
 // the past may be off by as much as the looks round about differ, and a little more
 let wide=sd*1.6+vec4f(vec3f(dot(m.rgb,LUM)*.12+1e-4),.05);let held=clamp(h,m-wide,m+wide);let off=abs(h.a-held.a)*6.;n=min(n*(1.-min(off,.6)),15.);
 u.c=mix(held,m,1./(n+1.));u.z.y=n+1.;return u;}
// ---------- laid over the full picture, which it multiplies: soft light is taken away where little sky is seen, and what is thrown back is added in the colour the surface shows by that same soft light
const TOUCH=${touch};
fn touch(P:vec3f,Nf:vec3f,z:f32,tv:vec2f,p:vec2f)->f32{let L=vec3f(dot(F.sun.xyz,F.cR.xyz)/tv.x,dot(F.sun.xyz,F.cU.xyz)/tv.y,dot(F.sun.xyz,F.cF.xyz));let worth=smoothstep(.05,.25,dot(Nf,L))*smoothstep(.5,1.2,z)*smoothstep(260.,130.,z);if(worth<=0.){return 1.;}
 // it looks only so far as the shade maps leave open: a hand's breadth close by, a few metres far away
 let reach=clamp(z*.045,.10,4.);let Q=P+L*reach;if(Q.z<.1){return 1.;}let a=vec2f(p);let e=((Q.xy/(tv*Q.z))*vec2f(.5,-.5)+.5)*F.res.xy;let j=noiseT(p+vec2f(11.,5.));let slack=z*.0022+.004;var s=0.;
 for(var i=0;i<TOUCH;i++){let t=pow((f32(i)+j)/f32(TOUCH),1.35);let u=mix(a,e,t);if(any(u<vec2f(0.))||any(u>=F.res.xy)){break;}let zr=1./mix(1./P.z,1./Q.z,t);let gap=zr-lz(vec2i(u));if(gap>slack&&gap<reach*.7){s=max(s,1.-t*t*t);}}
 return 1.-s*worth;}
struct Laid{m:vec3f,open:f32,glow:vec3f,hit:f32,sunny:f32,n:vec3f};
fn laid(o:SO)->Laid{var u:Laid;u.m=vec3f(1.);u.open=1.;u.hit=1.;let p=vec2i(o.p.xy);let z=lz(p);if(z>600.){return u;}let v4=textureLoad(vlT,p,0);let k=floor(v4.w*.5);let soft=v4.w-2.*k;if(k<.5&&soft<=.01){return u;}
 let sunny=select(0.,(k-1.)/${SUNS}.,k>.5);let full=select(soft,1.-sunny,k>.5);let his=abs(v4.z-.985)<.004;let leaf=abs(v4.z-.97)<.004;u.sunny=sunny;
 let tv=tv_();let P=vp(o.p.xy,z,tv);let hq=(o.p.xy-.5)*.5;let b=vec2i(floor(hq+.5));let hs=vec2i(textureDimensions(A));let q0=textureLoad(A,clamp(b,vec2i(0),hs-1),0);
 var g=vec4f(0.);var w=1e-5;var N=vec3f(0.);
 for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let at=clamp(b+vec2i(x,y),vec2i(0),hs-1);let nq=textureLoad(A,at,0);let S=vp(vec2f(at)*2.+.5,nq.w,tv)-P;let d=vec2f(at)-hq;let e=exp(-dot(d,d)*.55)/(.004+abs(dot(S,nq.xyz))/z+.12*abs(S.z)/z);g+=textureLoad(C,at,0)*e;N+=nq.xyz*e;w+=e;}}
 g/=w;N=normalize(N);u.open=g.a;u.glow=g.rgb;u.n=N;let far=smoothstep(420.,120.,z);near_(F.brd.x,.5);
 // the sky as this place would see it with nothing in the way. deep under something it had little of it to begin with, which is why light thrown back counts for more there
 let sky_=max(env(toW(N,tv),0),vec3f(1e-4));let had=sky_*mix(.30,1.,g.a);
 let c=textureLoad(B,clamp(b,vec2i(0),hs-1),0).rgb;let alb=clamp(c*full/had,vec3f(.03),vec3f(.88));
 let ao=rebound(vec3f(clamp((g.a-.04)/.90,0.,1.)),alb);
 var add=min(g.rgb/had,vec3f(4.))*full*GLOW_*select(1.,HIS_,his)*select(1.,.6,leaf);
 u.m=vec3f(1.)-(1.-ao)*soft*far+add*far;
${touch?` if(k>.5&&sunny>.08){let one=touch(P,N,z,tv,o.p.xy);u.hit=mix(1.,one,select(.86,.45,leaf||his)*(1.-.8*sat(F.wx[1].x)));let add_=max(u.m-vec3f(sunny),vec3f(.0));u.m=add_+min(vec3f(sunny),u.m)*u.hit;}`:''}
 return u;}
const GLOW_=${light?'2.6':'0.'};const HIS_=.9;
@fragment fn fsOver(o:SO)->@location(0) vec4f{return vec4f(clamp(laid(o).m,vec3f(0.),vec3f(4.)),1.);}
// for looking at one part alone (dbg=21 what is open, 22 light thrown back, 23 the fine shade, 24 which way things face, 25 how much is sun)
@fragment fn fsLook(o:SO)->@location(0) vec4f{let u=laid(o);let k=F.dbg.x;var c=vec3f(u.open);if(k==22.){c=u.glow*F.cam.w;}if(k==23.){c=vec3f(u.hit);}if(k==24.){c=u.n*vec3f(.5,.5,-.5)+.5;}if(k==25.){c=vec3f(u.sunny);}if(k==26.){c=u.m*.4;}return vec4f(c*.5/F.cam.w,1.);}
`;
export class Bounce{
  constructor({D,L,mod,fgl,common,hdrF,jobs,ts,dbg=0}){const VF=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;Object.assign(this,{D,hdrF,dbg,n:0,P:{},ms:[]});
    this.gl=D.createBindGroupLayout({entries:[{binding:0,visibility:VF,texture:{sampleType:'depth'}},...[1,2,3,4,5].map(binding=>({binding,visibility:VF,texture:{}}))]});this.none=D.createTexture({size:[1,1],format:hdrF,usage:GPUTextureUsage.TEXTURE_BINDING});
    const m=mod(common+TEXT(L.bounce),'bounce'),layout=D.createPipelineLayout({bindGroupLayouts:[fgl,this.gl]}),mk=(k,fs,targets)=>jobs.push(D.createRenderPipelineAsync({layout,vertex:{module:m,entryPoint:'vsV'},fragment:{module:m,entryPoint:fs,targets},primitive:{topology:'triangle-list'}}).then(p=>this.P[k]=p)),f=format=>({format});
    mk('pre','fsPre',[f(hdrF),f(hdrF)]);mk('gi','fsGi',[f(hdrF)]);mk('keep','fsKeep',[f(hdrF),f('rg16float')]);
    const one=(srcFactor,dstFactor)=>({srcFactor,dstFactor,operation:'add'});mk('over',dbg>20?'fsLook':'fsOver',[dbg>20?f(hdrF):{format:hdrF,blend:{color:one('dst','zero'),alpha:one('zero','one')}}]);
    if(ts){this.q=D.createQuerySet({type:'timestamp',count:5});this.qb=D.createBuffer({size:40,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});this.qr=[0,1,2].map(()=>({b:D.createBuffer({size:40,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),busy:false}))}}
  // everything that depends on the size of the picture. S: the pictures main.js draws into, made anew whenever that changes; the first three of all are colour, motion and depth
  size(S){if(this.S===S)return;this.S=S;for(const t of this.own||[])t.destroy();this.own=[];const[col,vl,dep]=S.all,w=Math.ceil(col.width/2),h=Math.ceil(col.height/2),T=f=>{const t=this.D.createTexture({size:[w,h],format:f,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});this.own.push(t);return t},V=t=>t.createView();
    const n=T(this.hdrF),c=T(this.hdrF),g=T(this.hdrF),k=[0,1].map(()=>T(this.hdrF)),z=[0,1].map(()=>T('rg16float')),no=this.none,G=(...l)=>this.D.createBindGroup({layout:this.gl,entries:[dep,vl,...l].map((t,binding)=>({binding,resource:V(t)}))});
    this.at={n:V(n),c:V(c),g:V(g),k:k.map(V),z:z.map(V),pre:G(col,no,no,no),gi:G(n,c,no,no),keep:[0,1].map(i=>G(n,g,k[1-i],z[1-i])),over:[0,1].map(i=>G(n,c,k[i],no))}}
  light(e,S,fbg){this.size(S);const a=this.at,i=this.n++&1,P=this.P,t=j=>this.q?{timestampWrites:{querySet:this.q,...(j?{}:{beginningOfPassWriteIndex:0}),endOfPassWriteIndex:j+1}}:{};
    const go=(p,g,views,j,load='clear')=>{const k=e.beginRenderPass({colorAttachments:views.map(view=>({view,loadOp:load,storeOp:'store'})),...t(j)});k.setPipeline(p);k.setBindGroup(0,fbg);k.setBindGroup(1,g);k.draw(3);k.end()};
    go(P.pre,a.pre,[a.n,a.c],0);go(P.gi,a.gi,[a.g],1);go(P.keep,a.keep[i],[a.k[i],a.z[i]],2);go(P.over,a.over[i],[S.col],3,'load');
    if(this.q){const r=this.qr.find(x=>!x.busy);if(r){e.resolveQuerySet(this.q,0,5,this.qb,0);e.copyBufferToBuffer(this.qb,0,r.b,0,40);r.busy=true;this.D.queue.onSubmittedWorkDone().then(()=>r.b.mapAsync(GPUMapMode.READ)).then(()=>{const x=new BigInt64Array(r.b.getMappedRange());this.ms=[0,1,2,3].map(j=>Number(x[j+1]-x[j])/1e6);r.b.unmap();r.busy=false}).catch(()=>{})}}}
}
