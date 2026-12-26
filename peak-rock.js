// Rock, woods and far hills of the snow course: what fsSnow (snow.js) draws where no snow can lie. Limestone in beds at several sizes, snow on every ledge, woods as a colour where no trees stand any more, and the shade of trees, houses and mountains out of two maps, so that it reaches as far as one can see.
// after our own study of the far land (render.mjs, ground). how rock breaks through by steepness, bed and rib, and the scan laid on at several sizes: after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (src/world/far.ts)
// what a point of the land carries (o.a): metre of the course, metres across, what it is (5 snow, 5.2 deep snow, 5.4 cliffs, 6 land far off), metres inside the piste
// MAPS go behind the sheets of the snow in tGN, before the last two, which tracks.js counts from the end:  SNOW:[...SHEETS,...MAPS,'snow_piste.jpg','snow_trodden.jpg']
//   map_near  0 to 3, one after the other to the north: 2 km of the course each, a metre a dot, each a little wider than its square so that they overlap. red: how much of the sun falls on the snow, green: how much sky it sees past what stands near by, blue: how much of it lies under boughs
//   map_far   10 km, five metres a dot. red, green: which way the land faces, blue: sun.   map_wood  the same. red: woods, green: rock laid bare by the wind
import {GATE,P_,FLIGHTS} from './peak-mount.js';
import {Path} from './world.js';
export const NT=4,MAPS=[...Array.from({length:NT},(_,i)=>`map_near${i}.jpg`),'map_far.jpg','map_wood.jpg'];
export const NEAR=[-684-32,-200-32,2112],FAR=[300-5120,3400-5120,10240];   // where they begin, how wide they are (build/peak/light.mjs)
const f=(v,n=1)=>v.toFixed(n);
export const ROCK=/*wgsl*/`
const MAP_=SNOW_+6;
struct Rock{alb:vec3f,n:vec3f,k:f32,ao:f32};
fn mapN(p:vec2f,px:f32)->vec4f{let t=clamp(floor((p.y-${f(NEAR[1]+32)})/2048.),0.,${f(NT-1)});let u=(p-vec2f(${f(NEAR[0])},${f(NEAR[1])}+t*2048.))/${f(NEAR[2])};let x=min(u.x,1.-u.x);let y=select(1.,u.y,t<.5);let y2=select(1.,1.-u.y,t>${f(NT-1.5)});let e=min(x,min(y,y2));if(e<=0.){return vec4f(1.,1.,0.,0.);}return vec4f(textureSampleLevel(tGN,sW,u,MAP_+i32(t),clamp(log2(px*f32(textureDimensions(tGN).x)/${f(NEAR[2])}),0.,4.)).rgb,smoothstep(0.,.02,e));}
fn mapF(p:vec2f,l:i32,px:f32)->vec4f{let u=(p-vec2f(${f(FAR[0])},${f(FAR[1])}))/${f(FAR[2])};let e=min(min(u.x,u.y),min(1.-u.x,1.-u.y));if(e<=0.){return vec4f(.5,.5,1.,0.);}return vec4f(textureSampleLevel(tGN,sW,u,MAP_+${NT-1}+l,max(log2(px*f32(textureDimensions(tGN).x)/${f(FAR[2])})+.8,1.3)).rgb,smoothstep(0.,.03,e));}   // never the finest copy: its dots are five metres wide and hold the noise of the packing, which lay over every far slope like scales
// far off the shape comes from the map, which holds more than the few triangles there
fn faceOf(o:VO,px:f32)->vec3f{let G=normalize(o.n);if(o.a.z<5.7){return G;}let m=mapF(o.w.xy,1,px);let h=m.xy*2.-1.;return normalize(mix(G,vec3f(h,sqrt(max(1.-dot(h,h),.02))),m.w*.92));}
// what the maps say about the light: beyond the live shade maps this is the shade of every tree
fn lightOf(o:VO,px:f32)->VO{var q=o;if(o.a.z<5.3){let m=mapN(o.w.xy,px);q.l=vec4f(o.l.rgb*mix(1.,min(m.y*.62+.42,1.),m.w),mix(o.l.w,m.x,m.w));}else if(o.a.z<5.7){q.l=vec4f(max(o.l.rgb,env(normalize(o.n),0)*.42),o.l.w);/* the top of a cliff lies under the edge of the snow and was baked as if shut in: a black strip along every edge */}else{let m=mapF(o.w.xy,1,px);q.l.w=mix(o.l.w,m.z,m.w);}return q;}
fn lay_(l:i32,uv:vec2f,a:vec2f,b:vec2f)->vec4f{let c=gd(l,uv,a,b);return vec4f(c,lum3(c));}
// which: 0 looks along y, 1 along x. a face takes one of the two, dot by dot, where it stands between them: that costs half of blending both
fn rockAt(P:vec3f,G:vec3f,V:vec3f,kind:f32,d:f32,px:f32,j:f32,X:vec3f,Y:vec3f)->Rock{var o:Rock;o.n=G;o.ao=1.;o.k=0.;let far=kind>5.7;let fl=max(length(G.xy),1e-4);let sl=fl/max(G.z,.04);let start=select(select(.52,.70,kind<5.3),.44,far);if(sl<start*.86){return o;}
 let n1=textureSampleLevel(tGN,sW,P.xy/173.+.13,SNOW_+4,max(log2(px*6.),0.)).rg*2.-1.;let n2=textureSampleLevel(tGN,sW,(P.xy+P.z*vec2f(.31,.17))/41.+.57,SNOW_+4,max(log2(px*25.),0.)).rg*2.-1.;
 let ew=smoothstep(-.25,.25,(abs(G.x)-abs(G.y))/fl);let s=step(j*.98+.01,ew);let hor=mix(P.x,P.y,s)+5.*n1.x;let q=-(P.z+.055*P.x-.035*P.y+4.*n1.y);let ha=mix(X.x,X.y,s);let hb=mix(Y.x,Y.y,s);let qa=-(X.z+.055*X.x-.035*X.y);let qb=-(Y.z+.055*Y.x-.035*Y.y);
 let uv=vec2f(hor,q);let a=vec2f(ha,qa);let b=vec2f(hb,qb);
 // the same scan at ever smaller sizes, as far as a dot can show them. each is divided by its own middle, so that they can be multiplied
 var t=1.;var c=vec3f(.33);var rel=vec2f(0.);let T=vec3f(1.-s,s,0.);
 let p2=lay_(2,uv/61.+.3,a/61.,b/61.);t*=mix(1.,p2.w/.113,.72);c=p2.rgb/max(p2.w,.02);let r2=gn(2,uv/61.+.3,a/61.,b/61.);rel+=r2.xy*.75;
 if(far||d>160.){let p1=lay_(2,uv/vec2f(430.,330.),a/vec2f(430.,330.),b/vec2f(430.,330.));t*=mix(1.,p1.w/.113,.80*smoothstep(160.,600.,d));}
 if(px<.9){let k=smoothstep(.9,.25,px);let p3=lay_(4,uv/23.+.6,a/23.,b/23.);t*=mix(1.,p3.w/.16,.75*k);c=mix(c,p3.rgb/max(p3.w,.02),.5);}
 if(px<.16){let k=smoothstep(.16,.045,px);let p4=lay_(2,uv.yx*vec2f(1.,-1.)*0.+uv/7.3+.1,a/7.3,b/7.3);t*=mix(1.,p4.w/.113,.80*k);rel+=gn(2,uv/7.3+.1,a/7.3,b/7.3).xy*1.05*k;}
 if(px<.03){let k=smoothstep(.03,.008,px);let p5=lay_(4,uv/1.9+.4,a/1.9,b/1.9);t*=mix(1.,p5.w/.16,.7*k);rel+=gn(4,uv/1.9+.4,a/1.9,b/1.9).xy*.8*k;}
 let bump=G+T*rel.x*(1.-abs(dot(G,T))*.5)+vec3f(0.,0.,1.)*rel.y*fl;o.n=normalize(bump);
 // snow: on whatever is flat enough, held longest in the hollows of the wall and on its ledges, torn at the edge
 let str=(textureSampleLevel(tGN,sW,vec2f(n1.x*.3,q/9.5/3.),SNOW_+4,max(log2(px*36.),0.)).b*2.-1.);let bare=smoothstep(start,start*1.75,sl+str*.20+n1.x*.13+n2.x*.13);
 let flat=max(G.z,mix(G.z,o.n.z,smoothstep(1.2,.2,px)*.85));let ledge=clamp((p2.w/.113-1.12)*.8,-.3,.7);let cover=mix(.10,1.,1.-bare)+n2.y*.17+str*.10*bare+ledge*.42*bare+smoothstep(.40,.86,flat)*.62*bare;let soft_=.07+.17*smoothstep(1.5,9.,px);let snow=smoothstep(.47-soft_,.47+soft_,cover);/* from kilometres away a dot holds ledge and snow both: with a hard edge the far walls were sprinkled with white */
 let tone=smoothstep(-.4,.5,n1.y+str*.4);let tt=clamp(pow(max(t,.02),1.34),.13,2.1)*.88;
 o.alb=mix(vec3f(.186,.150,.112),vec3f(.300,.262,.212),tone)*mix(vec3f(1.),c*vec3f(.62,1.02,1.45),.32)*tt;
 // damp under what lies on it, ochre and black where water has run down
 let run=textureSampleLevel(tGN,sW,vec2f(hor/19.,q/260.),SNOW_+4,max(log2(px*50.),0.)).rg;o.alb*=mix(vec3f(1.),vec3f(.52,.50,.50),smoothstep(.62,.80,run.x)*.75);o.alb=mix(o.alb,o.alb*vec3f(1.35,1.02,.62),smoothstep(.60,.78,run.y)*.55);o.alb*=1.-.34*smoothstep(.20,.40,cover)*(1.-snow);
 o.ao=clamp(.60+.42*min(tt,1.),.4,1.);o.k=1.-snow;return o;}
// woods seen from afar: crowns against snow, a colour where they run together. w: how thick
fn woodAt(P:vec3f,w:f32,px:f32)->vec2f{if(w<.03){return vec2f(0.);}let near=smoothstep(6.,1.6,px);var a=vec2f(.5);if(near>0.){a=mix(a,nz_(P.xy,31.,.2,vec2f(px,0.),vec2f(0.,px)).rg,near);}/* crowns no larger than a dot, the same every 31 m, were white crumbs all over the valley */let g_=nz_(P.xy,430.,.6,vec2f(px,0.),vec2f(0.,px)).rg-.5;let cr=a.x*.62+a.y*.38;let q=w*1.10+(cr-.5)*.7;return vec2f(mix(smoothstep(mix(.15,.02,smoothstep(1.2,5.,px)),mix(.62,.72,smoothstep(1.2,5.,px)),w+(a.x-.5)*.3+g_.x*.34),smoothstep(.46,.60,q),near),cr);}
fn landAt(o:VO,P:vec3f,G:vec3f,V:vec3f,d:f32,px:f32,j:f32,bl:f32,uw:vec3f,X:vec3f,Y:vec3f)->Snow{var r=rockAt(P,G,V,o.a.z,d,px,j,X,Y);var q:Snow;
 // a bank beside the piste is snow through and through, however steep: only here and there the slope looks out below it
 if(o.a.z<5.3&&o.a.w>-18.&&r.k>0.){let m=nz_(P.xy,19.,.63,X.xy,Y.xy);r.k*=max(smoothstep(-8.,-17.,o.a.w),smoothstep(.62,.74,m.r)*smoothstep(-2.2,-4.5,o.a.w));}
 // the first metre of a cliff is the thickness of the snow that lies on it
 if(o.a.z>5.3&&o.a.z<5.7&&r.k>0.){r.k*=smoothstep(.75,1.5,edge_(P)+.35*nz_(P.xy,3.1,.2,X.xy,Y.xy).r);}
 if(r.k<.995){q=snowAt(P,G,V,o.a.xy,o.a.w,sat((o.a.z-5.)*5.),d,j,bl,uw,X.xy/F.cF.w,Y.xy/F.cF.w);}
 if(r.k>.003){let k=r.k;let A=r.alb;if(k>=.995){q.alb=A;q.n=r.n;q.soft=r.n;q.rough=.9;q.open=r.ao;q.sun=1.;q.glint=vec3f(0.);}else{q.alb=mix(q.alb,A,k);q.n=normalize(mix(q.n,r.n,k));q.soft=normalize(mix(q.soft,r.n,k));q.rough=mix(q.rough,.9,k);q.open=mix(q.open,r.ao,k);q.sun=mix(q.sun,1.,k);q.glint*=1.-k;}}
 var w=0.;if(o.a.z>5.7){let m=mapF(P.xy,2,px*mix(1.,4.5,smoothstep(1.2,5.,px)));w=m.x*m.w;/* looked at from the side a dot is much longer than wide, and gaps of twenty metres run together */if(m.w<1.){let e_=max(length(X.xy),length(Y.xy))+6.;let h=nz_(P.xy,1900.,.3,vec2f(e_*2.,0.),vec2f(0.,e_*2.)).rg+(nz_(P.xy,730.,.71,vec2f(e_,0.),vec2f(0.,e_)).gr-.5)*.55;w=max(w,(1.-m.w)*smoothstep(700.,250.,P.z+(h.x-.5)*700.)*smoothstep(.27,.74,h.y+.1)*smoothstep(.62,.78,G.z));}}
 if(w>.02){let c=woodAt(P,w,px);let a=mix(vec3f(.020,.024,.013),vec3f(.045,.046,.028),c.y);q.alb=mix(q.alb,mix(a,vec3f(.42),smoothstep(.62,.80,c.y)*.16),c.x);q.glint*=1.-c.x;q.rough=mix(q.rough,1.,c.x);q.open=mix(q.open,.75,c.x);q.n=normalize(mix(q.n,G,c.x*.6));q.soft=normalize(mix(q.soft,vec3f(G.xy*.4,1.),c.x*.6));}
 else if(o.a.z<5.3){
  // under the boughs of a spruce lie needles, twigs and cones, and what the wind has shaken down has pitted the snow
  let u=mapN(P.xy,px).z;if(u>.05){let a=nz_(P.xy,1.9,.35,X.xy,Y.xy).rg;let b=nz_(P.xy,.47,.1,X.xy,Y.xy).r;let k=u*smoothstep(.52,.72,a.x*.55+b*.45+u*.10)*smoothstep(.35,.05,px);q.alb=mix(q.alb*mix(1.,.90,u),vec3f(.085,.062,.036),k*.75);}}
 return q;}
`;
// the road: the same asphalt the other roads have, wet from the thaw, salt-pale where it has dried. snow has blown over it, thick at the rims where the plough leaves it, thin in the two tracks where wheels run, and before the gate it closes over all of it
export const TAR=/*wgsl*/`
const GATE_=${GATE.toFixed(1)};const HALF_=3.75;
fn tar_(q0:Snow,P:vec3f,G:vec3f,su:vec2f,d:f32,ga:vec2f,gb:vec2f)->Snow{var q=q0;let a=abs(su.y);if(su.x>GATE_+4.||a>HALF_+.9){return q;}
 let b1=nz_(P.xy,13.,.21,ga,gb);let b2=nz_(P.xy,3.1,.47,ga,gb);let b3=nz_(P.xy,.83,.09,ga,gb);let end=smoothstep(GATE_-46.,GATE_-6.,su.x+(b1.r-.5)*26.);
 let wheel=min(abs(a-.95),abs(a-2.75));let lie=smoothstep(HALF_-1.15,HALF_+.10,a+(b1.g-.5)*1.5+(b2.r-.5)*.8)*1.15+.30*smoothstep(.35,.95,wheel)*smoothstep(.40,.66,b1.b*.6+b2.g*.4)+.55*smoothstep(.58,.76,b1.r)+end*1.3+(b2.g-.5)*.62+(b3.r-.5)*.30;
 let sn=smoothstep(.40,.60,lie);if(sn>.995){return q;}
 let uv=su/vec2f(3.4,3.4);let x=ga/3.4;let y=gb/3.4;let t=gd(0,uv,x,y);let n=gn(0,uv,x,y);let t2=gd(0,uv*.23+.4,x*.23,y*.23);let l=lum3(t)*.62+lum3(t2)*.38;let slush=smoothstep(.12,.40,lie)*(1.-sn);let wet=smoothstep(.40,.62,b1.g*.55+b2.b*.45);
 var alb=vec3f(.98,1.,1.04)*(.030+.40*l)*mix(1.,.52,wet);
 let line=smoothstep(.075,.055,abs(a-HALF_+.32))*step(.35,b2.r+.2);alb=mix(alb,vec3f(.42,.42,.41),line*.7);alb=mix(alb,vec3f(.30,.32,.35),slush*.55);
 let k=sn;q.alb=mix(alb,q0.alb,k);q.n=normalize(mix(normalize(G+vec3f(n.xy*mix(.55,.12,wet)*smoothstep(60.,12.,d),0.)),q0.n,k));q.soft=normalize(mix(G,q0.soft,k));q.rough=mix(mix(.72,.20,wet),q0.rough,k);q.open=mix(1.,q0.open,k);q.sun=mix(1.,q0.sun,k);q.glint*=k;return q;}
`;
// puts it into the text that snowed() has made.   shaders:(l,s)=>rocky(l,snowed(l,...))
// how far P lies below the edge of a cliff, metres, 9 where there is none
const edges=()=>{const p=new Path();return `fn edge_(P:vec3f)->f32{var o=9.;${FLIGHTS.map(q=>p.at(q.lip)).map(q=>`{let d=${f(q.z,2)}-P.z;if(d>-.5&&d<3.&&abs(dot(P.xy-vec2f(${f(q.x,2)},${f(q.y,2)}),vec2f(${f(Math.sin(q.h),4)},${f(Math.cos(q.h),4)})))<4.){o=min(o,max(d,0.));}}`).join('')}return o;}\n`};
export const rocky=(l,s)=>{if(l!=='world')return s;const swap=(a,b)=>{const n=s.split(a).length-1;if(n!==1)throw new Error('rocky: '+n+' times in the shaders: '+a);s=s.replace(a,()=>b)};
  swap('// the land of a snow run. o.a:',edges()+ROCK+TAR+'// the land of a snow run. o.a:');
  swap('*smoothstep(420.,240.,d)*F.free[3].y;',`*smoothstep(420.,240.,d)*F.free[3].y*.6*smoothstep(${f(P_.glacier+380)},${f(P_.forest+200)},o.a.x)*(1.-smoothstep(${f(P_.gorge-30)},${f(P_.gorge+30)},o.a.x)*(1.-smoothstep(${f(P_.flight2-60)},${f(P_.flight2)},o.a.x)));`);   // no grass looks out of the snow above the trees, nor in the gorge
  swap('let w=drifting(P.xy,V,G,d,ga,gb)*.4;','if(o.a.z<5.3){q=tar_(q,P,G,o.a.xy,d,ga,gb);}let w=drifting(P.xy,V,G,d,ga,gb)*.4;');
  swap("@fragment fn fsSnow(o:VO)->FO{let P=o.w;let V=normalize(F.cam.xyz-P);let G=normalize(o.n);near_(o.a.x*.05,.5);let d=distance(F.cam.xyz,P);let X=dpdx(P.xy);let Y=dpdy(P.xy);","@fragment fn fsSnow(o_:VO)->FO{let P=o_.w;let V=normalize(F.cam.xyz-P);near_(o_.a.x*.05,.5);let d=distance(F.cam.xyz,P);let X=dpdx(P.xy);let Y=dpdy(P.xy);let Zd=vec2f(dpdx(P.z),dpdy(P.z));let px_=max(length(X),length(Y))*.7*F.cF.w;let o=lightOf(o_,px_);let G=faceOf(o_,px_);");
  swap("let q0=snowAt(P,G,V,o.a.xy,o.a.w,sat((o.a.z-5.)*5.),d,noiseT(o.p.xy),bl,vec3f(gu,(abs(ux)+abs(uy))*F.cF.w),X,Y);","let q0=landAt(o,P,G,V,d,max(d*F.cR.w*F.cF.w,.0003),noiseT(o.p.xy),bl,vec3f(gu,(abs(ux)+abs(uy))*F.cF.w),vec3f(X,Zd.x)*F.cF.w,vec3f(Y,Zd.y)*F.cF.w);");
  return s};
