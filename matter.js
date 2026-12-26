// What things are made of. Colour and relief came from scans or were worked out already, but how a thing shines was one number for all of it: every stone .82, every post .42. Here that number follows what lies there: dust is dull, a fresh break and bare zinc are not, water closes over both
// What the scans did not bring along (height, dullness, how open a place lies) was worked out of them once, by build/matter.mjs: six pictures (PACKS), which lie behind the reliefs of stones and bark on High and Ultra
//   matter(label, text, how)   changes the finished text of the shaders (main.js, after times.js) and stops with an error when a mark is gone.   how: L.matter in quality.js. 0 good averages and nothing more to work out, 1 shine that varies, 2 the finer relief close to the camera as well
// aa_: relief finer than a dot turns into sparks at speed. how far the directions within a dot lie apart is added to the roughness instead (Tokuyoshi and Kaplanyan 2019)
export const PACKS=how=>how>1?[0,1,2,3,4,5].map(i=>`mt_${i}.jpg`):[];
const TOOLS=how=>/*wgsl*/`
const MATTER=${how};
fn aa_(r:f32,N:vec3f)->f32{${how?'let x=dpdx(N);let y=dpdy(N);let a=r*r;return sqrt(sqrt(min(a*a+min(.5*(dot(x,x)+dot(y,y)),.18),1.)));':'return r;'}}
// the same where nothing may be asked about the neighbours any more: by how many metres a dot covers
fn wide_(r:f32,px:f32)->f32{let a=r*r;return sqrt(sqrt(min(a*a+.14*smoothstep(.002,.035,px),1.)));}
`;
const WORLDLY=/*wgsl*/`
var<private> film_:vec3f=vec3f(0.); // the sheet of a road sign throws light back to where it came from: how much of it, by colour. ink throws nothing back
var<private> dent_:f32=0.; // relief of a ramp in metres
var<private> pnt_:f32=0.; // how much of it is paint
fn dented(P:vec3f,N:vec3f,h:f32)->vec3f{let a=dpdx(P);let b=dpdy(P);let r1=cross(b,N);let r2=cross(N,a);let d=dot(a,r1);return normalize(abs(d)*N-sign(d)*(dpdx(h)*r1+dpdy(h)*r2)+N*1e-12);}
// a side of a thing in metres, whichever way it faces. it changes from dot to dot like the place itself
fn side_(P:vec3f,N:vec3f)->vec2f{return select(vec2f(select(P.x,P.y,abs(N.x)>abs(N.y)),P.z),P.xy,abs(N.z)>.75);}
// zinc: a white bloom where rain dries, one side darker than the other from the weather, rust in a collar at the foot and in runs from every bolt. up: metres above the foot, ru: how much of it has gone altogether
fn zinc(m:ptr<function,Mat>,s:vec2f,ru:f32,N:vec3f){let bl=smoothstep(.35,.80,vn2(vec2f(s.x*9.,s.y*1.7))*.65+vn2(s*vec2f(37.,13.))*.35);let run=smoothstep(.62,.90,vn2(vec2f(s.x*43.+3.,s.y*.9)));let r=max(smoothstep(.55,.75,ru),.75*run*smoothstep(.40,.60,ru+.12));let we=.5+.5*dot(N.xy,vec2f(.80,.60));
 (*m).alb=mix(mix(vec3f(.040),vec3f(.27,.27,.262),bl*.62),vec3f(.185,.074,.027)*(.55+.9*ru),r);(*m).f0=mix(vec3f(.56,.57,.58)*(1.-.62*bl)*mix(.58,1.,we),vec3f(.04),r);(*m).rough=mix(.36+.30*bl,.90,r);}
// paint and glaze that have stood outside: chalky in patches, streaked where water runs, dust on top
fn weathered(m:ptr<function,Mat>,s:vec2f,N:vec3f){let ch=fb2(s*vec2f(4.1,1.9));let run=vn2(vec2f(s.x*21.,s.y*1.1))*(1.-abs(N.z));let du=smoothstep(.45,.95,N.z);let l=lum3((*m).alb);(*m).alb=mix((*m).alb*(.82+.30*ch),vec3f(l)*vec3f(1.08,1.,.88),.10+.16*ch)*(1.-.22*smoothstep(.55,.9,run));(*m).alb=mix((*m).alb,vec3f(.26,.215,.155),du*.22*(.4+ch));(*m).rough=min(.30+.38*ch+.10*run+.25*du,.92);}
// the sheet of a sign: little prisms under a clear skin. smooth where it is clean, dull where dust has stuck and where gravel has struck it
fn sheeted(m:ptr<function,Mat>,q:vec2f,px:f32){let ink=smoothstep(.16,.045,max((*m).alb.r,max((*m).alb.g,(*m).alb.b)));film_=(*m).alb*(1.-ink);let d=fb2(q*vec2f(9.,2.6)+11.);let hit=smoothstep(.945,.98,vn2(q*63.+3.))*smoothstep(.02,.006,px);let c=abs(fract(q*vec2f(150.,130.)+vec2f(.5*floor(q.y*130.),0.))-.5);(*m).alb*=1.-.10*smoothstep(.38,.48,max(c.x,c.y))*smoothstep(.0016,.0006,px);
 (*m).alb=mix((*m).alb,vec3f(.23,.19,.14),(.30*smoothstep(.45,.85,d)+.7*hit)*(1.-.72*ink));film_*=1.-.6*smoothstep(.45,.85,d);(*m).rough=.22+.42*smoothstep(.30,.80,d)+.3*hit;}
// the face of plywood is peeled off a log as from a roll of paper: rings become hills and valleys drawn out along the sheet, and between them lie open pores. here and there a boat of new wood closes a knot
fn veneer(a:ptr<function,vec3f>,rg:ptr<function,f32>,p:vec2f,r:f32,px:f32){let q=vec2f(p.x*.24+r*17.,p.y*2.3+r*29.);let h=vn2(q)*.62+vn2(q*vec2f(2.3,2.1)+5.)*.27+vn2(q*vec2f(6.1,3.7)+9.)*.11;let t=h*7.+p.y*9.;let f=fract(t);let far=smoothstep(.045,.008,px);let late=smoothstep(.45,.93,f)*smoothstep(1.,.95,f)*far;
 let po=smoothstep(.70,.92,vn2(vec2f(p.x*13.+r*7.,p.y*430.)))*smoothstep(.0045,.0014,px);let ba=smoothstep(.30,.72,h);let gy=smoothstep(.40,.75,fb2(vec2f(p.x*.9+r*7.,p.y*1.7)+r*5.));*a*=mix(vec3f(.80,.72,.62),vec3f(1.10,1.09,1.05),ba)*mix(vec3f(1.),vec3f(.74,.62,.50),late*.75)*mix(vec3f(1.),vec3f(.55,.46,.38),po*.8)*(.90+.20*r);*a=mix(*a,vec3f(lum3(*a))*vec3f(1.02,1.,.96)*.86,.15+.55*gy);dent_-=.00022*late+.00030*po;*rg=.60+.16*late+.14*po;
 let c=p/vec2f(1.07,.61)+r*3.;let i=floor(c);if(h21(i+r*11.)<.30){let e=(c-i-.25-.5*vec2f(h21(i+3.),h21(i+8.)))*vec2f(1.07,.61);let b=abs(e.y)-.021*(1.-sq2(e.x/.062));let o=step(abs(e.x),.062);let in_=smoothstep(px*.6,-px*.6,b)*o;*a=mix(*a,vec3f(.60,.43,.245)*(.86+.2*vn2(vec2f(e.x*30.,e.y*600.))),in_*.8);let ln=smoothstep(.0012+px,.0,abs(b))*o;*a*=1.-.55*ln*min(1.,.0024/px);dent_-=.0004*ln;}}
`;
// what lies in the six pictures, on High and Ultra
const DEEP=/*wgsl*/`
fn mt_(l:i32,q:vec2f,x:vec2f,y:vec2f)->vec3f{return textureSampleGrad(tPropN,sW,q,i32(textureNumLayers(tPropN))-6+l,x,y).rgb;}
// the shade relief throws on itself. h: how high it is here, s: how far across the picture a shadow falls that comes from its full height. four looks along the way to the sun, the first ones close together
fn cast_(l:i32,q:vec2f,x:vec2f,y:vec2f,h:f32,s:vec2f,j:f32)->f32{let e=max(max(abs(x.x),abs(x.y)),max(abs(y.x),abs(y.y)));let n=length(s);if(n<e*2.||n<1e-5){return 1.;}var v=0.;for(var i=0;i<4;i++){let u=(f32(i)+.35+.65*j)*.25;let t=u*u*(1.-h);v=max(v,(mt_(l,q+s*t,x,y).x-h-t-.012)*9.);}return 1.-sat(v)*smoothstep(2.,5.,n/e);}
var<private> cst_:f32=1.; // sun that reaches a dot past the relief round about it
var<private> opn_:f32=1.; // sky that does
var<private> dul_:f32=.86; // how dull it is
var<private> dice_:f32=.5;
// a broken stone from close by: the beds it broke out of, and cracks through them. one side of the block a dot is looked up on and no more, so nothing lies double; which one it is goes over from dot to dot. turned and shifted for every stone, bent a little, so that no pattern comes back. xyz: which way it faces, w: light and dark. o: a number of the stone. gx, gy: how the place changes, metres
fn broke_(P:vec3f,N0:vec3f,G:vec3f,o:f32,big:f32,near:f32,gx:vec3f,gy:vec3f,j:f32)->vec4f{if(near<=.01){return vec4f(N0,1.);}var w=pow(abs(G),vec3f(5.));w/=w.x+w.y+w.z;var A=vec3f(1.,0.,0.);var B=vec3f(0.,0.,1.);if(j<w.x){A=vec3f(0.,1.,0.);}else if(j>w.x+w.y){B=vec3f(0.,1.,0.);}
 let a=(o-.5)*.8;let c=cos(a);let s=sin(a);let U=A*c+B*s;let W=B*c-A*s;let q=vec2f(dot(P,U),-dot(P,W))+vec2f(o*17.,o*41.)+.22*(vec2f(vn2(P.xy*.9+P.z*.7),vn2(P.yx*.8-P.z*.9+7.))-.5);let x=vec2f(dot(gx,U),-dot(gx,W));let y=vec2f(dot(gy,U),-dot(gy,W));
 let p1=mix(3.1,6.7,big);let p2=mix(1.7,2.9,big);let h1=mt_(0,q/p1,x/p1,y/p1);let h2=mt_(1,q/p2+.37,x/p2,y/p2);let n1=gn(2,q/p1,x/p1,y/p1).xy;let n2=gn(4,q/p2+.37,x/p2,y/p2).xy;let t1=lum3(gd(2,q/p1,x/p1,y/p1))/.111;let t2=lum3(gd(4,q/p2+.37,x/p2,y/p2))/.157;
 let r=n1*.95+n2*1.05;let d=U*r.x+W*r.y;opn_=mix(1.,h1.z*h2.z,near);dul_=mix(.86,h1.y*.45+h2.y*.55,near);return vec4f(normalize(N0+(d-N0*dot(d,N0))*near),mix(1.,clamp(mix(1.,t1,.60)*mix(1.,t2,.80),.30,1.75),near));}
`;
const RAIN=/*wgsl*/`
var<private> soak_:f32=0.; // how much water stands in the cloth here: it shines along his outline
fn rained(m:ptr<function,Mat>,id:u32,r:vec3f,N:vec3f,px:f32){let w=F.wx[0].w;if(w<.01){return;}let up=sat(.62+.5*N.z);let n=fb2(vec2f(r.x*7.+r.y*5.,r.z*5.));let ax=abs(r.x);
 // what lies under something else stays dry: the armpits, the inside of the legs, the hollow of the knee
 let dry=max(smoothstep(.11,.04,length(vec3f(ax-.185,r.y+.01,(r.z-1.27)*.8))),max(smoothstep(.115,.065,ax+.05*(n-.5))*step(r.z,.86)*step(.15,r.z),smoothstep(.085,.035,abs(r.z-.52))*smoothstep(-.01,.04,r.y)));let k=smoothstep(.0,.30,w)*smoothstep(.10,.62,up*.75+n*.45+(w-.5))*(1.-.80*dry*smoothstep(.25,.6,n+.2));let l=dot((*m).alb,vec3f(.2126,.7152,.0722));let nt=nit();
 switch(id){
 case 0u,1u,11u,12u,13u:{(*m).alb=max(mix(vec3f(l),(*m).alb,1.+.22*k),vec3f(0.))*mix(vec3f(1.),select(vec3f(.68),vec3f(.78,.755,.735),id==0u),k*(1.-.55*nt));(*m).rough=mix((*m).rough,.46,k);(*m).f0=mix((*m).f0,vec3f(.030),k);(*m).sheen*=1.-.8*k;soak_=k;}
 case 2u,3u,14u:{(*m).alb*=1.-.28*k*(1.-.5*nt);soak_=.6*k;(*m).rough=mix((*m).rough,.36,k);(*m).sheen*=1.-.8*k;}
 case 5u:{(*m).alb*=1.-.10*k;(*m).rough=mix((*m).rough,.24,w*(.45+.55*smoothstep(.35,.62,n)));(*m).f0=vec3f(.030);(*m).sheen*=1.-w;}
 case 6u:{(*m).alb*=1.-.40*w;(*m).rough=mix((*m).rough,.42,w);}
 case 4u:{// beads as small as a lentil, each round, most of them where nothing has wiped
  let p=select(r.yz,r.xy,r.z>1.69)*150.;let c=floor(p);let h=h21(c+3.);let e=p-c-.5-.36*(vec2f(h21(c+11.),h21(c+17.))-.5);let R=.16+.24*h;let d=length(e*vec2f(1.,.82))/R;let b=sqrt(max(1.-d*d,0.))*step(h,.62*w)*smoothstep(.0030,.0011,px);hgt+=.0011*R*b;(*m).rough=mix((*m).rough,.10,b);}
 default:{}}}
`;
export function matter(label,s,how=1){if(label!=='world'&&label!=='rider')return s;
  const swap=(a,b,many)=>{const n=s.split(a).length-1;if(many?n<1:n!==1)throw new Error(`matter (${label}): ${n} times in the shaders: `+a.slice(0,90));s=s.split(a).join(b)};
  if(label==='rider'){s+=TOOLS(how)+'var<private> cr_:f32=.13; // how rough the clear coat is\n';
    // rain: he rides through it as well. cloth takes it in and goes dark, from the shoulders down, and thin cotton lets the skin through, skin and rubber get a film, and on the helmet and the visor it stands in beads
    if(!s.includes('fn snowed_(')){s+=RAIN;swap(' N=bump(o.w,N,hgt);',' rained(&m,o.id,o.r,N,px);N=bump(o.w,N,hgt);');swap(' if(m.coat>0.){let f=.10',' if(soak_>0.){c+=envR(R,.34)*soak_*(.012+.42*pow(1.-nv,4.))*sat(open*1.2+.15);}\n if(m.coat>0.){let f=.10')}
    if(how)swap('N=bump(o.w,N,hgt);','N=bump(o.w,N,hgt);m.rough=aa_(m.rough,N);cr_=aa_(cr_,N);',true);
    // the coat of the helmet: polished on the crown, dull where dust sticks, with the haze of a thousand hairlines round every glint. the visor is wiped and stays clear
    swap('m.coat*=1.-.42*du_*(.4+dirt);','m.coat*=1.-.42*du_*(.4+dirt);cr_=select(.10+.09*dirt+.26*du_*(.4+dirt),.07+.05*dirt,v<0.);');
    swap('c=c*(1.-f)+mirror(R,px)*f*so+sunSpec(N,V,L,.13,vec3f(.04))*E*vis;}',how?'let ca_=cr_;c=c*(1.-f)+mirror(R,sqrt(px*px+sq(ca_*ca_*.13)))*f*so+(sunSpec(N,V,L,ca_,vec3f(.04))*.86+sunSpec(N,V,L,min(ca_+.24,.6),vec3f(.04))*.30)*E*vis;}':'c=c*(1.-f)+mirror(R,px)*f*so+sunSpec(N,V,L,.17,vec3f(.04))*E*vis;}');
    // cast aluminium has hardly a colour of its own: what one sees of it is what it mirrors, blurred
    swap('m.alb=vec3f(.125,.121,.114)*(.6+.7*g)*(1.+.5*gs);m.f0=vec3f(.42,.41,.395)*(1.-.35*smoothstep(.45,.7,g));m.rough=.40+.24*g-.10*gs;','let ox=smoothstep(.45,.7,g);m.alb=mix(vec3f(.035),vec3f(.17,.15,.125),ox*.6);m.f0=vec3f(.60,.59,.575)*(1.-.55*ox);m.rough=.36+.30*ox-.10*gs;');
    if(how){// jeans that have been worn for years: pale where they are stretched and rubbed, dark in the folds and along the seams, with the uneven thread of the cloth running down them. what is rubbed smooth shines a little
      swap('m.alb=k[1].rgb*k[1].rgb;let up_=','m.alb=k[1].rgb*k[1].rgb;if(!other){let l=dot(m.alb,vec3f(.2126,.7152,.0722));let sl=vn2(vec2f(ang_(p)*230.,r.z*13.));let th=smoothstep(.03,.075,-(r.y-c.y))*smoothstep(.42,.56,r.z)*smoothstep(.90,.74,r.z);let kn=exp(-sq((r.z-.50)/.055))*smoothstep(.0,.05,-(r.y-c.y));let se=exp(-sq((r.z-.90)/.07))*smoothstep(.02,.07,r.y-c.y);let wo=sat(max(th*.75,max(kn,se*.85))*(.55+.8*fb2(vec2f(ang_(p)*31.,r.z*17.)))+smoothstep(.040,.105,l)*.45);m.alb=mix(m.alb*.80,vec3f(l)*vec3f(.78,1.02,1.36)*1.42+vec3f(.012,.016,.024),wo*.80)*(.86+.28*sl);jw_=wo;}let up_=');swap('else{m.rough=.95;m.sheen=vec3f(.0022','else{m.rough=.95-.24*jw_;m.sheen=vec3f(.0022');
      s+='var<private> jw_:f32=0.; // how worn the denim is\nfn ang_(p:vec2f)->f32{return atan2(p.y,p.x)*.16;}\n';
      // grip tape is broken glass in glue: grains flash as he turns. where shoes stand it is rubbed full and dull
      swap('m.alb=mix(m.alb,vec3f(.17,.165,.155),sk_*.5);m.f0=vec3f(.05);','m.alb=mix(m.alb,vec3f(.17,.165,.155),sk_*.5);m.f0=vec3f(.05)+vec3f(.30)*step(.93,h21(floor(r.xy*420.)))*(1.-ft);m.rough=mix(.62,.88,max(ft,smoothstep(.4,.7,du)));');
      // wheels: poured urethane, wet looking on the side, ground dull where they run, with road dirt pressed in
      swap('m.alb=pu;m.rough=.42;m.tr=pu*.16;','m.alb=pu;m.f0=vec3f(.050);m.rough=mix(.24,.62,smoothstep(.0290,.0345,d));m.tr=pu*.16;')}
    // skin has pores, and between them it shines
    if(how)swap('hgt=.00025*(mo-.5);}','let po_=vn2(vec2f(r.x*1.0+r.y*.8,r.z-r.y*.6)*1150.)*smoothstep(.0016,.0006,px);m.rough+=.10*po_;hgt=.00025*(mo-.5)-.00007*po_;}');
    return s}
  s+=TOOLS(how)+WORLDLY;if(how>1){const c=s.match(/mix\(mix\((vec3f\([^)]*\)),(vec3f\([^)]*\)),pale\)/)||[0,'vec3f(.300,.270,.230)','vec3f(.350,.320,.280)'];s+=DEEP+`const ROCKA=${c[1]};const ROCKB=${c[2]};\n`}const wet='F.wx[0].w';
  // ---------- stones, and all that was scanned as a thing
  swap('let rg=select(select(.82,.62,ly==5),.7,plant);let f0=vec3f(.035);','let rg=aa_(rg_,N);let f0=vec3f(.035);');
  swap(' let nl=dot(N,L);let sh=shadowW(o.w,G,noiseT(o.p.xy),6,o.sd.y)*shadowR(o.w,G,o.p.xy).x;',how?` var rg_=select(select(.82,.62,ly==5),.7,plant);if(ly<4){let ds_=distance(F.cam.xyz,o.w);var fr_=gr_;let du_=smoothstep(.35,.95,N.z);
${how>1?`  // a scan shows a boulder as a whole. from ten steps away its grain has to come from somewhere else
  if(!lo){if(o.sd.z<=.9){let g=broke_(o.w,N,G,o.sd.x,0.,1.-smoothstep(16.,48.,ds_),wx*2.1,wy*2.1,noiseT(o.p.xy+7.));N=g.xyz;alb*=g.w*mix(1.,opn_,.5);}
   // it has the colour of the rock it fell from
   let rk_=mix(ROCKA,ROCKB,fract(o.sd.x*5.3));alb=mix(alb,rk_/lum3(rk_)*lum3(alb)*1.22,.62*(1.-.6*du_));}
`:''}  rg_=${how>1?'select(mix(dul_,.93,du_),.86,lo)':'mix(.92,.62,smoothstep(.70,1.35,fr_)*(1.-du_))'};rg_=mix(rg_,.32,${wet}*(.35+.65*sat(N.z)));}else{rg_=mix(rg_,.38,${wet}*.8);}
 let nl=dot(N,L);let sh=shadowW(o.w,G,noiseT(o.p.xy),6,o.sd.y)*shadowR(o.w,G,o.p.xy).x;`:` let rg_=select(.82,.7,plant);let nl=dot(N,L);let sh=shadowW(o.w,G,noiseT(o.p.xy),6,o.sd.y)*shadowR(o.w,G,o.p.xy).x;`);
  if(how>1){swap('let g=grit(o.w,N,1.-smoothstep(30.,95.,distance(F.cam.xyz,o.w)),wx,wy);','let g=broke_(o.w,N,G,o.sd.x,1.,1.-smoothstep(45.,120.,distance(F.cam.xyz,o.w)),wx*2.1,wy*2.1,noiseT(o.p.xy+7.));');swap('let cav=.55+.45*tn.z*sat(lum3(tx)*4.+.35);','let cav=(.55+.45*tn.z*sat(lum3(tx)*4.+.35))*opn_;')
    // ---------- walls and cuttings (cliffs.js): beds stand out of the wall, cracks go into it, and both throw a shade
    if(s.includes('fn crag_(')){swap(' let t1=gd(2,uv/13.+.3,ua/13.,ub/13.);',` var u1=uv/13.+.3;var h1=vec3f(.5,.86,1.);let vw_=normalize(F.cam.xyz-P);let vt_=vec3f(dot(vw_,T),-vw_.z,max(dot(vw_,G),.30));let lt_=vec3f(dot(F.sun.xyz,T),-F.sun.z,max(dot(F.sun.xyz,G),.12));let sl_=smoothstep(.30,.10,e);let sm_=smoothstep(.10,.03,e);cst_=1.;opn_=1.;dul_=.86;
 if(sl_>.01){h1=mt_(0,u1,ua/13.,ub/13.);u1-=clamp(vt_.xy/vt_.z,vec2f(-1.6),vec2f(1.6))*(1.-h1.x)*.030*sl_;h1=mt_(0,u1,ua/13.,ub/13.);opn_=mix(1.,h1.z,sl_);cst_=mix(1.,cast_(0,u1,ua/13.,ub/13.,h1.x,clamp(lt_.xy/lt_.z,vec2f(-4.),vec2f(4.))*.036,dice_),sl_);}
 let t1=gd(2,u1,ua/13.,ub/13.);`);
      swap('rel+=gn(2,uv/13.+.3,ua/13.,ub/13.).xy*.65;','rel+=gn(2,u1,ua/13.,ub/13.).xy*1.05;');
      swap('rel+=gn(4,uv/3.7+.6,ua/3.7,ub/3.7).xy*1.10*smoothstep(.4,.10,e);','rel+=gn(4,uv/3.7+.6,ua/3.7,ub/3.7).xy*1.35*smoothstep(.4,.10,e);if(sm_>.01){let h2=mt_(1,uv/3.7+.6,ua/3.7,ub/3.7);opn_*=mix(1.,h2.z,sm_);dul_=mix(h1.y,h2.y,.6);cst_*=mix(1.,cast_(1,uv/3.7+.6,ua/3.7,ub/3.7,h2.x,clamp(lt_.xy/lt_.z,vec2f(-4.),vec2f(4.))*.026,dice_),sm_);}');
      swap('let px=d*F.cR.w*F.cF.w;var r:Crag;','let px=d*F.cR.w*F.cF.w;var r:Crag;dice_=j;');swap(' o.alb=alb;o.ao=(1.-.45*crk)',' alb*=mix(1.,opn_,.40)*1.10;o.alb=alb;o.ao=opn_*(1.-.45*crk)');swap('let s=sh*sr;let wet=F.wx[1].x;','if(rub>.02){cst_=1.;dul_=.92;}let s=sh*sr*cst_;let wet=F.wx[1].x;')}
    // ---------- gravel and stony soil: every stone throws its shade when the sun is low. the sun's way over the ground is told in the picture's own measure (lu_), whichever way that lies
    if(s.includes('fn soaked(')){swap(' let n1=fb2(uv*vec2f(.55,.85)+30.);',` let dp_=px.x*py.y-py.x*px.y;var lu_=select((gx*(L.x*py.y-L.y*py.x)+gy*(L.y*px.x-L.x*px.y))/(select(dp_,1e-9,abs(dp_)<1e-9)*F.cF.w),L.xy,mapped)/max(L.z,.10);lu_*=min(1.,4.5/max(length(lu_),1e-4));let nr_=smoothstep(34.,14.,distance(F.cam.xyz,P1))*smoothstep(.72,.86,G.z);var cs_=vec2f(0.);let jt_=noiseT(o.p.xy+3.);
 let n1=fb2(uv*vec2f(.55,.85)+30.);`);
      swap('nn+=gn(5,gu,ga/1.5,gb/1.5)*k;w+=k;}','nn+=gn(5,gu,ga/1.5,gb/1.5)*k;w+=k;var h_=vec2f(1.);if(nr_>.01){let m=mt_(2,gu,ga/1.5,gb/1.5);h_=vec2f(m.z,cast_(2,gu,ga/1.5,gb/1.5,m.x,lu_*.050,jt_));}cs_+=(h_-1.)*k;}');
      swap('nn+=gn(1,uv/2.4,ga/2.4,gb/2.4)*k;w+=k;}','nn+=gn(1,uv/2.4,ga/2.4,gb/2.4)*k;w+=k;var h_=vec2f(1.);if(nr_>.01){let m=mt_(3,uv/2.4,ga/2.4,gb/2.4);h_=vec2f(m.z,cast_(3,uv/2.4,ga/2.4,gb/2.4,m.x,lu_*.012,jt_));}cs_+=(h_-1.)*k;}');
      swap(' alb/=w;nn/=w;',' cs_=1.+cs_/w*nr_;alb/=w;nn/=w;');
      swap('let sr=shadowR(P1,N,o.p.xy).x*bodS(P1)*pressed(un);let E=','let sr=shadowR(P1,N,o.p.xy).x*bodS(P1)*pressed(un)*cs_.y;let E=');swap('let oc=(.55+.45*nn.z)*mix(un,1.,.72*sh*sr)','let oc=(.55+.45*nn.z)*mix(1.,cs_.x,.85)*mix(un,1.,.72*sh*sr)');swap(' alb=soaked(alb,1.);\n var bs=0.;',' alb*=mix(1.,cs_.x,.45);alb=soaked(alb,1.);\n var bs=0.;')}
    // ---------- houses: render thrown on by hand, with pits and lumps that a low sun along the street brings out, and a base of oil paint that shines
    if(s.includes('mix(n.xy*1.1,wn_.xy')){swap(' o.n=vec3f(mix(n.xy*1.1,wn_.xy*1.5,old),1.)*vec3f(1.,-1.,1.);return o;}',' let pl_=mt_(4,q/2.35+.21,x/2.35,y/2.35);let pf_=mt_(4,q.yx/.83+.4,x.yx/.83,y.yx/.83);let nf_=smoothstep(.012,.003,max(length(x),length(y)));o.a*=(.70+.50*pl_.z)*mix(1.,.86+.26*pf_.z,.7*nf_);o.r=mix(.80,.95,smoothstep(.65,.30,pl_.z));\n o.n=vec3f(mix(n.xy*1.1,wn_.xy*1.5,old)+(pl_.xy*2.-1.)*2.8+(pf_.yx*2.-1.)*vec2f(-1.,-1.)*.9*nf_,1.)*vec3f(1.,-1.,1.);return o;}');
      swap('vec3f(1.),.2)*1.5,foot);','vec3f(1.),.2)*1.5,foot);W.r=mix(W.r,.34+.30*vn2(m*vec2f(3.,7.)),foot);W.n=mix(W.n,W.n*vec3f(.55,.55,1.),foot);');swap('W.r=mix(W.r,min(W.r,.45),F.wx[0].w);','W.r=wide_(mix(W.r,min(W.r,.45),F.wx[0].w),d*F.cR.w*F.cF.w);')}}
  // ---------- rock faces and the ground. dry earth sends a little of a low sun back along the ground, wet earth a good deal
  if(how){swap('sunSpec(N,V,L,.80,vec3f(.035)))*E*sh+am;c+=envR(reflect(-V,N),.8)*envB(vec3f(.035),.8,nv)',`sunSpec(N,V,L,rc_,vec3f(.035)))*E*sh+am;c+=envR(reflect(-V,N),rc_)*envB(vec3f(.035),rc_,nv)`);
    swap(' let dir=clamp(lum3(env(N,0))/max(lum3(env(G,0)),1e-5),.45,1.9);let cav=',` let rc_=aa_(mix(mix(.92,.64,smoothstep(.70,1.35,dl)*(1.-top)),.56,${wet}),N);let dir=clamp(lum3(env(N,0))/max(lum3(env(G,0)),1e-5),.45,1.9);let cav=`);
    if(s.includes('fn crag_('))swap('let rg=mix(.86,.42,wet);',how>1?'let rg=wide_(mix(mix(.36+.62*dul_,.95,r.up),.60,wet),px);':'let rg=wide_(mix(mix(.93,.66,smoothstep(.12,.36,lum3(r.alb))*(1.-r.up)),.60,wet),px);');
    if(s.includes('fn soaked('))swap('let rg_=mix(.88,.52,F.wx[0].w);',`let pw_=distance(F.cam.xyz,P1)*F.cR.w*F.cF.w;let rg_=wide_(mix(.95-.24*smoothstep(.12,.36,lum3(alb)),.66,${wet}),pw_);c+=min(sunSpec(N,V,L,rg_,vec3f(.035)),vec3f(.05))*E*sh*sr*oc*(1.-bs)*(1.-.8*st)*(1.-.75*nit());`)}
  // ---------- bark: its plates again, a third as large, right beside the road
  if(how>1)swap('let N=normalize(M2*vec3f(n.xy*1.2,max(n.z,.2)));let alb=t*(.80+.35*b);',`let nb_=1.-smoothstep(5.,17.,distance(F.cam.xyz,o.w));var n2_=vec3f(0.,0.,1.);if(nb_>.01){n2_=textureSampleGrad(tPropN,sW,uv*3.3+.37,ly,gx*3.3,gy*3.3).rgb*2.-1.;}let N=normalize(M2*vec3f(n.xy*1.75+n2_.xy*1.1*nb_,max(n.z,.2)));let alb=t*(.80+.35*b)*(.52+.55*n.z)*mix(1.,.45+.62*n2_.z,nb_)*(1.-.34*${wet});`);
  if(how)swap('+sunSpec(N,V,L,.8,vec3f(.035)))*E*sh*(1.-.86*by)+am;',`+sunSpec(N,V,L,wide_(mix(.86,.50,${wet}),distance(F.cam.xyz,o.w)*F.cR.w*F.cF.w),vec3f(.035)))*E*sh*(1.-.86*by)+am+envR(reflect(-V,N),mix(.86,.50,${wet}))*envB(vec3f(.035),mix(.86,.50,${wet}),max(dot(N,V),.04))*ao*.6*clamp(lum3(o.l.rgb)/up0(),.1,1.);`);
  // ---------- posts, paint, signs
  const far='distance(F.cam.xyz,o.w)*F.cR.w';
  swap('m.alb=mix(vec3f(.05),vec3f(.13,.06,.025),smoothstep(.55,.75,ru));m.f0=mix(vec3f(.46,.47,.47),vec3f(.05),smoothstep(.55,.75,ru)*.8);m.rough=.42+.2*ru;}',how?`zinc(&m,side_(o.w,N),ru,N);}`:'let r_=smoothstep(.55,.75,ru);m.alb=mix(vec3f(.10),vec3f(.165,.068,.026),r_);m.f0=mix(vec3f(.46),vec3f(.04),r_);m.rough=mix(.48,.9,r_);}');
  if(how){swap('{m.alb=vec3f(o.a.x,o.a.y,o.a.w);m.rough=.45;','{m.alb=vec3f(o.a.x,o.a.y,o.a.w);m.rough=.45;if(o.sd.z>=0.){weathered(&m,side_(o.w,N),N);}');
    for(const k of['plate','arrow'])swap(`m.alb=${k}(q,distance(F.cam.xyz,o.w)*F.cR.w*.8);m.rough=.42;glow=2.5;}`,`m.alb=${k}(q,distance(F.cam.xyz,o.w)*F.cR.w*.8);glow=2.5;sheeted(&m,q,${far});}`);
    swap(' let nv=max(dot(N,V),.02);// sunny ground all round',` lampg+=film_*(.85/PI)*pow(sat(dot(V,L)),14.)*E*sh;m.rough=aa_(mix(m.rough,min(m.rough,.26),${wet}),N);\n let nv=max(dot(N,V),.02);// sunny ground all round`)}
  // ---------- ramps
  if(how&&s.includes('  if(top){ // two broad arrows up the ramp')){swap('  if(top){ // two broad arrows up the ramp',how>1?'  {let k_=vec2f(r*7.,r*3.);let w_=mt_(5,p/vec2f(2.44,1.22)+k_,select(select(ax_.yz,ax_.xz,f<1.5),ax_.xy,top)/vec2f(2.44,1.22),select(select(ay_.yz,ay_.xz,f<1.5),ay_.xy,top)/vec2f(2.44,1.22));let gy_=smoothstep(.38,.72,fb2(p*vec2f(.9,1.7)+r*5.));alb=vec3f(.66,.455,.255)*pow(w_.x/.60,1.6)*(.93+.14*r);alb=mix(alb,lum3(alb)*vec3f(1.06,1.,.92),.06+.24*gy_);gw_=w_.y;dent_+=.0006*w_.z;}\n  if(top){ // two broad arrows up the ramp':'  veneer(&alb,&gw_,p,r,px);\n  if(top){ // two broad arrows up the ramp');swap('var alb:vec3f;var rg=.62;var op=1.;var sp=.04;','var alb:vec3f;var rg=.62;var op=1.;var sp=.04;var gw_=.62;let ax_=dpdx(o.a.yxz)*F.cF.w;let ay_=dpdy(o.a.yxz)*F.cF.w;');
    swap('red*mix(.72,.97,wear));','red*mix(.72,.97,wear));let pa_=max(red,select(0.,1.,car))*wear;pnt_=pa_;gw_=mix(gw_,.44,pa_);dent_=mix(dent_,.00008,pa_);');
    // the heads of the screws are steel, polished by wheels
    swap('alb=mix(alb,vec3f(.12,.115,.11),smoothstep(.0085+px,.0055,length(sc))*.8);','{let k=smoothstep(.0085+px,.0055,length(sc))*.8;alb=mix(alb,vec3f(.06),k);sp=mix(sp,.52,k);gw_=mix(gw_,.38,k);dent_-=.0006*k*smoothstep(.006,.002,px);}');
    swap('*(.4+.8*fb2(p*vec2f(4.,9.))));rg=.55;','*(.4+.8*fb2(p*vec2f(4.,9.))));rg=gw_;');
    // steel plates: board and wheels have scored them down to the metal
    swap('let seam=min(min(w.x,1.-w.x)*1.6,min(w.y,1.-w.y)*1.55);','{let k=smoothstep(.86,.97,vn2(vec2f(p.x*7.,p.y*170.)+r*9.))*smoothstep(.012,.003,px)*(1.-lip);alb=mix(alb,vec3f(.05),k);sp=mix(sp,.50,k);rg=mix(rg,.34,k);}let seam=min(min(w.x,1.-w.x)*1.6,min(w.y,1.-w.y)*1.55);');
    swap(' let nl=dot(N,L);let sh=shadowW(o.w,N,noiseT(o.p.xy),6,1.)*shadowR(o.w,N,o.p.xy).x*carS(o.w);let nv=max(dot(N,V),.03);let f0=vec3f(sp);',` N=dented(o.w,N,dent_);let ww_=${wet}*sat(N.z*1.2);let bare_=(1.-pnt_)*smoothstep(.30,.05,sp);alb*=1.-${wet}*mix(.06,.34,bare_);alb=mix(vec3f(lum3(alb)),alb,1.+.25*${wet});rg=aa_(mix(rg,.34,ww_),N);\n let nl=dot(N,L);let sh=shadowW(o.w,N,noiseT(o.p.xy),6,1.)*shadowR(o.w,N,o.p.xy).x*carS(o.w);let nv=max(dot(N,V),.03);let f0=vec3f(sp);`);
    // dry wood never shines: with the sun low ahead the arrows have to stay readable. paint, steel and water do
    swap('sunSpec(N,V,L,max(rg,.7),f0)*dull','min(sunSpec(N,V,L,max(rg,mix(mix(.7,.52,max(pnt_,smoothstep(.1,.4,sp))),.38,ww_)),f0),vec3f(.10))*mix(dull,max(dull,.30),max(ww_,smoothstep(.1,.4,sp)))');swap('*op*mix(dull,1.,.35);','*op*mix(dull,1.,mix(.35,.48,ww_));')}
  return s}
