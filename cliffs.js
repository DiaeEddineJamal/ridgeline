// Rock of the five roads: walls, cuttings, steep hillsides and the rocks in the sea. Beds of hard and soft stone, blocks between joints, ledges with sand on them, dark water stains, and light that comes back from the sunny ground across the road, so that no wall is black
//   crag(label, text, numbers)   the paint. finish.js calls it for every road before its own steps: there the numbers are those of the road (ROCKS below)
//   shaped(road)(M_, W_, level)  the shape: steep banks beside the road get ledges and joints when a stretch of road is laid (main.js, frayed), out of the same beds as the paint, so nothing has to be fetched for it. what one can hit is counted by profile() in the run file and stays as it is: below a man's height nothing comes closer to the road than it was
// To look at it without: ?rock=0 (all off), ?rock=paint (no shape)
// how rock is laid on at several sizes and the idea of beds, joints and rims: peak-rock.js and build/peak/cliffs.mjs of the snow course; that rock breaks through by steepness, bed and rib is after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission
const f=(v,n=3)=>Number(v).toFixed(n),v3=a=>`vec3f(${a.map(x=>f(x)).join()})`;
// a, b: the two colours hard beds have, soft: that of the soft ones between them, dust: what lies on the ledges, stain: what water leaves. dip: how much the beds rise to the east and to the north, a metre. wave: how far they bend. T: how thick the big ones are, t: the thin ones. from: how steep ground has to be to be rock (1 - up), and over how much it goes over. out: how much less steep it may be where rock breaks through in outcrops. mild: how much of the soft beds there is. step: how far ledges stand out, metres
const ROCKS={
 canyon:{a:[.300,.228,.160],b:[.400,.335,.248],soft:[.205,.142,.098],dust:[.36,.265,.165],stain:[.46,.40,.38],dip:[.045,-.03],wave:3,out:.02,T:2.5,t:.52,from:[.30,.37],mild:.30,bounce:1.25,step:.42},
 coast:{a:[.275,.236,.180],b:[.335,.288,.220],soft:[.185,.152,.112],dust:[.33,.265,.165],stain:[.50,.48,.46],dip:[.26,.12],wave:4,out:.13,T:1.9,t:.40,from:[.36,.44],mild:.34,bounce:1,step:.32},
 agadir:{a:[.365,.305,.218],b:[.450,.402,.312],soft:[.290,.228,.150],dust:[.38,.30,.20],stain:[.56,.52,.48],dip:[.17,-.10],wave:5,out:.04,T:1.5,t:.34,from:[.27,.34],mild:.42,bounce:1,step:.30},
 taghazout:{a:[.350,.290,.210],b:[.430,.382,.298],soft:[.275,.215,.145],dust:[.37,.29,.19],stain:[.56,.52,.48],dip:[-.14,.12],wave:5,out:.04,T:1.6,t:.36,from:[.29,.36],mild:.40,bounce:1,step:.30},
 khenifra:{a:[.290,.198,.143],b:[.352,.300,.238],soft:[.245,.135,.090],dust:[.28,.225,.140],stain:[.50,.47,.44],dip:[.10,.16],wave:5,out:.04,T:1.7,t:.38,from:[.27,.34],mild:.46,bounce:1,step:.30}};
const Q=typeof location==='undefined'?null:new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)).get('rock');
// ---------- what paint and shape both count the beds by. whole numbers are stirred, so that both get the very same ones
export const BEDS=c=>/*wgsl*/`
fn hi_(x:i32,y:i32)->f32{var h=bitcast<u32>(x)*374761393u+bitcast<u32>(y)*668265263u;h=(h^(h>>13u))*1274126177u;return f32((h^(h>>16u))&65535u)/65535.;}
fn iv_(p:vec2f)->f32{let i=vec2i(floor(p));var f=p-floor(p);f=f*f*(3.-2.*f);return mix(mix(hi_(i.x,i.y),hi_(i.x+1,i.y),f.x),mix(hi_(i.x,i.y+1),hi_(i.x+1,i.y+1),f.x),f.y);}
fn rim_(i:i32,s:i32)->f32{return f32(i)+.8*(hi_(i,s)-.5);}
// the bed at height q. x: metres above its foot, y: how thick it is, z: what kind, w: its number
fn bed_(q:f32,T:f32,s:i32)->vec4f{let u=q/T;var i=i32(floor(u));var a=rim_(i,s);var b=rim_(i+1,s);if(u<a){b=a;i-=1;a=rim_(i,s);}else if(u>=b){a=b;i+=1;b=rim_(i+1,s);}return vec4f((u-a)*T,(b-a)*T,hi_(i,s+7),f32(i));}
fn out_(p:vec2f)->f32{return ${f(c.out)}*smoothstep(.46,.70,iv_(p/13.)*.7+iv_(p/4.1+7.)*.3);}
fn layer_(P:vec3f)->f32{return P.z+${f(c.dip[0])}*P.x+${f(c.dip[1])}*P.y+${f(c.wave)}*(iv_(P.xy/57.)-.5)+.7*(iv_(P.xy/11.+9.)-.5);}
`;
const hi=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))&65535)/65535};
const iv=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=hi(i,j),b=hi(i+1,j),c=hi(i,j+1),d=hi(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const rim=(i,s)=>i+.8*(hi(i,s)-.5),bed=(q,T,s)=>{const u=q/T;let i=Math.floor(u),a=rim(i,s),b=rim(i+1,s);if(u<a){b=a;i--;a=rim(i,s)}else if(u>=b){a=b;i++;b=rim(i+1,s)}return[(u-a)*T,(b-a)*T,hi(i,s+7),i]};
const out=(c,x,y)=>{const t=Math.min(1,Math.max(0,(iv(x/13,y/13)*.7+iv(x/4.1+7,y/4.1+7)*.3-.46)/.24));return c.out*t*t*(3-2*t)};
const layer=(c,x,y,z)=>z+c.dip[0]*x+c.dip[1]*y+c.wave*(iv(x/57,y/57)-.5)+.7*(iv(x/11+9,y/11+9)-.5);
// ---------- the paint. looks: 1 low and phones, 2 medium, 3 high and ultra
const PAINT=(c,looks)=>/*wgsl*/`
struct Crag{alb:vec3f,n:vec3f,ao:f32,up:f32};
// what has come down from the wall and lies at its foot
fn scree_(P:vec3f,G:vec3f,uv:vec2f,ga:vec2f,gb:vec2f)->Crag{var o:Crag;let t=lum3(gd(5,uv/1.45,ga/1.45,gb/1.45))/.20;let t2=lum3(gd(5,uv.yx/3.9+.3,ga.yx/3.9,gb.yx/3.9))/.20;let n=gn(5,uv/1.45,ga/1.45,gb/1.45).xy*1.1+gn(5,uv.yx/3.9+.3,ga.yx/3.9,gb.yx/3.9).yx*.8;let l=clamp(t*mix(1.,t2,.75),.2,1.9);o.n=normalize(G+vec3f(n,0.));o.alb=mix(${v3(c.a)},${v3(c.b)},iv_(P.xy*1.7))*mix(vec3f(1.),${v3(c.dust.map((x,i)=>x/c.b[i]))},.5)*(.30+.92*l);o.ao=clamp(.60+.42*l,.6,1.);o.up=1.;return o;}
// P, G: the place and the way it faces. hor: metres along the wall, T: which way that is, a, b: how fast both change from dot to dot. px: metres a dot. k: how many times larger everything is (rocks far out in the sea). ge: how much of the relief the shape itself lacks
fn crag_(P:vec3f,G:vec3f,hor:f32,T:vec3f,a:vec2f,b:vec2f,px:f32,k:f32,ge:f32)->Crag{var o:Crag;let fl=length(G.xy);let q=layer_(P)/k;let h=hor/k;let e=px/k;
 let B=bed_(q,${f(c.T)},11);let n=i32(B.w);let soft=smoothstep(${f(c.mild+.03)},${f(c.mild-.03)},B.z);let s1=smoothstep(.9,.30,e);let s2=smoothstep(.16,.045,e);
 // blocks between joints, in soft beds only a hint of them
 let wj=${f(c.T)}*(.55+1.3*hi_(n,3));let hx=h/wj+hi_(n,5)*7.${looks>1?`+.13*(iv_(vec2f(h*.9,q*1.7))-.5)+.05*(iv_(vec2f(h*5.,q*6.))-.5)`:'+.09*sin(q*3.1+h)'};let ci=floor(hx);let cf=hx-ci;let ed=min(cf,1.-cf)*wj;let id=i32(ci)*13+n*7;let k1=hi_(id,13)-.5;let k2=hi_(id,17)-.5;
 let open_=hi_(i32(select(ci,ci+1.,cf>.5))*13+n*7,19);let gap=.05*open_*open_${looks>1?`*iv_(vec2f(h*1.7,q*2.3));let crk`:'*.5;let crk'}=(1.-smoothstep(gap,gap+.025+e*1.3,ed))*min(1.,2.*(gap+.012)/(e+.012))*(1.-.75*soft)*s1*(.18+.82*open_)*mix(.30,1.,ge);   // a wall that has its own ledges needs few drawn ones

 // thin beds inside the thick one, each with its foot in the shade and its rim in the light
 let b_=bed_(q${looks>1?`+.30*(iv_(vec2f(h*.55,q*.6)+3.)-.5)`:'+.13*sin(h*1.3)'},${f(c.t)},29);let v=b_.x/b_.y;let lin=(1.-smoothstep(.01,.035+e*1.4,b_.x))*(.20+.80*b_.z)${looks>1?`*smoothstep(.25,.65,iv_(vec2f(h*.8,b_.w*3.1)))`:'*.6'}*s2*mix(.55,1.,ge);
 // under a hard bed the soft one stands back: its upper part never sees the sky
 let hang=soft*exp(-(B.y-B.x)/.34)*s1;let foot_=(1.-smoothstep(.0,.16+e,B.x))*(1.-soft)*s1;
 let uv=vec2f(hor,-P.z)/k;let ua=a/k;let ub=b/k;
 let t1=gd(2,uv/13.+.3,ua/13.,ub/13.);var l=mix(1.,lum3(t1)/.111,.70);var rel=vec2f(0.);${looks>1?`rel+=gn(2,uv/13.+.3,ua/13.,ub/13.).xy*.65;`:''}
 let t2=gd(4,uv/3.7+.6,ua/3.7,ub/3.7);l*=mix(1.,lum3(t2)/.157,.70*smoothstep(.40,.10,e));${looks>1?`if(e<.4){rel+=gn(4,uv/3.7+.6,ua/3.7,ub/3.7).xy*1.10*smoothstep(.4,.10,e);}`:''}
${looks>2?` if(e<.035){let w=smoothstep(.035,.010,e);l*=mix(1.,lum3(gd(2,uv/1.13+.4,ua/1.13,ub/1.13))/.111,.65*w);rel+=gn(2,uv/1.13+.4,ua/1.13,ub/1.13).xy*.75*w;}
`:''} // which way it leans: every block a little its own way, round at its edges, thin beds round at rim and foot
 let turn_=(k1*.62+sign(cf-.5)*exp(-ed/(.07+e*2.))*.55*s1)*(1.-.6*soft)*mix(.6,1.,ge);let tip=(k2*.30*s1+(smoothstep(.62,1.,v)-smoothstep(.30,0.,v))*.55*s2*(.4+.6*b_.z)+soft*.25)*mix(.7,1.,ge)-hang*.35;
 o.n=normalize(G+T*(rel.x+turn_)*(1.-abs(dot(G,T))*.6)+vec3f(0.,0.,1.)*(rel.y+tip)*max(fl,.35));
 let tone=hi_(n,23);let pale=smoothstep(.35,.75,tone*.7${looks>1?`+(iv_(vec2f(h*.13,q*.5)+5.)-.5)*.6`:''}+k1*.18);
 var alb=mix(mix(${v3(c.a)},${v3(c.b)},pale),${v3(c.soft)},soft*.85);alb*=(.92+.26*k2+.20*(b_.z-.5)*s2)*clamp(pow(max(l,.02),1.38),.16,1.70)*1.02;
 // some of the scans' own colour, so that it is not one paint. dark where water has run down, longest below the ledges
 alb=mix(alb,alb*t1/max(lum3(t1),.01),.13);let run=iv_(vec2f(h*.62${looks>1?`+.6*iv_(vec2f(h*.2,P.z/k*.3))`:''},P.z/k*.075))${looks>1?`*.62+iv_(vec2f(h*2.3,P.z/k*.21)+7.)*.38`:''};alb*=mix(vec3f(1.),${v3(c.stain)},smoothstep(.55,.80,run)*.55*smoothstep(.62,.30,G.z)*(1.-.5*soft));
 // sand and dead grass on whatever is flat enough
 o.up=smoothstep(.60,.80,G.z+rel.y*.12+(l-1.)*-.06);alb=mix(alb,${v3(c.dust)}*(.72+.36*clamp(l,.3,1.6)),o.up*.80);
 alb*=(1.-.62*crk)*(1.-.58*lin)*(1.-.50*foot_)*(1.-.30*hang);
 o.alb=alb;o.ao=(1.-.45*crk)*(1.-.30*lin)*(1.-.62*hang)*(1.-.25*foot_)*clamp(.72+.32*l,.55,1.08);return o;}
`;
const WALL=(c,looks)=>/*wgsl*/`
fn crags_(P:vec3f,G:vec3f,V:vec3f,l:vec4f,hor:f32,T:vec3f,a:vec2f,b:vec2f,d:f32,j:f32,ao:f32,ge:f32,rub:f32,uv:vec2f,ga:vec2f,gb:vec2f)->array<vec3f,2>{let px=d*F.cR.w*F.cF.w;var r:Crag;if(rub>.02){r=scree_(P,G,uv,ga,gb);}else{r=crag_(P,G,hor,T,a,b,px,1.,ge);}let L=F.sun.xyz;let E=F.sunE.rgb;let N=r.n;
 let sh=shadowW(P,G,j,${looks>1?6:4},l.w)*carS(P)*looS(P);let un=under(P,G);let sr=shadowR(P,N,vec2f(j*64.,j*37.)).x*bodS(P)*pressed(un);let s=sh*sr;let wet=F.wx[1].x;let nt=smoothstep(.15,1.,F.wx[3].y);let alb=mix(r.alb,vec3f(lum3(r.alb))*vec3f(.80,.785,.76),.70*nt)*mix(1.,.62,wet);   // eyes see little colour by moonlight

 let open=sat(lum3(l.rgb)/up0());let li=lift(l.rgb,P);let dir=${looks>1?'clamp(lum3(env(N,0))/max(lum3(env(G,0)),1e-5),.45,1.8)':'(.80+.30*N.z)'};
 // what the sunny road and the slope across it throw back up at the wall, most at what leans over
 let back=E*max(L.z,0.)/PI*${v3([.27,.215,.150])}*(.50-.42*N.z)*(.25+.75*sqrt(open))*${f(c.bounce)}*(1.-.65*smoothstep(.01,.11,F.wx[3].y)*(1.-nt)-.97*nt);
 let oc=r.ao*ao*mix(un,1.,.72*s)${looks>1?'*looAO(P,G)':''};let am=alb*mix(1.,ao,.25)*(mix(li,vec3f(lum3(li))*mix(vec3f(1.12,1.,.86),vec3f(.90,.98,1.12),nt),.62)*dir*mix(facing(N.z),vec3f(1.),nt)*(1.+.35*(1.-s))+back)*oc;
 let nv=max(dot(N,V),.04);let rg=mix(.86,.42,wet);let ev=${looks>1?'envR(reflect(-V,N),rg)*envB(vec3f(.035),rg,nv)*open*oc*.75':'vec3f(0.)'};
 var o:array<vec3f,2>;o[1]=am+ev;o[0]=(alb/PI*sat(dot(N,L))${looks>1?'+sunSpec(N,V,L,rg,vec3f(.035))':''})*E*s*mix(1.,ao,.65)+o[1];return o;}
`;
const LOOKS={low:1,lean:1,medium:2,high:3,ultra:3};
export const crag=(label,s,{road,lv}={})=>{const c=ROCKS[road];if(label!=='world'||!c||Q==='0')return s;const looks=LOOKS[lv]||3;
  const swap=(a,b)=>{const n=s.split(a).length-1;if(n!==1)throw new Error(`cliffs (${road}): ${n} times in the shaders: `+a.slice(0,90));s=s.replace(a,()=>b)};
  const real=s.includes('let rise=sat(o.a.w);'),wall=s.includes('let wall=o.a.w>1.5;');
  // how things change from dot to dot has to be asked before anything branches
  const dd='let bx=dpdx(P1);let by=dpdy(P1);let ux=dpdx(ru);let uy=dpdy(ru);';swap(dd,'');
  swap('  let wide=length(ga);',`  let wide=length(ga);${dd}
 // steep ground is rock (cliffs.js): all the rest is not asked for there
 if(1.-G.z>${f(c.from[0]-.05-c.out)}||length(o.n)>1.05${wall?"||wall":""}){let ri_=${real?'rise':'step(0.,o.a.y)'};let st_=1.-G.z+(iv_(P1.xy/3.3+P1.z*.4)-.5)*.10+out_(P1.xy);let rub_=length(o.n)-1.;let sc_=smoothstep(.25,.45,rub_+(iv_(P1.xy*2.3)-.5)*.5+(iv_(P1.xy*7.1)-.5)*.3);let jj_=noiseT(o.p.xy+13.);let ck_=${wall?'select(1.,smoothstep(.10,.16,st_),!wall)*':''}ri_*smoothstep(.55,1.1,d+(iv_(P1.xy/.9)-.5)*.5)*${wall?`select(smoothstep(${f(c.from[0])},${f(c.from[1])},st_),1.,wall)`:`smoothstep(${f(c.from[0])},${f(c.from[1])},st_)`};
  if(max(ck_,sc_)>jj_){let vx=vec3f(bx)*F.cF.w;let vy=vec3f(by)*F.cF.w;let ex_=abs(G.y)<abs(G.x)*(.7+.6*jj_);${wall?'let along=wall;':'let along=false;'}var h_=select(P1.x,P1.y,ex_);var T_=select(vec3f(1.,0.,0.),vec3f(0.,1.,0.),ex_);var ha=select(vx.x,vx.y,ex_);var hb=select(vy.x,vy.y,ex_);
   if(along){h_=ru.x;ha=ux.x*F.cF.w;hb=uy.x*F.cF.w;T_=normalize(vec3f(-G.y,G.x,0.)+vec3f(1e-4));if(dot(vx,T_)*ha+dot(vy,T_)*hb<0.){T_=-T_;}}
   let r_=crags_(P1,G,V,o.l,h_,T_,vec2f(max(max(abs(ha),abs(hb)),bl*.22),0.),vec2f(0.,max(max(abs(vx.z),abs(vy.z)),.0004)),distance(F.cam.xyz,P1),noiseT(o.p.xy),sat(length(o.n))${wall?'*select(1.,mix(.55,1.12,o.a.z),wall)':''},${wall?'select(.8,.45,wall)':'.8'},sc_*step(ck_,.5),uv,ga,gb);
   var fo:FO;fo.c=vec4f(fog(r_[0],P1),1.);fo.v=vec4f(vv.xy,vv.z*(1.-.5*close(P1)),shr(r_[1],r_[0]));return fo;}}`);
  // the land behind: where it is as steep as a wall, and the rocks in the sea
  swap('fn vn3(p:vec3f)->f32',BEDS(c)+PAINT(c,looks)+WALL(c,looks)+'fn vn3(p:vec3f)->f32');
  const far=(px)=>`let ex_=abs(G.y)<abs(G.x);let vx=dpdx(P)*F.cF.w;let vy=dpdy(P)*F.cF.w;let h_=select(P.x,P.y,ex_);let T_=select(vec3f(1.,0.,0.),vec3f(0.,1.,0.),ex_);let a_=vec2f(select(vx.x,vx.y,ex_),-vx.z);let b_=vec2f(select(vy.x,vy.y,ex_),-vy.z);`;
  swap(' // on the rocks in the sea birds',` ${far()}{let st_=1.-G.z+(n2-.5)*.10;let ck_=select(smoothstep(${f(c.from[0]+.05)},${f(c.from[1]+.12)},st_)*(1.-.75*veg)*smoothstep(3400.,1500.,d),0.,stk);if(ck_>.01){let r=crag_(P,G,h_,T_,a_,b_,px,mix(1.,3.,smoothstep(250.,1200.,d)),1.);alb=mix(alb,r.alb*r.ao*.95,ck_*(1.-.85*cr.x));N=normalize(mix(N,r.n,ck_));rock=max(rock,ck_);cr*=1.-ck_*.5;}}
 // on the rocks in the sea birds`);
  if(road==='coast'){const a=s.indexOf('  // beds of harder and softer stone, tilted,'),b=s.indexOf('  alb=mix(alb,vec3f(.42,.40,.36)*(.75+.5*n3),.65*',a);if(a<0||b<0)throw new Error('cliffs: no rocks in the sea');
    s=s.slice(0,a)+`  // beds as in the walls beside the road, as many times larger as the rock is high (cliffs.js)
  let H=max(.95*o.a.x/max(hi,.02),4.);let bk=min(1.,24./H);{let r=crag_(P+vec3f(n3*.6,0.,(n2-.5)*1.4),G,h_,T_,a_,b_,px,clamp(H/15.,1.,3.2),1.);alb=r.alb*r.ao*1.05;N=r.n;}
`+s.slice(b)}
  return s};
// ---------- the shape. M_, W_: the surfaces of a stretch and their bytes (main.js). ground beside the road that is as steep as rock is pushed out and in across the road, a bed at a time: the face of each stands nearly upright and the setback lies on top of it as a ledge. the length of the direction a point faces says how much sky the beds leave it (o.n in the paint)
export const shaped=(road,path)=>{const c=ROCKS[road];if(!c||Q==='0'||Q==='paint')return()=>{};const{min,max,abs,hypot,cos,sin,PI}=Math,sst=(a,b,t)=>{t=min(1,max(0,(t-a)/(b-a)));return t*t*(3-2*t)},K=12;
  const rises=(V,p)=>min(1,max(0,V[p+9]));
  return(M_,W_)=>{for(const k of['terrR','terrL']){const m=M_[k];if(!m?.grid)continue;const{rows:R,cols:C,flip}=m.grid,V=new Float32Array(W_,m.off,R*C*K),D=new Float32Array(R*C),any=new Uint8Array(R),sg=flip?-1:1,dir=[],steep=new Float32Array(C),rub=new Float32Array(R*C);
    for(let r=0;r<R;r++){const o=r*C*K,h=path.at(V[o+6]).h,ax=cos(h)*sg,ay=-sin(h)*sg,z0=V[o+2];dir.push(ax,ay);steep.fill(0);
      for(let i=3;i<C-2;i++){const p=o+i*K,d=abs(V[p+7])-4.1,rise=V[p+9];if(d<.7||d>26||rise<.2||1-V[p+5]<c.from[0]-.03-c.out)continue;const s=sst(c.from[0]-.03,c.from[1]+.03,1-V[p+5]+out(c,V[p],V[p+1]))*min(1,rise);if(s<=0)continue;steep[i]=s;
        const p0=p-2*K,p1=p+2*K,gap=hypot(V[p+K]-V[p-K],V[p+K+1]-V[p-K+1],V[p+K+2]-V[p-K+2])/2,w=s*sst(1.7,.9,gap)*sst(.7,1.3,d);if(w<=0)continue;
        const x=V[p],y=V[p+1],z=V[p+2],dz=V[p1+2]-V[p0+2],du=(V[p1]-V[p0])*ax+(V[p1+1]-V[p0+1])*ay,q=layer(c,x,y,z),B=bed(q,c.T,11),t=B[0]/B[1],k=dz>.05?min(1.1,max(0,du/dz)):1.1;
        let u=B[2]>c.mild?k*(t-.5)*B[1]*.9+(hi(B[3],41)-.5)*c.step:-c.step*(.5+.6*sin(PI*t));
        const b=bed(q+.30*(iv((x+y)*.55,q*.6+3)-.5),c.t,29);u+=(b[2]-.5)*.12+(iv((x+y)*.55,z*.9)-.5)*c.step*.7+(iv((x-y)*1.3,z*1.7+4)-.5)*.16;
        u=max(-.5,min(.6,u));if(u>0)u*=sst(1.7,2.6,z-z0);D[r*C+i]=u*w;any[r]=1}
      // the foot of it: the first steep place with a wall of a metre and more above. what has fallen lies before it, thicker here and there
      for(let i=4;i<C-6;i++){if(steep[i]<.6)continue;let e=i;while(e<C-3&&steep[e+1]>.3)e++;if(V[o+e*K+2]-V[o+i*K+2]<1.1){i=e;continue}const uf=abs(V[o+i*K+7]);for(let j=3;j<=i+1;j++){const p=o+j*K,a=abs(V[p+7]);if(a<5||a<uf-1.5)continue;const n=iv(V[p]/2.7,V[p+1]/2.7+31)*.65+iv(V[p]*1.4,V[p+1]*1.4)*.35,k=sst(uf-1.5,uf-.5,a)*sst(.30,.60,n)*(rises(V,p));if(k>0)rub[r*C+j]=k}break}}
    for(let r=0;r<R;r++)if(any[r])for(let i=3;i<C-2;i++){const u=D[r*C+i];if(!u)continue;const p=(r*C+i)*K;V[p]-=dir[r*2]*u;V[p+1]-=dir[r*2+1]*u}
    for(let n=0;n<R*C;n++){const k=rub[n];if(!k)continue;const p=n*K,l=1+k;V[p+2]+=k*(.04+.20*iv(V[p]*2.1,V[p+1]*2.1+5));V[p+3]*=l;V[p+4]*=l;V[p+5]*=l}
    for(let r=0;r<R;r++){const a=max(0,r-1),b=min(R-1,r+1);if(!any[r]&&!any[a]&&!any[b])continue;for(let i=3;i<C-2;i++){const n=r*C+i;if(rub[n]||!D[n]&&!D[n-1]&&!D[n+1]&&!D[a*C+i]&&!D[b*C+i])continue;
      const p=n*K,A=(a*C+i)*K,B=(b*C+i)*K,x1=V[B]-V[A],y1=V[B+1]-V[A+1],z1=V[B+2]-V[A+2],x2=V[p+K]-V[p-K],y2=V[p+K+1]-V[p-K+1],z2=V[p+K+2]-V[p-K+2];let nx=(y2*z1-z2*y1)*sg,ny=(z2*x1-x2*z1)*sg,nz=(x2*y1-y2*x1)*sg;
      // what lies farther back than its neighbours above and below sees less of the sky
      const ao=min(1,max(.5,1+.95*(D[n]-(D[n-1]+D[n+1]+D[n-2]+D[n+2])/4))),l=ao/(hypot(nx,ny,nz)||1);V[p+3]=nx*l;V[p+4]=ny*l;V[p+5]=nz*l}}}}};
