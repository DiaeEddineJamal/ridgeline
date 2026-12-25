// How the five real roads are finished: a sun as strong as it was meant to be, film, air, sky, clouds that lie in the land, and the shade of the clouds. Every step is a function (label, text, numbers) => text that changes the shaders of a road and can be switched off alone
//   lit(road, W, time, load, level)   main.js, once the light of a road is there, and shift.js for the light that is to come: makes W.sunE stronger, puts the clear sky of air.dat in the place of W.sky, and says how exposure has to follow
//   finish(label, text, numbers)      goes into RUN.shaders of a road, after air() or pictures() and before timed() (main.js, mod): all marks times.js looks for stay where they are
//   over(road, paint)                 the two together, for a road's file.   picture(): the file of the sky
//   numbers(road)                     what holds for that road on the level that was told to lit()
// Files of a road, by day and in the morning, each in the folder of its time: air.dat, the clear sky, and clouds.jpg, which says of the clouds only how much they hide (red), how much sun reaches them (green) and how high in them one looks (blue). build: skybake.mjs. evening and night keep their scanned skies (sky.jpg): an amber evening is worth more than new clouds. which of the two the picture holds the shader sees from F.wx[3].y, which goes over by itself when the time of day changes during a ride (shift.js)
import {misted,dusty} from './mist.js';
import {crag} from './cliffs.js';
const f=(v,n=4)=>Number(v).toFixed(n),v3=(a,n=4)=>`vec3f(${a.map(x=>f(x,n)).join()})`,e3=v=>v.toExponential(3);
const swapper=(what,label,s)=>[(a,b,n=1)=>{const k=s.split(a).length-1;if(k!==n)throw new Error(`finish (${what}, ${label}): ${k} times in the shaders, wanted ${n}: `+a.slice(0,90));s=s.split(a).join(b)},()=>s];
const mean=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722,merge=(a,b)=>{const o={...a};for(const k in b||{})o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?merge(a?.[k]||{},b[k]):b[k];return o};
// ---------- 1. FILM. the curve and the local lift are after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (src/engine/film.ts, develop)
export const FILM=/*wgsl*/`
const LU=vec3f(.2126,.7152,.0722);
fn mn3(c:vec3f)->f32{return min(c.r,min(c.g,c.b));}
fn mx3(c:vec3f)->f32{return max(c.r,max(c.g,c.b));}
fn oe3(c:vec3f)->vec3f{return select(1.055*pow(c,vec3f(1./2.4))-.055,c*12.92,c<vec3f(.0031308));}
fn film(l0:vec3f,cold:f32)->vec3f{
 var x=clamp(l0,vec3f(1e-5),vec3f(8.));
 let gy=dot(x,LU);let wm=(x.r-x.b)/mx3(x);let st=wm-.25*smoothstep(.25,.70,gy);
 let rich=mix(.81,mix(mix(.74,1.03,smoothstep(.35,.60,st)),.68,smoothstep(.45,.95,st)),smoothstep(-.02,.12,wm));
 x=pow(x/gy,vec3f(rich))*gy;
 let w2=max(x.r-x.b,1e-5);let ln=(x.g-x.b)/w2;x.g-=w2*max(ln-.43,0.)*.16*(1.-smoothstep(1.,1.5,ln));
 let q=x/.12;var d=pow(x,vec3f(2.63))/(pow(x,vec3f(2.54321))*1.197272+.1018532)+x*.344/(q*q+1.);
 let lo_=mn3(x);let hi_=mx3(x);let tint=(x-lo_)/max(hi_-lo_,1e-5);
 d=mix(d,mix(vec3f(mn3(d)),vec3f(mx3(d)),tint),clamp((x.r-x.b)/hi_*3.,0.,1.));
 let y=dot(d,LU);var s=oe3(clamp(mix(vec3f(y),d,mix(1.03,1.02,smoothstep(0.,.16,y))),vec3f(0.),vec3f(1.)));
 let ch=max(s.b-s.r,0.);let le=(s.g-s.r)/max(ch,1e-3);let sn=smoothstep(.25,.45,le);let kp=ch*mix(1.,.69,sn*cold)/(ch*cold*mix(1.75,2.,sn)+1.);let gr=kp*mix(.55,clamp(le,.34,1.),.55);let rd=dot(s,LU)-gr*.7152-kp*.0722;
 s=mix(s,vec3f(rd,rd+gr,rd+kp),smoothstep(0.,.03,ch)*(1.-smoothstep(.9,1.15,le))*smoothstep(0.,.1,cold));
 let sp=mx3(s)-mn3(s);s.g+=max(mix(s.b,s.r,.45)-s.g,0.)*(1.-smoothstep(.06,.20,sp))*.85;
 s=sqrt(s*s+vec3f(.001849,.002025,.002401)*(1.-s));
 s.b-=max(s.b-mix(s.g,s.r,.12),0.)*smoothstep(-.06,.05,s.r-s.b);
 return s*mix(vec3f(1.),vec3f(1.,.998,.995),smoothstep(.62,.88,s.g));}
`;
// ev: how bright. sun, shade: white balance of what is near, in sun and in shade (read from the light round about, never from the paint of a dot). land: of land far off, sky: of the open sky. lift, least, most: how far shade is lifted and sky held back by what lies round it. piv: the brightness that is left alone. open: how far deep shade is opened up, dot by dot, before the film. vig: darker corners. night, evening: how much brighter or darker then. dusk: how much more colour the blue of sky and distance gets in the evening, and everything by night, for this film takes violet for grey, and moonlight has to stay blue. looks: how many looks tell what lies round a dot
const RING=['vec3f(0.,0.,1.)','vec3f(-.253,.232,.879)','vec3f(.042,-.483,.772)','vec3f(.361,.471,.678)','vec3f(-.676,-.119,.596)','vec3f(.647,-.411,.524)','vec3f(-.218,.811,.460)','vec3f(-.418,-.805,.404)','vec3f(.892,.383,.355)'],SUMS=[1,0,0,0,3.925,0,0,0,5.668];
export const film=(label,s,{ev=1,sun=[1,1,1],shade=[1,1,1],land=[1,1,1],sky=[1,1,1],lift=.42,least=.71,most=1.75,piv=.66,open=0,vig=.24,night=1.25,evening=.84,dusk=.9,looks=9}={})=>{if(label!=='post')return s;
  const a=s.indexOf(' let wd=textureSampleLevel(lo,s,uv,0.).rgb;let la='),b=s.indexOf(' let nz=wn(o.p.xy,F.t.w)');if(a<0||b<a)throw new Error('finish: no film in the shaders');
  s=s.slice(0,a)+` let n_=smoothstep(.15,1.,F.wx[3].y);let wd=around_(uv,as_);let zc_=zl(vec2i(uv*F.res.xy));let sk=smoothstep(2000.,9000.,zc_);
 // what is near has one white in the sun and one in the shade, what is far a third. a twig that streaks across the sea is mostly sea (the picture's fourth value past 1), whatever its depth says
 let hue=(wd.b-wd.r)/max(max(wd.b,wd.r),1e-5);let near_=smoothstep(460.,70.,zc_)*(1.-select(0.,clamp(textureSampleLevel(a,s,uv,0.).a*1.5-1.5,0.,1.),F.rush.x>1.1));
 let bal=mix(mix(mix(${v3(land)},${v3(sky)},smoothstep(9000.,30000.,zc_)),mix(${v3(sun)},${v3(shade)},smoothstep(-.45,.05,hue)),near_),vec3f(1.),n_);
 let gain=${f(ev,3)}*mix(mix(1.,${f(evening,3)},smoothstep(.01,.11,F.wx[3].y)),${f(night,3)},n_)*F.cam.w*o.sn.w;let la=max(lum(wd)*.313*gain,.01);
 c*=bal*gain*mix(1.,.84,o.sn.z)*clamp(pow(la/${f(piv,3)},-${f(lift,3)}*mix(1.,.85,o.sn.z)),${f(least,3)},mix(${f(most,3)},1.3,n_))*(1.-${f(vig,3)}*(r2/(as_*as_*.25+.25)));
${open>0?` // what is still in deep shade is opened a little more, and its loud red earth goes toward grey as eyes see it there. what is black by itself stays black
 {let l_=lum(c);let k_=1.-smoothstep(.0,.22,l_);c=mix(c,vec3f(l_)*vec3f(.97,1.,1.05),.14*k_*(1.-n_))*(1.+${f(open,3)}*k_*smoothstep(.0,.012,l_)*(1.-n_));}
`:''} {let o_=smoothstep(.01,.11,F.wx[3].y);if(o_>0.){let l_=lum(c);c=max(mix(vec3f(l_),c,1.+${f(dusk,3)}*o_*mix(smoothstep(-.05,.25,(c.b-c.r)/max(max(c.b,c.r),1e-5))*(1.-near_),1.,n_)),vec3f(0.))*mix(vec3f(1.),vec3f(.84,.97,1.30),n_);}}
 let cl=c;
 let pr=film(c,mix(1.,.2,smoothstep(6.,185.,zc_)));var g=pow((pr+.055)/1.055,vec3f(2.4));let y=lum(g);
`+s.slice(b)+FILM+(looks===1?`
fn around_(uv:vec2f,as_:f32)->vec3f{return textureSampleLevel(lo,s,uv,0.).rgb;}`:`
// the light round about a dot, from some looks at the glow, a tenth of the picture across: from one look alone every trunk before the sky would wear a pale rim
fn around_(uv:vec2f,as_:f32)->vec3f{var o=vec3f(0.);const Q=array<vec3f,${looks}>(${RING.slice(0,looks).join()});for(var i=0;i<${looks};i++){o+=textureSampleLevel(lo,s,uv+Q[i].xy*vec2f(.088,.088*as_),0.).rgb*Q[i].z;}return o/${f(SUMS[looks-1],3)};}`);
  const[swap,out]=swapper('film',label,s);swap('g+=nz*.013*(1.-.6*y)*sqrt(y+.02);','g+=nz*.008*(1.-.6*y)*sqrt(y+.02);');return out()};
// ---------- 2. AIR. after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (src/world/env.ts, aerialFrom): haze that thins out going up, summed exactly along the line of sight, and the colour of the sky itself for what it adds
// floor: height where it is thickest. H: over how many metres of height it thins to a third. mist: how much of it a metre at the floor. fine: what clean air takes away, a metre, red green blue. glow: how much of the sun it throws about, warm: of what colour. tint: colour of the haze. low, up: how high above the horizon the sky is taken, far off and near by. sea: how much of it hangs before the open sea. near: the sunlit haze of the first metres (fsV)
const SHINE=(glow,warm)=>`F.sunE.rgb*${v3(warm)}*(.42*exp(-an/4.)+.20*exp(-an/11.)+.035*exp(-an/34.))*${f(glow,3)}*(1.-.9*F.wx[1].x)*(1.-.94*smoothstep(.15,1.,F.wx[3].y))`;
export const haze=(label,s,{floor=0,H=900,mist=6e-5,fine=[6e-6,14e-6,26e-6],glow=.6,warm=[1,1,1],tint=[1,1,1],low=.012,up=.068,sea=1,near=1,both=false}={})=>{
  // the lowest degree of the sky, and with it the far sea, stayed as bright by night as by day: times.js darkens sky(), but not what is asked for in this way
  if(s.includes('fn skyRim(d:vec3f)')){const[swap,out]=swapper('air',label,s);swap('fn skyRim(d:vec3f)->vec3f{return sky(normalize(vec3f(d.xy,.022)));}','fn skyRim(d:vec3f)->vec3f{let c=sky(normalize(vec3f(d.xy,.022)));return mix(c,dot(c,vec3f(.2126,.7152,.0722))*vec3f(.092,.125,.235)*(1.+3.2*F.wx[1].x),smoothstep(.15,1.,F.wx[3].y));}');s=out()}
  if(s.includes('fn fog(c:vec3f,P:vec3f)->vec3f{')){const a=s.indexOf('let low=mix(1.,1.9,'),b=s.indexOf('let k=1.-exp(-e',a),c=s.indexOf('var hz=sky(',b),d=s.indexOf('return mix(c,',c),e=s.indexOf('}',d);if(a<0||b<0||c<0||d<0)throw new Error('finish: no fog in the shaders');
    const k=s.slice(b,s.indexOf(';',b)+1),[swap,out]=swapper('air',label,s);
    swap(s.slice(a,e),`let h0=max((F.cam.z-(${f(floor,1)}))/${f(H,1)},-.4);let dh0=(P.z-F.cam.z)/${f(H,1)};let dh=select(dh0,.002,abs(dh0)<.002);let e=(vec3f(${e3(mist)}*exp(-h0)*(1.-exp(-dh))/dh)+vec3f(${fine.map(e3).join()}))*d${sea===1?'':`*mix(${f(sea,3)},1.,smoothstep(-149.,-125.,P.z))`};${k}
 var hz=sky(normalize(vec3f(dir.xy,max(dir.z,${f(low)}+${f(up)}*exp(-d/10500.)))));
 // round the sun it shines, the more the nearer: a white heart, a warm hand's breadth, a breath of light over half the sky
 let an=acos(clamp(dot(dir,F.sun.xyz),-1.,1.))*57.2958;hz=hz*${v3(tint)}+${SHINE(glow,warm)}${both?'*(1.-.7*smoothstep(.01,.11,F.wx[3].y))':''};return mix(c,hz,k);`);s=out()}
  if(label==='dust'&&near!==1){const[swap,out]=swapper('air',label,s);swap('return AIRY*(6.6e-4+',`return AIRY*(${e3(6.6e-4*near)}+`);s=out()}
  return s};
// ---------- 3. SKY, lit by whatever sun stands there. after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (pipeline/sky/bake.py, src/world/highcloud.ts). glow, warm: the shine round the sun. dim: metres at which clouds go over into the air, as thickness a metre. speed: how fast they go, bright: how bright they are
export const sky=(label,s,{glow=.6,warm=[1,1,1],dim=5e-5,speed=1,bright=1}={})=>{
  if(s.includes('fn drifted(d:vec3f)')){const[swap,out]=swapper('sky',label,s);swap('let k=.15*sin(F.t.x*.0045);',`let k=${f(.6*speed,3)}*sin(F.t.x*.0094);`);s=out()+`
// 1 where the sky is a scan, evening and night
fn old_()->f32{return smoothstep(.01,.11,F.wx[3].y);}
fn cloudUV(d:vec3f)->vec2f{let h=.5/f32(textureDimensions(tSkyD).y);return vec2f(sph(d).x,clamp(1.-sqrt(asin(clamp(d.z,0.,1.))/(PI*.5)),h,1.-h));}
// the clouds before the clear sky c in direction d, from the picture's size l
fn cloudy(c:vec3f,d:vec3f,l:f32)->vec3f{if(d.z<=0.){return c;}let t=textureSampleLevel(tSkyD,sW,cloudUV(drifted(d)),l).rgb;if(t.r<.006){return c;}let q=t.g*t.g;let mu=clamp(dot(d,F.sun.xyz),0.,1.);let lobe=.185*pow(mu,9.)+.92*pow(mu,90.)+.092;let n_=smoothstep(.15,1.,F.wx[3].y);
 let k=(F.sunE.rgb*(q*lobe+.052*pow(q,.45)+.018*pow(q,.14))*mix(1.,.35,n_)+env(vec3f(0.,0.,1.),0)*PI*mix(.105,.42,t.b)*mix(1.,.10,n_))*${f(bright,3)};let far=1500./max(d.z,.012);let T=exp(-far*vec3f(${e3(dim*.86)},${e3(dim)},${e3(dim*1.16)}));return mix(c,mix(c,k,T),t.r*(1.-.9*F.wx[1].x));}
fn shine(d:vec3f)->vec3f{let an=acos(clamp(dot(d,F.sun.xyz),-1.,1.))*57.2958;return ${SHINE(glow,warm)};}`}
  // the visor of the helmet, and what the wet sea and glass mirror from env
  if(s.includes('mix(e,s*exp2((t-.5)*3.),')){const[swap,out]=swapper('sky',label,s);swap('mix(e,s*exp2((t-.5)*3.),','mix(e,mix(mix(s,vec3f(lum3_(s)*2.4),t.r*.7),s*exp2((t-.5)*3.),old_()),');s=out()+'\nfn lum3_(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}'}
  if(label==='world'){const a=s.indexOf('c*=exp2((textureSampleLevel(tSkyD'),b=s.indexOf('if(F.wx[1].x>.01){',a);if(a<0||b<0)throw new Error('finish: no sky in the shaders');const scan=s.slice(a,s.indexOf('*3.);',a)+5);s=s.slice(0,a)+`let c0_=c;let o_=old_();if(o_<1.){c=cloudy(c0_,d,0.)+shine(d);}if(o_>0.){let c1_=c;c=c0_;${scan}c=mix(c1_,c,o_);}`+s.slice(b);
    const[swap,out]=swapper('sky',label,s);/* the sea mirrors the same clouds. written as a power of two, because times.js looks for these words */swap('return sky(R0)*exp2((t-.5)*3.);','return sky(R0)*exp2(mix(log2(max(cloudy(sky(R0),R0,2.)/max(sky(R0),vec3f(1e-4)),vec3f(1e-3))),(t-.5)*3.,old_()));');s=out();
    // mountains that were drawn into the sky let the clouds shine through: where the land itself reaches to the horizon they go
    s=s.replace(/\{let e_=el\*57\.2958;if\(e_<[\d.]+\)\{let z_=atan2\(d\.x,d\.y\);let hz=c;let land_=/,m=>m.replace(/if\(e_<[\d.]+\)/,'if(e_<-1.)'))}
  return s};
// ---------- 4. SHADE OF THESE CLOUDS, drifting over the land. one look at their picture where the line from P to the sun goes through them. high: how high they hang, deep: how much of the sun they take. only with the step sky
export const shade=(label,s,{high=1500,deep=.5,soft=4.5}={})=>{if(!s.includes('fn shadowW('))return s;const[swap,out]=swapper('cloud shade',label,s);
  swap('let s=shadowF(P,N,j,n,far,edgeF(P,N,j));if(s<.004){return s;}return s*','let s=shadowF(P,N,j,n,far,edgeF(P,N,j));if(s<.004){return s;}return s*cloudS(P)*');if(label==='world')swap(' let sh=o.l.w*smoothstep(-.02,.06,dot(G,L));let am=',' let sh=o.l.w*smoothstep(-.02,.06,dot(G,L))*cloudS(o.w);let am=');
  return out()+`\nfn cloudS(P:vec3f)->f32{let q=(P.xy+F.sun.xy/max(F.sun.z,.12)*${f(high,1)})/${f(high,1)};let r=textureSampleLevel(tSkyD,sW,cloudUV(drifted(normalize(vec3f(q*.42,1.)))),${f(soft,1)}).r;return 1.-${f(deep,3)}*smoothstep(.06,.75,r)*(1.-F.wx[1].x)*(1.-old_());}`};
// ---------- 5. CLOUDS LYING IN THE LAND, the small way: banks on the sea, mist in the valleys, dust over a dry floor. for as long as peak-clouds.js is not on the roads. the shape is after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (src/world/clouds.ts): a flat foot, a top that swells where a slow noise is high, holes, and billows that eat into its rim
// worked out where the haze is laid over the picture (fsU), once for every dot, so it costs the same whatever stands behind it. foot, top: heights. cover 0..1. from, to: metres off: near by there is never any, so nobody rides blind. size: how large the billows are. lit: how much of the sun it throws back. thick: a metre
export const lowcloud=(label,s,{foot=0,top=100,cover=.6,from=500,to=16000,size=1,lit=1,thick=.012,tint=[1,1,1],drift=3,steps=10}={})=>{if(label!=='dust')return s;const[swap,out]=swapper('low clouds',label,s),hi=top-foot;
  swap('let l=length(d0);return vec4f(c/w,seen_(d0.z/l,reach_(d0.z/l,z,z*l)));}','let l=length(d0);let sv_=seen_(d0.z/l,reach_(d0.z/l,z,z*l));let m_=sea_(d0/l,z*l,noiseT(o.p.xy));return vec4f(c/w+m_.rgb*sv_,sv_*(1.-m_.a));}');
  return out()+`
fn n3_(p:vec3f)->f32{let k=floor(p.z);let f=fract(p.z);return mix(vn2(p.xy+k*vec2f(37.1,17.3)),vn2(p.xy+(k+1.)*vec2f(37.1,17.3)),f*f*(3.-2.*f));}
fn wind_()->vec2f{let w=F.wx[0].xy;let l=length(w);return select(vec2f(.80,.60),w/max(l,1e-4),l>.01);}
// how thick it is at P: x, and how far below its top: y. gap: metres to the next step. what is smaller than that is left out, or it would only be sand in the picture
fn lies_(P:vec3f,near:f32,gap:f32)->vec2f{let w=wind_()*F.t.x*${f(drift,2)};let q=P.xy-w;let slow=vn2(q*${f(1/2300/size,6)}+vec2f(.31,.07));let mid=mix(.5,vn2(q*${f(1/690/size,6)}+vec2f(3.17,.53)),smoothstep(${f(1700*size,1)},${f(420*size,1)},gap));let bl=smoothstep(.40,.62,slow);
 let zt=${f(top+hi*.55*-.5,1)}+${f(hi*.55,1)}*slow+(mid-.5)*mix(${f(hi*.18,1)},${f(hi*.95,1)},bl);let h=(P.z-(${f(foot,1)}))/max(zt-(${f(foot,1)}),1.);if(h>1.02||h<-.25){return vec2f(0.,0.);}
 let m1=smoothstep(${f(760*size,1)},${f(190*size,1)},gap);let mass=n3_(vec3f(q,P.z*2.6)*${f(1/310/size,6)});var d=smoothstep(-.25,.10,h)*smoothstep(1.02,mix(.86,.50,bl),h)*1.39+(mass-.5)*mix(.7,2.6,bl)*m1+(vn2(q*${f(1/1150/size,6)}+9.)-.5)*mix(1.,2.4,bl)-${f(2.15-1.75*cover,3)};if(d<-.5){return vec2f(0.,h);}
 let m2=near*smoothstep(${f(230*size,1)},${f(60*size,1)},gap);let rim=1.-clamp(abs(d)*1.6,0.,1.);if(m2>.01&&rim>0.){d+=((n3_(vec3f(q+w*.4,P.z*2.2)*${f(1/92/size,6)})-.5)*1.7+(n3_(vec3f(q+w*.7,P.z*2.)*${f(1/33/size,6)})-.5)*.9*near)*rim*m2;}return vec2f(clamp(d*2.2,0.,1.),h);}
fn sea_(dir:vec3f,far:f32,j:f32)->vec4f{let zc=F.cam.z;let over=smoothstep(${f(foot+hi*.4,1)},${f(top+hi*.5,1)},zc);if(over<=0.||F.wx[3].y>.6){return vec4f(0.);}let dz=select(dir.z,-1e-4,abs(dir.z)<1e-4);let ta=(${f(top+hi*.80,1)}-zc)/dz;let tb=(${f(foot-hi*.2,1)}-zc)/dz;let t0=max(max(min(ta,tb),0.),${f(from,1)});let t1=min(min(max(ta,tb),far),${f(to,1)});if(t1<=t0){return vec4f(0.);}
 let mu=dot(dir,F.sun.xyz);let E=warm();let up=env(vec3f(0.,0.,1.),0);let rim_=env(normalize(vec3f(dir.xy,.10)),1);
 let ph=.185*pow(max(mu,0.),7.)+.75*pow(max(mu,0.),60.)+.115;var L=vec3f(0.);var T=1.;var seen=0.;var wt=0.;let span=min(t1-t0,t0*.7+1500.);const N=${steps};
 for(var i=0;i<N;i++){let u=(f32(i)+j)/f32(N);let t=t0+span*u*(.35+.65*u);let dt=span*(.35+1.3*u)/f32(N);let P=F.cam.xyz+dir*t;let near=smoothstep(5200.,900.,t);let d=lies_(P,near,dt);if(d.x<.004){continue;}let s1=lies_(P+F.sun.xyz*${f(70*size,1)},0.,${f(200*size,1)}).x;let s2=lies_(P+F.sun.xyz*${f(290*size,1)},0.,${f(500*size,1)}).x;let od=(d.x*.6+s1*1.9+s2*3.9+1.2*(1.-clamp(d.y,0.,1.)))*${f(Math.max(thick,.008)*80,3)};let sun=exp(-od)*ph+exp(-od*.35)*.060+exp(-od*.10)*.026;
  let c=E*sun*${f(lit,3)}*${v3(tint,3)}+mix(up*.34,up*.62+rim_*.20,clamp(d.y,0.,1.));let a=1.-exp(-d.x*${f(thick,4)}*dt);L+=c*T*a;seen+=t*T*a;wt+=T*a;T*=1.-a;if(T<.03){break;}}
 if(wt<.002){return vec4f(0.);}let far_=smoothstep(${f(to,1)},${f(to*.55,1)},seen/wt)*smoothstep(${f(from,1)},${f(from*1.9,1)},seen/wt);let k=over*far_;return vec4f(fog(L/wt,F.cam.xyz+dir*(seen/wt))*(1.-T)*k,(1.-T)*k);}`};
// ---------- 6. RELIEF of the far land: a point of its mesh stands every 30 to 200 m, two pictures say what lies between them (build: relief.mjs). red, green: slope to the east and to the north, blue: how far a place stands out or lies in. from 150 m on, fully from 520 m. mid: where their middle lies, wide: metres of the near one and of the far one, at: the layer of tGN the near one lies in, the far one behind it (RUN.RELIEF:['rel_0.jpg','rel_1.jpg'], see PLAN.md)
export const relief=(label,s,{mid=[1500,1500],wide=[8192,24576],at=12,deep=1}={})=>{if(label!=='world')return s;const[swap,out]=swapper('relief',label,s),m='N=normalize(N-cd.yzw*(2.3*veg+.22+1.7*rock)*.256';
  swap(m,' {let rl_=relief_(P.xy,px);let rk_=smoothstep(150.,520.,d)*rl_.w*select(1.,0.,stk);N=normalize(mix(N,normalize(vec3f(-rl_.xy,1.)),rk_));alb*=mix(1.,mix(.66,1.24,rl_.z),rk_);}'+m);
  return out()+`\nfn relief_(p:vec2f,px:f32)->vec4f{let q=p-vec2f(${mid.map(x=>f(x,1)).join()});let n=f32(textureDimensions(tGN).x);let a=q/${f(wide[0],1)}+.5;let b=q/${f(wide[1],1)}+.5;let e=max(abs(a.x-.5),abs(a.y-.5));let g=max(abs(b.x-.5),abs(b.y-.5));if(g>.499){return vec4f(0.);}var t=vec3f(.5);if(e<.495){t=textureSampleLevel(tGN,sL,a,${at},max(log2(px*n/${f(wide[0],1)}),0.)).rgb;}if(e>.44){t=mix(t,textureSampleLevel(tGN,sL,b,${at+1},max(log2(px*n/${f(wide[1],1)}),0.)).rgb,smoothstep(.44,.49,e));}return vec4f((t.xy-.5)*4.*${f(deep,2)},clamp(t.z,0.,1.),smoothstep(.498,.46,g));}`};
// ---------- the numbers
// light. r: how many times the light of the sky the sun gives level ground, by day, morning, evening. calm: near the ground a low sun is red, and eyes take some of that away: each channel goes toward the common brightness by this power. what: the sky's own light on level ground, over pi (the baked light of coast and canyon by day comes from an older builder, .23)
// why at all: build/sky.mjs works Es out as light over pi, but sunE as light, and sets sunE * height = Es * outweigh. so the sun gives level ground 0.3 to 0.4 times what the sky gives, where 1.05 to 1.25 was wanted (Thin Air: 5): an overcast day. coast and canyon by day have 1.1
// film, haze, sky, shade, low: see above. steps: which of them are on, by level
const SEA_={foot:-149,top:-68,cover:.45,from:2600,to:26000,size:2.4,lit:.42,thick:.0035},ATLANTIC={light:{r:[1.7,1.5,.60],calm:.42},film:{ev:.61,shade:[.96,1,1.07],sky2:[.96,1,1.04],land2:[.96,1,1.04],land:[.92,.99,1.10],sky:[.76,.93,1.28],lift:.52,most:2.5,open:.45,sun:[.975,1,1.04]},haze:{floor:-150,H:260,mist:1.5e-4,glow:.5,tint:[.96,.99,1.03],sea:.5,near:.7},sky:{glow:.5},shade:{high:1300,deep:.45},low:SEA_};
export const ROADS={
 khenifra:{light:{r:[1.6,1.5,.65],calm:.40},film:{ev:.66,shade:[.95,1,1.08],sky2:[.96,1,1.04],land2:[.95,1,1.05],land:[.92,.99,1.10],sky:[.76,.93,1.28],lift:.52,most:2.5,open:.50,sun:[.955,1,1.06]},haze:{floor:1000,H:420,mist:9e-5,glow:.5,tint:[.90,.97,1.06],near:.7},sky:{glow:.5},shade:{high:1750,deep:.5},low:{foot:1030,top:1150,cover:.60,from:600,to:15000,lit:.55}},
 canyon:{light:{r:[1.4,1.5,.60],calm:.45,what:[.23]},film:{ev:.76,shade:[.95,1,1.08],sky2:[.96,1,1.04],land2:[.97,1,1.03],land:[.95,1,1.08],sky:[.80,.95,1.24],lift:.56,most:2.95,open:.55},haze:{floor:60,H:420,mist:1.3e-4,glow:.5,warm:[1.06,.96,.80],tint:[1.05,.98,.92],near:.55},sky:{glow:.5,warm:[1.06,.96,.80]},shade:{high:1900,deep:.45},low:{foot:60,top:320,cover:.50,from:1500,to:18000,size:1.7,lit:.50,thick:.006,tint:[1.04,.95,.84]}},
 agadir:ATLANTIC,taghazout:merge(ATLANTIC,{sky:{glow:.5}}),
 coast:{light:{r:[1.35,1.5,.60],calm:.42,what:[.23]},film:{ev:.76,shade:[.95,1,1.08],sky2:[.96,1,1.04],land2:[.96,1,1.04],land:[.93,.99,1.10],sky:[.80,.95,1.26],lift:.56,most:2.95,open:.55},haze:{floor:-150,H:330,mist:1.1e-4,glow:.5,warm:[1.03,.98,.88],tint:[1.02,1,.97],sea:.45,near:.55},sky:{glow:.5,warm:[1.03,.98,.88]},shade:{high:1500,deep:.45},low:{...SEA_,top:-62,cover:.47}}};
// low and phones: the same light, film and air (they cost nothing more than what they take the place of), and one look instead of nine at what lies round a dot. medium: with the shade of the clouds. high and ultra: with the clouds that lie in the land
export const LEVELS={lean:{steps:['light','film','haze','sky'],film:{looks:1}},low:{steps:['light','film','haze','sky'],film:{looks:1}},medium:{steps:['light','film','haze','sky','shade'],film:{looks:5}},high:{steps:['light','film','haze','sky','shade','low'],low:{steps:9}},ultra:{steps:['light','film','haze','sky','shade','low'],low:{steps:13}}};
// said by lit(), before any shader is made. sky: whether the files of the new sky were found
const now={level:'high',sky:false,steps:null};
// where the pictures of the relief lie: north and east of the start as the road counts, and behind which other pictures. switched on with ?finish=...,relief, or in LEVELS once the road has them
const REL={khenifra:[[1100,1900],24576,12],agadir:[[1400,1400],32768,12],taghazout:[[1000,800],32768,12],canyon:[[1200,-600],40960,9],coast:[[0,-800],40960,9]};
export const numbers=(road,o={})=>{const L=merge(LEVELS[o.level||now.level]||LEVELS.high,o),n=merge(ROADS[road],L),[mid,far,at]=REL[road];n.relief={mid,wide:[8192,far],at};n.steps=(now.steps||L.steps).filter(k=>o.sky??now.sky?true:k!=='sky'&&k!=='shade');
  n.road=road;n.lv=o.level||now.level;   // for the rock (cliffs.js)
  if(n.steps.includes('sky')){n.haze={...n.haze,both:true};n.film={...n.film,land:n.film.land2,sky:n.film.sky2}}else n.haze={...n.haze,glow:n.haze.glow*.3};// a scanned sky has its own light round the sun, and no more of it may come from the haze before the land than there is behind it
  n.steps=misted(road,n.steps,o.level||now.level);   // the big low clouds take the place of the small ones, and the canyon has dust (mist.js)
  return n};
// for a road's file: shaders:over('agadir',what it had)
export const over=(road,paint)=>(l,s)=>finish(l,paint(l,s),numbers(road));
const PUT={relief,film,haze,sky,shade,low:lowcloud};
PUT.dust=dusty;
export const finish=(label,text,n)=>{
  text=crag(label,text,n);   // rock (cliffs.js)
  for(const k of n.steps)if(PUT[k])text=PUT[k](label,text,n[k]);return text};
// the sun of a road for one time of day, stronger, and how exposure follows: norm, so that sunlit ground stays as bright as it was, and dull: how much of that is taken back under a closed sky, where the sun has no part in it
export const strong=(road,W,time='day')=>{const q=ROADS[road].light,i=['day','morning','evening'].indexOf(time),r=q.r[i],was=W.sunE[1]*W.sun[2]+W.Es[1];if(!r)return{sunE:W.sunE,norm:was,dull:1};
  const what=q.what?.[i]??W.Es[1],l=mean(W.sunE),c=W.sunE.map(x=>x*(l/x)**q.calm),k=r*what*Math.PI/(c[1]*W.sun[2]),sunE=c.map(x=>x*k),on=e=>e[1]*W.sun[2]/Math.PI+what,dull=on(sunE)/on(W.sunE);return{sunE,norm:was*dull,dull}};
export const lit=async(road,W,time,load,level)=>{if(level)now.level=level;if(!now.steps&&typeof location!=='undefined'){const q=new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)).get('finish');/* to look at the steps one by one: ?finish=light,film or ?finish=none */if(q!==null)now.steps=q.split(',').filter(k=>PUT[k]||k==='light')}
  const on=now.steps||LEVELS[now.level]?.steps||LEVELS.high.steps,was=W.sunE[1]*W.sun[2]+W.Es[1],s=on.includes('light')?strong(road,W,time):{sunE:W.sunE,norm:was,dull:1};W.sunE=s.sunE;
  now.sky=on.includes('sky')&&!!FILES[road];if(now.sky&&fresh(time)){const b=await(await load('air.dat','blob')).arrayBuffer();W.sky={...W.sky,off:0,w:256,h:128,bin:b}}return{norm:s.norm,dull:s.dull}};
// which roads have air.dat and clouds.jpg. picture(folder): which file holds the sky of that time of day
const fresh=t=>!/evening|night/.test(t);
export const FILES={coast:true,canyon:true,taghazout:true,agadir:true,khenifra:true};
export const has=road=>!!ROADS[road];
// trees, grass, earth and water (nature.js): the last step on every level
import {nature,NATURE} from './nature.js';
PUT.nature=nature;for(const k in LEVELS){LEVELS[k].steps.push('nature');LEVELS[k].nature={level:k}}for(const k in ROADS)ROADS[k]={...ROADS[k],nature:NATURE[k]};
export const picture=(folder='')=>now.sky&&fresh(folder)?'clouds.jpg':'sky.jpg';
