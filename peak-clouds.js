// The sea of clouds that lies in the valley beside and before the snow course, the bright air over it, and wisps that climb the cliff. For a run that says so (RUN.CLOUDSEA, see run-peak.js), and for the roads that have low clouds or sea mist (mist.js), which put in numbers that change on the way: see ROAD.
// after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: how the cloud is built up, lit and drawn (src/world/clouds.ts), and the recipe of its noise (pipeline/sky/air.py). the shade on the land, the map of the ground, wisps and beams are ours
// How it goes: a layer between two heights is walked through along every line of sight, at half the size of the picture. what does not change from picture to picture (how much cloud lies between a place and the sun, and over it, and whether a mountain stands before the sun) is kept in a box of cells, one layer of which is worked out anew each time.
//   tN  noise that repeats, 96 cells a side, made on the card when loading: red lumps, green small round cells, blue shreds, alpha broad and smooth
//   tH  the land below, SPAN metres wide: height, height of the wall next to it, height at which the sun's light begins, distance to the course
//   tV  the box: cloud toward the sun, cloud overhead, how much cloud there is before the finer noise, share of sun
//   tS  the finished picture at half size: what cloud and air give off, and how much shows through. it is gathered over some ten pictures (tH_: the one before, tA_: how far off what it shows lies, how far one saw there, how many pictures it is made of), so that few steps are enough and nothing glitters
// The noise has smaller copies of itself, and each look takes the one whose cells are as large as what it stands for (foot_). Looked at dot by dot from kilometres away it was sand, and crawled
import {SUN} from './peak-const.js';
const f=v=>Number.isInteger(v)?v+'.':String(v),v3=v=>'vec3f('+v.map(x=>x.toFixed(5)).join()+')';
// top, bottom: metres. mid, span: middle and width of the part that has land and light worked out. wind: which way it goes, metres a second. the lumps are drawn out along it
export const SEA={top:226,bottom:120,mid:[1300,2700],span:6144,wind:[-.34,-.94],speed:2.2,cover:.80};
const HIGH=46,LOW=12,DEEP=32,NOISE=96,MIPS=5;
// steps: how many places along a line of sight. div: a dot of the small picture for so many of the large one, each way. wide: cells of the box. rich: the finest shreds close by, and shade from head to head. wisp: shreds that climb the cliff. veil: looks for the bright air, rays: looks for the beams round the sun
export const LEVEL={low:{steps:9,div:4,wide:96,rich:false,wisp:true,veil:4,rays:0},medium:{steps:16,div:3,wide:160,rich:false,wisp:true,veil:6,rays:7},high:{steps:24,div:2,wide:256,rich:true,wisp:true,veil:7,rays:9},ultra:{steps:32,div:2,wide:256,rich:true,wisp:true,veil:8,rays:12}};
// ---------- the noise
export const SHAPE=/*wgsl*/`
@group(0) @binding(0) var oN:texture_storage_3d<rgba8unorm,write>;
// three numbers by chance for a corner of a net that repeats after k. whole numbers only, so that every card makes the same
fn h3(q:vec3i,k:i32,s:u32)->vec3f{var x=u32((q.x+k)%k)*1664525u+1013904223u+s*747796405u;var y=u32((q.y+k)%k)*1664525u+1013904223u+s*2891336453u;var z=u32((q.z+k)%k)*1664525u+1013904223u+s*1181783497u;
 x+=y*z;y+=z*x;z+=x*y;x^=x>>16u;y^=y>>16u;z^=z>>16u;x+=y*z;y+=z*x;z+=x*y;return vec3f(f32(x>>8u),f32(y>>8u),f32(z>>8u))/16777216.;}
fn gd(c:vec3i,f:vec3f,o:vec3i,k:i32,s:u32)->f32{return dot(h3(c+o,k,s)*2.-1.,f-vec3f(o));}
fn grad_(p:vec3f,k:i32,s:u32)->f32{let q=p*f32(k);let c=vec3i(floor(q));let f=q-floor(q);let u=f*f*f*(f*(f*6.-15.)+10.);
 let a=mix(gd(c,f,vec3i(0,0,0),k,s),gd(c,f,vec3i(1,0,0),k,s),u.x);let b=mix(gd(c,f,vec3i(0,1,0),k,s),gd(c,f,vec3i(1,1,0),k,s),u.x);let d=mix(gd(c,f,vec3i(0,0,1),k,s),gd(c,f,vec3i(1,0,1),k,s),u.x);let e=mix(gd(c,f,vec3i(0,1,1),k,s),gd(c,f,vec3i(1,1,1),k,s),u.x);return mix(mix(a,b,u.y),mix(d,e,u.y),u.z);}
fn cell_(p:vec3f,k:i32,s:u32)->f32{let q=p*f32(k);let c=vec3i(floor(q));let f=q-floor(q);var b=9.;for(var z=-1;z<2;z++){for(var y=-1;y<2;y++){for(var x=-1;x<2;x++){let o=vec3i(x,y,z);let d=vec3f(o)+h3(c+o,k,s)-f;b=min(b,dot(d,d));}}}return 1.-min(sqrt(b),1.);}
fn oct_(p:vec3f,k0:i32,n:i32,g:f32,s:u32)->f32{var k=k0;var a=1.;var o=0.;for(var i=0;i<n;i++){o+=a*grad_(p,k,s+u32(i));a*=g;k*=2;}return o;}
fn raw_(p:vec3f)->vec4f{let c4=cell_(p,4,11u);let c8=cell_(p,8,12u);let c16=cell_(p,16,13u);let c24=cell_(p,24,14u);
 let m=clamp(.5+oct_(p,3,5,.57,20u)*UN0,0.,1.);let w=(1.-(c4*.6+c8*.27+c16*.13))*.55;
 return vec4f((m-w)/(1.-w),c8*.6+c16*.3+c24*.1,oct_(p,8,3,.9,30u)*(1.+1.2*clamp(.5+oct_(p,3,3,.5,50u)*.9,0.,1.)),oct_(p,3,4,.47,40u));}
@compute @workgroup_size(4,4,4) fn make(@builtin(global_invocation_id) g:vec3u){let r=raw_((vec3f(g)+.5)/${NOISE}.);textureStore(oN,vec3i(g),clamp((r-UNL)/(UNH-UNL),vec4f(0.),vec4f(1.)));}
`.replace('UN0','.62').replaceAll('UNL','vec4f(-.55,.203,-1.30,-.48)').replaceAll('UNH','vec4f(.95,.771,1.30,.49)');
export const SMALLER=/*wgsl*/`
@group(0) @binding(0) var a:texture_3d<f32>;@group(0) @binding(1) var b:texture_storage_3d<rgba8unorm,write>;
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) g:vec3u){let q=vec3i(g)*2;var s=vec4f(0.);for(var i=0;i<8;i++){s+=textureLoad(a,q+vec3i(i&1,(i>>1u)&1,i>>2u),0);}textureStore(b,vec3i(g),s/8.);}
`;
// ---------- on a road (o.road, mist.js) the sun stands elsewhere and moves with the time of day, the wind changes, and there is more cloud or less of it: what is fixed for the snow course comes from the buffer U there, for the box and for the picture alike. the air before the cloud and the glow round the sun are left out, for the roads have both already (finish.js)
//   sun: where to, and how much of the cloud there is at all (w). run: how far the wind has carried it, east and north, how far along its own way, and how much of the sky it covers. way: metres the top lies higher or lower, how much of the sun it gets, how much of its light it takes from the land, free
const LIVE='struct UL{t:f32,z:f32,w:f32,d:f32,sun:vec4f,run:vec4f,way:vec4f};';
const ROAD=(o,s,at=0)=>{if(!o.road)return s;const put=(a,b)=>{if(!s.includes(a))throw new Error('clouds on a road: not found: '+a.slice(0,60));s=s.replaceAll(a,()=>b)};
  put('return WD*WS*now_();','return U.run.xy;');put('WS*now_()','U.run.z');s=s.replace(/const SUN_=[^;]*;/,'').replace(/const WS=[^;]*;/,'').replace(/const COVER=[^;]*;/,'').replace(/const TOP=/,'const TOP_=').replace(/\bTOP\b/g,'(TOP_+U.way.x)').replace(/\bCOVER\b/g,'U.run.w').replace(/\bSUN_/g,'U.sun.xyz').replace(/fn warm_\(mu:f32\)->vec3f\{[^\n]*/,'fn warm_(mu:f32)->vec3f{return vec3f(U.way.y);}');
  // never near the road: nobody rides blind
  put('return prof*1.39',`return -4.*on*smoothstep(${f(o.clear[1])},${f(o.clear[0])},L.a)+prof*1.39`);put('*mix(1.,smoothstep(-4.,16.,above),on)',`*mix(1.,smoothstep(-4.,16.,above)*smoothstep(${f(o.clear[0])},${f(o.clear[0]+40)},landAt(p.xy).a),on)`);
  put('-.62*on*smoothstep(150.',`-${f(+(o.thin*.86).toFixed(3))}*on*smoothstep(150.`);put('(1.-.72*shore)',`(1.-${f(o.thin)}*shore)`);
  // small heads far off would only be sand in the picture: there are long looks across the sea here
  put('(1.+.45*min(fine,0.))','(1.+min(fine,0.))');put('mix(1.3,3.2,crisp)','mix(1.3,3.2,crisp*(1.+.85*min(fine,0.)))');
  if(at){s=s.replace('struct UL{t:f32,z:f32,w:f32,d:f32};',LIVE);return s}
  put('fn now_()',LIVE+'\n@group(1) @binding(7) var<uniform> U:UL;\nfn now_()');put('-smoothstep(1500.,6500.,t);','-smoothstep(800.,3000.,t);');put('let sg=min(d,1.)*','let sg=U.sun.w*min(d,1.)*');
  s=s.replace(/ \/\/ the air before the cloud, then the glow[^\n]*\n[^\n]*\n[^\n]*/,' return vec4f(c,T);}');
  put('*mix(.62,.25,up);let low=','*mix(.46,.22,up);let low=');
  // most dots of a road's picture have no cloud: they are done here
  put(' var s=vec4f(0.);var w=0.;for(var i=0;i<4;i++){let z=lz(',' if(min(min(a[0].a,a[1].a),min(a[2].a,a[3].a))>.999){return vec4f(0.,0.,0.,1.);}\n var s=vec4f(0.);var w=0.;for(var i=0;i<4;i++){let z=lz(');
  put('a=2.5*smoothstep(HI,LO,P.z);','a=0.;');put('let k=1.-exp(-a*.75);','let k=(1.-exp(-a*.75))*inside_(P.xy)*U.sun.w*U.way.z;');return s};
// ---------- what cloud there is at a place. the same text for the box (compute) and for the picture. now_(): seconds
const consts=(o,q)=>/*wgsl*/`
const SUN_=${v3(SUN)};const TOP=${f(o.top)};const LO=${f(o.bottom-LOW)};const HI=${f(o.top+HIGH)};const SPAN=${f(o.span)};const MID=vec2f(${o.mid.map(f)});const WD=vec2f(${(l=>o.wind.map(x=>f(x/l)))(Math.hypot(...o.wind))});const WS=${f(o.speed)};const COVER=${f(o.cover)};const RICH=${!!q.rich};const WISP=${!!q.wisp};const SIGMA=.062;const PUFF=vec3f(780.,560.,210.);
// the sun as cloud and haze throw it on: toward the sun warmer than on snow, as low sun through a valley's air is
fn warm_(mu:f32)->vec3f{return mix(vec3f(.97,1.,1.06),vec3f(1.06,1.,.88),smoothstep(.45,.985,mu));}
`;
const CLOUD=/*wgsl*/`
fn flow_()->vec2f{return WD*WS*now_();}
// along the wind and across it: what is drawn out lies that way
fn lay_(p:vec3f)->vec3f{return vec3f(dot(p.xy,WD),dot(p.xy,vec2f(-WD.y,WD.x)),p.z);}
// foot_: how many metres one look stands for. m: metres after which this noise repeats
var<private> foot_:f32=0.;
fn nz_(p:vec3f,m:f32)->vec4f{return textureSampleLevel(tN,sR,p,max(log2(foot_*${NOISE}./m+1e-4),0.));}
fn hUV(p:vec2f)->vec2f{return (p-MID)/SPAN+.5;}
fn inside_(p:vec2f)->f32{let q=abs(p-MID)/SPAN;return smoothstep(.49,.45,max(q.x,q.y));}
fn landAt(p:vec2f)->vec4f{return textureSampleLevel(tH,sL,hUV(p),0.);}
// banks some hundred metres wide, flat and layered here, heaped up there, with holes between them. below nothing: clear air
fn coarse_(p:vec3f)->f32{let w=flow_();let q0=lay_(vec3f(p.xy-w,p.z));// each of the three is read askew and at a slant, or the net the noise was made on shows as squares
 let slow=nz_(vec3f(vec2f(q0.x*.88-q0.y*.47,q0.x*.47+q0.y*.88)/5200.+vec2f(.31,.07),.37+q0.x*4e-5),5200.).a;let wq=q0.xy-vec2f(.5*WS*now_(),0.)+(slow-.5)*vec2f(520.,-430.);let mid=nz_(vec3f(vec2f(wq.x*.77+wq.y*.64,wq.y*.77-wq.x*.64)/1500.+vec2f(.17,.53),.81+wq.y*1.7e-4),1500.).a;let bank=nz_(vec3f(vec2f(wq.x*.94+wq.y*.34,wq.y*.94-wq.x*.34)/vec2f(3100.,2300.)+vec2f(0.,.63),.13+wq.x*9e-5),2700.).a;
 let heap=smoothstep(.44,.62,slow);let L=landAt(p.xy);let on=inside_(p.xy);
 let top=TOP-34.+30.*slow+(mid-.5)*mix(8.,96.,heap)+22.*heap-26.*on*smoothstep(190.,85.,L.a);
 let h=clamp((p.z-LO)/(top-LO),0.,1.);let hug=smoothstep(-30.,60.,L.g-p.z)*on;
 let wp=nz_(q0/vec3f(430.,430.,300.),430.).a-.5;let q=q0+wp*vec3f(140.,-110.,40.);let mass=nz_(q/vec3f(925.,635.,330.),780.).r;
 let bed=sin(p.z/8.+slow*38.+mid*7.+wp*5.)*.34*(1.-.8*heap)*smoothstep(60.,14.,foot_);let hole=smoothstep(.55,.68,bank)*smoothstep(.42,.56,mid)*2.1*smoothstep(.42,1.,COVER);
 let prof=smoothstep(0.,.14,h)*smoothstep(1.,mix(.87,.53,heap),h);
 return prof*1.39+(mass-.5)*mix(.38,3.8,heap)+(bank-.5)*mix(.94,3.25,heap)+hug*.42+bed-hole-mix(2.3,.72,COVER)-.62*on*smoothstep(150.,25.,p.z-L.r)*smoothstep(.62,.38,mid);}
// the finer shapes: round heads on what is heaped, shreds where it thins out. fine: 0 none .. 1 all of it, close by, down to -1 far off, where single heads would only flicker. it thins toward the ground, so that no line shows where the two meet
fn dens_(p:vec3f,base:f32,fine:f32)->f32{if(base<-.45){return 0.;}let w=flow_();let q=lay_(vec3f(p.xy-w,p.z-.15*now_()));let on=inside_(p.xy);let above=p.z-landAt(p.xy).r;let shore=smoothstep(110.,14.,above)*on;
 let puff=nz_(q/PUFF,660.);let crisp=smoothstep(.25,.60,puff.a)*(1.-.85*shore);var d=base+(puff.g-.5)*mix(.08,1.67,crisp)*(1.+.45*min(fine,0.))+(puff.b-.56)*shore*1.5;
 let rim=1.-clamp(abs(d)*2.,0.,1.);var pat=1.;
 if(fine>.02&&(rim>0.||fine>.75)){let near=smoothstep(.72,1.,fine);let sw=q-vec3f(.64*WS*now_(),0.,0.);let knob=nz_(vec3f(sw.x,sw.y,sw.z+.19*sw.y)/vec3f(196.,138.,84.),165.);d+=((knob.g-.61)*crisp+(knob.b-.5)*.95)*rim*(fine*.6+.4);pat=mix(1.,clamp((knob.b*1.4+knob.a-1.02)*3.4,0.,1.68),near);
  if(RICH){let torn=nz_(vec3f(q.x/300.,q.y/120.,(q.z+.12*q.x)/105.),170.).b;d+=(torn-.52)*1.7*rim*(.2+.8*(1.-crisp));
   if(fine>.75){let mic=nz_((q+vec3f(knob.a*14.,0.,0.))/vec3f(27.,27.,19.),27.);d+=((mic.b-.55)*.55+(mic.g-.5)*.3)*rim*smoothstep(.75,1.,fine);pat*=mix(1.,clamp((torn*1.5+mic.b*1.2-.75)*2.2,.12,2.4),near);}}}
 return clamp(d*mix(1.3,3.2,crisp),0.,1.)*pat*mix(1.,smoothstep(-4.,16.,above),on)*(1.-.72*shore);}
`;
// ---------- the box, one layer at a time: how much cloud lies toward the sun and overhead
export const light=(o,q)=>ROAD(o,/*wgsl*/`
struct UL{t:f32,z:f32,w:f32,d:f32};@group(0) @binding(0) var<uniform> U:UL;@group(0) @binding(1) var sR:sampler;@group(0) @binding(2) var sL:sampler;@group(0) @binding(3) var tN:texture_3d<f32>;@group(0) @binding(4) var tH:texture_2d<f32>;@group(0) @binding(5) var oV:texture_storage_3d<rgba16float,write>;
fn now_()->f32{return U.t;}${consts(o,q)}${CLOUD}
@compute @workgroup_size(8,8,1) fn box(@builtin(global_invocation_id) g:vec3u){let z=(g.z+u32(U.z))%u32(U.d);let p=vec3f(MID+((vec2f(g.xy)+.5)/U.w-.5)*SPAN,LO+(f32(z)+.5)/U.d*(HI-LO));let cell=SPAN/U.w*.35;
 var a=0.;var t0=0.;var t=12.;for(var i=0;i<9;i++){let r=p+SUN_*t;foot_=max(cell,t*.3);if(r.z<HI+8.){a+=dens_(r,coarse_(r),0.)*(t-t0);}t0=t;t*=1.75;}
 foot_=cell;var b=0.;t0=0.;let UP=array<f32,4>(10.,26.,52.,92.);for(var i=0;i<4;i++){let r=p+vec3f(0.,0.,UP[i]);if(r.z<HI+8.){b+=dens_(r,coarse_(r),0.)*(UP[i]-t0);}t0=UP[i];}
 // the sun is no point, and the air throws light into the shade: the shade of a spire kilometres away has no edge
 var sn=0.;for(var i=0;i<9;i++){let s=landAt(p.xy+vec2f(f32(i%3)-1.,f32(i/3)-1.)*70.).b;sn+=smoothstep(s-34.,s+40.,p.z)/9.;}textureStore(oV,vec3i(vec3u(g.xy,z)),vec4f(a*SIGMA,b*SIGMA,coarse_(p),sn));}
`,1);
// ---------- the picture. to be put behind COMMON (shaders.js), so that it has the camera, the sky and the air of the run
export const picture=(o,q)=>ROAD(o,/*wgsl*/`
@group(1) @binding(0) var dep:texture_depth_2d;@group(1) @binding(1) var tN:texture_3d<f32>;@group(1) @binding(2) var tH:texture_2d<f32>;@group(1) @binding(3) var tV:texture_3d<f32>;@group(1) @binding(4) var tS:texture_2d<f32>;@group(1) @binding(5) var vlT:texture_2d<f32>;@group(1) @binding(6) var sR:sampler;@group(1) @binding(8) var tH_:texture_2d<f32>;@group(1) @binding(9) var tA_:texture_2d<f32>;
fn now_()->f32{return F.t.x;}${consts(o,q)}const STEPS=${q.steps};const DIV=${f(q.div)};const VEIL=${q.veil};const RAYS=${q.rays};const GATHER=10.;${CLOUD}
struct SO{@builtin(position) p:vec4f};
@vertex fn vsV(@builtin(vertex_index) i:u32)->SO{var o:SO;o.p=vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);return o;}
// the line of sight of a dot of the large picture, a length of 1 straight ahead. every picture is drawn shifted by a part of a dot (F.ex.zw): the cloud goes along, so that the steadying pass can put it together finer than it is drawn
fn way_(p:vec2f)->vec3f{let q=(p+F.ex.zw)*F.res.zw*2.-1.;return F.cF.xyz+F.cR.xyz*q.x-F.cU.xyz*q.y;}
fn lz(p:vec2i)->f32{return .05/max(textureLoad(dep,clamp(p,vec2i(0),vec2i(F.res.xy)-1),0),1e-6);}
fn hg_(c:f32,g:f32)->f32{return(1.-g*g)/pow(max(1.+g*g-2.*g*c,1e-3),1.5)/(4.*PI);}
fn grey_(c:vec3f)->f32{return dot(c,vec3f(.3,.55,.15));}
// where the sun's light gets past the mountains
fn free_(p:vec3f)->f32{let s=landAt(p.xy).b;return mix(1.,smoothstep(s-10.,s+18.,p.z),inside_(p.xy));}
// the glow round the sun, held back where something stands between it and this place in the picture: beams
fn beams_(uv:vec2f,j:f32)->f32{if(RAYS<1){return 1.;}let S=F.vpN*vec4f(F.cam.xyz+SUN_*1e5,1.);if(S.w<=0.){return 1.;}let v=S.xy/S.w*vec2f(.5,-.5)+.5-uv;let l=length(v*vec2f(F.res.x/F.res.y,1.));let st=v*min(1.,.62/max(l,1e-3))/f32(max(RAYS,1));var s=0.;var w=0.;var k=1.;for(var i=0;i<RAYS;i++){let u=uv+st*(f32(i)+j);if(any(u<vec2f(0.))||any(u>vec2f(1.))){break;}s+=k*smoothstep(2500.,9000.,lz(vec2i(u*F.res.xy)));w+=k;k*=.95;}return select(1.,s/max(w,1e-3),w>0.);}
// shreds that climb the wall, and thin ones that drift through the way he flies
fn wisp_(p:vec3f,L:vec4f)->f32{let on=inside_(p.xy);let up=p.z-L.r;let wall=smoothstep(16.,42.,L.g-L.r)*smoothstep(2.,22.,up)*smoothstep(120.,40.,up)*smoothstep(TOP+215.,TOP+90.,p.z);let way=smoothstep(190.,60.,L.a)*smoothstep(TOP-20.,TOP+30.,p.z)*smoothstep(TOP+185.,TOP+110.,p.z);let k=max(wall,.34*way)*on;if(k<.02){return 0.;}
 let q=lay_(vec3f(p.xy-1.6*flow_(),p.z-1.7*now_()));let a=nz_(q/vec3f(310.,170.,240.),240.);let b=nz_((q+vec3f(0.,a.a*60.,0.))/vec3f(120.,64.,105.),92.);return smoothstep(.47,.74,a.b*.62+b.b*.38+.25*(a.a-.5))*k;}
// the air of the valley: thin haze that lies over the cloud and below it, lit where the sun gets in. gives its light, and how much shows through it
fn veil_(dir:vec3f,reach:f32,j:f32)->vec4f{let mu=dot(dir,SUN_);let E=F.sunE.rgb*warm_(mu);let ph=hg_(mu,.72)+.6*hg_(mu,.35);let dim=HAZEAMB;var c=vec3f(0.);var T=1.;let far=min(reach,7000.);let w=flow_();
 for(var i=0;i<VEIL;i++){let u=(f32(i)+j)/f32(VEIL);let t=u*u*far;let dt=2.*u/f32(VEIL)*far;foot_=dt*.4;let p=F.cam.xyz+dir*t;let L=landAt(p.xy);let lie=exp(-max(p.z-(TOP-30.),0.)/150.);var s=HAZE*lie*(.45+1.1*nz_(vec3f((p.xy-w)/vec2f(940.,720.),p.z/330.),830.).a);
  if(WISP&&t<900.){s+=wisp_(p,L)*.0050*smoothstep(900.,500.,t)*smoothstep(8.,60.,t);}
  let on=inside_(p.xy);let lit_=mix(1.,smoothstep(L.b-10.,L.b+18.,p.z),on);let k=T*(1.-exp(-s*dt));c+=(E*ph*lit_+dim)*k;T-=k;}
 return vec4f(c,T);}
var<private> at_:f32=0.;var<private> end_:f32=0.;
fn gaze_(o:SO)->vec4f{let px=floor(o.p.xy);let d0=way_(o.p.xy*DIV);let l=length(d0);let dir=d0/l;let z=lz(vec2i(o.p.xy*DIV));let open=z>4e4;let reach=select(z*l,6e4,open);end_=reach;at_=min(reach,9e3);let wide_=length(F.cR.xyz)*2.*F.res.z*DIV;let eye=F.cam.xyz;let mu=dot(dir,SUN_);near_(F.brd.x,.5);
 // four places in a square start their steps a quarter apart and are averaged when it is laid over the picture. from one picture to the next all of them move on
 let j=fract(dot(px,vec2f(.5,.75))+(F.t.w%16.)*.61803);
 let inv=1./select(dir.z,select(-1e-4,1e-4,dir.z>=0.),abs(dir.z)<1e-4);let ta=(LO-eye.z)*inv;let tb=(HI-eye.z)*inv;let t0=max(min(ta,tb),0.);let t1=min(max(ta,tb),reach);var T=1.;var c=vec3f(0.);var tm=reach;
 if(t1>t0&&t0<4.6e4){let span=min(t1-t0,t0*.55+1100.);var seen=0.;var wt=0.;let up=smoothstep(LO,HI,eye.z);
  let E=F.sunE.rgb*warm_(mu);let l0=hg_(mu,.74)*.65+hg_(mu,-.3)*.35;let l1=hg_(mu,.407)*.65+hg_(mu,-.165)*.35;let l2=hg_(mu,.224)*.65+hg_(mu,-.091)*.35;let silver=l0+hg_(mu,.9)*.2;let more=mix(5.,1.,smoothstep(-.3,.75,mu));   // with the sun behind him the light that has bounced about in the cloud counts for more
  let ES=env(vec3f(0.,0.,1.),0)*PI;let vault=sky(vec3f(0.,0.,1.))*1.1+min(sky(normalize(vec3f(dir.xy,.08))),vec3f(.9))*.45;let zen=(mix(vault,grey_(vault)*vec3f(1.05,1.,.95),mix(.72,.70,up))+ES*.06)*mix(.62,.25,up);let low=grey_(ES)*vec3f(.1,.112,.128);
  var t=t0+max(sqrt(.0784)*span/f32(STEPS),.5)*j;
  for(var i=0;i<STEPS;i++){if(t>t0+span){break;}let p=eye+dir*t;foot_=max(t*wide_,sqrt((t-t0)/span*2.88+.0784)*span/f32(STEPS)*.28);let uv=hUV(p.xy);var B=vec4f(0.);if(all(abs(uv-.5)<vec2f(.488))){B=textureSampleLevel(tV,sL,vec3f(uv,(p.z-LO)/(HI-LO)),0.);}else{let r=p+SUN_*60.;B=vec4f(dens_(r,coarse_(r),0.)*5.,smoothstep(HI,LO,p.z)*4.,coarse_(p),1.);}
   let dt=max(sqrt((t-t0)/span*2.88+.0784)*span/f32(STEPS),.5)*select(2.,.5,B.b>-.45);let fine=max(smoothstep(4600.,500.,t)*.72,smoothstep(150.,45.,t))*min(26./dt,1.)-smoothstep(1500.,6500.,t);let d=dens_(p,B.b,fine);
   if(d>.004){let sg=min(d,1.)*mix(.008,SIGMA,smoothstep(60.,133.,t))*mix(1.,.85,smoothstep(1200.,4500.,t));let r=p+SUN_*12.;var nr=0.;
    // the box is too coarse for the shade that one head throws on the next: the first steps toward the sun are gone afresh
    if(RICH){let r2=p+SUN_*36.;let u2=hUV(r2.xy);let B2=textureSampleLevel(tV,sL,vec3f(u2,(r2.z-LO)/(HI-LO)),0.);nr=dens_(r,B.b,0.)+2.*dens_(r2,B2.b,0.);B.r=mix(B.r,B2.r,.8);}else{nr=clamp((B.b+nz_(lay_(vec3f(r.xy-flow_(),r.z))/PUFF,660.).g-.5)*2.,0.,1.);}
    let od=(B.r+nr*12.*SIGMA)*mix(1.,2.7,up);let s=silver*exp(-od)*(1.+.3*(1.-min(d,1.)))+(l1*exp(-od*.32)*mix(.55,.39,up)+l2*exp(-od*.09)*mix(.42,.14,up))*more;
    let sk=mix(low,zen,exp(-B.g*mix(.45,.85,up)));let pow_=.55+.45*(1.-exp(-7.*d));let em=E*s*1.02*B.a*mix(pow_,1.,smoothstep(.2,.9,mu))*.95+sk+E*exp(-B.g*.16)*(smoothstep(500.,60.,t)*.04+.005)*mix(1.,.38,up);
    let a=exp(-sg*min(dt,t1-t));let w=T*(1.-a);c+=em*w;seen+=t*w;wt+=w;T*=a;}
   if(T<.012){break;}t+=dt;}
  if(wt>1e-4){tm=seen/wt;if(T<.94){at_=tm;}c=fog(c/wt,eye+dir*tm);{let gl_=smoothstep(.75,.97,dot(dir.xy,F.sun.xy)/max(length(dir.xy)*length(F.sun.xy),1e-4))*smoothstep(.40,.22,F.sun.z);c=mix(c,vec3f(dot(c,vec3f(.2126,.7152,.0722)))*vec3f(1.62,1.46,1.28),.88*gl_);}/* under a low sun a bank of mist far off is as pale as the air before it, not a red bar */let a=mix(1.,T*smoothstep(.012,.055,T),smoothstep(4.6e4,3e4,t0));c*=1.-a;T=a;}else{T=1.;}}
 // the air before the cloud, then the glow round the sun, which counts by how much air there is
 let V=veil_(dir,mix(min(tm,reach),reach,T),j);let an=acos(clamp(mu,-1.,1.))*57.2958;let gl=(GLOW)*(1.-exp(-mix(min(tm,reach),reach,T)/1500.))*mix(.35,1.,beams_(o.p.xy*DIV*F.res.zw,j));
 ${o.road?'return vec4f(c*V.a+V.rgb+F.sunE.rgb*warm_(mu)*gl,T*V.a);':`// by night there is only the moon on it, and in falling snow (snowfall.js) it goes under in the white with everything else
 var o_=(c*V.a+V.rgb+F.sunE.rgb*warm_(mu)*gl)*mix(vec3f(1.),vec3f(.20,.25,.36),smoothstep(.15,1.,F.wx[3].y));if(F.wx[1].z>1e-6){o_=mix(sky(normalize(vec3f(dir.xy,.10+.25*max(dir.z,0.))))*mix(vec3f(1.),vec3f(.56,.66,.86)*.105,smoothstep(.15,1.,F.wx[3].y))*(1.-T*V.a),o_,exp(-min(tm,reach)*F.wx[1].z));}return vec4f(o_,T*V.a);`}}
/* one picture made of many: what the last ones saw in the same direction counts, unless something stood before it */
struct SP{@location(0) c:vec4f,@location(1) a:vec4f};
@fragment fn fsSea(o:SO)->SP{foot_=0.;var c=gaze_(o);if(any((bitcast<vec4u>(c)&vec4u(0x7f800000u))==vec4u(0x7f800000u))){c=vec4f(0.,0.,0.,1.);}
 let q=o.p.xy*DIV*F.res.zw*2.-1.;let h=F.vpP*vec4f(F.cam.xyz+normalize(F.cF.xyz+F.cR.xyz*q.x-F.cU.xyz*q.y)*at_,1.);var n=0.;
 if(F.t.w>=1.&&F.cU.w>=0.&&h.w>0.){let sz=vec2f(textureDimensions(tH_));let u=(h.xy/h.w*vec2f(.5,-.5)+.5)*F.res.xy/DIV/sz;if(all(u>vec2f(0.))&&all(u<vec2f(1.))){let a=textureLoad(tA_,vec2i(u*sz),0);let r0=min(a.y,2.5e4);let r1=min(end_,2.5e4);
  n=min(a.z,mix(3.,GATHER,smoothstep(150.,1200.,at_)))*(1.-smoothstep(.05,.16,abs(r0-r1)/max(r1,1.)));if(n>.01){c=mix(c,textureSampleLevel(tH_,sL,u,0.),n/(n+1.));}}}
 return SP(c,vec4f(at_,end_,n+1.,0.));}
// laid over the picture: four soft looks, each counting by how near in depth it lies to what this dot shows. where the cloud hides everything, what lies behind it does not matter, and all four count alike, or the pattern of the starts would show
@fragment fn fsSeaUp(o:SO)->@location(0) vec4f{let p=o.p.xy/DIV;let h=lz(vec2i(o.p.xy));let r=1./vec2f(textureDimensions(tS));var a:array<vec4f,4>;var m=0.;for(var i=0;i<4;i++){a[i]=textureSampleLevel(tS,sL,(p+vec2f(f32(i&1),f32(i>>1u))-.5)*r,0.);m=max(m,a[i].a);}
 var s=vec4f(0.);var w=0.;for(var i=0;i<4;i++){let z=lz(vec2i((p+vec2f(f32(i&1),f32(i>>1u))-.5)*DIV));let g=max(abs(z-h)/max(max(z,h),1e-3)-.08,0.);let k=1./(g*g*600.*m*m+.01);s+=a[i]*k;w+=k;}return s/w;}
// what the cloud takes from the sun on the land below it. only the sun's part of a dot's light goes, so shade is blue. vlT.w: how much of its light is not the sun's
@fragment fn fsSeaS(o:SO)->@location(0) vec4f{near_(F.brd.x,.5);let q=vec2i(o.p.xy);let z=lz(q);if(z>2e4){return vec4f(1.);}let P=F.cam.xyz+way_(o.p.xy)*z;if(P.z>HI){return vec4f(1.);}let uv=hUV(P.xy);
 var a=0.;if(all(abs(uv-.5)<vec2f(.488))){let r=P+SUN_*max((LO+4.-P.z)/SUN_.z,0.);let u2=hUV(r.xy);a=textureSampleLevel(tV,sL,vec3f(u2,(max(r.z,LO)-LO)/(HI-LO)),0.).r;}else{a=2.5*smoothstep(HI,LO,P.z);}
 a*=smoothstep(HI,LO+30.,P.z);/* ground that rises out of the sea of clouds comes into the sun little by little */
 let k=1.-exp(-a*.75);if(k<.01){return vec4f(1.);}let v=textureLoad(vlT,q,0);var am=v.w;if(am<=.01){am=.3;}if(abs(v.z-.985)<.004){return vec4f(1.);}let A=env(vec3f(0.,0.,1.),0);let L=vec3f(.2126,.7152,.0722);let x=am*A/dot(A,L);let y=(1.-am)*F.sunE.rgb/dot(F.sunE.rgb,L);return vec4f((x+y*(1.-.92*k))/(x+y),1.);}
`.replace('HAZEAMB','grey_(env(vec3f(0.,0.,1.),0))*vec3f(1.02,1.,1.06)').replace('HAZE*','.00008*').replace('GLOW','.30*exp(-an/5.)+.10*exp(-an/11.)'));
// ---------- the land under it, in n x n cells. first what needs the land itself, height(x,y) in metres. G: its height, B: the height at which the sun's light begins. the bake keeps both in a file (assets-peak/clouds_land.dat, see build/peak/clouds.mjs)
export function landGrids(height,o=SEA,n=512){const c=o.span/n,x0=o.mid[0]-o.span/2+c/2,y0=o.mid[1]-o.span/2+c/2,N=n*n,G=new Float32Array(N),{max,abs}=Math;
  // the mean of four places in a cell, so that no lonely rock decides
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=x0+i*c,y=y0+j*c,e=c/4;G[j*n+i]=(height(x-e,y-e)+height(x+e,y-e)+height(x-e,y+e)+height(x+e,y+e))/4}
  return{mid:[...o.mid],span:o.span,n,G,B:swept(G,n,c,SUN,(i,j,lx,ly)=>{const x=x0+i*c,y=y0+j*c;let b=-1e4;for(let t=c;t<14000;t*=1.12)b=max(b,height(x+lx*t,y+ly*t)-SUN[2]/max(abs(SUN[0]),abs(SUN[1]))*t);return b})}}
// the height at which the sun's light begins over each cell, from the heights G. rim: what stands beyond the edge
export function swept(G,n,c,SUN,rim=()=>-1e4){const N=n*n,{max,abs,floor,min}=Math;
  // swept away from the sun, each cell from the one that lies nearer to it. what stands beyond the rim is looked for once, along the way to the sun
  const ax=abs(SUN[0])>abs(SUN[1]),m=max(abs(SUN[0]),abs(SUN[1])),lx=SUN[0]/m,ly=SUN[1]/m,dz=SUN[2]/m*c,B=new Float32Array(N).fill(-1e4);
  for(let k=0;k<n;k++){const a=(ax?lx:ly)>0?n-1-k:k;for(let q=0;q<n;q++){const i=ax?a:q,j=ax?q:a,x=i+lx,y=j+ly,e=j*n+i;if(x<0||y<0||x>n-1||y>n-1){B[e]=rim(i,j,lx,ly);continue}const i0=floor(x+1e-6),j0=floor(y+1e-6),t=ax?y-j0:x-i0,p=j0*n+i0,o=ax?min(n-1,j0+1)*n+i0:j0*n+min(n-1,i0+1);B[e]=max(G[p],B[p])*(1-t)+max(G[o],B[o])*t-dz}}
  return B}
// that file, squeezed: four numbers (middle, width, cells a side), then both grids in quarters of a metre from -3000 up, each number less what its three neighbours before it let one expect, all low bytes first
export async function landFrom(bytes){const u=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),[x,y,span,n]=new Float32Array(u.buffer,0,4),N=n*n;
  const grid=o=>{const v=new Uint16Array(N),a=new Float32Array(N);for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){v[k]=(u[o+k]|u[o+N+k]<<8)+(i?v[k-1]:0)+(j?v[k-n]:0)-(i&&j?v[k-n-1]:0);a[k]=v[k]/4-3000}return a};return{mid:[x,y],span,n,G:grid(16),B:grid(16+2*N)}}
// then what follows from it and from the line that is ridden and flown, a list of [x,y]. four numbers a cell: see tH above
export function landCells({mid,span,n,G,B},line,R=220){const c=span/n,x0=mid[0]-span/2+c/2,y0=mid[1]-span/2+c/2,N=n*n,A=new Float32Array(N*4),{max,min,round,ceil,floor,hypot}=Math;
  // the wall next to it: the highest land within some 36 m, then evened out over some 24
  const pass=(a,f)=>{const b=new Float32Array(N),d=new Float32Array(N);for(let j=0;j<n;j++)for(let i=0;i<n;i++)b[j*n+i]=f(k=>a[j*n+min(n-1,max(0,i+k))]);for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[j*n+i]=f(k=>b[min(n-1,max(0,j+k))*n+i]);return d};
  const r=max(1,round(36/c)),g=24/c,s=ceil(g*2),w=Array.from({length:2*s+1},(_,k)=>Math.exp(-.5*((k-s)/g)**2)),sw=w.reduce((a,b)=>a+b,0);const W=pass(pass(G,at=>{let m=-1e9;for(let k=-r;k<=r;k++)m=max(m,at(k));return m}),at=>{let t=0;for(let k=-s;k<=s;k++)t+=at(k)*w[k+s];return t/sw});
  for(let i=0;i<N;i++)A[i*4+3]=999;for(const[x,y]of line)for(let j=max(0,floor((y-R-y0)/c));j<=min(n-1,(y+R-y0)/c);j++)for(let i=max(0,floor((x-R-x0)/c));i<=min(n-1,(x+R-x0)/c);i++){const e=(j*n+i)*4+3,d=hypot(x0+i*c-x,y0+j*c-y);if(d<A[e])A[e]=d}
  for(let i=0;i<N;i++){A[i*4]=G[i];A[i*4+1]=W[i];A[i*4+2]=B[i]}return A}
const half=x=>{const s=x<0?32768:0,v=new Uint32Array(new Float32Array([Math.abs(x)]).buffer)[0],e=(v>>>23&255)-112;return e<=0?s:e>30?s|31743:s|e<<10|v>>>13&1023};
// ---------- the way in, from main.js: await cloudSea({..}) with load as there. the run says RUN.CLOUDSEA={land:'assets-peak/clouds_land.dat'}, and whatever of SEA it wants otherwise
export async function cloudSea(q){const f=q.run.CLOUDSEA.land;return new CloudSea({...q,land:f?await landFrom(new Uint8Array(await(await q.load(f,'blob')).arrayBuffer())):null})}
// the pictures, the box and the passes. once a picture light() and draw(), before the pass that lays haze over it, and in that pass over(); size() whenever the size changes
export class CloudSea{
  constructor({D,L,phone,mod,fgl,common,hdrF,jobs,path,run,land,steps}){const o=this.o={...SEA,...run.CLOUDSEA,...(land?{mid:land.mid,span:land.span}:{})},q=this.q={...(LEVEL[phone?(L.name==='low'?'low':'medium'):L.name]||LEVEL.medium),...steps},TU=GPUTextureUsage,BU=GPUBufferUsage,C=GPUShaderStage.COMPUTE,Fr=GPUShaderStage.FRAGMENT;this.D=D;
    const line=[];for(let s=0;s<path.len;s+=12){const p=path.at(s);if(s>(run.LIP||0)-150)line.push([p.x,p.y,p.z-(run.drop?.(s)||0)])}
    // without land of its own the sea lies in an empty basin that begins beside the course
    const basin=(x,y)=>{let d=1e9,z=0;for(const p of line){const e=(p[0]-x)**2+(p[1]-y)**2;if(e<d){d=e;z=p[2]}}d=Math.sqrt(d);return d<60?z:Math.max(-150,z-(d-60)*1.4)},l=land||landGrids(basin,o,128),n=l.n,A=this.A=landCells(l,line,o.road?o.clear[1]+90:220),H=new Uint16Array(A.length);for(let i=0;i<A.length;i++)H[i]=half(A[i]);
    const tH=this.tH=D.createTexture({size:[n,n],format:'rgba16float',usage:TU.TEXTURE_BINDING|TU.COPY_DST});D.queue.writeTexture({texture:tH},H,{bytesPerRow:n*8},[n,n]);
    const tN=this.tN=D.createTexture({size:[NOISE,NOISE,NOISE],dimension:'3d',mipLevelCount:MIPS,format:'rgba8unorm',usage:TU.TEXTURE_BINDING|TU.STORAGE_BINDING}),tV=this.tV=D.createTexture({size:[q.wide,q.wide,DEEP],dimension:'3d',format:'rgba16float',usage:TU.TEXTURE_BINDING|TU.STORAGE_BINDING});
    const sR=this.sR=D.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear',addressModeU:'repeat',addressModeV:'repeat',addressModeW:'repeat'}),sL=D.createSampler({magFilter:'linear',minFilter:'linear'}),v3=t=>t.createView({dimension:'3d'}),lay=(...e)=>D.createBindGroupLayout({entries:e}),grp=(layout,l)=>D.createBindGroup({layout,entries:l.map((resource,binding)=>({binding,resource}))});this.v3=v3;
    const lN=lay({binding:0,visibility:C,storageTexture:{access:'write-only',format:'rgba8unorm',viewDimension:'3d'}}),lB=lay({binding:0,visibility:C,buffer:{}},{binding:1,visibility:C,sampler:{}},{binding:2,visibility:C,sampler:{}},{binding:3,visibility:C,texture:{viewDimension:'3d'}},{binding:4,visibility:C,texture:{}},{binding:5,visibility:C,storageTexture:{access:'write-only',format:'rgba16float',viewDimension:'3d'}});
    this.u=D.createBuffer({size:o.road?64:16,usage:BU.UNIFORM|BU.COPY_DST});const one_=m=>tN.createView({dimension:'3d',baseMipLevel:m,mipLevelCount:1}),lM=lay({binding:0,visibility:C,texture:{viewDimension:'3d'}},{binding:1,visibility:C,storageTexture:{access:'write-only',format:'rgba8unorm',viewDimension:'3d'}});this.gN=grp(lN,[one_(0)]);this.gM=Array.from({length:MIPS-1},(_,m)=>grp(lM,[one_(m),one_(m+1)]));this.gB=grp(lB,[{buffer:this.u},sR,sL,v3(tN),tH.createView(),v3(tV)]);
    const dep={binding:0,visibility:Fr,texture:{sampleType:'depth'}},t3=b=>({binding:b,visibility:Fr,texture:{viewDimension:'3d'}}),t2=b=>({binding:b,visibility:Fr,texture:{}});this.lay=lay(dep,t3(1),t2(2),t3(3),t2(4),t2(5),{binding:6,visibility:Fr,sampler:{}},t2(8),t2(9),...(o.road?[{binding:7,visibility:Fr,buffer:{}}]:[]));
    const pl=(...l)=>D.createPipelineLayout({bindGroupLayouts:l}),cp=(l,m,e,set)=>jobs.push(D.createComputePipelineAsync({layout:pl(l),compute:{module:m,entryPoint:e}}).then(set)),M=mod(common+picture(o,q),'clouds'),one=(srcFactor,dstFactor)=>({srcFactor,dstFactor,operation:'add'});
    cp(lN,D.createShaderModule({code:SHAPE,label:'cloud noise'}),'make',p=>this.pN=p);cp(lM,D.createShaderModule({code:SMALLER,label:'cloud noise, smaller'}),'main',p=>this.pM=p);cp(lB,D.createShaderModule({code:light(o,q),label:'cloud light'}),'box',p=>this.pB=p);
    const full=(e,set,blend)=>jobs.push(D.createRenderPipelineAsync({layout:pl(fgl,this.lay),vertex:{module:M,entryPoint:'vsV'},fragment:{module:M,entryPoint:e,targets:[{format:hdrF,...(blend?{blend}:{})},...(e==='fsSea'?[{format:hdrF}]:[])]},primitive:{topology:'triangle-list'},...(blend?{depthStencil:{format:'depth32float',depthCompare:'always',depthWriteEnabled:false}}:{})}).then(set));
    full('fsSea',p=>this.p=p);full('fsSeaUp',p=>this.pUp=p,{color:one('one','src-alpha'),alpha:one('zero','one')});full('fsSeaS',p=>this.pS=p,{color:one('dst','zero'),alpha:one('zero','one')});this.n=0;this.t=-1e9;this.fresh=true}
  // cut: what was gathered is of no use, there was a break (mist.js)
  // new pictures for a new size. make: as in setSize (main.js), which also throws them away
  size(w,h,dep,vl,make){const d=this.q.div,W=Math.ceil(w/d),H=Math.ceil(h/d),two=()=>[0,1].map(()=>make(W,H,'rgba16float')),t=two(),a=two(),none=make(1,1,'rgba16float'),v=x=>x.createView(),R=this.o.road?[[7,{buffer:this.u}]]:[],g=(s,h0,a0)=>this.D.createBindGroup({layout:this.lay,entries:[...[v(dep),this.v3(this.tN),v(this.tH),this.v3(this.tV),v(s),v(vl),this.sR].map((r,i)=>[i,r]),[8,v(h0)],[9,v(a0)],...R].map(([binding,resource])=>({binding,resource}))});
    this.view=t.map((x,i)=>[v(x),v(a[i])]);this.g0=[0,1].map(i=>g(none,t[1-i],a[1-i]));this.first=g(none,none,none);this.g1=t.map(x=>g(x,none,none));this.k=0;this.cut=true}
  // the heights at which the sun's light begins, once it stands elsewhere (a road only)
  lit(B){const{A,D}=this,n=Math.sqrt(B.length),H=new Uint16Array(A.length);for(let i=0;i<B.length;i++)A[i*4+2]=B[i];for(let i=0;i<A.length;i++)H[i]=half(A[i]);D.queue.writeTexture({texture:this.tH},H,{bytesPerRow:n*8},[n,n])}
  // now: twelve numbers for a road, see ROAD. one layer of the box a picture; all of it at the start and whenever the clock has jumped
  light(e,clock){const all=this.fresh||Math.abs(clock-this.t)>3;this.t=clock;this.D.queue.writeBuffer(this.u,0,new Float32Array([clock,all?0:this.n=(this.n+1)%DEEP,this.q.wide,DEEP,...(this.now||[])]));const k=e.beginComputePass();if(this.fresh){k.setPipeline(this.pN);k.setBindGroup(0,this.gN);k.dispatchWorkgroups(NOISE/4,NOISE/4,NOISE/4);k.setPipeline(this.pM);this.gM.forEach((g,m)=>{const n=Math.ceil((NOISE>>m+1)/4);k.setBindGroup(0,g);k.dispatchWorkgroups(n,n,n)});this.fresh=false}k.setPipeline(this.pB);k.setBindGroup(0,this.gB);k.dispatchWorkgroups(Math.ceil(this.q.wide/8),Math.ceil(this.q.wide/8),all?DEEP:1);k.end()}
  draw(e,frame){this.k^=1;const k=e.beginRenderPass({colorAttachments:this.view[this.k].map(view=>({view,loadOp:'clear',storeOp:'store'}))});k.setPipeline(this.p);k.setBindGroup(0,frame);k.setBindGroup(1,this.cut?this.first:this.g0[this.k]);this.cut=false;k.draw(3);k.end()}
  // into the pass that lays haze over the picture; the frame's own group 0 is set there already
  over(k){k.setBindGroup(1,this.g1[this.k]);k.setPipeline(this.pS);k.draw(3);k.setPipeline(this.pUp);k.draw(3)}
}
