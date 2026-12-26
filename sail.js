// The wing he flies under, from the bag on his back to the cloth that lies in the snow behind him. Nothing of its shape is stored: every corner is only a place on the cloth (across, along, top or bottom), and the graphics card
// works out where that is from some thirty numbers a picture (Sail). shape of the full wing, tips and lines after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission. packing, filling from the middle, brakes with points, slack and falling are our own
import {clamp,mix,sst} from './world.js';
const {sin,cos,abs,min,max,sqrt,hypot,exp,ceil,PI}=Math;
// cells, half the arc it hangs in (radians), how round that is, chord in the middle, how high over the point between his shoulders (metres)
export const WING={cells:20,arc:.84,round:3.82,chord:2.02,high:4.6};
// the opening, in seconds since the edge. it fits OPEN in glide.js, which says from when on it carries
export const WHEN={pull:-.62,throw:.10,caught:.34,off:.38,stretch:.62,shock:.98,full:1.34,ahead:1.72,hands:1.95,calm:2.9};
// ---------- the shape, once for the graphics card and, by the same text, for tests in Node (play). only numbers one at a time, so that both read it
export const SHAPE=/*wgsl*/`
const CELLS=${WING.cells}.;const ARC=${WING.arc};const ROUND=${WING.round};const RISE=${(WING.high-WING.round).toFixed(3)};const CHORD=${WING.chord};const HIGH=${WING.high};
fn chordAt(u:f32)->f32{return CHORD*sqrt(max(1.-.86*u*u,.02));}
// A: how far the lines are out, how far the cloth lies across the wind, how far it is spread, how full the cells are.   B: brake left, right, load (1 in steady flight), how much it flutters
// C: tips left, right, how crumpled, a clock.   D: how far one half is ahead of the other, in the bag (1), where it is slack
// u: from tip to tip, -1 to 1. c: from the nose, 0, to the tail, 1. s: 1 on top, 0 below
fn wingAt(u:f32,c:f32,s:f32,A:vec4f,B:vec4f,C:vec4f,D:vec4f)->vec3f{
 let a=abs(u);let sg=select(1.,-1.,u<0.);let t=C.w;
 // the middle comes first and the tips last. e: how wide this cell is, wide: how much cloth lies spread between the middle and here
 let W=.60;let m=min(A.z,1.)*(1.+W)+D.x*sg*A.z*(1.-min(A.z,1.));let x0=clamp(m-W,0.,a);let x1=clamp(m,0.,a);let e=clamp((m-a)/W,0.,1.);
 let wide=x0+((m-x0)*(m-x0)-(m-x1)*(m-x1))/(2.*W);let across=(.10*a+.90*wide)*(1.+.10*(max(A.z,1.)-1.));
 let p=clamp((min(A.w,1.)*1.55-a)/.55,0.,1.)*max(A.w,1.);let soft=1.-min(p,1.);
 let cell=(u*.5+.5)*CELLS;let f=fract(cell);let bulge=pow(max(sin(f*3.14159265),0.),.8);let between=.5-.5*cos(cell*3.14159265);
 let chord=chordAt(u);let root=sqrt(max(c,.0001));
 // a profile that is thick in front, held together by the ribs and round between them
 let foil=5.*(root*.2969-c*.126-c*c*.3516+c*c*c*.2843-c*c*c*c*.1015);let camber=c*(1.-c)*.12*(.35+.65*p);
 let fat=foil*.168*(.853+.224*bulge)*(.10+.90*p);var h=mix(camber-fat*.5,camber+fat,s)*chord;
 // pressed by the air that comes in at the nose, and each brake line pulls its own point of the tail down. between two points the cloth stays behind
 let brake=select(B.y,B.x,u<0.);let tail=pow(smoothstep(.52,1.,c),1.5);let reach=smoothstep(.04,.24,a)*smoothstep(1.03,.80,a);
 let point=.5+.5*cos((a-.15)*39.27);let pulled=brake*tail*reach*chord*.40*(.80+.20*point*smoothstep(.75,1.,c));
 // waves run back over the cloth: small ones at the tail in flight, and all of it beats like a flag as long as the cells are empty
 let run=sin(u*13.+c*5.-t*11.3)+.55*sin(u*38.-t*27.+c*12.);let flag=sin(c*7.5-t*21.+u*4.)+.6*sin(c*13.-t*37.+u*17.+1.3);
 let loose=B.w*.014*(tail*(1.-.64*brake)+.18*u*u+.025);
 // cloth that is not spread yet lies in folds, rib against rib
 let folds=(1.-e)*(.16*cos(cell*3.14159265)+.05*sin(cell*1.9+c*9.));let crush=C.z*(.16*sin(u*9.+c*4.+1.)+.11*sin(u*21.-c*11.)+.10*sin(c*8.+u*5.));
 h+=run*loose+flag*soft*(.03+.11*c)+folds*(.35+.65*c)+crush;
 let lip=smoothstep(.11,0.,c)*bulge*chord*p;h+=lip*(s-.66)*.045+between*.014*clamp(B.z,.4,1.6)*e-pulled;
 // how the chord lies: trailing away from him down the wind at first, and square to the lines once it flies. the tips turn last
 let q=clamp(A.y*1.35-.35*a,0.,1.);let th=1.32*(1.-q)-.10*brake*tail;let l=(c-.30)*chord*(1.-.42*C.z);let ct=cos(th);let st=sin(th);
 let give=mix(C.x,C.y,smoothstep(-.5,.5,u))*u*u;let ang=sg*across*ARC*(1.+.019*(B.z-1.));
 let sw=.32*u*u;let r=ROUND+l*st+h*ct-give*(.56+.44*c);
 var x=sin(ang)*r;var z=cos(ang)*r+RISE;var y=h*st-l*ct-sw-give*.83+pulled*.25+lip*(s*.047-.022);
 // crumpled: the nose folds under, the halves fall in one after the other
 let half=C.z*(.72+.28*sin(u*2.6+1.));x*=1.-.62*half;z+=-.9*half*a-.55*half*smoothstep(.3,0.,c)*bulge;y+=-.35*half*cos(u*5.);
 // the lines run out: the bundle flies off from his back. before that it lies in its bag
 z-=HIGH*(1.-A.x);let far=1.-(1.-2.*c)*(1.-2.*c);let box=pow(max((1.-u*u)*far,0.),.25);let mid=HIGH*A.x;
 x=mix(x,.21*u,D.y);y=mix(y,.17*(1.-2.*c),D.y);z=mix(z,mid+(2.*s-1.)*.10*box,D.y);
 return vec3f(x,y,z);}
// the small round one that pulls the bag off his back. u: round it, c: from its top to its edge. o: how far it is open
fn chuteAt(u:f32,c:f32,o:f32,t:f32)->vec3f{let g=u*3.14159265;let r=mix(.06,.34,o)*sin(c*1.75)*(1.+.05*sin(g*8.+t*23.)*c+.10*(1.-o)*sin(g*3.-t*31.));return vec3f(cos(g)*r,sin(g)*r,mix(.16,.27,o)*(cos(c*1.75)-.2)+.03*sin(g*2.+t*17.)*c*(1.4-o));}
`;
// the same text as JavaScript, for tests and for whoever needs a place on the wing on this side
export const play=()=>{const js=SHAPE.replace(/const (\w+)=([^;]+);/g,'const $1=$2;').replace(/fn (\w+)\(([^)]*)\)->\w+\{/g,(_,n,a)=>`const ${n}=(${a.replace(/:\w+/g,'')})=>{`).replace(/\bvar /g,'let ');
  return new Function('const {sin,cos,abs,min,max,sqrt,pow,sign}=Math,clamp=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smoothstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},fract=x=>x-Math.floor(x),select=(a,b,c)=>c?b:a,vec3f=(x,y,z)=>[x,y,z];'+js+';return{wingAt,chuteAt,chordAt}')()};
// ---------- the cloth as a net. a corner: u, c, s, then three it doesn't need, then which part it is (0 wing, 1 the small one). sub: corners a cell, up and low: rows on top and below
export const sheet=({sub=3,up=9,low=6}={})=>{const V=[],I=[],w=WING.cells*sub+1,rows=up+low,put=(u,c,s,k)=>{V.push(u,c,s,0,0,1,0,0,k,0);return V.length/10-1};
  for(let j=0;j<rows;j++){const top=j<up,k=top?1-j/(up-1):(j-up)/(low-1),c=k*k*.75+k*.25;for(let i=0;i<w;i++)put(i/(w-1)*2-1,c,top?1:0,0)}
  for(let j=0;j<rows-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i;I.push(a,a+1,a+w,a+1,a+w+1,a+w)}
  // the ends, sewn shut from the nose back
  for(const e of[0,w-1]){let a=up-1,b=up;while(a>0||b<rows-1){const A=a*w+e,B=b*w+e,t=(up-a)/(up-1),l=(b-up+1)/(low-1);const C=(a>0&&(t<=l||b>=rows-1)?--a:++b)*w+e;e?I.push(A,B,C):I.push(A,C,B)}}
  const n=sub>2?14:8,o=V.length/10;for(let j=0;j<=4;j++)for(let i=0;i<=n;i++)put(i/n*2-1,j/4,0,1);for(let j=0;j<4;j++)for(let i=0;i<n;i++){const a=o+j*(n+1)+i;I.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}
  return{v:new Float32Array(V),i:new Uint32Array(I)}};
// ---------- what it hangs by. a corner: how far along (0 at his end, 1 at the cloth), which side of the band (-1, 1), 0; then where it is sewn on: u, c, and the u its fork stands under; then which end it starts from, where it forks, its kind, how long it is
// ends: 0 1 the links over his shoulders, 2 3 his hands, 4 5 the shoulders themselves, 6 the small chute.   kinds: 2 line, 3 brake line, 4 webbing, 5 the bridle, 6 the loop of the handle round his fist
export const cords=({seg=5,every=1}={})=>{const V=[],I=[],W=play().wingAt,one={x:1,y:1,z:1,w:1},still={x:0,y:0,z:1,w:0},no={x:0,y:0,z:0,w:0},strip=(n,u,c,f,end,fork,kind)=>{const o=V.length/10,T=W(u,c,0,one,still,no,no),H=end>3?T:end>1?[(end*2-5)*.42,.14,.40]:[(end*2-1)*.23,.02,.46],w=hypot(T[0]-H[0],T[1]-H[1],T[2]-H[2]);for(let i=0;i<=n;i++)for(const s of[-1,1])V.push(i/n,s,0,u,c,f,end,fork,kind,w);for(let i=0;i<n;i++){const a=o+i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}};
  const rib=i=>i*2/WING.cells;   // every rib that carries
  for(const o of[-1,1]){const e=o<0?0:1;for(const c of[.09,.36,.66])for(let i=1;i<=9;i+=2*every){const pair=min(8,Math.floor((i-1)/4)*4+2);strip(seg,o*rib(i),c,o*rib(pair),e,.62,2)}
    for(let i=1;i<=9;i+=2*every)strip(seg+1,o*rib(i),.985,o*rib(i<5?3:7),2+e,.55,3);for(const k of[0,1])strip(3,o,k,0,4+e,0,4);strip(14,0,.5,0,2+e,0,6)}
  strip(6,0,.45,0,6,0,5);return{v:new Float32Array(V),i:new Uint32Array(I)}};
// where a cord runs. S: the numbers of a sail, H: the seven ends
export const CORDS=/*wgsl*/`
fn cordAt(k:f32,top:vec4f,way:vec4f,S:Sail)->vec3f{let n=u32(way.x+.5);let H=S.h[n].xyz;let kind=way.z;
 if(kind>5.5){let a=k*6.28319;return H+vec3f(.047*sin(a)*(1.-.38*cos(a)),0.,-.082*(1.-cos(a)));}
 if(kind>4.5){let e=wingAt(0.,.45,1.,S.a,S.b,S.c,S.d);let L=distance(H,e);return mix(H,e,k)+vec3f(0.,-.3,-1.)*(4.*k*(1.-k)*max(0.,2.1-L)*.45);}
 if(kind>3.5){let l=S.h[n-4u].xyz;let o=vec3f(0.,(top.y-.5)*-.10,0.);return mix(H+o*.6,l+o,k)+vec3f(0.,0.,-1.)*(4.*k*(1.-k)*clamp(1.1-S.b.z,0.,1.)*.05);}
 // two lines share one stem up to the fork. what is not spread yet leaves its line slack: it is as long as it is, and hangs in a bow
 let T=wingAt(top.x,top.y,0.,S.a,S.b,S.c,S.d);let G=mix(H,wingAt(top.z,top.y,0.,S.a,S.b,S.c,S.d),way.y);let low=k<way.y;let f=select((k-way.y)/(1.-way.y),k/way.y,low);var P=select(mix(G,T,f),mix(H,G,f),low);
 let miss=max(0.,1.-distance(H,T)/max(way.w*S.a.x,.05));let bow=4.*f*(1.-f)*select(.35,1.,low);let slack=clamp(1.1-S.b.z,0.,1.)*.09+min(sqrt(miss)*.61*way.w,.34)*S.a.x+select(0.,.045*(1.-select(S.b.y,S.b.x,top.x<0.)),kind>2.5);
 P+=vec3f(.35*sin(top.x*37.),-.75,-.55)*(bow*slack);let g=sin(k*23.+S.c.w*61.+top.x*92.)+.5*sin(k*41.-S.c.w*97.+top.y*70.);return P+vec3f(g,g*.4,0.)*(bow*S.b.w*.0032);}
`;
// ---------- the thirty numbers, and what moves them
class Weight{constructor(x=0){this.x=x;this.v=0}to(goal,k,c,dt){this.v+=((goal-this.x)*k-this.v*c)*dt;this.x+=this.v*dt;return this.x}}   // a weight on a spring: k how hard it pulls, c how much it is held back
const drift=(x,k)=>{const h=i=>{const a=sin(i*127.1+k*311.7)*43758.5453;return(a-Math.floor(a))*2-1},i=Math.floor(x),f=x-i;return mix(h(i),h(i+1),f*f*(3-2*f))};
// how far it lies back behind him while it opens, and how far it shoots ahead before it stands over him: radians from over his head, back is more
const LAY=[[0,.95],[.34,.98],[.62,.95],[.82,.80],[1.05,.44],[1.34,.05],[1.72,-.21],[2.12,.06],[2.5,-.03],[2.9,0]];
export const curve=(l,x)=>{const n=l.length;if(x<=l[0][0])return l[0][1];if(x>=l[n-1][0])return l[n-1][1];let i=1;while(l[i][0]<x)i++;const s=j=>j<1||j>n-2?0:(()=>{const a=(l[j][1]-l[j-1][1])/(l[j][0]-l[j-1][0]),b=(l[j+1][1]-l[j][1])/(l[j+1][0]-l[j][0]);return a*b>0?clamp((a+b)/2,-3*min(abs(a),abs(b)),3*min(abs(a),abs(b))):0})(),[x0,a]=l[i-1],[x1,b]=l[i],h=x1-x0,t=(x-x0)/h,q=t*t,c=q*t;return(2*c-3*q+1)*a+(c-2*q+t)*h*s(i-1)+(3*q-2*c)*b+(c-q)*h*s(i)};
export const lay=t=>curve(LAY,t);
export const SAILF=76;   // floats a sail, nineteen times four
export class Sail{
  constructor(seed=0){this.seed=seed;this.t=0;this.clock=seed*3.1;this.tip=[new Weight(),new Weight()];this.full=new Weight();this.wide=new Weight();this.load=1;this.was=null;this.gone=0;this.chute=null;this.now=[0,0,0,0];this.b=[0,0,1,.3];this.c=[0,0,0,0];this.d=[0,1,1,0]}
  // t: seconds since the edge. brake: left and right, 0 to 1. load: how hard it carries, 1 in steady flight. v: how fast he goes. shed: seconds since he let go of it, or nothing
  step(dt,{t,brake,load=1,v=20,shed,fold=0}){this.t=t;const S=this,W=WHEN,q=S.q=shed??0,off=shed!==undefined,n=ceil(dt*180)||1;
    // the shock: for a moment it carries three times his weight. and it is slack before the cloth has air
    const shock=sst(W.stretch,W.shock,t)*(1-sst(W.shock,W.full+.12,t)),to=off?.05*(1-sst(0,.12,q)):t<W.stretch?.25:mix(clamp(load,.2,2.6),2.9,shock);S.load+=(to-S.load)*(1-exp(-dt*(off?26:18)));
    const flap=clamp(v/26,.25,1.2)/clamp(S.load,.54,1.5);S.clock+=dt*(.6+.8*clamp(flap,0,1.6))*(off?1-.97*sst(1.8,3.2,q):1);
    // tips: they bend up behind the load and come back past it. after Thin Air (sail.ts), used with permission
    const give=.13/clamp(S.load,.7,2),bow=clamp(1-S.load,-1,.8)*.065;for(let i=0;i<n;i++){[0,1].forEach(j=>S.tip[j].to(bow+.124*brake[j]+drift(S.clock*1.3+j*7,S.seed+j)*.5*give,145,12,dt/n));
      const sp=sst(W.stretch,W.stretch+.46,t),fi=sst(W.stretch+.10,W.full,t);S.wide.to(off?mix(1,.42,sst(.25,1.7,q)):sp,off?60:330,off?13:25,dt/n);S.full.to(off?mix(1,.08,sst(0,1.1,q)):fi,off?50:190,off?13:15.5,dt/n)}
    if(t>W.calm&&!off&&abs(S.full.v)<.01){S.full.x=S.wide.x=1}
    const beat=1+.018*sin(S.clock*9.7)*S.load*(off?0:1);S.now=[off?1:sst(W.off,W.stretch,t)**1.6,off?mix(1,.62,sst(.4,1.6,q)):sst(W.stretch+.02,W.full-.10,t),max(0,S.wide.x),max(0,S.full.x)*beat];
    S.b=[brake[0],brake[1],S.load,off?1.6*(1-sst(1.6,3,q)):clamp(flap,.2,1.8)];S.c=[S.tip[0].x,S.tip[1].x,off?sst(.2,2.0,q):.42*fold,S.clock];   // fold: how far it has fallen in on itself, in a stall
    S.d=[.34*(drift(S.seed*5.7,3)>0?1:-1)*(1-sst(W.stretch,W.full,t)),t<W.off?1:1-sst(W.off+.14,W.stretch+.02,t),off||t>W.off?0:1,0];S.off=off;return S}
  get seen(){return this.off||this.t>WHEN.off}
  // P, r, f, up: where its lines meet and how it stands. ends: seven places in the same way of counting (world), scale: how big he is. floor: how high the ground is under it, for cloth that has come down, and fall: how it slopes there, a metre to the east and to the north. thin: how much of its lines is not drawn, far: 1 and a wing he has let go of dissolves already three metres before the lens. colours: three
  write(out,o,{P,r,f,up,scale=1,ends,floor=-1e4,fall=[0,0],colours,thin=0,far=0},fresh){const t=r[0]+f[1]+up[2],q0=t>0?[t+1,f[2]-up[1],up[0]-r[2],r[1]-f[0]]:r[0]>f[1]&&r[0]>up[2]?[f[2]-up[1],1+r[0]-f[1]-up[2],r[1]+f[0],up[0]+r[2]]:f[1]>up[2]?[up[0]-r[2],r[1]+f[0],1+f[1]-r[0]-up[2],f[2]+up[1]]:[r[1]-f[0],up[0]+r[2],f[2]+up[1],1+up[2]-r[0]-f[1]],l=hypot(...q0),q=q0.map(x=>x/l),b=fresh||!this.was?{P,q,a:this.now}:this.was;
    out.set(P,o);out[o+3]=scale;out.set(q,o+4);out.set(b.P,o+8);out[o+11]=floor;out.set(b.q,o+12);out.set(this.now,o+16);out.set(b.a,o+20);out.set(this.b,o+24);out.set(this.c,o+28);out.set(this.d,o+32);
    ends.forEach((e,i)=>{const d=[e[0]-P[0],e[1]-P[1],e[2]-P[2]],k=1/scale;out[o+36+i*4]=(d[0]*r[0]+d[1]*r[1]+d[2]*r[2])*k;out[o+37+i*4]=(d[0]*f[0]+d[1]*f[1]+d[2]*f[2])*k;out[o+38+i*4]=(d[0]*up[0]+d[1]*up[1]+d[2]*up[2])*k;out[o+39+i*4]=0});
    out[o+39]=this.chute?this.chute.open:0;out[o+43]=fall[0];out[o+47]=fall[1];out[o+51]=this.off?.90*sst(1.3,2.8,this.q||0):0;colours.forEach((c,i)=>{out.set(c,o+64+i*4);out[o+67+i*4]=0});out[o+67]=this.off?1:0;out[o+71]=thin;out[o+75]=far;this.was={P:P.slice(),q,a:this.now.slice()}}
}
// ---------- the small chute: in his hand, thrown out to the side, caught by the air, and then on its band behind the wing. all in the world. hand: where the right hand is, wind: the air as he feels it, back: the middle of his back, tail: where it is tied to the wing
export class Chute{constructor(){this.P=null;this.V=[0,0,0];this.open=0}
  step(dt,t,{hand,back,wind,tail,side,flying}){const W=WHEN;if(t<W.throw){this.V=this.P?hand.map((x,i)=>(x-this.P[i])/max(dt,1e-3)):[0,0,0];this.P=hand.slice();this.open=0;return}
    // for the air it weighs nothing: it goes where the wind goes, as far as its band lets it
    const at=t<W.off?back:tail,L=2.1;this.P??=tail.slice();if(!this.free){this.free=true;for(let i=0;i<3;i++)this.V[i]+=side[i]*3.2+(i===2?1.8:0)}this.open+=((t<W.caught?.25:flying?mix(1,.42,sst(W.stretch,W.full,t)):.3)-this.open)*(1-exp(-dt*22));
    const k=1-exp(-dt*mix(5,24,this.open));for(let i=0;i<3;i++)this.V[i]+=(wind[i]-this.V[i])*k;for(let i=0;i<3;i++)this.P[i]+=this.V[i]*dt;
    const d=this.P.map((x,i)=>x-at[i]),l=hypot(...d);if(l>L){const n=d.map(x=>x/l);for(let i=0;i<3;i++)this.P[i]=at[i]+n[i]*L;const v=this.V[0]*n[0]+this.V[1]*n[1]+this.V[2]*n[2];if(v>0)for(let i=0;i<3;i++)this.V[i]-=n[i]*v}}}

// ---------- where the lines end on him, from the bones of this picture. at(bone, place at rest): where that is in the world. c: the canopy (P, r, f, up), t: seconds since the edge. his hands pull the tail down: that comes from where they are, so what one sees is what the lines do
const NECK=[.125,-.02,1.45],BACK=[0,.17,1.27];   // the straps on his shoulders, the middle of the pack
export const rig=(at,{c,t,sail,scale=1,grip,dt,wind,side})=>{const W=WHEN,along=(p,k)=>p[0]*k[0]+p[1]*k[1]+p[2]*k[2],go=(p,k,l)=>[p[0]+k[0]*l,p[1]+k[1]*l,p[2]+k[2]*l],o=[-1,1],sh=o.map(i=>at('spine_03',[-i*NECK[0],NECK[1],NECK[2]])),back=at('spine_03',BACK),hands=['l','r'].map((k,i)=>at('hand_'+k,grip[i])),out=sail.now[0]||0,L=(.04+.42*sst(0,.12,out))*scale;
  const links=o.map((i,j)=>{const to=go(go(c.P,c.up,3.3*scale),c.r,i*.95*scale),d=[0,1,2].map(q=>mix(back[q],to[q],sst(0,.05,out))-sh[j][q]),l=hypot(...d)||1;return go(sh[j],d,L/l)});
  // before he has them the handles sit on the straps, after that they are in his fists, and the line runs on from there
  const held=sst(W.hands-.16,W.hands-.06,t),hand=hands.map((h,i)=>go(h.map((x,q)=>mix(links[i][q],x,held)),c.up,.125*scale*held));
  // how far each of them is below the place where the line is just straight
  if(!sail.off)hand.forEach((h,i)=>{const z=along([h[0]-c.P[0],h[1]-c.P[1],h[2]-c.P[2]],c.up)/scale,to=held*clamp((.40-z)/.80,0,1);sail.pull=sail.pull||[0,0];sail.pull[i]+=(to-sail.pull[i])*(1-exp(-dt*30));sail.b[i]=sail.pull[i]});
  if(!sail.off){sail.chute??=new Chute();sail.chute.step(dt,t,{hand:hands[1],back,tail:go(c.P,c.up,WING.high*scale*max(out,.05)),wind,side,flying:t>W.stretch});sail.last=[...links,...hand,...sh,sail.chute.P].map(p=>{const d=[p[0]-c.P[0],p[1]-c.P[1],p[2]-c.P[2]];return[along(d,c.r),along(d,c.f),along(d,c.up)]})}
  // let go: the straps fly off with it as they were
  else return(sail.last||[]).map((p,i)=>go(go(go(c.P,c.r,p[0]*(i<6?.8:1)),c.f,p[1]),c.up,i<6?mix(p[2],.5,.5):p[2]));
  return[...links,...hand,...sh,sail.chute.P]};
// ---------- what the graphics card is told. it goes into the world's shader (RUN.shaders in run-peak.js), after SHAPE. NOT compiled anywhere yet: the first thing to do in the browser
// near the camera cloth and lines dissolve, so that a wing that is let go can fly over whoever films it. shine through cloth, seams and mouths after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission
export const LOOK=/*wgsl*/`
struct Sail{P:vec4f,q:vec4f,P0:vec4f,q0:vec4f,a:vec4f,a0:vec4f,b:vec4f,c:vec4f,d:vec4f,h:array<vec4f,7>,col:array<vec4f,3>};
@group(1) @binding(0) var<uniform> SL:array<Sail,6>;
fn sailV(n:u32,p:vec3f)->vec3f{return SL[n].P.xyz+rq(SL[n].q,p*SL[n].P.w);}
fn sailV0(n:u32,p:vec3f)->vec3f{return SL[n].P0.xyz+rq(SL[n].q0,p*SL[n].P.w);}
fn laid(n:u32,P:vec3f,u:f32,c:f32)->vec3f{let f=SL[n].P0.w+dot(P.xy-SL[n].P.xy,vec2f(SL[n].h[1].w,SL[n].h[2].w));return vec3f(P.xy,f+max((P.z-f)*(1.-SL[n].h[3].w),.02+.05*max(0.,sin(u*19.+c*13.))));}   // cloth and lines that have come down lie on the snow, and sink into a heap
fn chuteP(n:u32,u:f32,c:f32)->vec3f{let S=SL[n];let H=S.h[6].xyz;let z=normalize(H-wingAt(0.,.45,1.,S.a,S.b,S.c,S.d)+vec3f(0.,0.,1e-4));let x=normalize(cross(z,vec3f(.98,.17,.05)));let g=chuteAt(u,c,S.h[0].w,S.c.w);return H+x*g.x+cross(z,x)*g.y+z*g.z;}
@vertex fn vsSail(v:VI,@builtin(instance_index) n:u32)->VO{let S=SL[n];let u=v.p.x;let c=v.p.y;let s=v.p.z;let e=.006;var p:vec3f;var p0:vec3f;var N:vec3f;
 if(v.a.z>.5){p=chuteP(n,u,c);p0=p;let a=chuteP(n,u+.03,c)-chuteP(n,u-.03,c);let b=chuteP(n,u,min(c+.05,1.05))-chuteP(n,u,c-.05);N=normalize(cross(b,a)+vec3f(0.,0.,1e-6));}
 else{p=wingAt(u,c,s,S.a,S.b,S.c,S.d);p0=wingAt(u,c,s,S.a0,S.b,S.c,S.d);let a=wingAt(u+e,c,s,S.a,S.b,S.c,S.d)-wingAt(u-e,c,s,S.a,S.b,S.c,S.d);let c0=max(c-e,.0005);let b=wingAt(u,min(c+e,1.),s,S.a,S.b,S.c,S.d)-wingAt(u,c0,s,S.a,S.b,S.c,S.d);N=normalize(cross(b,a)*(2.*s-1.)+vec3f(0.,0.,1e-6));}
 var o=fin(laid(n,sailV(n,p),u,c),rq(S.q,N),vec4f(u,c,s,v.a.z),vec3f(f32(n),clamp(S.a.w,0.,1.),1.),vec4f(vec3f(up0()),1.));o.q=F.vpP*vec4f(laid(n,sailV0(n,p0),u,c),1.);
 if(S.d.z>.5&&v.a.z<.5){o.p=vec4f(0.,0.,2.,1.);}return o;}   // in the pack there is nothing to see yet but the small one
@vertex fn vsCord(v:VI,@builtin(instance_index) n:u32)->VO{let S=SL[n];let top=vec4f(v.n,0.);let way=v.a;let k=v.p.x;let A=laid(n,sailV(n,cordAt(k,top,way,S)),0.,0.);let B=sailV(n,cordAt(k+.02,top,way,S))-sailV(n,cordAt(k-.02,top,way,S));
 let eye=F.cam.xyz-A;let d=length(eye);let side=normalize(cross(B,eye)+vec3f(1e-6));let wide=select(select(select(select(.0011,.0013,way.z>2.5),.014,way.z>3.5),.005,way.z>4.5),.0085,way.z>5.5);let px=d*F.cR.w*.62;let w=max(wide,px);
 var o=fin(A+side*v.p.y*w,normalize(eye/d+side*v.p.y*.8),vec4f(k,v.p.y,way.z,top.y),vec3f(f32(n),wide/w,1.),vec4f(vec3f(up0()),1.));o.q=F.vpP*vec4f(sailV0(n,cordAt(k,top,way,S))+side*v.p.y*w,1.);if(S.d.z>.5&&(way.z<4.5||way.z>5.5)){o.p=vec4f(0.,0.,2.,1.);}return o;}
fn gone(o:VO)->bool{let d=distance(F.cam.xyz,o.w);let g_=SL[u32(o.sd.x+.5)].col[0].w;if(g_>.2&&g_<.3&&noiseT(o.p.xy)<.52){return true;}   // the wing of the ghost is see-through as he is (ghost.js)
 if(SL[u32(o.sd.x+.5)].col[0].w<.5){return d<select(.13,.62,abs(o.a.z-4.)<.1&&o.a.w<1.5);}let e=mix(1.7,3.4,SL[u32(o.sd.x+.5)].col[2].w);return d<e&&smoothstep(.35*e,e,d)<noiseT(o.p.xy);}
// the pattern: a broad band swept back toward the tips, with a pale edge, and a low sun over the middle, below. x: metres across, y: metres from the nose
// e, f: how much of it one dot covers
fn dye(n:u32,u:f32,c:f32,top:bool,e:f32,f:f32)->vec3f{let S=SL[n];let x=c+.34*abs(u);var k=mix(S.col[0].rgb,S.col[1].rgb,smoothstep(.40-e,.40+e,x)*smoothstep(.62+e,.62-e,x));k=mix(k,S.col[2].rgb,smoothstep(.62-e,.62+e,x)*smoothstep(.72+e,.72-e,x));
 if(!top){let q=vec2f(u*ROUND*ARC,(c-.36)*CHORD);let r=length(q);let bars=smoothstep(-.1,.1,sin(q.y*26.)+.55+q.y*1.3);k=mix(k,S.col[2].rgb,smoothstep(.52+f,.52-f,r)*max(bars,step(q.y,0.)));}return k;}
@fragment fn fsSail(o:VO)->FO{if(gone(o)||distance(F.cam.xyz,o.w)<2.4){discard;} /* whoever flies into the wing of another one looks through it */let n=u32(o.sd.x+.5);let V=normalize(F.cam.xyz-o.w);let L=F.sun.xyz;let E=F.sunE.rgb;near_(F.brd.x,.5);let u=o.a.x;let c=o.a.y;let s=o.a.z;let P=o.w;let fr=frameOf(P,normalize(o.n),vec2f(u,c));
 var N=normalize(o.n);let small=o.a.w>.5;var alb=SL[n].col[2].rgb;var dark=0.;var seam=0.;var thick=0.;let cell=(u*.5+.5)*CELLS;let f=fract(cell);let px=max(fwidth(cell),1e-4);let e1=max(fwidth(c+.34*abs(u)),.004);let e2=max(fwidth(length(vec2f(u*ROUND*ARC,(c-.36)*CHORD))),.004);
 if(!small){alb=dye(n,u,c,s>.5,e1,e2);let near=1.-smoothstep(.12,.5,px);let rib=min(f,1.-f);
  // round between two ribs, puckered along the stitches, a little crumpled everywhere. finer than a dot it is left out
  let bow=(f-.5)*2.;let full=o.sd.y;let wr=(vn2(vec2f(u*130.,c*19.))-.5)*.10+(vn2(vec2f(u*52.+c*30.,c*8.))-.5)*.12;let pk=sin(c*165.+vn2(vec2f(u*96.,c*27.))*4.)*smoothstep(.14,.0,rib)*.10;
  N=normalize(N+(fr[0]*(bow*abs(bow)*.62*full+wr)+fr[1]*(pk+wr*.7))*near);
  seam=max(smoothstep(.035+px,.015,rib)*near,smoothstep(.006,.002,min(min(abs(c-.24),abs(c-.55)),abs(c-.82)))*near);
  dark=smoothstep(.02,.004,c)*smoothstep(.06,.16,rib)*smoothstep(.02,.10,min(s,1.-s))*full;thick=smoothstep(0.,.18,c)*smoothstep(1.,.3,c)*full;}
 if(dot(N,V)<0.){N=-N;}alb=mix(alb*(1.-.26*seam),vec3f(.010),dark);let nl=dot(N,L);let sh=shadowW(P,N,noiseT(o.p.xy),6,1.);
 // the sun through the cloth: warmer than on it, darker where a rib or a seam lies behind, and strongest looking toward the sun
 let wall=abs(fract(cell+.5+dot(fr[0],L)*.6*thick)-.5);let ribs=smoothstep(.20,.03,wall)*thick*step(s,.5);let lobe=1.+1.4*pow(sat(dot(-V,L)),5.);let thr=E*(alb*.79+sqrt(alb)*.21)*vec3f(1.,.92,.81)*sat(-nl)*.15*lobe*(1.-.55*max(seam,ribs*.8))*(1.-dark)*sh;
 let am=alb*env(N,0)*(1.-.35*dark);let lit=alb/PI*sat(nl)*E*sh+thr+am+sunSpec(N,V,L,.55,vec3f(.03))*E*sh*(1.-dark);var fo:FO;fo.v=vel(o,.985,shr(am,lit));fo.c=vec4f(fog(lit,P),1.);return fo;}
@fragment fn fsCord(o:VO)->FO{let n=u32(o.sd.x+.5);if(gone(o)||SL[n].col[1].w>noiseT(o.p.xy+7.)||max(o.sd.y,.22)<ign(o.p.xy+f32(u32(F.t.w)%8u)*5.588)){discard;}near_(F.brd.x,.5);let V=normalize(F.cam.xyz-o.w);let L=F.sun.xyz;let E=F.sunE.rgb;let N=normalize(o.n);var alb=vec3f(.035,.040,.050);if(o.a.z>2.5&&o.a.z<3.5){alb=mix(SL[n].col[0].rgb,vec3f(.4),smoothstep(.3,.9,o.a.x));}else if(o.a.z>3.5&&o.a.z<4.5){alb=mix(vec3f(.030,.032,.038),SL[n].col[0].rgb,smoothstep(.62,.66,abs(o.a.x-.05)));}else if(o.a.z<2.5){alb=mix(alb,vec3f(.30,.29,.27),smoothstep(.2,.7,o.a.x));}else if(o.a.z>5.5){alb=mix(mix(SL[n].col[0].rgb*.8,vec3f(.42,.43,.45),smoothstep(.06,.045,min(o.a.x,1.-o.a.x))),vec3f(.030),smoothstep(.70,.80,abs(o.a.y))*.6);}
 let sh=shadowW(o.w,N,noiseT(o.p.xy),4,1.);let am=alb*env(N,0);let c=alb/PI*E*(sat(dot(N,L))+.35*pow(sat(dot(-V,L)),6.))*sh+am;var fo:FO;fo.v=vel(o,.985,shr(am,c));fo.c=vec4f(fog(c,o.w),1.);return fo;}
`;
// the shade of a wing on the ground, without a map: from the ground toward the sun, where does that line cross the round sheet the wing lies on. two wings, where the cars of a road would be (F.carB, F.carC): place and how open, then its turn. goes into COMMON; times the sun's light in whatever draws ground. after Thin Air (parasol.ts), used with permission
export const SHADE=/*wgsl*/`
fn sailOne(P:vec3f,at:vec4f,q:vec4f)->f32{if(at.w<=.01){return 0.;}let iq=vec4f(q.x,-q.yzw);let t0=2.*cross(iq.yzw,P-at.xyz);let p=P-at.xyz+iq.x*t0+cross(iq.yzw,t0);let t1=2.*cross(iq.yzw,F.sun.xyz);let l=F.sun.xyz+iq.x*t1+cross(iq.yzw,t1);return sailCut(p.x,p.y,p.z,l.x,l.y,l.z,at.w);}
fn sailS(P:vec3f)->f32{return 1.-.88*max(sailOne(P,F.carB[0],F.carB[1]),sailOne(P,F.carB[2],F.carC[0]));}
`;
export const CUT=/*wgsl*/`
fn sailCut(px:f32,py:f32,pz:f32,lx:f32,ly:f32,lz:f32,open:f32)->f32{let z0=pz-${(WING.high-WING.round).toFixed(3)};let a=max(lx*lx+lz*lz,1e-5);let b=px*lx+z0*lz;let R=${(WING.round+.07).toFixed(3)};let root=b*b-a*(px*px+z0*z0-R*R);if(root<=0.){return 0.;}var best=0.;
 for(var i=0;i<2;i++){let t=(-b+sqrt(root)*(1.-2.*f32(i)))/a;if(t<.3){continue;}let x=px+lx*t;let y=py+ly*t;let z=z0+lz*t;let u=atan2(x,z)/(${WING.arc}*max(open,.05));let ch=${WING.chord}*sqrt(max(1.-.86*u*u,.02));let c=.30-(y+.32*u*u)/ch;
  let n=max(abs((lx*x+lz*z)/R),.12);let lean=clamp(ly/n*.15/ch,-.5,.5);let lo=min(c,c+lean);let hi=max(c,c+lean);let blur=(t*.0047+.02)/n;let e=blur/ch;let w=blur/${(WING.round*WING.arc).toFixed(3)};
  best=max(best,smoothstep(0.,.5*a,root)*smoothstep(-e,e,hi)*smoothstep(-e,e,1.-lo)*smoothstep(-w,w,1.-abs(u)));}return best;}
`;
