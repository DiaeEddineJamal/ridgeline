// What he wears on the snow course: a shell jacket, wide trousers, boots, a pack with the wing in it. All of it is his own scanned body and the simulated shirt, grown outward at rest before the bones turn it (SKIN), and painted anew (RIDER). only the pack is a thing of its own
// The amounts of snow by place (boots most, helmet least) and the thickness toward the feet and on what faces up are after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT. there they are fixed; here they come from the ride (cover in board.js)
import {net} from './board.js';
// ---------- the pack, in the axes of the body at rest: he looks down the y axis, his left is +x. its middle is where the wing starts from (BACK in sail.js)
export const pack=()=>{const M=net(),{patch}=M,{PI,sin,cos,abs,sign,min,max}=Math,sup=(t,p)=>[sign(cos(t))*abs(cos(t))**p,sign(sin(t))*abs(sin(t))**p],mix=(a,b,t)=>a+(b-a)*t;
  // how wide and how deep it is at a height v, 0 at the bottom, 1 at the top: fuller below, narrower above
  const W=v=>(.128-.020*v)*(1-max(0,(abs(v*2-1)-.62)/.38)**2.6*.42),D=v=>(.062-.012*v)*(1-max(0,(abs(v*2-1)-.55)/.45)**2.4*.70),Z=v=>mix(1.085,1.465,v),Y=v=>.166-.018*max(0,v-.6)/.4;
  const at=(u,v,k=1,out=0)=>{const[a,b]=sup(u*2*PI,.52);return[a*(W(v)*k+out),Y(v)+b*(D(v)*k+out),Z(v)]};
  patch((u,v)=>at(u,v),28,14,10);patch((u,v)=>{const p=at(u,1,1-v);p[2]+=.006*v;return p},28,3,10);patch((u,v)=>{const p=at(u,0,1-v);p[2]-=.006*v;return p},28,2,10,true);
  // the lid that folds over the top, a pocket on the back, two straps that press it together, a loop to carry it by
  patch((u,v)=>at(.03+.44*u,mix(.70,.97,v),1,.007+.004*sin(PI*v)),16,5,11);patch((u,v)=>at(.03+.44*u,.70,1,.011*v),16,1,11,true);
  patch((u,v)=>{const e=min(1,min(u,1-u)*9,min(v,1-v)*7),p=at(.11+.28*u,mix(.12,.60,v),1,.017*Math.sqrt(max(0,e*(2-e))));return p},16,12,10);
  for(const v0 of[.22,.52])for(const o of[0,1])patch((u,v)=>at(o?.5+.06-.20*u:-.06+.20*u,v0+.035*(v-.5)+.02*u,1,.0045),8,1,12,!!0);
  patch((u,v)=>{const t=PI*u,q=2*PI*v;return[.030*cos(t)*1.0+.004*cos(q)*cos(t),.125+.006*sin(q),1.462+.030*sin(t)+.004*cos(q)*sin(t)]},10,5,12);
  return M.done()};
const vec=a=>`vec3f(${a.map(x=>x.toFixed(5))})`,S=[.19839,-.01765,1.38684],E=[.38314,-.01585,1.17461],W=[.51244,-.20014,1.05111],len=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])),dir=(a,b)=>b.map((x,i)=>(x-a[i])/len(a,b));
// ---------- places on him, for both shaders: how far along the arm, from the shoulder, and which way is off it. straps of the pack
const PLACES=/*wgsl*/`
const WS_=${vec(S)};const WE_=${vec(E)};const WU_=${vec(dir(S,E))};const WF_=${vec(dir(E,W))};const WL_=${len(S,E).toFixed(5)};const WM_=${len(E,W).toFixed(5)};
// xyz: off the arm, w: how far it is from the shoulder along it. rad: how far this place is from its middle line
fn armAt(R:vec3f,rad:ptr<function,f32>)->vec4f{let q=vec3f(abs(R.x),R.yz);let a=clamp(dot(q-WS_,WU_),-.05,WL_);let b=clamp(dot(q-WE_,WF_),0.,WM_+.06);let d1=q-WS_-WU_*a;let d2=q-WE_-WF_*b;let l1=length(d1);let l2=length(d2);let w=smoothstep(-.022,.022,l1-l2);*rad=mix(l1,l2,w);let o=normalize(mix(d1/max(l1,1e-4),d2/max(l2,1e-4),w)+vec3f(1e-5));return vec4f(o.x*sign(R.x),o.yz,mix(a,WL_+b,w));}
// down the chest, padded, and from there as a band round the side to the foot of the pack
fn strapX(z:f32)->f32{return .098+.040*smoothstep(1.27,1.13,z);}
fn strapOn(R:vec3f,e:f32)->f32{return max(smoothstep(.0215+e,.0215-e,abs(abs(R.x)-strapX(R.z)))*step(R.y,.10)*smoothstep(1.125-e,1.125+e,R.z)*max(step(R.y,-.06),step(1.32,R.z)),bandOn(R,e));}
fn bandOn(R:vec3f,e:f32)->f32{return smoothstep(.010+e,.010-e,abs(R.z-1.133-.15*max(R.y,-.10)))*step(.128,abs(R.x))*step(R.y,.10);}
fn legM(z:f32)->vec2f{if(z<.511){return mix(vec2f(.198,-.014),vec2f(.149,-.027),(z-.072)/.439);}return mix(vec2f(.149,-.027),vec2f(.109,-.025),(z-.511)/.418);}
`;
// ---------- the body grows. R: where the point is at rest, v: the same with the folds of its pose, pt: which part it is
const GROW=/*wgsl*/`${PLACES}
fn wv_(x:f32,a:f32,s:f32)->f32{let k=sin(x+1.6*sin(a*1.7+s)+.7*sin(a*3.1-x*.31+s*2.));return k*k*sign(k)*.6+k*.4;}
// jacket sleeves out of the bare arms, a collar out of the neck, trousers out of the jeans, boots out of the shoes
fn grown(v:vec3f,R:vec3f,pt:f32)->vec3f{let ax=abs(R.x);let sx=sign(R.x);
 if(pt>4.5&&pt<5.5){if(ax>.17&&R.z<1.45){var r=0.;let q=armAt(R,&r);let t=q.w;let on=smoothstep(.085,.135,t);if(on<=0.){return v;}
   let to=mix(mix(mix(.0665,.0600,smoothstep(.20,.29,t)),.0530,smoothstep(.29,.38,t)),.0425,smoothstep(.38,.50,t));
   let a=atan2(dot(vec3f(q.x*sx,q.yz),vec3f(-WU_.z,0.,WU_.x)),q.y);let el=exp(-sq2((t-WL_)/.055));let fore=smoothstep(.30,.36,t)*smoothstep(.505,.47,t);
   // folds: stacked in the bend of the elbow, loose and slanting down the forearm, pushed together over the cuff
   let f=el*.0052*wv_(t*175.,a,sx)+(.0022+.0016*sin(a*2.+sx))*(1.-el)*wv_(t*96.+a*1.6,a,2.+sx)+fore*.0030*wv_(t*150.-a*2.,a,5.+sx)*smoothstep(.40,.48,t);
   // the cuff: a band drawn tight round the wrist, over the glove
   let cu=smoothstep(.490,.497,t);let end=smoothstep(.531,.522,t);let d=mix(max(to-r,.006)+f,max(.0385-r,.0045),cu)*end;return v+q.xyz*d*on;}
  if(ax<.13&&R.z>1.42){let c=vec2f(0.,mix(-.012,-.040,smoothstep(1.47,1.58,R.z)));let o=normalize(R.xy-c+vec2f(1e-5));let k=smoothstep(1.44,1.475,R.z)*smoothstep(1.541,1.532,R.z);return v+vec3f(o*.0145,0.)*k;}return v;}
 if(pt>.5&&pt<1.5){let c=legM(R.z);let p=vec2f(ax-c.x,R.y-c.y);let o=normalize(p+vec2f(1e-5));let a=atan2(o.y,o.x);let z=R.z;let knee=exp(-sq2((z-.50)/.07))*smoothstep(-.3,.5,o.y);let low=smoothstep(.34,.12,z);
  let d=.0105+.0085*smoothstep(.72,.50,z)+.0095*smoothstep(.45,.16,z)+(.0024+.0022*low)*wv_(z*92.+a*1.3,a,sx)+low*.0040*wv_(z*150.-a,a,3.+sx)+knee*.0055*wv_(z*140.,a,1.);
  // the hem hangs over the boot, wider behind than in front. at the waist it goes back under the jacket
  let e=d*smoothstep(1.0,.90,z)+.006*smoothstep(.12,.06,z);var g=v+vec3f(o.x*sx,o.y,0.)*e;let gap=.004;if(z>.60&&g.x*sx<gap){g.x=max(v.x*sx,min(g.x*sx,gap))*sx;}g.z-=.012*smoothstep(.12,.055,z);return g;}
 if((pt>1.5&&pt<2.5)||pt>13.5){let c=vec2f(.203,-.082);var q=vec3f((ax-c.x)*1.15,(R.y-c.y)*1.06,R.z);
  if(R.z>.0965&&pt<2.5){let s=vec2f(mix(.203,.196,smoothstep(.10,.21,R.z)),-.010);let o=normalize(vec2f(ax,R.y)-s+vec2f(1e-5));let r=.0615+.0035*smoothstep(.185,.205,R.z)-.004*smoothstep(.19,.213,R.z);return vec3f((s.x+o.x*r)*sx,s.y+o.y*(r+.006),R.z);}
  if(R.z>.008){q.z=.008+(R.z-.008)*1.20;}if(pt>13.5){q.z+=.0015;}return vec3f((c.x+q.x)*sx,c.y+q.y,q.z);}
 return v;}
// the shirt becomes the body of the jacket. how far its places go out: a hand's breadth of air under it, less at the hem, where it is drawn in, and the end of each short sleeve goes in under the long one
fn padded(R:vec3f)->vec3f{let ax=abs(R.x);var r=1.;let q=armAt(R,&r);if(ax>.17&&r<.100){let k=smoothstep(.10,.16,q.w);return q.xyz*mix(.006,min(.0635-r,0.),k);}
 let o=normalize(vec3f(R.x*.62,R.y+.022,max(0.,R.z-1.40)*1.6)+vec3f(1e-5));let hem=smoothstep(.985,.90,R.z);return o*(.0125-.004*hem+.0050*strapOn(R,.005)+.0016*sin(R.z*62.+2.*sin(R.x*21.))*smoothstep(1.40,1.30,R.z)*(1.-hem));}
fn sq2(x:f32)->f32{return x*x;}
`;
// ---------- how all of it is painted
const PAINT=/*wgsl*/`${PLACES}
// the colours follow what the menu says (Frame.sty). the player's washed white shirt becomes burnt orange, his old denim dark petrol: orange stands out from snow and sky at any speed
fn main_()->vec3f{if(F.who.z<.5){return select(vec3f(.600,.128,.012),F.sty[0].rgb*1.05,F.sty[0].w>0.);}if(nic()){return F.sty[0].rgb*vec3f(1.65,.75,.70);}return F.sty[0].rgb*1.15;}
fn dark_()->vec3f{if(F.who.z<.5){return vec3f(.010,.036,.046);}if(nic()){return vec3f(.026,.026,.029);}return min(F.sty[4].rgb,vec3f(.42));}
fn legs_()->vec3f{let k=F.sty[1].rgb;if(F.who.z<.5){return select(vec3f(.066,.078,.102)*k,vec3f(.011,.040,.050),distance(k,vec3f(1.))<.01);}return select(vec3f(.066,.078,.102),vec3f(.185,.130,.070),nic())*k;}
const CREAM=vec3f(.52,.47,.37);
fn nought(a:vec3f,r:f32)->Mat{var m:Mat;m.alb=a;m.rough=r;m.f0=vec3f(.035);m.sheen=vec3f(.004);m.sr=.5;m.coat=0.;m.tr=vec3f(0.);m.occ=1.;return m;}
// woven shell: a fine grid of thicker threads, a little uneven, that never quite lies flat
fn shell(a:vec3f,u:vec2f,px:f32)->Mat{var m=nought(a,.60);let n=fb2(u*31.);let g=max(line(fract(u.x*190.)-.5,.10,px*190.),line(fract(u.y*190.)-.5,.10,px*190.))*smoothstep(.0022,.0009,px);let w=vn2(u*vec2f(1700.,900.))*smoothstep(.0014,.0006,px);
 m.alb*=(.86+.26*n)*(1.-.10*g)*(.94+.12*w);m.rough=.56+.10*n;m.sheen=a*.05+.002;hgt=.00005*g+.00004*w+.00035*n;return m;}
fn seam(x:f32,px:f32)->f32{return line(x,.0011,px);}
// the dark yoke over the shoulders goes on down to the top of the sleeve, the same on every net that lies there. x: how much of it, y: how much of the pale line under it
fn yoke_(t:f32,z:f32,px:f32)->vec2f{let d=t-.052;let up=smoothstep(1.25,1.33,z);return vec2f(smoothstep(px,-px,d),line(d-.0045,.0032,px))*up;}
fn stitch(x:f32,along:f32,px:f32)->f32{return line(abs(x)-.0042,.0005,px)*step(.38,fract(along*260.))*smoothstep(.0020,.0008,px);}
fn clad(o:VO,px:f32)->Mat{let r=o.r;let ax=abs(r.x);let sx=sign(r.x);let J=main_();let K=dark_();
 switch(o.id){
 case 0u,5u:{var rad=0.;let q=armAt(r,&rad);let t=q.w;let arm=ax>.17&&r.z<1.45&&(o.id==5u||rad<.100);ink_=.93;loose_=1.;
  if(arm){let v3=vec3f(q.x*sx,q.yz);let a=atan2(dot(v3,vec3f(-WU_.z,0.,WU_.x)),q.y);var m=shell(J,vec2f(a*.055,t),px);
   // round the upper arm runs a dark band between two pale ones: under it lies the seam where the short sleeve ends
   let b=abs(t-.186);let e=px;m.alb=mix(m.alb,CREAM*(.8+.3*fb2(vec2f(a,t*40.)*7.)),smoothstep(.0305+e,.0305-e,b));m.alb=mix(m.alb,K,smoothstep(.0245+e,.0245-e,b));hgt+=.0006*smoothstep(.0315,.0300,b);
   // the seam along the underside, the patch at the elbow
   let un=sin(a)*.055;let und=step(cos(a),0.);m.alb*=1.-.35*seam(un,px)*und;hgt-=.0007*seam(un,px)*und;
   let el=length(vec2f((t-WL_-.012)*.80,sin(a-2.6)*.055))-.044;let ep=smoothstep(e,-e,el)*step(0.,cos(a-2.6));m.alb=mix(m.alb,K*(.9+.3*fb2(vec2f(a*3.,t*50.))),ep);m.rough=mix(m.rough,.72,ep);hgt+=.0009*ep;m.alb=mix(m.alb,CREAM*.7,stitch(el+.006,a*.06+t,px)*ep);
   // the cuff: ribbed rubber cloth with a tab to pull it shut
   if(t>.490){let rb=sin(a*46.)*smoothstep(.0022,.0009,px);m=nought(K*1.0*(1.+.16*rb),.72);m.sheen=vec3f(.010);hgt=.0004*rb+.0012*smoothstep(.490,.493,t);let ta=smoothstep(e,-e,rbox(vec2f(sin(a-1.3)*.040,t-.508),vec2f(.017,.0085),.003))*step(0.,cos(a-1.3));m.alb=mix(m.alb,J*.95,ta);hgt+=.0014*ta;m.alb=mix(m.alb,vec3f(.018),smoothstep(.523,.529,t));m.occ=1.-.6*smoothstep(.522,.530,t);}
   m.occ*=1.-.4*smoothstep(.004,.0,abs(t-.489));{let yk=yoke_(t,r.z,px);m.alb=mix(m.alb,K*(.9+.25*fb2(r.xz*30.)),yk.x);m.alb=mix(m.alb,CREAM,yk.y);hgt+=.0008*yk.x;}return m;}
  if(o.id==5u){// round the neck: the collar of the jacket, above it a scarf of dark fleece up into the helmet
   let n=fb2(vec2f(r.x*140.,r.z*160.)+r.y*90.);if(r.z>1.534||r.z<1.44||ax>.13){var m=nought(vec3f(.020,.021,.024)*(.7+.6*n),.95);m.sheen=vec3f(.018);hgt=.0006*n;return m;}
   var m=shell(J,vec2f(atan2(r.x,-r.y-.02)*.07,r.z),px);m.alb=mix(m.alb,K,smoothstep(1.525-px,1.525+px,r.z+select(0.,.2,F.eye.x>.5)));hgt+=.0008*smoothstep(1.524,1.527,r.z);let zi=line(r.x,.0035,px)*step(r.y,-.03);m.alb=mix(m.alb,vec3f(.022),zi);return m;}
  // the trunk. a dark yoke over the shoulders with a pale line under it, a zip in front, pockets, seams down the sides, a drawn hem
  var m=shell(J,vec2f(atan2(r.x,-(r.y+.02))*.16,r.z),px);let bk=smoothstep(-.02,.03,r.y);let yo=r.z-mix(1.372-.16*ax,1.355+.10*ax,bk);let y1=smoothstep(-px,px,yo);m.alb=mix(m.alb,K*(.9+.25*fb2(r.xz*30.)),y1);m.alb=mix(m.alb,CREAM,line(yo+.0045,.0032,px));hgt+=.0008*y1;
  let hz=r.z-hemZ(r);let he=smoothstep(.034+px,.034-px,hz);let hr=sin(atan2(r.x,r.y+.02)*75.)*smoothstep(.0024,.0010,px);m.alb=mix(m.alb,K*(1.+.15*hr),he);hgt+=he*(.0004*hr-.0010);
  let sd=(r.y+.022)*step(.10,ax);let ss=seam(sd,px)*step(.10,ax)*step(r.z,1.27);m.alb*=1.-.35*ss;hgt-=.0008*ss;m.alb=mix(m.alb,J*.55,stitch(sd,r.z,px)*step(.10,ax)*step(r.z,1.27)*(1.-he));
  if(r.y<-.03){let z0=line(r.x,.0046,px);let te=step(.5,fract(r.z*300.))*smoothstep(.0016,.0007,px);m.alb=mix(m.alb,vec3f(.016)+.05*te*line(r.x,.0022,px),z0);hgt+=.0010*z0;m.rough=mix(m.rough,.45,z0);
   let po=vec2f(ax-.098+.35*(r.z-1.10),r.z-1.10);let pz=line(po.x,.0028,px)*step(abs(po.y),.062);m.alb=mix(m.alb,vec3f(.018),pz);hgt-=.0009*pz;}
  // the straps of the pack over the shoulders, webbing with a padded middle, and the one across the chest
  let st=strapOn(r,px*.7);if(st>0.){let u=select(abs(ax-strapX(r.z)),0.,bandOn(r,px)>.5);let wb=sin((r.z+r.y)*2300.)*smoothstep(.0014,.0006,px);let g=fb2(vec2f(r.x,r.z+r.y)*70.);m.alb=mix(m.alb,vec3f(.024,.025,.028)*(.75+.5*g)*(1.+.15*wb),st);m.alb=mix(m.alb,CREAM*.55,st*line(u-.0165,.0008,px));m.rough=mix(m.rough,.78,st);hgt=mix(hgt,.0030*smoothstep(.0215,.012,u)+.0001*wb,st);m.sheen=mix(m.sheen,vec3f(.006),st);}
  m.occ*=1.-.5*smoothstep(.0050,.0,abs(abs(ax-strapX(r.z))-.0235))*step(r.y,-.06)*step(1.13,r.z);
  if(r.y<-.04){let cs=smoothstep(.0095+px,.0095-px,abs(r.z-1.285))*step(ax,.085);m.alb=mix(m.alb,vec3f(.024),cs);hgt+=.0016*cs;let bu=smoothstep(px,-px,rbox(vec2f(r.x-.012,r.z-1.285),vec2f(.019,.0125),.004));m.alb=mix(m.alb,vec3f(.05),bu);m.rough=mix(m.rough,.35,bu);hgt+=.0022*bu;}
  m.occ*=1.-.7*inside_;m.alb=mix(m.alb,K*.8,inside_);return m;}
 case 1u,12u,13u:{let L=legs_();let c=legM(r.z);let p=vec2f(ax-c.x,r.y-c.y);let a=atan2(p.y,p.x);var m=shell(L,vec2f(a*.08,r.z),px);let K2=L*.45+.004;loose_=1.;
  // seams outside and inside, a darker panel over knee and shin, a pocket on the thigh, cuffs of hard cloth
  let kn=smoothstep(-px,px,.050-abs(p.x+.004))*step(p.y,0.)*smoothstep(.27-px,.27+px,r.z)*smoothstep(.63+px,.63-px,r.z);m.alb=mix(m.alb,K2,kn);hgt+=.0007*kn;let se=p.y*step(0.,p.x);let s1=seam(se,px)*step(.02,p.x);m.alb*=1.-.4*s1;hgt-=.0008*s1;m.alb=mix(m.alb,L*2.2+.01,stitch(se,r.z,px)*step(.02,p.x));
  let po=rbox(vec2f((a-.35)*.095,r.z-.715),vec2f(.052,.068),.008);let pi_=smoothstep(px,-px,po);hgt+=.0016*pi_;m.alb*=1.-.35*line(po,.0012,px);let fl=pi_*smoothstep(.750-px,.750+px,r.z);hgt+=.0012*fl;m.alb=mix(m.alb,main_()*.9,pi_*line(r.z-.7475,.0022,px));
  let cu=smoothstep(.150+px,.150-px,r.z);m.alb=mix(m.alb,vec3f(.020,.021,.023)*(.8+.4*fb2(vec2f(a*9.,r.z*60.))),cu);m.rough=mix(m.rough,.74,cu);hgt+=.0008*cu;m.alb=mix(m.alb,CREAM*.6,line(r.z-.1535,.0011,px));
  m.occ=1.-.45*smoothstep(.0045,.0,abs(r.z-.1505));return m;}
 case 2u,14u:{// boots: grey felt and rubber, a stiff shell round the heel, laces, a thick sole
  let z=r.z;let y=r.y;let fx=ax-.203;let n=fb2(vec2f(r.x*90.+y*50.,z*90.+y*30.));if(o.id==14u){var m=nought(vec3f(.30,.075,.012)*(.6+.6*n),.8);hgt=.0002*sin((ax-y)*2100.)*smoothstep(.0016,.0008,px);return m;}
  var m=nought(vec3f(.050,.052,.056)*(.72+.55*n),.62);m.sheen=vec3f(.006);hgt=.0004*n;
  if(z>.0965){let ly=z-.150;m.alb=mix(m.alb,vec3f(.020,.021,.023),line(ly,.016,px));hgt+=.0012*line(ly,.016,px);m.alb=mix(m.alb,main_()*.8,line(z-.188,.004,px));return m;}
  let so=smoothstep(.0125+px,.0125-px,z);let toe=smoothstep(-.158+px,-.158-px,y+fx*fx*8.);let he=smoothstep(-.004-px,-.004+px,y-.5*(z-.04));m.alb=mix(m.alb,vec3f(.022,.023,.025),max(toe,he)*(1.-so));hgt+=.0012*max(toe,he);m.alb=mix(m.alb,CREAM*.55,line(y-.5*(z-.04)+.007,.0010,px)*(1.-so));
  let lu=step(.5,fract(y*46.+abs(fx)*9.))*step(z,.002);m.alb=mix(m.alb,vec3f(.030)*(.8+.5*n),so);m.alb*=1.-.4*lu;m.rough=mix(m.rough,.55,so);hgt+=.0010*so-.0016*lu;m.occ=1.-.4*line(z-.0135,.0020,px);return m;}
 case 11u:{return nought(K*.7+.004,.9);}
 default:{var n0=o.n;return material(o,&n0,px);}}}
// ---------- snow that hangs on things: patches with a thick edge, first in what is rough and what faces up. a: how much, 0 to 1. x: how much of this place is under it
// grains in the weave first, then crumbs, then whole patches that run together. each noise is asked on two planes, so that no side of him shows it drawn out
fn grain_(p:vec3f,k:f32)->f32{return .5*(vn2(p.xz*k+p.y*k*.31)+vn2(p.yz*k+vec2f(p.x*k*.37+9.,4.)));}
fn hung(p:vec3f,N:vec3f,a0:f32,px:f32)->f32{let a=a0*(.55+.62*sat(N.z*.6+.4));if(a<.02){return 0.;}let far=smoothstep(.0030,.0012,px);let g=mix(.5,grain_(p,520.),far);let f=mix(.5,grain_(p,190.),smoothstep(.007,.003,px));let w=grain_(p,38.)*.60+grain_(p,95.)*.40;
 let patch_=smoothstep(.80-a*.80,1.10-a*.62,w*.72+f*.34+g*.16);let dust=sat(a*1.5-.05)*smoothstep(.30,.95,f*.55+g*.65+(w-.5)*.9)*.50;return max(patch_,dust);}
fn frosted(m:ptr<function,Mat>,c:f32,p:vec3f,px:f32){if(c<=0.){return;}let g=vn2(vec2f(p.x+p.y,p.z-p.y)*640.)*smoothstep(.0020,.0008,px);let k=sat(c*1.08)*.95;(*m).alb=mix((*m).alb,vec3f(.80,.83,.88)*(.88+.16*g),k);(*m).rough=mix((*m).rough,.92,k);(*m).f0=mix((*m).f0,vec3f(.025),k);(*m).coat*=1.-k;(*m).sheen*=1.-k;(*m).occ=mix((*m).occ,1.,k*.6);hgt=mix(hgt,.0014*c*c+.0004*g,k);}
fn snowed_(o:VO,id:u32,N:vec3f,m:ptr<function,Mat>,px:f32){let L=F.mate[0].y;let B=F.mate[0].z;let z=o.r.z;var a=0.;switch(id){case 2u,14u:{a=L*1.02;}case 1u,12u,13u:{a=L*mix(.36,.98,smoothstep(.50,.10,z))+.35*B;a*=mix(1.,.55,smoothstep(.60,.95,z));}case 0u,5u:{a=B*mix(.95,.62,smoothstep(.95,1.35,z))+.10*L*smoothstep(1.05,.88,z);}case 3u,10u:{a=B*.80;}case 4u:{a=B*.55;}default:{}}
 a=max(a,o.rn.y*.84);if(a>.02){frosted(m,hung(o.r,N,a,px),o.r,px);}}
// ---------- the board and the pack (board.js, Kit)
struct KitS{bm:mat4x4f,bp:mat4x4f,pm:mat4x4f,pp:mat4x4f,a:vec4f,b:vec4f};@group(1) @binding(5) var<uniform> KT:array<KitS,6>;
struct KO{@builtin(position) p:vec4f,@location(0) w:vec3f,@location(1) n:vec3f,@location(2) r:vec3f,@location(3) k:vec4f,@location(4) c:vec4f,@location(5) q:vec4f,@location(6) oc:vec2f,@location(7) @interpolate(flat) i:u32};
// the bend: from the bindings outward the tips come up, and between them the middle goes down
fn bent(p:vec3f,b:f32,g:f32)->vec3f{var q=p;let y=abs(p.y);let e=max(y-.20,0.)/.585;q.z+=b*(e*e-.12);q.y*=mix(.60,1.,g);if(p.z>${(-.021).toFixed(3)}&&y<.44){q.z=mix(-.024,q.z,sat(g*1.6-.4));}return q;}
fn flat_(p:vec3f,f:f32)->vec3f{return vec3f(p.x*(1.+.03*f),mix(p.y,.112+(p.y-.112)*.52,f),p.z);}
@vertex fn vsK(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) a:vec4f,@builtin(instance_index) i:u32)->KO{var o:KO;let S=KT[i];let pk=a.x>9.5;var P:vec4f;var Q:vec4f;var N:vec3f;
 if(pk){let q=vec4f(flat_(p,S.b.z),1.);P=S.pm*q;Q=S.pp*q;N=(S.pm*vec4f(n,0.)).xyz;}else{P=S.bm*vec4f(bent(p,S.a.x,S.a.z),1.);Q=S.bp*vec4f(bent(p,S.a.y,S.a.z),1.);N=(S.bm*vec4f(n,0.)).xyz;}
 let H=vec4f(P.xyz,1.);o.p=F.vp*H;o.w=P.xyz;o.n=N;o.r=p;o.k=a;o.c=F.vpN*H;o.q=F.vpP*vec4f(Q.xyz,1.);o.i=i;let bk=normalize(N);o.oc=among(u32(F.who.y),o.w+bk*.01,bk,select(0u,3u,pk));return o;}
@vertex fn vsKS(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) a:vec4f,@builtin(instance_index) i:u32)->@builtin(position) vec4f{let S=KT[i];if(a.x>9.5){return F.sunR*vec4f((S.pm*vec4f(flat_(p-n*.002,S.b.z),1.)).xyz,1.);}return F.sunR*vec4f((S.bm*vec4f(bent(p,S.a.x,S.a.z),1.)).xyz,1.);}
fn tri_(x:f32)->f32{return abs(fract(x)-.5)*2.;}
// the ridge against the sun: straight flanks, each peak another height
fn ridge(x:f32,s:f32)->f32{return .55*tri_(x*3.1+s)+.28*tri_(x*7.3+s*2.3+.2)+.12*tri_(x*17.+s*1.7);}
// our own top sheet: the sun over the ridge, as on the shirt, seen with the nose up. below the ridge the lines of a map, on the tail three bars
fn sheetTop(p:vec2f,px:f32)->vec3f{let e=px*.8;let J=main_();let x=p.x;let y=p.y;let night=vec3f(.010,.034,.044);let dusk=mix(vec3f(.60,.125,.012),vec3f(.62,.30,.035),smoothstep(.62,.20,y));
 var c=mix(vec3f(.52,.075,.014),vec3f(.66,.33,.045),smoothstep(.74,.16,y));let sun=vec2f(x,y-.455);let l=length(sun);let R=.098;
 // the sun, cut by bars that grow thicker downward
 let cut=smoothstep(-e,e,abs(fract((y-.357)/.0285)-.5)*.0285-mix(.0112,.0040,smoothstep(.365,.495,y)));let di=smoothstep(R+e,R-e,l)*max(cut,smoothstep(.480-e,.480+e,y));c=mix(c,vec3f(.80,.66,.36),di);c=mix(c,vec3f(.80,.66,.36)*.9,line(l-R-.012,.0018,px)*step(.395,y));
 // rays from the sun out to the nose
 {let an=atan2(x,y-.455);let ry=smoothstep(.0,.06,abs(fract(an*3.2)-.5)-.27)*smoothstep(R+.022,R+.030,l)*step(.455,y);c=mix(c,vec3f(.72,.40,.075),ry*.75);}
 // three ridges one behind the other
 let h1=.215+.075*ridge(x,.13);let h2=.140+.085*ridge(x*.9,.61);let h3=.040+.095*ridge(x*.8+.3,.27);
 c=mix(c,vec3f(.34,.045,.020),smoothstep(e,-e,y-h1));let sn=smoothstep(e,-e,y-h2);c=mix(c,vec3f(.050,.040,.050),sn);
 // snow on the flanks that look at the light
 let up=ridge(x*.9+.004,.61)-ridge(x*.9-.004,.61);c=mix(c,vec3f(.62,.60,.55),sn*step(0.,up)*smoothstep(-.050-e,-.050+e,y-h2+.030*tri_(x*31.)));
 c=mix(c,night,smoothstep(e,-e,y-h3));let un=smoothstep(e,-e,y-h3+.012);
 let f=fb2(p*vec2f(9.,5.)+3.)*9.;let ln=line(fract(f)-.5,.045,px*55.);c=mix(c,vec3f(.030,.135,.150),ln*un*.8*smoothstep(-.60,-.40,y)*smoothstep(.0045,.0020,px));
 for(var i=0;i<3;i++){let b=line(y+.520+f32(i)*.036,.0125-.0032*f32(i),px);c=mix(c,select(select(vec3f(.62,.30,.035),vec3f(.60,.125,.012),i==1),vec3f(.80,.66,.36),i==0),b);}
 let hw=.131;c=mix(c,vec3f(.80,.66,.36),line(abs(x)-(hw-.013-.013*(1.-sat(y*y/.265))),.0011,px)*step(abs(y),.50)*.8);if(nic()){c=c.bgr*vec3f(1.,.75,.65);}else if(aic()){c=c.rbg*vec3f(.95,1.1,1.);}return c;}
fn kitMat(o:KO,px:f32,ff:bool)->Mat{let r=o.r;let k=u32(o.k.x+.5);let n=fb2(r.xy*vec2f(60.,33.)+r.z*40.);hgt=0.;switch(k){
 case 0u:{var m=nought(sheetTop(r.xy,px),.34);m.coat=1.;let sc=smoothstep(.975,.995,vn2(vec2f(r.x*1300.+r.y*90.,r.y*22.)))+smoothstep(.98,.996,vn2(vec2f(r.x*60.,r.y*1500.+r.x*300.)));m.alb+=vec3f(.10)*sat(sc)*smoothstep(.0028,.0010,px);m.rough+=.12*n;return m;}
 case 1u:{// the base: waxed and brushed along, pale scratches the same way, a big sun, steel along the edge where it touches the snow
  let br=vn2(vec2f(r.x*2100.,r.y*7.))*.5+vn2(vec2f(r.x*700.,r.y*3.))*.5;let l=length(vec2f(r.x,r.y+.02)*vec2f(1.,.62));var a=mix(vec3f(.62,.30,.035),vec3f(.012,.040,.050),smoothstep(-px,px,abs(r.y+.02)-.42));a=mix(a,vec3f(.60,.125,.012),smoothstep(.115+px,.115-px,l));a=mix(a,vec3f(.80,.66,.36),line(l-.135,.006,px));
  if(nic()){a=a.bgr;}else if(aic()){a=a.rbg;}var m=nought(a*(.62+.55*br),.26+.22*br);let s=smoothstep(.90,.985,vn2(vec2f(r.x*900.+r.y*13.,r.y*2.6+5.)))*smoothstep(.0035,.0012,px);m.alb=mix(m.alb,vec3f(.55,.53,.50),.45*s);m.f0=vec3f(.050);m.coat=.35;hgt=-.00012*s;
  let hw=.131-.013*max(0.,1.-r.y*r.y/.265);let st=smoothstep(hw-.0052-px,hw-.0052+px,abs(r.x))*smoothstep(.605,.595,abs(r.y));if(st>0.){m.alb=mix(m.alb,vec3f(.10),st);m.f0=mix(m.f0,vec3f(.62,.61,.59),st);m.rough=mix(m.rough,.20+.18*br,st);m.coat*=1.-st;}return m;}
 case 2u:{let st=step(o.k.z*0.+o.k.y,.42)*smoothstep(.605,.595,abs(r.y));var m=nought(mix(vec3f(.022),vec3f(.10),st),mix(.5,.22+.15*n,st));m.f0=mix(vec3f(.04),vec3f(.62,.61,.59),st);return m;}
 case 3u:{var m=nought(vec3f(.024,.025,.028)*(.75+.5*n),.48);return m;}
 case 4u:{let e=abs(o.k.z-.5);var m=nought(vec3f(.028,.029,.032)*(.7+.6*n),.52);let ri=step(.5,fract(o.k.y*34.))*step(e,.20);hgt=.0009*ri*smoothstep(.0040,.0016,px);m.alb=mix(m.alb,main_()*.85,line(e-.33,.045,px*22.));return m;}
 case 5u:{var m=nought(vec3f(.030,.031,.034)*(.7+.6*n),.50);let u=abs(o.k.y-.5);let v=o.k.z;let ho=smoothstep(.02,-.02,rbox(vec2f(u-.20,v-.60),vec2f(.075,.17),.05));m.alb=mix(m.alb,vec3f(.006),ho);m.alb=mix(m.alb,main_()*.9,smoothstep(.02,-.02,rbox(vec2f(u,v-.62),vec2f(.06,.20),.04)));m.occ=1.-.5*ho;return m;}
 case 6u:{var m=nought(vec3f(.08),.30);m.f0=vec3f(.50,.49,.47);return m;}
 // the pack: heavy cloth, the lid in the colour of the jacket, the print of the shirt on the pocket behind
 case 10u:{var m=shell(dark_()*.9+.002,vec2f(atan2(r.x,r.y-.11)*.13,r.z),px);m.rough=.68;let zi=line(r.z-1.150-.02*cos(r.x*14.),.0030,px)*step(.19,r.y);m.alb=mix(m.alb,vec3f(.016),zi);hgt-=.0008*zi;
  let sd=smoothstep(.075,.095,abs(r.x));m.alb=mix(m.alb,main_()*.85,sd*smoothstep(1.20+px,1.20-px,r.z)*step(.14,r.y));
  if(r.y>.18&&F.who.z<.5){let uv=vec2f(.5-r.x/.200,(1.338-r.z)/.200);if(all(uv>vec2f(0.))&&all(uv<vec2f(1.))){let t=textureSampleLevel(tArt,sW,uv,0,clamp(log2(px*1024./.2),0.,8.));let a=t.a*(.80+.25*fb2(r.xz*150.));m.alb=mix(m.alb,pow(t.rgb/max(t.a,.02),vec3f(2.2))*1.05,sat(a));m.rough=mix(m.rough,.5,t.a);}}
  else if(r.y>.18){let q=vec2f(r.x,r.z-1.245);let l=length(q);let d=smoothstep(.040+px,.040-px,l)*max(step(0.,q.y),step(.45,fract(q.y*95.)));m.alb=mix(m.alb,CREAM,d);}return m;}
 case 11u:{var m=shell(main_(),vec2f(r.x,r.z),px);let e=o.k.z;m.alb=mix(m.alb,CREAM,line(e-.10,.028,px*9.));m.alb=mix(m.alb,vec3f(.018),line(r.x,.0105,px)*step(.15,r.y));hgt+=.0012*line(r.x,.0105,px);return m;}
 default:{var m=nought(vec3f(.022,.023,.026)*(.7+.6*n),.7);hgt=.0002*sin(r.x*2300.)*smoothstep(.0014,.0006,px);return m;}}}
@fragment fn fsK(o:KO,@builtin(front_facing) ff:bool)->FO{if(F.eye.y>0.&&F.eye.y>noiseT(o.p.xy)){discard;}let V=normalize(F.cam.xyz-o.w);var N=normalize(o.n);if(dot(N,V)<0.&&!ff){N=-N;}let gn=N;let px=distance(F.cam.xyz,o.w)*F.cR.w;let S=KT[o.i];let k=u32(o.k.x+.5);
 var m=kitMat(o,px*F.cF.w*.7,ff);
 // snow: most on the top of the board, where nothing wipes it off but the boots, none on the base that runs on it
 var a=0.;if(k==0u){a=S.b.x*(.50+.34*smoothstep(.40,.62,abs(o.r.y))+.22*smoothstep(.34,.16,abs(abs(o.r.y)-.265)))-.10;}else if(k==3u){a=S.b.x*1.06;}else if(k==4u||k==5u||k==6u){a=S.b.x*.80;}else if(k>9u){a=S.b.y*.80+.06*S.b.x;}
 if(a>.02){let h=hung(select(vec3f(o.r.x,o.r.x*.8+o.r.y*.3,o.r.y),o.r,k>2u),N,a,px);frosted(&m,h,o.r,px);if(k==0u){hgt+=.0035*h;}}
 N=bump(o.w,N,hgt);let L=F.sun.xyz;let E=F.sunE.rgb;let nv=max(dot(N,V),.02);near_(F.brd.x,noiseT(o.p.xy+17.));soft_=.0030;let sw=shadowW(o.w,gn,noiseT(vec2f(9.,5.)),8,1.)*carS(o.w);let sr=shadowR(o.w,gn,o.p.xy);let vis=sw*sr.x;let nl=dot(N,L);
 var c=m.alb/PI*E*sat(nl)*smoothstep(0.,.12,nl)*vis+sunSpec(N,V,L,m.rough,m.f0)*E*vis;let sk=u32(F.who.y);let e0=lit(sk,o.w,N);let kd=dot(mix(gn,N,.55),F.key[sk].xyz);let am=o.oc.x*m.occ*mix(mix(.34,.55,sw),1.45,sat(kd*.62+.38)*mix(.35,1.,o.oc.y));c+=m.alb*e0*am;
 let R=reflect(-V,N);let so=sat(o.oc.x*1.1)*smoothstep(-.35,.30,dot(R,gn));c+=envR(R,m.rough)*envB(m.f0,m.rough,nv)*so;c+=e0*m.sheen*3.*pow(1.-nv,3.);
 if(m.coat>0.){let f=(.045+.80*pow(1.-nv,5.))*m.coat;c=c*(1.-f)+mirror(R,px)*f*so+sunSpec(N,V,L,.14,vec3f(.04))*m.coat*E*vis;}
 var fo:FO;fo.c=vec4f(fog(c,o.w),1.);let x=o.c.xy/o.c.w;let y=o.q.xy/o.q.w;fo.v=vec4f((x-y)*vec2f(.5,-.5),.985,0.);if(F.dbg.x==2.){fo.c=vec4f(N*.5+.5,1.);}return fo;}
`;
// ---------- put into the shaders of the body (RUN.shaders)
export const dressed=(l,s)=>{const swap=(a,b)=>{if(s.split(a).length!==2)throw new Error('winter: not in the shaders ('+l+'): '+a.slice(0,90));s=s.replace(a,()=>b)};
  if(l==='skin'){swap('@compute @workgroup_size(64) fn main(',GROW+'@compute @workgroup_size(64) fn main(');swap(' // the wind of the ride runs down the back of the shirt in small waves',' v=grown(v,rest[i].xyz,pt);\n // the wind of the ride runs down the back of the shirt in small waves');
    // where a long sleeve takes over from the short one the net has less to say, or the two part in the wind
    swap(' if(i<U_.ns){let e=(p-mid.xyz)*mix',' let own_=p;if(i<U_.ns){let e=(p-mid.xyz)*mix');swap(' pos[i]=vec4f(p,soil);',' if(pt<.5){let R=rest[i].xyz;{var r_=1.;let q_=armAt(R,&r_);if(abs(R.x)>.17&&r_<.100){p=mix(p,own_,.80*smoothstep(.06,.16,q_.w));}}p+=rq(r,padded(R));}\n pos[i]=vec4f(p,soil);');return s}
  if(l!=='rider')return s;const fs='@fragment fn fs(o:VO,@builtin(front_facing) ff_:bool)->FO{';swap(fs,PAINT+'@fragment fn fs(o_:VO,@builtin(front_facing) ff_:bool)->FO{var o=o_;');
  swap('var m=material(o,&N1,px*F.cF.w*.7);let gn=N;','var m=clad(o,px*F.cF.w*.7);let gn=N;let id_=o.id;if(o.id==5u||o.id==11u){o.id=0u;}');
  // the colours of the summer clothes are not laid over these
  swap('if(F.who.z<.5){if(o.id==0u&&F.sty[0].w>0.){','if(false){if(o.id==0u&&F.sty[0].w>0.){');swap('if(nic()){let l=dot(m.alb,vec3f(.2126,.7152,.0722));switch','if(false){let l=dot(m.alb,vec3f(.2126,.7152,.0722));switch');swap('if(aic()){let l=dot(m.alb,vec3f(.2126,.7152,.0722))/.46;','if(false){let l=dot(m.alb,vec3f(.2126,.7152,.0722))/.46;');
  swap('if(o.rn.y>.01&&(o.id<6u||o.id>9u)){','if(false){');swap(' N=bump(o.w,N,hgt);\n',' snowed_(o,id_,N,&m,px);N=bump(o.w,N,hgt);\n');return s};
