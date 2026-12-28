// Snow as it looks from two metres and from two kilometres: one surface for the piste, the slopes beside it, banks and cut walls. SNOW is put into the shaders of the still world (shaders.js, WORLD), snowed() below does it.
// after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: src/world/terrain.ts, snowlight.ts, thaw.ts, course/banks.ts, from TSL to WGSL and to our light
// sheets (tGN, from layer SNOW_ on): 0 crust 1 wind 2 chop 3 crumb 4 noise 5 wall. red, green: 0.5 + 0.5 * how the snow leans along x and y (minus the slope), blue: how high it stands
import {KIND} from './snowkind.js';
import {PUFFS} from './puffshade.js';
import {deepened} from './deep.js';
export const SHEETS=['snow_crust.jpg','snow_wind.jpg','snow_chop.jpg','snow_crumb.jpg','snow_noise.jpg','snow_wall.jpg'];
export const SNOW=/*wgsl*/`
const SNOW_=9;        // the first of its sheets. main.js puts in where they really lie
const SNOWQ=3;        // how much of it a level shows: 0 phones and Low, 1 Medium, 2 High, 3 Ultra
const WDIR=vec2f(.829,.559);const WSIDE=vec2f(-.559,.829); // where the wind goes, and across it
const TOOTH=.052;     // from ridge to ridge of what the groomer leaves
const OLDSNOW=vec3f(.885,.885,.885);const NEWSNOW=vec3f(.930,.925,.915);
struct Snow{alb:vec3f,n:vec3f,soft:vec3f,rough:f32,open:f32,sun:f32,glint:vec3f,hole:f32}; // hole: 0 on top to 1 at the bottom of a deep track
// low sun is gold on snow and the open sky blue, a good deal more so than the film lets through: it takes half of every blue away
const GOLD=vec3f(1.12,.995,.76);// and under a sky full of clouds nothing is left of either
fn blue_()->vec3f{return mix(vec3f(.65,.93,1.68),vec3f(.985,1.,1.035),min(F.wx[1].x,1.)*.9);}

fn tn_(v:vec2f)->vec2f{return vec2f(v.x*.62-v.y*.785,v.x*.785+v.y*.62);}fn bk_(v:vec2f)->vec2f{return vec2f(v.x*.62+v.y*.785,v.y*.62-v.x*.785);}
fn still_(v:vec2f,a:f32,b:f32)->vec2f{return v*smoothstep(a,b,length(v));}
fn eased_(x:f32,lo:f32,hi:f32)->f32{let p=x/select(hi,lo,x<0.);return x/sqrt(p*p+1.);}
// light that comes back out of a hollow in something so white
fn rebound_(o:f32)->f32{return clamp(max(((1.5040*o-3.6739)*o+3.1700)*o,o),0.,1.);}
// every sheet comes round again after so many metres (t). where one round of it is hardly wider than some dots (w: metres of a dot) it is no snow any more, but a net of bright scales over the whole slope: there only its middle counts
fn flat_(t:f32,w:f32)->f32{return smoothstep(.13*t,.03*t,w);}
fn sn_(l:i32,uv:vec2f,a:vec2f,b:vec2f)->vec3f{return textureSampleGrad(tGN,sW,uv,SNOW_+l,a,b).rgb;}
fn nz_(p:vec2f,t:f32,o:f32,a:vec2f,b:vec2f)->vec3f{return textureSampleGrad(tGN,sW,p/t+o,SNOW_+4,a/t,b/t).rgb;}
// the same without anything finer than e metres: only what is round and calm is left of it
fn sw_(p:vec2f,t:f32,o:f32,e:f32)->vec3f{return textureSampleLevel(tGN,sW,p/t+o,SNOW_+4,max(log2(e/t*f32(textureDimensions(tGN).x)),0.)).rgb;}
// ripples the wind draws into the top of the snow, a hand apart, bent by b. xy: how they lean
fn ripple_(p:vec2f,b:vec3f,foot:f32)->vec2f{let k=dot(p,WDIR)*41.+dot(p,WSIDE)*(b.r-.5)*26.+(b.g-.5)*44.;let keep=smoothstep(.085,.022,foot);return (WDIR+WSIDE*(b.b-.5)*1.6)*(sin(k)+.38*sin(k*2.+.9+b.r*9.)*smoothstep(.04,.01,foot))*keep;}
// ---------- what has been ridden into it (tracks.js): three windows that travel along. xy: how it leans, z: how high it stands, metres, w: how much of the ground is touched. F.free[i]: middle x, y, width, whether it is there
fn trk(w:i32,p:vec2f,a:vec2f,b:vec2f)->vec4f{let f=F.free[w];if(f.w<.5){return vec4f(0.);}let q=(p-f.xy)/f.z;let e=max(abs(q.x),abs(q.y));if(e>.5){return vec4f(0.);}return textureSampleGrad(tSea,sW,q+.5,w,a/f.z,b/f.z)*smoothstep(.5,.46,e);}
// only how high it stands, seen through a round hole e metres wide: a good deal cheaper
fn trkZ(w:i32,p:vec2f,e:f32)->f32{let f=F.free[w];if(f.w<.5){return 0.;}let q=(p-f.xy)/f.z;if(max(abs(q.x),abs(q.y))>.49){return 0.;}return textureSampleLevel(tSea,sL,q+.5,w,max(log2(e/f.z*f32(textureDimensions(tSea).x)),0.)).z;}
fn trkIn(w:i32,p:vec2f)->f32{let f=F.free[w];return select(0.,smoothstep(.5*f.z,.42*f.z,distance(p,f.xy)),f.w>.5);}
fn tracks_(p:vec2f,a:vec2f,b:vec2f)->vec4f{let i0=trkIn(0,p);if(i0>=1.){return trk(0,p,a,b);}let i1=trkIn(1,p);var c=vec4f(0.);if(i1<1.){c=trk(2,p,a,b);}if(i1>0.){c=mix(c,trk(1,p,a,b),i1);}if(i0>0.){c=mix(c,trk(0,p,a,b),i0);}return c;}
fn bank_(p:vec2f,a:vec2f,b:vec2f)->f32{return trk(1,p,a,b).z;}
// ---------- how high the snow stands at a place, metres: its grain, what is churned up, and the tracks. what it is made of here is set once a dot
var<private> net_:f32=0.;   // 1: this is the net round the rider (deep.js), whose shape already holds tracks and drifts: only the grain is still looked into
var<private> hL:i32=9;var<private> hT:f32=1.;var<private> hA:f32=0.;var<private> hC:f32=0.;var<private> hM:f32=0.;var<private> hN:f32=0.;var<private> hW:f32=0.;var<private> hK:f32=0.;var<private> hU:f32=.07;var<private> hD:f32=.16; // hU, hD: how far over the ground, and through how much, one looks for it
fn upAt(p:vec2f)->f32{var h=(textureSampleLevel(tGN,sW,tn_(p)/hT,hL,hM).b-.52)*hA;if(hC>.001){h+=(textureSampleLevel(tGN,sW,p/4.6,SNOW_+2,hN).b-.5)*hC;}
 if(hW>0.){let f=F.free[0];let q=(p-f.xy)/f.z;if(max(abs(q.x),abs(q.y))<.5){h+=textureSampleLevel(tSea,sW,q+.5,0,hK).z*hW;}}return h;}
// follows the line of sight down into that relief, then looks toward the sun from there. xy: the place it meets, z: how high that is, w: how much sun it gets
fn march(p:vec2f,V:vec3f,N:vec3f,k:f32,j:f32)->vec4f{let nv=dot(V,N);let go=(V-N*nv).xy/max(nv,.16)*k;var n=i32((select(6.,9.,SNOWQ>2)+select(9.,14.,SNOWQ>2)*(1.-nv))*(1.-.5*net_));let dz=hD/f32(n);var z=hU-dz*j;var was=1.;var at=0.;
 // the net round the rider has its shape: there the grain is only felt by the light
 if(net_>.5&&SNOWQ<3){n=0;at=upAt(p);}
 for(var i=0;i<n;i++){let b=z-dz;let g=upAt(p+go*b)-b;if(g>=0.){var t=b+dz*g/max(g+was,1e-5);let g2=upAt(p+go*t)-t;if(g2>=0.){t+=(z-t)*g2/max(g2+was,1e-5);}else{t-=(t-b)*(-g2)/max(g-g2,1e-5);}at=t;break;}was=-g;z=b;at=b;}
 let h=p+go*at;var o=0.;let ln=dot(F.sun.xyz,N);if(ln>.02){var to=(F.sun.xyz-N*ln).xy/ln;to/=max(length(to)/7.,1.);let rise=hU-at;let m=select(3,5,SNOWQ>2);for(var i=1;i<=m;i++){let f=f32(i)/f32(m);let d=rise*f*sqrt(f);o=max(o,(upAt(h+to*d)-at-d)/(.005+.0075*f));}}
 return vec4f(h,at,1.-sat(o)*k*mix(.62,1.,sat(o/9.)));}
// ---------- ridges of the groomer along the piste: how they lean across it, and how dark their hollows are. u: metres across, w: what of u one dot covers
fn ridges(u:f32,w:f32,left:f32,whole:f32)->vec2f{let keep=left*(.05+.95*whole)*smoothstep(TOOTH*.62,TOOTH*.16,w);let ph=u*6.2831853/TOOTH;
 // where one pass of the machine meets the next, 4.6 m apart, a low seam stays
 let e=(fract(u/(88.*TOOTH)+.5)-.5)*88.*TOOTH;let seam=left*smoothstep(.26,.04,w)*exp(-e*e*68.);return vec2f(sin(ph)*.20*keep+seam*e*1.2,(cos(ph)-1.)*keep*.034-seam*.030);}
// ---------- single crystals that throw the sun back: one in each cell of a grid whose size goes with the distance, so there are always as many to a dot. each faces its own way
fn crystals(p:vec2f,V:vec3f,N:vec3f,px:f32,d:f32)->vec3f{var c=vec3f(0.);if(SNOWQ<1||d>90.){return c;}let H=normalize(V+F.sun.xyz);let hi=smoothstep(.15,.264,F.sun.z);let fl=normalize(V.xy+vec2f(1e-5));let sqz=max(dot(V,N),.12);let l0=max(log2(px*mix(15.,10.5,hi)),-6.2);
 for(var k=0;k<2;k++){let l=floor(l0)+f32(k);let cell=exp2(l);let w=select(1.-fract(l0),fract(l0),k==1);let i=floor(p/cell);let h=fract(sin(vec3f(dot(i+l*17.3,vec2f(12.9898,78.233)),dot(i+l*17.3,vec2f(39.346,11.135)),dot(i+l*17.3,vec2f(73.156,52.235))))*43758.5453);
  let o=p-(i+h.yz*.7+.15)*cell;let r=length(vec2f(dot(o,fl)*sqz,dot(o,vec2f(-fl.y,fl.x))))/px;let f=normalize(vec3f(fract(h.x*37.7)-.5,fract(h.y*53.1)-.5,.6));let rank=fract(h.z*17.9+h.x*3.1);
  let on=smoothstep(.986,.9994,dot(f,H))*(pow(rank,5.)*3.4+.12)*step(.58,fract(h.y*29.3));let hue=mix(vec3f(1.,.72,.50),vec3f(.60,.80,1.),fract(h.z*91.3))+.25;c+=hue*exp(-r*r*mix(12.,4.,fract(h.x*71.3))*(1.-.71*hi))*on*w;}
 return c*smoothstep(46.,7.,d);}
// ---------- the light in it. sun goes in and comes out again a little farther on, the blue of it farther than the red: relief is softer in blue than in red, the rim of a shade is blue, and a dip that lies in the shade of a crumb beside it still glows
// li: light from the whole sky here. vis: how much of the sun arrives, from the shade maps. o_: how much of the sky is not hidden by who rides here.   rgb, and how much of it is soft light
fn litSnow(q:Snow,P:vec3f,G:vec3f,V:vec3f,li:vec3f,vis:f32,o_:f32)->vec4f{let L=F.sun.xyz;let E=F.sunE.rgb;let nl=dot(q.n,L);let ng=dot(G,L);let a=q.alb/PI;
 let e=E*smoothstep(-.16,.05,ng)*q.sun*vis*mix(vec3f(1.),vec3f(.82,.97,1.14),vis*(1.-vis)*4.);let w=mix(vec3f(nl),vec3f(dot(q.soft,L)),vec3f(.60,.74,.88));let w1=clamp(w,vec3f(0.),vec3f(1.));
 var c=e*GOLD*a*(w1+(clamp((w+.42)/1.42,vec3f(0.),vec3f(1.))-w1)*vec3f(.27,.44,.70));
 // what the sun throws into the snow beside a hollow comes out in it again, and has lost its red on the way: the deeper, the bluer
 c+=E*vis*a*max(1.-q.sun,0.)*sat(ng)*mix(vec3f(.085,.275,.700),vec3f(.045,.270,.900),q.hole);
 let nv=max(dot(q.n,V),.04);let to=pow(sat(dot(-V,L)),3.);c+=e*sat(nl)*a*(to*pow(1.-nv,3.)*1.3+to*.1);
 if(nl>0.&&vis>0.){let H=normalize(V+L);let r2=q.rough*q.rough;c+=e*nl*D_ggx(sat(dot(q.n,H)),r2)*V_ggx(nl,nv,r2)*fres(vec3f(.03),sat(dot(H,V)));let seen_=lum3(e)/max(lum3(E),1e-4);c+=E*q.glint*pow(min(seen_,1.),4.)*smoothstep(.02,.20,nl)*smoothstep(.08,.5,vis);}
 // from which side the sky is brighter shows in the shade as well: q.open holds it
 let am=q.alb*li*mix(blue_(),vec3f(.88,.97,1.20),sat(q.sun*vis*w1.g*1.7))*(env(q.n,0)/max(env(G,0),vec3f(1e-4)))*q.open*o_;let sp=envR(reflect(-V,q.n),q.rough)*envB(vec3f(.03),q.rough,nv)*sat(q.open)*o_;
 return vec4f(c+am+sp,shr(am+sp,c+am+sp));}
// ---------- the snow itself. su: metres along the course and across it. ins: metres inside the edge of the piste, below 0 beside it. deep: 1 where nobody grooms or rides (the floor under a flight). d: how far off
var<private> OFF_:f32;var<private> INS_:f32;   // metres to the right of the middle of the nearest lane, metres inside its edge (fsSnow sets them)
fn snowAt(P:vec3f,G:vec3f,V:vec3f,su:vec2f,ins_0:f32,wild_:f32,d:f32,j:f32,bl:f32,uw:vec3f,X:vec2f,Y:vec2f)->Snow{let L=F.sun.xyz;let ld=normalize(L.xy+vec2f(1e-5));let p=P.xy;var o:Snow;let ins=INS_;let deep=wilds_(su,wild_);   // the lane down a valley floor is packed (snowkind.js)
 // what one dot covers, drawn out along the way he travels as long as the shutter stays open
 let mv_=F.cam.xy-F.camP.xy;let t=select(vec2f(1.,0.),mv_/max(length(mv_),1e-6),length(mv_)>1e-4);let n=vec2f(-t.y,t.x);let ga=t*max(max(abs(dot(X,t)),abs(dot(Y,t)))*F.cF.w,bl*.22);let gb=n*max(abs(dot(X,n)),abs(dot(Y,n)))*F.cF.w;let foot=max(length(ga),length(gb));let px=max(d*F.cR.w*F.cF.w,.0003);
 let ta=tn_(ga);let tb=tn_(gb);let near=smoothstep(120.,12.,d);let mid=smoothstep(700.,60.,d);let far=smoothstep(40.,260.,d)*smoothstep(5200.,1800.,d);let res=log2(f32(textureDimensions(tGN).x));
 // what lies here. patches of every size, so that nothing is seen to repeat
 let wide_=max(foot*.7,px);let slow=mix(vec3f(.5),nz_(p,61.,0.,ga,gb),flat_(61.,wide_));let part=mix(vec3f(.5),nz_(p,17.,.31,ga,gb),flat_(17.,wide_));let fine=mix(vec3f(.5),nz_(p,4.3,.73,ga,gb),flat_(4.3,wide_));let rag=(nz_(p,6.5,0.,ga,gb).r-.5)*1.1*flat_(6.5,wide_)+(fine.g-.5)*.5;
 // ice and powder (snowkind.js): the very table the board rides by. torn rims, for nothing of this ends in a line. beside the piste all stays as it is
 let K=kind_(su,foot);let icy=smoothstep(.34,.60,K.x+rag*.30)*smoothstep(0.,.9,ins)*(1.-deep);let lose=smoothstep(.10,.80,K.y+(slow.b-.5)*.3+(part.r-.5)*.3)*smoothstep(-.9,.3,ins)*(1.-deep);
 let gr=smoothstep(-.15,.9,ins+rag*.45)*(1.-deep)*(1.-lose);let wild=1.-gr;let crusted=smoothstep(.52,.58,slow.r+(part.r-.5)*.4);
 var scraped=0.;if(gr>.01){scraped=smoothstep(.60,.80,nz_(tn_(p)*vec2f(1.,2.55),23.,.57,ta*vec2f(1.,2.55),tb*vec2f(1.,2.55)).r+(fine.g-.5)*.3)*gr*(1.-icy)*.40;}
 let settled=.65+.224*smoothstep(.35,.7,part.g+(fine.g-.5)*.3);let trod_=.14+.88*smoothstep(.3,.55,slow.g*.5+part.b*.35+fine.r*.15);let churn=trod_*(.20+.50*smoothstep(110.,6.,-ins))*max(wild,(.12+.42*smoothstep(.40,.66,slow.b*.6+part.g*.4))*gr)*(1.-.8*deep)*(1.-.86*lose)*(1.-icy);let worn=smoothstep(1.72,.83,abs(ins)+rag*.3)*(1.-deep)*(1.-lose)*(1.-icy);
 // the grain under the feet: a fine crust, everywhere the same. crumbs and pits made a gravel path of it
 hL=SNOW_;hT=1.9;hA=mix(.014,.006*(1.-.8*icy),gr);hU=.07+.05*lose;hD=.16+.14*lose;hC=churn*.022;hM=max(log2(px/hT)+res,0.);hN=max(log2(px/4.6)+res,0.);hW=smoothstep(9.,6.5,d)*min(F.free[0].w,1.)*(1.-net_);if(net_>.5){hU=.5*hA+.5*hC+.004;hD=hA+hC+.01;}hK=max(log2(px/max(F.free[0].z,1.)*f32(textureDimensions(tSea).x)),0.);
 var hit=p;var self_=1.;let reach=select(14.,24.,SNOWQ>2);let depth=smoothstep(reach,reach*.55,d)*smoothstep(.045,.012,px)*(1.-net_);if(SNOWQ>1&&depth>.01){let m=march(p,V,G,depth,j);hit=m.xy;self_=m.w;}
 let tr=tracks_(mix(p,hit,smoothstep(9.,6.5,d)*(1.-net_)),ga,gb);let used=smoothstep(.06,.67,tr.w);
 let gu=tn_(hit)/hT;let tex=mix(vec3f(.5,.5,.52),textureSampleGrad(tGN,sW,gu,hL,ta/hT,tb/hT).rgb,flat_(1.9,wide_));var chop=vec3f(.5);var heap=vec3f(.5);if(SNOWQ>0||wild>.002){chop=sn_(2,hit/4.6,ga/4.6,gb/4.6);if(SNOWQ>0){heap=mix(vec3f(.5),sn_(2,tn_(p)/9.7+.37,ta/9.7,tb/9.7),flat_(9.7,wide_));}chop=mix(vec3f(.5),chop,flat_(4.6,wide_));}
 // how steeply the sun stands over this slope: what it takes to lie in shade
 let rise=max(dot(G,L),.025)/(max(G.z,.4)*max(length(L.xy),.1));let high=smoothstep(.4,.9,rise);let bite=1.+.95*high;
 let rough=max(wild,gr*(.13+.55*smoothstep(.46,.74,part.r*.55+slow.b*.45)));let stir=rough*min(((churn*.57+.41)*settled+worn*.42)*(heap.b*.46+.79),1.25)*bite*mix(.10,.42,smoothstep(.46,.66,slow.b*.55+part.r*.45))*(1.-.94*icy);let chopT=(chop.rg-.5)*3.4*stir;let heapT=bk_(heap.rg-.5)*1.42*stir;var grainT=bk_(tex.rg-.5)*mix(1.9,1.5*(1.-.9*icy),gr)*near*bite;grainT/=1.+4.*length(grainT);
 // round, calm forms from a stride to a room wide, and ripples in patches between them
 let calm_=sw_(p,9.4,.23,max(.30,foot));var calm2=calm_;if(SNOWQ>0){calm2=sw_(p,31.,.61,max(.9,foot));}let form=((calm_.rg-.5)*.62*smoothstep(1.,.3,wide_)+(calm2.rg-.5)*1.05)*mid*(1.-icy);var ripT=vec2f(0.);if(SNOWQ>0){ripT=ripple_(p,calm_,foot)*smoothstep(.44,.60,part.b*.5+calm2.b*.5)*mix(.085,.030,gr)*(1.-icy)*near;}
 // larger shapes: a slab here and there, and far off the wind's own relief, which the coarse land has not got
 var slab=vec3f(.5);if(SNOWQ>0){slab=sn_(1,tn_(p)/11.3+.19,ta/11.3,tb/11.3);}var broad=bk_(slab.rg-.5)*mid*.12;var swell=.5;if(far>.01&&SNOWQ>0){let q=sn_(1,tn_(p)/83.+.61,ta/83.,tb/83.);swell=q.b;broad+=bk_(q.rg-.5)*far*.95;if(SNOWQ>1){broad+=(sn_(1,p/236.+.23,ga/236.,gb/236.).rg-.5)*far*.75;}}
 if(SNOWQ>1&&wild*near>.02){broad+=bk_(sn_(1,tn_(hit)/3.7+.43,ta/3.7,tb/3.7).rg-.5)*wild*near*.4*(1.-.35*lose);}
 let cr_=normalize(uw.xy+vec2f(1e-6,0.));let ah_=vec2f(-cr_.y,cr_.x);var pil=vec2f(0.);if(lose>.01){pil=form*mix(.8,1.25,near)*smoothstep(520.,90.,d);broad=mix(broad,broad*.4+pil,lose);broad-=(cr_*K.z+ah_*K.w)*.17*smoothstep(-.3,.6,ins)*(1.-deep)*mix(1.,1.6,high);}
 broad+=form*(1.-lose)*mix(.95,.42,gr);
 // ice: ground flat by many edges. it lies in long low swells and is scored along the way everybody goes
 var ice_=vec2f(0.);var score=0.;if(icy>.01){let c=vec2f(1./7.5,1./.62);let q=vec2f(su.x+su.y*.23,su.y+.16*sin(su.x*.19))*c;let a2=vec2f(dot(ga,ah_),dot(ga,cr_))*c;let b2=vec2f(dot(gb,ah_),dot(gb,cr_))*c;let t1=textureSampleGrad(tGN,sW,q,SNOW_+4,a2,b2).rgb;score=smoothstep(.56,.74,t1.r)*smoothstep(.36,.60,t1.g*.6+part.b*.4)*smoothstep(150.,30.,d);ice_=cr_*(t1.b-.5)*.10*smoothstep(90.,10.,d)+(slow.rg-.5)*.10+(fine.rg-.5)*.035*near;}
 // ribs the wind has cut: longer along it than across
 var rib=vec2f(0.);var ribb=.5;if(SNOWQ>0&&wild*near>.02){let c=vec2f(1./3.1,1./1.15);let q=sn_(1,vec2f(dot(hit,WDIR),dot(hit,WSIDE))*c,vec2f(dot(ga,WDIR),dot(ga,WSIDE))*c,vec2f(dot(gb,WDIR),dot(gb,WSIDE))*c);ribb=q.b;rib=(WDIR*(q.r-.5)*.37+WSIDE*(q.g-.5))*wild*near*mix(.10+.30*smoothstep(.3,.7,part.r),.7,deep)*(1.-.78*lose);}rib+=ripT;
 // ridges of the groomer, as far as nothing has ridden them down
 let whole=smoothstep(.32,.64,slow.g*.64+part.r*.29+fine.b*.15);let gone=clamp(max(tr.w,smoothstep(.045,.28,length(tr.xy))),0.,1.);let left=gr*smoothstep(.14,1.05,ins)*(1.-gone)*(1.-.72*scraped)*(1.-icy);let cd=ridges(OFF_+.35*sin(su.x*.021)+.12*sin(su.x*.057+2.),max(uw.z,1e-4),left,whole*smoothstep(38.,12.,d));let cordT=normalize(uw.xy+vec2f(1e-6,0.))*cd.x;
 // the snow leans: wide is what the light inside it still sees, all is what the eye sees
 let trT=still_(tr.xy,.03,.17)*(1.+1.5*high);let wide=broad*(1.-icy)+ice_*icy+heapT+chopT*.5+trT;let all_=wide+still_(chopT*.5,.05,.24)+grainT+rib+cordT;o.n=normalize(G+vec3f(all_,0.));o.soft=normalize(G+vec3f(wide+cordT*.39,0.));
 // relief too small for the shade maps: what leans to the sun is lighter, what lies behind a lump is darker, in the sun and in the shade
 let clear_=smoothstep(.16,.027,px);let raked=eased_((dot(chopT+grainT+rib+tr.xy*(.35+.65*wild),ld)*1.32+(chop.b-.47)*stir*.42+(tex.b-.43)*.16*wild)*clear_+dot(heapT,ld)*1.47*smoothstep(.26,.056,px),.72,.47)*(.67+.59*smoothstep(.276,.375,L.z))*(1.-.42*lose);
 var shade=0.;let trench=clamp(-tr.z/mix(.085,.24,lose),0.,1.)*mix(.35,1.,used);o.hole=trench;let hollow=smoothstep(.59,.10,chop.b*.7+heap.b*.3)*churn;
 if(SNOWQ>0){var b=0.;if(clear_>.01&&d<60.){for(var i=0;i<2;i++){let r=select(.03,.071,i==1);b=max(b,(sn_(2,(hit+ld*r)/4.6,ga/4.6,gb/4.6).b-chop.b)*stir*.14-rise*r*.66);}b=smoothstep(.001,.02,b)*clear_*(.35+.7*smoothstep(.08,.5,rise));}
  if(SNOWQ>1&&px<.23){let q=sn_(2,tn_(p+ld*.127)/9.7+.37,ta/9.7,tb/9.7).b-heap.b-rise*.109;b=max(b,smoothstep(.012,.124,q)*smoothstep(3.,16.,d)*smoothstep(.08,.45,rise)*smoothstep(.23,.043,px)*min(stir+wild*.35,1.));}shade=b*(1.-.65*lose);}
 // what a wall, a drift or a clod between here and the sun takes away: a walk toward the sun over the pictures of the tracks, longer with every step. soft far from what throws it
 if(d<select(22.,62.,SNOWQ>0)&&F.free[0].w>.5){var b=0.;let near_w=trkIn(0,p)>.6;let st=select(select(2,4,SNOWQ>0),select(6,8,SNOWQ>2),SNOWQ>1);for(var i=0;i<st;i++){let r=select(.12,.045,SNOWQ>0)*pow(select(2.6,1.72,SNOWQ>1),f32(i));let q=p+ld*r;let h=trkZ(select(1,0,near_w||F.free[1].w<.5),q,foot*.7+r*.10);b=max(b,smoothstep(0.,.006+.075*r,h-tr.z-rise*r));}shade=max(shade,b*smoothstep(select(22.,62.,SNOWQ>0),select(12.,34.,SNOWQ>0),d)*.96);}
 // the slopes beside the piste: long drifts, their overhanging crests drawn by the sun, wind-blown hollows with a shine
 var lit_=0.;var shine=0.;let hill=smoothstep(10.,21.,-ins+deep*30.)*smoothstep(2300.,1050.,d)*flat_(37.,wide_);if(hill>.01&&SNOWQ>0){let q=vec2f(dot(p,WDIR),dot(p,WSIDE))+slow.rb*3.4;let to=vec2f(dot(ld,WDIR),dot(ld,WSIDE));let r=min(foot*.92+.32,3.6);let lv=log2(max(foot*22.,6.))+res-10.;let c=vec2f(1./117.,1./37.);let h0=textureSampleLevel(tGN,sW,q*c,SNOW_+1,lv).b;let sl=(textureSampleLevel(tGN,sW,(q+to*r)*c,SNOW_+1,lv).b-h0)*.72/r*smoothstep(2.8,.16,foot)*(slow.r*.92+.39);
  let bowl=smoothstep(.46,.24,h0+(slow.g-.5)*.29);shade=max(shade,(smoothstep(0.,foot*.34+.19,sl-rise)*.36+bowl*.14)*hill);lit_=clamp(-1.26*sl+(swell-.5)*.27,-.51,.34)*hill;shine=bowl*.76*hill;}
 o.sun=max(1.+dot(still_(vec2f(raked,0.),.0,.10),vec2f(mix(1.5,1.6,gr),0.))-hollow*.14+lit_-shade*.92,.03)*self_;
 // the sky is brighter on the sun's side, and a snow slope throws that back at itself: this is what draws ridges and tracks in the shade
 let turned_=1.+eased_(dot(mix(o.soft.xy,o.n.xy,.5+.5*gr)-G.xy*.75,ld),.46,.20)*mix(1.1,2.1,gr);let cave=(1.-trench*.55)*mix(1.,min(slab.b*.15+.9,1.),mid)*mix(1.,min(tex.b*.35+.8,1.),wild*near)*mix(1.,min(chop.b*.44+heap.b*.2+.69,1.08),churn);o.open=rebound_(cave)*turned_*(1.+raked*.8);
 // colour: hardly any. old snow is greyer than new, polished snow bluer
 let tint=slow.r*.6+part.r*.4;let pack=(smoothstep(.33,.68,slow.b+(part.r-.5)*.18)-.5)*.24*gr*mid*(1.-used);let glaze=(smoothstep(.18,.77,slow.g)*.32+.17+tr.w*.24)*gr*near;
 o.alb=mix(mix(OLDSNOW,NEWSNOW,tint*.6+.4),mix(mix(OLDSNOW,NEWSNOW,clamp((tint+(tex.b-.3)*.7)*.6,0.,1.)),vec3f(.735,.772,.802),scraped*.55),gr)*(1.+pack*.35*(1.-icy))*mix(vec3f(1.),vec3f(.90,.965,1.01),max(min(trench*.9+hollow*.2,1.),glaze*.35))*(1.+cd.y);
 // blue ice: the light goes in deep, only what the edges have ground to dust is white. darker than any snow, so that it is seen from far
 let old_=smoothstep(.42,.72,part.g*.55+fine.r*.45);let dusty=clamp(score*.62+smoothstep(.50,.78,slow.b*.4+fine.b*.6)*.32*near+used*(.18+.42*tex.b),0.,1.);o.alb=mix(o.alb,mix(mix(vec3f(.066,.235,.380),vec3f(.170,.375,.520),old_),vec3f(.68,.76,.83),dusty*.8),icy*.95);o.alb=mix(o.alb,vec3f(.955,.950,.945),lose*.8*(1.-used*.5))*(1.-.045*gr*(1.-icy));
 let polish0=max(max(max(scraped,-4.*pack),crusted*wild*.76)*(1.-.9*used),shine);o.rough=clamp(mix(mix(.80,.72,gr),.44,polish0)+(tex.b-.4)*.3,.30,.95);o.rough=mix(o.rough,mix(.215,.55,dusty),icy);o.open=mix(o.open,1.,icy*.7);o.sun=mix(o.sun,max(o.sun,.92*self_),icy*.8);
 // the pillows stand out by their shade as well: at noon on white snow nothing else tells one white from the other
 o.sun*=1.+lose*clamp(dot(broad,ld)*1.9,-.55,.22);o.open*=1.+lose*clamp(dot(broad,ld)*.7,-.22,.16);
 o.glint=crystals(hit,V,o.n,px,d)*5.2*(1.-.6*scraped)*(1.-.93*icy)*(1.+1.5*lose);return o;}
// snow that runs along the ground in the wind, in ribbons
fn drifting(p:vec2f,V:vec3f,G:vec3f,d:f32,a:vec2f,b:vec2f)->f32{if(SNOWQ<2||F.free[3].x<.01){return 0.;}let q=vec2f(dot(p,WDIR),dot(p,WSIDE));let t=F.t.x;let bend=sin(q.x/31.-t*.21+sin(q.y/23.)*1.3)*1.5+sin(q.x/11.7+q.y/8.3-t*.5)*.42;let e=max(length(a),length(b));
 let n1=textureSampleLevel(tGN,sW,vec2f(q.x/46.-t*.34,(q.y+bend)/5.2),SNOW_+4,max(log2(e/5.2)+10.,0.)).r;let n2_=textureSampleLevel(tGN,sW,vec2f(q.x/21.-t*.86,(q.y+bend)/1.7),SNOW_+4,max(log2(e/1.7)+10.,0.)).g;let n2=mix(.46,n2_,flat_(1.7,e));let gust=smoothstep(.42,.70,textureSampleLevel(tGN,sW,p/330.-WDIR*t*.021,SNOW_+4,2.).r);
 return smoothstep(.62,.95,n1*.66+n2*.5)*(gust*.8+.2)*pow(1.-sat(dot(V,G)),2.2)*smoothstep(3.,22.,d)*smoothstep(900.,200.,d)*F.free[3].x;}
// ---------- where it has melted down to last year's grass. m: 0 snow, 1 bare. x of the answer: how much of this dot is ground, y: how much is the wet rim of the snow, z: how dark it lies under the rim, w: the broken edge of the snow itself, a hand high, where one looks into it
struct Bare{k:vec4f,alb:vec3f,lean:vec2f};
fn bare_(m:f32,p:vec2f,G:vec3f,a:vec2f,b:vec2f)->Bare{var o:Bare;if(m<.02){return o;}let ld=normalize(F.sun.xy+vec2f(1e-5));let sw=nz_(p,34.,.11,a,b).rgb-.5;let rg=nz_(p,8.1,.4,a,b).rg-.5;let ch=nz_(p,1.75,.2,a,b).rg-.5;let lay=textureSampleGrad(tGN,sW,p/2.6,3,a/2.6,b/2.6).rgb;let st=gd(3,p/2.6,a/2.6,b/2.6);
 let e=m+sw.x*.55+sw.z*.3+rg.x*.62+ch.x*.12-smoothstep(.05,.24,rg.y-sw.y*.6)*.45-.46;let soft=(length(a)+length(b))*.16+.03;let on=smoothstep(-soft,soft,e);
 // the snow ends in a rim a hand high: it throws its shade on the grass, and thins to grey slush
 let e2=e+dot(vec2f(sw.x,rg.x),ld)*.22;let shade=on*smoothstep(.10,.01,e2);let tone=mix(vec3f(1.25,1.02,.86),vec3f(2.6,2.08,1.5),smoothstep(-.16,.20,rg.y+ch.x*.5))*(.55+.9*lum3(st)/.16*.5);
 o.k=vec4f(on,smoothstep(-.42,-.08,e+ch.y*.3)*(1.-on),shade,smoothstep(-.15,-.06,e+ch.y*.10)*(1.-on));o.alb=mix(vec3f(.092,.070,.042),mix(st,vec3f(lum3(st)),.3),.4)*tone*mix(1.,.78,smoothstep(.30,.03,e+ch.y*.2));o.lean=mix(-ld*smoothstep(-.17,-.01,e)*.55,(lay.rg*2.-1.)*1.3,on);return o;}
fn finSnow(o:VO,c:vec4f,P:vec3f)->FO{var fo:FO;fo.c=vec4f(fog(c.rgb,P),1.);fo.v=vel(o,1.,c.a*(1.-.5*net_));return fo;} // the net's own hollows are lit above: the shade in corners (bounce.js) would find its folds and darken them a second time
// how much of the sun comes to P past everything the shade maps know, and past who rides here. y: how much of the sky those leave
fn sunTo(P:vec3f,G:vec3f,o:VO,n:i32)->vec2f{let j=noiseT(o.p.xy);let un=under(P,G);var s=smoothstep(-.02,.06,dot(G,F.sun.xyz));if(s>0.){s*=shadowW(P,G,j,n,o.l.w);}if(s>0.){s*=shadowR(P,G,o.p.xy).x*bodS(P)*pressed(un)*looS(P)*sailS(P)*cloudS(P);}return vec2f(s,mix(un,1.,.72*s)*looAO(P,G));}
// the land of a snow run. o.a: metre of the course, metres across, 5 for land (5.2: deep snow nobody rides), metres inside the piste
@fragment fn fsSnow(o:VO)->FO{let P=o.w;let V=normalize(F.cam.xyz-P);let G=normalize(o.n);near_(o.a.x*.05,.5);let d=distance(F.cam.xyz,P);let X=dpdx(P.xy);let Y=dpdy(P.xy);let W_=lanes_(o.a.xy,(length(X)+length(Y))*.5*F.cF.w);let on_=o.a.z<5.35&&abs(o.a.y)<194.&&o.a.x>GATEM_;let of_=select(o.a.y,W_.w,on_);/* how far across the lane he is on, and how far inside its edge, comes out of the picture of the lanes and not from the corners of the land */let ins_=select(o.a.w,W_.z,on_);OFF_=of_;INS_=ins_;let ux=dpdx(of_);let uy=dpdy(of_);let det=X.x*Y.y-Y.x*X.y;
 // which way across the piste lies in the world, and how much of it one dot covers
 let gu=select((vec2f(Y.y,-Y.x)*ux+vec2f(-X.y,X.x)*uy)/det,vec2f(1.,0.),abs(det)<1e-12);let vv=vel(o,1.,0.);let bl=length(F.cam.xyz-F.camP.xyz)*F.t.z*sat(length(vv.xy)*F.res.x*F.t.z/40.);
 // what is no snow, as long as nobody has made it: 9, and its grey
 if(o.a.z>8.){var g:Snow;g.alb=vec3f(o.a.w);g.n=G;g.soft=G;g.rough=.9;g.open=1.;g.sun=1.;let s=sunTo(P,G,o,6);return finSnow(o,litSnow(g,P,G,V,o.l.rgb,s.x,s.y),P);}
 let q0=snowAt(P,G,V,o.a.xy,o.a.w,sat((o.a.z-5.)*5.),d,noiseT(o.p.xy),bl,vec3f(gu,(abs(ux)+abs(uy))*F.cF.w),X,Y);var q=q0;
 // melted places lie beside the piste, on what faces the sun
 let ga=X*F.cF.w;let gb=Y*F.cF.w;let by=smoothstep(-1.2,-4.,o.a.w)*smoothstep(-46.,-22.,o.a.w)*smoothstep(420.,240.,d)*F.free[3].y;var m=0.;if(by>.01){let q=o.a.xy*vec2f(1./150.,1./46.);let z=textureSampleGrad(tGN,sW,q+.17,SNOW_+4,ga/60.,gb/60.).rg;m=by*max(smoothstep(.65,.82,z.r+.45*(dot(G,F.sun.xyz)-F.sun.z)),.62*smoothstep(.70,.80,z.g));}
 let b=bare_(m,P.xy,G,ga,gb);if(b.k.x+b.k.y>0.){q.alb=mix(q0.alb*mix(vec3f(1.),vec3f(.80,.84,.88),b.k.y*.7),b.alb,b.k.x);let k=max(b.k.x,b.k.y);q.n=normalize(mix(q0.n,G+vec3f(b.lean,0.),k));q.soft=mix(q0.soft,q.n,b.k.x);q.open=mix(q0.open,.8,b.k.x)*(1.-.35*b.k.z);q.sun=mix(q0.sun,1.,b.k.x)*(1.-.9*b.k.z)*(1.-.72*b.k.w);q.hole=max(q0.hole*(1.-b.k.x),b.k.w*.6);q.glint*=1.-k;q.rough=mix(q0.rough,.9,b.k.x);}
 let w=drifting(P.xy,V,G,d,ga,gb)*.4;q.alb=mix(q.alb,NEWSNOW,w);q.sun=mix(q.sun,1.,w);
 // under whoever flies lies a dark spot (F.mate[1]), or nobody could tell how high he is
 let s=sunTo(P,G,o,6);var c=litSnow(q,P,G,V,o.l.rgb,s.x,s.y);let k=F.mate[1];if(k.w>0.&&G.z>.5){c*=vec4f(vec3f(1.-.45*k.w*smoothstep(1.,.35,distance(P.xy,k.xy)/k.z)),1.);}return finSnow(o,c,P);}
// ---------- a wall cut through the snow of many winters. o.a: metres along it, metres up it, 5, how much of it is still cut and not slumped. beds of hard and soft snow, the arcs of the blower, dust of old summers in thin lines, and light through the thin upper rim
@fragment fn fsCut(o:VO)->FO{let P=o.w;let V=normalize(F.cam.xyz-P);let G=normalize(o.n);near_(o.a.x*.05,.5);let d=distance(F.cam.xyz,P);let L=F.sun.xyz;let sk=o.a.xy;let a=dpdx(sk)*F.cF.w;let b=dpdy(sk)*F.cF.w;let px=d*F.cR.w*F.cF.w;let cut=sat(o.a.w);
 let up=normalize(vec3f(0.,0.,1.)-G*G.z+vec3f(1e-5,0.,0.));let rt=cross(up,G);let hd=select(-1.,1.,dot(cross(dpdx(P),dpdy(P)),G)*(dpdx(sk.x)*dpdy(sk.y)-dpdy(sk.x)*dpdx(sk.y))>0.);let side=rt*hd;
 let w=sn_(5,sk/12.288,a/12.288,b/12.288);let warp=textureSampleGrad(tGN,sW,sk*vec2f(.041,.076)+.27,SNOW_+4,a*vec2f(.041,.076),b*vec2f(.041,.076)).rgb;let crumb=sn_(2,sk*.67,a*.67,b*.67);
 var r=(w.rg-.5)*2.8*(.25+.92*cut);r/=1.+.3*length(r);r+=(crumb.rg-.5)*1.4*(1.-cut);var q:Snow;q.n=normalize(G+side*r.x+up*r.y);q.soft=normalize(G+(side*r.x+up*r.y)*.8);
 // shade the relief throws on itself, looked up along the wall toward the sun
 let to=vec2f(dot(side,L),dot(up,L));let inc=max(dot(G,L),.04);var sh=0.;if(SNOWQ>0){for(var i=0;i<3;i++){let k=array<vec2f,3>(vec2f(.07,.045),vec2f(.16,.07),vec2f(.34,.10))[i];sh=max(sh,smoothstep(0.,px*.3+k.y,(sn_(5,(sk+to*k.x)/12.288,a/12.288,b/12.288).b-w.b)*.32-inc*k.x));}}
 q.sun=1.-clamp(sh*.86*(.4+.6*smoothstep(.19,.035,px)),0.,.8);let pit=smoothstep(.5,.24,w.b);let br=normalize(vec3f(L.xy,length(L.xy)*.7));q.open=rebound_((1.-pit*.3)*mix(.72,1.,smoothstep(0.,2.2,sk.y)))*(1.+1.5*clamp(dot(q.n-G,br),-.45,.45));
 // one line for every summer: where the snow lay open, dust stayed on it
 let yr=(sk.y+warp.r*.5)*4.3;let dust=smoothstep(.1,1.,sin(yr)*sin(yr*.37+1.3))*(warp.b+.35)*(.15+.44*sat(inc))*smoothstep(.38,.62,warp.g)*1.4;let dirt=min(dust+smoothstep(.2,1.1,length(r))*.3,.6)*cut;
 q.alb=mix(OLDSNOW,NEWSNOW,smoothstep(.1,2.,sk.y))*mix(vec3f(1.),vec3f(.93,.98,1.),pit)*(1.-vec3f(1.,.93,.86)*dirt*.96);q.rough=.82;q.glint=vec3f(0.);let s=sunTo(P,G,o,6);var c=litSnow(q,P,G,V,o.l.rgb,s.x,s.y);return finSnow(o,c,P);}
`;
// a ramp of a snow run is built of snow as well: ridden snow on top with a blue line sprayed along the lip and both edges, as in every snow park, and sawn walls. o.a there: metres across, metres from its foot, height, what kind and which side of it
const KICKER=`
fn kicker(o_:VO)->FO{var o=o_;o.l=vec4f(env(normalize(o.n),0),1.);   // no light is laid into a ramp beforehand: without the sky it would be black where it lies in the shade
 let kd=i32(o.a.w*.1+.02);let f=o.a.w-f32(kd)*10.;var q=o;let s=F.brd.x*20.;let top=f<.5;q.a=select(vec4f(s+o.a.y+o.a.x*.7,o.a.z,5.,.8),vec4f(s+o.a.y,o.a.x,5.,2.5),top);let px=max(fwidth(o.a.y),1e-4);let py=max(fwidth(o.a.x),1e-4);var fo:FO;if(top){fo=snowy(q);
  let rim=max(fwidth(o.a.z),1e-4);let L=select(vec2f(6.,3.96),vec2f(7.,3.2),kd==3);let a=abs(o.a.x);let g=vn2(o.a.xy*vec2f(9.,9.))*.5+vn2(o.a.xy*31.)*.5;let line_=max(smoothstep(.05+px,.02,abs(o.a.y-(L.x-.22))-.05),smoothstep(.045+py,.02,abs(a-(L.y-.16))-.035)*step(1.2,o.a.y));fo.c=vec4f(fo.c.rgb*mix(vec3f(1.),vec3f(.10,.30,.92),line_*smoothstep(.18,.62,g+.18)),fo.c.a);}
 else if(f>2.5){fo=snowy(q);}   // heaped up, no wall and no line
 else{q.l=vec4f(env(normalize(o.n),0),1.);fo=sawn(q);}return fo;}   // its walls have no light laid into them beforehand: they stand in the open, so the sky and the sun reach them
`;
// what a fall leaves on him here is snow, not the dust of a road
export const snowy_=(l,s)=>{if(l!=='rider')return s;const a='select(vec3f(.245,.205,.158),vec3f(.128,.114,.097),o.id==1u)*(.62+.76*f)';if(s.split(a).length!==2)throw new Error('snow: the dust of a fall is another now');const b='*carS(o.w);soft_=select(';if(s.split(b).length!==2)throw new Error('snow: his sunlight is another now');return s.replace(a,()=>'vec3f(.80,.83,.88)*(.80+.24*f)').replace(b,()=>'*carS(o.w)*puffS(o.w);soft_=select(')+PUFFS};
export const kickers=(l,s)=>{if(l!=='world')return s;const swap=(a,b)=>{if(s.split(a).length!==2)throw new Error('snow: not there exactly once: '+a);s=s.replace(a,()=>b)};
  // what is an entry cannot be called from inside, so both get a part that can
  for(const[e,n]of[['fsSnow','snowy'],['fsCut','sawn']]){const v=s.match(new RegExp(`@fragment fn ${e}\\((\\w+):VO\\)->FO\\{`))?.[1];swap(`@fragment fn ${e}(${v}:VO)->FO{`,`@fragment fn ${e}(${v}:VO)->FO{return ${n}(${v});}\nfn ${n}(${v}:VO)->FO{`)}swap('return greyed(o,.34);','return kicker(o);');s=deepened(s);return 'diagnostic(off,derivative_uniformity);\n'+s.replace('\n// gulls: thirteen',()=>KICKER+'\n// gulls: thirteen')};   // a face of a ramp is one face all over a triangle, so its branches do no harm to how fast things change from dot to dot
// puts it into the shaders of a run: shaders:(l,s)=>snowed(l,air(l,s,{})). first: the layer of its first sheet
export const snowed=(l,s)=>l!=='world'?s:s.replace('\n// gulls: thirteen',()=>KIND()+SNOW+'\n// gulls: thirteen');
