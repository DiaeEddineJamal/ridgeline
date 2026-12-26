// Snow in the air on the snow course, in the hands of main.js: its buffers, its ways of drawing and when each part comes. how much is thrown and where it flies is in powder.js, how it looks in powder.wgsl.js
import {Powder,SNOW,PHONE,N,thrower} from './powder.js';import {POWDER} from './powder.wgsl.js';
import {place} from './world.js';
import {snowAt,depthOf} from './snowkind.js';
import {Shade,PUFFS} from './puffshade.js';
import {picture} from './tufts.js';
import {SUN} from './peak-const.js';
const {min,max,random,hypot}=Math;
export class Spray{
  // k: what main.js hands over. level: low, medium, high or ultra
  constructor({D,BU,level,phone,mod,jobs,pl,fgl,dgl,format,ds,text,path,run}){const L=this.L=(phone?PHONE:SNOW)[level]||SNOW.medium,P=this.P={};Object.assign(this,{D,path,run,t:0,off:9,was:null,num:new Float32Array(20)});this.powder=new Powder(L);
    const buf=n=>D.createBuffer({size:n*N*4,usage:BU.VERTEX|BU.COPY_DST});this.K=['clod','mist','tuft','grain'];for(const k of this.K)this[k]=buf(max(1,L[k]));this.powder.clear();this.shade=L.shade?new Shade():null;
    this.ub=D.createBuffer({size:256,usage:BU.UNIFORM|BU.COPY_DST});
    const pgl=D.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{}},{binding:1,visibility:GPUShaderStage.VERTEX,texture:{viewDimension:'2d-array'}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{}}]});this.pgl=pgl;this.torn=picture(D).createView();this.box=null;
    const m=mod(text+POWDER+PUFFS.replaceAll('tSea','tPuf')+'@group(2) @binding(1) var tPuf:texture_2d_array<f32>;','dust'),layout=pl(fgl,dgl,pgl),b=(srcFactor,dstFactor)=>({srcFactor,dstFactor,operation:'add'}),over={color:b('one','one-minus-src-alpha'),alpha:b('zero','one')},shade={color:b('dst','zero'),alpha:b('zero','one')};
    const make=(k,vs,fs,stride,blend=over,how='greater')=>jobs.push(D.createRenderPipelineAsync({layout,vertex:{module:m,entryPoint:vs,buffers:stride?[{arrayStride:stride,stepMode:'instance',attributes:[0,1,2,3].map(i=>({shaderLocation:i,offset:i*16,format:'float32x4'}))}]:[]},fragment:{module:m,entryPoint:fs,targets:[{format,blend}]},primitive:{topology:'triangle-list'},depthStencil:ds(how,false)}).then(p=>P[k]=p));
    make('mist','vsM_','fsM_',N*4);make('tuft','vsT_','fsT_',N*4);if(L.clod)make('clod','vsC_','fsC_',N*4);make('grain','vsG_','fsG_',N*4);make('flakes','vsF_','fsG_',0);if(L.shade)make('shade','vsD_','fsD_',N*4*8,shade,'always');}
  // the pictures of the tracks (tracks.js): the shade inside the cloud lies behind them. none: a single dark dot, which says that there is none
  set box(t){this.box_=t;const{D}=this,v=(t?.map||D.createTexture({size:[4,4,2],format:'rgba16float',usage:GPUTextureUsage.TEXTURE_BINDING})).createView({dimension:'2d-array'});this.bg=D.createBindGroup({layout:this.pgl,entries:[{binding:0,resource:{buffer:this.ub}},{binding:1,resource:v},{binding:2,resource:this.torn}]})}
  get box(){return this.box_}
  // the middle of him, and from there to the top of his head: he leans, and his board lies far out to the side then
  body(cur){const m=cur.r.m,p=this.path.at(cur.s??cur.r.s),b=p.h+(cur.r.yaw??cur.slip??0),L=(cur.lean||0)*.85,S=[Math.cos(b),-Math.sin(b),0],h=[0,1,2].map(j=>.88*(S[j]*Math.sin(L)+(j===2?Math.cos(L):0)));this.up_=h;return[m[12]+h[0],m[13]+h[1],m[14]+h[2]]}
  // the numbers of one picture. cur: what the game shows, c: its camera, dt: seconds since the last one, slowed as the ride is. shut: how long the shutter stands open
  step(cur,c,dt,shut){this.at=cur.r.s;this.u=cur.r.u;const W=this.powder,run=this.run,path=this.path,t=this.t+=dt,cam=c.c,all=[cur,...(cur.mates||[]).filter(m=>!m.ghost)];W.wind=[1.4,.9,0];const lies=v=>snowAt(v.s??v.r.s,v.r.u??0);const under=s=>run.drop?.(s)||0;
    if(dt>0)for(let i=0;i<all.length;i++){const v=all[i],s=v.s??v.r.s;if(!v.ski||v.air||v.wing&&!v.down&&!v.skim||v.fall){W.last.delete(i);continue}const q=thrower(v,path,i,cam,{...lies(v),depth:depthOf(lies(v).loose,lies(v).ice,v.v)});if(q.far>165)continue;W.ride(t,dt,q)}
    // many riders side by side share what there is: nothing may be taken away while it still flies
    if(dt>0){W.room=min(1,1.75/max(W.want,.01));W.want=0}
    // he comes down: what the road calls thuds
    if(cur.ski&&cur.thuds?.length){const P=[cur.r.m[12],cur.r.m[13],cur.r.m[14]],s=cur.r.s,p=path.at(s),h=p.h+(cur.slip||0);for(const k of cur.thuds.splice(0))if(k>1.6)W.land(t,P,[Math.sin(h)*cur.v,Math.cos(h)*cur.v,-p.g*cur.v],k,{gz:P[2],sx:-p.g*Math.sin(p.h),sy:-p.g*Math.cos(p.h),deep:lies(cur).loose,ice:lies(cur).ice})}
    // off the snow: it trickles from the board for a moment
    const up=cur.ski&&(cur.air||cur.wing&&!cur.down);this.off=up?this.off+dt:0;if(up&&this.off<1.5&&dt>0){const P=[cur.r.m[12],cur.r.m[13],cur.r.m[14]],s=cur.r.s,p=path.at(s);W.shed(t,dt,P,[Math.sin(p.h)*cur.v,Math.cos(p.h)*cur.v,-p.g*cur.v],this.off,p.z-under(s))}
    if(dt>0&&this.L.veils&&run.GATE&&cur.r.s>run.GATE-70)W.veils(t,dt,()=>{const s=cur.r.s-6+70*random(),u=(random()-.5)*44,p=path.at(s),q=place(path,s,u,0);return[q[0],q[1],p.z+(run.floor?.(s,u)??-under(s)),-p.g*Math.sin(p.h),-p.g*Math.cos(p.h)]},.8);
    W.cover(t,cam,c.F,Math.tan(c.fov*Math.PI/360)*.5625);for(const k of this.K)W[k].send(this.D,this[k]);
    const n=this.num;n.fill(0);n.set([t,shut,W.lim,run.FLURRY||0,...W.wind.slice(0,2),0,1,...this.body(cur),cur.fall?0:1],0);n.set(this.up_,16);if(this.was&&dt>0){const d=cam.map((x,j)=>(x-this.was[j])/dt);if(hypot(...d)<90)n.set(d,12)}this.was=cam.slice();
    if(this.shade&&this.box&&dt>0&&(this.turn=!this.turn)&&this.shade.fill([W.mist,W.tuft],t,W.wind,SUN,[cur.r.m[12],cur.r.m[13],cur.r.m[14]]))this.shade.send(this.D,this.box.map,this.box.many);
    this.D.queue.writeBuffer(this.ub,0,n)}
  // a body strikes the snow. x: where, v: how it flies, k: how hard, about 0 to 1.5. half a cloud: the camera looks at him through it (film.js, fallen)
  hit(x,v,k){const s=this.at||0,p=this.path.at(s);if(k>.08)this.powder.land(this.t,x,v,1.4+5*k,{few:.5,gz:x[2],sx:-p.g*Math.sin(p.h),sy:-p.g*Math.cos(p.h),deep:max(.35,snowAt(s,this.u||0).loose),ice:.5*snowAt(s,this.u||0).ice})}
  // the shade on the snow, before the picture is steadied
  soft(k){const{P,L}=this;if(!P.shade)return;k.setBindGroup(2,this.bg);k.setPipeline(P.shade);k.setVertexBuffer(0,this.tuft);k.draw(6,Math.floor(L.tuft/8))}
  // all the rest comes after it, or it would leave trails and be smeared into a fog. the oldest first, so that nothing changes its place in front of another
  late(k){const{P,L,powder:W}=this;k.setBindGroup(2,this.bg);for(const n of this.K){if(!L[n]||!P[n])continue;const h=W[n].head;k.setPipeline(P[n]);k.setVertexBuffer(0,this[n]);if(h<L[n])k.draw(6,L[n]-h,0,h);if(h)k.draw(6,h)}if(L.flakes){k.setPipeline(P.flakes);k.draw(6,L.flakes)}}
}
