// The cliffs: brown grey limestone in layers, hung along the edge of the upper land as a sheet of its own, so that it can stand upright, overhang, and have ledges, joints and chimneys, which heights on a grid cannot.
import {fbm,vn,h2,ridge,mix,cl,sst,min,max,abs,floor,hypot,exp,dice,path,place} from './base.mjs';import {CLIFF,ground,su} from './mount.mjs';
// ---------- the beds, from below to above: how thick, how hard, how wide the ledge on top of them. q: height as the layers count it, for they lie a little tilted and bent
const BED=(()=>{const r=dice(77),o=[];let q=-400,S=0;while(q<1400){const big=r()<.42,T=big?3.4+5.2*r():.7+1.9*r(),soft=!big&&r()<.5,led=big?(r()<.45?1.1+2.1*r():.25+.5*r()):.12+.55*r();o.push({q,T,soft:soft?.35+.9*r():0,led,S});S+=led;q+=T}return o})();
const bedOf=q=>{let a=0,b=BED.length-1;while(b-a>1){const c=(a+b)>>1;BED[c].q<=q?a=c:b=c}return a};
export const layer=(x,y,z)=>z+.055*x-.035*y+4.5*fbm(x/130+3,y/130,3)+1.1*fbm(x/31,y/31+5,2);
// how far a face stands out at l metres along it and at height z: ledges, blocks between joints, ribs and chimneys. k: how much of that (small rocks have less). out grows downward
export const relief=(l,q,q0,k=1)=>{const n=bedOf(q),b=BED[n],t=(q-b.q),f=t/b.T,top=BED[bedOf(q0)];
  // joints go down through several beds, each block sits a little farther out or in than its neighbour
  const j1=l/5.7+.9*vn(l/9,n*.7),c1=floor(j1),j2=l/2.1+.6*vn(l/3,n*1.9+4),c2=floor(j2),g=j=>{const e=min(j-floor(j),1-j+floor(j));return 1-sst(0,.07,e)};
  let o=(h2(c1,n>>1)-.5)*1.5*sst(0,1,b.T/3)+(h2(c2,n+31)-.5)*.62-g(j1)*.38-g(j2)*.14;
  // the ledge on top of a bed is not equally wide everywhere, and its rim is worn round
  const L=b.led*(.35+1.3*h2(c1+7,n)),rim=1-sst(0,min(.5,b.T*.3),b.T-t);o-=L*rim*rim*.9;o-=b.soft*sst(0,.12,f)*sst(1,.8,f)*(.5+.6*h2(c1,n+3));
  o+=(top.S-b.S)*.92;
  // ribs and gullies hold from top to bottom
  const w=l+.10*(q0-q)*vn(l/40,3),rib=5.2*vn(w/27+1.7,q/120)+2.6*vn(w/10.5,q/64+8),ch=1-abs(vn(w/14.5+9,q/170));o+=rib-4.6*ch**9-1.6*(1-abs(vn(w/6.1+3,q/80)))**10;
  o+=.55*fbm(l/2.3,q/3.7,3)+.18*vn(l/.7,q/.6);return o*k};
const ROWS=256,CAP=14;
// ed: one of the edges of mount.mjs. l runs along it from left to right, 0 in the middle of the lip
export function wall(ed,{n=256,cell=.5}={}){const LIP=ed.f.lip,EDGE=ed.L,A=40,nx=Math.ceil((EDGE.length-80)/cell/n),mid=(EDGE.length-1)/2,w=n*nx+1,h=ROWS+1,P=new Float32Array(w*h*3),info=new Float32Array(w*h*2);
  // which way out is, held steady over some metres, or the sheet would fold in the bays
  const E=l=>{const i=cl(l,0,EDGE.length-1.001),k=floor(i),t=i-k;return[mix(EDGE[k][0],EDGE[k+1][0],t),mix(EDGE[k][1],EDGE[k+1][1],t)]},out=l=>{const a=E(l-11),b=E(l+11),d=hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/d,(b[0]-a[0])/d]};
  for(let i=0;i<w;i++){const l=min(EDGE.length-20,A+i*cell),c=CLIFF(l-mid),[x,y]=E(l),N=out(l),q=su(x+N[0]*-1,y+N[1]*-1),atLip=q&&abs(q[0]-LIP)<14?sst(20,10,abs(q[1])):0,ridden=q&&abs(q[0]-LIP)<70?sst(190,170,abs(q[1])):0;   // wherever one can ride off it the snow ends in a plain edge: a cornice that stands up would hide the valley from who comes to it
    const up=(d)=>ground(x-N[0]*d,y-N[1]*d,undefined,[max(.01,d),l-mid,ed],1),low=(d)=>ground(x+N[0]*d,y+N[1]*d,undefined,[-d,l-mid,ed],-1);const zt=up(1.2),zb=min(low(7),low(13),low(3)+2)-2.5,H=max(.5,zt-zb);
    // 1. the snow on top comes out from under the plateau and hangs a little over the rock
    const lipO=(.55+.75*(.5+.5*vn(l/7,3))+.35*vn(l/2.2,9))*(1-atLip)*(1-.6*ridden)+.12*atLip,over=(.16+.5*(.5+.5*vn(l/11,5))*(1-atLip))*(1-.94*ridden);
    let first=0;for(let j=0;j<h;j++){const k=(j*w+i)*3;let d,z,m=0;if(j<=CAP){const t=j/CAP;if(t<.55){const e=mix(4.6,.25,t/.55);d=-e;z=up(e)+mix(-.35,over-.10*ridden,sst(0,.6,t/.55))*(1-atLip)-(atLip?.03*atLip+(t<.1?.2:0):0)}else{const a=(t-.55)/.45*2.5;d=-.25+(lipO+.25)*Math.sin(min(a,1.57))-(a>1.57?(a-1.57)*.55:0);z=up(.25)+over*(1-atLip)-(1-Math.cos(a))*(.42+.3*over)}first=z}
      else{const t=(j-CAP)/(ROWS-CAP),qz=mix(first,zb,t**1.12),Q=layer(x,y,qz),Q0=layer(x,y,zt);const wake=sst(0,.02,t);d=mix(lipO*.5,.15+relief(l,Q,Q0)*mix(.35,1,sst(0,.12,t))*sst(-.02,.10,t)+3.2*sst(0,.12,t)+(zt-qz)*.05,wake);if(d<.6)d=.6+(d-.6)*.12;z=qz;m=1;
        // where it stands behind the lip nothing may reach into the way of who takes off
        if(atLip>0)d=mix(d,min(d,.35+(zt-qz)*.30),atLip)}
      d*=mix(.25,1,c);P[k]=x+N[0]*d;P[k+1]=y+N[1]*d;P[k+2]=z-(1-c)*.8;info[(j*w+i)*2]=l;info[(j*w+i)*2+1]=m?min(9,max(0,zt-P[k+2])):0/* how far below the edge, metres: the first of them is snow (peak-rock.js) */}}
  return{P,w,h,n,nx,ny:ROWS/n,info}}
// ---------- rock that stands by itself: a stack of beds, each a block with some seven faces, a little shifted on the one below. C: points along its middle {p, r}. gives rings of m points; the faces go through from bed to bed, so that it reads as one body
export const stack=(C,m,seed,put,faces=8)=>{const r=dice(seed*131+7),A=Array.from({length:faces},(_,i)=>({a:(i+.36*(r()-.5)*2)/faces*2*Math.PI,d:.80+.30*r()})),R=[];let L=0;C.forEach((c,i)=>{const a=C[max(0,i-1)].p,b=C[min(C.length-1,i+1)].p;if(i)L+=hypot(c.p[0]-a[0],c.p[1]-a[1],c.p[2]-a[2]);const t=nrm_([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),s=nrm_(abs(t[2])>.5?[1-t[0]*t[0],-t[0]*t[1],-t[0]*t[2]]:[-t[0]*t[2],-t[1]*t[2],1-t[2]*t[2]]),w=[t[1]*s[2]-t[2]*s[1],t[2]*s[0]-t[0]*s[2],t[0]*s[1]-t[1]*s[0]];
   R.push(Array.from({length:m},(_,k)=>{const f=k/m*2*Math.PI,co=Math.cos(f),si=Math.sin(f),n=[0,1,2].map(j=>s[j]*co+w[j]*si),z=c.p[2]+n[2]*c.r*.8,q=layer(c.p[0],c.p[1],z)*1.7+seed*61,B=bedOf(q),bd=BED[B],e=(q-bd.q)/bd.T;
    let d=9;for(const[i,F]of A.entries()){const g=Math.cos(f-F.a-.10*(h2(B,i*3+seed)-.5));if(g>.12)d=min(d,F.d*(1+.24*(h2(B>>1,i+seed*5)-.5)+.15*(h2(B,i+seed*9)-.5))/g)}d=min(d,1.32);
    const rim=(1-e)*bd.T/1.7;let o=c.r*d-bd.soft*.55*sst(0,.15,e)*sst(1,.8,e)-.28*bd.led*(1-sst(0,.5,rim))-.16*(1-sst(0,.10,min(e,1-e)*bd.T));
    const cr=1-abs(vn(f*2.2+seed,c.r*.3+B*.23));o-=.55*cr**12*c.r*.25;o+=.22*fbm(f*3.1+seed,q/2.1,3)*c.r*.4+.07*vn(f*13,q*1.9);return[c.p[0]+n[0]*o,c.p[1]+n[1]*o,c.p[2]+n[2]*o]}))});put(R,C,m)};
const nrm_=v=>{const l=hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]};
