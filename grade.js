// The film look: what a colourist does to a finished picture, for each road and each time of day. Worked out on the card into a table of 32 x 32 x 32 colours whenever something about it changes, and looked up once a dot (shine.js)
// con, piv: contrast round a brightness. lift, gam, gain: shade, middle and light, red green blue. sh, hi: what colour is added to shade and to light. sat: how much colour in shade, middle and light. hal: the red rim round what burns. grain, vig: grain, and darker corners
// Everything counts in the picture as the screen shows it, 0 to 1. Skin keeps its hue, white stays white, black stays black, and the middle, where the road lies, stays as bright as it was
import {kept} from './quality.js';
export const FILMS={cinematic:['Cinematic','The colours of a film, made for each road and each time of day.'],natural:['Natural','Without the colours of a film. The glow of lamps and the beams of light stay.']};
const asked=()=>{try{const q=new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)).get('film');return FILMS[q]?q:null}catch(e){return null}};let ask;
export const filming=()=>kept.film&&FILMS[kept.film]?kept.film:(ask===undefined?ask=asked():ask)||'cinematic';
const T={
  day:    {con:1.20,piv:.40,lift:[0,.002,.005],gam:[1.01,1,.99],gain:[1.01,1,.985],sh:[-.022,.002,.026],hi:[.026,.008,-.026],sat:[.78,1.10,.98],hal:.10,grain:.004,vig:.12},
  morning:{con:1.16,piv:.42,lift:[.004,.007,.012],gam:[1,1.005,1.01],gain:[1.005,1,.995],sh:[-.020,.004,.026],hi:[.022,.012,-.012],sat:[.80,1.06,.92],hal:.08,grain:.004,vig:.10},
  evening:{con:1.13,piv:.40,lift:[.008,.007,.013],gam:[1.02,1,.98],gain:[1.005,.985,.965],sh:[-.012,-.004,.034],hi:[.042,.008,-.034],sat:[.76,1.12,1.02],hal:.16,grain:.005,vig:.14},
  night:  {con:1.14,piv:.26,lift:[0,.001,.003],gam:[1.07,1.08,1.09],gain:[1.01,1,.99],sh:[-.010,.004,.016],hi:[.026,.004,-.016],sat:[.80,1.02,1.08],hal:.11,grain:.006,vig:.12}};
// what a place adds to its hour. con and sat are factors, the rest is added
const R={
  coast:{sh:[-.008,.004,.004]},canyon:{sh:[.008,-.002,-.006],hi:[.006,0,-.004],sat:[1.05,.98,1]},khenifra:{sh:[-.004,.008,-.002],hi:[.004,.002,-.004]},agadir:{hi:[.008,.003,-.006],sat:[1,1.02,1]},taghazout:{con:.98,sh:[-.004,.004,.006],lift:[.002,.002,.001]},
  // snow: nearly no colour in the light, or it turns yellow
  peak:{con:.95,sh:[.008,-.002,-.002],hi:[-.018,-.004,.022],sat:[1.08,.98,.90],hal:-.04,vig:-.03}};
const WET={con:1.03,sh:[-.004,.004,.006],hi:[-.020,-.002,.020],sat:[.88,.88,.92],hal:.03,vig:.03};
const KEYS=['con','piv','hal','grain','lift','vig','gam','sat','gain','sh','hi'],flat=o=>KEYS.flatMap(k=>o[k]),mix=(a,b,t)=>a+(b-a)*t;
const with_=(o,d,k=1)=>{const r={...o};for(const q in d)r[q]=Array.isArray(o[q])?o[q].map((v,i)=>q==='sat'?v*mix(1,d[q][i],k):v+d[q][i]*k):q==='con'?1+(o.con-1)*1+(d.con-1)*k:o[q]+d[q]*k;return r};
// a wet night: the moon in the haze parts tree from tree, and the verge can be told from the road
const WETNIGHT={...WET,con:.97,lift:[.013,.016,.022]};
export const graded=(road,time,wet=0)=>with_(with_(T[time]||T.day,R[road]||{}),time==='night'?WETNIGHT:WET,wet);
// t: 0 to 1, from one time of day to another
export const numbers=(road,[a,b,t=0],wet)=>{const x=flat(graded(road,a,wet));if(!b)return x;const y=flat(graded(road,b,wet));return x.map((v,i)=>mix(v,y[i],t))};
const CODE=/*wgsl*/`
struct G{q:array<vec4f,7>};@group(0) @binding(0) var<uniform> U:G;@group(0) @binding(1) var o:texture_storage_3d<rgba16float,write>;
fn y_(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}
fn bend(x:vec3f,c:f32,p:f32)->vec3f{let a=p*pow(max(x,vec3f(0.))/p,vec3f(c));let b=1.-(1.-p)*pow(max(1.-x,vec3f(0.))/(1.-p),vec3f(c));return select(b,a,x<vec3f(p));}
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){let c0=vec3f(id)/31.;let on=U.q[6].x;
 let con=U.q[0].x;let piv=U.q[0].y;let lift=U.q[1].xyz;let vig=U.q[1].w;let gam=U.q[2].xyz;let sat=vec3f(U.q[2].w,U.q[3].xy);let gain=vec3f(U.q[3].zw,U.q[4].x);let sh=U.q[4].yzw;let hi=U.q[5].xyz;
 let y0=y_(c0);let ch=max(c0.r,max(c0.g,c0.b))-min(c0.r,min(c0.g,c0.b));
 // contrast mostly by brightness, a little by channel, which makes paint rich
 // what is bright and full of colour, a lamp on a wet road or a leaf in its light, would lose its last blue by channel and turn neon: there it goes by brightness alone and a step toward white
 let loud=smoothstep(.32,.70,max(y0,.68*max(c0.r,max(c0.g,c0.b))-.06))*smoothstep(.30,.75,ch);let k=bend(vec3f(max(y0,1e-4)),con,piv).x/max(y0,1e-4);var c=mix(min(c0*k,vec3f(1.)),bend(c0,con,piv),.40*(1.-loud));c=mix(c,vec3f(max(c.r,max(c.g,c.b))),loud*mix(.12,.34,smoothstep(.75,1.,ch)));
 c=pow(max(c*gain+lift*(1.-c),vec3f(0.)),1./gam);
 // colour into shade and light. black stays black, and white is left alone where it is white
 let y=y_(c);let white=smoothstep(.70,.98,y)*(1.-smoothstep(.04,.22,ch));c+=sh*smoothstep(0.,.16,y)*pow(max(1.-y,0.),2.2)*1.5+hi*(1.-loud)*y*sqrt(y)*(1.-white)*mix(.55,1.,smoothstep(.03,.20,ch));
 let y1=y_(c);let s=mix(mix(sat.x,sat.y,smoothstep(.04,.34,y1)),sat.z,smoothstep(.55,.92,y1));c=max(vec3f(y1)+(c-y1)*mix(s,min(s,1.),smoothstep(.45,.75,ch)),vec3f(0.)); // what is loud already gets no louder
 // skin: between red and yellow, neither pale nor loud. it takes the brightness of the film and most of its own colour
 let r=c0.r-c0.b;let h=(c0.g-c0.b)/max(r,1e-3);let skin=step(c0.b,c0.g)*step(c0.g,c0.r)*smoothstep(.22,.34,h)*smoothstep(.66,.54,h)*smoothstep(.10,.18,r)*smoothstep(.55,.40,r);c=mix(c,c0*y_(c)/max(y0,1e-4),.55*skin);
 // and a blue sky stays the blue it is: warm light laid over it made it turquoise
 let blue=smoothstep(.02,.14,c0.b-c0.r)*smoothstep(.30,.50,y0)*smoothstep(-.02,.06,c0.b-c0.g);c=mix(c,min(c0*y_(c)/max(y0,1e-4),vec3f(1.)),.85*blue);
 let at=id.x+id.y*32u+id.z*1024u;var a=1.;if(at==0u){a=U.q[0].z*on;}else if(at==1u){a=U.q[0].w*on;}else if(at==2u){a=vig*on;}
 textureStore(o,id,vec4f(mix(c0,clamp(c,vec3f(0.),vec3f(1.)),on),a));}`;
export class Grade{
  constructor(D,jobs){this.D=D;const TU=GPUTextureUsage,BU=GPUBufferUsage;this.t=D.createTexture({size:[32,32,32],dimension:'3d',format:'rgba16float',usage:TU.STORAGE_BINDING|TU.TEXTURE_BINDING});this.view=this.t.createView({dimension:'3d'});this.u=D.createBuffer({size:112,usage:BU.UNIFORM|BU.COPY_DST});this.a=new Float32Array(28);this.now=null;
    jobs.push(D.createComputePipelineAsync({layout:'auto',compute:{module:D.createShaderModule({code:CODE,label:'grade'}),entryPoint:'main'}}).then(p=>{this.p=p;this.g=D.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.u}},{binding:1,resource:this.view}]})}))}
  // once a picture. it eases into whatever is wanted, and does nothing once it is there
  tell(e,{road,times,wet,dt,cut}){const want=numbers(road,times,wet);want[24]=filming()==='natural'?0:1;if(!this.now||cut&&!this.said)this.now=want.slice();let off=0;const k=1-Math.exp(-Math.max(dt,0)*3.5);for(let i=0;i<want.length;i++){if(want[i]===undefined)continue;this.now[i]+=(want[i]-this.now[i])*k;const d=Math.abs(want[i]-this.now[i]);if(d<2e-4)this.now[i]=want[i];off=Math.max(off,Math.abs(this.now[i]-this.a[i]))}
    if(this.said&&off<5e-4)return;this.said=true;for(let i=0;i<28;i++)this.a[i]=this.now[i]||0;this.D.queue.writeBuffer(this.u,0,this.a);const p=e.beginComputePass();p.setPipeline(this.p);p.setBindGroup(0,this.g);p.dispatchWorkgroups(8,8,8);p.end()}
}
