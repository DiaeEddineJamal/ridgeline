// Aicha's hair: straight, down to a little past her shoulders, loose from under the helmet. A row of chains, stepped on the processor, has the weight, the air and the neck, back and shoulders it falls on.
// The graphics card lays the strands between them (vsH in shaders.js). No clock and no chance in here, as with the shirt: the same ride gives the same hair.
import {xf,rotv} from './motion.js';
const {sqrt,min,max,sin,cos,hypot,PI}=Math;
export const ROWS=11,LINKS=9,STRANDS=1100,SEG=9;   // chains from ear to ear round the back, points of each, strands, pieces of a strand
const L=.0325,H=1/240,RUB=.10,GAP=.012,SIDE=.45;   // metres from point to point, step, how much hair rubs on hair, how far off the shirt the chains stay, how far in front of the ears it begins (radians)
// where each chain begins, inside the edge of the helmet, and which way is outward there. body at rest
const ROOT=Array.from({length:ROWS},(_,g)=>{const a=-SIDE+(PI+2*SIDE)*g/(ROWS-1),b=sin(a),r=.066+.026*max(0,b);return{p:[cos(a)*r,-.03+b*r,1.560],n:[cos(a),b,0]}});
// what it falls on: from joint to joint, radius at both ends. body at rest
const ON=[['spine_02',[-.062,-.024,1.12],.092,'spine_03',[-.066,-.024,1.345],.118],['spine_02',[.062,-.024,1.12],.092,'spine_03',[.066,-.024,1.345],.118],['spine_03',[-.140,-.018,1.372],.082,'spine_03',[.140,-.018,1.372],.082],['spine_03',[0,-.022,1.40],.082,'head',[0,-.028,1.60],.056],['head',[0,-.035,1.690],.137,'head',[0,-.035,1.691],.137],['upperarm_l',[.182,-.0177,1.380],.074,'upperarm_l',[.300,-.016,1.250],.066],['upperarm_r',[-.182,-.0177,1.380],.074,'upperarm_r',[-.300,-.016,1.250],.066]],HELMET=4;
// a strand each: between which chains, how deep in the layer (-1 to 1), a number of its own, length. cut straight, but no two quite the same
export const strands=()=>{const o=new Float32Array(STRANDS*4);let a=7;const r=()=>(a=(a*48271)%2147483647)/2147483647;for(let i=0;i<STRANDS;i++)o.set([((i*.6180339887)%1)*(ROWS-1),r()*2-1,r(),.80+.20*sqrt(r())*(.75+.25*sin(i*.6180339887%1*(ROWS-1)*2.6))],i*4);return o};
const NEVER=-1e9;   // a time before every ride: nothing has been worked out yet
export class Hair{
  constructor(names){const b=n=>names.indexOf(n),n=ROWS*LINKS;this.on=ON.map(([a,p,r,c,q,s])=>({a:b(a),p,r,c:b(c),q,s}));this.head=b('head');this.P=new Float64Array(n*3);this.V=new Float64Array(n*3);this.old=new Float64Array(n*3);this.pull=new Float64Array(n*3+3);this.t=NEVER;this.pos=new Float32Array(n*4);this.out=new Float32Array(n*4)}
  reset(){this.t=NEVER}
  // which point of the shirt each point of the hair is nearest to, looked up once a picture among those from the shoulder blades up. for what grows at the back of the head only the back and the tops of the shoulders count: if it ever gets into the body, it comes out again there and not through the chest
  over(s,C){const{P}=this,b=s.c.bind,near=this.near||(this.near=new Uint16Array(ROWS*LINKS));if(this.of!==s){this.of=s;const up=Array.from({length:s.c.N},(_,i)=>i).filter(i=>b[i*3+2]>1.10);this.up=[up,up.filter(i=>b[i*3+1]>-.03)]}
    for(let i=0;i<near.length;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];const up=this.up[ROOT[i/LINKS|0].n[1]>.25?1:0];let d=1e9;for(const j of up){const a=x+this.dx[0]-C[j*3],b=y+this.dx[1]-C[j*3+1],c=z+this.dx[2]-C[j*3+2],e=a*a+b*b+c*c;if(e<d){d=e;near[i]=j}}}return near}
  // t: second of the ride, Q: the bones in the rider's own frame, m: that frame in the world
  // shirt: the live one (cloth.js), if it is worked out, and C where its points are in the picture. the wind fills it by centimetres, and the hair lies on that and not on the body under it
  step(t,Q,m,shirt,C){const{P,V,old,pull}=this,N=ROWS*LINKS,w=p=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]],turn=d=>[m[0]*d[0]+m[4]*d[1]+m[8]*d[2],m[1]*d[0]+m[5]*d[1]+m[9]*d[2],m[2]*d[0]+m[6]*d[1]+m[10]*d[2]],q=Q[this.head];
    const A1=ROOT.map(r=>w(xf(q,r.p))),O=ROOT.map(r=>turn(rotv(q,r.n))),D=turn(rotv(q,[0,0,-1])),X=turn(rotv(q,[1,0,0])),F1=O.map((o,g)=>{const k=.55*max(0,ROOT[g].n[1]),v=D.map((x,j)=>x+o[j]*k),l=1/hypot(...v);return v.map(x=>x*l)}),B1=this.on.map(q=>[w(xf(Q[q.a],q.p)),w(xf(Q[q.c],q.q))]),dt=t-this.t,A0=this.A||A1,B0=this.B||B1,far=hypot(A1[5][0]-A0[5][0],A1[5][1]-A0[5][1],A1[5][2]-A0[5][2]);
    if(this.t===NEVER||dt<0||dt>.25||far>60*dt+.3){for(let g=0;g<ROWS;g++)for(let i=0;i<LINKS;i++)for(let j=0;j<3;j++){const o=(g*LINKS+i)*3+j;P[o]=A1[g][j]+(O[g][j]*.95-D[j]*.3)*L*i;V[o]=0}this.new=true}
    else if(dt>0){const k=min(24,max(1,Math.round(dt/H))),h=dt/k,vA=[0,1,2].map(j=>(A1[5][j]-A0[5][j])/dt);if(this.new){for(let i=0;i<N*3;i++)V[i]=vA[i%3];this.new=false}
      // behind the helmet the air goes along with her in part, and it is torn into eddies that shake the hair. what hangs side by side is shaken nearly alike
      this.dx=vA.map(v=>v*dt);const G=shirt?.G1,at=C&&this.over(shirt,C),ON_=.013;const wake=.46,sp=hypot(...vA);
      for(let s=1;s<=k;s++){const f=s/k,T=t-dt+h*s;old.set(P);pull.fill(0);
        for(let g=0;g<ROWS;g++){const o0=g*LINKS*3;for(let j=0;j<3;j++)P[o0+j]=A0[g][j]+(A1[g][j]-A0[g][j])*f;
          for(let i=1;i<LINKS;i++){const o=o0+i*3,p=o-3,c=i/(LINKS-1),e=sp*.075*(.3+c),q=T*(3.2+sp*.36)-i*.42+g*.55,sw=sin(q)+.6*sin(q*1.73+2+g*.3),u=vA[0]*wake-V[o]+X[0]*e*sw,v=vA[1]*wake-V[o+1]+X[1]*e*sw,z=vA[2]*wake-V[o+2]+e*.75*(sin(q*1.31+1)+.5*sin(q*2.1+4)),a=.165*(.75+.5*c)*sqrt(u*u+v*v+z*z)+.6;
            V[o]+=u*a*h;V[o+1]+=v*a*h;V[o+2]+=(z*a-9.81)*h;P[o]+=V[o]*h;P[o+1]+=V[o+1]*h;P[o+2]+=V[o+2]*h;
            // straight hair is springy: it leaves the helmet downward and bends only in wide curves
            let d=F1[g],b=i===1?.30:i===2?.06:.012;if(i>1){const x=P[p]-P[p-3],y=P[p+1]-P[p-2],z=P[p+2]-P[p-1],l=1/(hypot(x,y,z)+1e-9);d=[x*l,y*l,z*l]}for(let j=0;j<3;j++)P[o+j]+=(P[p+j]+d[j]*L-P[o+j])*b;
            // it stays a curtain: chains side by side keep about the distance they begin with
            if(g){const n=o-LINKS*3,x=P[o]-P[n],y=P[o+1]-P[n+1],z=P[o+2]-P[n+2],l=hypot(x,y,z)+1e-9,r=hypot(A1[g][0]-A1[g-1][0],A1[g][1]-A1[g-1][1],A1[g][2]-A1[g-1][2]),k=(max(r*.8,min(r*(1.05+.40*c),l))-l)/l*.4;P[o]+=x*k;P[o+1]+=y*k;P[o+2]+=z*k;P[n]-=x*k;P[n+1]-=y*k;P[n+2]-=z*k}}}
        for(let g=0;g<ROWS;g++)for(let i=1;i<LINKS;i++){const o=(g*LINKS+i)*3,p=o-3;
          for(let r=0;r<2;r++){for(let b=0;b<this.on.length;b++){const q=this.on[b];if(b===HELMET&&i<4)continue;const a0=B0[b],a1=B1[b],ax=a0[0][0]+(a1[0][0]-a0[0][0])*f,ay=a0[0][1]+(a1[0][1]-a0[0][1])*f,az=a0[0][2]+(a1[0][2]-a0[0][2])*f,dx=a0[1][0]+(a1[1][0]-a0[1][0])*f-ax,dy=a0[1][1]+(a1[1][1]-a0[1][1])*f-ay,dz=a0[1][2]+(a1[1][2]-a0[1][2])*f-az;
              const c=min(1,max(0,((P[o]-ax)*dx+(P[o+1]-ay)*dy+(P[o+2]-az)*dz)/(dx*dx+dy*dy+dz*dz+1e-9))),R=q.r+(q.s-q.r)*c+GAP,x=P[o]-ax-dx*c,y=P[o+1]-ay-dy*c,z=P[o+2]-az-dz*c,l=x*x+y*y+z*z;if(l<R*R){const e=R/(sqrt(l)+1e-9)-1;P[o]+=x*e;P[o+1]+=y*e;P[o+2]+=z*e}}
            if(C&&i>1){const a=at[g*LINKS+i]*3,n=shirt.lies[a/3]*3,b=dt*(1-f),x=P[o]-C[a]+vA[0]*b,y=P[o+1]-C[a+1]+vA[1]*b,z=P[o+2]-C[a+2]+vA[2]*b,e=x*G[n]+y*G[n+1]+z*G[n+2];if(e<ON_&&x*x+y*y+z*z-e*e<.0049&&e>-.24){const d=ON_-e;P[o]+=G[n]*d;P[o+1]+=G[n+1]*d;P[o+2]+=G[n+2]*d}}
            const x=P[o]-P[p],y=P[o+1]-P[p+1],z=P[o+2]-P[p+2],e=L/(hypot(x,y,z)+1e-9);pull[o]+=x*(e-1);pull[o+1]+=y*(e-1);pull[o+2]+=z*(e-1);P[o]=P[p]+x*e;P[o+1]=P[p+1]+y*e;P[o+2]=P[p+2]+z*e}}
        // every link is put right by the one above it alone, which would make the tips whip about by themselves: what a link was pulled is taken off the one above (Müller 2012). then hair rubs on hair, so that neighbours soon move alike
        for(let g=0;g<ROWS;g++)for(let i=0;i<LINKS;i++)for(let j=0;j<3;j++){const o=(g*LINKS+i)*3+j;V[o]=(P[o]-old[o]-(i&&i<LINKS-1?.92*pull[o+3]:0))/h;if(i)V[o]+=(V[o-3]-V[o])*RUB}}}
    this.t=t;this.A=A1;this.B=B1;
    // for the graphics card, in the rider's own frame again. out: which way is off the head there
    for(let g=0;g<ROWS;g++)for(let i=0;i<LINKS;i++){const o=(g*LINKS+i)*3,x=P[o]-m[12],y=P[o+1]-m[13],z=P[o+2]-m[14];this.pos.set([m[0]*x+m[1]*y+m[2]*z,m[4]*x+m[5]*y+m[6]*z,m[8]*x+m[9]*y+m[10]*z,0],o/3*4);
      const a=(g*LINKS+max(0,i-1))*3,b=(g*LINKS+min(LINKS-1,i+1))*3,T=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],l=1/(T[0]**2+T[1]**2+T[2]**2+1e-12),n=O[g].map((v,j)=>v-D[j]*1e-3),d=(n[0]*T[0]+n[1]*T[1]+n[2]*T[2])*l,q=n.map((v,j)=>v-T[j]*d),r=1/(hypot(...q)+1e-6);for(let j=0;j<3;j++)q[j]*=r;this.out.set([m[0]*q[0]+m[1]*q[1]+m[2]*q[2],m[4]*q[0]+m[5]*q[1]+m[6]*q[2],m[8]*q[0]+m[9]*q[1]+m[10]*q[2],0],o/3*4)}}
}
