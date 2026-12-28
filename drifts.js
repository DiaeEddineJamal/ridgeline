// How the snow itself lies, before anybody rides in it: wind drifts with a soft and a steep side, the plates and balls that have rolled down from the banks, small ripples. It is worked out once on the card into a sheet that joins at its rims, and laid along the course into the pictures of the tracks (tracks.js), under every track.
// So it is one thing for everybody: shape near the rider (deep.js), light and shade as far as those pictures reach, and a board presses it flat where it passes.
// that open snow is broad swells (130 and 41 m), sharp ridges and lumps with their own shade: after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: src/world/terrain.ts (swell, relief, lumps), crust.ts. the shapes, how they are kept and laid are our own
export const TILE=24.576,REACH=196,PIECE=4;   // metres a sheet is wide, how far to each side of the course it is laid, metres of the course in one piece
const HASH=/*wgsl*/`
fn hsh(p:vec2f,n:vec2f)->vec3f{let q=p-floor(p/n)*n;return fract(sin(vec3f(dot(q,vec2f(127.1,311.7)),dot(q,vec2f(269.5,183.3)),dot(q,vec2f(113.5,271.9))))*43758.5453);}
// smooth, -0.5 to 0.5, the same on both rims
fn pn(q:vec2f,n:vec2f)->f32{let p=q*n;let i=floor(p);let f=fract(p);let u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hsh(i,n).x,hsh(i+vec2f(1.,0.),n).x,u.x),mix(hsh(i+vec2f(0.,1.),n).x,hsh(i+vec2f(1.,1.),n).x,u.x),u.y)-.5;}`;
export const BAKE=/*wgsl*/`${HASH}
@group(0) @binding(0) var o:texture_storage_2d_array<rgba16float,write>;
// x runs with the wind, y across it. metres
fn drift(q0:vec2f)->f32{let w=vec2f(pn(q0+.31,vec2f(5.,7.)),pn(q0+.77,vec2f(6.,5.)));let q=q0+w*vec2f(.05,.03);let a=pn(q,vec2f(4.,9.));let b=pn(q+w*.02+.4,vec2f(9.,23.));
 // a slab the wind has laid down: it rises gently and breaks off along a line. on its back sharp little ridges, in the lee nothing
 let slab=smoothstep(-.06,.10,a)*(1.-.55*smoothstep(.10,.46,a));let ridge=pow(max(1.-abs(b)*3.2,0.),2.)*smoothstep(-.2,.2,a+w.x*.3);
 return slab*.125+ridge*.028+pn(q0+.13,vec2f(3.,4.))*.18+pn(q,vec2f(17.,41.))*.014-.05;}
fn balls(q:vec2f,n:f32,few:f32,least:f32,most:f32)->f32{let p=q*n;let i=floor(p);let f=fract(p);let cell=${TILE}/n;var top=0.;for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let c=vec2f(f32(x),f32(y));let h=hsh(i+c,vec2f(n));let k=hsh(i+c+vec2f(17.,5.),vec2f(n));if(k.x<few){continue;}
  // not round: broken pieces, each squeezed and turned its own way
  let a=k.y*6.283;var d=(c+h.xy*.8+.1-f)*cell;d=vec2f(d.x*cos(a)+d.y*sin(a),(d.y*cos(a)-d.x*sin(a))*(1.+.7*k.z));let r=mix(least,most,h.z*h.z*h.z);let e=length(d)/r+pn(q+k.xy,vec2f(97.))*.5;top=max(top,sqrt(max(1.-e*e,0.))*r*mix(.62,.95,k.z));}}return top;}
fn clods(q:vec2f)->f32{let many=smoothstep(-.16,.20,pn(q+.6,vec2f(6.)));let a=balls(q,52.,.62,.03,.21)*many;let b=balls(q+.37,130.,.42,.018,.075)*mix(.45,1.,many);let crust=smoothstep(.02,.05,pn(q+.21,vec2f(11.,13.))+pn(q,vec2f(46.))*.18)*.020;return max(max(a,b),crust*(1.-many*.5));}
fn high(q:vec2f,l:i32)->f32{return select(clods(q),drift(q),l==0);}
@compute @workgroup_size(8,8) fn cs(@builtin(global_invocation_id) g:vec3u){let n=vec2f(textureDimensions(o).xy);let q=(vec2f(g.xy)+.5)/n;let l=i32(g.z);let e=1./n;let h=high(q,l);let s=vec2f(high(q+vec2f(e.x,0.),l)-high(q-vec2f(e.x,0.),l),high(q+vec2f(0.,e.y),l)-high(q-vec2f(0.,e.y),l))/(2.*e*${TILE});textureStore(o,vec2i(g.xy),l,vec4f(-s,h,0.));}`;
// laid along the course in pieces. a, b: x, y, heading, metre of the course, at its beginning and end. h: half the width of the piste at both. HEAD, KINDS: from tracks.js. sums: over what the sheets of trodden snow have left (blend: added)
export const LAID=/*wgsl*/`HEAD_
@group(0) @binding(3) var tSea:texture_2d_array<f32>;@group(0) @binding(4) var sW:sampler;@group(1) @binding(0) var rel:texture_2d_array<f32>;KINDS_
const WD=vec2f(.829,.559);const WS=vec2f(-.559,.829);
struct LO{@builtin(position) p:vec4f,@location(0) w:vec2f,@location(1) su:vec2f,@location(2) half:f32};
@vertex fn vs(@builtin(vertex_index) i:u32,@location(0) a:vec4f,@location(1) b:vec4f,@location(2) h:vec4f)->LO{let k=i%6u;let x=f32((0x32u>>k)&1u);let y=f32((0x2cu>>k)&1u);let u=(f32(i/6u)+x)/6.*${2*REACH}.-${REACH}.;let c=mix(a,b,y);let w=c.xy+vec2f(cos(c.z),-sin(c.z))*u;var o:LO;o.p=onto(w);o.w=w;o.su=vec2f(c.w,u);o.half=mix(h.x,h.y,y);return o;}
fn lay(l:i32,p:vec2f,size:f32,o:f32)->vec3f{let c=vec2f(dot(p,WD),dot(p,WS));let t=textureSampleLevel(rel,s,c/size+o,l,max(log2(q.w.w/size*f32(textureDimensions(rel).x)),0.)).xyz;return vec3f(WD*t.x+WS*t.y,t.z*size/${TILE});}
@fragment fn fs(o:LO)->@location(0) vec4f{let p=o.w;let ins=lanes_(o.su,.5).z;let r=uneven(p/5.3)+uneven(p/1.7)*.45;let K=kind_(o.su,max(q.w.w,.3));let lose=smoothstep(.2,.8,K.y);let ice=smoothstep(.2,.6,K.x);
 let by=smoothstep(.5,-1.3,ins+r*1.4);let part=smoothstep(-.18,.26,uneven(p/27.)+uneven(p/9.)*.4);
 // drifts: beside the piste as the wind left them, lower in loose snow on it, and hardly any where the machine has been. two sizes over one another, so that no eye finds the sheet again
 let much=max(by*(1.05+.65*smoothstep(-2.,-9.,ins))*(1.-.62*smoothstep(-13.,-38.,ins))/* far out one sees whole slopes of it at once from the air, and their edges ran together into a maze */,max(lose*.72,.085*(1.-ice)))*smoothstep(${REACH}.,${REACH-9}.,abs(o.su.y));let e=lay(0,vec2f(p.y,-p.x),${TILE*1.618},.37);let d=lay(0,p,${TILE},0.)*mix(1.,.45,part)+vec3f(-e.y,e.x,e.z)*mix(.22,.80,part);
 // what has rolled down lies at the foot of the banks, in heaps, and hardly any of it elsewhere: strewn evenly over the piste it looked like gravel
 let foot=exp(-pow((ins+2.0+r*2.2)/1.7,2.))*smoothstep(-.12,.22,uneven(o.su/vec2f(11.,300.)+3.)+uneven(p/3.1)*.3);let few=max(foot*.45,by*.10*smoothstep(.20,.40,uneven(p/6.1+9.)))*(1.-ice);let c=lay(1,p,${TILE},.11);
 return vec4f(d*much+c*few,0.);}`;
export class Drifts{
  constructor(D,size,mip){const TU=GPUTextureUsage,n=Math.log2(size)-1|0,t=this.tex=D.createTexture({size:[size,size,2],format:'rgba16float',mipLevelCount:n,usage:TU.TEXTURE_BINDING|TU.STORAGE_BINDING}),one=(l,m)=>t.createView({dimension:'2d',baseArrayLayer:l,arrayLayerCount:1,baseMipLevel:m,mipLevelCount:1});
    this.view=t.createView({dimension:'2d-array'});const p=D.createComputePipeline({layout:'auto',compute:{module:D.createShaderModule({code:BAKE,label:'drifts'}),entryPoint:'cs'}}),e=D.createCommandEncoder(),k=e.beginComputePass();k.setPipeline(p);k.setBindGroup(0,D.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:t.createView({dimension:'2d-array',baseMipLevel:0,mipLevelCount:1})}]}));k.dispatchWorkgroups(size/8,size/8,2);
    k.setPipeline(mip);for(let l=0;l<2;l++)for(let m=0;m<n-1;m++){const w=Math.max(1,Math.ceil((size>>m+1)/8));k.setBindGroup(0,D.createBindGroup({layout:mip.getBindGroupLayout(0),entries:[{binding:0,resource:one(l,m)},{binding:1,resource:one(l,m+1)}]}));k.dispatchWorkgroups(w,w)}k.end();D.queue.submit([e.finish()])}
}
// the pieces of the course between from and to: [x, y, heading, s | the same at its end | half the width at both, 0, 0]
export const pieces=(path,half,from,to)=>{const o=[],at=s=>{const p=path.at(s);return[p.x,p.y,p.h,s]};for(let s=from;s<to;s+=PIECE){const e=Math.min(to,s+PIECE);o.push([...at(s),...at(e),half(s),half(e),0,0])}return o};
