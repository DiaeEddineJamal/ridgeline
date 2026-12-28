// The air, the clouds and the film of the snow course: what they put into the shaders of every road's text when that course is ridden (run-peak.js)
// What the snow course puts into the shaders of every road for its air, its clouds and its film. l: which of them, s: its text. to be called inside run-peak.js shaders(), after air() and before timed() (main.js, mod)
// FILM: after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (src/engine/film.ts, develop)
// the ring round the sun: six-sided crystals of ice in the air bend its light by 22 degrees and no less. sharp and rusty inside, washed out to white outside, a bright spot on either side at the height of the sun, and never quite as bright all round. (after the snow of Wobble FX by David Xu, github.com/dxu/wobble-fx, MIT)
const HALO=`
fn halo_(d:vec3f,cs:f32)->vec3f{if(SNOWQ<2||cs<.84||cs>.955){return vec3f(0.);}let s=F.sun.xyz;let D=57.29578;let past=vec3f(acos(clamp(cs,-1.,1.))*D)-vec3f(21.6,21.85,22.15);var r=smoothstep(vec3f(-.35),vec3f(.30),past)*exp(-max(past,vec3f(0.))*.85);r=mix(vec3f(dot(r,vec3f(.34))),r,.62);
 let hi=(asin(d.z)-asin(s.z))*D;let a=normalize(d.xy);let b=normalize(s.xy);let ro=acos(clamp(dot(a,b),-1.,1.))*D;let side=atan2(hi,ro*sign(a.x*b.y-a.y*b.x));let patch_=.74+.22*sin(side*2.3+1.)+.16*sin(side*5.1);
 let by=vec3f(ro)-vec3f(21.5,22.1,22.9)/max(.4,sqrt(1.-s.z*s.z));let dogs=smoothstep(vec3f(-.45),vec3f(.35),by)*exp(-max(by,vec3f(0.))*vec3f(.80,.62,.55))*exp(-(hi/.95)*(hi/.95));
 return lum3(sky(vec3f(d.xy,max(d.z,.02))))*(r*patch_*.55+dogs*1.1)*vec3f(1.04,1.,.95)*smoothstep(-1.,6.,d.z*D);}
`;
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
// AIR: after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (src/world/env.ts, aerialFrom). the small sky picture has the glow round the sun in it already. heights: 0 here is 1500 m there
export const AIR=/*wgsl*/`
fn airy(c:vec3f,P:vec3f)->vec3f{let v=P-F.cam.xyz;let d=max(length(v),.01);let r=v/d;let a=max(F.cam.z+350.,0.)/1080.;let b=max(P.z+350.,0.)/1080.;let dh=select(b-a,.002,abs(b-a)<.002);let m=(exp(-a)-exp(-a-dh))/dh;
 let T=exp(-d*(vec3f(m*MIST)+vec3f(6e-6,14e-6,26e-6)));return c*T+sky(normalize(vec3f(r.xy,max(r.z,.012+.068*exp(-d/10500.)))))*(1.-T);}
`;
export const CLOUDS=/*wgsl*/`
// clouds out of our own picture of the sky (build/alpsky.mjs). red: how much they hide, green: the root of how much sun reaches what one sees, blue: how high in the cloud it lies
fn cloudUV(d:vec3f)->vec2f{return vec2f(sph(d).x,clamp(1.-sqrt(asin(clamp(d.z,0.,1.))/(PI*.5)),.5/1280.,1.-.5/1280.));}
fn clouded(c:vec3f,d:vec3f)->vec3f{let t=textureSampleLevel(tSkyD,sW,cloudUV(drifted(d)),0.).rgb;if(t.r<.006||d.z<=0.){return c;}let q=t.g*t.g;let mu=clamp(dot(d,F.sun.xyz),0.,1.);let lobe=.185*pow(mu,9.)+.92*pow(mu,90.)+.092;
 let k=F.sunE.rgb*(q*lobe+.052*pow(q,.45)+.018*pow(q,.14))+ESPI*mix(.105,.42,t.b);let far=1520./max(d.z,.012);let T=exp(-far*vec3f(4.0e-5,4.6e-5,5.4e-5));return mix(c,mix(c,k,T),t.r);}
// the shade of the same clouds on the ground: where the line from P to the sun goes through their layer, looked up in the same picture
fn cloudS(P:vec3f)->f32{let h=1950.-P.z;let q=(P.xy-vec2f(250.,1200.)+F.sun.xy/F.sun.z*h)/1520.;return 1.-.73*textureSampleLevel(tSkyD,sW,cloudUV(drifted(normalize(vec3f(q,1.)))),4.5).r;}
`;
const f=v=>'vec3f('+v.map(x=>x.toFixed(4)).join()+')';
export function alpine(l,s,{mist=1.02e-4,Es=[.17,.20,.31],lift=.5,most=2}={}){const swap=(a,b)=>{if(s.split(a).length!==2)throw new Error('alpine: '+(s.split(a).length-1)+' times in the shaders ('+l+'): '+a);s=s.replace(a,()=>b)};
  // eight metres a second at the height of the clouds; round again after eleven minutes
  if(s.includes('fn fog(c:vec3f,P:vec3f)->vec3f{')){swap('let k=.15*sin(F.t.x*.0045);','let k=.60*sin(F.t.x*.0094);');swap('fn fog(c:vec3f,P:vec3f)->vec3f{let v=P-F.cam.xyz;','fn fog(c:vec3f,P:vec3f)->vec3f{if(F.wx[1].x<2.){return airy(c,P);}let v=P-F.cam.xyz;');s+=AIR.replace('MIST',mist.toExponential(3))}
  if(l==='rider'&&s.includes('s*exp2((t-.5)*3.)'))swap('s*exp2((t-.5)*3.)','mix(s,vec3f(.8),t.r*.8)');
  if(l==='world'){swap('return sky(R0)*exp2((t-.5)*3.)','return sky(R0)*exp2(0.*(t-.5)*3.)');swap('let a=acos(clamp(cs,-1.,1.));let disc','c+=halo_(d,cs);if(cs<.99996){c=clouded(c,d);}let a=acos(clamp(cs,-1.,1.));let disc');s+=HALO+CLOUDS.replace('ESPI',f(Es.map(v=>v*Math.PI)))}
  if(l==='post'){
    const a=s.indexOf(' let wd=textureSampleLevel(lo,s,uv,0.).rgb;let la='),b=s.indexOf(' let nz=wn(o.p.xy,F.t.w)');if(a<0||b<a)throw new Error('alpine: no film in the shaders');
    s=s.slice(0,a)+` let la=lum(textureSampleLevel(lo,s,uv,0.).rgb)*.313*F.cam.w*o.sn.w;let zc_=zl(vec2i(uv*F.res.xy));let sk=smoothstep(2000.,9000.,zc_);let e_=uv-.5;
 c*=F.cam.w*o.sn.w*clamp(pow(max(la,.01)/.66,-${lift.toFixed(3)}),.71,${most.toFixed(2)})*(1.-.28*(e_.x*e_.x*1.05+e_.y*e_.y));let cl=c;
 let pr=film(c,mix(1.,.2,smoothstep(6.,185.,zc_)));var g=pow((pr+.055)/1.055,vec3f(2.4));let y=lum(g);
`+s.slice(b);swap('g+=nz*.013*(1.-.6*y)*sqrt(y+.02);','g+=nz*.006*(1.-.6*y)*sqrt(y+.02);');s+=FILM}
  return s}
