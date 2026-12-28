// Old ice on the snow course: the blocks of the icefall, what hangs in the gorge, and the frozen lake at the end. A corner of the land says it with a.z = 5.6 (build/peak/ice.mjs, land.mjs): a = [height over its foot or metre of the course, how high the block is or metres across, 5.6, -90 a block, -50 the lake]
// How it is lit: light goes in and comes out again some decimetres on, and what has gone far through ice is blue: so thin rims and cracks glow and thick bodies are deep blue. bands of clear and of white ice run through it, each summer one
const once=(s,a,b)=>{const n=s.split(a).length-1;if(n!==1)throw new Error('iced: '+n+' times in the shaders: '+a.slice(0,80));return s.replace(a,()=>b)};
export const ICE=/*wgsl*/`
fn oldIce(o:VO,P:vec3f,G:vec3f,V:vec3f,d:f32,px:f32,X:vec2f,Y:vec2f)->Snow{var q:Snow;let L=F.sun.xyz;let lake=o.a.w>-70.;
 if(lake){// a hand of snow lies over half of it, blown into long tongues; between them black clear ice with white cracks through it
  let a=nz_(P.xy,61.,.21,X,Y).rgb;let b=nz_(vec2f(P.x*.8+P.y*.45,(P.y*.8-P.x*.45)*.33),23.,.47,X,Y).rg;let c=nz_(P.xy,4.7,.13,X,Y).rgb;let pg=max(length(X),length(Y));let fine_=smoothstep(.45,.09,pg);let wl=.055+.10*smoothstep(.25,2.5,pg);let big=nz_(P.xy,410.,.33,X,Y).r-.5;let lie=smoothstep(.625-wl,.625+wl,a.r*.52+b.r*.38+mix(.5,c.g,fine_)*.12+big*.42);
  let w1=abs(a.g-.5+(c.r-.5)*.10);let w2=abs(b.g-.5+(c.b-.5)*.16);let cr=max(smoothstep(.016+px*.02,.0,w1),.7*smoothstep(.014+px*.03,.0,w2))*smoothstep(1.1,.15,px);let bub=smoothstep(.66,.80,c.b)*.35*fine_;
  let deep=mix(vec3f(.008,.024,.032),vec3f(.034,.085,.108),a.b*.7+bub);q.alb=mix(mix(deep,vec3f(.62,.74,.80),cr*.62+bub*.3),vec3f(.80,.83,.87),lie);
  let r=vec3f((c.rg-.5)*.020*(1.-lie)+(b.rg-.5)*.10*lie,0.);q.n=normalize(G+r);q.soft=normalize(G+r*.5);q.rough=mix(mix(.07+.13*smoothstep(.015,.25,px),.34,cr),.80,lie);q.open=1.;q.sun=1.;q.glint=vec3f(0.);return q;}
 let h=o.a.x;let k=nz_(P.xy+P.z*vec2f(.7,.4),5.3,.11,X,Y).rgb;let k2=nz_(vec2f(P.x+P.y,P.z*1.7),2.1,.37,X,Y).rgb;
 // summers: thin dirty lines, and between them ice with more air in it or less
 let lay=(P.z+2.6*k.r+.34*P.x-.22*P.y)*.62;let year=fract(lay);let thin=smoothstep(.06,.0,abs(year-.5))*.22*smoothstep(.40,.60,k.b);let air_=smoothstep(.25,.75,k.g*.6+.4*fract(floor(lay)*.618));
 let thick=clamp(o.a.y*.16,.35,1.);let edge=1.-sat(dot(G,V));let through=sat(.5-.5*dot(G,L));
 let blue=mix(vec3f(.30,.62,.78),vec3f(.055,.27,.47),thick*(1.-.55*air_));var alb=mix(blue,vec3f(.66,.80,.86),air_*.52);alb=mix(alb,vec3f(.80,.84,.88),smoothstep(.46,.66,G.z+.30*(k2.r-.5)+.14*(k.b-.5)));alb*=1.-thin*.35;
 // deep in the cracks at its foot it is bluest, and there it glows, for light reaches it from all sides through the ice
 let foot=smoothstep(2.6,.2,h);alb=mix(alb,vec3f(.09,.42,.66),foot*.55);
 q.alb=alb;let bump=vec3f((k2.rg-.5)*.42+(k.rg-.5)*.34,(k2.b-.5)*.36)*smoothstep(.5,.05,px);q.n=normalize(G+bump);q.soft=normalize(mix(G+bump*.4,L,.30+.25*through));q.rough=mix(.24,.55,air_);q.open=mix(1.,.72,foot)+.30*through;q.sun=1.;q.glint=vec3f(.02,.07,.10)*(through*(.55+.45*edge)*1.5);return q;}
`;
// puts it into the text that rocky() has made
export const iced=(l,s)=>{if(l!=='world')return s;s=once(s,'fn landAt(o:VO,',ICE+'fn landAt(o:VO,');
  // the clear ice of the lake mirrors what stands round it (mirror.js), and not the sky alone
  s=once(s,'let sp=envR(reflect(-V,q.n),q.rough)*envB(','var sp_=envR(reflect(-V,q.n),q.rough);if(F.mirK.x>.003&&q.rough<.7&&abs(P.z-F.mirN.w)<.6){let R=reflect(-V,q.n);let g=glassy(P,normalize(vec3f(R.xy,max(R.z,.003))),q.rough*q.rough*1.3);sp_=mix(sp_,g.rgb,g.w*F.mirK.x);}let sp=sp_*envB(');return once(s,'->Snow{var r=rockAt(P,G,V,o.a.z,d,px,j,X,Y);var q:Snow;','->Snow{if(abs(o.a.z-5.6)<.05){return oldIce(o,P,G,V,d,px,X.xy,Y.xy);}var r=rockAt(P,G,V,o.a.z,d,px,j,X,Y);var q:Snow;')};
