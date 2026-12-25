// What grows and what lies beside the five real roads: leaves the sun shines through, crowns with depth, sheets that are dark and blue green, earth in the colours it has in Morocco, banks with beds and stones and a damp foot, an edge between asphalt and earth, and a sea that glitters without burning out.
//   nature(label, text, numbers) => text        changes the shaders of a road. a step of finish.js (?finish=light,film shows the road without it), after all others and before timed(), whose marks stay where they are
//   NATURE[road]                                the numbers of a road, FINE[level] how much of it a level gets
// leaf, olive: how strong the greens may be. sheet: how the boughs of tree layer 16 are tinted: cedars on Khenifra, palms in the two cities by the sea. rich: how much colour the earth seen from above keeps (above() in real.js). earth: the most colour near ground may have, bank: the same for steep earth, straw: for dry grass. beds, stones: how plain they are. bed: colours of the soft and the hard beds against the bank's own. grit: gravel along the asphalt. litter: dry leaves in the ditch
const f=(v,n=3)=>Number(v).toFixed(n),v3=a=>`vec3f(${a.map(x=>f(x)).join()})`;
const DRY={through:1.6,olive:.55,sheet:null,rich:null,earth:.46,bank:.48,straw:.50,beds:1,stones:1,bed:[[.66,.62,.60],[1.30,1.27,1.20]],pale:[1.14,1.,.80],stone:[.205,.190,.168],grit:[.225,.206,.176],litter:[.120,.084,.052],leaf:[1.12,1.10,.90]};
export const NATURE={
 khenifra:{...DRY,sheet:[.60,.77,.78],olive:.45,earth:.50,bank:.54,straw:.43,pale:[1.20,1.,.72],stone:[.225,.215,.200],litter:[.135,.078,.045],leaf:null},
 agadir:{...DRY,sheet:[.88,.74,.80],rich:1.05,earth:.44,bank:.46},
 taghazout:{...DRY,sheet:[.88,.74,.80],rich:1.0,earth:.42,bank:.44},
 coast:{...DRY,earth:.50,bank:.50,beds:.6,stones:.8,leaf:null},
 canyon:{...DRY,earth:.52,bank:.55,beds:.5,stones:.6,leaf:null}};
// 0: only what costs nothing (colours, light through leaves). 1: with the edge, the beds and the larger stones. 2: with the small stones as well
export const FINE={lean:0,low:0,medium:1,high:2,ultra:2};
const HELP=/*wgsl*/`
fn naHue(c:vec3f,s:f32)->vec3f{let hi=max(c.r,max(c.g,c.b));let lo=min(c.r,min(c.g,c.b));return mix(vec3f(lum3(c)),c,min(1.,s*max(hi,1e-4)/max(hi-lo,1e-5)));}
// no leaf by a dry road is as green as a lawn: what is over its red goes back toward olive
fn naGreen(c:vec3f)->vec3f{let x=max(c.g-max(c.r,c.b)*1.04,0.);return c+vec3f(.20,-1.,.16)*x*OLIVE;}
// where in a crown a leaf hangs: air() cuts the gaps between the boughs out of the same waves, and beside a gap one looks into the shade of the bough behind
fn naBough(P:vec3f,n:vec3f)->f32{let v=sin(P.x*2.1+1.6*sin(P.y*1.7+P.z*.6))*sin(P.z*2.3+1.4*sin(P.x*1.3+P.y*1.1));return mix(1.14,.58,smoothstep(-.45,.36,v))*mix(.56,1.08,smoothstep(-.60,.50,n.z));}
fn naSheet(z:f32)->vec3f{return select(vec3f(1.),SHEET,abs(z-16.)<.3||abs(z-46.)<.3);}
`,GROUND=/*wgsl*/`
fn naBed(x:f32,h:f32,e:f32)->f32{return vn2(vec2f(x*.050+7.,h*1.35))*.60+mix(.5,vn2(vec2f(x*.17,h*3.9)+3.),e)*.40;}
// one stone to a square, or none. xy: how its face leans, z: how much of it is here, w: its shade on the ground. l: where the light comes from
fn naStone(q:vec2f,l:vec2f,keep:f32)->vec4f{let c=floor(q);let h=h21(c+17.);if(h<keep){return vec4f(0.);}let p=q-c;let r=.11+.17*fract(h*7.3);let m=vec2f(.33)+.34*vec2f(h21(c+3.),h21(c+8.));let e=(p-m)*vec2f(.85,1.35)/r;let a=atan2(e.y,e.x);let k=length(e)*(1.+.07*sin(a*2.+h*40.)+.05*sin(a*3.+h*90.));let s=(p-m+l*r*.62)*vec2f(.9,1.3)/r;return vec4f(e*step(k,1.),(1.-smoothstep(.78,1.02,k))*smoothstep(-1.,-.25,e.y),(1.-smoothstep(.75,1.25,length(s)))*smoothstep(.9,1.,k));}
`;
export const nature=(label,s,n)=>{if(label!=='world'||!n)return s;const fine=FINE[n.level]??2;
  const swap=(a,b)=>{if(s.split(a).length!==2)throw new Error('nature: '+(s.split(a).length-1)+' times in the shaders: '+a.slice(0,90));s=s.replace(a,()=>b)},maybe=(a,b)=>{if(s.includes(a))s=s.split(a).join(b)};
  // ---------- 1. leaves
  swap('return a*mix(vec3f(1.),mix(vec3f(.80,.86,.98),vec3f(1.24,1.12,.92),k),lf);}','return naGreen(a*mix(vec3f(1.),mix(vec3f(.80,.86,.98),vec3f(1.24,1.12,.92),k),lf));}');
  if(n.leaf)s=s.replaceAll('mix(vec3f(1.),vec3f(1.32,1.27,.92),lf)',`mix(vec3f(1.),${v3(n.leaf)},lf)`);
  if(n.sheet){swap('let alb=leafy(t.rgb,uv,b,lf)*.92','let alb=leafy(t.rgb,uv,b,lf)*mix(vec3f(1.),naSheet(o.a.z),lf)*.92');swap('let alb=leafy(t.rgb,o.a.xy,b,lf)*.92','let alb=leafy(t.rgb,o.a.xy,b,lf)*mix(vec3f(1.),naSheet(o.a.z),lf)*.92')}
  // trees that have turned: rust and ochre, not flame (wild.js)
  maybe('mix(mix(vec3f(2.05,1.22,.22),vec3f(1.95,.84,.20),smoothstep(.0,.5,q)),vec3f(1.45,.62,.26),smoothstep(.5,.95,q))','mix(mix(vec3f(1.72,1.14,.40),vec3f(1.62,.86,.38),smoothstep(.0,.5,q)),vec3f(1.22,.64,.38),smoothstep(.5,.95,q))');
  // what the sun sends through them. where the crown's own shade map says dark, the light has still come through some leaves: so there is a part of it that asks only whether the tree itself stands in the sun
  swap('let Es=E*sh*self_;var c=(',`let C0_=normalize(o.n);let in_=mix(1.,naBough(o.w,C0_),1.-.55*wh)${n.sheet?'*select(1.,mix(.42,1.16,smoothstep(.40,.90,o.a.w))*mix(.62,1.14,smoothstep(-.35,.55,N.z)),abs(o.a.z-16.)<.3&&o.a.x<.2505)':''};let to_=sat(dot(-V,L));let Et_=E*mix(sh,o.sd.y,.45)*mix(self_,1.,.6);
 let Es=E*sh*self_*mix(1.,in_,.55);let thru_=tr*vec3f(1.22,.92,.82)*(mix(.34,1.10,thin)*pow(to_,3.)+mix(.12,.55,thin)*pow(to_,12.))/PI*Et_*(.35+.65*ao)*in_*mix(1.,.25,smoothstep(.15,1.,F.wx[3].y))*${f(n.through)};var c=thru_+(`);
  swap('+tr*mix(.20,1.25,thin)*pow(sat(dot(-V,L)),5.))/PI*Es*(.22+.78*ao)+am;',')/PI*Es*(.22+.78*ao)+am*in_;');
  // scrub in the shade right beside the road was lit three times as strongly as what stands behind it: that was made for the weaker sun
  swap('vec3f(3.30,2.95,1.95),dk)','vec3f(2.35,2.12,1.62),dk)');
  // the same far off. the shade there took all its light from the open sky and stood in the hills as navy blue: the sunny slopes across give some as well
  swap('let am=alb*mix(o.l.rgb,env(normalize(S+vec3f(0.,0.,.35)),0)*clamp(lum3(o.l.rgb)/up0(),.35,1.3),.5)*ao;','var li_=mix(o.l.rgb,env(normalize(S+vec3f(0.,0.,.35)),0)*clamp(lum3(o.l.rgb)/up0(),.35,1.3),.5);li_=mix(li_,lum3(li_)*vec3f(1.05,1.,.93),.72)*mix(1.6,1.,sat(sh));let am=alb*li_*ao;');
  // ---------- 2. grass that catches the light, and is no brighter gold than straw is
  swap('+tr*.40*pow(sat(dot(-V,L)),6.))/PI*E*sh*mix(.35,1.,ao)+am;','+tr*vec3f(1.10,1.,.72)*(.75*pow(sat(dot(-V,L)),3.)+.55*pow(sat(dot(-V,L)),14.))*smoothstep(.05,.7,o.a.x))/PI*E*sh*mix(.35,1.,ao)+am;');
  swap(' let N=normalize(mix(normalize(o.n),vec3f(0.,0.,1.),max(ff*.6,nf*.45)));',` alb=naGreen(naHue(alb,${f(n.straw)}));\n let N=normalize(mix(normalize(o.n),vec3f(0.,0.,1.),max(ff*.6,nf*.45)));`);
  // agaves, cushions of thorn, prickly pears: grey green with wax on them. they shone like lamps
  maybe('m.alb=vec3f(o.a.x,o.a.y,o.a.w)*(.8+.45*o.sd.x);m.rough=.82;m.tr=m.alb*vec3f(1.1,1.25,.5);','m.alb=naGreen(naGreen(vec3f(o.a.x,o.a.y,o.a.w)))*vec3f(.86,.86,1.02)*(.72+.45*o.sd.x);m.rough=.62;m.tr=m.alb*vec3f(.80,.86,.42);glow=mix(.25,1.,clamp(lum3(o.l.rgb)/up0(),0.,1.));');
  // the great fronds of a palm near by took the open sky's light even in the wood, and stood there green as glass
  maybe('m.tr=m.alb*vec3f(1.25,1.35,.45)*(1.-.7*dry);','m.alb=naGreen(m.alb)*vec3f(.86,.84,.98);m.tr=m.alb*vec3f(1.10,1.08,.45)*(1.-.7*dry);glow=mix(.25,1.,clamp(lum3(o.l.rgb)/up0(),0.,1.));');
  // ---------- 3. earth. shade beside a road is lit by the sunny half of it, but that light is not orange, and the earth it falls on is orange already
  if(n.rich)s=s.replace(/return max\(mix\(vec3f\(l\),c,[\d.]+\)/,`return max(mix(vec3f(l),c,${f(n.rich)})`);
  swap('mix(vec3f(1.40,1.01,.74),vec3f(1.16,1.,.84),gv)','mix(vec3f(1.17,1.02,.86),vec3f(1.08,1.,.90),gv)');swap('vec3f(2.60,1.94,1.38)','vec3f(2.26,1.98,1.66)');
  const near=`{let st_=smoothstep(.08,.28,1.-G.z);alb=naGreen(naHue(alb,mix(${f(n.earth)},${f(n.bank)},st_)));}`,mark=' let T=select(normalize(vec3f(-N.y,N.x,0.)+vec3f(1e-4)),normalize(vec3f(1.,0.,0.)-N*N.x),mapped);let B=cross(N,T);';
  const rise=/let rise=sat\(o\.a\.w\)/.test(s)?'rise':'step(0.,o.a.y)',street=s.includes('let strt=sat(-o.a.w)')?'(1.-strt)':'1.',wall=s.includes('let wall=o.a.w>1.5')?'*f32(!wall)':'';
  // the plain ground of Low and phones (LITE in real.js) leaves before all that: there the colour is calmed too, and a cut bank gets its beds from one look at a noise
  maybe('a_*=mix(1.,.80+.4*h_,.7);',`a_*=mix(1.,.80+.4*h_,.7);{let st_=smoothstep(.08,.28,1.-G.z);a_=naHue(a_,mix(${f(n.earth)},${f(n.bank)},st_));if(st_*rise>.02){a_*=mix(1.,(.52+.88*vn2(vec2f(ru.x*.06,P1.z*1.7+h_*.8)))*mix(.66,1.,smoothstep(1.1,2.8,d)),st_*rise);}}`);
  // the runnels that rain has cut stood all over a bank like strokes of a brush
  swap('alb*=mix(1.,.62+.55*r0,stp*.8);','alb*=mix(1.,.74+.36*r0,stp*.6);');swap('(r1-r0)*3.4*stp','(r1-r0)*1.5*stp');
  if(!fine)swap(mark,' '+near+'\n'+mark);else{s+=GROUND;
   swap(mark,` let wt_=1.-.40*F.wx[0].w; let fp_=max(length(gx),length(gy));let ri_=${rise}${wall};let up_=vec3f(-N.xy*N.z,1.-N.z*N.z)/max(length(N.xy),.05);let ac_=normalize(vec3f(-N.y,N.x,0.)+vec3f(1e-4));let sg_=select(-1.,1.,dot(px,ac_.xy)*gx.x+dot(py,ac_.xy)*gy.x>0.);let to_=normalize(vec2f(dot(L,ac_)*sg_,dot(L,up_))+vec2f(1e-4));
 // a cut bank: beds that lie nearly level and stand out or are worn back, each with its own colour, stones that stick in it and throw a shade, and at its foot, where the water stands and the rubble lies, a dark strip
 let cut_=ri_*smoothstep(.10,.26,1.-G.z);if(cut_>.01){let e_=smoothstep(.30,.06,fp_);let h_=P1.z+.62*vn2(vec2f(ru.x*.11,3.))+.22*vn2(vec2f(ru.x*.83,P1.z*.6));let b0_=naBed(ru.x,h_,e_);let b1_=naBed(ru.x,h_+.10,e_);let hard_=smoothstep(.40,.64,b0_);let k_=cut_*${f(n.beds)};let old_=smoothstep(.36,.66,vn2(vec2f(ru.x*.043,P1.z*.11)+21.));
  alb*=mix(vec3f(1.),mix(${v3(n.bed[0])},${v3(n.bed[1])},hard_)*mix(1.,.62,sat((b1_-b0_)*5.)),k_);alb=mix(alb,lum3(alb)*${v3(n.pale)},k_*(.25+.50*old_)*(.35+.65*hard_));bn-=up_*(b1_-b0_)*3.6*k_*e_;}
 ${near}
 {let sl_=smoothstep(.45,.12,fp_)*ri_*smoothstep(.05,.2,1.-G.z)*${f(n.stones)};let q_=vec2f(ru.x+.12*P1.z+.35*vn2(vec2f(P1.z*.9,2.)),P1.z*1.15-.08*ru.x)/1.25;if(sl_>.01){let a_=naStone(q_,to_,.52);let w_=mix(.78,1.35,h21(floor(q_)+5.));alb=mix(alb*(1.-.62*a_.w*sl_),mix(${v3(n.stone)}*wt_,alb,.38)*w_*(.72+.56*n2)*mix(.62,1.12,sat(a_.y*.5+.6)),a_.z*sl_*.90);bn+=(ac_*a_.x*sg_+up_*a_.y)*.8*a_.z*sl_;}
 ${fine>1?`let sm_=smoothstep(.11,.035,fp_)*ri_*max(smoothstep(.05,.2,1.-G.z),smoothstep(2.6,1.2,d))*${f(n.stones)};if(sm_>.01){let p_=vec2f(ru.x-.23*ru.y,ru.y+.23*ru.x)/.34;let a_=naStone(p_,to_,mix(.62,.25,smoothstep(2.8,1.2,d)));let w_=mix(.70,1.30,h21(floor(p_)+5.));alb=mix(alb*(1.-.55*a_.w*sm_),mix(${v3(n.stone)}*wt_,alb,.35)*w_*mix(.62,1.12,sat(a_.y*.5+.6)),a_.z*sm_*.88);bn+=(ac_*a_.x*sg_+up_*a_.y)*.9*a_.z*sm_;}`:''}}
 let foot_=ri_*smoothstep(3.0,1.25,d+(n2-.5)*.9)*smoothstep(.30,1.0,d)*${street};alb*=mix(vec3f(1.),vec3f(.58,.57,.58),foot_);
 // from the asphalt outward: crushed stone that the wheels threw there, then dry leaves and needles blown together in the ditch
 {let v_=vn2(vec2f(ru.x*.55,d*1.9)+13.)*.6+n1*.4;let gr_=smoothstep(.85,.10,d+(v_-.5)*1.1)*${street};let l_=clamp(lum3(alb)/.17,.45,1.9);alb=mix(alb,${v3(n.grit)}*wt_*l_,gr_*.85);
 let li_=smoothstep(.44,.60,v_)*smoothstep(.12,.50,d)*smoothstep(2.3,1.1,d)*${street};if(li_>.01){let q_=vec2f(ru.x*.8+d*.5,d-ru.x*.31)*17.;let t_=mix(.5,h21(floor(q_+.35*sin(q_.yx*1.7))),smoothstep(.06,.02,fp_));alb=mix(alb,mix(${v3(n.litter.map(x=>x*.62))},${v3(n.litter.map(x=>x*1.65))},t_*t_)*wt_*(.75+.5*n2),li_*.80);}}
`+mark);
   // the rim of the asphalt: it breaks off in an uneven line with a dark lip, and the first hand's breadth beyond it is stone, not sand
   swap(' o.a=a;return o;}',` if(ay>3.45){let w_=vn2(vec2f(q.x*1.3,sd*3.+9.))*.55+vn2(vec2f(q.x*5.1,sd*5.))*.45;let k_=ay-3.80-.30*(w_-.35);let e_=e.y+.02+.05*smoothstep(.2,1.,e.x);let li_=smoothstep(-.10-e_,-.02,k_)*(1.-smoothstep(.02,.09+e_,k_));let l_=lum3(a);a=mix(a,${v3(n.grit)}*clamp(l_/.20,.55,1.6),smoothstep(-.03,.10+e_,k_)*.80);a*=1.-.58*li_;o.p*=1.-li_;}\n o.a=a;return o;}`)}
  // ---------- 4. water. the sun is three times as strong as it was when the glitter was made: past the brightness of white foam in the sun it only grows slowly, and it keeps the sun's colour
  swap('+sunSpec(N,V,L,sqrt(sqrt(ms*2.)),vec3f(.02))*E*o.l.w*.9*sunny;','+naGlint(sunSpec(N,V,L,sqrt(sqrt(ms*2.)),vec3f(.02))*E*o.l.w*.9*sunny,E);');swap('+sunSpec(N,V,L,rf,vec3f(.02))*E*o.l.w*.9*sunny;','+naGlint(sunSpec(N,V,L,rf,vec3f(.02))*E*o.l.w*.9*sunny,E);');
  // Low and phones: a crown is only darker below, without the shade between its boughs
  const help=fine?HELP:HELP.replace(/fn naBough.*\n/,'fn naBough(P:vec3f,n:vec3f)->f32{return .92*mix(.56,1.08,smoothstep(-.60,.50,n.z));}\n');
  return s+help.replace('OLIVE',f(n.olive)).replace('SHEET',v3(n.sheet||[1,1,1]))+'fn naGlint(c:vec3f,E:vec3f)->vec3f{return c/(1.+lum3(c)/max(1.5*lum3(E),1e-5));}\n'};
