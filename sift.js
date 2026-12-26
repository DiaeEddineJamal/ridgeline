// The same as Woods.put (woods.js), done by the graphics card: which plants and stones a picture shows, and in which of their shapes. The processor only says which patches can have any, some hundred lines of four numbers; the card goes through what stands in them, thing by thing, and draws what it found without anybody having to be told how much that was.
// for roads and levels where much grows (main.js). ?sift=0 leaves it out, ?sift=1 takes it everywhere. the shade maps still choose with see.js
// store: all things of all stretches that are laid, seven numbers each, as they lie in w.raw. heaps: up to 64 of them that lie side by side, and of which kind they are: one workgroup each. kinds: what holds for all things of a kind on a stretch. args: one draw for every shape, the card counts how many. shown: the chosen things, each shape has a part of its own, as large as it can get
import {whole,HEAP,STEP} from './woods.js';
const {min,max,ceil,hypot,abs}=Math,HEAPS=64,SHAPES=4,KIND=8+SHAPES*8,THING=28;
export const SIFT=/*wgsl*/`
struct View{p:array<vec4f,5>,c:vec4f}
struct Shape{a0:f32,d0:f32,d1:f32,fade:f32,at:u32,arg:u32,room:u32,pad:u32}
struct Kind{r:f32,lo:f32,hi:f32,tuft:f32,more:f32,born:f32,shapes:u32,soft:f32,s:array<Shape,${SHAPES}>}
@group(0) @binding(0) var<uniform> V:View;
@group(0) @binding(1) var<storage,read> store:array<u32>;
@group(0) @binding(2) var<storage,read> heaps:array<vec4u>;
@group(0) @binding(3) var<storage,read> kinds:array<Kind>;
@group(0) @binding(4) var<storage,read_write> args:array<atomic<u32>>;
@group(0) @binding(5) var<storage,read_write> shown:array<u32>;
@compute @workgroup_size(${HEAPS}) fn sift(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_index) i:u32){
  let h=heaps[g.x];if(i>=h.y){return;}
  let o=(h.x+i)*7u;let b=vec3f(bitcast<f32>(store[o]),bitcast<f32>(store[o+1u]),bitcast<f32>(store[o+2u]));let d=distance(b,V.c.xyz);
  let n=kinds[h.z].shapes;
  // soft: what is sown thins out toward the end of the way, each thing at a distance of its own, or all of them would end along one line
  let end=kinds[h.z].s[n-1u].d1*mix(1.,.34+.66*fract(b.x*7.31+b.y*3.17),kinds[h.z].soft);if(d>=end){return;}
  // the ball round it, as See.balls has it (see.js), and the five planes of the picture
  let s=bitcast<f32>(store[o+3u]);let t=kinds[h.z].hi*s;let l=kinds[h.z].lo*s;let k=max(t,0.);
  let r=length(vec2f(kinds[h.z].r*s+k*.02+select(.02,k*(.8+.2*k)+.05,kinds[h.z].tuft>.5),(t-l)*.5))+kinds[h.z].more;let m=vec4f(b.xy,b.z+(t+l)*.5,1.);
  for(var j=0u;j<5u;j++){if(dot(V.p[j],m)<-r){return;}}
  let w=store[o+4u]&0xffffffu;let born=kinds[h.z].born;
  for(var j=0u;j<n;j++){let q=kinds[h.z].s[j];if(d<q.a0||d>=q.d1){continue;}
    var c=128u;if(d>q.fade){c=136u+min(113u,u32(113.*(d-q.fade)/(q.d1-q.fade)));}else if(d<q.d0){c=1u+min(119u,u32(119.*(d-q.a0)/(q.d0-q.a0)));}
    if(kinds[h.z].soft>0.&&d>end*.84){let e=136u+min(113u,u32(113.*(d/end-.84)/.16));if(c>=128u){c=max(c,e);}else{c=min(c,1u+u32(119.*(1.-d/end)/.16));}}
    if(born<1.&&(c>=128u||f32(c)>born*120.)){c=1u+u32(born*119.);}
    let e=atomicAdd(&args[q.arg*5u+1u],1u);if(e>=q.room){continue;}let a=(q.at+e)*7u;
    shown[a]=store[o];shown[a+1u]=store[o+1u];shown[a+2u]=store[o+2u];shown[a+3u]=store[o+3u];shown[a+4u]=w|(c<<24u);shown[a+5u]=store[o+5u];shown[a+6u]=store[o+6u];}
}`;
export class Sift{
  constructor(D,BU,test,spare){Object.assign(this,{D,BU,test,spare,on:false,all:new Map(),free:[],top:0,parts:[],ids:new Map(),n:0,m:0,k:0,turns:0,most:Math.floor(min(D.limits.maxStorageBufferBindingSize,D.limits.maxBufferSize)/THING)});
    this.H=new Uint32Array(4096);this.K=new Float32Array(KIND*64);this.Ku=new Uint32Array(this.K.buffer);this.A=new Uint32Array(5*64);this.V=new Float32Array(24);this.sum=new Float64Array(SHAPES);this.view=this.buf(96,BU.UNIFORM);this.store=this.buf(THING*65536,BU.STORAGE|BU.COPY_SRC);this.shown=this.buf(THING*32768,BU.STORAGE|BU.VERTEX);this.made=this.make()}
  buf(size,usage){return this.D.createBuffer({size,usage:usage|this.BU.COPY_DST})}
  // until it stands, and where it cannot, the processor chooses
  async make(){const{D}=this;try{D.pushErrorScope('validation');const m=D.createShaderModule({code:SIFT,label:'sift'}),bad=D.popErrorScope();this.p=await D.createComputePipelineAsync({layout:'auto',compute:{module:m,entryPoint:'sift'}});const e=await bad;if(e)throw new Error(e.message);this.on=true}catch(e){console.warn('plants are chosen by the processor',e);this.off=true;this.store.destroy();this.shown.destroy();this.all.clear()}}
  // ---------- the things of a kind on a stretch, there as long as that is laid
  take(w,D){D.at=-1;const l=w.ball.of,n=w.raw.length/7;if(this.off||!l||!n||D.S.length>SHAPES)return;const at=this.place(n);if(at<0)return;D.at=at;D.n_=n;D.era=this.turns;this.all.set(w,D);
    // more: by how much a ball is larger than the card will make it. that is nothing, but for things that lean from the start
    const[r,lo,hi,tuft]=l,b=w.ball,F=D.F;let more=0;for(let i=0;i<n;i++){const s=F[i*7+3],t=hi*s,k=max(t,0);more=max(more,b[i*4+3]-hypot(r*s+k*.02+(tuft?k*(.8+.2*k)+.05:.02),(t-lo*s)/2))}D.more=more+.01;D.of=l;this.D.queue.writeBuffer(this.store,at*THING,w.raw);
    // the list that was made for drawing all of them at once (?all=1) is of no use any more, and as large as this one
    if(this.spare&&w.bins)w.inst.destroy()}
  place(n){const f=this.free;for(let i=0;i<f.length;i++)if(f[i][1]>=n){const at=f[i][0];f[i][0]+=n;if(!(f[i][1]-=n))f.splice(i,1);return at}
    const at=this.top;if(at+n>this.most)return -1;this.top+=n;const had=this.store.size/THING;if(this.top>had){const b=this.buf(min(this.most,ceil(max(this.top*1.1,had*1.5)))*THING,this.BU.STORAGE|this.BU.COPY_SRC),e=this.D.createCommandEncoder();e.copyBufferToBuffer(this.store,0,b,0,this.store.size);this.D.queue.submit([e.finish()]);this.store.destroy();this.store=b;this.bg=null}return at}
  // gives back the places of what is no longer there
  sweep(world){let gone=false;const l=new Set(world);for(const[w,D]of this.all)if(!l.has(w)){this.all.delete(w);this.free.push([D.at,D.n_]);D.at=-1;gone=true}if(!gone)return;const f=this.free.sort((a,b)=>a[0]-b[0]);for(let i=f.length-1;i>0;i--)if(f[i-1][0]+f[i-1][1]===f[i][0]){f[i-1][1]+=f[i][1];f.splice(i,1)}const z=f.at(-1);if(z[0]+z[1]===this.top){this.top=z[0];f.pop()}}
  // ---------- one picture. turning: the light of everything is going over to another time of day (shift.js), so what is in view is sent anew by and by, and once more when that is over
  begin(see,woods,turning){this.see=see;this.woods=woods;this.m=this.k=this.n=0;this.pic=(this.pic||0)+1;this.used=0;if(turning)this.turns++;this.room=8000;if(this.back?.full&&!this.back.busy)this.tell()}
  // one kind on one stretch: which of its patches can have something in the picture. false: the processor has to do it
  add(w,D,end){const{woods,see}=this;if(!D.far||!woods.make(w,D))return true;if(D.at<0)return false;const c=woods.c,cx=c[0],cy=c[1],cz=c[2],P=see.P,U=D.U,{B,T,H,S,far}=D,N=D.n,sum=this.sum;const all=whole(P,U[0],U[1],U[2],U[3]);if(!all)return true;
    const last=end>1e8?1e9:ceil(end/STEP),m0=this.m;let from=0,to=0;sum.fill(0);
    for(let i=0,j=0;i<N;i++,j+=4){if(i%HEAP===0&&N>HEAP){const h=j/HEAP,x=H[h]-cx,y=H[h+1]-cy,z=H[h+2]-cz,r=H[h+3]+far;if(x*x+y*y+z*z>=r*r||all<2&&!whole(P,H[h],H[h+1],H[h+2],H[h+3])){i+=HEAP-1;j+=HEAP*4-4;continue}}
      const x=B[j]-cx,y=B[j+1]-cy,z=B[j+2]-cz,r=B[j+3],q=x*x+y*y+z*z;if(q>=(r+far)*(r+far)||T[i*3+2]>=last||all<2&&!whole(P,B[j],B[j+1],B[j+2],r))continue;
      const e=Math.sqrt(q),a=T[i*3],b=T[i*3+1];for(let h=0;h<S.length;h++)if(e-r<S[h].d1&&e+r>=S[h].a0)sum[h]+=b-a;if(a!==to){this.heap(D.at,from,to);from=a}to=b}
    this.heap(D.at,from,to);if(this.m===m0)return true;
    if(D.era!==this.turns&&(this.turns-D.era>240||(this.pic+this.k)%5===0&&this.room>0)){this.room-=D.n_;D.era=this.turns;this.D.queue.writeBuffer(this.store,D.at*THING,w.raw)}
    const o=this.k++*KIND;if(o+KIND>this.K.length){const K=new Float32Array(this.K.length*2);K.set(this.K);this.K=K;this.Ku=new Uint32Array(K.buffer)}const{K,Ku}=this,l=D.of;K[o]=l[0];K[o+1]=l[1];K[o+2]=l[2];K[o+3]=l[3];K[o+4]=D.more;K[o+5]=w.born?min(1,(woods.now-w.born)/1100):1;Ku[o+6]=S.length;K[o+7]=D.soft||0;
    // the same shape on several stretches is one draw
    const R=D.parts||(D.parts=S.map(s=>this.part(w,s.q)));for(let h=0;h<S.length;h++){const s=S[h],p=o+8+h*8,q=R[h];if(q.pic!==this.pic){q.pic=this.pic;q.lead=w;q.n=0;q.arg=this.n;this.parts[this.n++]=q}q.n+=sum[h];K[p]=s.a0;K[p+1]=s.first?0:s.d0;K[p+2]=s.d1;K[p+3]=s.out;Ku[p+5]=q.arg}
    D.pic=this.pic;this.list[this.k-1]=D;return true}
  heap(at,a,b){for(;a<b;a+=HEAPS){if(this.m*4+4>this.H.length){const H=new Uint32Array(this.H.length*2);H.set(this.H);this.H=H}const H=this.H,o=this.m++*4;H[o]=at+a;H[o+1]=min(HEAPS,b-a);H[o+2]=this.k}}
  part(w,q){const id=x=>{let i=this.ids.get(x);if(i===undefined)this.ids.set(x,i=this.ids.size);return i},k=`${id(q.vb)} ${id(w.p)} ${id(w.pz)} ${!!w.last}`;let p=this.ids.get(k);if(!p)this.ids.set(k,p={q,pic:-1,lead:null,n:0,at:0,arg:0,share:.3});return p}
  list=[];
  // hands it all over and lets the card choose. before the picture's own pass
  run(e){const{D,BU,n,m,k,parts,V,Ku}=this;if(!m)return;const Q=D.queue;let at=0;if(this.A.length<n*5)this.A=new Uint32Array(n*10);const A=this.A;for(let i=0;i<n;i++){const p=parts[i],o=i*5;p.at=at;at+=p.n;A[o]=p.q.n;A[o+1]=A[o+2]=A[o+3]=A[o+4]=0}this.used=at;
    for(let i=0;i<k;i++){const R=this.list[i].parts;for(let h=0;h<R.length;h++){const o=i*KIND+8+h*8;Ku[o+4]=R[h].at;Ku[o+6]=R[h].n}}
    const grow=(name,size,usage)=>{if(!this[name]||this[name].size<size){this[name]?.destroy();this[name]=this.buf(max(size,min(ceil(size*1.5/16)*16,this.most*THING)),usage);this.bg=null}};grow('heaps',m*16,BU.STORAGE);grow('kinds',k*KIND*4,BU.STORAGE);grow('args',n*20,BU.STORAGE|BU.INDIRECT|BU.COPY_SRC);grow('shown',at*THING,BU.STORAGE|BU.VERTEX);
    V.set(this.see.P);V.set(this.woods.c,20);Q.writeBuffer(this.view,0,V);Q.writeBuffer(this.heaps,0,this.H,0,m*4);Q.writeBuffer(this.kinds,0,Ku,0,k*KIND);Q.writeBuffer(this.args,0,A,0,n*5);
    this.bg??=D.createBindGroup({layout:this.p.getBindGroupLayout(0),entries:[this.view,this.store,this.heaps,this.kinds,this.args,this.shown].map((buffer,binding)=>({binding,resource:{buffer}}))});
    {const c=e.beginComputePass();c.setPipeline(this.p);c.setBindGroup(0,this.bg);c.dispatchWorkgroups(min(65535,m));c.end()}
    if(this.test)this.count(e)}
  // test pictures only: how many it chose. counted: how many draws had room for less than was found (that would be a mistake), share, of each shape: how much of what the patches hold is really shown, by which its triangles are reckoned
  count(e){const s=this.args.size;let b=this.back;if(b?.busy||b?.full)return;if(!b||b.b.size<s){b?.b.destroy();b=this.back={b:this.D.createBuffer({size:s,usage:this.BU.MAP_READ|this.BU.COPY_DST})}}e.copyBufferToBuffer(this.args,0,b.b,0,s);b.n=this.n;b.parts=this.parts.slice(0,this.n);b.room=b.parts.map(p=>p.n);b.full=true}
  tell(){const b=this.back;b.busy=true;b.b.mapAsync(1).then(()=>{const a=new Uint32Array(b.b.getMappedRange());let n=0,all=0,short=0;for(let i=0;i<b.n;i++){n+=a[i*5+1];all+=b.room[i];if(b.room[i])b.parts[i].share=a[i*5+1]/b.room[i];if(a[i*5+1]>b.room[i])short++}b.b.unmap();this.counted={things:n,room:all,short};b.busy=b.full=false}).catch(()=>{})}
}
