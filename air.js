// What the real roads have beyond the coast and the canyon: wind that bends whole trees, plants that dissolve instead of popping (woods.js), clouds, rain, wet ground and water on the lens (weather.js says how much of each, F.wx).
//   F.wx[0]: which way the wind blows and how hard (x, y), then how strong the sun still comes through a gap, then how wet everything is.   F.wx[1]: clouds before the sun, water on the lens, haze a metre, rain that falls.   F.wx[2]: metres the clouds have gone (x, y), how far the wood is real trees, lightning
import {WAKE} from './splash.js';
import {glass} from './glass.js';
const swapper=(where,s)=>[(a,b)=>{if(!s.includes(a))throw new Error(`air: not in the shaders (${where}): `+a);s=s.replace(a,()=>b)},()=>s];
const SKY=`
fn nit()->f32{return smoothstep(.15,1.,F.wx[3].y);}
fn sky(d:vec3f)->vec3f{let c=sky0(d);let k=F.wx[1].x;if(k<=.001){return c;}return mix(c,mix(vec3f(.215,.222,.232)*(.80+.70*sat(d.z*1.15+.05)),c*.42,.07)*mix(1.,.30,nit())*(1.+mix(3.,14.,nit())*F.wx[2].w),k*.95);}
fn env(d:vec3f,l:i32)->vec3f{let c=env0(d,l);let k=F.wx[1].x;if(k<=.001){return c;}let lu=dot(c,vec3f(.2126,.7152,.0722));return mix(c,mix(vec3f(lu)*vec3f(1.01,1.,.985),c,.30)*.40/(lu+.24)*mix(1.,.42,nit())*(1.+mix(2.6,12.,nit())*F.wx[2].w),k*.94);}
// where water stands: shallow hollows of the road, a few metres wide, and a film everywhere else. they fill as the road gets wet: a puddle grows from its middle and always has a clear edge
fn pool(p:vec2f)->f32{let w=F.wx[0].w;let lv=mix(.72,.535,smoothstep(.20,.85,w))-.06*(F.wx[3].x-1.);return smoothstep(lv,lv+.035,vn2(p*.23+4.)*.58+vn2(p*.71+9.)*.32+vn2(p*2.9+2.)*.10)*smoothstep(.25,.45,w);}
// how much of what it mirrors water throws back: a film over stones little, for most of them stand out of it, a puddle all
fn sheen(nv:f32,pl:f32)->f32{return (.02+.98*pow(1.-nv,mix(5.,4.2,pl)))*mix(.52,1.,pl);}
${WAKE}
// rings where drops strike: each cell has one that spreads and dies. xy: how the water leans
fn rings(p:vec2f,t:f32)->vec2f{var o=vec2f(0.);for(var l=0;l<3;l++){let q=p*(3.4+1.3*f32(l))+f32(l)*17.3;let c=floor(q);let h=h21(c+f32(l)*3.1);let u=fract(t*(1.15+.5*h)+h*7.);let k=floor(t*(1.15+.5*h)+h*7.);let e=q-c-.5-(vec2f(h21(c+k*1.7+1.),h21(c+k*2.3+5.))-.5)*.5;let r=length(e);let w=r-u*.52;o+=e/max(r,.01)*sin(w*42.)*exp(-w*w*260.)*(1.-u)*(1.-u);}return o;}
`;
const WIND=`
fn soaked(a:vec3f,k:f32)->vec3f{let w=k*F.wx[0].w;let l=dot(a,vec3f(.2126,.7152,.0722));return max(mix(vec3f(l),a,1.+.42*w),vec3f(0.))*(1.-.40*w);}
fn wdir()->vec2f{let w=F.wx[0].xy;let l=length(w);return select(vec2f(.80,.60),w/max(l,1e-4),l>.01);}
// what the wind does to a point p of a plant that stands at b: the stem leans with every gust, boughs swing each in its own time, leaves flutter
fn blow(b:vec3f,p:vec3f,t:f32,kind:f32)->vec3f{let st=length(F.wx[0].xy);let dr=wdir();let h=max(p.z-b.z,0.);let g=vn2((b.xy-dr*t*8.)*.035)*.68+vn2((b.xy-dr*t*11.)*.11+7.)*.32;let gs=st*(.30+1.35*smoothstep(.28,.76,g));let ph=dot(b.xy,vec2f(.37,.71));
 let bend=min(gs*(1.+.28*sin(t*1.7+ph))*h*h*.0034,.17*h);let r=length(p.xy-b.xy);let q=dot(p-b,vec3f(.55,.75,.40))+ph;let br=(.007+.050*gs)*min(r,5.)*smoothstep(.15,1.6,h);let a=sin(t*2.3+q);let c=sin(t*3.1+q*1.31+1.);
 var o=vec3f(dr*bend,-bend*bend/max(2.*h,.6));o+=vec3f(dr*(.35+.65*a)+vec2f(-dr.y,dr.x)*.40*c,.62*c-.25*gs)*br;
 if(kind<19.9){let f=(.0035+.017*gs)*min(r+.35,2.2);o+=vec3f(sin(t*10.9+p.x*8.+p.z*5.),cos(t*12.3+p.y*8.+p.z*3.),sin(t*9.7+p.x*5.+p.y*7.))*f;}return o;}
// a thing that is coming or going: the picture has a dot of it here or not. both shapes ask the same dice, so together they fill the picture
fn faded(c:f32,px:vec2f)->bool{let q=round(c*255.);if((q>126.&&q<130.)||q>250.){return false;}let n=noiseT(px+37.);if(q<126.){return n>=q/120.;}return n<(q-135.)/114.;}
`;
// what is missing in the picture, past its edge or on the side of a thing that is turned away, is looked up in the mirror (mirror.js), and of the two the nearer thing counts: grass stands only in the picture, the underside of a board only in the mirror
const MIRROR=glass('under_','textureSampleLevel(aoT,sL,u,l)')+/*wgsl*/`
fn seenAt(p:vec2i)->vec3f{let q=(vec2f(p)+.5)*F.res.zw*2.-1.;return F.cam.xyz+(F.cF.xyz+F.cR.xyz*q.x-F.cU.xyz*q.y)*lz(p);}
@fragment fn fsR(o:SO)->@location(0) vec4f{let px=vec2i(o.p.xy*2.);if(textureLoad(vlT,px,0).z>.008){return vec4f(0.);}let z=lz(px);let kg=F.mirK.y;if(z>select(110.,320.,kg>.003)){return vec4f(0.);}let P=seenAt(px);var N=normalize(cross(seenAt(px+vec2i(2,0))-P,seenAt(px+vec2i(0,2))-P));if(N.z<0.){N=-N;}if(N.z<.80){return vec4f(0.);}
 let V=normalize(F.cam.xyz-P);let pl=pool(P.xy);let wt=F.wx[0].w;let rg=rings(P.xy,F.t.x)*F.wx[1].w*smoothstep(12.,3.,z)*.12+wake_(P)*.20;let wv=(vec2f(vn2(P.xy*2.1+F.t.x*.9),vn2(P.xy*2.1+31.-F.t.x*.8))-.5)*mix(.07,.009,pl);let M=normalize(N+vec3f(wv+rg*pl,0.));let R=reflect(-V,M);if(R.z<=.002){return vec4f(0.);}near_(F.brd.x,.5);let fr=sheen(max(dot(M,V),0.),pl)*wt;if(fr<.012){return vec4f(0.);}
 // the picture is searched only close by when there is a mirror: for the grass at the edge, which the mirror has not got. what stands further off comes from one source, or it would show twice
 let own_=kg>.5;let reach_=select(75.,13.,own_);var t0=0.;var hit=select(-1.,-2.,z>select(110.,60.,own_));let j=noiseT(o.p.xy);var uv=vec2f(0.);let N_=select(26,12,own_);for(var i=0;i<N_&&hit>-1.5;i++){let t=.12+reach_*pow((f32(i)+j)/f32(N_),2.4);let C=F.vpN*vec4f(P+R*t,1.);if(C.w<.06){break;}let q=C.xy/C.w*vec2f(.5,-.5)+.5;if(any(q<vec2f(0.))||any(q>vec2f(1.))){break;}let d=C.w-lz(vec2i(q*F.res.xy));if(d>0.&&d<.35+.22*t){hit=t;break;}t0=t;}
 let rw=mix(.30,.02,pl);let own=envR(normalize(vec3f(R.xy,abs(R.z)+.01+rw*.12)),rw);var c=own;var k=0.;
 if(hit>0.){for(var i=0;i<4;i++){let t=(t0+hit)*.5;let C=F.vpN*vec4f(P+R*t,1.);let q=C.xy/C.w*vec2f(.5,-.5)+.5;if(C.w>lz(vec2i(q*F.res.xy))){hit=t;}else{t0=t;}}
 let C=F.vpN*vec4f(P+R*hit,1.);uv=C.xy/C.w*vec2f(.5,-.5)+.5;let ed=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));c=min(textureLoad(vol,vec2i(uv*F.res.xy),0).rgb,vec3f(mix(6.,14.,nit())));k=smoothstep(0.,.07,ed)*smoothstep(reach_,reach_*.6,hit)*select(smoothstep(110.,70.,z),smoothstep(60.,40.,z),own_);}
 if(kg>.003){// a film over stones throws what it mirrors into long upright streaks: some looks one above the other, each soft. a pool shows it whole, and only there stands the clear sky: a film has the even light of all of it, or the whole road would be blue
  let tall=mix(.17,.004,pl);let wide_=mix(.022,.0025,pl)+length(wv)*.12;let n=select(3,1,pl>.85);var g=vec4f(0.);var near=0.;for(var i=0;i<n;i++){let up=tall*2.*((f32(i)+select(j,.5,n==1))/f32(n)-.25);let q=under_(P,normalize(vec3f(R.xy,max(R.z+up,.004))),max(wide_,tall/f32(n)*.35));let a=q.a*(1.-.85*(1.-pl)*smoothstep(500.,3000.,gone_under_));g+=vec4f(q.rgb*a,a);near+=gone_under_/f32(n);}
  var c2=g.rgb/max(g.a,1e-3);let l2=dot(c2,vec3f(.2126,.7152,.0722));c2=mix(c2,vec3f(l2),(1.-pl)*.8*smoothstep(0.,.20,(c2.b-c2.r)/max(l2,1e-4)));let known=g.a/f32(n)*kg*smoothstep(320.,200.,z);let front=1.-smoothstep(1.25,1.7,near/max(hit,.01));let all_=mix(own,c2,known);c=mix(all_,c,k*(1.-front*known));k=max(k,known);}
 if(k<=0.){return vec4f(0.);}return vec4f((c-own)*fr*select(k,1.,kg>.003),1.);}
// smoothed as far as the film of water is uneven, and only among dots of the road
@fragment fn fsRU(o:SO)->@location(0) vec4f{let px=vec2i(o.p.xy);if(textureLoad(vlT,px,0).z>.008){return vec4f(0.);}let z=lz(px);let mx=vec2i(textureDimensions(vol))-1;let b=o.p.xy*.5;let r=mix(2.6,.35,pool(seenAt(px).xy))*clamp(14./z,.35,1.6);let R=rot2(noiseT(o.p.xy)*6.283);var c=vec3f(0.);var w=0.;for(var i=0;i<7;i++){let q=vec2i(b+R*PD[i]*r*vec2f(.7,mix(1.5,3.4,nit())));if(any(q<vec2i(0))||any(q>mx)){continue;}let e=1./(1.+8.*abs(lz(q*2)-z)/z);c+=textureLoad(vol,q,0).rgb*e;w+=e;}return vec4f(c/max(w,1e-4),0.);}
`;
// The far land of every road. low: how high the floor of the country lies, metres. ridges: heights in degrees of the three furthest chains of mountains, which stand behind everything that is built, and how much they vary. land: between which compass directions (degrees, within a turn round north) they stand, where the rest is sea
// real: the skyline of the place itself (skyline.js), instead of chains that were made up
export function horizon(name,s,{low=0,ridges=null,land=null,real=null}={}){
  if(s.includes('fn sky(d:vec3f)')){const[swap,out]=swapper('common',s);// mountain air: it lies thick in the valleys and thin over the crests, and never swallows a ridge altogether. what it adds is the pale blue grey of the sky low down, a little darker than the sky itself, so that every chain stands out from the one behind it
    swap('*(1.-.62*smoothstep(.30,.95,dot(dir.xy,F.sun.xy)/max(length(dir.xy)*length(F.sun.xy),1e-4)));',`*(1.-.62*smoothstep(.30,.95,dot(dir.xy,F.sun.xy)/max(length(dir.xy)*length(F.sun.xy),1e-4)))*mix(1.,mix(1.5,.46,smoothstep(${low.toFixed(1)},${(low+480).toFixed(1)},P.z))*(1.-.42*smoothstep(2000.,9000.,d)),hi*smoothstep(700.,2400.,d));`);
    swap('hz=mix(hz,dot(hz,vec3f(.2126,.7152,.0722))*vec3f(.90,1.,1.17)','let deep_=hi*smoothstep(900.,3200.,d);hz=mix(hz,dot(hz,vec3f(.2126,.7152,.0722))*mix(vec3f(.90,1.,1.17),vec3f(.80,.835,.95)*mix(.92,1.04,g),deep_)');swap('land*(.66-.34*g))','mix(land*(.66-.34*g),.93-.45*g,deep_))');
    s=out()}
  if(name==='world'){const[swap,out]=swapper('world',s);
    // far slopes: gullies and spurs, woods and clearings, which the coarse shape of the land has not got
    swap('N=normalize(N-cd.yzw*(2.3*veg','{let fr_=smoothstep(900.,2600.,d);if(fr_>.01){let q1=vn2d(o.w.xy*.0041+3.);let q2=vn2d(o.w.xy*.0125+o.w.z*.006+11.);let q3=vn2(o.w.xy*.034);let st_=.35+1.3*smoothstep(.03,.30,1.-G.z);N=normalize(N-vec3f(q1.yz*.50+q2.yz*.34,0.)*fr_*st_);alb*=mix(1.,(.62+.62*smoothstep(.30,.72,q2.x*.6+q1.x*.4))*(.82+.36*q3),fr_);}}N=normalize(N-cd.yzw*(2.3*veg');
    if(real){const u=new Uint32Array(Uint8Array.from(atob(real),c=>c.charCodeAt(0)).buffer);swap('fn vn3(p:vec3f)',`const HZ=array<u32,720>(${[...u].map(v=>v+'u').join()});\nfn chain(z:f32,k:u32)->f32{let x=fract(z/6.2831853+1.)*720.;let i=u32(x)%720u;let a=f32((HZ[i]>>(10u*k))&1023u)/102.3;let b=f32((HZ[(i+1u)%720u]>>(10u*k))&1023u)/102.3;return mix(a,b,fract(x));}\nfn vn3(p:vec3f)`);
      // the lowest row of the scanned sky is drawn out downward there: it goes over into the plain colour of the air
      swap('1280.)),0.).rgb-.5)*3.*','1280.)),0.).rgb-.5)*3.*smoothstep(.06,.19,el2)*');
      swap('let a=acos(clamp(cs,-1.,1.));',`{let e_=el*57.2958;if(e_<9.){let z_=atan2(d.x,d.y);let hz=c;for(var i=0;i<3;i++){let f=f32(i);let t0_=chain(z_,u32(2-i));if(t0_<.03){continue;}let r3=vn2(vec2f(z_*160.,f+8.5));let r4=vn2(vec2f(z_*430.,f+2.5));let top=t0_*(.965+.05*r3+.02*r4);let w_=max(length(F.cU.xyz)*F.res.w*80.,.004);let in_=1.-smoothstep(top-w_,top+w_,e_);let sl_=vn2(vec2f(z_*95.+e_*1.7,e_*1.9+f*3.))*.6+vn2(vec2f(z_*310.-e_*4.,e_*5.+f))*.4;let sd=.80+.40*sl_;let l_=lum3(hz);let k_=.36+.17*f;c=mix(c,mix(hz*vec3f(.93,.96,1.),l_*vec3f(.50,.575,.72)*sd,k_*(.60+.40*smoothstep(0.,top,e_))),in_);}}}let a=acos(clamp(cs,-1.,1.));`)}
    // the furthest chains
    else if(ridges)swap('let a=acos(clamp(cs,-1.,1.));',`{let e_=el*57.2958;if(e_<${(ridges[2]*1.9+1).toFixed(2)}){let z_=atan2(d.x,d.y);let hz=c;let land_=${land?`smoothstep(${((land[1]-land[0])/2/57.2958).toFixed(4)},${((land[1]-land[0])/2/57.2958*.72).toFixed(4)},abs(fract((z_-(${((land[0]+land[1])/2/57.2958).toFixed(4)}))/6.2831853+.5)-.5)*6.2831853)`:'1.'};for(var i=0;i<3;i++){let h0=vec3f(${ridges.map(v=>v.toFixed(2)).join()})[2-i];let f=f32(i);let x=z_*(2.6+2.1*f)+f*7.3;let r1=1.-abs(2.*vn2(vec2f(x,f+.5))-1.);let r2=1.-abs(2.*vn2(vec2f(x*2.7+3.,f+4.5))-1.);let r3=vn2(vec2f(x*9.,f+8.5));let r4=vn2(vec2f(x*31.,f+2.5));let top=h0*land_*(.42+.80*r1*r1+.30*r2+.10*r3+.035*r4);let w_=max(length(F.cU.xyz)*F.res.w*80.,.004);let in_=step(.001,land_)*(1.-smoothstep(top-w_,top+w_,e_));let sd=.90+.20*vn2(vec2f(x*22.+e_*3.,e_*2.2+f*3.));let l_=lum3(hz);let k_=.44+.17*f;c=mix(c,mix(hz*vec3f(.93,.96,1.),l_*vec3f(.50,.575,.72)*sd,k_*(.55+.45*smoothstep(0.,top,e_))),in_);}}}let a=acos(clamp(cs,-1.,1.));`);
    s=out()}
  return s}
// old: the coast and the canyon, whose things say in their last byte how far they lean
export function air(name,s,{mist='',old=false,...far}={}){
  if(s.includes('fn sky(d:vec3f)')){const[swap,out]=swapper('common',s);swap('fn sky(d:vec3f)','fn sky0(d:vec3f)');swap('fn env(d:vec3f,l:i32)','fn env0(d:vec3f,l:i32)');
    // rain and low cloud stand between things: a hundred metres off colours go, at five hundred only shapes are left
    swap('let k=1.-exp(-e);','let k=1.-exp(-e*(1.+1.5*F.wx[1].x)-d*F.wx[1].z*(.55+.45*smoothstep(0.,60.,d))'+(mist?`-(${mist})`:'')+');');
    s=out()+SKY}
  if(name==='world'){const[swap,out]=swapper('world',s);
    // the light stored in every point has the sun's share of the slopes round about in it: under clouds it is evened out
    swap('var o:VO;o.l=l;','var o:VO;let kc=F.wx[1].x;let lc=dot(l.rgb,vec3f(.2126,.7152,.0722));o.l=vec4f(mix(l.rgb,mix(vec3f(lc),l.rgb,.55)*.40/(lc+.24)*mix(1.,.50,nit())*(1.+2.6*F.wx[2].w),kc*.94*(1.-.75*nit()*smoothstep(.45,1.2,lc))),l.w);');
    // ---------- wind
    if(!old)swap('+vec3f((i.i1.w-.50196)*.75*k*(.6+.05*k),(fract(i.i1.y*9.7)-.5)*abs(i.i1.w-.50196)*.5*k,0.)','+vec3f(0.,0.,0.)*k');
    swap('fn gust(P:vec2f)->f32{return smoothstep(.46,.80,vn2((P-vec2f(.80,.60)*F.t.x*7.5)*vec2f(.085,.13))*.72+vn2((P-vec2f(.80,.60)*F.t.x*9.)*.31+5.)*.28);}','fn gust(P:vec2f)->f32{let w=wdir();return smoothstep(.46-.16*length(F.wx[0].xy),.80,vn2((P-w*F.t.x*7.5)*vec2f(.085,.13))*.72+vn2((P-w*F.t.x*9.)*.31+5.)*.28);}');
    swap('var o=vec2f(.80,.60)*g*(.30+.07*sin(F.t.x*9.+P.x*1.3+P.y*.9));','let st_=length(F.wx[0].xy);var o=wdir()*(g*(.30+.07*sin(F.t.x*9.+P.x*1.3+P.y*.9))*(.6+1.5*st_)+.20*st_);');
    swap(' if(v.a.z>9.9&&v.a.z<20.){let k=max(P.z-i.i0.z,0.);P+=vec3f(sin(F.t.x*1.3+i.i0.x*.7)+.4*sin(F.t.x*4.1+P.x*1.7+P.z*2.1),cos(F.t.x*1.1+i.i0.y*.6)+.4*cos(F.t.x*3.7+P.y*1.9),0.)*.0035*k;}',
      ' var was=vec3f(0.);let palm_=abs(v.a.z-8.7)<.15;if((v.a.z>9.9&&v.a.z<39.)||palm_){let k=select(1.,smoothstep(2.6,5.,P.z-i.i0.z),palm_);if(k>0.){let t=F.t.x;let a1=blow(i.i0.xyz,P,t,select(v.a.z,30.,palm_))*k;let b1=blow(i.i0.xyz,P,t-max(F.cU.w,0.),select(v.a.z,30.,palm_))*k;P+=a1;was=b1-a1;}}\n var code='+(old?'.50196':'i.i1.w')+';');
    swap('N=normalize(R*v.n.x*.95+vec3f(0.,0.,v.n.y*1.25-.25)+e*.55);}','N=normalize(R*v.n.x*.95+vec3f(0.,0.,v.n.y*1.25-.25)+e*.55);let t=F.t.x;let a1=blow(i.i0.xyz,P,t,30.);was=blow(i.i0.xyz,P,t-max(F.cU.w,0.),30.)-a1;P+=a1;\n  // near by the real tree stands in its place\n  let wd=F.wx[2].z;if(wd>1.){let d=distance(F.cam.xyz,i.i0.xyz);if(d<wd*.84){P=i.i0.xyz;code=.5;}else if(d<wd){code=(1.+floor(119.*(d-wd*.84)/(wd*.16)))/255.;}}}');
    swap(' return fin(P,N,a,vec3f(i.i1.y,i.i1.z,z),i.l);}',' var o_=fin(P,N,a,vec3f(i.i1.y,i.i1.z,z),vec4f(i.l.xyz,code));o_.q=F.vpP*vec4f(P+was,1.);return o_;}');
    // ---------- nothing pops
    for(const f of['fsRock(o:VO,@builtin(front_facing) ff:bool)->FO{','fsProp(o:VO,@builtin(front_facing) ff:bool)->FO{','fsMisc(o:VO,@builtin(front_facing) ff:bool)->FO{','fsLeaf(o:VO)->FO{','fsTreeZ(o:VO){','fsFarT(o:VO)->FO{'])swap('fn '+f,'fn '+f+'if(faded(o.l.w,o.p.xy)){discard;}');
    swap('let sh=o.l.w;let am=alb*mix(o.l.rgb,env(normalize(S','let sh=o.sd.y;let am=alb*mix(o.l.rgb,env(normalize(S');
    // ---------- clouds
    swap('-.5)*3.);let a=acos(clamp(cs,-1.,1.));','-.5)*3.*(1.-.85*F.wx[1].x));if(F.wx[1].x>.01){let q=d.xy/(max(d.z,0.)+.20)*1.15-F.wx[2].xy;let n=fb2(q)*.62+fb2(q*2.6+n0_(q))*.38;c*=mix(1.,.34+1.16*smoothstep(.24,.74,n),F.wx[1].x*smoothstep(.0,.16,d.z));}let a=acos(clamp(cs,-1.,1.));');
    // ---------- wet ground and leaves: darker, and they shine
    swap(' var bs=0.;var bn=vec3f(0.);',' alb=soaked(alb,1.);\n var bs=0.;var bn=vec3f(0.);');
    swap('var alb=tx*(.86+.30*o.sd.x);','var alb=soaked(tx*(.86+.30*o.sd.x),.85);');
    swap('let ev=envR(reflect(-V,N),.88)*envB(vec3f(.035),.88,nv)*sat(lum3(o.l.rgb)/up0())*oc*.8;','let rg_=mix(.88,.52,F.wx[0].w);let ev=envR(reflect(-V,N),rg_)*envB(vec3f(.035),rg_,nv)*sat(lum3(o.l.rgb)/up0())*oc*.8;');
    // ---------- the road under water: the film closes over the stones, so it darkens, mirrors, and shines the more the flatter one looks along it. pools lie still but for the rings of the drops
    swap('let m=roadAt(su,e,ms,gx,gy,det,h,j);','var m=roadAt(su,e,ms,gx,gy,det,h,j);let wt=F.wx[0].w;let pl_=pool(o.w.xy);let ds_=distance(F.cam.xyz,o.w);var Nw=N0;var rw=.62;if(wt>.01){let nv0=max(dot(N0,V),.02);m.a=mix(m.a,soaked(m.a,1.)*mix(.70,.30,pl_),wt);rw=mix(.62,mix(.30,.02,pl_),wt);let rg=rings(o.w.xy,F.t.x)*F.wx[1].w*smoothstep(16.,4.,ds_)*(1.-smoothstep(.02,.20,ml))+wake_(o.w.xyz)*pl_*.20;Nw=normalize(N0+vec3f((rg*.55*(.35+.65*pl_)+(vec2f(vn2(o.w.xy*2.1+F.t.x*.9),vn2(o.w.xy*2.1+31.-F.t.x*.8))-.5)*.009*pl_+rel*.10*(1.-pl_)),0.));}');
    swap('let ev=envR(normalize(reflect(-V,N0)+vec3f(0.,0.,.10)),.62)*envB(vec3f(.04),.62,max(dot(N0,V),.02))*ao*.45*m.k;c+=ev;','var ev=envR(normalize(reflect(-V,N0)+vec3f(0.,0.,.10)),.62)*envB(vec3f(.04),.62,max(dot(N0,V),.02))*ao*.45*m.k;if(wt>.01){let R=reflect(-V,Nw);let F0=sheen(max(dot(Nw,V),0.),pl_);ev=mix(ev,envR(normalize(vec3f(R.xy,abs(R.z)+.01+rw*.12)),rw)*F0*mix(ao,1.,.3),wt);c+=sunSpec(Nw,V,L,max(rw,.14),vec3f(.02))*E*sh*wt*.7;let ln_=max(sat(F.wx[3].y*9.)*mix(.30,1.,nit()),.12*smoothstep(.30,.65,F.wx[1].x));if(ln_>.01){c+=lampsIn(o.w.xyz,Nw,V,max(rw,.10))*wt*ln_;}}c+=ev;');
    // the hills behind the rain
    swap('N=normalize(N-cd.yzw*(2.3*veg','alb=soaked(alb,.8);N=normalize(N-cd.yzw*(2.3*veg');
    swap('mix(vec3f(lum3(a))*mix(vec3f(1.),vec3f(.93,1.02,.84),lf)','mix(vec3f(lum3(a))*mix(1.,.74,F.wx[0].w)*mix(vec3f(1.),vec3f(.93,1.02,.84),lf)');
    s=out()+WIND+`
// how the lamps of the cars stand mirrored in water at P
fn lampsIn(P:vec3f,N:vec3f,V:vec3f,rg:f32)->vec3f{var o=vec3f(0.);let ref_=lum3(env(vec3f(0.,0.,1.),0));for(var i=0;i<3;i++){let a=F.carA[i];if(a.z<-9e3){continue;}let f=vec3f(sin(a.w),cos(a.w),-F.carC[i].w);let r=vec3f(f.y,-f.x,0.);for(var k=0;k<2;k++){let s=f32(k)*2.-1.;let q=a.xyz+f*2.3+r*.61*s+vec3f(0.,0.,.70)-P;let d=length(q);let l=q/d;let on_=sat(dot(-l,f)*1.6+.15);o+=vec3f(1.,.94,.82)*sunSpec(N,V,l,rg,vec3f(.02))*on_*900./(d*d+30.);let q2=a.xyz-f*2.3+r*.66*s+vec3f(0.,0.,.70)-P;let d2=length(q2);let l2=q2/d2;let red=sunSpec(N,V,l2,max(rg,.26),vec3f(.02)).x*sat(dot(l2,f)*1.6+.15)*60./(d2*d2+20.);o+=vec3f(1.,.07,.035)*red/(1.+red*.35);}}return o*ref_;}
fn n0_(q:vec2f)->vec2f{return vec2f(vn2(q*1.3+3.),vn2(q*1.3+19.))*.8;}`}
  if(name==='post'){const[swap,out]=swapper('post',s);
    // ---------- water on the lens: beads that sit and shrink, and runs that find their way down. each shows the picture behind it upside down, as a drop does
    swap('var uv=.5+(d*k)/vec2f(as_,1.);','var uv=.5+(d*k)/vec2f(as_,1.);let wet_=lens(o.uv,as_,F.t.x,F.wx[1].y);uv=clamp(uv+wet_.xy,vec2f(.002),vec2f(.998));');
    // under rain clouds dark grows darker. by brightness and never by colour: a red past white would come back as green, in a thin line round the glow of a low sun
    swap('let bl=textureSampleLevel(b,s,uv,0.).rgb;c=mix(c,bl,F.ex.y);','let bl=textureSampleLevel(b,s,uv,0.).rgb;c=mix(c,bl,max(F.ex.y,wet_.w));c*=1.+wet_.z;\n {let k=F.wx[1].x;if(k>0.){let l=lum(c);c=max(mix(vec3f(l),c,1.+.16*k),vec3f(0.));let l1=min(lum(c),1.);c*=mix(1.,.5+.5*l1*(3.-2.*l1),.35*k);}\n  let rn=F.wx[1].w;if(rn>.02){c+=sheet(o.uv,as_,F.t.x)*rn*(.13*lum(textureSampleLevel(lo,s,vec2f(.5,.25),0.).rgb)+.02*(1.-smoothstep(.15,1.,F.wx[3].y))+smoothstep(.15,1.,F.wx[3].y)*.55*min(lum(textureSampleLevel(lo,s,uv,0.).rgb),1.5));}}');
    s=out()+`
// rain farther off than the single drops reach: three curtains of fine streaks, each finer and slower than the one before it
fn sheet(uv:vec2f,as_:f32,t:f32)->f32{var o=0.;let w=F.wx[0].xy;let sl=clamp(dot(w,normalize(F.cR.xy+vec2f(1e-5))),-1.,1.)*.30+.05;for(var l=0;l<3;l++){let f=f32(l);let n=44.+38.*f;let p=vec2f((uv.x-.5)*as_*(1.+.12*uv.y)+uv.y*sl,uv.y);let x=p.x*n;let c=floor(x);let h=hv(vec2f(c,f*7.+1.));let y=p.y*(1.15+.55*f)-t*(3.4-.55*f)*(.85+.3*h.x)+h.y*9.;let k=floor(y);let g=hv(vec2f(c+k*3.1,k+f*13.));let u=fract(y);let e=max(fwidth(x)*.7,.03);let ln=1.-smoothstep(.03,.03+e*1.6,abs(fract(x)-.5-(g.x-.5)*.6));o+=ln*step(g.y,.42)*smoothstep(0.,.25,u)*smoothstep(.36,.14,u)*(.60-.13*f)*min(1.,.10/e);}return o;}
fn hv(p:vec2f)->vec3f{var q=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
// xy: where the picture is looked up instead, z: brighter or darker, w: how far out of focus
fn bead(q:vec2f,r_:f32,as_:f32)->vec4f{let r=max(r_,1e-4);let d=length(q);let k=smoothstep(r,r*.80,d);if(k<=0.){return vec4f(0.);}let n=q/r;let up=n.y;return vec4f(-q*vec2f(1./as_,1.)*(2.4+3.*dot(n,n))*k,k*(-.30*smoothstep(.55,1.,d/r)+.30*smoothstep(.15,.85,up)*smoothstep(1.,.6,d/r)-.10*up),k*.10);}
fn lens(uv:vec2f,as_:f32,t:f32,a:f32)->vec4f{if(a<=.004){return vec4f(0.);}let p=uv*vec2f(as_,1.);var o=vec4f(0.);
 for(var l=0;l<3;l++){let n=array<f32,3>(5.5,11.,21.)[l];let g=p*n+f32(l)*7.7;let c=floor(g);let h=hv(c+f32(l)*31.);let T=t*(.10+.12*h.z)+h.x*9.;let h2=hv(c+floor(T)*1.37+f32(l)*11.);let u=fract(T);if(h2.x>a*array<f32,3>(.20,.40,.55)[l]){continue;}
  let r=(.09+.17*h2.y*h2.y)*smoothstep(0.,.035,u)*sqrt(max(1.-smoothstep(.45,1.,u),0.));if(r<.004){continue;}/* a drop that has dried up: nothing may be divided by its size, or all of its cell turns black */var q=(g-c-.5-(h2.yz-.5)*.42);q=q*vec2f(1.+.18*sin(q.y*9.+h.x*9.),.90)/n;let b=bead(q,r/n,as_);if(b.w>o.w){o=b;}}
 // runs
 for(var l=0;l<2;l++){let nx=array<f32,2>(7.,12.)[l];let c=floor(p.x*nx);let h=hv(vec2f(c,f32(l)*5.+2.));if(h.x>a*.55){continue;}let sp=.10+.26*h.y;let y=fract(p.y*.55-t*sp*(.6+.4*sin(t*1.3+h.z*9.)*.3)-h.z*3.);let wob=sin(p.y*17.+h.x*30.)*.10+sin(p.y*41.+h.y*9.)*.04;let x=(fract(p.x*nx)-.5-(h.z-.5)*.35-wob)/nx;let hd=vec2f(x,(y-.12)/.55);let r=(.10+.08*h.z)/nx;let b=bead(vec2f(hd.x,hd.y*.75),r,as_);if(b.w>o.w){o=b;}else if(y<.12&&y>.0){let k=smoothstep(r*.55,r*.2,abs(x))*smoothstep(0.,.11,y)*smoothstep(.12,.10,y);if(k*.06>o.w){o=vec4f(-x*2.2*k,0.,-.04*k,k*.06);}}}
 return o;}`}
  if(name==='dust'&&s.includes('fn lz('))s+=MIRROR;
  return horizon(name,s,far)}
