// The snowboard: its shape, bindings and paint, how the boots stand on it, how it bends, how it stays on him in a fall, and how much snow hangs on him and on it. only on the snow of a run with a cliff (RUN.KIT); on the road he rides the longboard, and the one becomes the other in the jump onto the snow
// The outline (length, sidecut, rocker, tips that rise in a curve) and the stance follow the formula after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT. narrower than there; mesh, bindings, paint, bend and snow are our own
import {RUN,clamp,mix,sst} from './world.js';
import {rotv,xf,qm} from './motion.js';
import {snowAt} from './snowkind.js';
import {BAR,DCK} from './light.js';
import {pack} from './winter.js';
const {abs,sin,cos,PI,max,min,hypot,exp,sqrt,sign}=Math;
// metres, in the axes of the deck: x to the right, where his toes point, y ahead, z up.   LONG: half its length, FLAT: from here to the end it rises, WIDE: half its width there, CUT: how much slimmer it is in the middle
export const LONG=.785,FLAT=.515,WIDE=.131,CUT=.013,ROCK=.012,TIP=.088,THICK=.009;
// how much lower than on the longboard he stands, and where the base lies then: just on the snow. STANCE: half the way from boot to boot, YAW: how far each is turned out
export const DOWN=.085,BASE=DOWN-.118,STANCE=.265,YAW=[15*PI/180,-7*PI/180],PLATE=BASE+THICK+.014;
export const half=y=>{const a=min(abs(y),LONG);if(a<=FLAT)return WIDE-CUT*(1-(a/FLAT)**2);const e=(a-FLAT)/(LONG-FLAT);return WIDE*sqrt(max(0,1-e**2.5))};
export const rise=y=>{const a=min(abs(y),LONG),e=max(0,(a-FLAT)/(LONG-FLAT));return ROCK*min(1,a/FLAT)**2+TIP*e*e*(.55+.45*e)};
// from when on he is strapped in: 0 on the road, 1 on the snow, in between in the air behind the first ramp
export const strapped=v=>RUN.KIT?v.fall?+(v.fall.s===undefined?!!v.ski:v.fall.s>RUN.GATE+1):sst(RUN.GATE+1,RUN.GATE+12,v.s??v.r.s):0;
// ---------- the mesh. a corner: place, normal, what it is made of, two numbers along and across, 0
export const net=()=>{const V=[],I=[],put=(p,n,a)=>{V.push(...p,...n,...a);return V.length/10-1};
  // a curved piece: f(u, v) says where it is, both from 0 to 1. turn: seen from the other side. how it faces comes from its neighbours
  const patch=(f,nu,nv,mat,turn=false,map=p=>p)=>{const o=V.length/10,e=1e-3,g=(u,v)=>map(f(u,v));for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,p=g(u,v),a=g(min(1,u+e),v),b=g(max(0,u-e),v),c=g(u,min(1,v+e)),d=g(u,max(0,v-e)),x=[0,1,2].map(k=>a[k]-b[k]),y=[0,1,2].map(k=>c[k]-d[k]);let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];const l=hypot(...n);n=l>1e-12?n.map(q=>q/l*(turn?-1:1)):[0,0,turn?-1:1];put(p,n,[mat,u,v,0])}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;turn?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)}};
  return{V,I,patch,done:()=>({v:new Float32Array(V),i:new Uint32Array(I)})}};
// what: 0 the top, 1 the base, 2 the side with its steel, 3 hard plastic, 4 strap, 5 high back, 6 buckle.   10 and up: the pack (winter.js)
export const board=()=>{const M=net(),{patch}=M,at=v=>{const t=v*2-1,a=abs(t);return sign(t)*(a<.42?FLAT*a/.42:FLAT+(LONG-FLAT)*sin(PI/2*(a-.42)/.58))};
  // the ends come together in a point of the net, so they are cut a hair before that
  const w=y=>max(half(y),.0015),z=(y,x)=>BASE+rise(y)+.0012*(x/WIDE)**2,T=y=>mix(THICK,.0065,sst(FLAT,LONG,abs(y)));
  patch((u,v)=>{const y=at(v),x=(u*2-1)*w(y);return[x,y,z(y,x)+T(y)]},6,38,0);patch((u,v)=>{const y=at(v),x=(u*2-1)*w(y);return[x,y,z(y,x)]},6,38,1,true);
  for(const o of[-1,1])patch((u,v)=>{const y=at(v),b=w(y);return[o*(b+.0016*sin(PI*u)),y,z(y,b)+T(y)*u]},2,38,2,o>0);
  // bindings, made round a boot whose toes point down the y axis (as the body stands at rest), then turned and set on the board
  [1,-1].forEach((side,j)=>{const a=PI/2+YAW[j],c=cos(a),s=sin(a),map=([x,y,h])=>[c*x-s*y,s*x+c*y+side*STANCE,h+BASE+THICK+rise(STANCE)],box=(x0,x1,y0,y1,z0,z1,r,mat)=>{const X=(x0+x1)/2,Y=(y0+y1)/2,A=(x1-x0)/2,B=(y1-y0)/2,ring=(k,q)=>{const t=k*2*PI,C=cos(t),S=sin(t),p=.42;return[X+(A-q)*sign(C)*abs(C)**p,Y+(B-q)*sign(S)*abs(S)**p]};
        patch((u,v)=>{const q=v<.7?0:r*(v-.7)/.3;return[...ring(u,q),mix(z0,z1,min(1,v/.85))]},16,3,mat,false,map);patch((u,v)=>{const[x,y]=ring(u,r);return[X+(x-X)*(1-v),Y+(y-Y)*(1-v),z1]},16,1,mat,false,map)};
    box(-.066,.066,-.125,.128,0,.013,.006,3);
    // the heel cup and the high back behind the calf, which leans the way the knee goes
    const back=(k,h,out)=>{const t=(k*2-1)*1.18,r=.066+out,lean=-.10*max(0,h-.05);return[sin(t)*r*(1-.10*h/.22),.082+cos(t)*(r+.006)+lean-.02*(1-cos(t))*h/.22,h]},top=k=>.235-.115*abs(k*2-1)**2.6;
    patch((u,v)=>back(u,mix(.004,top(u),v),.006),12,6,5,true,map);patch((u,v)=>back(u,mix(.004,top(u),v),0),12,6,5,false,map);patch((u,v)=>back(u,top(u),.006*v),12,1,5,true,map);
    // two straps over the boot: how high it is there and how wide the strap
    for(const[y,h,b,tilt,X]of[[.030,.118,.046,-.42,.070],[-.098,.066,.034,-.10,.068]]){const arch=(u,q,up)=>{const t=PI*(1-u),C=cos(t),S=sin(t),r=.62;return[sign(C)*abs(C)**r*(X+up),y+(q-.5)*b+tilt*S**.8*h*.5,.004+S**r*(h+up)]};patch((u,v)=>arch(u,v,.006),16,2,4,false,map);for(const e of[0,1])patch((u,v)=>arch(u,e,.006*v),16,1,4,!e,map);
      patch((u,v)=>{const p=arch(.80+.13*u,.12+.76*v,.0075+.005*sin(PI*u)*sin(PI*v)**.3);return p},3,3,6,false,map)}});
  return M.done()};
// ---------- where the feet are on it. Figure (motion.js) lays the bones; what is different on snow is put over it here, for each figure once
const nl=(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1,q=[0,1,2,3].map(i=>a[i]*(1-t)+b[i]*s*t),l=hypot(...q);return q.map(x=>x/l)};
// the boot at rest: the middle of its sole
const SOLE=[.203,-.075,-.017];
export const seat=j=>{const a=PI/2+YAW[j],q=[cos(a/2),0,0,sin(a/2)],r=rotv(q,[j?-SOLE[0]:SOLE[0],SOLE[1],SOLE[2]]);return[...q,-r[0],(j?-STANCE:STANCE)-r[1],PLATE+rise(STANCE)-r[2]]};
const SEAT=[seat(0),seat(1)];
// how much each part joins the lean on snow: the board goes over on its edge with him, instead of tilting a little on its trucks
const LEAN=[[/^(deck|wheel|foot|ball)/,.86],[/calf/,.90],[/thigh/,.95]];
// the board on its edge under a rider who is laid by the stance (stance.js, Body): turned by itself, farther over than his legs, the lower edge a finger deep in the snow however far that is, nose up as the snow lifts it
const DIG=.016,edged=(Q,plank,D,{w,roll,nose,z})=>{const a=roll/2,b=nose/2,q=nl(D,[cos(b)*cos(a),sin(b)*cos(a),cos(b)*sin(a),-sin(b)*sin(a)],w),s=abs(sin(roll)),r=rotv(q,[0,0,BASE]),to=[mix(D[4],-r[0],w),mix(D[5],-r[1],w),mix(D[6],half(STANCE)*s-DIG*min(1,s*3)+z-r[2],w)],R=qm(q,[D[0],-D[1],-D[2],-D[3]]),c=[D[4],D[5],D[6]];
  for(const i of plank){const q=Q[i],n=qm(R,q),t=rotv(R,[q[4]-c[0],q[5]-c[1],q[6]-c[2]]);for(let k=0;k<4;k++)q[k]=n[k];for(let k=0;k<3;k++)q[4+k]=t[k]+to[k]}};
export const strapOn=(F,names)=>{if(F.strap)return;const road=F.leanOf.slice(),snow=road.map((x,i)=>LEAN.find(([r])=>r.test(names[i]))?.[1]??x),live=F.live,holds=F.holds,pose=F.pose;
  F.strap=w=>{F.w=w;F.leanOf=w>0?road.map((x,i)=>mix(x,snow[i],w)):road};F.pose=function(v,path){F.tipped=v.lean*(F.leanOf[F.deck]||0);F.free=!!v.fall;return pose.call(this,v,path)};
  F.live=function(Q,life){const w=F.w;if(w>0&&!F.free){const D=Q[F.deck],up=.5*WIDE*abs(sin(F.tipped))*w-DOWN*w;for(const q of Q)q[6]+=up;if(life.stand?.w>0)edged(Q,F.plank,D,life.stand);
      F.legs.forEach((g,j)=>{const f=Q[g.ft],S=SEAT[j],to=qm(D,S),at=xf(D,[S[4],S[5],S[6]]),A=[j?-SOLE[0]:SOLE[0],SOLE[1],SOLE[2]],p0=xf(f,A),p1=xf([...to,...at],A),q=nl(f,to,w),p=p0.map((x,i)=>mix(x,p1[i],w)),r=rotv(q,A);for(const b of[g.ft,g.ba]){for(let i=0;i<4;i++)Q[b][i]=q[i];for(let i=0;i<3;i++)Q[b][4+i]=p[i]-r[i]}})}
    return live.call(this,Q,life)};
  // nose and tail are farther away than those of the longboard
  F.holds=function(Q,arm,at){const h=holds.call(this,Q,arm,at);if(F.w>0&&!at[0]){const o=[0,.20*at[1]*F.w,.012*F.w],e=this.flat?rotv(this.flat,o):o;for(let i=0;i<3;i++)h[0][i]+=e[i]}return h}};
// ---------- in a fall the boots stay in the bindings: three places of each sole are held to the board, which is as long as this one, and slides on its base instead of on wheels. called when a Fall (body.js) is made. at: what the ride says about it
export const strapIn=S=>{const bd=S.board,R=bd.R,F64=n=>new Float64Array(n),loc=(b,p)=>{const d=[0,1,2].map(i=>p[i]-b.x[i]),r=b.R;return Float64Array.of(r[0]*d[0]+r[3]*d[1]+r[6]*d[2],r[1]*d[0]+r[4]*d[1]+r[7]*d[2],r[2]*d[0]+r[5]*d[1]+r[8]*d[2])},out=(b,l)=>[0,1,2].map(i=>b.x[i]+b.R[3*i]*l[0]+b.R[3*i+1]*l[1]+b.R[3*i+2]*l[2]);
  S.C=S.C.filter(c=>!c.board);S.B=[];for(const[x,y,z,r]of[[-.10,-.50,.02,.02],[.10,-.50,.02,.02],[-.10,.50,.02,.02],[.10,.50,.02,.02],[0,.72,.07,.02],[0,-.72,.07,.02],[-.10,0,.02,.02],[.10,0,.02,.02]]){const l=Float64Array.of(x,y,z),c={n:'board',b:bd,l,r,x:out(bd,l),v:[0,0,0],s:S.at.s,u:S.at.u,on:0,free:9,soil:0,m:0,imp:0,off:F64(6),tk:F64(6).fill(-9),board:1};S.C.push(c);S.B.push(c)}
  S.ties=[];for(const k of'lr'){const f=S.parts['foot '+k];for(const[x,y]of[[0,.10],[-.05,-.08],[.05,-.08]]){const p=out(f,[x,y,-.03]);S.ties.push({a:bd,b:f,la:loc(bd,p),lb:loc(f,p)})}}
  // it goes with him: neither kicked away nor stopped
  const a=S.parts['foot l'],b=S.parts['foot r'];for(let i=0;i<3;i++){bd.v[i]=(a.v[i]+b.v[i])/2;bd.w[i]=(a.w[i]+b.w[i])/2}
  // a long board has much leverage on two ankles, so shins, feet and board are asked in turn a few times over
  const hang=S.hang.bind(S),last=S.joins.at(-1),legs=['ankle l','ankle r','knee l','knee r'].map(n=>S.by[n]);S.hang=j=>{hang(j);if(j===last)for(let i=0;i<6;i++){for(const t of S.ties)hang(t);for(const q of legs)hang(q)}};S.sync()};
// joints give a little under a hard knock, bindings never do: the boots are drawn where the board is, and the few centimetres are lost under the trousers
export const seated=(Q,names)=>{const D=Q[names.indexOf('deck')];SEAT.forEach((S,j)=>{const q=qm(D,S),t=xf(D,[S[4],S[5],S[6]]);for(const n of['foot_','ball_'])Q[names.indexOf(n+(j?'r':'l'))].set([...q,...t])})};
// ---------- how much snow hangs on him, and how the board bends, a rider each
const SPR=2*PI*6.5,DAMP=.30;
export const cover=(o,v,dt,s,u)=>{const G=RUN.GATE,k=r=>1-exp(-dt*r),spd=clamp((v.v||0)/24,0,1.2),on=s>G+4,first=o.s===undefined||abs(s-o.s)>60;
  // seen for the first time in the middle of the ride: as much as he would have by then. begun again after a fall: what is left of it goes on melting
  if(first){const f=o.fell?.55:0,d=on?sst(0,320,s-G):0;o.legs=max(f,.62*d);o.body=max(f,.20*d);o.fell=false}o.s=s;
  if(v.fall){if(on){o.fell=true;o.legs+=(.92-o.legs)*k(2.2);o.body+=(.80-o.body)*k(1.6)}}
  else if(!on){o.legs*=1-k(.16);o.body*=1-k(.16)}
  // in the air it shakes off, the more the faster he turns
  else if(v.air||v.wing&&!v.down){const q=v.wing&&!v.down?.16:.30+.5*(v.life?.sky||0);o.legs+=(.16-o.legs)*k(q)*(o.legs>.16);o.body*=1-k(q*.8)}
  else{const n=snowAt(s,u),edge=clamp(abs(v.acc||0)/9,0,1),L=clamp(.34+.22*spd+.40*n.loose+.18*edge-.25*n.ice,0,1),B=clamp(.05+.42*n.loose*spd+.20*edge*spd,0,.8);o.legs+=(L-o.legs)*k((.05+.12*spd+.45*n.loose)*(L>o.legs?1:.35));o.body+=(B-o.body)*k((.02+.05*spd+.30*n.loose)*(B>o.body?1:.4))}
  // bend, metres at the tips: the edge that carries him presses the middle down, and a landing does so at one stroke
  {const up=!!(v.air||v.wing&&!v.down||v.fall),want=up?-.006:.030*clamp(abs(v.acc||0)/8,0,1.3)+.004;if(o.up&&!up)o.bv=(o.bv||0)+1.5;o.up=up;o.b??=want;o.bv??=0;const n=max(1,Math.ceil(dt/.004)),h=dt/n;for(let i=0;i<n;i++){o.bv+=(SPR*SPR*(want-o.b)-2*DAMP*SPR*o.bv)*h;o.b+=o.bv*h}o.b=clamp(o.b,-.03,.075)}return o};
// ---------- all of it on the graphics card
const KF=72;
export class Kit{
  constructor({D,BU,mkP,pl,bgl,sbgl,rM,ds,sh,vb,buf,names,who}){this.D=D;this.names=names;this.who=who;const g=m=>({vb:buf(m.v,BU.VERTEX),ib:buf(m.i,BU.INDEX),n:m.i.length});this.board=g(board());this.pack=g(pack());
    const V=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,l=D.createBindGroupLayout({entries:[{binding:5,visibility:V,buffer:{}}]});this.ub=D.createBuffer({size:KF*4*6,usage:BU.UNIFORM|BU.COPY_DST});this.bg=D.createBindGroup({layout:l,entries:[{binding:5,resource:{buffer:this.ub}}]});this.out=new Float32Array(KF*6);this.st=Array.from({length:6},()=>({}));
    mkP(p=>this.p=p,pl(bgl,l),rM,'vsK','fsK',[vb],ds());mkP(p=>this.ps=p,pl(sbgl,l),rM,'vsKS',null,[vb],sh)}
  // before the bones of a rider are laid. soft: the light round him (light.js), whose plate and wheels are those of the longboard
  strap(F,v,which,soft){strapOn(F,this.names);F.strap(strapped(v));if(!soft.kit){soft.kit=true;const body=soft.body;soft.body=(i,q,Q)=>{body.call(soft,i,q,Q);const o=this.st[i];if(o.w>0){const a=soft.a,d=(DCK+i*4)*4;for(let j=0;j<3;j++)a[d+j]+=a[d+12+j]*BASE*o.w;a[d+7]=mix(.111,.125,o.w);a[d+11]=mix(.437,.70,o.w);for(let k=14;k<18;k++){const e=(BAR+i*36)*4+k*8;for(let j=0;j<3;j++)a[e+j]=a[e+4+j]=a[d+j];a[e+4]+=.001;a[e+3]=.002;a[e+7]=1e-6}}}}}
  // the bones of a rider are laid. Q: all of them, m: he in the world
  bones(which,Q,m,v){const o=this.st[which],w=o.w=strapped(v),A=this.out,at=which*KF,mat=(b,to)=>{const q=Q[this.names.indexOf(b)],c=[[1,0,0],[0,1,0],[0,0,1]].map(e=>rotv(q,e));c.push([q[4],q[5],q[6]]);for(let j=0;j<4;j++)for(let i=0;i<4;i++)A[to+j*4+i]=i<3?m[i]*c[j][0]+m[4+i]*c[j][1]+m[8+i]*c[j][2]+(j===3?m[12+i]:0):+(j===3)};
    if(v.fall?.sim?.hang&&w>0){if(!v.fall.sim.ties)strapIn(v.fall.sim);seated(Q,this.names)}
    const t=v.t||0,dt=clamp(t-(o.t??t),0,.1),s=v.s??v.r.s,far=o.t===undefined||t<o.t||abs(s-(o.at??s))>30;o.t=t;o.at=s;const was=far?null:A.slice(at,at+KF);cover(o,v,dt,s,v.u??v.r.u??0);mat('deck',at);mat('spine_03',at+32);A.set(was?was.subarray(0,16):A.slice(at,at+16),at+16);A.set(was?was.subarray(32,48):A.slice(at+32,at+48),at+48);
    // the pack is flat once the wing is out of it
    const flat=v.wing?sst(-.05,.25,v.wing.t):s>RUN.LIP+4?1:0;A.set([o.b,was?was[64]:o.b,w,w>0?1:0,o.legs,o.body,flat,0],at+64);}
  // what the shaders of his body are told: on the snowboard or not, how much snow
  says(v,i){const o=this.st[i],w=strapped(v);return[w>0?1:0,o.legs||0,o.body||0,0]}
  send(){this.D.queue.writeBuffer(this.ub,0,this.out)}
  draw(k,i,shade){k.setPipeline(shade?this.ps:this.p);k.setBindGroup(1,this.bg);const g=[this.pack];if(this.out[i*KF+67])g.push(this.board);let n=0;for(const q of g){k.setVertexBuffer(0,q.vb);k.setIndexBuffer(q.ib,'uint32');k.drawIndexed(q.n,1,0,0,i);n+=q.n/3}return n}
}
