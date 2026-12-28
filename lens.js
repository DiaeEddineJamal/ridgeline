// The lens of the camera: what the sun, the moon and lamps do inside a real cine lens. Medium and up on a computer; Low and phones keep the star rays of shaders.js
//   lensing(L, phone)    how much of it a level gets, or null
//   lensed(text, q)      the last step of the film (shaders.js, comp) reads the picture made here instead of drawing rays and specks itself
//   new Lens({..})       .size() with the pictures, .draw() once a picture, before the last step
// The ghosts are no drawing. GLASS is a double Gauss lens, 50 mm: for every two of its surfaces that throw light back at each other GHOSTS follows the light through it and says where the image of the iris comes to lie, how large, in which colours, and when the barrel cuts it off, for red, green and blue apart.
// What can be seen of each light is asked of the depth picture and kept from picture to picture, so that leaves make it flicker and never blink.
import {kept} from './quality.js';
export const FLARES={off:['Off',0,'No reflections in the lens, only the glare of the sun itself.'],subtle:['Subtle',.55,'Now and then, when the sun stands right.'],full:['Full',1,'As a film camera shows it, against a low sun.']};
const asked=()=>{try{const q=new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)).get('flare');return FLARES[q]?q:null}catch(e){return null}};let ask;
export const flaring=()=>kept.flare&&FLARES[kept.flare]?kept.flare:(ask===undefined?ask=asked():ask)||'full';
// div: the picture of the lens is so many times smaller than the game's. ghosts: of the sun. lamps: how many lights of the night have any, own: ghosts of each
const LEVEL={medium:{div:4,ghosts:7,lamps:0,own:0},high:{div:2,ghosts:14,lamps:6,own:3},ultra:{div:2,ghosts:14,lamps:6,own:3}};
export const lensing=(L,phone)=>!phone&&LEVEL[L.name]||null;
// radius, thickness behind it, what glass begins there (1: air), half its width. the iris stands at radius 0
const GLASS=[[29.475,3.76,1.67,12.6],[84.83,.12,1,12.6],[19.275,4.025,1.67,11.5],[40.77,3.275,1.699,11.5],[12.75,5.705,1,9],[0,4.5,1,8.5],[-14.495,1.18,1.603,8.5],[40.77,6.065,1.658,10],[-20.385,.19,1,10],[437.065,3.22,1.717,10],[-39.73,5,1,10]],IRIS=1.35,HALF=12;
// for which light each surface is coated, nm: every one another, as makers do, and so every ghost has its own colour. below 0: several layers, which let red and blue through and throw back what lies round this
const COAT=[545,470,-560,520,-530,0,580,-520,630,455,540],WAVE=[620,545,455],BEND=[-.006,0,.010];
const mul=(a,b)=>[a[0]*b[0]+a[1]*b[2],a[0]*b[1]+a[1]*b[3],a[2]*b[0]+a[3]*b[2],a[2]*b[1]+a[3]*b[3]],go=d=>[1,d,0,1],bend=(n,m,r)=>[1,0,r?(n-m)/(m*r):0,n/m],back=r=>[1,0,2/r,1];
// k: where the middle of a ghost lies, as a share of the way from the middle of the picture to the light. r: its size, 1 is half the picture's height. cut: how far out in the barrel its light goes in
const trace=(i,j,dn)=>{const G=GLASS,e=G.length-1,S=5,n=[1,...G.map(l=>l[2]>1?l[2]+dn:1)],on=k=>mul(k<e?go(G[k][1]):go(0),bend(n[k],n[k+1],G[k][0]));let all=[1,0,0,1];for(let k=0;k<=e;k++)all=mul(on(k),all);const f=-1/all[2],to=-all[0]/all[2];
  let m=[1,0,0,1],iris=null;for(let k=0;k<j;k++){if(k===S&&i>S)iris=m;m=mul(on(k),m)}m=mul(back(G[j][0]),m);for(let k=j-1;k>i;k--)m=mul(bend(n[k+1],n[k],-G[k][0]),mul(go(G[k][1]),m));m=mul(back(-G[i][0]),mul(go(G[i][1]),m));m=mul(go(G[i][1]),m);for(let k=i+1;k<=e;k++){if(k===S)iris=m;m=mul(on(k),m)}m=mul(go(to),m);
  const x=-iris[1]/iris[0];return{k:(m[1]+m[0]*x)/f,r:Math.abs(m[0]/iris[0])*IRIS/HALF,cut:Math.abs(x)*HALF/f/GLASS[0][3]}};
const thrown=(i,l)=>{const a=GLASS[i-1]?.[2]??1,b=GLASS[i][2],q=(n,m)=>(n-m)/(n+m),r=q(a,1.38),s=q(1.38,b);return COAT[i]<0?.0006+.006*Math.exp(-(((l+COAT[i])/55)**2)):Math.max(r*r+s*s+2*r*s*Math.cos(Math.PI*COAT[i]/l),0)+4e-4};
export const GHOSTS=(()=>{const l=[];for(let i=0;i<GLASS.length;i++)for(let j=i+1;j<GLASS.length;j++){if(i===5||j===5||i<5&&j>5)continue;const c=BEND.map(d=>trace(i,j,d)),g=c[1];if(g.r>.9||Math.abs(g.k)>3)continue;
    const e=WAVE.map(w=>thrown(i,w)*thrown(j,w)),top=Math.max(...e);l.push({k:c.map(q=>q.k),r:c.map(q=>q.r),cut:g.cut,c:e.map(v=>.34+.66*v/top),e:Math.sqrt(top)/Math.pow(Math.max(g.r,.12),.55)})}
  // a ghost that lies on the sun itself would only make a ball of its glare
  const top=Math.max(...l.map(g=>g.e));for(const g of l){g.e=Math.pow(g.e/top,.62)*(Math.abs(g.k[1]-1)<.2?.30:1)}return l.sort((a,b)=>b.e-a.e)})();
const f=v=>{const s=(+v).toFixed(4);return s},v3=a=>`vec3f(${a.map(f)})`;
// ---------- the last step of the film
export const lensed=(s,q)=>{if(!q)return s;const cut=(a,b,t)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0||s.indexOf(a,i+1)>=0)throw new Error('lens: not in the shaders: '+a);s=s.slice(0,i)+t+s.slice(j+b.length)};
  const bind='\n@group(0) @binding(8) var flare_:texture_2d<f32>;';
  if(q.div>2){cut('  var gh=vec3f(0.);','c+=E*gh*vz;}','}\n c+=textureSampleLevel(flare_,s,uv,0.).rgb;');return s+bind}
  // a drop on the glass catches the light on the side that looks to it
  cut('if(o.sn.z>0.){// rays','c+=E*gh*vz;}',`let fl_=textureSampleLevel(flare_,s,uv,0.);c+=fl_.rgb;${s.includes('let wet_=')?`if(wet_.w>.001&&fl_.a>0.){let w_=-wet_.xy*vec2f(as_,1.);let t_=(o.sn.xy-uv)*vec2f(as_,1.);let h_=dot(w_,t_)/max(length(w_)*length(t_),1e-6);let tn_=textureSampleLevel(lo,s,uv,0.).rgb;c+=mix(vec3f(1.),tn_/max(lum(tn_),1e-5),.6)*fl_.a*min(wet_.w*10.,1.)*(.10+.55*smoothstep(-.2,.9,h_)+1.6*pow(max(h_,0.),14.)*smoothstep(.2,.9,length(w_)*30.));}`:''}`);
  return s+bind};
// ---------- the picture of the lens
const code=(q,wide)=>{const G=GHOSTS.slice(0,q.ghosts),n=G.length,own=GHOSTS.map((g,i)=>[g,i]).filter(([g,i])=>i<n&&g.r[1]<.35&&Math.abs(g.k[1]-1)>.2).slice(0,q.own).map(x=>x[1]);return wide+/*wgsl*/`
const N=${n};const SUN=${q.lamps?n+3:n};const OWN=${own.length};
struct Li{a:vec4f,b:vec4f,at:array<vec4f,${Math.max(q.lamps,1)}>,col:array<vec4f,${Math.max(q.lamps,1)}>}; // a: how strong, how far in his own eyes, whether those wear goggles, seconds since the last picture (below 0: a cut). b: width / height, how strong by the height of the sun. at: lamps, w: how bright. col: w: 1 for one that was not there before
@group(0) @binding(0) var<uniform> F:Frame;@group(0) @binding(1) var<uniform> Q:Li;@group(0) @binding(2) var z:texture_depth_2d;@group(0) @binding(3) var was:texture_2d<f32>;@group(0) @binding(4) var eye:texture_2d<f32>;@group(0) @binding(5) var pic:texture_2d<f32>;@group(0) @binding(6) var shW:texture_depth_2d;@group(0) @binding(7) var sC:sampler_comparison;
struct Gh{k:vec3f,cut:f32,r:vec3f,e:f32,c:vec3f};
const GH=array<Gh,N>(${G.map(g=>`Gh(${v3(g.k)},${f(g.cut)},${v3(g.r)},${f(g.e)},${v3(g.c)})`).join(',\n')});
fn lum(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}
fn sunAt()->vec4f{return F.vpN*vec4f(F.cam.xyz+F.sun.xyz*1e5,1.);}
fn uvOf(S:vec4f)->vec2f{return S.xy/S.w*vec2f(.5,-.5)+.5;}
fn ease(a:f32,b:f32,up:f32,down:f32)->f32{return mix(a,b,1.-exp(-Q.a.w/select(down,up,b>a)));}
@vertex fn vsAll(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);}
// one dot for each light, the sun first. x: how much of it is clear, eased for the ghosts, y: the same, quicker, for rays and glare
@fragment fn look(@builtin(position) p:vec4f)->@location(0) vec4f{let i=i32(p.x);let old=textureLoad(was,vec2i(i,0),0);var n=0.;let as_=Q.b.x;let mx=vec2i(F.res.xy)-1;
 if(i==0){let S=sunAt();if(S.w>0.){let c=uvOf(S);let e=max(abs(c.x-.5),abs(c.y-.5));if(e<1.2){
   // inside the picture its disc, outside of it the sky at the rim it stands behind, and whether its light falls on the camera at all
   let out_=smoothstep(.49,.53,e);let r=mix(.0050/(2.*length(F.cU.xyz)),.05,out_);let m=clamp(c,vec2f(.004),vec2f(.996));for(var k=0;k<40;k++){let a=f32(k)*2.3999632;let u=clamp(m+vec2f(cos(a)/as_,sin(a))*sqrt((f32(k)+.5)/40.)*r,vec2f(0.),vec2f(1.));n+=select(0.,.025,textureLoad(z,min(vec2i(u*F.res.xy),mx),0)<=1e-7);}
   // clouds have no depth: what comes through them is read from the disc itself. the moon is drawn in another way
   let night=smoothstep(.15,1.,F.wx[3].y);if(e<.49&&night<.5){var b=0.;for(var k=0;k<5;k++){b=max(b,min(lum(textureLoad(pic,clamp(vec2i(c*F.res.xy)+array<vec2i,5>(vec2i(0,0),vec2i(2,0),vec2i(-2,0),vec2i(0,2),vec2i(0,-2))[k],vec2i(0),mx),0).rgb),1e5));}n*=clamp(b/(lum(F.sunE.rgb)*170.),0.,1.);}
   let w=F.sunW*vec4f(F.cam.xyz+F.sun.xyz*.4,1.);if(out_>0.&&max(abs(w.x),abs(w.y))<.98&&w.z>0.&&w.z<1.){n*=mix(1.,textureSampleCompareLevel(shW,sC,w.xy*vec2f(.5,-.5)+.5,w.z-.001),out_);}}}
  if(Q.a.w<0.){return vec4f(n,n,0.,1.);}return vec4f(ease(old.x,n,.15,.09),ease(old.y,n,.07,.035),0.,1.);}
${q.lamps?`
 let l=Q.at[i-1];if(l.w>0.){let S=F.vpN*vec4f(l.xyz,1.);if(S.w>.5){let c=uvOf(S);if(all(c>vec2f(0.))&&all(c<vec2f(1.))){let r=max(.11/(S.w*2.*length(F.cU.xyz)),1.6*F.res.w);for(var k=0;k<12;k++){let a=f32(k)*2.3999632;let u=clamp(c+vec2f(cos(a)/as_,sin(a))*sqrt((f32(k)+.5)/12.)*r,vec2f(0.),vec2f(1.));n+=select(0.,1./12.,.05/max(textureLoad(z,min(vec2i(u*F.res.xy),mx),0),1e-7)>S.w*.985-.7);}}}}
 let o=old*(1.-Q.col[i-1].w);if(Q.a.w<0.){return vec4f(n,n,0.,1.);}return vec4f(ease(o.x,n,.14,.09),ease(o.y,n,.09,.05),0.,1.);`:' return vec4f(0.);'}}
// everything the lens adds: sheets that add up. what: 0 a ghost, 1 star, 2 streak, 3 the glass itself
struct V{@builtin(position) p:vec4f,@location(0) g:vec2f,@location(1) @interpolate(flat) s:vec4f,@location(2) @interpolate(flat) c:vec4f,@location(3) @interpolate(flat) i:vec4i,@location(4) @interpolate(flat) h:vec4f};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) id:u32)->V{var o:V;o.p=vec4f(0.,0.,2.,1.);let q=vec2f(f32((0x32u>>vi)&1u),f32((0x2cu>>vi)&1u))*2.-1.;let as_=Q.b.x;let n=i32(id);let sun=n<SUN;var j=n;var li=0;var S:vec4f;
 if(sun){S=sunAt();}else{li=(n-SUN)/(OWN+1)+1;j=(n-SUN)%(OWN+1);S=F.vpN*vec4f(Q.at[li-1].xyz,1.);}
 if(S.w<=0.){return o;}let c=uvOf(S);let p=(c-.5)*2.*vec2f(as_,1.);let e=max(abs(c.x-.5),abs(c.y-.5));let see=textureLoad(was,vec2i(li,0),0);let far=length(p);
 let inn=1.-smoothstep(.50,.60,e);var col:vec3f;var pw=0.;var what=0;let bare=Q.a.y*(1.-Q.a.z);
 // strongest when the light stands well off the middle: there the ghosts are strung out along the picture, in the middle they lie on one heap
 // but riding against the sun it is there most of the time: so they stay strong, and the string is drawn out a little
 let off=mix(.62,1.,smoothstep(.05,.55,far));let long_=1.+.75*exp(-far*far*7.);
 if(sun){let night=smoothstep(.15,1.,F.wx[3].y);col=F.sunE.rgb*mix(1.,.035,night);let g=Q.a.x*Q.b.y*pow(1.-min(F.wx[1].x,1.),1.5)*mix(1.,.55,night);
  if(j<N){pw=g*see.x*inn*off*(1.-Q.a.y)+g*see.x*inn*off*Q.a.y*Q.a.z*select(0.,.5,GH[min(j,N-1)].r.y>.45);}
  else{what=j-N+1;if(what==1){pw=select(0.,1.,see.y>.003)*(1.-smoothstep(.49,.55,e));}else if(what==2){pw=g*see.x*inn*off*(1.-Q.a.y);}else{pw=g*see.x*(1.-smoothstep(.8,1.15,e));}}
  // drops on the glass (air.js) gather whatever sun comes through between the clouds, so how thick those are is left out here: its light is fainter by as much already
  let dew=Q.a.x*see.x*(1.-smoothstep(.55,.95,e))*mix(1.,.6,night);if(what==3){pw=max(pw,select(0.,.0016,dew>.01));}
  o.h=vec4f(e,see.y,dew,night);}
 else{// lamps are as bright as the picture shows them, whatever it is exposed for
  let ex=max(F.cam.w*textureLoad(eye,vec2i(0),0).x,1e-6);let l=Q.at[li-1];col=Q.col[li-1].rgb/ex;pw=l.w*see.x*inn*mix(.35,1.,Q.a.x)*Q.a.x;what=select(0,1,j==OWN);if(what==0){j=array<i32,${Math.max(own.length,1)}>(${own.length?own:0})[j];pw*=off*(1.-Q.a.y);}o.h=vec4f(e,see.y,1.,1.);}
 if(!(pw>.0015)){return o;}
 var at=vec2f(0.);var r=vec2f(as_,1.);
 if(what==0){let g=GH[j];at=g.k.y*p*long_;r=vec2f(max(g.r.x,max(g.r.y,g.r.z))*1.16+abs(g.k.x-g.k.z)*far);pw*=g.e*(1.-smoothstep(.70,1.15,g.cut*far));if(!sun){r*=.8;}}
 else if(what==1){at=p;r=vec2f(select(.36,.66,sun));}else if(what==2){at=p;r=vec2f(1.25,.030);}
 o.g=at+q*r;o.p=vec4f(o.g.x/as_,-o.g.y,0.,1.);o.s=vec4f(p*select(1.,long_,what==0),far,0.);o.c=vec4f(col,pw);o.i=vec4i(what,j,select(0,1,sun),li);return o;}
fn h2(p:vec2f)->vec3f{var q=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
fn vn(p:vec2f)->f32{let i=floor(p);var f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i).x,h2(i+vec2f(1.,0.)).x,f.x),mix(h2(i+vec2f(0.,1.)).x,h2(i+vec2f(1.,1.)).x,f.x),f.y);}
// the opening of the iris: seven blades, their edges a little bent. 1 on its rim
fn iris(q:vec2f)->f32{let w=6.2831853/7.;let a=atan2(q.y,q.x)+.36;let l=length(q);return l*mix(1.,cos(a-w*floor(a/w+.5))/cos(w*.42),.72);}
@fragment fn fs(o:V)->@location(0) vec4f{let E=o.c.rgb;let pw=o.c.w;let p=o.s.xy;let far=o.s.z;let to=p/max(far,1e-4);let g=o.g;let as_=Q.b.x;var c=vec3f(0.);var a=0.;
 // over the lower middle, where the road lies, everything is fainter
 let road=1.-.78*exp(-g.x*g.x*1.1-(g.y-.45)*(g.y-.45)*3.);let El=lum(E);
 if(o.i.x==0){let G=GH[o.i.y];let k=select(.8,1.,o.i.z==1);let big=smoothstep(.28,.55,G.r.y)*f32(o.i.z);// the large ones are thin rings and no milk over the road and him
  let soft=mix(.045,.16,smoothstep(.12,.7,G.r.y));var s:vec3f;
  for(var i=0;i<3;i++){let q=(g-G.k[i]*p)/(G.r[i]*k);let d=iris(q);let rim=d*d*d*d;
   // brighter to its rim, and to one side; and the barrel takes a bite out of it the farther off the light stands
   s[i]=(1.-smoothstep(1.-soft,1.+soft,d))*mix(.42+.58*rim,.10+.90*rim*rim,big)*(.80+.34*dot(q,to))*(1.-smoothstep(.92,1.16,length(q-to*sign(G.k.y)*far*G.cut*.85)));}
  c=mix(E,vec3f(El),.35)*G.c*max(s,vec3f(0.))*pw*mix(1.,.34,big)*road*${q.div>2?'.050':'select(.13,.105,o.i.z==1)'};}
 else if(o.i.x==1){let q=(g-p)*.5;let l=length(q);let an=atan2(q.y,q.x);
  if(o.i.z==1){// rays run out to a point, some long, some short. they stand out most while something covers part of the disc. bare eyes see many fine short ones
   let sh=o.h.y;let ff=mix(2.5464791,5.4112681,Q.a.y);let ak=round((an+.31)*ff);let da=an+.31-ak/ff;let hr=fract(sin((ak+7.)*12.9898)*43758.5453);let ln=mix(.13,.38,hr*hr)*(1.+.25*sin(an*2.+1.))*mix(1.,.62,Q.a.y);let st=exp(-pow(abs(l*sin(da)/(.0021+.0034*exp(-l*30.))),2.))*pow(max(1.-l/ln,0.),1.6);let half_=4.*sh*(1.-sh);let vz=pow(max(sh,0.),.92);let Ew=mix(E,vec3f(El),.62);let end=pow(max(1.-l/.33,0.),1.5);
   c=Ew*vz*(st*(.30+.58*half_)*Q.a.x*mix(1.,.6,Q.a.y)*mix(1.,.3,min(F.wx[1].x,1.))+.0085*end/(1.+l*l*130.))+Ew*sh*(6.*exp(-l*l*1480.)+1.1*end/pow(1.+l*l*278.,2.1));} // the disc, and round it glare that thins out without a rim, which would make a ball of it
  else{let ak=round(an*2.2281692);let da=an-ak/2.2281692;let st=exp(-pow(abs(l*sin(da)/.0017),2.))*pow(max(1.-l/.055,0.),2.);let end=max(1.-l/.065,0.);c=E*pw*(st*.9+.9*exp(-l*l*14000.)+.075*end*end);let dew=max(1.-l/.17,0.);a=lum(E)*pw*.9*dew*dew;}}
 else if(o.i.x==2){let d=abs(g-p)*vec2f(.8,1.);let w=max(1.-d.x,0.);c=mix(vec3f(El),E,.5)*vec3f(.84,.95,1.12)*pw*(exp(-d.y*d.y/2.2e-5)+.25*exp(-d.y*d.y/1.6e-4))*w*w*(.11*smoothstep(.9,.35,far)+.042);}
 else{let d=g-p;let l=length(d);let Ew=mix(E,vec3f(El),.45);let e=o.h.x;let mine=1.-Q.a.y;
  // just outside the picture the sun lays a veil over it
  let veil=mix(.10,1.,smoothstep(.40,.54,e));c=Ew*pw*veil*.014*exp(-l*1.05)*mix(road,1.,.5)*mix(1.,.55,Q.a.y);
  // an arc of colours on the far side, only a piece of a ring
  let u=g+p*.30;let m=length(u);let side=max(dot(u/max(m,1e-4),-to),0.);let t=(m-(.60+.16*far))/.055;c+=E*vec3f(exp(-(t-.7)*(t-.7)),exp(-t*t),exp(-(t+.7)*(t+.7)))*pw*mine*.0085*side*side*side*smoothstep(.25,.7,far)*(1.-smoothstep(.5,.58,e))*road;
  // and with the sun ahead a wide ring of colours round it, uneven, as if it were breathed onto the glass
  {let t2=(l-.50)/.060;let an=atan2(d.y,d.x);let piece=.45+.55*vn(vec2f(an*1.6+4.,far*2.));c+=E*vec3f(exp(-(t2-.75)*(t2-.75)),.85*exp(-t2*t2),.95*exp(-(t2+.75)*(t2+.75)))*pw*mine*.0125*piece*smoothstep(1.1,.3,far)*road;}
  // dust far out of focus and wiped smears, lit only near the light
  let lit=exp(-l*2.7)*(1.-smoothstep(.55,.75,e))*mine;if(lit>.004){var dirt=0.;for(var i=0;i<3;i++){let s=array<f32,3>(2.6,5.3,9.7)[i];let v=g*s+f32(i)*13.7;let cl=floor(v);let h=h2(cl+f32(i)*7.);let h_=h2(cl+31.);if(h.z<.46){let r=mix(.09,.26,h_.x*h_.x);let x=length(v-cl-.5-(h.xy-.5)*.44)/r;dirt+=(1.-smoothstep(.80,1.05,x))*(.5+.5*smoothstep(.3,.92,x))*mix(.3,1.,h_.y);}}
   let w=vec2f(g.x*.86+g.y*.5,g.y*.86-g.x*.5);let wipe=smoothstep(.52,.86,vn(vec2f(w.x*1.3,w.y*17.)+3.*vn(w*1.7)))*smoothstep(.35,.75,vn(w*2.1+9.));c+=mix(E,vec3f(El),.3)*pw*lit*(dirt*.060+wipe*.034)*road;}
  // goggles: the light runs along the rim of the pane, broad and soft, in the colours of its coating
  if(Q.a.z*Q.a.y>.01){let b=vec2f(g.x/as_,g.y);let t=pow(b.x*b.x*b.x*b.x+b.y*b.y*b.y*b.y,.25);let x=(t-.95)/.105;let gd=normalize(g+vec2f(1e-5));let on=dot(gd,to);let w=pow(.5+.5*on,2.5)+.30*pow(max(-on,0.),5.);let hue=mix(vec3f(1.,.62,.30),vec3f(.52,.62,1.1),smoothstep(-.9,.9,x+.4*on));c+=mix(E,vec3f(El),.4)*hue*pw*Q.a.y*exp(-x*x)*w*.085;}
  a=El*o.h.z*.75*exp(-l*2.6);}
 return vec4f(min(max(c,vec3f(0.)),vec3f(3e4)),a);}`};
export class Lens{
  // wide: the text that says what the numbers of a picture are (shaders.js), uF: those numbers, shade: the two wide shade maps, lamps: the street lamps, near: how he sees through his own eyes on this run: on snow he wears goggles
  constructor({D,q,wide,uF,shade,sC,lamps=[],goggles=false,jobs}){Object.assign(this,{D,q,uF,lamps,goggles});const VF=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,FR=GPUShaderStage.FRAGMENT,BU=GPUBufferUsage,n=Math.max(q.lamps,1);this.n=n;this.shade=shade.map(t=>t.createView?t.createView():t);this.sC=sC;
    this.u=D.createBuffer({size:32+n*32,usage:BU.UNIFORM|BU.COPY_DST});this.a=new Float32Array(8+n*8);this.slots=Array(q.lamps).fill(null);
    this.gl=D.createBindGroupLayout({entries:[{binding:0,visibility:VF,buffer:{}},{binding:1,visibility:VF,buffer:{}},{binding:2,visibility:FR,texture:{sampleType:'depth'}},{binding:3,visibility:VF,texture:{sampleType:'unfilterable-float'}},{binding:4,visibility:VF,texture:{sampleType:'unfilterable-float'}},{binding:5,visibility:FR,texture:{}},{binding:6,visibility:FR,texture:{sampleType:'depth'}},{binding:7,visibility:FR,sampler:{type:'comparison'}}]});
    const m=D.createShaderModule({code:code(q,wide),label:'lens'}),layout=D.createPipelineLayout({bindGroupLayouts:[this.gl]}),add={srcFactor:'one',dstFactor:'one',operation:'add'},pipe=(vs,fs,blend)=>D.createRenderPipelineAsync({layout,vertex:{module:m,entryPoint:vs},fragment:{module:m,entryPoint:fs,targets:[{format:'rgba16float',...(blend?{blend:{color:add,alpha:add}}:{})}]},primitive:{topology:'triangle-list'}});
    jobs.push(pipe('vsAll','look').then(p=>this.pL=p),pipe('vs','fs',true).then(p=>this.p=p));
    this.st=[0,1].map(()=>D.createTexture({size:[1+q.lamps,1],format:'rgba16float',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView());this.fresh=true;this.count=q.lamps?q.ghosts+3+q.lamps*(1+(code(q,'').match(/const OWN=(\d+)/)[1]|0)):Math.min(q.ghosts,GHOSTS.length)}
  // make: as in setSize (main.js)
  size(w,h,{make,dep,col,eye}){this.as=w/h;const t=make(Math.max(2,Math.ceil(w/this.q.div)),Math.max(2,Math.ceil(h/this.q.div)),'rgba16float');this.tex=t;this.v=t.createView();const V=x=>x.createView(),d=V(dep),c=V(col),bg=(st,k,s)=>this.D.createBindGroup({layout:this.gl,entries:[{buffer:this.uF},{buffer:this.u},d,st,V(eye[k]),c,this.shade[s],this.sC].map((resource,binding)=>({binding,resource}))});
    this.gL=[0,1].map(k=>[0,1].map(s=>bg(this.st[1-k],k,s)));this.gD=[0,1].map(k=>bg(this.st[k],k,0));this.fresh=true}
  // the brightest few lamps that shine at the camera. each keeps its place in the list as long as it is among them, or it would take over what the one before it was seen of
  find(c,F,cars,lit){const l=[],q=this.q.lamps;if(!q||lit<=0)return;for(const a of cars||[]){const f=[Math.sin(a.h),Math.cos(a.h),-(a.g||0)],r=[f[1],-f[0]];for(const s of[-1,1]){const p=[a.P[0]+f[0]*2.4+r[0]*.61*s,a.P[1]+f[1]*2.4+r[1]*.61*s,a.P[2]+f[2]*2.4+.70],d=p.map((x,i)=>c[i]-x),D=Math.hypot(...d)||1,on=(d[0]*f[0]+d[1]*f[1]+d[2]*f[2])/D;if(on<.55||D>220)continue;l.push({id:'c'+a.id+s,p,w:Math.min(1,((on-.55)/.45)**2*Math.min(1,55/D))*Math.min(1,(220-D)/60),c:[1,.90,.72]})}}
    if(this.dusk!==false)for(let i=0;i<this.lamps.length;i++){const[x,y,z,h]=this.lamps[i],dx=x-c[0],dy=y-c[1],D=Math.hypot(dx,dy);if(D>110||dx*F[0]+dy*F[1]<1)continue;l.push({id:i,p:[x+Math.sin(h)*1.36,y+Math.cos(h)*1.36,z+5.56],w:.85*Math.min(1,22/Math.max(D,4))*Math.min(1,(110-D)/30),c:[1,.60,.27]})}
    for(const v of l){v.w*=lit;if(this.slots.some(s=>s?.id===v.id))v.w_=v.w*1.25;else v.w_=v.w}
    l.sort((a,b)=>b.w_-a.w_).length=Math.min(l.length,q);const to=this.slots.map(s=>s&&l.find(v=>v.id===s.id)||null);for(const v of l)if(!to.includes(v)){const k=to.indexOf(null);to[k]=v;v.fresh=1}this.slots=to}
  // after the exposure of the picture is known. flip: which of the two memories is written, cur: which shade map holds. eyes: how far in his own eyes, night: how dark, sun: where it stands
  draw(e,{flip,cur,c,F,sun,night,cloud=0,eyes=0,cars,dt,cut}){const a=this.a,k=FLARES[flaring()][1],low=Math.max(0,Math.min(1,(sun[2]-.16)/.52)),lit=Math.max(Math.max(0,Math.min(1,night*9))*(.35+.65*Math.max(0,Math.min(1,(night-.1)/.6))),.3*Math.max(0,Math.min(1,(cloud-.3)/.35)));this.dusk=night>0;a.fill(0); // by day in rain the cars have their lamps on, the street has not
    if(k>0||this.fresh)this.find(c,F,cars,k>0?lit:0);const back=this.fresh||cut;a.set([k,eyes,this.goggles?1:0,back?-1:Math.max(dt,0),this.as,1-.82*low*low*(3-2*low),0,0]);if(k>0&&lit>0)this.slots.forEach((s,i)=>{if(s){a.set([...s.p,s.w],8+i*4);a.set([...s.c,s.fresh||0],8+(this.n+i)*4)}});this.D.queue.writeBuffer(this.u,0,a);
    const pass=(view,pi,g,n,m)=>{const r=e.beginRenderPass({colorAttachments:[{view,loadOp:'clear',storeOp:'store'}]});if(n){r.setPipeline(pi);r.setBindGroup(0,g);r.draw(n,m)}r.end()};
    pass(this.st[flip],this.pL,this.gL[flip][cur],3,1);pass(this.v,this.p,this.gD[flip],k>0||this.q.lamps?6:0,lit>0&&k>0?this.count:this.q.lamps?this.q.ghosts+3:this.count);this.fresh=false}
}
