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
    // skin has pores, and between them it shines
    if(how)swap('hgt=.00025*(mo-.5);}','let po_=vn2(vec2f(r.x*1.0+r.y*.8,r.z-r.y*.6)*1150.)*smoothstep(.0016,.0006,px);m.rough+=.10*po_;hgt=.00025*(mo-.5)-.00007*po_;}');
    return s}
  s+=TOOLS(how)+WORLDLY;const wet='F.wx[0].w';
  // ---------- stones, and all that was scanned as a thing
  swap('let rg=select(select(.82,.62,ly==5),.7,plant);let f0=vec3f(.035);','let rg=aa_(rg_,N);let f0=vec3f(.035);');
  swap(' let nl=dot(N,L);let sh=shadowW(o.w,G,noiseT(o.p.xy),6,o.sd.y)*shadowR(o.w,G,o.p.xy).x;',how?` var rg_=select(select(.82,.62,ly==5),.7,plant);if(ly<4){let ds_=distance(F.cam.xyz,o.w);var fr_=gr_;let du_=smoothstep(.35,.95,N.z);
${how>1?`  // a scan shows a boulder as a whole. from two steps away its grain has to come from somewhere else: the rock face, once at its own size and once four times finer
  if(!lo){if(o.sd.z<=.9){let g=grit(o.w+o.sd.x*9.,N,1.-smoothstep(12.,38.,ds_),wx,wy);N=g.xyz;alb*=g.w;fr_=g.w;}let k_=1.-smoothstep(4.,11.,ds_);if(k_>.01){let g=grit(o.w*4.3+5.,N,k_*.85,wx*4.3,wy*4.3);N=g.xyz;alb*=mix(1.,g.w,.75);fr_*=g.w;}}
`:''}  rg_=mix(.92,.62,smoothstep(.70,1.35,fr_)*(1.-du_));rg_=mix(rg_,.32,${wet}*(.35+.65*sat(N.z)));}else{rg_=mix(rg_,.38,${wet}*.8);}
 let nl=dot(N,L);let sh=shadowW(o.w,G,noiseT(o.p.xy),6,o.sd.y)*shadowR(o.w,G,o.p.xy).x;`:` let rg_=select(.82,.7,plant);let nl=dot(N,L);let sh=shadowW(o.w,G,noiseT(o.p.xy),6,o.sd.y)*shadowR(o.w,G,o.p.xy).x;`);
  // ---------- rock faces and the ground. dry earth sends a little of a low sun back along the ground, wet earth a good deal
  if(how){swap('sunSpec(N,V,L,.80,vec3f(.035)))*E*sh+am;c+=envR(reflect(-V,N),.8)*envB(vec3f(.035),.8,nv)',`sunSpec(N,V,L,rc_,vec3f(.035)))*E*sh+am;c+=envR(reflect(-V,N),rc_)*envB(vec3f(.035),rc_,nv)`);
    swap(' let dir=clamp(lum3(env(N,0))/max(lum3(env(G,0)),1e-5),.45,1.9);let cav=',` let rc_=aa_(mix(mix(.92,.64,smoothstep(.70,1.35,dl)*(1.-top)),.56,${wet}),N);let dir=clamp(lum3(env(N,0))/max(lum3(env(G,0)),1e-5),.45,1.9);let cav=`);
    if(s.includes('let rg=mix(.86,.42,wet);'))swap('let rg=mix(.86,.42,wet);','let rg=mix(mix(.93,.66,smoothstep(.12,.36,lum3(r.alb))*(1.-r.up)),.60,wet);');
    if(s.includes('let rg_=mix(.88,.52,F.wx[0].w);'))swap('let rg_=mix(.88,.52,F.wx[0].w);',`let pw_=distance(F.cam.xyz,P1)*F.cR.w*F.cF.w;let rg_=wide_(mix(.95-.24*smoothstep(.12,.36,lum3(alb)),.66,${wet}),pw_);c+=min(sunSpec(N,V,L,rg_,vec3f(.035)),vec3f(.05))*E*sh*sr*oc*(1.-bs)*(1.-.8*st)*(1.-.75*nit());`)}
  // ---------- bark: its plates again, a third as large, right beside the road
  if(how>1)swap('let N=normalize(M2*vec3f(n.xy*1.2,max(n.z,.2)));let alb=t*(.80+.35*b);',`let nb_=1.-smoothstep(5.,17.,distance(F.cam.xyz,o.w));var n2_=vec3f(0.,0.,1.);if(nb_>.01){n2_=textureSampleGrad(tPropN,sW,uv*3.3+.37,ly,gx*3.3,gy*3.3).rgb*2.-1.;}let N=normalize(M2*vec3f(n.xy*1.2+n2_.xy*.8*nb_,max(n.z,.2)));let alb=t*(.80+.35*b)*mix(1.,.55+.5*n2_.z,nb_)*(1.-.34*${wet});`);
  if(how)swap('+sunSpec(N,V,L,.8,vec3f(.035)))*E*sh*(1.-.86*by)+am;',`+sunSpec(N,V,L,mix(.86,.50,${wet}),vec3f(.035)))*E*sh*(1.-.86*by)+am+envR(reflect(-V,N),mix(.86,.50,${wet}))*envB(vec3f(.035),mix(.86,.50,${wet}),max(dot(N,V),.04))*ao*.6*clamp(lum3(o.l.rgb)/up0(),.1,1.);`);
  // ---------- posts, paint, signs
  const far='distance(F.cam.xyz,o.w)*F.cR.w';
  swap('m.alb=mix(vec3f(.05),vec3f(.13,.06,.025),smoothstep(.55,.75,ru));m.f0=mix(vec3f(.46,.47,.47),vec3f(.05),smoothstep(.55,.75,ru)*.8);m.rough=.42+.2*ru;}',how?`zinc(&m,side_(o.w,N),ru,N);}`:'let r_=smoothstep(.55,.75,ru);m.alb=mix(vec3f(.10),vec3f(.165,.068,.026),r_);m.f0=mix(vec3f(.46),vec3f(.04),r_);m.rough=mix(.48,.9,r_);}');
  if(how){swap('{m.alb=vec3f(o.a.x,o.a.y,o.a.w);m.rough=.45;','{m.alb=vec3f(o.a.x,o.a.y,o.a.w);m.rough=.45;if(o.sd.z>=0.){weathered(&m,side_(o.w,N),N);}');
    for(const k of['plate','arrow'])swap(`m.alb=${k}(q,distance(F.cam.xyz,o.w)*F.cR.w*.8);m.rough=.42;glow=2.5;}`,`m.alb=${k}(q,distance(F.cam.xyz,o.w)*F.cR.w*.8);glow=2.5;sheeted(&m,q,${far});}`);
    swap(' let nv=max(dot(N,V),.02);// sunny ground all round',` lampg+=film_*(.85/PI)*pow(sat(dot(V,L)),14.)*E*sh;m.rough=aa_(mix(m.rough,min(m.rough,.26),${wet}),N);\n let nv=max(dot(N,V),.02);// sunny ground all round`)}
  // ---------- ramps
  if(how&&s.includes('  if(top){ // two broad arrows up the ramp')){swap('  if(top){ // two broad arrows up the ramp','  veneer(&alb,&gw_,p,r,px);\n  if(top){ // two broad arrows up the ramp');swap('var alb:vec3f;var rg=.62;var op=1.;var sp=.04;','var alb:vec3f;var rg=.62;var op=1.;var sp=.04;var gw_=.62;');
    swap('red*mix(.72,.97,wear));','red*mix(.72,.97,wear));let pa_=max(red,select(0.,1.,car))*wear;pnt_=pa_;gw_=mix(gw_,.44,pa_);dent_=mix(dent_,.00008,pa_);');
    // the heads of the screws are steel, polished by wheels
    swap('alb=mix(alb,vec3f(.12,.115,.11),smoothstep(.0085+px,.0055,length(sc))*.8);','{let k=smoothstep(.0085+px,.0055,length(sc))*.8;alb=mix(alb,vec3f(.06),k);sp=mix(sp,.52,k);gw_=mix(gw_,.38,k);dent_-=.0006*k*smoothstep(.006,.002,px);}');
    swap('*(.4+.8*fb2(p*vec2f(4.,9.))));rg=.55;','*(.4+.8*fb2(p*vec2f(4.,9.))));rg=gw_;');
    // steel plates: board and wheels have scored them down to the metal
    swap('let seam=min(min(w.x,1.-w.x)*1.6,min(w.y,1.-w.y)*1.55);','{let k=smoothstep(.86,.97,vn2(vec2f(p.x*7.,p.y*170.)+r*9.))*smoothstep(.012,.003,px)*(1.-lip);alb=mix(alb,vec3f(.05),k);sp=mix(sp,.50,k);rg=mix(rg,.34,k);}let seam=min(min(w.x,1.-w.x)*1.6,min(w.y,1.-w.y)*1.55);');
    swap(' let nl=dot(N,L);let sh=shadowW(o.w,N,noiseT(o.p.xy),6,1.)*shadowR(o.w,N,o.p.xy).x*carS(o.w);let nv=max(dot(N,V),.03);let f0=vec3f(sp);',` N=dented(o.w,N,dent_);let ww_=${wet}*sat(N.z*1.2);let bare_=(1.-pnt_)*smoothstep(.30,.05,sp);alb*=1.-${wet}*mix(.06,.34,bare_);rg=aa_(mix(rg,.24,ww_),N);\n let nl=dot(N,L);let sh=shadowW(o.w,N,noiseT(o.p.xy),6,1.)*shadowR(o.w,N,o.p.xy).x*carS(o.w);let nv=max(dot(N,V),.03);let f0=vec3f(sp);`);
    // dry wood never shines: with the sun low ahead the arrows have to stay readable. paint, steel and water do
    swap('sunSpec(N,V,L,max(rg,.7),f0)*dull','min(sunSpec(N,V,L,max(rg,mix(mix(.7,.52,max(pnt_,smoothstep(.1,.4,sp))),.30,ww_)),f0),vec3f(.30))*mix(dull,max(dull,.40),max(ww_,smoothstep(.1,.4,sp)))');swap('*op*mix(dull,1.,.35);','*op*mix(dull,1.,mix(.35,1.,ww_));')}
  return s}
