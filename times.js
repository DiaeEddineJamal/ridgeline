// The time of day a road is ridden at. 'day' is the light every road was built with, a low sun in the late afternoon. For the others the sun, or the moon, stands somewhere else, and all light was worked out again (build/times.mjs); what they need beside it lies in assets-<road>-<time>.
// roads: sun: compass direction and height in degrees. sky: the scanned sky (Poly Haven, CC0). light: how much its light outweighs that of the sky, and its colour. grade: what is done to the colours of the scan. lamps: how bright the lamps along the houses are
const M=(sun,sky,o={})=>({sun,sky,light:{outweigh:1.05,warm:[1,.77,.52],grade:'fresh',...o}}),E=(sun,sky,o={})=>({sun,sky,light:{outweigh:.95,warm:[1,.47,.15],grade:'amber',...o}}),N=(sun,lamps=0)=>({sun,sky:'qwantani_night_puresky',lamps,light:{outweigh:1.0,warm:[.72,.88,1.12],grade:'moon'}});
export const TIMES={
  day:{word:'Late afternoon',note:'The low sun these roads were made with.'},
  morning:{ev:1.04,fog:.00030,word:'Morning',note:'Fresh light, dew and mist in the hollows.',roads:{coast:M([118,13],'evening_road_01_puresky'),canyon:M([118,14],'evening_road_01_puresky'),taghazout:M([102,14],'scythian_tombs_puresky'),agadir:M([98,14],'evening_road_01_puresky'),khenifra:M([108,16],'evening_road_01_puresky')}},
  evening:{ev:.94,fog:.00007,word:'Evening',note:'An amber sky, and the sun about to set.',roads:{coast:E([31,3.6],'belfast_sunset_puresky'),canyon:E([31,4.2],'industrial_sunset_02_puresky'),taghazout:E([256,4.5],'industrial_sunset_02_puresky'),agadir:E([264,4.5],'belfast_sunset_puresky'),khenifra:E([250,7],'belfast_sunset_puresky')}},
  night:{ev:.40,dark:true,fog:.00006,word:'Night',note:'Moon and stars. Cars have their lights on.',roads:{coast:N([40,27]),canyon:N([40,34]),taghazout:N([238,30],150),agadir:N([246,28],150),khenifra:N([215,38])}}};
const KEY='low-sun-time';let pick=null;
export const time=()=>pick??=(()=>{try{const q=new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)).get('time');if(TIMES[q])return q}catch(e){}try{const k=localStorage.getItem(KEY);if(TIMES[k])return k}catch(e){}return'day'})();
export const chooseTime=k=>{pick=k;try{const u=new URL(location.href);if(u.searchParams.has('time')){u.searchParams.delete('time');history.replaceState(null,'',u)}}catch(e){}try{localStorage.setItem(KEY,k)}catch(e){}};

// ---------- what the time adds to the pictures (put into the shaders of every road, main.js)
const NIGHT=`
// at night. a lamp's cone from p along f: strongest in its middle, and lying longer on the road the farther it reaches
fn cone(P:vec3f,p:vec3f,f:vec3f,wide:f32,far:f32)->f32{let v=P-p;let d2=dot(v,v);if(d2>far*far){return 0.;}let d=sqrt(d2);let c=dot(v,f)/max(d,.01);return smoothstep(wide,mix(wide,1.,.62),c)*(1.-d2/(far*far))*(1.-d2/(far*far))/(1.+d2*.010);}
// the headlights of the cars, their red lights behind, and the lamp on the rider's helmet. how much brighter than by the moon alone they make what stands at P
fn beams(P:vec3f)->vec3f{var o=vec3f(0.);for(var i=0;i<3;i++){let a=F.carA[i];if(a.z<-9e3){continue;}let v=P-a.xyz;if(dot(v,v)>4900.){continue;}let g=F.carC[i].w;let f=vec3f(sin(a.w),cos(a.w),g);let r=vec3f(f.y,-f.x,0.);let u=vec3f(0.,0.,.70);
  for(var k=0;k<2;k++){let s=f32(k)*2.-1.;o+=vec3f(1.,.86,.62)*7.5*cone(P,a.xyz+f*2.35+r*.61*s+u,normalize(f+vec3f(0.,0.,-.045)+r*.03*s),.915,62.);}
  let b=a.xyz-f*2.3+u;let w=P-b;let d=dot(w,w);o+=vec3f(1.,.03,.012)*.85*exp(-d*.13)*sat(.35-dot(w,f)*.5)*select(1.,2.6,F.carC[i].x>1.5);}
 let h=F.rm[3].xyz+vec3f(0.,0.,1.25);let t=normalize(vec3f(F.cF.xy,0.)+vec3f(0.,0.,-.16));o+=vec3f(1.,.93,.80)*2.4*cone(P,h,t,.80,46.);return o;}
fn hash3(p:vec3f)->vec3f{var q=fract(p*vec3f(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yxx)*q.zyx);}
// stars: some thousand, each with its own brightness and colour, twinkling more the lower they stand. up: how much of a dot of the picture one is
fn stars(d:vec3f,px:f32)->vec3f{let a=abs(d);var q=d/max(a.x,max(a.y,a.z));let f=select(select(2.,1.,a.y>=a.z),0.,a.x>=max(a.y,a.z));let uv=select(select(q.xy,q.xz,f==1.),q.yz,f==0.);var o=vec3f(0.);
 for(var l=0;l<3;l++){let n=array<f32,3>(26.,58.,110.)[l];let p=uv*n;let c=floor(p);let h=hash3(vec3f(c,f*7.+f32(l)*31.+select(0.,3.,d.z*q.z<0.)));if(h.x>array<f32,3>(.20,.26,.34)[l]){continue;}let g=hash3(vec3f(c+17.,f+f32(l)*5.));let e=(p-c-.5-(g.xy-.5)*.7)/n;let r=max(px*.62,.00055);let k=exp(-dot(e,e)/(r*r));let m=pow(h.y,array<f32,3>(3.,4.,5.)[l])*array<f32,3>(1.,.42,.17)[l];let tw=1.-.45*exp(-d.z*5.)*(.5+.5*sin(F.t.x*(5.+7.*h.z)+h.y*50.));
  o+=mix(vec3f(1.,.80,.58),vec3f(.66,.80,1.),h.z)*k*m*tw*min(1.,(.0011*.0011)/(r*r)*1.3);}return o;}
// the band of the Milky Way across the sky, with dark lanes in it
fn milky(d:vec3f)->vec3f{let n=normalize(vec3f(.62,.30,.72));let t=dot(d,n);let u=vec2f(atan2(dot(d,vec3f(-.43,.90,0.)),dot(d,normalize(vec3f(-.62,-.30,.72)))),t);let b=exp(-t*t*26.);if(b<.01){return vec3f(0.);}let c=fb2(u*vec2f(3.1,7.)+4.);let k=fb2(u*vec2f(6.3,17.)+c*2.+9.);let v=b*smoothstep(.28,.80,c)*(1.-.80*smoothstep(.50,.72,k)*exp(-t*t*160.));return mix(vec3f(.60,.72,1.),vec3f(1.,.84,.70),exp(-t*t*90.)*.7)*v;}
fn moon(d:vec3f,cs:f32)->vec3f{let R=.0125;let a=acos(clamp(cs,-1.,1.));var o=vec3f(.72,.88,1.12)*(.030*exp(-a*9.)+.16*exp(-a*46.));if(a<R*1.06){let x=normalize(cross(F.sun.xyz,vec3f(0.,0.,1.)));let y=cross(x,F.sun.xyz);let p=vec2f(dot(d,x),dot(d,y))/R;let l=length(p);let sea=smoothstep(.40,.64,fb2(p*1.7+vec2f(3.1,7.4)));let cr=fb2(p*7.+2.);o+=vec3f(1.,.98,.92)*(1.-smoothstep(.97,1.03,l))*(1.-.46*sea)*(.82+.36*cr)*(1.-.22*l*l)*3.2;}return o;}
`;
export function timed(name,s,time){const T=TIMES[time];if(!T||time==='day')return s;const swap=(a,b)=>{if(!s.includes(a))throw new Error('times: not in the shaders ('+name+'): '+a);s=s.replace(a,()=>b)};
  if(s.includes('fn fog(c:vec3f,P:vec3f)->vec3f{')){
    // mist lies in the hollows of a morning, a thin one hangs over the land at the other times
    swap('let k=1.-exp(-e','let mn_=vn2(P.xy*.0065+vec2f(F.t.x*.012,0.));let mst_='+T.fog.toFixed(6)+'*max(d-25.,0.)*min(exp(-(P.z-F.cam.z+14.)/38.),4.)*(.35+1.3*mn_);let k=1.-exp(-mst_-e');
    if(T.dark){swap('fn fog(c:vec3f,P:vec3f)->vec3f{','fn fog(c0_:vec3f,P:vec3f)->vec3f{let l0_=dot(c0_,vec3f(.2126,.7152,.0722));let k0_=smoothstep(.24,.80,l0_/max(dot(env(vec3f(0.,0.,1.),0),vec3f(.2126,.7152,.0722)),1e-5));let c=mix(mix(l0_*vec3f(.74,.94,1.30),c0_,.42),c0_,k0_)+c0_*beams(P);');swap('var hz=sky(','var hz=vec3f(.62,.70,.80)*.17*sky(');s+=NIGHT}}
  if(name==='world'&&T.dark){
    swap('c+=F.sunE.rgb*disc*900.;','{let up=sat(d.z*3.2);let clear_=1.-.97*F.wx[1].x;let b_=lum3(sky(vec3f(0.,0.,1.)));c+=(stars(d,length(F.cU.xyz)*F.res.w*2.)*42.+milky(d)*.20)*b_*up*clear_*(1.-exp(-acos(clamp(cs,-1.,1.))*5.));c+=moon(d,cs)*b_*17.*mix(1.,.10,F.wx[1].x);}');
    swap('var c=sky(vec3f(d.xy,max(d.z,.0)));','var c=sky(vec3f(d.xy,max(d.z,.0)));c=mix(vec3f(lum3(c)),c,.72)*mix(vec3f(.150,.165,.175),vec3f(.060,.066,.072),smoothstep(.0,.55,d.z));');swap('return sky(R0)*exp2(','return .15*sky(R0)*exp2(');
    // the lamps of the cars burn
    swap('(5.5*hot+.42*halo+.05)*pow(sat(-D0.y),5.)*E.g*.15;','(60.*hot+14.*halo+3.)*pow(sat(-D0.y),2.)*NLIT;');swap('emi=(vec3f(1.,.040,.012)*(.012*bowl+stp*','emi=(vec3f(1.,.040,.012)*(.012*bowl+NRED*bowl+stp*');s=s.replace('fn sat(x:f32)','const NLIT=.55;const NRED=.9;\nfn sat(x:f32)');
    // a star behind the lens: the sun's place in the picture is the moon's now
    if(s.includes('fn town(o:VO)->FO{')){// lit rooms: two windows in five, each house with its own lamps, curtains drawn in some
      swap(' var fo:FO;fo.v=vel(o,1.-.5*close(o.w),shr(am,c_));',' if(gl>.02||(c>15.5&&c<16.5)){let f_=select(vec2f(floor(m/2.4)),floor(uv)+floor(o.w.z/2.9),c>15.5);let hh=h21(f_*1.7+vec2f(id*.37,5.1));let on_=step(hh,.44);let cu=.45+.55*vn2(m*vec2f(3.,1.1)+id);let tone=mix(vec3f(1.,.56,.20),vec3f(1.,.76,.46),h21(f_+vec2f(id,9.)));c_+=tone*on_*cu*up0()*mix(3.4,7.5,h21(f_*3.1+id))*select(gl,gl+.35*step(abs(fract(uv.x)-.5),.3)*step(abs(fract(uv.y)-.5),.34),c>15.5);}\n var fo:FO;fo.v=vel(o,1.-.5*close(o.w),shr(am,c_));')}
    // the lamps along the street: a post, an arm and a head of glass that shines
    swap('else if(abs(o.a.z-9.5)<.1){m.alb=plate(','else if(abs(o.a.z-9.8)<.04){m.alb=vec3f(.9);lampg=vec3f(1.,.62,.27)*up0()*30.;} else if(abs(o.a.z-9.5)<.1){m.alb=plate(');swap('var glow=1.;var wd=0.;','var glow=1.;var wd=0.;var lampg=vec3f(0.);');swap('envB(m.f0,m.rough,nv)*.8;fo.v=vel(o,1.,shr(am,c));','envB(m.f0,m.rough,nv)*.8+lampg;fo.v=vel(o,1.,shr(am,c));');
  }
  return s}
// a street lamp: post, arm, head. ten numbers a point, as all shapes that stand in many places
export function lampShape(){const V=[],I=[],box=(x0,y0,z0,x1,y1,z1,c)=>{for(const[a,n]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const b=V.length/10,N=[0,0,0];N[a]=n;const u=(a+1)%3,v=(a+2)%3,lo=[x0,y0,z0],hi=[x1,y1,z1];for(const[p,q]of[[0,0],[1,0],[1,1],[0,1]]){const P=[0,0,0];P[a]=n>0?hi[a]:lo[a];P[u]=p?hi[u]:lo[u];P[v]=q?hi[v]:lo[v];V.push(...P,...N,...c)}n>0?I.push(b,b+1,b+2,b,b+2,b+3):I.push(b,b+2,b+1,b,b+3,b+2)}},g=[.09,.10,9,.10];box(-.06,-.06,-.3,.06,.06,5.8,g);box(-.035,-.05,5.62,.035,1.25,5.72,g);box(-.13,1.0,5.60,.13,1.72,5.74,g);box(-.10,1.05,5.565,.10,1.68,5.60,[1,1,9.8,1]);return{V:new Float32Array(V),I:new Uint32Array(I)}}
