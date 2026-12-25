// Snow in the air: what the ski throws up, what hangs behind him, what the wind drags over the slope, and what falls. after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: how much is thrown, how big it is and how it thins out come from its spray.ts, wake.ts and flurry.ts
// A speck is written once, when it is born, and never touched again: where it is now follows from where and when it began (at, below, and the same in WGSL). so ten thousand of them cost the script nothing, only the new ones are sent to the card
//   sixteen numbers each: place, second of birth | speed, size | how thick a cloud it is part of, life, dice, kind | height of the snow there, its slope along x and y, drag
//   kind 0: a grain that flies and falls. 1: dust that hangs in the air. 2: a veil the wind drags along the ground. 3: a clod, heavy, that falls and lies there (thickness is then the second it comes down). 4: a tuft, snow that still clings together (tufts.js): these make the body of the spray
// how much is thrown comes from what the edge digs out of the snow (dug): so many cubic metres a second, and all the rest follows from that
const{sin,cos,min,max,abs,hypot,exp,pow,sqrt,random}=Math,PI=Math.PI,mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>min(b,max(a,x)),sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},rnd=(a,b)=>a+(b-a)*random();
export const N=16;
// by level (quality.js): how many puffs of dust, tufts, clods and grains there may be (what is thrown keeps to that), rate: how much is shed and thrown up by a landing, flakes in the air, veils a second, most: how many times over all of it may cover the picture, and whether it throws a shade on the snow
export const SNOW={low:{mist:110,tuft:200,clod:24,grain:560,rate:0.28,most:1.2,flakes:260,veils:0,shade:false},
  medium:{mist:420,tuft:640,clod:120,grain:2400,rate:0.55,most:2.4,flakes:900,veils:24,shade:false},
  high:{mist:1300,tuft:2800,clod:360,grain:7000,rate:1,most:4,flakes:2200,veils:60,shade:true},
  ultra:{mist:2200,tuft:4600,clod:700,grain:13000,rate:1.7,most:6,flakes:3800,veils:100,shade:true}},
  PHONE={low:{mist:60,tuft:110,clod:0,grain:300,rate:0.16,most:0.8,flakes:160,veils:0,shade:false},
  medium:{mist:120,tuft:220,clod:20,grain:700,rate:0.28,most:1.2,flakes:260,veils:0,shade:false},
  high:{mist:200,tuft:360,clod:40,grain:1300,rate:0.42,most:1.6,flakes:500,veils:12,shade:false},
  ultra:{mist:320,tuft:560,clod:90,grain:2600,rate:0.6,most:2.2,flakes:800,veils:20,shade:false}};
export const FALL=.35;const G=9.81,heavy=r=>clamp(G/(3*sqrt(r/.0005)),.6,2.6);   // FALL: how fast mist sinks, metres a second. heavy: how much the air holds a grain back; one of 2 mm ends up falling at 6 m/s, one of 8 mm at 12
// ---------- where it is after t seconds, and how big: the one place that knows (the WGSL says the same). slowed by the air toward the wind's own speed, and pulled down until it falls as fast as it ever will. for mist the drag sets in over the first third of a second, or the sheet would stop dead at the ski
export const eased=t=>{const e=.35;return t<e?t*t*t/(e*e)*(1-t/e/2):t-e/2};
export const at=(d,o,t,w)=>{const k=d[o+15],soft=d[o+11]>.5&&d[o+11]<2.5,e=soft?eased(t):t,q=(1-exp(-k*e))/k,z=soft?-FALL:-G/k;const X=[0,1,2].map(j=>{const u=j===2?z:w[j]*(soft?1:.6);return d[o+j]+d[o+4+j]*(t-e)+u*e+(d[o+4+j]-u)*q});const g=d[o+12]+d[o+13]*(X[0]-d[o])+d[o+14]*(X[1]-d[o+1])+.012;return{x:X,ground:g,down:X[2]<g}};
// a tuft comes apart as it flies: fast at first, then slowly
export const wide=(d,o,t)=>{const k=d[o+11],r=d[o+7];return k>3.5?r*(1+1.7*(1-exp(-t/.30)))+.10*t:k>2.5||k<.5?r:k>1.5?r*(1+.55*t):r+.16*t+.13*(1-exp(-t/.4))};
// ---------- how much snow the board digs out, m3 a second. q: speed, lean: radians, slip: m/s it goes sideways over the snow, load: m/s2 it presses with to the side, deep: 0 groomed to 1 loose, ice, depth: metres it lies in the snow
//   groove: how deep the edge reaches down. cut: what the running edge lifts out of it. push: what the whole length of the board shoves aside as it slips. flat: what the nose parts when he goes straight
//   much: 0 to 1.7, how much that looks like. ten times the snow is not ten times the picture. broad: 0 it cuts, 1 it stands across
export const dug=q=>{const bite=sin(min(abs(q.lean),1.1)),g=min(q.load,26)/G,firm=1-.88*(q.ice||0),lies=q.deep*(q.depth||0),groove=(.006+.020*g)*bite*firm+.9*lies*(.2+.8*bite),cut=q.speed*(.05+.09*bite)*groove,push=q.slip*1.2*(groove+.012*min(g,1.5)*firm),flat=q.speed*.25*(.0011*firm+.05*lies),all=cut+push+flat;
  return{bite,g,groove,cut,push,flat:flat/max(all,1e-6),all,much:clamp(1.12*sqrt(all)-.04,0,1.7),broad:sst(.12,.62,q.slip/max(q.speed,2))}};
export class Ring{constructor(n){this.n=n;this.d=new Float32Array(n*N);this.d.fill(-1e3);for(let i=0;i<n;i++)this.d[i*N+9]=.001;this.head=0;this.from=0;this.fresh=0}
  put(p,t,v,r,mass,life,kind,gz,sx,sy,k){const d=this.d,o=this.head*N;d[o]=p[0];d[o+1]=p[1];d[o+2]=p[2];d[o+3]=t;d[o+4]=v[0];d[o+5]=v[1];d[o+6]=v[2];d[o+7]=r;d[o+8]=mass;d[o+9]=life;d[o+10]=random();d[o+11]=kind;d[o+12]=gz;d[o+13]=sx;d[o+14]=sy;d[o+15]=k;this.head=(this.head+1)%this.n;this.fresh=min(this.n,this.fresh+1)}
  // only what is new goes to the card: one piece, or two when it runs over the end
  send(D,buf){const n=this.fresh;if(!n)return;const a=(this.head-n+this.n)%this.n,m=min(n,this.n-a);D.queue.writeBuffer(buf,a*N*4,this.d,a*N,m*N);if(m<n)D.queue.writeBuffer(buf,0,this.d,0,(n-m)*N);this.fresh=0}
  shift(v){for(let o=0;o<this.d.length;o+=N){this.d[o]-=v[0];this.d[o+1]-=v[1];this.d[o+2]-=v[2];this.d[o+12]-=v[2]}this.fresh=this.n;}}
export class Powder{
  constructor(L){this.L=L;this.mist=new Ring(L.mist);this.tuft=new Ring(L.tuft);this.clod=new Ring(max(1,L.clod));this.grain=new Ring(L.grain);this.rings=[this.mist,this.tuft,this.clod,this.grain];this.last=new Map();this.owe={};this.lim=.62;this.wind=[1.4,.9,0];this.big=pow(1700/L.tuft,.33);this.want=0;this.room=1}
  clear(){for(const r of this.rings){r.d.fill(-1e3);r.fresh=r.n}this.last.clear();this.owe={}}
  many(k,x){const n=this.owe[k]=(this.owe[k]||0)+x,m=Math.floor(n);this.owe[k]-=m;return m}
  // t: the clock, dt: this picture. q: who throws it, made by thrower below: {id, a: the nose end of the edge that cuts, b: its tail end (both on the snow), v: speed [x,y,z], out: the way the snow is thrown, away from the edge, axis: along the board, up: straight up from the snow,
  //   speed, lean, slip, load, deep, ice, depth: as in dug, gz: height of the snow, sx, sy: its slope, far: metres to the camera, own}. gives back how much there is of it
  ride(t,dt,q){const{mist,tuft,clod,grain,L}=this,was=this.last.get(q.id),A=q.a,B=q.b,now=dug(q),st={a:A,b:B,t,o:q.out,much:now.much,broad:now.broad,flat:now.flat};this.last.set(q.id,st);if(!was||hypot(A[0]-was.a[0],A[1]-was.a[1])>4||dt<=0){st.much=0;return 0}
    // it follows the edge within a twentieth of a second: at once, but no jump
    const k=1-exp(-22*dt);for(const n of['much','broad','flat'])st[n]=was[n]+(now[n]-was[n])*k;
    const{much,broad,flat}=st,{bite,g}=now,ice=q.ice||0,deep=q.deep,pace=sst(3,20,q.speed),away=(q.own?1:.8)/(1+(q.far/28)**2)**.5;this.want+=much*away;if(much<.004)return 0;
    // how it leaves the edge: aside by the speed of the cut and by how fast the board slips, up by how hard he presses. nearly half of his own speed goes along with it, or it would be gone before anybody sees it
    const O=(.9+.17*q.speed*bite+.72*q.slip)*(1-.35*flat),U=(.75+2.6*g*bite+.15*q.slip+5.4*deep*pace*(.35+.65*bite))*(1-.5*ice);
    // the board ran from there to here within this picture. where it cuts, most comes from its tail half, where it stands across from all of its length, and going straight from both sides of the nose
    const born=(u,w)=>[0,1,2].map(j=>{const x=mix(was.a[j],A[j],u),y=mix(was.b[j],B[j],u);return mix(y,x,w)});
    // it comes in clots, not evenly: along the way he has gone there is much here and little there, and it stands high here and low there
    const h1=x=>{const y=sin(x*12.9898)*43758.5453;return y-Math.floor(y)},wave=x=>{const i=Math.floor(x),f=x-i;return mix(h1(i),h1(i+1),f*f*(3-2*f))},clot=p=>{const s=p[0]*.8+p[1]*.6;return .62*wave(s*1.5)+.38*wave(s*4.3+40)};
    // what the nose parts goes low to both sides, or it would fly in his face
    // one of them. fast: how much it is thrown, against the tufts. keep: how much of his speed it takes along
    const one=(fast,high,keep,h)=>{const u=random(),nose=random()<flat,side=nose&&random()<.5?-1:1,w=nose?rnd(.86,1.04):random()<broad?rnd(.02,.98):.80*pow(random(),1.35),p=born(u,w),c=clot(p);if(random()>.38+.75*c)return null;
      const o=(nose?.7+.035*q.speed:O)*fast*(1.14-.42*h)*rnd(.82,1.15),z=(nose?.7+.9*deep*pace:U)*high*(.16+.84*h)*mix(.55,1.18,c)*rnd(.85,1.1),fan=broad*(w-.5)*4.4+rnd(-.35,.35),j=.18+.25*much;
      return{u,p,c,v:[0,1,2].map(k=>q.v[k]*keep+q.out[k]*o*side+q.up[k]*z+q.axis[k]*fan+rnd(-j,j))}};
    const go=(name,ring,a,f)=>{if(ring.n<2)return;for(let n=this.many(name+q.id,dt*a*away*this.room);n>0;n--)f(ring)},put=(ring,x,r,mass,life,kind,K,lift)=>ring.put([x.p[0]+q.up[0]*lift,x.p[1]+q.up[1]*lift,x.p[2]+q.up[2]*lift],t-dt*(1-x.u),x.v,r,mass,life,kind,q.gz,q.sx,q.sy,K),soft=(1-ice)**2;
    go('t',tuft,L.tuft*.82*pow(much,.75)*soft,r=>{const h=pow(random(),.7),x=one(1.25,1,rnd(.32,.50)+.12*h+.08*deep,h);if(!x)return;const s=(.030+.066*random()**2)*(.75+.45*much+.35*deep)*(1.12-.40*h)*this.big;put(r,x,s,rnd(.5+.18*deep,.98)*(.7+.3*min(1,much*1.6))*mix(.45,1.05,x.c)*(1-.4*flat),rnd(.50,.95)*(.72+.28*min(1.2,much))*(1+.12*deep),4,rnd(1.0,1.8),s*.4)});
    go('m',mist,L.mist*.32*min(1.8,pow(much,1.5)*(1+.5*deep))*pace*soft,r=>{const x=one(1,1.05,rnd(.34,.60),rnd(.5,1));if(!x)return;const s=(.05+.09*random())*(.8+.35*much)*this.big;put(r,x,s,(.0024+.0044*much)*(.5+random())*this.big**1.4,rnd(1.1,2.3),1,rnd(2.2,3.4),s*.6)});
    go('g',grain,L.grain*(.66*min(1.25,much)*(1-.45*ice)+.07*ice*bite*g),r=>{const h=random(),x=one(rnd(1,1.7),1.32,rnd(.30,.66),h);if(!x)return;const s=clamp(pow(random()+.0006,-.6)*.0012*(1+.4*deep+.7*ice),.0011,.0085);put(r,x,s,(.6+.6*random())*(1+2.4*ice),rnd(.7,1.25),0,heavy(s),.01)});
    // clods are too heavy to fly: they are pushed off the edge, tumble a little way and lie there
    go('c',clod,L.clod*.30*much*(1-.75*ice)*(.5+.5*broad),r=>{const x=one(.62,.52,rnd(.36,.62),random());if(!x)return;const s=(.005+.017*random()**2.2)*(1+.35*deep);put(r,x,s,0,rnd(2.2,3.4),3,.45,.01);this.rest(r)});
    return much*(1-.85*ice)}
  // when the clod that was put in last comes down: from then on it lies there
  rest(r){const d=r.d,o=(r.head+r.n-1)%r.n*N;let a=0,b=2;for(let i=0;i<14;i++){const t=(a+b)/2;if(at(d,o,t,this.wind).down)b=t;else a=t}d[o+8]=b;d[o+9]=max(d[o+9],b+1.4)}
  // he comes down: a skirt that runs out over the snow on all sides, and a gush that goes on ahead with him. k: metres a second, straight down
  land(t,p,v,k,q){const{mist,tuft,clod,grain,L}=this,K=sst(1.2,8,k)*(1+.5*q.deep),n=(1-.75*(q.ice||0))*(q.few??1)*(1+.4*q.deep);const go=(ring,m,f)=>{if(ring.n>1)for(let i=0;i<m;i++){const a=rnd(0,2*PI),skirt=random()<.72,s=(1.6+3.6*K)*rnd(.5,1.2),keep=skirt?rnd(.50,.78):rnd(.45,1.0),up=skirt?(.35+1.1*K)*rnd(.3,1):(.9+2.3*K)*rnd(.3,1.1),d=[cos(a),sin(a)],l=rnd(.1,.55);
        f(ring,[p[0]+d[0]*l,p[1]+d[1]*l,q.gz+.04],[v[0]*keep+d[0]*s,v[1]*keep+d[1]*s,v[2]*keep*.8+up])}},g=[q.gz,q.sx,q.sy];
    go(tuft,L.tuft*.13*K*n+5,(r,x,w)=>r.put(x,t,w,(.035+.055*random()**1.5)*(.8+.5*K)*this.big,rnd(.7,1),rnd(.55,1.1),4,...g,rnd(1.3,2.2)));go(mist,L.mist*.07*K*n+2,(r,x,w)=>r.put(x,t,w,(.07+.10*random())*this.big,(.003+.005*K)*(.5+random()),rnd(1.0,2.2),1,...g,rnd(2.4,3.6)));
    go(grain,L.grain*.11*K*n+16,(r,x,w)=>{const s=clamp(pow(random()+.0006,-.6)*.0013,.0012,.008);r.put(x,t,w,s,.6+.6*random(),rnd(.8,1.5),0,...g,heavy(s))});go(clod,L.clod*.14*K*n,(r,x,w)=>{r.put(x,t,w,(.005+.016*random()**2)*(1+.3*q.deep),0,rnd(2,3.2),3,...g,.45);this.rest(r)})}
  // snow that shakes off board and trousers once he is in the air: a second and a half of it, less and less
  shed(t,dt,p,v,since,gz){const k=1-since/1.5;if(k<=0)return;for(let n=this.many('s',dt*this.L.rate*150*k);n>0;n--)this.mist.put([p[0]+rnd(-.35,.35),p[1]+rnd(-.35,.35),p[2]+rnd(-.05,.1)],t-dt*random(),[v[0]*.86+rnd(-.5,.5),v[1]*.86+rnd(-.5,.5),v[2]*.9+rnd(-.6,.3)],rnd(.025,.07),.0025,rnd(.6,1.3),1,gz,0,0,rnd(2.4,3.6));for(let n=this.many('S',dt*this.L.rate*420*k);n>0;n--){const r=clamp(pow(random()+.0006,-.6)*.0013,.0012,.012);this.grain.put([p[0]+rnd(-.4,.4),p[1]+rnd(-.4,.4),p[2]+rnd(-.05,.05)],t-dt*random(),[v[0]*.97+rnd(-.4,.4),v[1]*.97+rnd(-.4,.4),v[2]+rnd(-.5,.2)],r,.8,rnd(.7,1.3),0,gz-60,0,0,heavy(r))}}
  // what the wind drags over the slope. spot(): somewhere on the snow round the camera, [x, y, z, slope x, slope y]. gusts run across it as waves, so that it streams here and lies still there
  veils(t,dt,spot,gust=1){const w=this.wind,l=hypot(w[0],w[1])||1;for(let n=this.many('v',dt*this.L.veils*gust);n>0;n--){const q=spot();if(!q)continue;const wave=sst(-.4,.9,sin((q[0]*w[0]+q[1]*w[1])/l*.17-t*1.8)+.46*sin((q[0]*w[0]+q[1]*w[1])/l*.39-t*4));if(random()>.10+.9*wave)continue;const s=rnd(3.6,6.4)*(.6+.4*gust);this.mist.put([q[0],q[1],q[2]+rnd(.04,.18)],t,[w[0]/l*s,w[1]/l*s,.05],rnd(.10,.26),rnd(.05,.17)*(.4+.6*wave),rnd(1.5,2.6),2,q[2],q[3],q[4],.02)}}
  // how much of the picture it all covers, from every eighth. half of a tuft is holes. past L.most pictures the largest go first (fx.js does the same with its dust). eye, fw: the camera, T: half its height at one metre
  cover(t,eye,fw,T){let a=0;for(const{d}of[this.mist,this.tuft])for(let o=0,part=d===this.tuft.d?4:8;o<d.length;o+=N*8){const s=t-d[o+3];if(s<0||s>d[o+9]||d[o+11]===2)continue;const p=at(d,o,s,this.wind).x,z=(p[0]-eye[0])*fw[0]+(p[1]-eye[1])*fw[1]+(p[2]-eye[2])*fw[2];if(z<.6)continue;const h=wide(d,o,s)/z/T,r=hypot(p[0]-eye[0]-fw[0]*z,p[1]-eye[1]-fw[1]*z,p[2]-eye[2]-fw[2]*z)/z/T;if(r-h<2.04)a+=part*min(this.lim,h)**2/1.78*PI/4*sst(1,2.6,z)*(r>1.2?.5:1)}const top=this.L.most;this.lim=a>top?max(.18,this.lim*.94):min(.62,this.lim*1.03);return a}
}
// who throws it, from what the game gives the picture (view() in game.js). path: the road. id: 0 the player, 1, 2... the others. cam: where the camera is. k: what snow lies there
export const thrower=(cur,path,id,cam,k={})=>{const m=cur.r.m,s=cur.s??cur.r.s,p=path.at(s),v=max(cur.v,.1),h=p.h+(cur.slip||0),yaw=cur.r.yaw??(cur.slip||0)+(cur.depth||0)*1.25*(cur.side||1),b=p.h+yaw,P=[m[12],m[13],m[14]],unit=a=>{const l=hypot(...a)||1;return a.map(x=>x/l)};
  const axis=unit([sin(b),cos(b),-p.g*cos(yaw)]),S=[cos(b),-sin(b),p.g*sin(yaw)],V=[sin(h)*v,cos(h)*v,-p.g*cos(cur.slip||0)*v],lean=cur.lean||0;
  // the board points into the turn, so what it slips goes to the outside of it, and there the snow goes. without a slip it is the side he leans away from
  const over=sin(yaw-(cur.slip||0)),o=-Math.sign(over*3+lean*.4||1),load=min(26,abs(cur.acc||0)/max(cos(min(1.35,abs(yaw-(cur.slip||0)))),.22)),in_=.11*Math.min(1,abs(lean)*3);
  const e=P.map((x,j)=>x-S[j]*o*in_+(j===2?.75*(k.depth||0):0));
  return{id,a:e.map((x,j)=>x+axis[j]*.66),b:e.map((x,j)=>x-axis[j]*.66),v:V,out:S.map(x=>x*o),axis,up:unit([p.g*sin(p.h),p.g*cos(p.h),1]),speed:v,lean,slip:v*abs(over),load,deep:k.loose||0,ice:k.ice||0,depth:k.depth||0,gz:P[2]+.75*(k.depth||0),sx:-p.g*sin(p.h),sy:-p.g*cos(p.h),far:hypot(P[0]-cam[0],P[1]-cam[1],P[2]-cam[2]),own:id===0,P}};
