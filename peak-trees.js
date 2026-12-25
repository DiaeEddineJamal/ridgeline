// Spruces, stones and course furniture of the snow course under their snow: what the shaders of the still world have to know about them.   shaders:(l,s)=>housed(l,wooded(l,rocky(l,snowed(l,...))))
// a.z of a corner: 16 boughs on sheet ta_6, 16.2 crossed pictures, 27 bark, 46 a picture that turns to whoever looks, 19 a pad of snow on a bough [metres over it, metres along, 19, rim 0 to crest 1], 7.5 net, 7.7 snow on furniture, 7.9 cloth, 9 painted (build/peak/spruce.mjs, things.mjs, gates.mjs)
const once=(s,a,b)=>{const n=s.split(a).length-1;if(n!==1)throw new Error('wooded: '+n+' times in the shaders: '+a.slice(0,90));return s.replace(a,()=>b)};
export const helped=s=>s.includes('fn snowLit(')?s:once(s,'fn turn(i:IN,q:vec3f)',HELP+'fn turn(i:IN,q:vec3f)');
export const HELP=/*wgsl*/`
const SNOWY=vec3f(.80,.84,.90);
// how much snow a tree carries, from the number every tree has: some are half shaken out. the south side has lost some
fn load_(b:f32)->f32{return .42+.58*fract(b*5.31);}
// snow as a thing of its own, on boughs, roofs, rails and stones. N: the way it lies, thin: how thin its rim is (0 to 1), there the light comes through
fn snowLit(o:VO,N0:vec3f,ao:f32,thin:f32,sh:f32)->FO{let V=normalize(F.cam.xyz-o.w);let L=F.sun.xyz;let E=F.sunE.rgb;let d=distance(F.cam.xyz,o.w);let k=smoothstep(26.,3.,d);
 let g=vec3f(vn2(o.w.xy*21.+o.w.z*13.)-.5,vn2(o.w.yx*21.-o.w.z*17.+7.)-.5,0.)*.42*k+vec3f(vn2(o.w.xy*3.3+o.w.z*2.1)-.5,vn2(o.w.yx*3.1-o.w.z*2.7+3.)-.5,0.)*.38;let N=normalize(N0+g);let nl=dot(N,L);
 // light goes a little way round into snow: the shade begins soft, and blue lies in it
 let wrap=sat((nl+.22)/1.22);let dif=mix(wrap*wrap,sat(nl),.55);let am=SNOWY*mix(o.l.rgb,env(normalize(N+vec3f(0.,0.,.25)),0),.55)*ao;let back=SNOWY*vec3f(.72,.88,1.)*thin*.30*sat(-nl+.15);
 let c=(SNOWY*dif+back)/PI*E*sh+am;var fo:FO;fo.v=vel(o,1.,shr(am,c)*.8);fo.c=vec4f(fog(c,o.w),1.);return fo;}
`;
export const wooded=(l,s)=>{if(l!=='world')return s;const sw=(a,b)=>{s=once(s,a,b)};
  // ---------- trees
  // no two are equally broad (after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: there .8 to 2), and snow pads sink into their bough where less snow lies. make the balls round them (See.balls) 1.3 as wide
  sw('let k=max(q.z,0.);return turn(i,q+','if(v.a.z>9.9&&v.a.z<29.){let w=.84+.46*fract(i.i1.y*13.7);if(abs(v.a.z-19.)<.3){q.z-=v.a.x*i.i0.w*.80*(1.-load_(i.i1.y));}q=vec3f(q.xy*w,q.z);}let k=max(q.z,0.);return turn(i,q+');
  s=helped(s);
  // the picture that turns to whoever looks: from above it leans back and shows the tree from above. v.n.y: how much higher that picture is, v.n.z: how far to the right it lies on the sheet
  sw('P=i.i0.xyz+R*v.p.x*z+vec3f(0.,0.,v.p.z*z);N=normalize(R*v.n.x*.95+vec3f(0.,0.,v.n.y*1.25-.25)+e*.55);','let E_=F.cam.xyz-i.i0.xyz;let hi=E_.z/max(length(E_.xy),1.);let up_=step(.30+.14*fract(i.i1.y*37.),hi)*step(.01,abs(v.n.z));let U_=normalize(mix(vec3f(0.,0.,1.),cross(normalize(E_),R),smoothstep(.14,.46,hi)));P=i.i0.xyz+R*v.p.x*z+U_*z*mix(v.p.z,v.p.z*v.n.y-abs(v.p.x)*.5736,up_);a.x+=v.n.z*up_;N=normalize(R*v.n.x*.95+vec3f(0.,0.,v.a.w*1.25-.25)+e*.55);');
  sw(' if(v.a.z>39.5){let e=',' if(abs(v.a.z-7.9)<.05){'+
    // after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission
    // cloth: waves run from where it is held to its free end, it hangs when the wind drops, and is pushed by who rushes past (sway). u: how free
    'let u=v.a.x;let hang=step(.4,fract(v.a.w));let t=F.t.x;let own=i.i0.x*1.7+v.p.x*mix(0.,3.1,hang);let blow=.76+.29*sin(t*3.8+own);let ph=u*8.9+v.a.y*3.1+own-t*10.6-blow;let D_=turn(i,v.n);let am=u*blow*mix(.139,.10,hang);P+=D_*(sin(ph)+.27*sin(ph*2.21+t*4.5))*am*z;P+=vec3f(sway(i.i0.xy),0.)*u*mix(.25,.45,hang);P.z-=u*(1.-blow)*.16*z*(1.-hang);N=normalize(D_-turn(i,vec3f(1.,0.,0.))*cos(ph)*am*6.*(1.-hang)+vec3f(0.,0.,cos(ph)*am*2.));}\n if(v.a.z>39.5){let e=');
  // needles are no broad leaves: none are drawn right before the camera, and no whole sprays are left out
  sw('fn near1(gx:vec2f,gy:vec2f,mo:f32,j:f32)->bool{return ','fn near1(gx:vec2f,gy:vec2f,mo:f32,j:f32)->bool{return false&&');sw('fn air(P:vec3f)->bool{return ','fn air(P:vec3f)->bool{return false&&');
  // a pad: seen from below there is none, and its rim crumbles
  sw('if(inTheWay(o.w,o.p.xy)){discard;}if(o.a.z>19.5){return;}','if(inTheWay(o.w,o.p.xy)){discard;}if(o.a.z>19.5){return;}\n if(abs(o.a.z-19.)<.3){let c=vn2(o.w.xy*19.+o.w.z*23.)*.6+vn2(o.w.yx*47.-o.w.z*31.)*.4;if(dot(normalize(o.n),V)<-.25||o.a.w*1.5+(c-.5)*.8<.10+.55*(1.-load_(o.sd.x))){discard;}return;}');
  sw(' if(o.a.z>19.5){let ly=i32(o.a.z-19.5);let G2=',' if(abs(o.a.z-19.)<.3){let G_=normalize(o.n);let s_=shadowW(o.w,G_,noiseT(o.p.xy),4,o.sd.y)*shadowR(o.w,G_,o.p.xy).x;return snowLit(o,G_,.55+.45*o.a.w,1.-o.a.w,s_);}\n if(o.a.z>19.5){let ly=i32(o.a.z-19.5);let G2=');   // after the derivatives: wgsl wants those before anything leaves
  // on the sheet snow is painted in, far brighter than any needle: it takes no leaf colour and lets no green light through. a tree that carries less shows needles there
  const mask='let sw_=smoothstep(.24,.48,min(t.r,min(t.g,t.b)))*smoothstep(-.1,.35,load_(b)-.35*fract(b*91.7)+.35*vn2(o.w.xy*2.3+o.w.z*1.7));';
  sw('let lf=smoothstep(.84,.94,t.g/max(t.r,1e-4));let alb=leafy(t.rgb,uv,b,lf)*.92*own',mask+'let nd=mix(t.rgb,vec3f(.050,.064,.030),step(.20,min(t.r,min(t.g,t.b))));let lf=smoothstep(.84,.94,nd.g/max(nd.r,1e-4))*(1.-sw_);let alb=mix(nd*(.78+.44*fract(b*13.7))*mix(vec3f(.92,1.,1.08),vec3f(1.14,1.02,.86),fract(b*7.9)),SNOWY*(.86+.14*q.z),sw_)');
  sw('let lf=smoothstep(.84,.94,t.g/max(t.r,1e-4));let b=o.sd.x;let alb=leafy(t.rgb,o.a.xy,b,lf)*.92','let b=o.sd.x;'+mask+'let nd=mix(t.rgb,vec3f(.050,.064,.030),step(.20,min(t.r,min(t.g,t.b))));let lf=smoothstep(.84,.94,nd.g/max(nd.r,1e-4))*(1.-sw_);let alb=mix(nd*(.78+.44*fract(b*13.7)),SNOWY*.94,sw_)');
  // the shade map: pads throw none of their own (their bough does), and there is no sheet 9
  sw('if(o.uv.z<19.5&&a<.08+.84*ign(o.p.xy)){discard;}','if(abs(o.uv.z-19.)<.3||(o.uv.z<18.5&&a<.08+.84*ign(o.p.xy))){discard;}');
  // how much of a dot the threads of the net cover: after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission
  // ---------- furniture: 7.5 a net, 7.7 snow, 7.9 cloth. the net wants a draw without shade (or a shade pass that knows it), or it throws the shade of a wall
  sw('if(!ff){N=-N;}near_(select(F.brd.x,o.a.x*.05,o.a.z==2.),.5);','if(!ff){N=-N;}near_(select(F.brd.x,o.a.x*.05,o.a.z==2.),.5);\n let e=max(fwidth(o.a.xy*13.)*F.cF.w,vec2f(.001));\n'+
    ' if(abs(o.a.z-7.5)<.05){let g=o.a.xy*13.;let c=abs(fract(g)-.5);let w=.075+.03*(1.-abs(dot(N,V)));let ar=clamp((e+w)*.5-c,vec2f(0.),min(e,vec2f(w)))/e;let th=mix(ar,vec2f(w),smoothstep(vec2f(.4),vec2f(.95),e));let rope=smoothstep(.965,.975,o.a.w)+smoothstep(.02,.012,o.a.w);let cov=max(1.-(1.-th.x)*(1.-th.y),rope)*mix(.45,1.,smoothstep(40.,5.,distance(F.cam.xyz,o.w))+rope);if(cov<noiseT(o.p.xy)){discard;}}\n'+
    ' if(abs(o.a.z-7.7)<.05){return snowLit(o,N,.75+.25*sat(o.a.x*8.),sat(1.-o.a.x*9.),shadowW(o.w,N,noiseT(o.p.xy),6,1.)*shadowR(o.w,N,o.p.xy).x);}\n');
  sw(' else if(abs(o.a.z-9.)<.1){m.alb=vec3f(o.a.x,o.a.y,o.a.w);m.rough=.45;}',' else if(abs(o.a.z-9.)<.1){m.alb=vec3f(o.a.x,o.a.y,o.a.w);m.rough=.45;\n  // what stands in the weather is scratched, and rime sits on the side the wind comes from\n  let w=vn2(vec2f(o.w.x+o.w.y,o.w.z)*vec2f(9.,2.3));m.alb*=.80+.34*w;let ri=smoothstep(.55,.85,vn2(o.w.xy*4.+o.w.z*3.1)+.35*dot(N,vec3f(-.8,.55,.25)));m.alb=mix(m.alb,SNOWY,ri*.55);}\n'+
    ' else if(abs(o.a.z-7.5)<.05){m.alb=mix(vec3f(.62,.024,.008),vec3f(.88,.085,.012),step(.965,o.a.w));m.rough=.88;let pk=smoothstep(.42,.10,o.a.y)*smoothstep(.45,.75,vn2(o.a.xy*vec2f(1.3,2.1)+o.w.xy*.2));m.alb=mix(m.alb,SNOWY,pk*.8);}\n'+
    ' else if(abs(o.a.z-7.9)<.05){if(smoothstep(1.,2.5,distance(F.cam.xyz,o.w))<noiseT(o.p.xy)){discard;}let k=i32(floor(o.a.w+.01));let C=array<vec3f,4>(vec3f(.72,.035,.012),vec3f(.012,.070,.42),vec3f(.72,.68,.58),vec3f(.85,.16,.020));m.alb=C[clamp(k,0,3)]*(.80+.30*vn2(o.a.xy*vec2f(2.1,3.7)+o.w.xy*.1));m.alb*=1.-.30*smoothstep(.97,1.,max(o.a.x,abs(o.a.y*2.-1.)));m.rough=.85;m.tr=m.alb*.75;}');
  // ---------- our own stones: grey instead of desert brown, snow on what faces up and in the hollows. lay it after the last line that changes alb
  sw(' let nl=dot(N,L);let sh=shadowW(o.w,G,noiseT(o.p.xy),6,o.sd.y)*shadowR(o.w,G,o.p.xy).x;let nv=max(dot(N,V),.03);let rg=select(select(.82,.62,ly==5),.7,plant);',
    ' if(ly<4){let hl=lum3(tx);alb=mix(vec3f(hl),tx,.18)*vec3f(1.02,1.,.97)*1.20;let wide=vn2(o.w.xy*.9+o.w.z*.7)-.5;let fine=vn2(o.w.xy*6.1+o.w.z*4.)-.5;let lv=G.z*.86+N.z*.14+wide*.26+fine*.12-(hl-.20)*.5;let sn=smoothstep(.62,.72,lv);if(sn>.98){return snowLit(o,normalize(mix(N,G,.75)),1.,0.,shadowW(o.w,G,noiseT(o.p.xy),6,o.sd.y)*shadowR(o.w,G,o.p.xy).x);}let wet=smoothstep(.42,.62,lv)*(1.-sn);alb=mix(alb*(1.-.35*wet),SNOWY,sn);N=normalize(mix(N,G,sn*.7));}\n let nl=dot(N,L);let sh=shadowW(o.w,G,noiseT(o.p.xy),6,o.sd.y)*shadowR(o.w,G,o.p.xy).x;let nv=max(dot(N,V),.03);let rg=select(select(.82,.62,ly==5),.7,plant);');
  return s};
