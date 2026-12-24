// The finer pictures: every surface at 2048 dots a side on High, at 4096 on Ultra. (L.res in quality.js; on a computer only.)
// Where a finer scan of the same surface exists it is loaded (assets-2k, assets-4k; build/fine.mjs), everything else is enlarged here. All of it is kept in the graphics card's own packed form (BC7), a quarter of the memory: at 4096 a picture takes 22 MB instead of 89.
import {HAVE} from './fine-list.js';
const PACK=/* wgsl */`
@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var<storage,read_write> o:array<vec4u>;struct Q{first:u32,row:u32};@group(0) @binding(2) var<uniform> q:Q;
const W=array<f32,16>(0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.);
var<private> px:array<vec4f,16>;var<private> ix:array<u32,16>;var<private> bits:array<u32,4>;var<private> at:u32;
fn put(v:u32,n:u32){let w=at>>5u;let s=at&31u;bits[w]|=v<<s;if(s+n>32u){bits[w+1u]|=v>>(32u-s);}at+=n;}
// an end of the line: seven bits a channel and one bit they share. the shared bit that comes closer wins
fn end(c:vec4f)->vec4u{let v=clamp(c,vec4f(0.),vec4f(255.));let a=clamp(round(v*.5),vec4f(0.),vec4f(127.));let b=clamp(round((v-1.)*.5),vec4f(0.),vec4f(127.));let ea=a*2.-v;let eb=b*2.+1.-v;if(dot(ea,ea)<=dot(eb,eb)){return vec4u(a)*2u;}return vec4u(b)*2u+1u;}
fn pick(e0:vec4f,e1:vec4f)->f32{let d=e1-e0;let l=max(dot(d,d),1e-6);var err=0.;for(var i=0;i<16;i++){let k=u32(clamp(round(dot(px[i]-e0,d)/l*15.),0.,15.));ix[i]=k;let r=e0+d*W[k]/64.-px[i];err+=dot(r,r);}return err;}
@compute @workgroup_size(8,8) fn cs(@builtin(global_invocation_id) id:vec3u){let size=vec2i(textureDimensions(t));let b=(size+3)/4;if(any(vec2i(id.xy)>=b)){return;}
 var m=vec4f(0.);for(var i=0;i<16;i++){let p=min(vec2i(id.xy)*4+vec2i(i&3,i>>2u),size-1);px[i]=textureLoad(t,p,0)*255.;m+=px[i];}m/=16.;
 var c=mat4x4f();var lo=vec4f(255.);var hi=vec4f(0.);for(var i=0;i<16;i++){let d=px[i]-m;c[0]+=d*d.x;c[1]+=d*d.y;c[2]+=d*d.z;c[3]+=d*d.w;lo=min(lo,px[i]);hi=max(hi,px[i]);}
 var k=0;let g=vec4f(c[0].x,c[1].y,c[2].z,c[3].w);for(var i=1;i<4;i++){if(g[i]>g[k]){k=i;}}var a=c[k]+vec4f(1e-5);for(var i=0;i<6;i++){a=c*a;let l=max(max(abs(a.x),abs(a.y)),max(abs(a.z),abs(a.w)));if(l<1e-9){a=vec4f(.5);break;}a/=l;}a=normalize(a);
 var mn=1e9;var mx=-1e9;for(var i=0;i<16;i++){let d=dot(px[i]-m,a);mn=min(mn,d);mx=max(mx,d);}
 var e0=end(m+a*mn);var e1=end(m+a*mx);var best=pick(vec4f(e0),vec4f(e1));var keep=ix;
 // the ends that fit the choice best, twice over
 for(var n=0;n<2;n++){var aa=0.;var bb=0.;var ab=0.;var ax=vec4f(0.);var bx=vec4f(0.);for(var i=0;i<16;i++){let w=W[ix[i]]/64.;let u=1.-w;aa+=u*u;bb+=w*w;ab+=u*w;ax+=px[i]*u;bx+=px[i]*w;}let det=aa*bb-ab*ab;if(abs(det)<1e-4){break;}
  let f0=end((ax*bb-bx*ab)/det);let f1=end((bx*aa-ax*ab)/det);let e=pick(vec4f(f0),vec4f(f1));if(e<best){best=e;e0=f0;e1=f1;keep=ix;}else{break;}}
 if(keep[0]>7u){let s=e0;e0=e1;e1=s;for(var i=0;i<16;i++){keep[i]=15u-keep[i];}}
 put(64u,7u);for(var i=0;i<4;i++){put(e0[i]>>1u,7u);put(e1[i]>>1u,7u);}put(e0.x&1u,1u);put(e1.x&1u,1u);put(keep[0],3u);for(var i=1;i<16;i++){put(keep[i],4u);}
 o[q.first+id.y*q.row+id.x]=vec4u(bits[0],bits[1],bits[2],bits[3]);}`;
// enlarging: a smooth curve through the dots round about (Catmull-Rom), a little sharper than that, and never beyond what the nearest four hold, so that edges stay clean
const GROW=/* wgsl */`
@group(0) @binding(0) var t:texture_2d<f32>;struct O{@builtin(position) p:vec4f,@location(0) u:vec2f};
@vertex fn vs(@builtin(vertex_index) i:u32)->O{var o:O;let q=vec2f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.);o.p=vec4f(q,0.,1.);o.u=q*vec2f(.5,-.5)+.5;return o;}
fn cr(x:f32)->vec4f{let a=-.68;let y=1.-x;return vec4f(((a*(x+1.)-5.*a)*(x+1.)+8.*a)*(x+1.)-4.*a,((a+2.)*x-(a+3.))*x*x+1.,((a+2.)*y-(a+3.))*y*y+1.,((a*(y+1.)-5.*a)*(y+1.)+8.*a)*(y+1.)-4.*a);}
override WRAP:bool=true;
@fragment fn fs(o:O)->@location(0) vec4f{let n=vec2i(textureDimensions(t));let p=o.u*vec2f(n)-.5;let b=floor(p);let f=p-b;let x=cr(f.x);let y=cr(f.y);var s=vec4f(0.);var lo=vec4f(1.);var hi=vec4f(0.);
 for(var j=0;j<4;j++){for(var i=0;i<4;i++){let k=vec2i(b)+vec2i(i-1,j-1);let c=textureLoad(t,select(clamp(k,vec2i(0),n-1),(k+n)%n,WRAP),0);s+=c*x[i]*y[j];if(i>0&&i<3&&j>0&&j<3){lo=min(lo,c);hi=max(hi,c);}}}
 let r=(hi-lo)*.10;return clamp(s,max(lo-r,vec4f(0.)),min(hi+r,vec4f(1.)));}`;
export const can=D=>D.features.has('texture-compression-bc');
// how many dots a side a set of pictures gets. res: what the level asks for (High 2048, Ultra 4096), 0 on Low and Medium: as they are, or 1/tex of that. never more than twice what the finest of them really holds: beyond that it is only memory (at 4096 the 38 pictures of plants and stones alone took 810 MB, enlarged from 2048)
const own=n=>/^(t[an]|c[dn])_/.test(n)?2048:1024,best=n=>{const h=HAVE[n];return h?.[2]?4096:h?.[1]?2048:own(n)};
export const sizeOf=(names,res,tex=1)=>res?Math.min(res,Math.max(2048,...names.map(best))):Math.max(...names.map(own))/tex;
// what loads instead of, or besides, the usual files: bytes, for the percentage on the screen
export const more=(names,res)=>names.reduce((s,n)=>{const h=HAVE[n],k=h&&(res>2048?h[2]?2:1:1);return s+(res>=2048&&h&&h[k]?h[k]-h[0]:0)},0);
const from=(n,res)=>{const h=HAVE[n];return!h||res<2048?n:res>2048&&h[2]?`assets-4k/${n.replace(/\.\w+$/,'')}.webp`:h[1]?`assets-2k/${n.replace(/\.\w+$/,'')}.webp`:n};
export class Fine{
  // halve(from view, to view, format): the usual way to the next smaller size
  constructor(D,res,fetched,open,halve){Object.assign(this,{D,res,fetched,open,halve});const TU=GPUTextureUsage,BU=GPUBufferUsage,n=this.n=Math.log2(res)+1,m=D.createShaderModule({code:PACK}),g=D.createShaderModule({code:GROW});
    this.pack=D.createComputePipeline({layout:'auto',compute:{module:m,entryPoint:'cs'}});this.grow=[false,true].map(WRAP=>D.createRenderPipeline({layout:'auto',vertex:{module:g},fragment:{module:g,targets:[{format:'rgba8unorm'}],constants:{WRAP:WRAP?1:0}},primitive:{topology:'triangle-list'}}));
    this.work=D.createTexture({size:[res,res],mipLevelCount:n,format:'rgba8unorm',viewFormats:['rgba8unorm-srgb'],usage:TU.TEXTURE_BINDING|TU.COPY_DST|TU.RENDER_ATTACHMENT});
    // where each size lies in the buffer: rows of blocks at a step of 256 bytes
    this.at=[];let o=0;for(let i=0;i<n;i++){const w=res>>i||1,b=Math.ceil(w/4),row=Math.ceil(b/16)*16;this.at.push({w,b,row,o});o+=row*b}
    this.out=D.createBuffer({size:o*16,usage:BU.STORAGE|BU.COPY_SRC});this.set=this.at.map((a,i)=>{const u=D.createBuffer({size:16,usage:BU.UNIFORM|BU.COPY_DST});D.queue.writeBuffer(u,0,new Uint32Array([a.o,a.row]));return D.createBindGroup({layout:this.pack.getBindGroupLayout(0),entries:[{binding:0,resource:this.work.createView({baseMipLevel:i,mipLevelCount:1})},{binding:1,resource:{buffer:this.out}},{binding:2,resource:{buffer:u}}]})});
    this.free=6;this.queue=[]}
  // so many pictures open at once and no more: at 4096 each takes 64 MB
  async slot(f){if(this.free>0)this.free--;else await new Promise(r=>this.queue.push(r));try{return await f()}finally{const r=this.queue.shift();r?r():this.free++}}
  async tex(names,srgb,pre){const{D,res,n}=this,TU=GPUTextureUsage,t=D.createTexture({size:[res,res,names.length],mipLevelCount:n,format:srgb?'bc7-rgba-unorm-srgb':'bc7-rgba-unorm',usage:TU.TEXTURE_BINDING|TU.COPY_DST});
    await Promise.all(names.map(async(name,z)=>{const file=await this.fetched(from(name,res));await this.slot(async()=>{let b=await this.open(file,pre);if(b.width>res){b.close();b=await this.open(file,pre,res)}this.layer(b,t,z,srgb,pre,!/^(shore|plan|sat|print|t[an]_)/.test(name));b.close();await D.queue.onSubmittedWorkDone()})}));return t}
  layer(b,t,z,srgb,pre,wrap){const{D,res,work,n}=this,TU=GPUTextureUsage;let src=null;
    if(b.width===res)D.queue.copyExternalImageToTexture({source:b},{texture:work,premultipliedAlpha:pre},[res,res]);
    else{src=D.createTexture({size:[b.width,b.height],format:'rgba8unorm',usage:TU.TEXTURE_BINDING|TU.COPY_DST|TU.RENDER_ATTACHMENT});D.queue.copyExternalImageToTexture({source:b},{texture:src,premultipliedAlpha:pre},[b.width,b.height]);
      const e=D.createCommandEncoder(),r=e.beginRenderPass({colorAttachments:[{view:work.createView({baseMipLevel:0,mipLevelCount:1}),loadOp:'clear',storeOp:'store'}]}),p=this.grow[wrap?1:0];r.setPipeline(p);r.setBindGroup(0,D.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:src.createView()}]}));r.draw(3);r.end();D.queue.submit([e.finish()])}
    const f=srgb?'rgba8unorm-srgb':'rgba8unorm',v=i=>work.createView({format:f,baseMipLevel:i,mipLevelCount:1});for(let i=1;i<n;i++)this.halve(v(i-1),v(i),f);
    const e=D.createCommandEncoder(),c=e.beginComputePass();c.setPipeline(this.pack);for(let i=0;i<n;i++){const g=Math.ceil(this.at[i].b/8);c.setBindGroup(0,this.set[i]);c.dispatchWorkgroups(g,g)}c.end();
    this.at.forEach((a,i)=>e.copyBufferToTexture({buffer:this.out,offset:a.o*16,bytesPerRow:a.row*16,rowsPerImage:a.b},{texture:t,mipLevel:i,origin:[0,0,z]},[a.b*4,a.b*4,1]));D.queue.submit([e.finish()]);src?.destroy()}
  done(){this.work.destroy();this.out.destroy()}}
