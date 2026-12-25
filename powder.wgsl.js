// The shaders of powder.js. put behind COMMON+FX (shaders.js), whose lz-depth, env, shadowW, shadowR, carS, vn2, h21 and near_ they use. after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: thickness, light and shade of the mist from its spray.ts, flakes and veils from flurry.ts
// one more group, 2: a small buffer, written once a picture, the shade inside the cloud (puffshade.js) and the pictures of torn snow (tufts.js)
//   now: clock (the one births are written in), seconds the shutter is open, lim (powder.js, cover), dice for the flakes' box   wind: the air's speed, w how wide the shade spreads   him: middle of the player and how wide round him the mist thins out (0: off)   vel: the camera's speed
export const POWDER=/*wgsl*/`
struct PW{now:vec4f,wind:vec4f,him:vec4f,vel:vec4f};
@group(2) @binding(0) var<uniform> W_:PW;@group(2) @binding(2) var torn:texture_2d<f32>;
const SUNP=.077;const SUNQ=.205;
fn quad(i:u32)->vec2f{return vec2f(f32((0x32u>>i)&1u),f32((0x2cu>>i)&1u))*2.-1.;}
// the way of a speck (at in powder.js): slowed toward the wind, for mist the drag eases in over the first third of a second
fn eas(t:f32)->f32{let e=.35;return select(t-e*.5,t*t*t/(e*e)*(1.-t/e*.5),t<e);}
fn way(p:vec3f,v:vec3f,k:f32,soft:bool,t:f32)->vec3f{let e=select(t,eas(t),soft);let q=(1.-exp(-k*e))/k;let u=vec3f(W_.wind.xy*select(.6,1.,soft),select(-9.81/k,-.35,soft));return p+v*(t-e)+u*e+(v-u)*q;}
fn wide(r:f32,kind:f32,t:f32)->f32{if(kind>3.5){return r*(1.+1.7*(1.-exp(-t/.30)))+.10*t;}return select(select(r,r+.16*t+.13*(1.-exp(-t/.4)),kind>.5),r*(1.+.55*t),kind>1.5);}
fn floor_(g:vec4f,p0:vec3f,p:vec2f)->f32{return g.x+g.y*(p.x-p0.x)+g.z*(p.y-p0.y)+.012;}
// how much sunlight a cloud of crystals sends on at an angle: most of it straight on, so that it glows with the sun behind it
fn on_(mu:f32)->f32{return .42/pow(1.36-1.2*mu,1.5);}
fn open_(P:vec3f,j:f32)->f32{return shadowW(P,vec3f(0.,0.,1.),j,2,1.)*mix(.3,1.,shadowR(P,vec3f(0.,0.,1.),vec2f(j*64.,j*640.)).x)*carS(P);}
fn behind_(p:vec4f)->f32{return .05/max(textureLoad(dep,vec2i(p.xy*select(1.,F.cF.w,F.cF.w<.9803)),0),1e-6)-.05/max(p.z,1e-6);}   // metres between this dot and whatever stands behind it. the picture may be built up finer than its depth (main.js, UP): cF.w says by how much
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
 let lim=sat((W_.now.z-r/z/T)/(W_.now.z*.45));tau*=lim*lim*(3.-2.*lim);if(W_.him.w>0.){let b=W_.him.xyz-F.cam.xyz;let L=length(b);let u=b/L;let al=dot(D,u);tau*=1.-.85*(1.-smoothstep(W_.him.w*.35,W_.him.w,length(D-u*al)))*(1.-smoothstep(L-.6,L+.1,al));}
 if(tau<.004){return o;}
 o.p=F.vp*vec4f(P+X*q.x*hl+Y*q.y*r,1.);o.q=q;let above=P.z-gz;let hi=mix(smoothstep(0.,.6,above),smoothstep(.3,1.,above+(k.z-.5)*.9),bulk);
 o.a=vec4f(tau,k.z,1.,hl/r);o.sun=vec4f(F.sunE.rgb*open_(vec3f(P.xy,gz+.1),j)*puffS(P)*(on_(mu)*SUNP+SUNQ)*mix(mix(.72,.50,bulk),mix(1.,1.4,bulk),hi),bulk);o.sky=vec4f(up*mix(1.02,1.08,hi)+F.sunE.rgb*vec3f(.034,.040,.050),f);o.s=vec4f(dot(F.sun.xyz,X),dot(F.sun.xyz,Y),0.,r);return o;}
// the pictures of torn snow: which of the sixteen, and which way round. q: -1 to 1 across it
fn tile_(dice:f32)->vec4f{let n=floor(fract(dice*7.31)*16.);return vec4f(n%4.,floor(n/4.),select(-1.,1.,fract(dice*31.7)>.5),select(-1.,1.,fract(dice*57.1)>.5));}
fn uv_(t:vec4f,q:vec2f)->vec2f{return(t.xy+clamp(q*t.zw,vec2f(-.985),vec2f(.985))*.5+.5)*.25;}
// dust: two of them slide through one another, so that it curls and is never twice the same. thin, soft, and where the sun stands behind it, it glows
@fragment fn fsM_(o:PMO)->@location(0) vec4f{let r2=dot(o.q,o.q);let tl_=tile_(o.a.y);let tm_=tile_(o.a.y*3.7+.13);let turn=o.sky.w*.5;let c1=textureSample(torn,sL,uv_(tl_,o.q*(.86-.16*turn)));let c2=textureSample(torn,sL,uv_(tm_,vec2f(o.q.y,-o.q.x)*(.62+.2*turn)));if(r2>=1.){discard;}
 if(o.a.z>1.5){let w=vn2(vec2f(o.q.x*2.2+o.a.y*40.-o.sky.w*1.4,o.q.y*1.7+o.a.y*91.));let th=vn2(vec2f(o.q.x*2.6+o.a.y*17.+w*.9,o.q.y*7.+o.a.y*31.));let a=o.a.x*smoothstep(1.,0.,r2)*smoothstep(r2*.3+.36,r2*.3+.86,w*.38+th*.62)*smoothstep(0.,.9,behind_(o.p));return vec4f((o.sun.rgb+o.sky.rgb)*a,a);}
 let th=(c1.a*.62+c1.r*.30)*(.35+.9*c2.a+.35*c2.r)*smoothstep(1.,.25,r2);let n=(c1.gb*2.-1.)*tl_.zw;let li=.92+.55*dot(n,o.s.xy)-.35*th*min(o.a.x,1.);let a=(1.-exp(-1.5*th*o.a.x))*smoothstep(0.,1.,behind_(o.p)/(.10+o.s.w)+.05);return vec4f((o.sun.rgb*li+o.sky.rgb)*a,a);}
// TUFTS: the body of the spray, snow that still clings together. each is one picture of torn snow, solid at first. it is eaten away from its thin places as it flies apart, and so it ends in crumbs and not as a fog
//   a: how solid, how far eaten away, softness against the ground, light that comes through it | s: where the sun is: across it, up it, toward the eye | u: the same for straight up
struct PTO{@builtin(position) p:vec4f,@location(0) q:vec2f,@location(1) @interpolate(flat) a:vec4f,@location(2) @interpolate(flat) sun:vec3f,@location(3) @interpolate(flat) sky:vec3f,@location(4) @interpolate(flat) s:vec3f,@location(5) @interpolate(flat) u:vec3f,@location(6) @interpolate(flat) t:vec4f};
@vertex fn vsT_(@builtin(vertex_index) i:u32,@location(0) p:vec4f,@location(1) v:vec4f,@location(2) k:vec4f,@location(3) g:vec4f)->PTO{var o:PTO;let t=W_.now.x-p.w;o.p=vec4f(0.,0.,2.,1.);if(t<0.||t>k.y){return o;}
 let f=t/k.y;let r=wide(v.w,k.w,t);var P=way(p.xyz,v.xyz,g.w,false,t);let gz=floor_(g,p.xyz,P.xy);let up=P.z-gz;let down=smoothstep(-1.1*r,.1*r,up);if(down<=0.){return o;}let D=P-F.cam.xyz;let z=dot(D,F.cF.xyz);if(z<.6){return o;}let V=-normalize(D);
 // it lies along the way it flies past the eye, and is drawn out by as much as it moves while the shutter is open
 let P0=way(p.xyz,v.xyz,g.w,false,max(t-1./60.,0.));var m=(P-P0)*60.-W_.vel.xyz;m-=V*dot(m,V);let l=length(m);let X=select(normalize(F.cR.xyz),m/max(l,1e-4),l>1e-3);let Y=cross(V,X);let hl=r*1.25+min(l*W_.now.y,.20*z)*.5;let T=length(F.cU.xyz);
 var a=k.x*smoothstep(0.,.035,t+.012)*(1.-smoothstep(.62,1.,f))*down*smoothstep(.7,1.7,z)*pow(1.25*r/hl,.6);
 let lim=sat((W_.now.z-r/z/T)/(W_.now.z*.45));a*=lim*lim*(3.-2.*lim);if(W_.him.w>0.){let b=W_.him.xyz-F.cam.xyz;let L=length(b);let u=b/L;let al=dot(D,u);a*=1.-.88*(1.-smoothstep(W_.him.w*.28,W_.him.w*.68,length(D-u*al)))*(1.-smoothstep(L-.6,L+.1,al));}
 if(a<.006){return o;}let q=quad(i);o.p=F.vp*vec4f(P+X*q.x*hl+Y*q.y*r,1.);o.q=q;o.t=tile_(k.z);near_(F.brd.x,.5);let mu=dot(-V,F.sun.xyz);let j=fract(k.z*7.);
 o.a=vec4f(a,mix(.03,.62,smoothstep(.0,1.,f)),.04+.7*r,on_(mu)*SUNP);o.sun=F.sunE.rgb*open_(vec3f(P.xy,max(P.z,gz+.05)),j)*puffS(P)*(.84+.32*fract(k.z*91.3));o.sky=env(vec3f(0.,0.,1.),0);o.s=vec3f(dot(F.sun.xyz,X),dot(F.sun.xyz,Y),dot(F.sun.xyz,V));o.u=vec3f(X.z,Y.z,V.z);return o;}
@fragment fn fsT_(o:PTO)->@location(0) vec4f{let c=textureSample(torn,sL,uv_(o.t,o.q));let a=smoothstep(o.a.y,o.a.y+.34+.5*o.a.y,c.r)*o.a.x*smoothstep(0.,1.,behind_(o.p)/o.a.z+.04);if(a<.004){discard;}
 let nx=(c.gb*2.-1.)*o.t.zw*1.05;let n=normalize(vec3f(nx,sqrt(max(1.-dot(nx,nx),.06))));
 // light side and dark side of every little heap, light that comes through where it is thin, light from the bright snow below, and the blue of the sky in the shade
 let li=max(dot(n,o.s)*.74+.26,0.)*.27+o.a.w*(1.25-.90*c.r)*.95+.045+F.sun.z*(.10-.05*dot(n,o.u));let sk=vec3f(.76,.86,1.03)*(.86+.28*dot(n,o.u)-.24*c.a);return vec4f((o.sun*li+o.sky*sk)*a,a);}
// CLODS: lumps that were pushed off the edge. they fall, and lie where they came down (k.x: when) until they are forgotten
struct PCO{@builtin(position) p:vec4f,@location(0) q:vec2f,@location(1) @interpolate(flat) s:vec4f,@location(2) @interpolate(flat) u:vec4f,@location(3) @interpolate(flat) sun:vec4f,@location(4) @interpolate(flat) sky:vec3f};
@vertex fn vsC_(@builtin(vertex_index) i:u32,@location(0) p:vec4f,@location(1) v:vec4f,@location(2) k:vec4f,@location(3) g:vec4f)->PCO{var o:PCO;let t=W_.now.x-p.w;o.p=vec4f(0.,0.,2.,1.);if(t<0.||t>k.y){return o;}var P=way(p.xyz,v.xyz,g.w,false,min(t,k.x));P.z=max(P.z,floor_(g,p.xyz,P.xy)-.2*v.w);let D=P-F.cam.xyz;let z=dot(D,F.cF.xyz);if(z<.3){return o;}let V=-normalize(D);
 var w=vec3f(0.);if(t<k.x){w=(P-way(p.xyz,v.xyz,g.w,false,max(t-1./60.,0.)))*60.;}var m=w-W_.vel.xyz;m-=V*dot(m,V);let l=length(m);let X=select(normalize(F.cR.xyz),m/max(l,1e-4),l>1e-3);let Y=cross(V,X);let px=2.*length(F.cU.xyz)*F.res.w*z;let r0=v.w*smoothstep(1.,.86,t/k.y);let r=max(r0,px*.6);let hl=r+min(l*W_.now.y,.2*z)*.4;let q=quad(i);
 o.p=F.vp*vec4f(P+X*q.x*hl+Y*q.y*r,1.);o.q=q;near_(F.brd.x,.5);let c=r0/r;o.s=vec4f(dot(F.sun.xyz,X),dot(F.sun.xyz,Y),dot(F.sun.xyz,V),k.z);o.u=vec4f(X.z,Y.z,V.z,select(1.,0.,t<k.x));o.sun=vec4f(F.sunE.rgb*open_(P+vec3f(0.,0.,r),fract(k.z*7.)),c*c*pow(r/hl,.8)*smoothstep(.3,.9,z)*smoothstep(0.,.03,t+.01));o.sky=env(vec3f(0.,0.,1.),0);return o;}
@fragment fn fsC_(o:PCO)->@location(0) vec4f{let e=vn2(o.q*2.3+o.s.w*97.)-.5;let r2=dot(o.q,o.q)*(1.+.9*e);let a=smoothstep(1.,.72,r2)*o.sun.w;if(a<.004){discard;}let b=vn2(o.q*3.7+o.s.w*41.)-.5;let n=normalize(vec3f(o.q+vec2f(e,b)*.9,sqrt(max(1.-r2,.05))));
 // the foot of one that lies there is dark: it has snow under it and not sky
 let foot=mix(1.,smoothstep(-1.,.3,dot(n,o.u.xyz)),o.u.w);return vec4f((o.sun.rgb*(max(dot(n,o.s.xyz)*.80+.20,0.)*.25+.05+F.sun.z*.13)+o.sky*vec3f(.80,.90,1.05)*(.78+.25*dot(n,o.u.xyz)))*mix(.68,1.,foot)*a,a);}
// grains: never less than seven tenths of a dot wide, and as much fainter as they would be smaller. drawn after the picture has been steadied, like the motes, or they leave trails
struct PGO{@builtin(position) p:vec4f,@location(0) q:vec2f,@location(1) @interpolate(flat) l:vec4f};
@vertex fn vsG_(@builtin(vertex_index) i:u32,@location(0) p:vec4f,@location(1) v:vec4f,@location(2) k:vec4f,@location(3) g:vec4f)->PGO{var o:PGO;let t=W_.now.x-p.w;o.p=vec4f(0.,0.,2.,1.);if(t<0.||t>k.y){return o;}let P=way(p.xyz,v.xyz,g.w,false,t);if(P.z<floor_(g,p.xyz,P.xy)){return o;}
 let D=P-F.cam.xyz;let z=dot(D,F.cF.xyz);if(z<.3){return o;}let V=-normalize(D);let P0=way(p.xyz,v.xyz,g.w,false,max(t-1./60.,0.));var m=(P-P0)*60.-W_.vel.xyz;m-=V*dot(m,V);let l=length(m);let X=select(normalize(F.cR.xyz),m/max(l,1e-4),l>1e-3);let Y=cross(V,X);
 let px=2.*length(F.cU.xyz)*F.res.w*z;let r=max(v.w,px*.7);let s2=fract(k.z*13.3);let hl=r+min(l*W_.now.y,.32*z)*(.14+.38*fract(k.z*91.7));let q=quad(i);o.p=F.vp*vec4f(P+X*q.x*hl+Y*q.y*r,1.);o.q=q;let c=v.w/r;let mu=dot(-V,F.sun.xyz);near_(F.brd.x,.5);
 // most of them are dull, a few flash as a flat side turns to the eye
 let li=.5+.8*k.z+5.*pow(k.z,24.);o.l=vec4f(F.sunE.rgb*open_(P,fract(k.z*7.))*(on_(mu)*SUNP+SUNQ)*li+env(vec3f(0.,0.,1.),0)*.55,c*c*pow(r/(r+1.27*(hl-r)),.75)*(.15+.85*s2*s2)*smoothstep(0.,.12,1.-t/k.y)*smoothstep(.3,1.,z)*k.x*1.25);return o;}
@fragment fn fsG_(o:PGO)->@location(0) vec4f{let a=smoothstep(1.,.15,dot(o.q,o.q))*min(o.l.w,1.);return vec4f(o.l.rgb*a,a);}
// the shade the tufts throw on the snow: every eighth (stride 512) laid flat along the light. multiplied into the picture
struct PDO{@builtin(position) p:vec4f,@location(0) q:vec2f,@location(1) @interpolate(flat) d:f32};
@vertex fn vsD_(@builtin(vertex_index) i:u32,@location(0) p:vec4f,@location(1) v:vec4f,@location(2) k:vec4f,@location(3) g:vec4f)->PDO{var o:PDO;let t=W_.now.x-p.w;o.p=vec4f(0.,0.,2.,1.);if(t<0.||t>k.y||F.sun.z<.09){return o;}let r=wide(v.w,k.w,t);let P=way(p.xyz,v.xyz,g.w,false,t);let up=max(P.z-floor_(g,p.xyz,P.xy),0.);
 let at=P.xy-F.sun.xy/max(F.sun.z,.12)*up;let w=min(r+.2*up+.14,.7);let A=normalize(F.sun.xy+1e-5);let q=quad(i);let c=at+A*q.x*w*min(1./max(F.sun.z,.12),2.5)+vec2f(-A.y,A.x)*q.y*w;let G=vec3f(c,floor_(g,p.xyz,c)+.01);
 o.d=8.*k.x*3.*(1.-smoothstep(.2,.9,t/k.y))*smoothstep(0.,.06,t)*(r/w)*(r/w)*.5*W_.wind.w*open_(vec3f(at,G.z+.05),fract(k.z*7.))*smoothstep(1.,2.,distance(G,F.cam.xyz));o.p=F.vp*vec4f(G,1.);o.q=q;return o;}
@fragment fn fsD_(o:PDO)->@location(0) vec4f{let on=smoothstep(.40,.12,abs(behind_(o.p)));let a=(1.-exp(-1.7*o.d/8.*sat(1.-dot(o.q,o.q))))*on;return vec4f(mix(vec3f(1.),vec3f(.44,.52,.66),a),1.);}
// FLAKES: a box of 30 m that goes with the camera, no buffer. four of five sink slowly and are hardly seen, one of five is a flat crystal that nearly hangs and flashes when it lies right between the eye and the sun. now.w: how much falls, 0 clear air to 1 snowfall
@vertex fn vsF_(@builtin(vertex_index) i:u32,@builtin(instance_index) n:u32)->PGO{var o:PGO;o.p=vec4f(0.,0.,2.,1.);let a=f32(n);let h=fract(sin(vec4f(a*12.9898,a*78.233,a*37.719,a*93.989))*43758.5453);let ice=h.w>.82;let t=W_.now.x;let ms=fract(h.x*57.3+h.y*31.7);
 let dr=vec3f(W_.wind.xy*select(1.,.25,ice),select(-.85,-.12,ice))*(.55+.9*ms);let rt=vec3f(h.y+.6,h.z+.5,.8);let ph=rt*t+h.xzy*vec3f(40.,50.,30.);let sw=sin(ph)*vec3f(.4,.4,.16);let P=(fract((h.xyz*30.+dr*t+sw-F.cam.xyz)/30.)-.5)*30.+F.cam.xyz;let D=P-F.cam.xyz;let z=dot(D,F.cF.xyz);if(z<.35){return o;}let d=length(D);let V=-D/d;let mu=dot(-V,F.sun.xyz);
 var m=dr+cos(ph)*rt*vec3f(.4,.4,.16)-W_.vel.xyz;m-=V*dot(m,V);let l=length(m);let X=select(normalize(F.cR.xyz),m/max(l,1e-4),l>1e-3);let Y=cross(V,X);let px=2.*length(F.cU.xyz)*F.res.w*z;let r0=.0007+.0066*pow(ms,5.);var r=max(r0,px*(.72+.5*h.y));let hl=r+min(l*W_.now.y,.24*z)*.5;var c=min(r0*r0/(r*r)*r/(r+.64*(hl-r))*9.,.42)*(.06+.9*h.y*h.y*h.y);
 let fl=pow(max(sin(t*(5.+9.*h.y)+h.z*120.+dot(P,vec3f(3.1,1.7,2.3))),0.),36.)*pow(max(mu,0.),9.);if(ice){c=fl*smoothstep(13.,3.,d);r=px*(2.+1.3*fl);}else if(fract(h.x*91.)>mix(.12,1.,W_.now.w)){return o;}
 c*=smoothstep(15.,9.6,d)*smoothstep(.35,1.,z);if(c<.003){return o;}let q=quad(i);o.p=F.vp*vec4f(P+X*q.x*max(hl,r)+Y*q.y*r,1.);o.q=q;near_(F.brd.x,.5);let S=F.sunE.rgb*open_(P,h.x);o.l=vec4f(select(S*(.10+1.1*pow(max(mu,0.),10.)),S*.6,ice)+env(vec3f(0.,0.,1.),0)*.48,c);return o;}
`;
