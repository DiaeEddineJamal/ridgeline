// The land far off: real mountains to the horizon, and what lies between the few points of the land that was there before.
//   PICTURES(road, how)            the pictures that say how the ground lies between the points: the last ones of tGN (main.js). how: 0 none (Low, phones), 1 all
//   farther(label, text, road, how) goes last in finish.js: ribs and paint of the far land (fsFar), the mountains beyond it (fsFarther), and no more silhouettes in the sky
//   country(X)                     main.js: puts the mountains among what is drawn. they come once the ride can begin, a slice at a time, and are drawn from then on
// far.bin and rel_0..2.jpg of a road are made by build/roads/far.mjs: heights of Copernicus GLO-30 and GLO-90 for the Moroccan roads, mountains of our own for coast and canyon. ?far=0 leaves all of it out
import {Heap} from './see.js';
// from how many metres off the middle of the road (MIDDLE of its run file) the new land takes the place of the old
export const FROM={khenifra:3300,agadir:3300,taghazout:3500,canyon:4300,coast:5800};
const MID={khenifra:[1500,1500],agadir:[1500,1500],taghazout:[1500,1500],canyon:[1300,-700],coast:[190,-580]},f=(v,n=3)=>Number(v).toFixed(n),v3=a=>`vec3f(${a.map(x=>f(x)).join()})`;
const off=()=>typeof location!=='undefined'&&/[?&#]far=0/.test(location.search+location.hash);
export const PICTURES=(road,how)=>FROM[road]&&how&&!off()?['rel_0.jpg','rel_1.jpg','rel_2.jpg']:[];
// the four suns of a road as they stand, east and north: day, morning, evening, night (the moon). for each of them every point knows how far it stands above the hills before it
const SUNS={khenifra:[[-.900,-.363],[.914,-.297],[-.933,-.340],[.927,.301]],agadir:[[-.978,-.137],[.961,-.135],[-.991,-.104],[.981,-.086]],taghazout:[[-.924,-.336],[.949,-.202],[-.967,-.241],[-.853,-.492]],canyon:[[.511,.851],[.857,-.456],[.514,.856],[-.561,.801]],coast:[[.511,.851],[.859,-.457],[.514,.856],[.337,.925]]};
// ---------- the paint of far land, from how it lies: low and level, on slopes turned from the sun, on steep and on high ground. P: where, N: which way it faces, b: how far it stands out (0 to 1, half is level), d: how far off
const PAINT={
 // Middle Atlas: cedars and holm oak on slopes that look north, meadows and red earth low down, grey limestone where it is steep or high
 khenifra:`let al=P.z+150.;let st=1.-N.z;let nr=N.y*.85+N.x*.25;let k=smoothstep(-.10,.20,nr*1.6+(n1-.5)*.95+(n2-.5)*.45-.10)*smoothstep(850.,1250.,al)*smoothstep(2350.,1900.,al+(n1-.5)*500.);
  var c=mix(vec3f(.300,.215,.120),vec3f(.235,.200,.105),n1);c=mix(c,vec3f(.330,.185,.105),smoothstep(.55,.75,n2)*.6*smoothstep(1500.,1000.,al));c=mix(c,vec3f(.335,.300,.245)*(.86+.28*n2),smoothstep(.10,.26,st+(b-.5)*.22+smoothstep(1700.,2500.,al)*.13+(n2-.5)*.08));c=mix(c,vec3f(.052,.068,.040)*(.75+.6*n2),k*.88);return c;`,
 // High Atlas and Anti-Atlas: ochre and pink-grey, dark dots of argan and thuya low down, pale limestone high up
 agadir:`let al=P.z+150.;let st=1.-N.z;let nr=N.y*.8+N.x*.3;var c=mix(vec3f(.360,.262,.165),vec3f(.300,.232,.158),n1);c=mix(c,mix(vec3f(.300,.200,.140),vec3f(.345,.300,.240),smoothstep(700.,1900.,al+(n1-.5)*700.)),smoothstep(.07,.24,st+(b-.5)*.24+(n2-.5)*.10));c=mix(c,vec3f(.088,.092,.055),.62*smoothstep(.02,.42,nr+(n1-.5)*.7+(n2-.5)*.5)*smoothstep(2300.,1300.,al)*smoothstep(-20.,120.,al));return c;`,
 // red and cream beds, one over the other to the horizon, rubble at the foot of the walls, dusty tops
 canyon:`let st=1.-N.z;let q2=P.xy-vec2f(1300.,-700.);let h=P.z+dot(q2,q2)/14.64e6+.020*P.x-.014*P.y+(b-.5)*10.;let u=h/118.;let q=fract(u);let i=floor(u);let w=fract(sin(i*12.9)*437.);let r=vn2(vec2f(h/13.+i*7.,dot(P.xy,vec2f(.0016,.0011))));
  // the walls: rust red, every third one capped with cream, thin dark seams. below them rubble of the same colour, paler
  var wall=mix(vec3f(.360,.135,.052),vec3f(.455,.200,.085),w);wall=mix(wall,vec3f(.600,.400,.240),smoothstep(.66,.72,q)*step(.45,w));wall*=mix(1.,.62+.62*r,smoothstep(16000.,5000.,d));
  let floor_=mix(vec3f(.420,.255,.140),vec3f(.335,.225,.130),n1);var c=mix(floor_,vec3f(.135,.128,.078),.62*smoothstep(.46,.66,n2*.6+n1*.4)*smoothstep(.12,.04,st));c=mix(c,mix(floor_,wall,.55),smoothstep(.03,.12,st));return mix(c,wall,smoothstep(.13,.30,st+(b-.5)*.08));`,
 // dry grass on the crests, scrub in the folds and on shaded slopes, tan rock
 coast:`let st=1.-N.z;let nr=N.x*-.5-N.y*.7;var c=mix(vec3f(.330,.245,.115),vec3f(.265,.205,.105),n1);c=mix(c,vec3f(.320,.255,.185)*(.8+.4*n2),smoothstep(.20,.40,st+(b-.5)*.30));c=mix(c,mix(vec3f(.060,.070,.036),vec3f(.105,.100,.054),n2),.85*smoothstep(-.05,.40,nr*.9+(.5-b)*.9+(n1-.5)*.9+(n2-.5)*.4+.12));return c;`};
PAINT.taghazout=PAINT.agadir;
// ribs: how much steeper the slopes of the pictures count for the light than they are. deep: light and dark of hollows and crests. gain: how bright the paint is. air: how much of the haze of finish.js lies before land six kilometres off and twenty: all of it would leave little of its colour
const LOOK={khenifra:{gain:.92,deep:.80,ribs:1.30,air:[.78,.80]},agadir:{gain:.86,deep:.80,ribs:1.40,air:[.80,.76]},taghazout:{gain:.86,deep:.80,ribs:1.40,air:[.80,.76]},canyon:{gain:.40,deep:.85,ribs:1.25,air:[.50,.62]},coast:{gain:.80,deep:.80,ribs:1.35,air:[.78,.80]}};
export const farther=(label,s,road,how)=>{if(label!=='world'||!FROM[road]||off())return s;const L=LOOK[road],[mx,my]=MID[road],swap=(a,b)=>{const k=s.split(a).length-1;if(k!==1)throw new Error(`farther (${road}): ${k} times in the shaders, wanted once: `+a.slice(0,90));s=s.replace(a,()=>b)};
  // where the land itself reaches to the horizon nothing is drawn into the sky any more
  s=s.replace(/\{let e_=el\*57\.2958;if\(e_<[\d.-]+\)\{let z_=atan2/,m=>m.replace(/if\(e_<[\d.-]+\)/,'if(e_<-1.)'));
  const sat=s.includes('fn above(')&&/P\.xy|p-1500/.test(s),reach=+(/clamp\(\(p-1500\.\)\/([\d.]+)\+\.5/.exec(s)?.[1]||0)/2;
  if(how){swap('{let fr_=smoothstep(900.,2600.,d);',`{let rk_=smoothstep(170.,560.,d)*select(1.,0.,stk);if(rk_>0.){let rl_=ribs_(P.xy,px);N=normalize(mix(N,normalize(vec3f(-rl_.xy,1.)),rk_*rl_.w));alb*=mix(1.,mix(${f(1-L.deep)},${f(1+L.deep*.62)},rl_.z),rk_*rl_.w);${sat?'':`let fk_=smoothstep(1100.,4200.,d)*select(.8,0.,stk);if(fk_>0.){alb=mix(alb,land_(P,N,rl_.z,d),fk_);rock*=1.-fk_;}`}}}{let fr_=.20*smoothstep(900.,2600.,d);`)}
  // Low: without the pictures. the canyon goes over into the colour of what lies behind, in one step that costs nothing
  else if(road==='canyon')swap('{let fr_=smoothstep(900.,2600.,d);','alb=mix(alb,vec3f(.300,.140,.070)+alb*.25,smoothstep(1300.,4200.,d)*.75);{let fr_=smoothstep(900.,2600.,d);');
  swap('let fg=fog(c,select(o.w,vec3f(o.w.xy,-150.),stk));','let fg=mix(c,fog(c,select(o.w,vec3f(o.w.xy,-150.),stk)),select(air_(d),1.,stk));');
  return s+`
fn air_(d:f32)->f32{return mix(mix(mix(1.,${f(L.air[0])},smoothstep(900.,6000.,d)),${f(L.air[1])},smoothstep(6000.,20000.,d)),1.,F.wx[1].x);}
// what the ground does between the points of its net, at p, for a dot px metres wide: xy its slope to the east and north, z how far it stands out, w how surely that is known
${how?`fn ribs_(p:vec2f,px:f32)->vec4f{let q=p-vec2f(${f(mx,1)},${f(my,1)});let n=f32(textureDimensions(tGN).x);let k=i32(textureNumLayers(tGN))-3;let e=max(abs(q.x),abs(q.y));var t=vec3f(.5);let l=log2(max(px*n,1.))-.4;if(e<4000.){t=textureSampleLevel(tGN,sL,q/8192.+.5,k,max(l-13.,0.)).rgb;}
 if(e>3500.){var u:vec3f;if(e<18200.){u=textureSampleLevel(tGN,sL,q/36864.+.5,k+1,max(l-15.17,0.)).rgb;}if(e>17300.){u=mix(u,textureSampleLevel(tGN,sL,clamp(q/147456.+.5,vec2f(0.),vec2f(1.)),k+2,max(l-17.17,0.)).rgb,smoothstep(17300.,18200.,e));}t=mix(t,u,smoothstep(3500.,4000.,e));}return vec4f((t.xy-.502)*${f(4*L.ribs)},t.z,1.);}`:''}
fn land_(P:vec3f,N:vec3f,b:f32,d:f32)->vec3f{let n1=${how?'vn2(P.xy*.00125+7.)*.6+vn2(P.xy*.0041+3.)*.4':'vn2(P.xy*.0021+7.)'};let n2=${how?'mix(.5,vn2(P.xy*.0125+11.),smoothstep(26000.,7000.,d))':'.5'};${how?PAINT[road]:PAINT[road].replace('let st=1.-N.z;',road==='canyon'?'let st=(1.-N.z)*2.4+.06;':'let st=(1.-N.z)*1.9;')/* few points, so gentler slopes */}}
const FAR_S=array<vec2f,4>(${SUNS[road].map(q=>`vec2f(${q.map(x=>f(x)).join()})`).join()});
@fragment fn fsFarther(o:VO)->FO{let V=normalize(F.cam.xyz-o.w);let L=F.sun.xyz;let E=F.sunE.rgb;let P=o.w;let d=distance(F.cam.xyz,P);let px=d*F.cR.w*F.cF.w;near_(F.brd.x,.5);var N=normalize(o.n);var b=.5;
 ${how?'let rl=ribs_(P.xy,px);N=normalize(vec3f(-rl.xy,1.));b=rl.z;':''}
 var alb=land_(P,N,b,d)*${f(L.gain)};${sat?`let e=max(abs(P.x-1500.),abs(P.y-1500.));if(e<${f(reach*.97,1)}){alb=mix(alb,above(P.xy),smoothstep(${f(reach*.97,1)},${f(reach*.72,1)},e)*.85);}`:''}
 ${how?`alb*=mix(${f(1-L.deep)},${f(1+L.deep*.62)},b);`:''}
 // how far the sun stands above the hills before this place: of the four that are known the one that shines now
 let l=normalize(L.xy);var m=0.;var best=-2.;for(var i=0;i<4;i++){let k=dot(l,FAR_S[i]);if(k>best){best=k;m=o.a[i];}}
 let sh=smoothstep(-.30,.50,m)${s.includes('fn cloudS(')?'*cloudS(P)':''};let ao=o.l.w*${how?'mix(.72,1.12,b)':'1.'};let up=env(N,0);
 var c=alb*(E/PI*sat(dot(N,L))*sh+up*ao+E*(.045*(1.-N.z)*max(L.z,.12)*sh));
 var fo:FO;fo.v=vel(o,1.,0.);fo.c=vec4f(mix(c,fog(c,P),air_(d)),1.);return fo;}`};
// ---------- far.bin, deflated: ten numbers (64 bit: kind, points, places in the fine list, in the coarse one, then for the two sheets west and south end and size of a cell), then column by column: where a point lies on its sheet (column x 2 + which sheet, row), its height, which way it faces, how much sky it has, the four suns, and the two lists of triangles
const N2=2048,ROW=12;
const breathe=()=>new Promise(g=>setTimeout(g,4));
async function open(file,coarse,slow){const R=new Blob([file]).stream().pipeThrough(new DecompressionStream('deflate')),b=new Uint8Array(await new Response(R).arrayBuffer()),[kind,nv,nf,nc,ax,ay,ac,bx,by,bc]=new Float64Array(b.buffer.slice(0,80));if(kind!==1)throw new Error('far.bin is of another kind');
  let at=80,t=performance.now();const rest=async()=>{if(slow&&performance.now()-t>2.5){await breathe();t=performance.now()}},c16=async()=>{const o=new Uint16Array(nv);let v=0;for(let i=0;i<nv;i++){v=v+(b[at+i]|b[at+nv+i]<<8)&65535;o[i]=v}at+=nv*2;await rest();return o},c8=async S=>{const o=new S(nv);let v=0;for(let i=0;i<nv;i++){v=v+b[at+i]&255;o[i]=v}at+=nv;await rest();return o};
  const px=await c16(),py=await c16(),pz=await c16(),nx=await c8(Int8Array),ny=await c8(Int8Array),ao=await c8(Uint8Array),m=[];for(let q=0;q<4;q++)m.push(await c8(Int8Array));
  const V=new Float32Array(nv*ROW),H=new Uint16Array(V.buffer),half=x=>{const e=Math.floor(Math.log2(Math.max(x,1e-3)));return e+15<<10|Math.min(1023,Math.round((x/2**e-1)*1024))};
  for(let i=0;i<nv;i++){const o=i*ROW,s=px[i]&1,c=s?bc:ac,x=nx[i]/127,y=ny[i]/127;V[o]=(s?bx:ax)+((px[i]>>1)+.5)*c;V[o+1]=(s?by:ay)+(py[i]+.5)*c;V[o+2]=pz[i]/8-2000;V[o+3]=x;V[o+4]=y;V[o+5]=Math.sqrt(Math.max(.01,1-x*x-y*y));for(let q=0;q<4;q++)V[o+6+q]=m[q][i]/32;for(let q=0;q<4;q++)H[(o+10)*2+q]=half(ao[i]/255);if(!(i&4095))await rest()}
  const list=async(n,all)=>{let top=0;const I=new Uint32Array(n);for(let i=0;i<n;i++){const d=b[at+i]|b[at+n+i]<<8|b[at+n*2+i]<<16;let v;if(all){v=top-d;if(v===top)top++}else v=top=top+d&16777215;I[i]=v;if(!(i&16383))await rest()}at+=n*3;return I};const fine=await list(nf,true),low=await list(nc);return{V,I:coarse?low:fine,rest}}
// the bunches of a list that lies in order already (see.js, Heap): only their bounds are worked out
async function bunches(I,V,rest){const h=Object.create(Heap.prototype),n=I.length,S=1536,nb=Math.ceil(n/S);h.index=I;h.nb=nb;h.B=new Float32Array(nb*4);for(let q=0;q<nb;q++){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=q*S;i<Math.min(n,(q+1)*S);i++){const o=I[i]*ROW;for(let a=0;a<3;a++){const v=V[o+a];if(v<lo[a])lo[a]=v;if(v>hi[a])hi[a]=v}}h.B.set([(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2,Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2+.05],q*4);await rest()}return h}
// D, BU: the card. world: what is drawn. road, how. load(name, kind). points(item): the points of a surface that is drawn already, or null. gives back start(slow), to be called when the ride can begin
export const country=({D,BU,world,road,how,load,points})=>{if(!FROM[road]||off())return null;const send=(a,use)=>{const b=D.createBuffer({size:Math.max(48,a.byteLength),usage:use|BU.COPY_DST});return b},void_=send(new Float32Array(12),BU.VERTEX),none=send(new Uint32Array(3),BU.INDEX),me={name:'farther',cut:null,vb:void_,ib:none,n:0,fs:'fsFarther',shadow:false,near:false,far:200,back:12};world.push(me);const file=load('far.bin','arrayBuffer_');file.catch(()=>{});
  const fill=async(a,use,rest)=>{const b=send(a,use),P=262144,u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let o=0;o<u.length;o+=P){D.queue.writeBuffer(b,o,u,o,Math.min(P,u.length-o));await rest()}return b};
  return async slow=>{try{const{V,I,rest}=await open(await file,!how,slow),cut=await bunches(I,V,rest),vb=await fill(V,BU.VERTEX,rest),ib=await fill(I,BU.INDEX,rest);
      // the old land ends where the new begins
      const[mx,my]=MID[road],R=FROM[road]**2,next=[];for(const w of world)if(/^(far|lee_far)$/.test(w.name)&&w.cut){const Q=points(w);if(!Q)continue;const J=w.cut.index,o=new Uint32Array(J.length);let n=0;for(let i=0;i<J.length;i+=3){const a=J[i]*ROW,b=J[i+1]*ROW,c=J[i+2]*ROW;if(((Q[a]+Q[b]+Q[c])/3-mx)**2+((Q[a+1]+Q[b+1]+Q[c+1])/3-my)**2<R){o[n++]=J[i];o[n++]=J[i+1];o[n++]=J[i+2]}if(!(i&16383))await rest()}if(n===J.length)continue;const l=o.slice(0,n);next.push([w,await bunches(l,Q,rest),await fill(l,BU.INDEX,rest)])}
      // trees that stood on it go with it
      for(const w of world)if(/^far_/.test(w.name)&&w.raw&&w.ball){const F=new Float32Array(w.raw.buffer,w.raw.byteOffset,w.raw.length);for(let i=0;i<w.ni;i++)if((F[i*7]-mx)**2+(F[i*7+1]-my)**2>R){w.ball.set([0,0,-1e7,0],i*4);F[i*7+3]=0;D.queue.writeBuffer(w.inst,i*28,F,i*7,4)}}
      for(const[w,c,b]of next){w.cut=c;w.ib=b;w.n=c.index.length}Object.assign(me,{vb,ib,cut,n:I.length})}catch(e){console.warn('the land far off',e)}}};
