// The time of day a road is ridden at. 'day' is the light every road was built with, a low sun in the late afternoon. For the others the sun, or the moon, stands somewhere else, and all light was worked out again (build/times.mjs); what they need beside it lies in assets-<road>-<time>.
// peak: the snow mountain has its own numbers (peak-const.js) and its own bake (build/peak/times.mjs)
// roads: sun: compass direction and height in degrees. sky: the scanned sky (Poly Haven, CC0). light: how much its light outweighs that of the sky, and its colour. grade: what is done to the colours of the scan. lamps: how bright the lamps along the houses are
const M=(sun,sky,o={})=>({sun,sky,light:{outweigh:1.05,warm:[1,.77,.52],grade:'fresh',...o}}),E=(sun,sky,o={})=>({sun,sky,light:{outweigh:.95,warm:[1,.47,.15],grade:'amber',...o}}),N=(sun,lamps=0)=>({sun,sky:'qwantani_night_puresky',lamps,light:{outweigh:2.4,warm:[.78,.90,1.06],grade:'moon'}});
export const TIMES={
  day:{word:'Late afternoon',note:'The low sun these roads were made with.'},
  morning:{ev:1.04,fog:.00030,word:'Morning',note:'Fresh light, dew and mist in the hollows.',roads:{coast:M([118,13],'evening_road_01_puresky'),canyon:M([118,14],'evening_road_01_puresky'),taghazout:M([102,14],'scythian_tombs_puresky'),agadir:M([98,14],'evening_road_01_puresky'),khenifra:M([108,16],'evening_road_01_puresky'),peak:{ev:.90}}},
  evening:{ev:.94,night:.12,fog:.00007,word:'Evening',note:'An amber sky, and the sun about to set.',roads:{coast:E([31,3.6],'belfast_sunset_puresky'),canyon:E([31,4.2],'industrial_sunset_02_puresky'),taghazout:E([256,4.5],'industrial_sunset_02_puresky'),agadir:E([264,4.5],'belfast_sunset_puresky'),khenifra:E([250,7],'belfast_sunset_puresky'),peak:{ev:.52}}},
  night:{ev:.30,night:1,fog:.00005,word:'Night',note:'The moon, the Milky Way, and lights in the windows. The sky is different every ride.',roads:{coast:N([20,9.5]),canyon:N([325,12]),taghazout:N([240,9.5],170),agadir:N([95,10],170),khenifra:N([72,12.5]),peak:{ev:.30}}}};
const KEY='low-sun-time';let pick=null;
export const time=()=>pick??=(()=>{try{const q=new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)).get('time');if(TIMES[q])return q}catch(e){}try{const k=localStorage.getItem(KEY);if(TIMES[k])return k}catch(e){}return'day'})();
export const chooseTime=k=>{pick=k;try{const u=new URL(location.href);if(u.searchParams.has('time')){u.searchParams.delete('time');history.replaceState(null,'',u)}}catch(e){}try{localStorage.setItem(KEY,k)}catch(e){}};

// ---------- what the time adds to the pictures (put into the shaders of every road, main.js)
const NIGHT=`
// whether the cars have their lamps on: at night, in the evening, and by day when it rains
fn lampOn_()->f32{return max(sat(F.wx[3].y*9.),smoothstep(.30,.65,F.wx[1].x));}
// a small lamp far away is less than a dot of the picture: there it burns the brighter, so that its glow stays. the film is slow by night, so lamps are given more there
fn lampFar_(d:f32)->f32{return min(1.+d*d*.0016,9.)*mix(2.4,26.,dk());}
// at night. a lamp's cone from p along f: strongest in its middle, and lying longer on the road the farther it reaches
fn cone(P:vec3f,p:vec3f,f:vec3f,wide:f32,far:f32)->f32{let v=P-p;let d2=dot(v,v);if(d2>far*far){return 0.;}let d=sqrt(d2);let c=dot(v,f)/max(d,.01);return smoothstep(wide,mix(wide,1.,.62),c)*(1.-d2/(far*far))*(1.-d2/(far*far))/(1.+d2*.010);}
// the headlights of the cars, their red lights behind, and the lamp on the rider's helmet. how much brighter than by the moon alone they make what stands at P
fn beams(P:vec3f)->vec3f{var o=vec3f(0.);for(var i=0;i<3;i++){let a=F.carA[i];if(a.z<-9e3){continue;}let v=P-a.xyz;if(dot(v,v)>4900.){continue;}let g=-F.carC[i].w;/* its slope counts downward (carW) */let f=vec3f(sin(a.w),cos(a.w),g);let r=vec3f(f.y,-f.x,0.);let u=vec3f(0.,0.,.70);
  for(var k=0;k<2;k++){let s=f32(k)*2.-1.;o+=vec3f(1.,.94,.82)*5.*cone(P,a.xyz+f*2.35+r*.61*s+u,normalize(f+vec3f(0.,0.,-.045)+r*.03*s),.915,62.);}
  let b=a.xyz-f*2.3+u;let w=P-b;let d=dot(w,w);o+=vec3f(1.,.03,.012)*.85*exp(-d*.13)*sat(.35-dot(w,f)*.5)*select(1.,2.6,F.carC[i].x>1.5);}
 // what stands right before a car is lit, but not bleached
 o/=1.+.42*max(o.x,max(o.y,o.z));
 let h=F.rm[3].xyz+vec3f(0.,0.,1.25);let t=normalize(vec3f(F.cF.xy,0.)+vec3f(0.,0.,-.16));o+=vec3f(1.,.93,.80)*1.15*cone(P,h,t,.70,52.);return o;}
// the sheet of a road sign throws the light of the lamp on his helmet straight back to him
fn thrown(P:vec3f)->f32{let on_=sat(F.wx[3].y*9.);if(on_<.01){return 0.;}let up_=dot(env(vec3f(0.,0.,1.),0),vec3f(.2126,.7152,.0722));return on_*up_*7.*cone(P,F.rm[3].xyz+vec3f(0.,0.,1.25),normalize(vec3f(F.cF.xy,0.)+vec3f(0.,0.,-.06)),.55,130.);}
fn hash3(p:vec3f)->vec3f{var q=fract(p*vec3f(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yxx)*q.zyx);}
// how the sky is turned tonight: every ride has its own (F.wx[3].w)
fn skyN()->vec3f{let a=F.wx[3].w*6.2832;return normalize(vec3f(cos(a)*.62,sin(a)*.62,.60));}
// stars: many thousand, a few bright ones among a dust of faint ones, thicker toward the Milky Way. each has its colour, and those that stand low twinkle
fn stars(d:vec3f,px:f32,band:f32)->vec3f{let a=abs(d);let q=d/max(a.x,max(a.y,a.z));let f=select(select(2.,1.,a.y>=a.z),0.,a.x>=max(a.y,a.z));let uv=select(select(q.xy,q.xz,f==1.),q.yz,f==0.);var o=vec3f(0.);
 for(var l=0;l<5;l++){let n=array<f32,5>(14.,34.,72.,130.,210.)[l];let p=uv*n+F.wx[3].w*37.;let c=floor(p);let h=hash3(vec3f(c,f*7.+f32(l)*31.+select(0.,3.,d.z*q.z<0.)));if(h.x>array<f32,5>(.08,.09,.12,.20,.32)[l]*(1.+1.3*band*step(1.5,f32(l)))){continue;}let g=hash3(vec3f(c+17.,f+f32(l)*5.));let e=(p-c-.5-(g.xy-.5)*.8)/n;let m=pow(h.y,array<f32,5>(2.6,5.,5.,4.,3.)[l])*array<f32,5>(1.,.60,.34,.20,.13)[l];let r=max(px*(.52+.42*m),.00042);let k=exp(-dot(e,e)/(r*r));let tw=1.-.55*exp(-max(d.z,0.)*6.)*(.5+.5*sin(F.t.x*(4.+8.*h.z)+h.y*50.));
  o+=mix(mix(vec3f(1.,.74,.48),vec3f(1.,.95,.88),smoothstep(0.,.45,h.z)),vec3f(.62,.76,1.),smoothstep(.55,1.,h.z))*k*m*tw*min(1.,(.0010*.0010)/(r*r)*1.5);}return o;}
// the Milky Way: a broad pale band, in it a heart of gold and rose, cut through by lanes of dark dust
fn milky(d:vec3f)->vec4f{let n=skyN();let t=dot(d,n);let e1=normalize(cross(n,vec3f(0.,0.,1.)));let e2=cross(n,e1);let u=vec2f(atan2(dot(d,e2),dot(d,e1)),t);let wide=exp(-t*t*13.);if(wide<.015){return vec4f(0.);}let w0=fb2(u*vec2f(2.2,5.)+4.+F.wx[3].w*9.);let tt=t+(w0-.5)*.16;let core=exp(-tt*tt*58.);let c=fb2(u*vec2f(4.3,11.)+w0*2.2+1.);let f=fb2(u*vec2f(13.,30.)+c*3.);let lane=smoothstep(.44,.66,fb2(u*vec2f(5.1,15.)+vec2f(w0*3.,8.)))*exp(-tt*tt*110.);let heart=.45+.55*smoothstep(-.5,.7,cos(u.x-.6-F.wx[3].w*2.));
 let v=(wide*.30*(.45+.9*c)+core*(.30+1.25*c)*(.55+.9*f)*(.45+.95*heart))*(1.-.86*lane);let col=mix(vec3f(.34,.42,.86),mix(vec3f(.95,.50,.44),vec3f(1.,.56,.17),smoothstep(.30,.62,f+.25*c)),sat(core*1.7*heart));return vec4f(col*v,wide);}
// the moon, its seas and its rays, and the light it spreads in the air. in some nights it is not full
fn moon(d:vec3f,cs:f32)->vec3f{let R=.0165;let a=acos(clamp(cs,-1.,1.));var o=vec3f(.62,.78,1.10)*(.010*exp(-a*7.)+.040*exp(-a*24.)+.16*exp(-a*95.));if(a<R*1.05){let x=normalize(cross(F.sun.xyz,vec3f(0.,0.,1.)));let y=cross(x,F.sun.xyz);let p=vec2f(dot(d,x),dot(d,y))/R;let l=length(p);let z=sqrt(max(1.-l*l,0.));let sea=smoothstep(.38,.62,fb2(p*1.55+vec2f(3.1,7.4))*.75+.25*fb2(p*3.7+9.));let cr=fb2(p*9.+2.);let hl=length(p-vec2f(-.18,-.62));let ray=smoothstep(.30,.0,hl)*.35+.18*smoothstep(.62,.80,vn2(vec2f(atan2(p.y+.62,p.x+.18)*5.,3.)))*smoothstep(1.3,.1,hl);
  let ph=mix(.15,1.,fract(F.wx[3].w*7.3));let lit=smoothstep(-.10,.16,z*ph+p.x*sqrt(max(1.-ph*ph,0.)));o+=vec3f(1.,.975,.91)*(1.-smoothstep(.965,1.02,l))*lit*(1.-.52*sea+ray)*(.80+.40*cr)*2.6;}return o;}
`;
// F.wx[3]: how deep water stands, how much of the night it is (0 to 1, a little of it on an evening), mist a metre, and what this ride's sky is drawn from. so the time of day can change while one rides
export function timed(name,s){const swap=(a,b)=>{if(!s.includes(a))throw new Error('times: not in the shaders ('+name+'): '+a);s=s.replace(a,()=>b)};
  if(s.includes('fn fog(c:vec3f,P:vec3f)->vec3f{')){
    // by night eyes see hardly any colour but where a lamp shines, and the shade is black. mist lies in the hollows of a morning
    swap('let k=1.-exp(-e','let mn_=vn2(P.xy*.0065+vec2f(F.t.x*.012,0.));let mst_=F.wx[3].z*max(d-25.,0.)*min(exp(-(P.z-F.cam.z+14.)/38.),4.)*(.35+1.3*mn_);let k=1.-exp(-mst_-e');
    swap('fn fog(c:vec3f,P:vec3f)->vec3f{','fn dk()->f32{return smoothstep(.15,1.,F.wx[3].y);}\nfn fog(c0_:vec3f,P:vec3f)->vec3f{var c=c0_;let n_=dk();if(F.wx[3].y>.01){let l0_=dot(c0_,vec3f(.2126,.7152,.0722));let up_=max(dot(env(vec3f(0.,0.,1.),0),vec3f(.2126,.7152,.0722)),1e-5);let k0_=smoothstep(.24,.80,l0_/up_);let x_=l0_/up_;let toe=x_/(x_+.045);c=mix(c0_,mix(mix(l0_*vec3f(.66,.90,1.42),c0_,.38),c0_,k0_)*mix(toe,1.,k0_),n_)+c0_*beams(P)*mix(.10,1.,n_)*sat(F.wx[3].y*9.);}');
    swap('var hz=sky(','var hz=mix(vec3f(1.),vec3f(.56,.66,.86)*.105,n_)*sky(');s+=NIGHT}
  // the moon does not dazzle as the sun does
  if(name==='post')swap('let E=F.sunE.rgb;if(o.sn.z>0.)','let E=F.sunE.rgb*mix(1.,.035,smoothstep(.15,1.,F.wx[3].y));if(o.sn.z>0.)');
  if(name==='world'){
    swap('c+=F.sunE.rgb*disc*900.;','let n_=dk();if(n_>.002){let up=smoothstep(-.005,.10,d.z);let clear_=(1.-.97*F.wx[1].x)*n_;let b_=lum3(sky(vec3f(0.,0.,1.)));let veil=nclouds(d);let mw=milky(d);let glow=1.-.85*exp(-acos(clamp(cs,-1.,1.))*4.5);c+=(stars(d,length(F.cU.xyz)*F.res.w*2.,mw.w)*52.+mw.rgb*1.15)*b_*up*clear_*(1.-veil.x)*glow;c+=moon(d,cs)*b_*15.*mix(1.,.08,F.wx[1].x)*mix(1.,.30,veil.x)*n_;c+=veil.yzw*b_*clear_;}c+=F.sunE.rgb*disc*900.*(1.-n_);');
    swap('var c=sky(vec3f(d.xy,max(d.z,.0)));','var c=sky(vec3f(d.xy,max(d.z,.0)));{let n_=dk();let l_=lum3(c);let deep_=l_*mix(vec3f(.092,.125,.235),vec3f(.020,.027,.068),smoothstep(-.02,.50,d.z));c=mix(c,deep_*(1.+3.2*F.wx[1].x),n_);}');
    swap('return sky(R0)*exp2(','return mix(vec3f(1.),vec3f(.050,.068,.125),dk())*sky(R0)*exp2(');
    // the lamps of the cars burn
    swap('+vec3f(1.,.84,.60)*(5.5*hot','+mix(vec3f(1.,.84,.60),vec3f(1.,.92,.78),lampOn_())*(5.5*hot');swap('(5.5*hot+.42*halo+.05)*pow(sat(-D0.y),5.)*E.g*.15;','mix((5.5*hot+.42*halo+.05)*pow(sat(-D0.y),5.)*E.g*.15,(150.*hot+60.*halo+22.)*(.18+.82*sat(-D0.y)*sat(-D0.y))*smoothstep(0.,.25,-D0.y)*up0()*lampFar_(distance(F.cam.xyz,o.w)),lampOn_());');
    swap('emi=(vec3f(1.,.040,.012)*(.012*bowl+stp*','emi=vec3f(1.,.045,.015)*lampOn_()*up0()*(5.*bowl+14.*exp(-l2/.0013))*mix(1.,.42,dk())*(1.+1.6*stp)*(1.-am)*(1.-wh)*rb*sat(dot(normalize(o.n),V)*1.6)*min(lampFar_(distance(F.cam.xyz,o.w)),11.)*.45+(vec3f(1.,.040,.012)*(.012*bowl+stp*');
    s+='\n// thin clouds that drift before the stars and shine where the moon stands behind them. x: how much they hide, yzw: their light\nfn nclouds(d:vec3f)->vec4f{let am=smoothstep(.30,.95,fract(F.wx[3].w*3.7));if(am<.01||d.z<=0.){return vec4f(0.);}let q=d.xy/(d.z+.16)*.85-F.wx[2].xy*1.6+F.wx[3].w*20.;let n=fb2(q)*.62+fb2(q*2.7+3.)*.38;let k=smoothstep(.66-.26*am,.90-.22*am,n)*smoothstep(0.,.07,d.z);let a=acos(clamp(dot(d,F.sun.xyz),-1.,1.));let ed=k*(1.-k)*4.;return vec4f(k*.88,k*mix(vec3f(.030,.040,.075),vec3f(.62,.72,.92),.055+.75*exp(-a*4.2))*(.45+.8*ed*exp(-a*2.)));}';
    if(s.includes('fn town(o:VO)->FO{')){// lit rooms: two windows in five, each house with its own lamps, curtains drawn in some
      swap(' var fo:FO;fo.v=vel(o,1.-.5*close(o.w),shr(am,c_));',' let on0=sat(F.wx[3].y*9.);if(on0>.01&&(gl>.02||(c>15.5&&c<16.5))){let f_=select(vec2f(floor(m/2.4)),floor(uv)+floor(o.w.z/2.9),c>15.5);let hh=h21(f_*1.7+vec2f(id*.37,5.1));let on_=step(hh,.40)*on0;let cu=.45+.55*vn2(m*vec2f(3.,1.1)+id);let tone=mix(vec3f(1.,.50,.15),vec3f(1.,.72,.40),h21(f_+vec2f(id,9.)));c_+=tone*on_*cu*up0()*mix(2.2,5.0,h21(f_*3.1+id))*mix(.60,1.,dk())*select(gl,gl+.35*step(abs(fract(uv.x)-.5),.3)*step(abs(fract(uv.y)-.5),.34),c>15.5);}\n var fo:FO;fo.v=vel(o,1.-.5*close(o.w),shr(am,c_));')}
    // the lamps along the street: a post, an arm and a head of glass that shines
    swap('else if(abs(o.a.z-9.5)<.1){m.alb=plate(','else if(abs(o.a.z-9.8)<.04){m.alb=vec3f(.9);lampg=vec3f(1.,.56,.21)*up0()*30.*sat(F.wx[3].y*9.);} else if(abs(o.a.z-9.5)<.1){m.alb=plate(');swap('var glow=1.;var wd=0.;','var glow=1.;var wd=0.;var lampg=vec3f(0.);');swap('envB(m.f0,m.rough,nv)*.8;fo.v=vel(o,1.,shr(am,c));','envB(m.f0,m.rough,nv)*.8+lampg+m.alb*thrown(o.w)*step(2.,glow);fo.v=vel(o,1.,shr(am,c));');
  }
  return s}
// a street lamp: post, arm, head. ten numbers a point, as all shapes that stand in many places
export function lampShape(){const V=[],I=[],box=(x0,y0,z0,x1,y1,z1,c)=>{for(const[a,n]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const b=V.length/10,N=[0,0,0];N[a]=n;const u=(a+1)%3,v=(a+2)%3,lo=[x0,y0,z0],hi=[x1,y1,z1];for(const[p,q]of[[0,0],[1,0],[1,1],[0,1]]){const P=[0,0,0];P[a]=n>0?hi[a]:lo[a];P[u]=p?hi[u]:lo[u];P[v]=q?hi[v]:lo[v];V.push(...P,...N,...c)}n>0?I.push(b,b+1,b+2,b,b+2,b+3):I.push(b,b+2,b+1,b,b+3,b+2)}},g=[.09,.10,9,.10];box(-.06,-.06,-.3,.06,.06,5.8,g);box(-.035,-.05,5.62,.035,1.25,5.72,g);box(-.13,1.0,5.60,.13,1.72,5.74,g);box(-.10,1.05,5.565,.10,1.68,5.60,[1,1,9.8,1]);return{V:new Float32Array(V),I:new Uint32Array(I)}}
