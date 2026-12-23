import {air} from './air.js';
import {LINING} from './lining.js';
// A road that follows a real one (line-<name>.js, made by build/line.mjs): its bends and its fall every few metres, and how the land lies across it. Gives what make() of a run gives (run-coast.js tells what that is)
export const real=(L,{cut=1,bank=1.25,calm=()=>0}={})=>function({RHW,clamp,mix,sst,noise,fbm}){
const COURSE=L.k.map((k,i)=>[i?L.step:.5,k*1e-5,L.g[i]*1e-4]),LEN=(L.k.length-1)*L.step,FINISH=L.finish,TOP=L.at[2],JOINT={at:0,x:L.at[0],y:L.at[1],z:L.at[2],h:L.at[3]},PARK=[FINISH+21,-(RHW+1.72)];
// how much the land rises (+) or falls (-) away from the road on the right (o 1) and on the left (o -1), metres a metre
const side=(s,o)=>{const l=o>0?L.r:L.l,f=clamp(s/L.step,0,l.length-1.001),i=Math.floor(f);return mix(l[i],l[i+1],f-i)*1e-3};
// the lesser of two, its corner rounded over k metres
const least=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
// uphill a shallow ditch and a cut bank, then the slope as it is. downhill a shoulder, then the bank the road was built up on, and the slope below it. calm(s): 1 where people live, there the ground is even
function profile(s,u){const w=RHW+.35;if(u>=-w&&u<=w)return -.02-.05*sst(RHW-.05,w,Math.abs(u));
  const o=Math.sign(u),d=Math.abs(u)-w,m=side(s,o),a=Math.abs(m),q=1-.85*calm(s,o),n=fbm(s*.05+31*o,d*.07,5),r=fbm(s*.33+7*o,d*.4,4),k=sst(.03,.16,a)*q;let h;
  if(m>0){const c=Math.max(0,d-1.15-.5*n),far=m*24*.34*cut*(1+.55*n)+m*.66*c;h=-.15*Math.exp(-(((d-.62)/.4)**2))+mix(m*d,least(bank*(1+.35*n)*c,far,1.3),k)}
  else{const c=Math.max(0,d-1.7-.6*n),far=a*24*.22+a*.78*c;h=-mix(a*d,least(.78*c,far,1.6),k)}
  return -.05-.04*Math.min(d,1.4)+h+(r*.42*sst(1,4,d)+n*1.1*sst(3,14,d))*q}
this.shape={side,calm};   // for the builders
return{COURSE,TOP,FINISH,PARK,JOINT,hillAt:s=>Math.max(side(s,1),side(s,-1)),ledgeAt:()=>0,profile,LEN}};
// ---------- the pictures of a real place: the shaders of the coast with its own colours, and the houses.
// earth, grass: two colours each of the ground far off. dry: how the ground beside the road is tinted. trim: colours of doors and shutters. walls: six colours of plaster
export const pictures=({earth=['.420,.285,.165','.300,.195,.110'],grass=['.350,.255,.155','.240,.172,.100'],bush=['.052,.058,.028','.092,.088,.042','.112,.104,.062','.125,.092,.050'],rockA='.360,.285,.205',rockB='.215,.160,.115',tint='1.10,.98,.82',veg='1.,1.,1.',walls=['.76,.745,.71','.74,.71,.65','.66,.40,.29','.68,.47,.34','.64,.53,.39','.78,.77,.745'],trim=['.045,.13,.30','.06,.20,.36','.05,.17,.27','.17,.095,.050'],track=true,leaf='1.32,1.27,.92',straw=null,bank=null,mist='',low=0,ridges=null,land=null,plan=null}={})=>(name,s)=>{s=air(name,s,{mist,low,ridges,land});if(name!=='world')return s;const v=c=>`vec3f(${c})`,swap=(a,b)=>{if(!s.includes(a))throw new Error('real: not in the shaders: '+a);s=s.replace(a,()=>b)};
  // which side of the road rises is told by the last value of a point, 0 to 1
  swap('let ru=vec2f(o.a.x,o.a.z);let P1=o.w;','let rise=sat(o.a.w);let ru=vec2f(o.a.x,o.a.z);let P1=o.w;');swap('(nz-.45)*1.3)*step(0.,o.a.y)','(nz-.45)*1.3)*rise');swap('*(1.-gv)*step(0.,o.a.y)','*(1.-gv)*rise');swap('max(stp*1.25-.12,rk))*step(0.,o.a.y)','max(stp*1.25-.12,rk))*rise');swap('(n2-.5)*2.2)*step(o.a.y,0.)','(n2-.5)*2.2)*(1.-rise)');
  // the earth beside the road has the colour of the land
  swap('alb/=w;nn/=w;',`alb/=w;nn/=w;alb*=${v(tint)};`);swap('alb=mix(vec3f(lum3(alb))*vec3f(1.06,1.,.88),alb,.28);',`alb=mix(vec3f(lum3(alb))*${v(tint)}*vec3f(1.12,.98,.80),alb,.30);`);swap('alb=mix(alb,vec3f(.318,.232,.112)*',`alb=mix(alb,${v(grass[0])}*`);
  // the land: earth first, grass where the map has some, brush where it is thick
  swap('var alb=mix(vec3f(.325,.216,.078),vec3f(.205,.144,.058),sat(n2*.7+big*.6-.15))*(.80+.40*n3);',`let gs_=smoothstep(.10,.42,o.a.y+(n1-.5)*.35);var alb=mix(mix(${v(earth[0])},${v(earth[1])},sat(n2*.9+big*.6-.25)),mix(${v(grass[0])},${v(grass[1])},sat(n2*.7+big*.6-.15)),gs_)*(.80+.40*n3);`);
  swap('alb=mix(alb,vec3f(.262,.176,.102)*(.8+.4*n3),',`alb=mix(alb,${v(earth[1])}*(.8+.4*n3),`);
  swap('mix(mix(vec3f(.046,.052,.026),vec3f(.090,.086,.042),n3),mix(vec3f(.105,.102,.066),vec3f(.118,.084,.044),',`mix(mix(${v(bush[0])},${v(bush[1])},n3),mix(${v(bush[2])},${v(bush[3])},`);
  swap('mix(vec3f(.265,.225,.170),vec3f(.150,.125,.098),st)',`mix(${v(rockA)},${v(rockB)},st)`);
  swap('let grow=o.a.y*2.05+.09+(big-.5)*1.05','let grow=o.a.y*1.9-.16+(big-.5)*.55');
  // the paint of the road as in Morocco: one white line in the middle, in dashes, whole where it bends
  swap('let yl=stripe(ay-.105,.052,e.y);','let yl=stripe(q.y,.058,e.y)*mix(clamp((abs(fract(q.x/13.)-.5)*13.-2.4)/(e.x+.05)+.5,0.,1.),1.,BENT);'.replace('BENT','F.sty[1].w*0.'));swap('select(vec3f(.55,.54,.50),vec3f(.56,.365,.085),yl>wl)','vec3f(.55,.54,.50)');swap('let ye=m.p*','let ye=0.*m.p*');
  // blue boards with white arrows, and the sheet of the three-cornered warning
  swap('return mix(vec3f(.66,.365,.018)*(.80+.35*dirt),vec3f(.014),max(ink,rim)*.96);}','return mix(vec3f(.018,.085,.30)*(.80+.35*dirt),vec3f(.60,.595,.57),max(ink,rim)*.96);}');
  swap('return mix(vec3f(.60,.325,.016)*(.80+.35*dirt),vec3f(.014),ink*.96);}','let t3=max(-p.y-.2912,dot(vec2f(abs(p.x),p.y),vec2f(.8567,.5157))-.2682);let red=smoothstep(-.075-e,-.075+e,t3);return mix(mix(vec3f(.60,.585,.55)*(.80+.35*dirt),vec3f(.014),(1.-smoothstep(-e,e,max(a+.012,t3+.10)))*.96),vec3f(.44,.02,.016),red);}');
  swap('a=min(a,max(-u,(v-.125+u*.83)*.77));','a=min(a,max(-u,(v-.105+u*.83)*.77));');
  swap('let alb=leafy(t.rgb,uv,b,lf)*.92*own;',`let alb=leafy(t.rgb,uv,b,lf)*.92*own*mix(vec3f(1.),${v(leaf)},lf);`);swap('let alb=leafy(t.rgb,o.a.xy,b,lf)*.92;',`let alb=leafy(t.rgb,o.a.xy,b,lf)*.92*mix(vec3f(1.),${v(leaf)},lf);`);
  // where people live the ground beside the kerb is a pavement of cement tiles, broken here and there, and behind it trodden earth
  swap(' // right before the camera the same earth',' let strt=sat(-o.a.w);if(strt>.02){let e=max(length(ga),length(gb))+.004;let c=uv/.42;let f=abs(fract(c)-.5);let j=max(smoothstep(.5-.02-e*1.2,.5-.006,f.x),smoothstep(.5-.02-e*1.2,.5-.006,f.y))*smoothstep(.25,.05,e);let br=smoothstep(.60,.74,vn2(uv*.55+17.)*.7+n2*.3);let pv=strt*(1.-smoothstep(1.9,2.15,d))*(1.-br);let tl=vec3f(.34,.315,.28)*(.78+.30*h21(floor(c)+3.))*(.80+.40*n2)*(1.-.45*j);let ea=mix(vec3f(lum3(alb)),alb,.7)*vec3f(1.05,1.,.92);alb=mix(mix(alb,ea,strt),tl,pv);nn=mix(nn,vec3f(0.,0.,1.),pv*.8);}\n // right before the camera the same earth');
  // palm leaves let the light through
  swap('m.rough=.7;let q=vec2f(o.a.x,o.a.y);var glow=1.;','m.rough=.7;let q=vec2f(o.a.x,o.a.y);let pw_=fwidth(o.a.x*58.-o.a.y*3.4)*F.cF.w;var glow=1.;');
  swap('else if(abs(o.a.z-9.5)<.1)','else if(abs(o.a.z-8.6)<.05){let N_=58.;let q=o.a.x*N_-o.a.y*3.4;let e=pw_;let env_=smoothstep(.0,.10,o.a.x)*(1.-.80*o.a.x*o.a.x*o.a.x)*(.86+.22*h21(vec2f(floor(q),floor(o.a.w*91.))));let w=.34*(1.-sq(o.a.y)*.93)*smoothstep(.02,.10,o.a.x);let f=abs(fract(q)-.5);var cov=select(1.-smoothstep(w-e*.6,w+e*.6,f),2.*w,e>.9);cov=mix(cov,1.,1.-smoothstep(.025,.05,o.a.y));cov*=1.-smoothstep(env_-.02,env_+.02,o.a.y);if(cov<.04+.92*noiseT(o.p.xy)){discard;}let dry=step(.5,o.a.w);let tn=o.a.w*mix(2.6,2.,dry);m.alb=mix(mix(vec3f(.052,.080,.028),vec3f(.110,.122,.046),tn),vec3f(.215,.155,.085)*(.6+.5*tn),dry)*(.72+.5*h21(vec2f(floor(q),3.)))*mix(1.,.70,o.a.y*(1.-dry));m.alb=mix(m.alb,vec3f(.17,.15,.07),(1.-smoothstep(.02,.045,o.a.y))*(1.-dry));N=normalize(N+(vec3f(h21(vec2f(floor(q),7.)),h21(vec2f(floor(q),8.)),h21(vec2f(floor(q),9.)))-.5)*.9);m.rough=.42;m.tr=m.alb*vec3f(1.25,1.35,.45)*(1.-.7*dry);}else if(abs(o.a.z-8.8)<.05){m.alb=vec3f(o.a.x,o.a.y,o.a.w)*(.8+.45*o.sd.x);m.rough=.5;m.tr=m.alb*vec3f(1.1,1.25,.5);}else if(abs(o.a.z-9.5)<.1)');
  // the boughs of a cedar lie flat and are seen from the side: they stay whole there, where a leaf of another tree is left out
  for(const e of['t.a*smoothstep(.14,.42,abs(dot(G,V)))<.16||air(o.w)','min(t.a*(1.+.22*mip),1.)*smoothstep(.14,.42,abs(dot(G,V)))<'])swap(e,e.replace('smoothstep(.14,.42,abs(dot(G,V)))','select(smoothstep(.14,.42,abs(dot(G,V))),1.,abs(o.a.z-16.)<.3)').replace('||air(o.w)','||(air(o.w)&&abs(o.a.z-16.)>.3)'));swap('mix(.22+.46*noiseT(o.p.xy),.34+.14*noiseT(o.p.xy),mo),sat(mip*.7+.15))||air(o.w))','mix(.22+.46*noiseT(o.p.xy),.34+.14*noiseT(o.p.xy),mo),sat(mip*.7+.15))||(air(o.w)&&abs(o.a.z-16.)>.3))');
  // grass that is green, and earth that shows its own colour where the ground is cut
  if(straw)swap('alb*=1.+(gust(o.w.xy)-.30)',`alb=mix(alb,lum3(alb)*${v(straw)},.8*step(o.a.z,6.1));alb*=1.+(gust(o.w.xy)-.30)`);
  if(bank)swap(' // right before the camera the same earth',` {let cutb_=smoothstep(.09,.24,1.-G.z+(n1-.5)*.10);alb=mix(alb,lum3(alb)*${v(bank)},cutb_*.9);}\n // right before the camera the same earth`);
  // streets, pavements, lawns and tracks, as the map of the place has them (build/plan.mjs): how far it is to the edge of each
  if(plan){s=s.replace('fn vn3(p:vec3f)',()=>`fn planned(p:vec2f)->vec3f{let u=(p-vec2f(${plan[0].toFixed(1)},${plan[1].toFixed(1)}))/${plan[2].toFixed(1)}+.5;if(any(u<vec2f(.002))||any(u>vec2f(.998))){return vec3f(16.);}return (textureSampleLevel(tGN,sL,u,9,0.).rgb-.5)*32.;}\n// xyz: the colour of what was built there, w: how much of it, 0 where the ground is as nature left it\nfn laid(alb:vec3f,p:vec2f,px:f32)->vec4f{let s=planned(p);if(min(s.x,min(s.y,s.z))>3.5){return vec4f(alb,0.);}let e=max(px*.8,.06);let r1=(vn2(p*1.3)-.5)*.35;var a=alb;var k=0.;\n let g=1.-smoothstep(-e-.1,e+.1,s.y+r1);if(g>.0){let mow=.86+.14*sin(p.x*.9+p.y*.6);a=mix(a,mix(vec3f(.085,.112,.036),vec3f(.150,.150,.062),smoothstep(.45,.75,fb2(p*.12+5.)))*(.62+.75*fb2(p*2.7))*mow,g*.94);k=max(k,g*.4);let hd=smoothstep(-1.1-e,-.9,s.y)*(1.-smoothstep(-.35,-.15+e,s.y));a=mix(a,vec3f(.030,.048,.018)*(.6+.9*vn2(p*4.1)),hd*.85*step(.42,vn2(p*.021+3.)));}\n let t=1.-smoothstep(-e-.3,e+.45,s.z+r1*2.4);if(t>0.){a=mix(a,vec3f(.300,.215,.135)*(.72+.55*fb2(p*.7))*(1.-.16*(1.-smoothstep(.0,.5,abs(abs(s.z+1.1)-.45)))),t*.9);k=max(k,t*.5);}\n let pv=1.-smoothstep(1.75-e,1.75+e,s.x);if(pv>0.){let c=p/.52;let f=abs(fract(c)-.5);let j=max(smoothstep(.45,.49,f.x),smoothstep(.45,.49,f.y))*smoothstep(.30,.06,px);let tl=mix(vec3f(.36,.325,.285),vec3f(.40,.27,.215),step(.5,fract(floor(p.x/3.1)*.5+floor(p.y/3.1)*.5)))*(.74+.42*fb2(p*.9))*(1.-.35*j);a=mix(a,tl,pv*(1.-.75*smoothstep(.56,.72,vn2(p*.33+8.))));k=max(k,pv);\n  let kb=(1.-smoothstep(.16-e*.5,.16+e,abs(s.x-.10)));a=mix(a,vec3f(.52,.50,.46)*(.8+.3*vn2(p*2.)),kb*min(1.,.4/e));let st=1.-smoothstep(-e,e,s.x);let as_=vec3f(.112,.109,.105)*(.70+.50*fb2(p*.55))*(.86+.28*vn2(p*9.)*smoothstep(.4,.05,px));a=mix(a,as_,st);let cr=abs(vn2(p*.42)-.5);a*=1.-.35*st*(1.-smoothstep(.0,.012+px*.05,cr))*smoothstep(.5,.1,px);}\n return vec4f(a,k);}\nfn vn3(p:vec3f)`);
    swap('N=normalize(N-cd.yzw*(2.3*veg',`{let q_=laid(alb,P.xy,px);if(q_.w>0.){alb=q_.xyz;let c_=1.-q_.w;cr*=c_;veg*=c_;rock*=c_;N=normalize(mix(N,G,q_.w*.9));}}N=normalize(N-cd.yzw*(2.3*veg`);
    swap(' // right before the camera the same earth',` {let q_=laid(alb,P1.xy,max(length(ga),length(gb)));if(q_.w>0.&&d>.12){let c_=smoothstep(.12,.4,d);alb=mix(alb,q_.xyz,c_);nn=mix(nn,vec3f(0.,0.,1.),q_.w*.85*c_);}}\n // right before the camera the same earth`);}
  // seen across a valley the beds of the rock scan would run over the slopes in rows: it is laid on bent, and weaker
  swap('let q=P/9.;let ga=dpdx(q)*F.cF.w;','let q=P/13.+vec3f(.9*(n1-.5)+.2*(n2-.5),1.6*(big-.5)-.2*(n2-.5),.9*(.5-n1))+.6*P.yzx/13.;let ga=dpdx(q)*F.cF.w;');swap('mix(1.,t2/.111,.65)','mix(1.,t2/.111,.35)');
  // within some hundred metres the land has the light of the ground beside the road, or the two part along a line
  swap('vec3f(1.12,.96,.70),nr*','vec3f(1.05,.97,.84),nr*');
  if(!track)swap('*smoothstep(14.,30.,o.a.x);let tw=2.1;','*0.;let tw=2.1;');
  return s+LINING+HOUSES.replace('WALLS',()=>walls.map(v).join(',')).replace('TRIM',()=>trim.map(v).join(','))};
// what a point of a house carries is told in build/town.mjs. the pictures lie where the coast has its big rock scans (binding 12 and 13): 0 painted plaster, 1 plaster that has weathered, 2 rubble, 3 roof tiles, 4 windows and doors
const HOUSES=/*wgsl*/`
const PLASTER=array<vec3f,6>(WALLS);const PAINT_=array<vec3f,4>(TRIM);
struct Wl{a:vec3f,n:vec3f,r:f32};
// 1 where the sheet of openings shows wall, 0 where there is a window or a door
fn hole(b:vec2f,u:vec2f,ux:vec2f,uy:vec2f)->f32{if(any(u<vec2f(.0))||any(u>vec2f(1.))){return 1.;}let q=(b+vec2f(u.x,1.-u.y))*.25;let s=textureSampleGrad(tClN,sW,q,4,vec2f(ux.x,-ux.y)*.35,vec2f(uy.x,-uy.y)*.35).b;return smoothstep(.18,.30,s)*(1.-smoothstep(.42,.52,s));}
fn cd_(l:i32,q:vec2f,x:vec2f,y:vec2f)->vec3f{return textureSampleGrad(tCl,sW,q,l,x,y).rgb;}
fn cn_(l:i32,q:vec2f,x:vec2f,y:vec2f)->vec3f{return textureSampleGrad(tClN,sW,q,l,x,y).rgb*2.-1.;}
// a wall of a kind (20 painted, 21 rubble, 22 blocks never plastered, 23 weathered) at q metres
fn wallOf(k:f32,q:vec2f,x:vec2f,y:vec2f,paint:vec3f,old:f32)->Wl{var o:Wl;o.r=.88;
 if(k>20.5&&k<21.5){let t=cd_(2,q/2.3,x/2.3,y/2.3);o.a=mix(vec3f(lum3(t)),t,.75)*vec3f(1.55,1.40,1.18);o.n=cn_(2,q/2.3,x/2.3,y/2.3)*vec3f(1.5,-1.5,1.);return o;}
 let t=cd_(0,q/2.9,x/2.9,y/2.9);let n=cn_(0,q/2.9,x/2.9,y/2.9);
 if(k>21.5&&k<22.5){let e=max(max(abs(x.x)+abs(y.x),abs(x.y)+abs(y.y)),.004);let c=vec2f(q.x/.40+.5*step(.5,fract(floor(q.y/.20)*.5)),q.y/.20);let f=abs(fract(c)-.5);let j=max(smoothstep(.5-(.014+e)/.40,.5-.006/.40,f.x),smoothstep(.5-(.014+e)/.20,.5-.006/.20,f.y))*smoothstep(.22,.05,e);
  o.a=vec3f(.33,.315,.29)*(.55+.75*lum3(t)/.42)*(.82+.32*h21(floor(c)+7.))*mix(1.,.62,j);o.a=mix(o.a,vec3f(.42,.39,.34),j*step(.6,h21(floor(c*vec2f(.3,.2))+3.)));o.n=n*vec3f(1.4,-1.4,1.);return o;}
 let w=cd_(1,q/3.1,x/3.1,y/3.1);let wn_=cn_(1,q/3.1,x/3.1,y/3.1);let lw=lum3(w);
 // the paint has come off where the scan shows bare render, on some houses more than on others
 let off=smoothstep(.52,.30,lw)*old;let g=lum3(t)/.40;o.a=paint*mix(1.,g,.55);o.a=mix(o.a,mix(vec3f(.36,.32,.27),paint*.55,.25)*(.5+lw*1.3),off);
 o.n=vec3f(mix(n.xy*1.1,wn_.xy*1.5,old),1.)*vec3f(1.,-1.,1.);return o;}
@fragment fn fsTown(o:VO)->FO{return town(o);}
// the small parts of a house come and go as softly as the plants
@fragment fn fsSmall(o:VO)->FO{if(smoothstep(66.,92.,distance(F.cam.xyz,o.w))>noiseT(o.p.xy+37.)){discard;}return town(o);}
fn town(o:VO)->FO{let V=normalize(F.cam.xyz-o.w);let L=F.sun.xyz;let E=F.sunE.rgb;let G=normalize(o.n);near_(F.brd.x,.5);let d=distance(F.cam.xyz,o.w);let id=floor(o.a.w/16.);let up=o.a.w-id*16.;let c0=o.a.z;let c=floor(c0+.01);let uv=o.a.xy;
 let r0=h21(vec2f(id*.37+1.,3.7));let r1=h21(vec2f(id*.71+4.,9.1));let r2=h21(vec2f(id*.13+7.,5.3));let r3=h21(vec2f(id*.29+2.,7.9));let paint=PLASTER[i32(r0*5.99)]*(.92+.12*r3);let trim=PAINT_[i32(r1*3.99)];let old=smoothstep(.45,1.,r2)*.8*smoothstep(.40,.66,fb2(vec2f(dot(o.w.xy,vec2f(.8,.6))*.33+id,o.w.z*.41)));
 // a frame that needs no picture: a wall stands upright, so along it runs what is level
 let T=select(vec3f(1.,0.,0.),normalize(vec3f(-G.y,G.x,0.)+vec3f(1e-6,0.,0.)),abs(G.z)<.98);let B=cross(G,T);let m=vec2f(dot(o.w,T),select(dot(o.w,B),o.w.z,abs(G.z)<.05));let gx=dpdx(m)*F.cF.w;let gy=dpdy(m)*F.cF.w;let ux=dpdx(uv)*F.cF.w;let uy=dpdy(uv)*F.cF.w;
 var W:Wl;var gl=0.;var ao=1.;var spec=.04;var thin=vec3f(0.);var rec=1.;let vt=vec3f(dot(V,T),dot(V,B),max(dot(V,G),.12));let lt=vec3f(dot(L,T),dot(L,B),max(dot(L,G),.05));
 if(c<15.5){let k=select(select(20.,21.,fract(c0)>.12),22.,fract(c0)>.37);let size=vec2f(length(vec2f(gx.x,gy.x))/max(length(vec2f(ux.x,uy.x)),1e-5),length(vec2f(gx.y,gy.y))/max(length(vec2f(ux.y,uy.y)),1e-5));var t=clamp(uv,vec2f(.004),vec2f(.996));
  // a window sits a hand's breadth or two back in its wall: looked at from the side one sees the reveal, and the sun throws the edge of the wall into it
  var side_=0.;let near_w=1.-smoothstep(45.,80.,d);if(near_w>.01&&all(size>vec2f(.2))&&all(size<vec2f(6.))){let dp=select(.17,.30,c==5.||c==11.||c==12.||(c>7.5&&c<10.5))*near_w;let sv=-vt.xy/vt.z*dp/size;let sl_=lt.xy/lt.z*dp/size;let lv=select(0.,3.,d>40.);let base=(vec2f(c-4.*floor(c/4.),floor(c/4.)));let wall0=hole(base,uv,ux,uy);if(wall0<.5){var hit=0.;for(var i=1;i<6;i++){let u=uv+sv*f32(i)*.2;if(hole(base,u,ux,uy)>.5){hit=f32(i)*.2;break;}}if(hit>0.){side_=1.;t=clamp(uv+sv*hit,vec2f(.004),vec2f(.996));rec=mix(1.,.62,hit);}else{t=clamp(uv+sv,vec2f(.004),vec2f(.996));var s_=0.;for(var i=1;i<5;i++){s_=max(s_,hole(base,t+sl_*(f32(i)-.5*noiseT(o.p.xy))*.25,ux,uy));}rec=1.-.93*s_*step(0.,dot(G,L));ao*=mix(.62,1.,smoothstep(0.,.16,min(min(t.x,1.-t.x)*size.x,(1.-t.y)*size.y)));}}}
  let q=(vec2f(c-4.*floor(c/4.),floor(c/4.))+vec2f(t.x,1.-t.y))*.25;let x=vec2f(ux.x,-ux.y)*.25;let y=vec2f(uy.x,-uy.y)*.25;let p=cd_(4,q,x,y);let s=textureSampleGrad(tClN,sW,q,4,x,y).rgb;
  W=wallOf(k,m,gx,gy,paint,old);let wl=smoothstep(.18,.30,s.b)*(1.-smoothstep(.42,.52,s.b));let pt=smoothstep(.80,.92,s.b);gl=(1.-smoothstep(.06,.18,s.b))*(1.-side_);let pn=vec3f(s.xy*2.-1.,.6);
  let leaf=mix(trim*2.0,vec3f(.66,.64,.60),step(.86,r3));W.a=mix(W.a*mix(1.,lum3(p)/.60,wl),mix(p,p/.342*leaf*.62,pt),1.-wl);W.n=mix(W.n,pn,.35+.65*(1.-wl));W.r=mix(W.r,select(.55,.06,gl>.5),1.-wl);if(side_>.5){let e=wallOf(20.,m,gx,gy,paint,old*.5);W=e;W.a*=.80;W.n=vec3f(0.,0.,1.);}}
 else if(c<16.5){W=wallOf(20.,m,gx,gy,paint,old);let f=floor(uv);let h=h21(f+vec2f(id*.7,3.));let q0=(uv-f-vec2f(.5,.5))/vec2f(.42,.47)+.5;if(h<.66&&all(q0>vec2f(0.))&&all(q0<vec2f(1.))){let k=floor(fract(c0)*16.);let q=(vec2f(k-4.*floor(k/4.),floor(k/4.))+vec2f(q0.x,1.-q0.y))*.25;let p=cd_(4,q,ux*.6,uy*.6);let t=textureSampleGrad(tClN,sW,q,4,ux*.6,uy*.6).b;W.a=mix(mix(p,p/.342*trim*1.24,smoothstep(.8,.92,t)),W.a,smoothstep(.18,.30,t)*(1.-smoothstep(.42,.52,t)));}}
 else if(c<23.5){W=wallOf(c,m,gx,gy,paint,old);}
 else if(c<24.5){W.a=trim*mix(.5,1.2,r2)*(.7+.5*vn2(m*vec2f(9.,2.)));W.n=vec3f(0.,0.,1.);W.r=.5;}
 else if(c<25.5){let t=cd_(1,m/3.7,gx/3.7,gy/3.7);W.a=mix(vec3f(.42,.37,.31),vec3f(.40,.21,.14),step(.62,r1))*(.45+.8*lum3(t));W.n=cn_(1,m/3.7,gx/3.7,gy/3.7)*vec3f(1.,-1.,1.);W.r=.9;}
 else if(c<26.5){let g=vn2(m*vec2f(3.,40.))*.5+vn2(m*vec2f(40.,3.))*.5;W.a=mix(vec3f(.20,.12,.065),vec3f(.33,.23,.14),g);W.n=vec3f(0.,0.,1.);W.r=.8;}
 else if(c<27.5){W=wallOf(20.,m,gx,gy,mix(vec3f(.74,.72,.67),paint,step(.62,r3)*.7),old*.6);}
 else if(c0>28.4&&c0<28.6){let w_=vec2f(1.35,2.1);let p=uv/vec2f(1.35,2.05);let e=max(length(ux)+length(uy),.004);let A=array<vec3f,4>(vec3f(.42,.045,.030),vec3f(.055,.075,.20),vec3f(.60,.52,.38),vec3f(.36,.13,.035))[i32(r1*3.99)];let Bc=array<vec3f,3>(vec3f(.62,.56,.44),vec3f(.58,.34,.06),vec3f(.045,.04,.045))[i32(r2*2.99)];let z=abs(fract(vec2f(uv.x*2.2,uv.y*1.6))-.5);let dm=abs(z.x+z.y-.36);let k=smoothstep(.07,.04,dm)+smoothstep(.13,.10,z.x+z.y);let bd=step(p.x,.10)+step(.90,p.x)+step(fract(uv.y*.62),.09);W.a=mix(A,Bc,sat(k*.85+bd*step(.5,fract(uv.y*9.))))*(.80+.35*vn2(uv*vec2f(160.,30.))*smoothstep(.02,.004,e))*(.85+.2*vn2(uv*3.));W.n=vec3f(sin(uv.x*9.+id)*.10,0.,1.);W.r=.95;}
 else if(c0>29.4&&c0<29.6){W.a=vec3f(.030,.028,.027);W.n=vec3f(0.,0.,1.);W.r=.7;}
 else if(c<28.5){let st=step(.5,fract(uv.x*2.2));let a=mix(trim*1.9,vec3f(.55,.12,.07),step(.55,r2));W.a=mix(a,vec3f(.66,.62,.54),st*step(.3,r3))*(.85+.2*vn2(m*3.));W.n=vec3f(sin(uv.x*17.+id)*.25,0.,1.);W.r=.9;thin=W.a*.5;}
 else if(c<29.5){W.a=vec3f(.50,.50,.49)*(.75+.35*vn2(m*4.));W.n=vec3f(0.,0.,1.);W.r=.55;}
 else if(c<30.5){let q=uv/2.2;let x=ux/2.2;let y=uy/2.2;W.a=cd_(3,q,x,y)*vec3f(.95,.85,.78);W.n=cn_(3,q,x,y)*vec3f(1.6,-1.6,1.);W.r=.8;}
 else{W.a=vec3f(.035,.11,.26)*(.8+.3*vn2(m*3.));W.n=vec3f(0.,0.,1.);W.r=.45;}
 // rain runs down from every edge, earth is splashed up from the street, and the foot of many a wall is painted
 if(abs(G.z)<.3&&(c<15.5||(c>19.5&&c<23.5))){let foot=(1.-smoothstep(.86,.90,up))*step(.55,r3)*step(c,20.5)*step(15.5,c);W.a=mix(W.a,W.a/max(lum3(paint),.1)*lum3(trim)*mix(trim/max(lum3(trim),.01),vec3f(1.),.2)*1.5,foot);
  let run=vn2(vec2f(m.x*3.1+id,m.y*.16))*.6+vn2(vec2f(m.x*9.,m.y*.35))*.4;W.a*=1.-.30*smoothstep(.50,.86,run)*(.4+.6*r2);W.a=mix(W.a,vec3f(.30,.215,.135)*(.7+.5*vn2(m*5.)),.62*smoothstep(1.0,-.1,up+.8*fb2(m*vec2f(1.7,.7))));W.a*=.86+.26*fb2(m*.42+id);}
 if(abs(G.z)<.3&&(c<15.5||(c>19.5&&c<23.5))&&d<120.){let f=1.-smoothstep(60.,120.,d);let q=m+vec2f(id*3.1,0.);let cr=abs(vn2(q*vec2f(.9,.7)+vec2f(fb2(q*2.1)*1.4,0.))-.5);let line_=(1.-smoothstep(.0,.0055+length(gx)*.9,cr))*smoothstep(.52,.66,vn2(q*.35+5.));W.a*=1.-.30*line_*f;
  let pt_=fb2(q*.55+31.)+.16*smoothstep(1.6,.1,up);let sp=smoothstep(.72,.755,pt_+.05*vn2(q*9.))*step(r2,.45)*step(20.,c)*step(c,20.5)*f;if(sp>.01){let bq=vec2f(q.x/.24+.5*step(.5,fract(floor(q.y/.075)*.5)),q.y/.075);let mo=smoothstep(.40,.47,max(abs(fract(bq.x)-.5)*.94,abs(fract(bq.y)-.5)*.88));let br=mix(vec3f(.275,.158,.105)*(.7+.6*h21(floor(bq))),vec3f(.40,.36,.30),mo);W.a=mix(W.a,br,sp);W.n=mix(W.n,vec3f(0.,0.,1.),sp);let rim_=smoothstep(.72,.755,fb2((q+vec2f(0.,.03))*.55+31.)+.16*smoothstep(1.6,.1,up)+.05*vn2((q+vec2f(0.,.03))*9.));W.a*=1.-.35*sat(sp-rim_);}
  let ru=smoothstep(.72,.9,vn2(vec2f(q.x*2.3,q.y*.22)))*smoothstep(.45,.8,vn2(q*vec2f(.3,.5)+2.));W.a=mix(W.a,W.a*vec3f(.80,.62,.44),.55*ru*f);ao*=mix(.66,1.,smoothstep(0.,.55,up));}
 let N=normalize(T*W.n.x+B*W.n.y+G*max(W.n.z,.35)*1.25);let alb=W.a*mix(1.,.66,F.wx[0].w);W.r=mix(W.r,min(W.r,.45),F.wx[0].w);
 let sh=rec*shadowW(o.w,G,noiseT(o.p.xy),6,o.l.w)*shadowR(o.w,G,o.p.xy).x*step(-.03,dot(G,L));let nv=max(dot(N,V),.03);let li=lift(o.l.rgb,o.w);let dir=clamp(lum3(env(N,0))/max(lum3(env(G,0)),1e-5),.5,1.7);
 let am=ao*alb*mix(vec3f(lum3(li))*vec3f(1.07,1.,.91),li,.45)*dir;let f0=vec3f(spec);
 var c_=(alb/PI*sat(dot(N,L))+sunSpec(N,V,L,W.r,f0))*E*sh+am+thin/PI*E*sat(-dot(G,L))*.7;let R=reflect(-V,mix(N,G,gl));let oc=sat(lum3(o.l.rgb)/up0());
 c_+=mix(envR(R,W.r)*envB(f0,W.r,nv)*.6,sky(vec3f(R.xy,abs(R.z)+.02))*(.05+.95*pow(1.-nv,5.))*.8,gl)*mix(oc,1.,gl*.5);
 var fo:FO;fo.v=vel(o,1.-.5*close(o.w),shr(am,c_));fo.c=vec4f(fog(c_,o.w),1.);return fo;}
`;
// what the rival knows of a real road (RUN.NICO): his times follow from the pace table, as they do on the canyon
export const rival=(PACE,start,finish)=>{const T=PACE?PACE.t.map(l=>l[10]):[290,270,250,230,210],at=x=>Math.round(start+x*(finish-start)),r=x=>Math.round(x*10)/10,F=r(T[4]+1.4);return{FIRST:r(T[2]),FASTEST:F,SLOWEST:r(T[0]*.955),NEAR:[r(F+1.5),r(F+21.5)],TIGHT:[F,r(F+16.5)],DEMO:r(T[2]*.945),OWN:[at(.41),at(.62)],RISE:[60,450],TIRE:[at(.54),at(.91)],MOST:Math.round(T[0]*1.2)}};
export const par=PACE=>PACE?Math.round(PACE.t[2][10]*1.14):280;
