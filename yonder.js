// The country beyond the strip beside the road: trees, bushes, stones and grass that nobody has put in a list. Where one stands is a rule, worked out by the graphics card afresh for every picture from the land itself: how steep and how high it lies, whether it is a hollow or faces north, how green and how dark it is seen from a satellite, how far the road is, and where houses, streets and water are. So it reaches as far as one can see and takes neither loading nor memory.
// The rule is all whole numbers and noise with a seed, so every computer sees the same tree in the same place. Nothing of it stands where anybody rides: it begins where what is sown beside the road thins out (wild.js), and takes its place by the same patchy number, so that a wood goes on across that line.
//   COUNTRY[road]   what grows there (below), sat: where the picture from above lies (sat in the run file). ?yonder=0 leaves all of it out
//   map             once at the start, and again while the time of day changes: the land drawn from straight above, how high it is, how green, how free, and what light falls on it
//   run             before each picture: the squares that can be in view, and then the card: what stands in them, whether it is in the picture and before the hills, and in which shape. one draw for every shape, the card counts how many
//   lists           trees that really stand there (far_ in the files) were drawn in hundreds of short runs that the processor looked for: the card goes through them as well, with the same look over the hills
//   woods, paint    the same rule in the colour of the far land (wooded): every place that has a tree lies in its shade, and where the tree is too far off to be drawn it is painted, crown by crown, as far as the land goes. chart: how thick the wood is, square by square, worked out once by the card, so that paint and trees are of one mind
// a thing is crossed cards near by, one picture that turns to whoever looks farther off (one gives way to the other dot by dot, faded in air.js), and stands ever thinner toward the end of the way: there it grows smaller until it is gone, and the paint takes over
const {min,max,floor,ceil,hypot,round}=Math,N=1536,G=384,ROOM=64,THING=28,SEA=-150,M=1024;
export const CHART=16+M*M*5;   // bytes: where the chart lies, then trees, bushes and more for every square, then the shade of the trees that really stand there
const TREE=(flat,pic,w,s0,s1,o={})=>({flat,pic,w,s0,s1,...o});
// a class of things: cell: metres between places, reach: how far it is seen, from: at how many metres from the road it begins and where it is all there, steep: [level ground is 1: least, all there], and how much of it there is: least everywhere, wood by the patchy number of RUN.GROVE, more where it is green or dark from above, in hollows, on north slopes, on steep ground. thin: how much is left toward the end of the way
const TREES=(kinds,o={})=>({cell:6.4,reach:1500,from:[118,172],steep:[.62,.76],least:.02,wood:.50,green:.34,dark:.55,hollow:.42,north:.30,cliff:0,thin:.30,sink:.14,size:1.3,kinds,...o}),
 BUSHES=(from,kinds,o={})=>({cell:3.7,reach:460,from,steep:[.50,.66],least:.05,wood:0,patch:.60,green:.40,dark:.20,hollow:.35,north:.10,cliff:0,thin:.25,sink:.05,size:1,kinds,...o}),
 // small stuff that fills the open land between the strip and the woods
 LOW=(from,o={})=>({cell:2.7,reach:235,from,steep:[.52,.68],least:.05,wood:0,patch:.62,green:.30,dark:.10,hollow:.30,north:.06,cliff:0,thin:.25,sink:.04,size:1.4,kinds:['shrub42','shrub52','shrub62'].map(k=>TREE(k,null,1,.42,1.15)),...o}),
 STONES=(o={})=>({cell:5.6,reach:330,from:[46,64],steep:[.20,.40],least:.02,wood:0,patch:.24,green:-.10,dark:0,hollow:.05,north:0,cliff:1.0,thin:.35,sink:.22,size:3.2,lean:1,kinds:[TREE('rockA2',null,3,.45,2.0),TREE('rockB2',null,3,.45,2.0),TREE('boulA2',null,1,.5,1.7)],...o}),
 GRASS=(from,kinds,o={})=>({cell:2.1,reach:225,from,steep:[.58,.72],least:.14,wood:0,patch:.95,green:.45,dark:0,hollow:.30,north:0,cliff:0,thin:.30,sink:.03,size:1.2,kinds:kinds.map(k=>TREE(k+'2',null,1,.8,1.7)),...o});
const p3=k=>[0,1,2].map(i=>`far_${k}_${i}`),SCRUB=[TREE('shrub12',['far_shrub1_0'],2,.7,2.0),TREE('shrub22',['far_shrub2_0'],2,.7,2.1),TREE('shrub42',['far_shrub4_0'],2.4,.7,1.9)];
const OAKS=[TREE('tree12',p3('tree1'),1.6,.55,1.15),TREE('tree52',p3('tree5'),1.0,.42,.92),TREE('tree22',p3('tree2'),1.2,.6,1.2),TREE('tree32',p3('tree3'),.8,.65,1.25)];
export const COUNTRY={
 khenifra:{crown:[0.04,0.052,0.03],seed:11,sat:[1473,1627,7200],veg:[.35,.95],classes:[TREES([TREE('tree82',p3('tree8'),2.4,.42,1.02),TREE('tree92',p3('tree9'),1.1,.5,.95),TREE('tree12',p3('tree1'),.9,.6,1.05,{turn:.24}),TREE('tree52',p3('tree5'),.6,.45,.85,{turn:.24})],{north:.42,dark:.75}),BUSHES([64,125],SCRUB),LOW([46,62]),STONES(),GRASS([46,60],['gA','gB','gD'])]},
 agadir:{crown:[0.082,0.082,0.042],seed:23,lots:true,sat:[1205,1689,7200],veg:[.12,.40],classes:[TREES([TREE('tree72',p3('tree1'),1.5,.5,1.05),TREE('tree62',p3('tree2'),1.3,.6,1.2)],{thin:.34}),BUSHES([64,125],SCRUB),LOW([46,62]),STONES(),GRASS([46,60],['gA','gB','gD'],{least:.08,patch:.72})]},
 taghazout:{crown:[0.082,0.082,0.042],seed:37,sat:[1348,787,7200],veg:[.07,.45],classes:[TREES([TREE('tree62',p3('tree2'),1.5,.6,1.25),TREE('tree72',p3('tree1'),1.1,.5,1.05)],{thin:.34}),BUSHES([64,125],SCRUB),LOW([46,62]),STONES(),GRASS([46,60],['gA','gB','gD'],{least:.08,patch:.72})]},
 coast:{crown:[0.058,0.064,0.028],seed:5,veg:[.0,.55],classes:[TREES(OAKS,{hollow:.6,north:.34}),BUSHES([58,110],SCRUB),LOW([46,62]),STONES(),GRASS([46,60],['gA','gB','gD'])]},
 canyon:{crown:[0.062,0.064,0.032],seed:7,veg:[.0,.50],classes:[TREES(OAKS,{hollow:.55,wood:.40,steep:[.70,.84]}),BUSHES([58,110],SCRUB),LOW([46,62]),STONES({cliff:1.3}),GRASS([46,60],['gA','gB','gD'],{least:.06,patch:.55})]},
 // lots: the ground between big sheds by the sea is swept, nothing grows there. crown: the colour of its woods from afar
 // the snow mountain has its own trees in its files. this is an offer for land that has none yet (?yonder=1): firs up to a ragged tree line, denser on north slopes and in hollows, stones on steep ground. top: from which height on they get fewer, and where they end
 peak:{offer:true,seed:3,sea:-1e4,veg:[0,1],classes:[TREES([TREE('tree82',['far_tree8_0','far_tree8_1'],2,.55,1.15),TREE('tree92',['far_tree9_0','far_tree9_1'],2,.5,1.1),TREE('tree72',['far_tree7_0','far_tree7_1'],1,.6,1.3)],{from:[70,120],green:0,dark:0,wood:.75,north:.40,hollow:.45,steep:[.60,.74],top:[1500,1800]}),STONES({cliff:.8})]}};
const f=(v,n=4)=>Number(v).toFixed(n),v4=a=>`vec4f(${a.map(x=>f(x)).join()})`;
// ---------- the rule, for the card's list and for the paint alike
const SETS=(road,level)=>COUNTRY[road].classes.map(c=>({...c,reach:c.reach*(level==='ultra'?c.cell>5?1.35:1.25:1)})),ROW=(road)=>ROWS[road]||[.24,.38],ROWS={khenifra:[.37,.53]};
const RULE=(C,classes,row)=>/*wgsl*/`
struct Sort{cell:f32,reach:f32,f0:f32,f1:f32,s0:f32,s1:f32,least:f32,wood:f32,patch_:f32,green:f32,dark:f32,hollow:f32,north:f32,cliff:f32,thin:f32,sink:f32,size:f32,k0:f32,k1:f32,sum:f32,t0:f32,t1:f32}
const SORTS=array<Sort,${classes.length}>(${classes.map(c=>`Sort(${[c.cell,c.reach,...c.from,...c.steep,c.least,c.wood,c.patch||0,c.green,c.dark,c.hollow,c.north,c.cliff,c.thin,c.sink,c.size,c.k0||0,c.k1||0,c.kinds.reduce((a,k)=>a+k.w,0),...(c.top||[9e3,9.9e3])].map(x=>f(x)).join()})`).join()});
// the dice of wild.js, number for number
fn wh_(x:i32,y:i32,z:i32)->f32{var v=bitcast<u32>(x)*374761393u+bitcast<u32>(y)*668265263u+bitcast<u32>(z)*1442695041u;v=(v^(v>>13u))*1274126177u;v=(v^(v>>15u))*1911520717u;return f32(v^(v>>16u))/4294967296.;}
fn wn_(p:vec2f)->f32{let i=vec2i(floor(p));let t=p-floor(p);let u=t*t*(3.-2.*t);return mix(mix(wh_(i.x,i.y,0),wh_(i.x+1,i.y,0),u.x),mix(wh_(i.x,i.y+1,0),wh_(i.x+1,i.y+1,0),u.x),u.y);}
// where things stand in their squares, and how many are left so far off
fn spot_(q:vec2i,sd:i32,cell:f32)->vec2f{return (vec2f(q)+vec2f(.04)+.92*vec2f(wh_(q.x,q.y,sd+1),wh_(q.x,q.y,sd+2)))*cell;}
fn left_(c:Sort,d:f32)->f32{return mix(1.,c.thin,smoothstep(c.reach*.20,c.reach*.85,d))*smoothstep(c.reach,c.reach*.80,d);}
// how much stands at p, whether that is wood, how old the stand is, and how closed. a: how green. dark: how much darker than round about, fold: a hollow, gr: how the ground rises, nz, level: how level it is, far: metres to the road
// beyond the first rows the wood is no carpet: it has clearings with a few groups and old single trees in them, scrub along its edge, and stands of one age each
fn rule_(c:Sort,ci:i32,p:vec2f,z:f32,a:f32,dark:f32,fold:f32,gr:vec2f,nz:f32,level:f32,edge:f32,far:f32)->vec4f{let green=smoothstep(${f(C.veg[0])},${f(C.veg[1])},a);let wood=smoothstep(${f(row[0])},${f(row[1])},.60*wn_(p/64.+vec2f(11.3,3.1))+.40*wn_(p/23.+vec2f(0.,5.7)));
 let tuft=smoothstep(.40,.72,.55*wn_(p/19.+vec2f(f32(ci)*7.,3.))+.45*wn_(p/6.3+vec2f(1.,f32(ci)*5.)));let apart=smoothstep(c.f1,c.f1+150.,far);let open=mix(1.,smoothstep(.36,.48,.62*wn_(p/155.+vec2f(3.7,9.1))+.38*wn_(p/49.+vec2f(21.,2.3))),apart);let old=mix(.5,smoothstep(.22,.78,wn_(p/83.+vec2f(6.1,17.))),apart);
 var much=c.least+c.wood*wood*(.45+.75*green)+c.patch_*tuft*(.35+.9*green)+c.green*green*(.25+.75*tuft)+c.dark*max(dark,-.45)+c.hollow*fold*(.35+.65*green)+c.north*clamp(-gr.y*1.5,-.7,1.)*(.4+.6*wood)+c.cliff*smoothstep(.93,.62,nz)*tuft;
 if(c.wood>0.){much=clamp(much,c.least*.5,1.)*(.07+.93*open)*mix(1.12,.80,old)+(1.-open)*.60*smoothstep(.68,.82,wn_(p/12.+vec2f(4.,8.)))*(.35+.65*green);}else if(c.patch_>.3){much+=.9*open*(1.-open)*apart;}
 return vec4f(clamp(much,c.least*.5,1.)*smoothstep(c.s0,c.s1,level)*smoothstep(c.t1,c.t0,z+90.*(wood-.5))*select(1.,smoothstep(${f((C.sea??SEA)+4)},${f((C.sea??SEA)+12)},z),c.wood>0.)*edge,wood,old,open);}`;
// what goes into the shaders of a road, last of all (finish.js). n: the chart, binding 20 of main.js
const off=()=>typeof location!=='undefined'&&/[?&#]yonder=0/.test(location.search+location.hash);
// withLand: main.js says before any shader is made whether this device has the country at all, for the levels of a phone have the same names
let has=true;export const withLand=v=>{has=v};
export const paints=(road,level)=>has&&!off()&&(level==='high'||level==='ultra')&&!!COUNTRY[road]&&!COUNTRY[road].offer;
export const wooded=(label,s,road,level)=>{if(label!=='world'||!paints(road,level))return s;const C=COUNTRY[road],sat=C.sat,at=/\{let fr_=(\.20\*)?smoothstep\(900\.,2600\.,d\);/;if(!at.test(s))throw new Error('the woods find no far land in the shaders of '+road);
  return s.replace(at,m=>`if(!stk){let w_=woods_(P,N,V,L,o.a.y,d,px,${/fn ribs_\(/.test(s)?'ribs_(P.xy,px).z':'.5'},o.l.w);alb*=w_.s;let k_=w_.c;alb=mix(alb,vec3f(${C.crown.map(x=>f(x)).join()})*w_.t,k_);rock*=1.-k_;N=normalize(mix(N,w_.n,k_*.75));}`+m)+RULE(C,SETS(road,level).slice(0,1),ROW(road))+/*wgsl*/`
@group(0) @binding(20) var<storage,read> woodB:array<u32>;
struct Wood{s:f32,c:f32,t:f32,n:vec3f}
fn wq_(i:vec2i)->vec4f{return unpack4x8unorm(woodB[4+i.y*${M}+i.x]);}
fn wS_(i:vec2i)->f32{let k=i.y*${M}+i.x;return f32((woodB[4+${M*M}+(k>>2u)]>>(u32(k&3)*8u))&255u)/255.;}
// the trees of the four squares nearest to Q: how much of this place their crowns take, and from which side. ax, st: drawn out so much along ax. gone: only those that are not drawn any more
fn near4_(Q:vec2f,much:f32,left:f32,ax:vec2f,st:f32,px:f32,old:f32,gone:bool)->vec4f{let c=SORTS[0];let b=vec2i(floor(Q/c.cell-.5));var o=vec4f(0.);for(var i=0;i<4;i++){let q=b+vec2i(i&1,i>>1);let v=much-wh_(q.x,q.y,${C.seed*131}+3);if(v<=0.){continue;}var on=smoothstep(.012,.05,v);if(gone){on*=1.-smoothstep(0.,.05,much*left-(much-v));if(on<=0.){continue;}}
  let r=mix(1.9,3.7,wh_(q.x,q.y,${C.seed*131}+5))*mix(.72,1.2,old)*(.55+.45*on);let w=Q-spot_(q,${C.seed*131},c.cell);let a=dot(w,ax);let e=(w-ax*a+ax*a/st)/r;let k=on*(1.-smoothstep(max(.1,.72-px*.22),1.08+px*.16,length(e)));if(k>o.x){o=vec4f(k,e,wh_(q.x,q.y,${C.seed*131}+7));}}return o;}
fn woods_(P:vec3f,N:vec3f,V:vec3f,L:vec3f,a:f32,d:f32,px:f32,b:f32,sun:f32)->Wood{var o:Wood;o.s=1.;o.t=1.;o.n=N;let hd=vec4f(bitcast<f32>(woodB[0]),bitcast<f32>(woodB[1]),bitcast<f32>(woodB[2]),bitcast<f32>(woodB[3]));if(hd.w<.5||P.z<${f((C.sea??SEA)+2)}){return o;}
 let c=SORTS[0];let u=((P.xy-hd.xy)*vec2f(1.,-1.)/hd.z*.5+.5)*${f(M,1)}-.5;let rim=min(min(u.x,u.y),min(${f(M-1,1)}-u.x,${f(M-1,1)}-u.y));var much=0.;var S=0.;let sd=-L.xy/max(length(L.xy),1e-3);if(rim>1.){let i=vec2i(floor(u));let t=u-floor(u);let k=mix(mix(wq_(i),wq_(i+vec2i(1,0)),t.x),mix(wq_(i+vec2i(0,1)),wq_(i+vec2i(1,1)),t.x),t.y);much=k.x;{let u=u-sd*vec2f(1.,-1.)*2.5/hd.z*${f(M/2,1)};let i=vec2i(floor(u));let t=u-floor(u);S=mix(mix(wS_(i),wS_(i+vec2i(1,0)),t.x),mix(wS_(i+vec2i(0,1)),wS_(i+vec2i(1,1)),t.x),t.y);}}
 // beyond the chart the same rule, from what the paint of the land knows about its lie
 if(rim<40.){let nz=clamp(N.z,.1,1.);let g=-N.xy/nz;much=mix(rule_(c,0,P.xy,P.z,a,0.,clamp((.5-b)*1.6,-.7,1.),g,nz,nz,1.,1e4).x,much,smoothstep(1.,40.,rim));}
 // where no tree is drawn any more the woods may be read from afar: fuller, in dark clumps on bright slopes
 let away=smoothstep(c.reach*.75,c.reach*1.35,d);if(away>0.){let nz=clamp(N.z,.1,1.);let q=.6*wn_(P.xy/118.+vec2f(4.,31.))+.4*wn_(P.xy/37.+vec2f(12.,3.));much=mix(much,clamp(much*1.35+.62*smoothstep(.47,.64,q)*smoothstep(c.s0,c.s1,nz)*smoothstep(c.t1,c.t0,P.z)*(.55+.45*smoothstep(.02,.3,a)),0.,1.),away);}
 o.s=1.-.60*S*(.40+.60*sun);if(much<.004){return o;}let old=mix(.5,smoothstep(.22,.78,wn_(P.xy/83.+vec2f(6.1,17.))),smoothstep(300.,700.,d));let left=left_(c,distance(P.xy,F.cam.xy));let mean=clamp(much*1.15*smoothstep(.22,.74,wn_(P.xy/15.+vec2f(9.,2.))),0.,.88);let blur=smoothstep(2.6,6.,px);
 let ll=max(length(L.xy),1e-3);let long=clamp(6.5*ll/max(L.z,.15),1.5,8.);let sh=mix(near4_(P.xy-sd*long*.42,much,left,sd,1.+long*.11,px,old,false).x,mean,blur);o.s*=1.-sh*(.20+.40*sun)-.16*smoothstep(.2,.8,much);
 if(left<.999){let vl=max(length(V.xy),1e-3);let ey=V.xy/vl;let st=clamp(1./max(dot(N,V),.05),1.,2.1);let q=near4_(P.xy+ey*2.6*(st-1.),much,left,ey,st,px,old,true);o.c=mix(q.x,mean*(1.-left*.8),blur)*.93;let up=.5+.5*dot(q.yz,L.xy/ll);o.t=mix((.62+.62*q.w)*(.62+.62*up),.95,blur)*mix(1.18,.84,old);o.n=normalize(vec3f(q.yz*.8,0.)*(1.-blur)+N*.35+vec3f(0.,0.,.75));}
 return o;}`};
const LAND=sat=>/*wgsl*/`
struct U{mid:vec2f,half:f32,go:f32,sky:vec4f}
@group(0) @binding(0) var<uniform> u:U;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var ground:texture_2d_array<f32>;@group(0) @binding(3) var plan:texture_2d<f32>;@group(0) @binding(4) var<uniform> pl:vec4f;
// l: the light of the time of day it is, m: of the one that comes, u.sky1.w: how far that has come
struct O{@builtin(position) p:vec4f,@location(0) w:vec3f,@location(1) n:vec3f,@location(2) g:f32,@location(3) l:vec4f}
struct R{@location(0) h:vec4f,@location(1) b:vec4f,@location(2) l:vec4f}
// some points of the land were never lit, for nobody could see them from the road: what stands there takes the light that most of the land has
@vertex fn vs(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) a:vec4f,@location(3) l0:vec4f,@location(4) l1:vec4f)->O{var o:O;let l=mix(l0,l1,u.go);o.p=vec4f((p.xy-u.mid)/u.half,clamp((p.z+2000.)/8000.,0.,1.),1.);o.w=p;o.n=n;o.g=a.y;o.l=select(l,vec4f(u.sky.rgb,max(l.w,u.sky.w)),l.g<u.sky.g*.22);return o;}
@vertex fn vsT(@location(0) p:vec3f)->O{var o:O;o.p=vec4f((p.xy-u.mid)/u.half,.5,1.);return o;}
fn lum(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}
@fragment fn fs(o:O)->R{var r:R;r.h=vec4f(o.w.z,0.,0.,0.);var dark=.5;
 ${sat?`{let q=(o.w.xy-vec2f(${f(sat[0],1)},${f(sat[1],1)}))/${f(sat[2],1)}+.5;if(all(q>vec2f(.01))&&all(q<vec2f(.99))){let a=lum(textureSampleLevel(ground,s,q,10,0.).rgb);let b=lum(textureSampleLevel(ground,s,q,10,6.).rgb);dark=clamp(.5+.9*(b-a)/max(b,.01),0.,1.);}}`:''}
 // streets, pavements, lawns and tracks as the map of the place has them (wild.js: free)
 var free=1.;if(pl.w>0.){let q=(o.w.xy-pl.xy)/pl.z+.5;if(all(q>vec2f(.002))&&all(q<vec2f(.998))){let t=(textureSampleLevel(plan,s,q,0.).rgb-.5)*32.;if(t.r<3.6||t.b<.8){free=0.;}}}
 r.b=vec4f(clamp(o.g,0.,1.),normalize(o.n).z,free,dark);r.l=o.l;return r;}
@fragment fn built(o:O)->R{var r:R;return r;}`;
const COMMON=/*wgsl*/`
struct View{p:array<vec4f,5>,c:vec4f,mid:vec2f,half:f32,wood:f32,grown:vec4f}
@group(0) @binding(0) var<uniform> V:View;
@group(0) @binding(1) var<storage,read_write> args:array<atomic<u32>>;
@group(0) @binding(2) var<storage,read_write> shown:array<u32>;
@group(0) @binding(3) var high:texture_2d<f32>;
@group(0) @binding(4) var<storage,read> parts:array<vec2u>;
fn at_(p:vec2f)->vec2f{return ((p-V.mid)*vec2f(1.,-1.)/V.half*.5+.5)*${f(N,1)};}
fn hi(q:vec2i)->f32{if(any(q<vec2i(0))||any(q>=vec2i(${N}))){return -5000.;}return textureLoad(high,q,0).r;}
fn height(p:vec2f)->f32{let q=at_(p)-.5;let i=vec2i(floor(q));let t=q-floor(q);let a=hi(i);let b=hi(i+vec2i(1,0));let c=hi(i+vec2i(0,1));let d=hi(i+vec2i(1,1));if(min(min(a,b),min(c,d))<-4000.){return -5000.;}return mix(mix(a,b,t.x),mix(c,d,t.x),t.y);}
fn seen(m:vec3f,r:f32)->bool{for(var j=0u;j<5u;j++){if(dot(V.p[j],vec4f(m,1.))<-r){return false;}}return true;}
// whether a hill stands before the top of it. the land is looked at in steps, so a narrow crest may be missed, and then it is drawn for nothing. never the other way round: the hill has to be higher than the line of sight by more than the map can be wrong
fn hidden(top:vec3f,d:f32)->bool{if(d<150.){return false;}let v=V.c.xyz-top;let e=1.-70./d;for(var i=1;i<=20;i++){let t=e*pow(f32(i)/20.,1.3);let p=top+v*t;if(hi(vec2i(at_(p.xy)))>p.z+1.6+.0022*d){return true;}}return false;}
fn show(k:u32,p:vec3f,size:f32,b:vec4u,l:vec2u){let q=parts[k];let e=atomicAdd(&args[k*5u+1u],1u);if(e>=q.y){atomicSub(&args[k*5u+1u],1u);return;}let a=(q.x+e)*7u;shown[a]=bitcast<u32>(p.x);shown[a+1u]=bitcast<u32>(p.y);shown[a+2u]=bitcast<u32>(p.z);shown[a+3u]=bitcast<u32>(size);shown[a+4u]=b.x|(b.y<<8u)|(b.z<<16u)|(b.w<<24u);shown[a+5u]=l.x;shown[a+6u]=l.y;}
`;
// the trees that really stand there. kind: which shape every heap of 64 has
const STAND=COMMON+/*wgsl*/`
@group(0) @binding(5) var<storage,read> store:array<u32>;
@group(0) @binding(6) var<storage,read> kind:array<vec4f>;
@compute @workgroup_size(64) fn stand(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_index) i:u32){let k=kind[g.x];if(f32(i)>=k.y){return;}let o=(g.x*64u+i)*7u;let p=vec3f(bitcast<f32>(store[o]),bitcast<f32>(store[o+1u]),bitcast<f32>(store[o+2u]));let s=bitcast<f32>(store[o+3u]);if(s<=0.){return;}
 let d=distance(p,V.c.xyz);if(d<V.wood*.84){return;}let h=k.z*s;if(!seen(p+vec3f(0.,0.,h*.5),h*.5+k.w*s+.3)||hidden(p+vec3f(0.,0.,h),d)){return;}
 let w=store[o+4u];show(u32(k.x),p,s,vec4u(w&255u,(w>>8u)&255u,(w>>16u)&255u,128u),vec2u(store[o+5u],store[o+6u]));}`;
const SOW=(C,row,kinds)=>COMMON+/*wgsl*/`
@group(0) @binding(5) var<storage,read> tiles:array<vec4i>;
@group(0) @binding(6) var land:texture_2d<f32>;@group(0) @binding(7) var light:texture_2d<f32>;@group(0) @binding(8) var road:texture_2d<f32>;@group(0) @binding(9) var s:sampler;
${RULE(C,C.classes,row)}
// w: its share, h, r: how high and how broad it is, flat, pic: which draws, n: how many pictures there are of it (0: it keeps its shape to the end), turn: the share of those that have turned yellow
struct Kind{w:f32,s0:f32,s1:f32,h:f32,r:f32,flat_:f32,pic:f32,n:f32,turn:f32}
const KI=array<Kind,${kinds.length}>(${kinds.map(k=>`Kind(${[k.w,k.s0,k.s1,k.h,k.r,k.f,k.p,k.n,k.turn||0].map(x=>f(x)).join()})`).join()});
// what the rule needs to know of a place: how much stands there, or nothing. y: how level it is
fn place_(c:Sort,ci:i32,p:vec2f,z:f32)->vec4f{let uv=at_(p)/${f(N,1)};let L=textureSampleLevel(land,s,uv,0.);if(L.z<.97){return vec4f(0.);}let far=textureSampleLevel(road,s,uv,0.).r;let edge=clamp((far-c.f0)/(c.f1-c.f0),0.,1.);if(edge<=0.){return vec4f(0.);}
 // the lie of the land over some twenty metres: which way it faces, and whether water runs together here
 let hx=height(p+vec2f(13.,0.));let hX=height(p-vec2f(13.,0.));let hy=height(p+vec2f(0.,13.));let hY=height(p-vec2f(0.,13.));if(min(min(hx,hX),min(hy,hY))<-4000.){return vec4f(0.);}let gr=vec2f(hx-hX,hy-hY)/26.;let fold=clamp((hx+hX+hy+hY-4.*z)*.22,-.7,1.);let nz=1./sqrt(1.+dot(gr,gr));
 var o=rule_(c,ci,p,z,L.x,(L.w-.5)*2.,fold,gr,nz,min(nz,L.y+.06),edge,far);o.y=nz;return o;}
@group(0) @binding(10) var<storage,read_write> chart:array<u32>;
@compute @workgroup_size(8,8) fn draw_chart(@builtin(global_invocation_id) g:vec3u){let p=V.mid+((vec2f(g.xy)+.5)/${f(M,1)}*2.-1.)*vec2f(1.,-1.)*V.half;let z=height(p);var o=vec2f(0.);if(z>${f((C.sea??SEA)+1.2)}){for(var i=0;i<2;i++){o[i]=place_(SORTS[i],i,p,z).x;}}chart[4u+g.y*${M}u+g.x]=pack4x8unorm(vec4f(o,0.,0.));}
@compute @workgroup_size(64) fn sow(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_index) i:u32){let T=tiles[g.x];let ci=T.z;let c=SORTS[ci];let q=T.xy*8+vec2i(i32(i&7u),i32(i>>3u));let sd=ci*31+${C.seed*131};
 let p=spot_(q,sd,c.cell);let dh=distance(p,V.c.xy);if(dh>=c.reach){return;}
 let luck=wh_(q.x,q.y,sd+3);
 // ever fewer of them farther off, each at a distance of its own
 let left=left_(c,dh);if(luck>=left){return;}
 let z=height(p);if(z<${f((C.sea??SEA)+1.2)}||!seen(vec3f(p,z+6.),14.)){return;}
 let R=place_(c,ci,p,z);let much=R.x*left;let v=much-luck;if(v<=0.){return;}
 // at the end of its way a thing is small, not half see-through: before the sky that would be a sieve of dots for as long as one looks
 let grow=smoothstep(0.,.05,v)*V.grown.x;if(grow<.34){return;}let uv=at_(p)/${f(N,1)};let nz=R.y;
 // which kind: each keeps to its own part of the country
 let k0=u32(c.k0);let k1=u32(c.k1);var a=clamp((wn_(p/47.+vec2f(31.,0.))*.72+wh_(q.x,q.y,sd+4)*.28-.16)/.68,0.,.9999)*c.sum;var k=k0;for(var j=k0;j<k1;j++){k=j;if(a<KI[j].w){break;}a-=KI[j].w;}let K=KI[k];
 let deep=clamp(R.x,0.,1.);var size=grow*mix(K.s0,K.s1,.30*deep+.70*pow(wh_(q.x,q.y,sd+5),c.size))*(1.+.22*smoothstep(c.reach*.3,c.reach,dh));if(c.wood>0.){size*=mix(.64,1.24,R.z)*mix(1.22,1.,R.w);}
 let P=vec3f(p,z-c.sink*size*(1.+4.*(1.-nz)));let d=distance(P,V.c.xyz);let H=K.h*size;if(!seen(P+vec3f(0.,0.,H*.5),length(vec2f(H*.5,K.r*size))+.4)||hidden(P+vec3f(0.,0.,H),d)){return;}
 let lq=textureLoad(light,vec2i(uv*${f(N,1)}),0);let l=vec2u(pack2x16float(lq.xy),pack2x16float(lq.zw));let r1=wh_(q.x,q.y,sd+6);var tint=.97*mix(wh_(q.x,q.y,sd+7),.5*wn_(p/27.+vec2f(5.,9.))+.5*wn_(p/90.+vec2f(2.,13.)),.68);if(wh_(q.x,q.y,sd+8)<K.turn){tint=.990+.0099*r1;}
 let code=128u;let b=vec3u(u32(r1*255.),u32(tint*255.),u32(clamp(lq.w,0.,1.)*255.));
 if(K.n<.5){show(u32(K.flat_),P,size,vec4u(b,code),l);return;}
 if(d<V.wood){var c1=code;if(d>V.wood*.84){c1=136u+u32(113.*(d-V.wood*.84)/(V.wood*.16));}show(u32(K.flat_),P,size,vec4u(b,c1),l);}
 if(d>V.wood*.84){show(u32(K.pic)+u32(wh_(q.x,q.y,sd+9)*K.n),P,size,vec4u(b,code),l);}}`;
export class Yonder{
  // shape(name): the points of a shape, ten numbers each, or null. geo(name): its buffers {vb, ib, n}. wood: up to how many metres a tree is real (quality.js, woods). grass etc. on: which draws this level has
  constructor(X){Object.assign(this,X);const{D,BU,run,world,shape,geo,level}=this,C0=COUNTRY[run.name];this.on=false;this.test=X.test;
    const C=this.C={...C0,classes:SETS(run.name,level).map(c=>({...c,kinds:c.kinds.filter(k=>shape(k.flat)&&(k.pic||[]).every(q=>shape(q)))})).filter(c=>c.kinds.length)};
    // every shape is one draw. room: how many of it can be shown
    this.parts=[];const part=(name,room)=>{let p=this.parts.find(p=>p.name===name);if(!p)this.parts.push(p={name,q:geo(name),room:0,id:this.parts.length,share:.1});p.room+=room;return p.id},size=n=>{const V=shape(n);let r=0,h=0;for(let i=0;i<V.length;i+=10){r=max(r,hypot(V[i],V[i+1]));h=max(h,V[i+2])}return[h,r]};
    // the pictures of one kind lie side by side in the list, so that the card can pick one by a number
    const kinds=[];for(const c of C.classes){c.k0=kinds.length;const tree=c.cell>5&&c.kinds[0].pic;for(const k of c.kinds){const[h,r]=size(k.flat),q={...k,h,r,n:k.pic?.length||0,p:0};q.f=part(k.flat,tree?4000:c.cell<3?7000:c.kinds[0].pic?7000:2500);if(k.pic){const l=k.pic.map(n=>part(n,tree?9000:6000));q.p=l[0]}kinds.push(q)}c.k1=kinds.length}this.kinds=kinds;
    // the lists of the files: what stands in them comes after one another, each list from a full 64 on
    this.lists=world.filter(w=>w.all&&/^far_/.test(w.name)&&w.raw&&shape(w.name));let n=0;const heap=[];for(const w of this.lists){w.yard=n;const id=part(w.name,w.ni),[h,r]=size(w.name);for(let i=0;i<w.ni;i+=ROOM)heap.push(id,min(ROOM,w.ni-i),h,r);n+=ceil(w.ni/ROOM)*ROOM}this.heaps=heap.length/4;
    const buf=(size,usage)=>D.createBuffer({size:max(16,size),usage:usage|BU.COPY_DST});this.view=buf(128,BU.UNIFORM);this.store=buf(n*THING,BU.STORAGE);this.kindOf=buf(heap.length*4,BU.STORAGE);D.queue.writeBuffer(this.kindOf,0,new Float32Array(heap));
    let at=0;const P=new Uint32Array(this.parts.length*2),A=this.A=new Uint32Array(this.parts.length*5);this.parts.forEach((p,i)=>{p.at=at;P[i*2]=at;P[i*2+1]=p.room;at+=p.room;A[i*5]=p.q.n});this.shown=buf(at*THING,BU.STORAGE|BU.VERTEX|(X.test?BU.COPY_SRC:0));this.args=buf(A.byteLength,BU.STORAGE|BU.INDIRECT|BU.COPY_SRC);this.partB=buf(P.byteLength,BU.STORAGE);D.queue.writeBuffer(this.partB,0,P);
    this.made=this.make().catch(e=>{console.warn('the country is drawn the old way',e);this.on=false})}
  // steps, so that nothing of it holds up a picture: how far the road is from every place, how high the land lies in every square, and which squares there are
  *ground(){const{path,world,C}=this,far=max(...C.classes.map(c=>c.reach));let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let s=0;s<path.len;s+=10){const p=path.at(s);x0=min(x0,p.x);x1=max(x1,p.x);y0=min(y0,p.y);y1=max(y1,p.y)}
    const mx=this.mx=(x0+x1)/2,my=this.my=(y0+y1)/2,half=this.half=max(x1-x0,y1-y0)/2+far+40,cell=half*2/G,D=new Float32Array(G*G).fill(1e9),X=new Float32Array(G*G),Y=new Float32Array(G*G),px=(x)=>(x-mx+half)/cell-.5;
    const try_=(i,j,x,y)=>{if(i<0||j<0||i>=G||j>=G)return;const k=j*G+i,d=hypot((i+.5)*cell+mx-half-x,my+half-(j+.5)*cell-y);if(d<D[k]){D[k]=d;X[k]=x;Y[k]=y}};
    for(let s=0;s<path.len;s+=5){const p=path.at(s),i=round(px(p.x)),j=round((my+half-p.y)/cell-.5);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)try_(i+a,j+b,p.x,p.y)}yield;
    for(const o of[1,-1,1])for(let j=o>0?0:G-1;j>=0&&j<G;j+=o){for(let i=o>0?0:G-1;i>=0&&i<G;i+=o)for(const[a,b]of[[-o,0],[0,-o],[-o,-o],[o,-o]]){const k=(j+b)*G+i+a;if(i+a>=0&&i+a<G&&j+b>=0&&j+b<G&&D[k]<1e8)try_(i,j,X[k],Y[k])}if((j&31)===0)yield}this.roadD=D;
    // how high and how low the land is in squares of 24 metres
    const S=24,M=ceil(half*2/S),lo=new Float32Array(M*M).fill(1e9),hi=new Float32Array(M*M).fill(-1e9);let n=0;for(const{w,V}of this.land()){const I=w.cut.index;for(let t=0;t<I.length;t+=3){if((++n&4095)===0)yield;const a=I[t]*12,b=I[t+1]*12,c=I[t+2]*12,i0=max(0,floor((min(V[a],V[b],V[c])-mx+half)/S)),i1=min(M-1,floor((max(V[a],V[b],V[c])-mx+half)/S)),j0=max(0,floor((min(V[a+1],V[b+1],V[c+1])-my+half)/S)),j1=min(M-1,floor((max(V[a+1],V[b+1],V[c+1])-my+half)/S));if(i0>i1||j0>j1)continue;const z0=min(V[a+2],V[b+2],V[c+2]),z1=max(V[a+2],V[b+2],V[c+2]);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*M+i;if(z0<lo[k])lo[k]=z0;if(z1>hi[k])hi[k]=z1}}}
    // the squares of every class, eight cells wide, in blocks of eight by eight: a ball round each
    const T=[],B=[],K=[];for(const[ci,c]of C.classes.entries()){const w=c.cell*8,tall=max(...c.kinds.map(k=>this.kinds.find(q=>q.flat===k.flat).h*k.s1))*1.25,i0=ceil((mx-half)/w),i1=floor((mx+half)/w)-1,j0=ceil((my-half)/w),j1=floor((my+half)/w)-1;
      for(let bj=j0;bj<=j1;bj+=8){yield;for(let bi=i0;bi<=i1;bi+=8){const a=T.length/3;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let j=bj;j<=min(j1,bj+7);j++)for(let i=bi;i<=min(i1,bi+7);i++){const x=(i+.5)*w,y=(j+.5)*w,gi=max(0,min(G-1,round(px(x)))),gj=max(0,min(G-1,round((my+half-y)/cell-.5)));if(D[gj*G+gi]+w*.71+cell<c.from[0])continue;let l=1e9,m=-1e9;for(let e=max(0,floor((y-w/2-my+half)/S));e<=min(M-1,floor((y+w/2-my+half)/S));e++)for(let q=max(0,floor((x-w/2-mx+half)/S));q<=min(M-1,floor((x+w/2-mx+half)/S));q++){l=min(l,lo[e*M+q]);m=max(m,hi[e*M+q])}if(m<(C.sea??SEA)+1)continue;m+=tall;T.push(i,j,ci);B.push(x,y,(l+m)/2,hypot(w*.71+3,(m-l)/2));x0=min(x0,x-w/2);x1=max(x1,x+w/2);y0=min(y0,y-w/2);y1=max(y1,y+w/2);z0=min(z0,l);z1=max(z1,m)}
        const b=T.length/3;if(b>a)K.push((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,hypot(x1-x0,y1-y0,z1-z0)/2+3,a,b,c.reach+w*.71)}}}
    this.T=new Int32Array(T);this.B=new Float32Array(B);this.K=new Float32Array(K);this.H=new Int32Array(8192)}
  // the land, sheet by sheet. on the snow mountain the plain copies of what lies along the way belong to it (lod)
  land(){return this.lands||(this.lands=this.world.filter(w=>(w.name==='far'||/^lod\d+$/.test(w.name))&&w.to===undefined&&w.vb&&w.cut).map(w=>({w,V:this.points(w.name)})))}
  async make(){const{D,BU,C,run,sliced,spare_}=this,TU=GPUTextureUsage;await sliced(this.ground());await sliced(this.swept());const T=(format,n=N,u=TU.RENDER_ATTACHMENT)=>D.createTexture({size:[n,n],format,usage:u|TU.TEXTURE_BINDING|(u===TU.COPY_DST?0:0)});
    this.high=T('r32float');this.landT=T('rgba8unorm');this.light=T('rgba16float');this.depth=D.createTexture({size:[N,N],format:'depth16unorm',usage:TU.RENDER_ATTACHMENT});this.road=T('r32float',G,TU.COPY_DST);D.queue.writeTexture({texture:this.road},this.roadD,{bytesPerRow:G*4},[G,G]);
    // the distance to the road is smoothed by the sampler, and not every card does that with full numbers: half ones are enough
    {const h=new Uint16Array(G*G),fv=new Float32Array(1),iv=new Uint32Array(fv.buffer);for(let i=0;i<h.length;i++){fv[0]=min(6e4,this.roadD[i]);const e=(iv[0]>>>23)-112;h[i]=e<=0?0:e<<10|iv[0]>>>13&1023}this.road.destroy();this.road=T('r16float',G,TU.COPY_DST);D.queue.writeTexture({texture:this.road},h,{bytesPerRow:G*2},[G,G])}
    const pl=this.plan,pt=D.createTexture({size:pl?[pl.w,pl.h]:[1,1],format:'rgba8unorm',usage:TU.TEXTURE_BINDING|TU.COPY_DST});if(pl)D.queue.writeTexture({texture:pt},pl.px,{bytesPerRow:pl.w*4},[pl.w,pl.h]);
    this.u=D.createBuffer({size:32,usage:BU.UNIFORM|BU.COPY_DST});const pu=D.createBuffer({size:16,usage:BU.UNIFORM|BU.COPY_DST});D.queue.writeBuffer(pu,0,new Float32Array(pl?[pl.x,pl.y,pl.size,1]:[0,0,1,0]));
    D.pushErrorScope('validation');const m=D.createShaderModule({code:LAND(C.sat),label:'yonder land'}),at=(shaderLocation,offset,format)=>({shaderLocation,offset,format}),vb=[{arrayStride:48,attributes:[at(0,0,'float32x3'),at(1,12,'float32x3'),at(2,24,'float32x4')]},{arrayStride:8,attributes:[at(3,0,'float16x4')]},{arrayStride:8,attributes:[at(4,0,'float16x4')]}],B_=GPUShaderStage,bl=D.createBindGroupLayout({entries:[{binding:0,visibility:B_.VERTEX,buffer:{}},{binding:1,visibility:B_.FRAGMENT,sampler:{}},{binding:2,visibility:B_.FRAGMENT,texture:{viewDimension:'2d-array'}},{binding:3,visibility:B_.FRAGMENT,texture:{}},{binding:4,visibility:B_.FRAGMENT,buffer:{}}]}),layout=D.createPipelineLayout({bindGroupLayouts:[bl]}),
      pipe=(entryPoint,masks,depthCompare)=>D.createRenderPipelineAsync({layout,vertex:{module:m,entryPoint:entryPoint==='fs'?'vs':'vsT',buffers:entryPoint==='fs'?vb:[{arrayStride:48,attributes:[at(0,0,'float32x3')]}]},fragment:{module:m,entryPoint,targets:['r32float','rgba8unorm','rgba16float'].map((format,i)=>({format,writeMask:masks[i]}))},primitive:{topology:'triangle-list'},depthStencil:{format:'depth16unorm',depthCompare,depthWriteEnabled:true}});
    const comp=(code,entryPoint)=>D.createComputePipelineAsync({layout:'auto',compute:{module:D.createShaderModule({code,label:'yonder '+entryPoint}),entryPoint}});
    [this.pLand,this.pTown,this.pSow,this.pStand,this.pChart]=await Promise.all([pipe('fs',[15,15,15],'greater'),pipe('built',[0,4,0],'always'),comp(SOW(C,ROW(run.name),this.kinds),'sow'),comp(STAND,'stand'),comp(SOW(C,ROW(run.name),this.kinds),'draw_chart')]);const bad=await D.popErrorScope();if(bad)throw new Error(bad.message);
    const v=t=>t.createView();this.lg=D.createBindGroup({layout:bl,entries:[{buffer:this.u},this.sampler,this.ground_.createView({dimension:'2d-array'}),v(pt),{buffer:pu}].map((resource,binding)=>({binding,resource}))});
    const b=x=>({buffer:x}),same=[b(this.view),b(this.args),b(this.shown),v(this.high),b(this.partB)];this.standG=this.heaps?D.createBindGroup({layout:this.pStand.getBindGroupLayout(0),entries:[...same,b(this.store),b(this.kindOf)].map((resource,binding)=>({binding,resource}))}):null;this.same=same;if(this.chart&&this.chart.size>=CHART){this.chartG=D.createBindGroup({layout:this.pChart.getBindGroupLayout(0),entries:[[0,b(this.view)],[3,v(this.high)],[6,v(this.landT)],[8,v(this.road)],[9,this.sampler],[10,b(this.chart)]].map(([binding,resource])=>({binding,resource}))});}
    this.fresh=true;if(this.late)this.born=performance.now();this.on=true}
  // the empty lots between big sheds: what was seen there from a satellite and taken for bushes and trees goes, and for the rule they lie on the road, where nothing is sown
  *swept(){const w=this.world.find(w=>w.name==='town'&&w.cut);if(!w||!this.C.lots)return;const V=this.points('town'),I=w.cut.index,near=new Set(),R=8;let n=0;for(let t=0;t<I.length;t+=3){if((++n&4095)===0)yield;const a=I[t]*12,b=I[t+1]*12,c=I[t+2]*12;if(V[a+5]<.6||V[a+2]>SEA+34)continue;const x0=min(V[a],V[b],V[c]),x1=max(V[a],V[b],V[c]),y0=min(V[a+1],V[b+1],V[c+1]),y1=max(V[a+1],V[b+1],V[c+1]);if(max(x1-x0,y1-y0)<22)continue;for(let i=floor(x0/8)-R;i<=floor(x1/8)+R;i++)for(let j=floor(y0/8)-R;j<=floor(y1/8)+R;j++)near.add(i*65536+j)}
    {const e=this.half*2/G;for(let j=0;j<G;j++)for(let i=0;i<G;i++)if(near.has(floor(((i+.5)*e+this.mx-this.half)/8)*65536+floor((this.my+this.half-(j+.5)*e)/8)))this.roadD[j*G+i]=0}yield;
    for(const w of this.lists){const F=new Float32Array(w.raw.buffer,w.raw.byteOffset,w.raw.length);let gone=0;for(let i=0;i<w.ni;i++){if((i&4095)===4095)yield;const x=F[i*7],y=F[i*7+1];if(F[i*7+2]>SEA+34||!near.has(floor(x/8)*65536+floor(y/8)))continue;F[i*7+3]=0;if(w.ball)w.ball.set([0,0,-1e7,0],i*4);gone++}if(gone)this.D.queue.writeBuffer(w.inst,0,F)}}
  // the shade of every tree that is sown or stands beside the road and behind it (Grove.put, wild.js), one soft spot each. they are told as the road is laid, so some are taken up before every picture
  shades(){const l=this.wild?.grove?.told;if(!l?.length||!this.chartG)return;const S=this.S||(this.S=new Uint8Array(M*M)),k=M/(2*this.half);let lo=M,hi=-1;for(const[X,Y,r]of l.splice(-3000)){const x=(X-this.mx+this.half)*k-.5,y=(this.my+this.half-Y)*k-.5,a=floor(x),b=floor(y);if(a<0||b<0||a>M-2||b>M-2)continue;const e=min(300,480*r*r*k*k);for(const[p,q,t]of[[a,b,(1-x+a)*(1-y+b)],[a+1,b,(x-a)*(1-y+b)],[a,b+1,(1-x+a)*(y-b)],[a+1,b+1,(x-a)*(y-b)]]){const j=q*M+p;S[j]=min(255,S[j]+e*t)}lo=min(lo,b);hi=max(hi,b+1)}
    if(hi>=0)this.D.queue.writeBuffer(this.chart,16+M*M*4+lo*M,S,lo*M,(hi-lo+1)*M)}
  // the light of every point of the land by itself, so that it can go over to that of another time of day, and what most of the land has, for places that got none
  lamp(H){const n=H.length/4,l=[],F=h=>h>>10?2**((h>>10&31)-15)*(1+(h&1023)/1024):h/2**24,b=this.D.createBuffer({size:n*8,usage:this.BU.VERTEX|this.BU.COPY_DST});this.D.queue.writeBuffer(b,0,H.buffer,H.byteOffset,H.byteLength);for(let i=0;i<n;i+=ceil(n/400))l.push([0,1,2,3].map(e=>F(H[i*4+e])));l.sort((a,b)=>a[1]-b[1]);return{b,most:l[l.length*.6|0]}}
  draw_land(e,moving){const{D}=this;const lands=this.land();if(!this.l0){this.l0={};for(const{w,V}of lands)if(!this.l0[w.name]){const S=new Uint16Array(V.buffer,V.byteOffset,V.length*2),n=V.length/12,H=new Uint16Array(n*4);for(let i=0;i<n;i++)for(let c=0;c<4;c++)H[i*4+c]=S[i*24+20+c];this.l0[w.name]=this.lamp(H)}}const l0=this.l0.far;
    const to=moving?.of?.world?.far;if(to&&to!==this.of_){this.of_=to;this.l1?.b.destroy();this.l1=to.length===lands[0].V.length/3?this.lamp(to):null}const t=moving&&this.l1?moving.t*moving.t*(3-2*moving.t):0,l=l0.most.map((x,i)=>x+((this.l1||l0).most[i]-x)*t);if(!moving&&this.l1){l0.b.destroy();this.l0.far=this.l1;this.l1=null}
    D.queue.writeBuffer(this.u,0,new Float32Array([this.mx,this.my,this.half,t,...(moving?l:this.l0.far.most).slice(0,3),.6]));const k=e.beginRenderPass({colorAttachments:[[this.high,[-5000,0,0,0]],[this.landT,[0,0,0,0]],[this.light,[0,0,0,0]]].map(([t,clearValue])=>({view:t.createView(),clearValue,loadOp:'clear',storeOp:'store'})),depthStencilAttachment:{view:this.depth.createView(),depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'discard'}});k.setBindGroup(0,this.lg);
    const all=(p,l)=>{k.setPipeline(p);for(const w of l){const q=this.l0[w.name];k.setVertexBuffer(0,w.vb);if(q){k.setVertexBuffer(1,q.b);k.setVertexBuffer(2,(w.name==='far'&&this.l1||q).b)}k.setIndexBuffer(w.ib,'uint32');k.drawIndexed(w.n)}};all(this.pLand,lands.map(q=>q.w));all(this.pTown,this.world.filter(w=>w.name==='town'&&w.vb));k.end()}
  // before a picture. turning: the light is going over to another time of day, so the map of it and the lists are taken anew now and then
  run_(e,see,c,turning){const{D,T,B,K}=this,Q=D.queue;this.pic=(this.pic||0)+1;if(this.fresh||turning&&this.pic%10===0||this.was&&!turning){this.draw_land(e,turning);for(const w of this.lists)e.copyBufferToBuffer(w.inst,0,this.store,w.yard*THING,w.ni*THING);this.fresh=false;this.was=false}if(turning)this.was=true;else if(this.pic%240===0)for(const w of this.lists)e.copyBufferToBuffer(w.inst,0,this.store,w.yard*THING,w.ni*THING);
    let n=0;const P=see.P,x=c[0],y=c[1];for(let o=0;o<K.length;o+=7){const r=K[o+3],p=K[o]-x,q=K[o+1]-y,f_=K[o+6];if(p*p+q*q>=(r+f_)*(r+f_)||!see.ball(K[o],K[o+1],K[o+2],r))continue;const e_=K[o+5];if((n+64)*4>this.H.length){const H=new Int32Array(this.H.length*2);H.set(this.H);this.H=H}const H=this.H;for(let i=K[o+4],j=i*4;i<e_;i++,j+=4){const u=B[j]-x,v=B[j+1]-y;if(u*u+v*v>=f_*f_||!see.ball(B[j],B[j+1],B[j+2],B[j+3]))continue;H[n*4]=T[i*3];H[n*4+1]=T[i*3+1];H[n*4+2]=T[i*3+2];n++}}this.tiles=n;
    const size=max(16,this.H.length*4);if(!this.tileB||this.tileB.size<size){this.tileB?.destroy();this.tileB=D.createBuffer({size,usage:this.BU.STORAGE|this.BU.COPY_DST});const v=t=>t.createView();this.sowG=D.createBindGroup({layout:this.pSow.getBindGroupLayout(0),entries:[...this.same,{buffer:this.tileB},v(this.landT),v(this.light),v(this.road),this.sampler].map((resource,binding)=>({binding,resource}))})}
    if(n)Q.writeBuffer(this.tileB,0,this.H,0,n*4);const V=this.V||(this.V=new Float32Array(32));V.set(P);V.set(c,20);V[24]=this.mx;V[25]=this.my;V[26]=this.half;V[27]=this.wood;V[28]=this.born?min(1,(performance.now()-this.born)/1200):1;Q.writeBuffer(this.view,0,V);Q.writeBuffer(this.args,0,this.A);
    const k=e.beginComputePass();if(this.heaps){k.setPipeline(this.pStand);k.setBindGroup(0,this.standG);k.dispatchWorkgroups(this.heaps)}if(this.chartG&&!this.charted){this.charted=true;Q.writeBuffer(this.chart,0,new Float32Array([this.mx,this.my,this.half,1]));k.setPipeline(this.pChart);k.setBindGroup(0,this.chartG);k.dispatchWorkgroups(M/8,M/8)}if(n){k.setPipeline(this.pSow);k.setBindGroup(0,this.sowG);k.dispatchWorkgroups(min(65535,n))}k.end();if(this.test)this.count(e);this.shades()}
  // what the drawing part of main.js is given: one entry for each way of drawing, that draws all its shapes
  entries(batch,kept){const of={};for(const p of this.parts){const fs=/^far_/.test(p.name)?'fsFarT':/^(tree|shrub|fir)/.test(p.name)?'fsTree':/^g[A-E]/.test(p.name)?'fsLeaf':'fsRock';(of[fs]=of[fs]||[]).push(p)}
    return Object.entries(of).map(([fs,l])=>({name:'yonder_'+fs.slice(2),fs,leaf:fs==='fsTree',inst:this.shown,shadow:false,near:false,far:3000,back:0,yonder:k=>{if(!this.on)return;for(const p of l){const d=[p.q,this.shown,p.room*p.share,p.at,{b:this.args,i:p.id}];batch(k,...d);kept()?.push(d)}}}))}
  // test pictures only: how many of each were shown. short: a draw that had no room for all
  count(e){let b=this.back;if(b?.busy)return;if(b?.full){b.busy=true;b.b.mapAsync(1).then(()=>{const a=new Uint32Array(b.b.getMappedRange());this.counted={tiles:this.tiles,short:[],things:0,by:{}};this.parts.forEach((p,i)=>{const n=a[i*5+1];p.share=min(n,p.room)/p.room;this.counted.things+=n;this.counted.by[p.name]=n;if(n>=p.room)this.counted.short.push(p.name+' '+n)});b.b.unmap();b.busy=b.full=false}).catch(()=>{});return}
    if(!b)b=this.back={b:this.D.createBuffer({size:this.args.size,usage:this.BU.MAP_READ|this.BU.COPY_DST})};e.copyBufferToBuffer(this.args,0,b.b,0,this.args.size);b.full=true}
}
