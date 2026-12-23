// The sea on High and Ultra, moved the way water moves: some hundred thousand waves of a wind sea and a swell, each running as fast as waves of its length do on deep water, added up on the graphics card for every picture (Tessendorf; an inverse Fourier transform of 256 x 256 in three sizes).
// What comes out are pictures the sea is painted with: slope, height, foam where a crest folds over, and how steep it is inside one dot, so that the glitter stays right as far as the horizon.
export const TILES=[1270,233,41],N=256;
const HEAD=/* wgsl */`const N=256u;const TAU=6.2831853;struct Q{t:f32,dt:f32,gain:f32,first:f32};@group(0) @binding(0) var<uniform> q:Q;`;
// one line of 256 at a time, four pairs of numbers wide
const FFT=/* wgsl */`${HEAD}
struct C{a:vec4f,b:vec2f,c:vec2f};@group(0) @binding(1) var<storage,read_write> d:array<vec4f>;struct R{down:u32};@group(0) @binding(2) var<uniform> r:R;
var<workgroup> w:array<array<vec4f,2>,256>;
fn turn(z:vec4f,c:vec2f)->vec4f{return vec4f(z.x*c.x-z.y*c.y,z.x*c.y+z.y*c.x,z.z*c.x-z.w*c.y,z.z*c.y+z.w*c.x);}
fn at(g:vec3u,i:u32)->u32{let l=g.z*N*N;return (l+select(g.x*N+i,i*N+g.x,r.down==1u))*2u;}
@compute @workgroup_size(64) fn cs(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_id) l:vec3u){
 for(var k=0u;k<4u;k++){let i=l.x*4u+k;let s=at(g,reverseBits(i)>>24u);w[i][0]=d[s];w[i][1]=d[s+1u];}
 for(var s=0u;s<8u;s++){workgroupBarrier();let h=1u<<s;for(var k=0u;k<2u;k++){let b=l.x*2u+k;let j=b&(h-1u);let i=((b>>s)<<(s+1u))+j;let a=TAU*f32(j)/f32(2u*h);let c=vec2f(cos(a),sin(a));
  let y0=turn(w[i+h][0],c);let y1=turn(w[i+h][1],c);let x0=w[i][0];let x1=w[i][1];w[i][0]=x0+y0;w[i][1]=x1+y1;w[i+h][0]=x0-y0;w[i+h][1]=x1-y1;}}
 workgroupBarrier();for(var k=0u;k<4u;k++){let i=l.x*4u+k;let s=at(g,i);d[s]=w[i][0];d[s+1u]=w[i][1];}}`;
// the waves at this moment. two real pictures share one pair of numbers
const GO=/* wgsl */`${HEAD}
@group(0) @binding(1) var<storage,read_write> d:array<vec4f>;@group(0) @binding(2) var<storage,read> h0:array<vec4f>;@group(0) @binding(3) var<storage,read> kk:array<vec4f>;
fn mu(a:vec2f,b:vec2f)->vec2f{return vec2f(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}fn im(a:vec2f)->vec2f{return vec2f(-a.y,a.x);}
@compute @workgroup_size(8,8) fn cs(@builtin(global_invocation_id) g:vec3u){let i=g.z*N*N+g.y*N+g.x;let k=kk[i];let w=k.z*q.t;let c=vec2f(cos(w),sin(w));let z=h0[i];
 let h=(mu(z.xy,vec2f(c.x,-c.y))+mu(z.zw,c))*q.gain;let u=k.xy*k.w;
 // height with slope x; slope y with the squeeze along x; the squeeze along y with the one across
 let sx=im(h)*k.x;let sy=im(h)*k.y;d[i*2u]=vec4f(h+im(sx),sy+im(h*k.x*u.x));d[i*2u+1u]=vec4f(h*k.y*u.y+im(h*k.x*u.y),0.,0.);}`;
const OUT=/* wgsl */`${HEAD}
@group(0) @binding(1) var<storage,read_write> d:array<vec4f>;@group(0) @binding(2) var<storage,read_write> foam:array<f32>;@group(0) @binding(3) var o:texture_storage_2d_array<rgba16float,write>;
const CHOP=1.15;
@compute @workgroup_size(8,8) fn cs(@builtin(global_invocation_id) g:vec3u){let i=g.z*N*N+g.y*N+g.x;let a=d[i*2u];let b=d[i*2u+1u];
 let xx=1.-CHOP*a.w;let yy=1.-CHOP*b.x;let xy=CHOP*b.y;let j=xx*yy-xy*xy;
 // crests are narrow and steep, troughs wide and flat
 let s=vec2f(a.y/max(xx,.35),a.z/max(yy,.35));
 // foam is made where the water folds over, and thins out behind the wave over some seconds
 let was=select(foam[i],0.,q.first>.5);let made=smoothstep(.52,.12,j);let f=max(was*exp(-q.dt/mix(1.6,4.5,was)),made);foam[i]=f;
 textureStore(o,vec2i(g.xy),i32(g.z)*2,vec4f(s,a.x,f));textureStore(o,vec2i(g.xy),i32(g.z)*2+1,vec4f(s*s,s.x*s.y,j));}`;
const MIP=/* wgsl */`@group(0) @binding(0) var t:texture_2d_array<f32>;@group(0) @binding(1) var o:texture_storage_2d_array<rgba16float,write>;
@compute @workgroup_size(8,8) fn cs(@builtin(global_invocation_id) g:vec3u){let p=vec2i(g.xy)*2;let l=i32(g.z);textureStore(o,vec2i(g.xy),l,(textureLoad(t,p,l,0)+textureLoad(t,p+vec2i(1,0),l,0)+textureLoad(t,p+vec2i(0,1),l,0)+textureLoad(t,p+vec2i(1,1),l,0))*.25);}`;
export class Ocean{
  // wind: metres a second ten metres above the water. from: where it goes, radians from east. swell: height of the long waves from far away in metres, theirs: where those go
  constructor(D,{wind=8,to=.4,swell=1.3,theirs=.1}={}){this.D=D;this.was=null;const BU=GPUBufferUsage,TU=GPUTextureUsage,n=N*N*3,G=9.81;
    let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},gauss=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.2831853*rnd());
    // how much there is of a wave, by its length and its way: a wind sea (JONSWAP) and the swell
    const peak=22*(G*G/(wind*9e4))**(1/3),sea=(w,p,al,g)=>w<=0?0:al*G*G/w**5*Math.exp(-1.25*(p/w)**4)*g**Math.exp(-((w-p)**2)/(2*((w<=p?.07:.09)*p)**2)),al=.076*(wind*wind/(9e4*G))**.22,ps=6.2831853/11.5,as=(swell/4)**2;
    const spread=(a,w)=>{const d=Math.cos(a-to);return d>0?d*d*(2/Math.PI)*.86+.022:.022},swellAt=(w,a)=>as*Math.exp(-((w-ps)**2)/(2*.055**2))/(.055*2.5066)*Math.max(0,Math.cos(a-theirs))**14*1.36;
    const S=(kx,ky)=>{const k=Math.hypot(kx,ky);if(k<1e-5)return 0;const w=Math.sqrt(G*k),a=Math.atan2(ky,kx),dw=G/(2*w);return(sea(w,peak,al,3.3)*spread(a,w)+swellAt(w,a))*dw/k*Math.exp(-((k*.045)**2))};
    const h0=new Float32Array(n*4),kk=new Float32Array(n*4),r=new Float32Array(N*N*2);
    TILES.forEach((L,c)=>{const dk=6.2831853/L,lo=c?6.2831853/TILES[c]*5.5:0,hi=c<2?6.2831853/TILES[c+1]*5.5:1e9;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,kx=(x<N/2?x:x-N)*dk,ky=(y<N/2?y:y-N)*dk,k=Math.hypot(kx,ky),m=k>lo&&k<=hi&&x!==N/2&&y!==N/2?Math.sqrt(S(kx,ky)*dk*dk)/2:0;r[i*2]=gauss()*m;r[i*2+1]=gauss()*m}
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,j=((N-y)%N)*N+(N-x)%N,o=(c*N*N+i)*4,kx=(x<N/2?x:x-N)*dk,ky=(y<N/2?y:y-N)*dk,k=Math.hypot(kx,ky);h0.set([r[i*2],r[i*2+1],r[j*2],-r[j*2+1]],o);kk.set([kx,ky,Math.sqrt(G*k),k>0?1/k:0],o)}});
    const buf=(size,u)=>D.createBuffer({size,usage:u}),put=a=>{const b=buf(a.byteLength,BU.STORAGE|BU.COPY_DST);D.queue.writeBuffer(b,0,a);return b},pipe=code=>D.createComputePipeline({layout:'auto',compute:{module:D.createShaderModule({code}),entryPoint:'cs'}}),set=(p,...l)=>D.createBindGroup({layout:p.getBindGroupLayout(0),entries:l.map((r,i)=>({binding:i,resource:r instanceof GPUBuffer?{buffer:r}:r}))});
    this.q=buf(16,BU.UNIFORM|BU.COPY_DST);const d=buf(n*32,BU.STORAGE),foam=buf(n*4,BU.STORAGE),dir=[0,1].map(i=>{const b=buf(16,BU.UNIFORM|BU.COPY_DST);D.queue.writeBuffer(b,0,new Uint32Array([i]));return b});
    const M=this.levels=Math.log2(N)+1;this.map=D.createTexture({size:[N,N,6],format:'rgba16float',mipLevelCount:M,usage:TU.TEXTURE_BINDING|TU.STORAGE_BINDING});const v=i=>this.map.createView({dimension:'2d-array',baseMipLevel:i,mipLevelCount:1});
    this.go=pipe(GO);this.fft=pipe(FFT);this.end=pipe(OUT);this.mip=pipe(MIP);this.sGo=set(this.go,this.q,d,put(h0),put(kk));
    // the line shader names the time as well, though it has no use for it
    this.sF=dir.map(b=>D.createBindGroup({layout:this.fft.getBindGroupLayout(0),entries:[{binding:1,resource:{buffer:d}},{binding:2,resource:{buffer:b}}]}));this.sEnd=set(this.end,this.q,d,foam,v(0));this.sMip=Array.from({length:M-1},(_,i)=>set(this.mip,v(i),v(i+1)))}
  get view(){return this.map.createView({dimension:'2d-array'})}
  // t: seconds. gain: how much higher than usual, in a storm
  step(e,t,gain=1,pass={}){const dt=this.was===null?0:Math.min(Math.max(t-this.was,0),.1),first=this.was===null||Math.abs(t-this.was)>3;this.was=t;this.D.queue.writeBuffer(this.q,0,new Float32Array([t%7200,dt,gain,first?1:0]));
    const c=e.beginComputePass(pass);c.setPipeline(this.go);c.setBindGroup(0,this.sGo);c.dispatchWorkgroups(N/8,N/8,3);c.setPipeline(this.fft);for(const s of this.sF){c.setBindGroup(0,s);c.dispatchWorkgroups(N,1,3)}
    c.setPipeline(this.end);c.setBindGroup(0,this.sEnd);c.dispatchWorkgroups(N/8,N/8,3);c.setPipeline(this.mip);this.sMip.forEach((s,i)=>{const w=Math.ceil((N>>i+1)/8);c.setBindGroup(0,s);c.dispatchWorkgroups(w,w,6)});c.end()}}
