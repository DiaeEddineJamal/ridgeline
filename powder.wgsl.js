// The shaders of powder.js. put behind COMMON+FX (shaders.js), whose lz-depth, env, shadowW, shadowR, carS, vn2, h21 and near_ they use. after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: thickness, light and shade of the mist from its spray.ts, flakes and veils from flurry.ts
// one more group, 2: a small buffer, written once a picture
//   now: clock (the one births are written in), seconds the shutter is open, lim (powder.js, cover), dice for the flakes' box   wind: the air's speed, w how wide the shade spreads   him: middle of the player and how wide round him the mist thins out (0: off)   vel: the camera's speed
//   cut: the curl at the edge of up to four riders: front end and press | back end and depth of the snow | which way the snow goes and his dice
export const POWDER=/*wgsl*/`
struct PW{now:vec4f,wind:vec4f,him:vec4f,vel:vec4f,cut:array<vec4f,12>};
@group(2) @binding(0) var<uniform> W_:PW;
const SUNP=.077;const SUNQ=.205;
fn quad(i:u32)->vec2f{return vec2f(f32((0x32u>>i)&1u),f32((0x2cu>>i)&1u))*2.-1.;}
// the way of a speck (at in powder.js): slowed toward the wind, for mist the drag eases in over the first third of a second
fn eas(t:f32)->f32{let e=.35;return select(t-e*.5,t*t*t/(e*e)*(1.-t/e*.5),t<e);}
fn way(p:vec3f,v:vec3f,k:f32,soft:bool,t:f32)->vec3f{let e=select(t,eas(t),soft);let q=(1.-exp(-k*e))/k;let u=vec3f(W_.wind.xy*select(.6,1.,soft),select(-9.81/k,-.35,soft));return p+v*(t-e)+u*e+(v-u)*q;}
fn wide(r:f32,kind:f32,t:f32)->f32{return select(select(r,r+.16*t+.13*(1.-exp(-t/.4)),kind>.5),r*(1.+.55*t),kind>1.5);}
fn floor_(g:vec4f,p0:vec3f,p:vec2f)->f32{return g.x+g.y*(p.x-p0.x)+g.z*(p.y-p0.y)+.012;}
// how much sunlight a cloud of crystals sends on at an angle: most of it straight on, so that it glows with the sun behind it
fn on_(mu:f32)->f32{return .42/pow(1.36-1.2*mu,1.5);}
fn open_(P:vec3f,j:f32)->f32{return shadowW(P,vec3f(0.,0.,1.),j,2,1.)*mix(.3,1.,shadowR(P,vec3f(0.,0.,1.),vec2f(j*64.,j*640.)).x)*carS(P);}
fn behind_(p:vec4f)->f32{return .05/max(textureLoad(dep,vec2i(p.xy),0),1e-6)-.05/max(p.z,1e-6);}   // metres between this dot and whatever stands behind it. where the target has another size than dep: scale p.xy as fsP does
struct PMO{@builtin(position) p:vec4f,@location(0) q:vec2f,@location(1) @interpolate(flat) a:vec4f,@location(2) @interpolate(flat) sun:vec4f,@location(3) @interpolate(flat) sky:vec4f,@location(4) @interpolate(flat) s:vec4f};
// a: thickness, dice, kind, length over width | sun: its light, bulk | sky: light from all round, age | s: where the sun is across it, 0, radius
@vertex fn vsM_(@builtin(vertex_index) i:u32,@location(0) p:vec4f,@location(1) v:vec4f,@location(2) k:vec4f,@location(3) g:vec4f)->PMO{var o:PMO;let t=W_.now.x-p.w;o.p=vec4f(0.,0.,2.,1.);if(t<0.||t>k.y){return o;}
 let f=t/k.y;let r=wide(v.w,k.w,t);var P=way(p.xyz,v.xyz,g.w,true,t);let gz=floor_(g,p.xyz,P.xy);P.z=max(P.z,gz+.35*r);let q=quad(i);let D=P-F.cam.xyz;let z=dot(D,F.cF.xyz);if(z<.5){return o;}let V=-normalize(D);let mu=dot(-V,F.sun.xyz);near_(F.brd.x,.5);let up=env(vec3f(0.,0.,1.),0);let j=fract(k.z*7.);
 if(k.w>1.5){ // a veil: a long low strip of drifting crystals, along the wind
  let wd=normalize(vec3f(W_.wind.xy,1e-4));let X=wd*(1.28+2.5*f);let Y=vec3f(0.,0.,1.)*r*(.6+k.z);let W=P+vec3f(0.,0.,.4*r)+X*q.x+Y*q.y;o.p=F.vp*vec4f(W,1.);o.q=q;let loft=sin(PI*f);let A=k.x*loft*smoothstep(3.,14.,z)*(1.-smoothstep(51.,110.,z));
  o.a=vec4f(A,k.z,2.,1.);o.sun=vec4f(F.sunE.rgb*open_(P,j)*(.34*pow(max(mu,0.),5.)+.075),0.);o.sky=vec4f(up*.42,f);o.s=vec4f(0.,0.,0.,r);return o;}
 let P0=way(p.xyz,v.xyz,g.w,true,max(t-1./60.,0.));var m=(P-P0)*60.-W_.vel.xyz;m-=V*dot(m,V);let l=length(m);let X=select(normalize(F.cR.xyz),m/max(l,1e-4),l>1e-3);let Y=cross(V,X);let hl=r+min(l*W_.now.y*1.5,.32*z)*.5;let T=length(F.cU.xyz);
 let bulk=smoothstep(.004,.020,k.x);var tau=min(k.x/(r*r+.0036)*(1.-smoothstep(.35,1.,f))*smoothstep(0.,.05,t+.02)*smoothstep(1.,2.6,z)*(r/(r+1.27*(hl-r))),2.2);
 // what would fill the picture goes, and what hangs between the eye and the rider thins out: nobody loses sight of him
 let lim=sat((W_.now.z-r/z/T)/(W_.now.z*.45));tau*=lim*lim*(3.-2.*lim);if(W_.him.w>0.){let b=W_.him.xyz-F.cam.xyz;let L=length(b);let u=b/L;let al=dot(D,u);tau*=1.-.78*(1.-smoothstep(W_.him.w*.35,W_.him.w,length(D-u*al)))*(1.-smoothstep(L-.6,L+.1,al));}
 if(tau<.004){return o;}
 o.p=F.vp*vec4f(P+X*q.x*hl+Y*q.y*r,1.);o.q=q;let above=P.z-gz;let hi=mix(smoothstep(0.,.6,above),smoothstep(.3,1.,above+(k.z-.5)*.9),bulk);
 o.a=vec4f(tau,k.z,1.,hl/r);o.sun=vec4f(F.sunE.rgb*open_(vec3f(P.xy,gz+.1),j)*puffS(P)*(on_(mu)*SUNP+SUNQ)*mix(mix(.72,.50,bulk),mix(1.,1.4,bulk),hi),bulk);o.sky=vec4f(up*mix(1.02,1.08,hi)+F.sunE.rgb*vec3f(.034,.040,.050),f);o.s=vec4f(dot(F.sun.xyz,X),dot(F.sun.xyz,Y),0.,r);return o;}
// threads drawn out along the way it flies. long: how much longer than wide the puff is
fn wisp(q:vec2f,long:f32,s:f32,fine:bool)->f32{let r2=dot(q,q);let u=vec2f(q.x*long,q.y);let a=vn2(vec2f(u.x*1.15+s*61.,u.y*2.3+s*17.));var b=.5;if(fine){b=vn2(vec2f(u.x*3.1+s*23.,u.y*5.2+s*83.));}return smoothstep(.10,1.,a*.62+b*.46+(1.-r2)*.34-.2)*smoothstep(1.,0.,r2);}
@fragment fn fsM_(o:PMO)->@location(0) vec4f{let r2=dot(o.q,o.q);if(r2>=1.){discard;}
 if(o.a.z>1.5){let w=vn2(vec2f(o.q.x*2.2+o.a.y*40.-o.sky.w*1.4,o.q.y*1.7+o.a.y*91.));let th=vn2(vec2f(o.q.x*2.6+o.a.y*17.+w*.9,o.q.y*7.+o.a.y*31.));let a=o.a.x*smoothstep(1.,0.,r2)*smoothstep(r2*.3+.36,r2*.3+.86,w*.38+th*.62)*smoothstep(0.,.9,behind_(o.p));return vec4f((o.sun.rgb+o.sky.rgb)*a,a);}
 let th=wisp(o.q,o.a.w,o.a.y,true);let to=wisp(o.q+o.s.xy*.42,o.a.w,o.a.y,false);
 // the side toward the sun is bright, behind much snow it is darker
 let li=exp(-1.1*to*min(o.a.x,2.))*.65+.4+(th-to)*.35;let a=(1.-exp(-1.6*th*o.a.x))*smoothstep(0.,1.,behind_(o.p)/(.10+o.s.w)+.05);return vec4f((o.sun.rgb*li+o.sky.rgb)*a,a);}
// grains: never less than seven tenths of a dot wide, and as much fainter as they would be smaller. drawn after the picture has been steadied, like the motes, or they leave trails
struct PGO{@builtin(position) p:vec4f,@location(0) q:vec2f,@location(1) @interpolate(flat) l:vec4f};
@vertex fn vsG_(@builtin(vertex_index) i:u32,@location(0) p:vec4f,@location(1) v:vec4f,@location(2) k:vec4f,@location(3) g:vec4f)->PGO{var o:PGO;let t=W_.now.x-p.w;o.p=vec4f(0.,0.,2.,1.);if(t<0.||t>k.y){return o;}let P=way(p.xyz,v.xyz,g.w,false,t);if(P.z<floor_(g,p.xyz,P.xy)){return o;}
 let D=P-F.cam.xyz;let z=dot(D,F.cF.xyz);if(z<.3){return o;}let V=-normalize(D);let P0=way(p.xyz,v.xyz,g.w,false,max(t-1./60.,0.));var m=(P-P0)*60.-W_.vel.xyz;m-=V*dot(m,V);let l=length(m);let X=select(normalize(F.cR.xyz),m/max(l,1e-4),l>1e-3);let Y=cross(V,X);
 let px=2.*length(F.cU.xyz)*F.res.w*z;let r=max(v.w,px*.7);let s2=fract(k.z*13.3);let hl=r+min(l*W_.now.y,.32*z)*(.14+.38*fract(k.z*91.7));let q=quad(i);o.p=F.vp*vec4f(P+X*q.x*hl+Y*q.y*r,1.);o.q=q;let c=v.w/r;let mu=dot(-V,F.sun.xyz);near_(F.brd.x,.5);
 // most of them are dull, a few flash as a flat side turns to the eye
 let li=.5+.8*k.z+5.*pow(k.z,24.);o.l=vec4f(F.sunE.rgb*open_(P,fract(k.z*7.))*(on_(mu)*SUNP+SUNQ)*li+env(vec3f(0.,0.,1.),0)*.55,c*c*pow(r/(r+1.27*(hl-r)),.75)*(.15+.85*s2*s2)*smoothstep(0.,.12,1.-t/k.y)*smoothstep(.3,1.,z)*k.x*1.25);return o;}
@fragment fn fsG_(o:PGO)->@location(0) vec4f{let a=smoothstep(1.,.15,dot(o.q,o.q))*min(o.l.w,1.);return vec4f(o.l.rgb*a,a);}
// the shade the mist throws on the snow: every eighth puff (stride 512) laid flat along the light. multiplied into the picture
struct PDO{@builtin(position) p:vec4f,@location(0) q:vec2f,@location(1) @interpolate(flat) d:f32};
@vertex fn vsD_(@builtin(vertex_index) i:u32,@location(0) p:vec4f,@location(1) v:vec4f,@location(2) k:vec4f,@location(3) g:vec4f)->PDO{var o:PDO;let t=W_.now.x-p.w;o.p=vec4f(0.,0.,2.,1.);if(t<0.||t>k.y||k.w>1.5||F.sun.z<.09){return o;}let r=wide(v.w,1.,t);let P=way(p.xyz,v.xyz,g.w,true,t);let up=max(P.z-floor_(g,p.xyz,P.xy),0.);
 let at=P.xy-F.sun.xy/max(F.sun.z,.12)*up;let w=min(r+.2*up+.14,.7);let A=normalize(F.sun.xy+1e-5);let q=quad(i);let c=at+A*q.x*w*min(1./max(F.sun.z,.12),2.5)+vec2f(-A.y,A.x)*q.y*w;let G=vec3f(c,floor_(g,p.xyz,c)+.01);
 o.d=8.*min(k.x/(r*r+.0036),2.2)*(1.-smoothstep(.35,1.,t/k.y))*(r/w)*(r/w)*.5*W_.wind.w*open_(vec3f(at,G.z+.05),fract(k.z*7.))*smoothstep(1.,2.,distance(G,F.cam.xyz));o.p=F.vp*vec4f(G,1.);o.q=q;return o;}
@fragment fn fsD_(o:PDO)->@location(0) vec4f{let on=smoothstep(.40,.12,abs(behind_(o.p)));let a=(1.-exp(-1.7*o.d/8.*sat(1.-dot(o.q,o.q))))*on;return vec4f(mix(vec3f(1.),vec3f(.44,.52,.66),a),1.);}
// THE CURL: the wall of snow that stands up along the edge while it bites. small puffs in a fixed order from the back end to the front (sixteen) and outward (up to three rows), no memory: they shimmer by the clock. drawn without a buffer, 48 for every rider
struct PCO{@builtin(position) p:vec4f,@location(0) q:vec2f,@location(1) uv:vec2f,@location(2) @interpolate(flat) l:vec4f,@location(3) @interpolate(flat) s:vec2f};
@vertex fn vsC_(@builtin(vertex_index) i:u32,@builtin(instance_index) n:u32)->PCO{var o:PCO;o.p=vec4f(0.,0.,2.,1.);let w=n/48u;let A=W_.cut[w*3u];let B=W_.cut[w*3u+1u];let C=W_.cut[w*3u+2u];if(A.w<.05){return o;}let sd=h21(vec2f(f32(n),3.7));let u=(f32(n%16u)+sd*.7)/16.;let v=(f32((n/16u)%3u)+.52)/3.;let run=smoothstep(0.,.3,u)*smoothstep(1.,.72,u);
 let ph=u*16.+W_.now.x*13.+C.w*2.7;let curl=1.+.15*sin(ph+v*2.5)+.08*sin(ph*2.32);let fan=(smoothstep(1.,.47,u)*.75+.25)*curl*v;let P=mix(B.xyz,A.xyz,u)+C.xyz*(A.w*.9*fan+.056)-normalize(A.xyz-B.xyz)*v*fan*.36+vec3f(0.,0.,.024+A.w*(.66+.62*B.w)*fan*(1.93-1.2*v));
 let r=A.w*(fan+.28)*(.25+.09*sd)+.09;let D=P-F.cam.xyz;let V=-normalize(D);let X=normalize(cross(V,vec3f(0.,0.,1.)));let Y=cross(X,V);let q=quad(i);o.p=F.vp*vec4f(P+(X*q.x+Y*q.y)*r,1.);o.q=q;o.uv=vec2f(u*8.+W_.now.x*6.,v*4.4+C.w*6.-W_.now.x*4.8);near_(F.brd.x,.5);let mu=dot(-V,F.sun.xyz);let rim=v*.85+dot(C.xy,F.sun.xy)*.25+.29;
 o.l=vec4f(env(vec3f(0.,0.,1.),0)*(.45+.17*v)+F.sunE.rgb*open_(P,sd)*(.14+.28*pow(max(mu,0.),6.))*rim,run*A.w*smoothstep(.04,.25,A.w)*smoothstep(.4,1.4,length(D)));o.s=vec2f(sd,r);return o;}
@fragment fn fsC_(o:PCO)->@location(0) vec4f{let q=o.uv+o.q*vec2f(1.3,2.4);let f=vn2(q);let g=vn2(q*2.6+f+o.s.x*9.);let a=smoothstep(.18,.90,f*.6+g*.55)*o.l.w*smoothstep(1.,0.,dot(o.q,o.q))*smoothstep(0.,o.s.y,behind_(o.p))*.30;return vec4f(o.l.rgb*(.85+.3*g)*a,a);}
// FLAKES: a box of 30 m that goes with the camera, no buffer. four of five sink slowly and are hardly seen, one of five is a flat crystal that nearly hangs and flashes when it lies right between the eye and the sun. now.w: how much falls, 0 clear air to 1 snowfall
@vertex fn vsF_(@builtin(vertex_index) i:u32,@builtin(instance_index) n:u32)->PGO{var o:PGO;o.p=vec4f(0.,0.,2.,1.);let a=f32(n);let h=fract(sin(vec4f(a*12.9898,a*78.233,a*37.719,a*93.989))*43758.5453);let ice=h.w>.82;let t=W_.now.x;let ms=fract(h.x*57.3+h.y*31.7);
 let dr=vec3f(W_.wind.xy*select(1.,.25,ice),select(-.85,-.12,ice))*(.55+.9*ms);let rt=vec3f(h.y+.6,h.z+.5,.8);let ph=rt*t+h.xzy*vec3f(40.,50.,30.);let sw=sin(ph)*vec3f(.4,.4,.16);let P=(fract((h.xyz*30.+dr*t+sw-F.cam.xyz)/30.)-.5)*30.+F.cam.xyz;let D=P-F.cam.xyz;let z=dot(D,F.cF.xyz);if(z<.35){return o;}let d=length(D);let V=-D/d;let mu=dot(-V,F.sun.xyz);
 var m=dr+cos(ph)*rt*vec3f(.4,.4,.16)-W_.vel.xyz;m-=V*dot(m,V);let l=length(m);let X=select(normalize(F.cR.xyz),m/max(l,1e-4),l>1e-3);let Y=cross(V,X);let px=2.*length(F.cU.xyz)*F.res.w*z;let r0=.0007+.0066*pow(ms,5.);var r=max(r0,px*(.72+.5*h.y));let hl=r+min(l*W_.now.y,.24*z)*.5;var c=min(r0*r0/(r*r)*r/(r+.64*(hl-r))*9.,.42)*(.06+.9*h.y*h.y*h.y);
 let fl=pow(max(sin(t*(5.+9.*h.y)+h.z*120.+dot(P,vec3f(3.1,1.7,2.3))),0.),36.)*pow(max(mu,0.),9.);if(ice){c=fl*smoothstep(13.,3.,d);r=px*(2.+1.3*fl);}else if(fract(h.x*91.)>mix(.12,1.,W_.now.w)){return o;}
 c*=smoothstep(15.,9.6,d)*smoothstep(.35,1.,z);if(c<.003){return o;}let q=quad(i);o.p=F.vp*vec4f(P+X*q.x*max(hl,r)+Y*q.y*r,1.);o.q=q;near_(F.brd.x,.5);let S=F.sunE.rgb*open_(P,h.x);o.l=vec4f(select(S*(.10+1.1*pow(max(mu,0.),10.)),S*.6,ice)+env(vec3f(0.,0.,1.),0)*.48,c);return o;}
`;
