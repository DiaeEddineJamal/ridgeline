// The plan of the land round the long snow course. Told along the course and not by places on a map: for every part how the land lies to its left and its right, out to three kilometres. Out of that comes a smooth mountain (macro), three edges cut through it where one takes off, and near the way the exact ground one rides on.
import {W,RUN,path,place,crown,RHW,FINISH,drop,wider,half,mix,cl,sst,fbm,vn,ridge,hypot,min,max,abs,floor,exp,sin,cos,PI,Grid,sign,h2,OUT,have,save,read,lap} from './base.mjs';
import {FLIGHTS,PARTS,P_,inPart,CUTS,cutAt,across,CLOUDS,LAKE,LIPS} from '../../peak-mount.js';import {shape,beside,NOTCHES} from '../../peak-shape.js';import {mid,insideOf,BAND} from '../../peak-ways.js';
export {CUTS};export const LAKEZ=path.at(FINISH+60).z;
// where the four near pictures of shade lie, and the far one: x0, y0, width (peak-rock.js has the same numbers)
export const TILE=2048,TX=-684,TY=-200,NT=4,MID=[300,3400];
const {ridge:R,gully:U,icefall:I,glacier:G,forest:F,village:V,cornices:E,gorge:O,shelf:S,meadow:M}=P_,[f1,f2,f3]=FLIGHTS;
// ---------- how the land lies beside the way: metres over what is ridden, at so many metres beyond its edge. [metre, left, right]
const T=[0,8,20,45,90,180,350,700,1500,3000],SIDES=[
 [0,           [0,2,6,16,30,40,20,-120,-700,-1700],      [0,-1,-5,-18,-46,-110,-250,-560,-1300,-1900]],
 [R-20,        [0,1,4,10,14,0,-60,-300,-900,-1800],      [0,-1,-5,-20,-54,-130,-290,-620,-1300,-1900]],
 [R+90,        [0,-1,-5,-19,-50,-120,-270,-600,-1200,-1900],[0,-1,-6,-24,-64,-150,-320,-680,-1350,-1950]],
 [R+330,       [0,-1,-5,-20,-56,-130,-280,-600,-1200,-1900],[0,-1,-6,-26,-70,-160,-330,-680,-1350,-1950]],
 [U-60,        [0,1,3,6,14,10,-60,-360,-1000,-1800],     [0,0,-1,-6,-22,-80,-210,-560,-1250,-1900]],
 [U+70,        [0,9,27,66,118,150,120,-120,-800,-1700],  [0,8,24,58,100,120,60,-240,-1000,-1800]],
 [f1.lip-160,  [0,10,30,72,128,170,150,-60,-700,-1600],  [0,9,26,58,92,96,20,-300,-1000,-1700]],
 [f1.lip-40,   [0,3,8,18,40,66,70,-60,-700,-1600],       [0,2,5,12,24,20,-60,-330,-1000,-1700]],
 [f1.lip+20,   [0,4,14,46,110,190,220,60,-600,-1500],    [0,1,-3,-20,-66,-160,-310,-620,-1100,-1600]],
 [(f1.lip+f1.land)/2,[0,3,10,34,90,170,220,90,-500,-1300],[0,0,-4,-24,-74,-170,-330,-640,-1050,-1500]],
 [f1.land+30,  [0,3,9,26,64,130,190,90,-450,-1200],      [0,2,5,9,8,-20,-120,-420,-900,-1400]],
 [I+240,       [0,3,10,28,66,140,220,140,-400,-1200],    [0,2,6,14,24,22,-40,-330,-850,-1350]],
 [G+60,        [0,1,4,12,34,90,180,140,-350,-1150],      [0,0,-1,-3,-12,-50,-150,-420,-900,-1350]],
 [G+430,       [0,1,3,10,30,80,170,130,-350,-1100],      [0,0,0,-2,-10,-44,-140,-400,-860,-1300]],
 [F+100,       [0,2,6,16,36,80,150,120,-330,-1050],      [0,1,4,10,18,12,-60,-300,-760,-1200]],
 [V+40,        [0,2,5,10,20,50,120,110,-300,-1000],      [0,2,4,7,9,2,-50,-260,-700,-1150]],
 [E-60,        [0,1,3,7,16,40,90,60,-320,-960],          [0,1,2,4,2,-16,-80,-280,-680,-1100]],
 [E+60,        [0,-2,-7,-26,-66,-130,-200,-330,-560,-900],[0,-2,-8,-32,-84,-170,-290,-480,-760,-1050]],
 [E+430,       [0,-2,-7,-24,-60,-110,-160,-260,-480,-840],[0,-2,-9,-34,-86,-170,-280,-440,-690,-980]],
 [O+50,        [0,20,44,80,112,130,110,-20,-340,-780],   [0,18,40,74,100,96,30,-180,-520,-900]],
 [f2.lip-150,  [0,20,46,86,122,150,150,40,-280,-700],    [0,17,38,70,92,84,20,-170,-480,-850]],
 [f2.lip-40,   [0,4,10,24,50,84,110,40,-260,-660],       [0,3,7,14,26,24,-20,-180,-460,-800]],
 [f2.lip+20,   [0,3,12,44,104,180,230,170,-160,-560],    [0,1,-1,-12,-44,-100,-190,-330,-500,-700]],
 [(f2.lip+f2.land)/2,[0,3,9,30,80,150,220,200,-80,-440], [0,0,-3,-16,-50,-110,-190,-300,-420,-560]],
 [f2.land+40,  [0,2,6,18,48,104,180,210,0,-330],         [0,1,1,-2,-14,-46,-110,-210,-330,-440]],
 [f3.lip+10,   [0,3,9,28,66,120,190,220,60,-280],        [0,1,1,-5,-22,-56,-110,-190,-290,-400]],
 [M+20,        [0,2,5,15,40,90,160,220,110,-220],        [0,1,2,2,-4,-22,-60,-130,-230,-340]],
 [M+330,       [0,1,3,9,26,64,130,210,170,-120],         [0,1,2,3,3,-2,-20,-70,-160,-270]],
 [FINISH-130,  [0,.6,1.4,4,14,44,110,200,190,-60],       [0,.6,1,1,.6,0,-6,-40,-120,-220]],
 [FINISH+40,   [0,.1,.1,.2,2,24,90,190,190,-30],         [0,.1,.1,.1,.1,0,-1,-30,-110,-210]],
 [FINISH+260,  [0,0,0,0,1,16,80,180,180,-30],            [0,0,0,0,0,0,-3,-34,-110,-210]],
 [FINISH+900,  [0,1,3,8,20,60,120,200,160,-60],          [0,0,-1,-4,-14,-34,-60,-90,-140,-220]]];
const kn=(l,t)=>{let i=1;while(i<T.length-1&&T[i]<t)i++;const a=T[i-1],b=T[i],x=cl((t-a)/(b-a));return l[i-1]+(l[i]-l[i-1])*x};
// within 180 m the plan the ride has as well (peak-shape.js), from 350 m on the table above
export const side=(s,o,t)=>t<=180?beside(s,o,t):t<350?mix(beside(s,o,180),side_(s,o,350),(t-180)/170):side_(s,o,t);
const side_=(s,o,t)=>{let i=1;while(i<SIDES.length-1&&SIDES[i][0]<s)i++;const a=SIDES[i-1],b=SIDES[i],k=o>0?2:1;return mix(kn(a[k],t),kn(b[k],t),sst(a[0],b[0],s))};
// ---------- the edges: one goes through every lip, straight as the lip itself for forty metres, then with bays and noses, falling back up the hill to both sides. l runs from its left end to its right one
const LONG=330;export const EDGES=FLIGHTS.map((f,q)=>{const p=path.at(f.lip-.05),c=cos(p.h),z=sin(p.h),L=[];for(let l=-LONG-60;l<=LONG+60;l++){const a=abs(l),k=sst(16,60,a),d=-k*max(0,7+.11*(a-16)+6*vn(l/47+q*9,3)+3.5*vn(l/19+q*5,7));L.push([p.x+c*l+z*d,p.y-z*l+c*d])}return{f,q,L,x:p.x,y:p.y,c,z}});
// how far a place lies behind (above 0, on the upper land) or before an edge, and at which metre along it
export const edgeOf=(e,x,y)=>{const dx=x-e.x,dy=y-e.y,l=dx*e.c-dy*e.z,a=dx*e.z+dy*e.c,i=cl(round_(l+LONG+60),0,e.L.length-1);let b=1e18,k=i;const r=abs(a)<60?26:6;for(let j=max(0,i-r);j<=min(e.L.length-1,i+r);j++){const d=(e.L[j][0]-x)**2+(e.L[j][1]-y)**2;if(d<b){b=d;k=j}}const A=e.L[max(0,k-1)],B=e.L[min(e.L.length-1,k+1)],m=hypot(B[0]-A[0],B[1]-A[1])||1,tx=(B[0]-A[0])/m,ty=(B[1]-A[1])/m,px=x-e.L[k][0],py=y-e.L[k][1],n=tx*py-ty*px,al=tx*px+ty*py;return[abs(al)<1.5?-n:-sign(n)*Math.sqrt(b),k-LONG-60+al]};
const round_=Math.round;
export const CLIFF=l=>1-sst(LONG-150,LONG-20,abs(l));
export const edge=(x,y)=>{let b=null;for(const e of EDGES){if(abs(y-e.y)>260||hypot(x-e.x,y-e.y)>LONG+90)continue;const q=edgeOf(e,x,y);if(!b||abs(q[0])<abs(b[0]))b=[q[0],q[1],e]}return b};
// ---------- the smooth mountain, on a grid of eight metres for every stretch between two edges: every twelve metres of the course says how high the land would be as seen from there, the near ones count most
const C8=8,NX=258,NY=1026,X0=TX-8,Y0=TY-8,CUTS4=[0,...FLIGHTS.map(f=>f.lip),FINISH+900];
const ZL=s=>path.at(s).z-drop(s),smp=(a,b,d)=>{const l=[];for(let s=a;s<=b;s+=d){const p=path.at(s),c=mid(s),X=p.x+cos(p.h)*c,Y=p.y-sin(p.h)*c;l.push({s,x:X,y:Y,c:cos(p.h),z:sin(p.h),h:ZL(s),w:half(s)})}return l};
const field=(l,x,y,pw=3)=>{let a=0,n=0;for(const p of l){const dx=x-p.x,dy=y-p.y,q=dx*dx+dy*dy,w=1/(q*q*(pw>2?q/1e4:1)+3e4),u=dx*p.c-dy*p.z,d=Math.sqrt(q);a+=w*(p.h+side(p.s,u<0?-1:1,max(0,d-p.w))*1);n+=w}return a/n};
class Rect{constructor(nx,ny,cell,x0,y0,h){Object.assign(this,{nx,ny,cell,x0,y0,h:h||new Float32Array(nx*ny)})}
  cubic(x,y){const{nx,ny,h}=this,u=cl((x-this.x0)/this.cell,1,nx-2.001),v=cl((y-this.y0)/this.cell,1,ny-2.001),i=floor(u),j=floor(v),w=f=>{const g=1-f;return[g*g*g/6,(3*f*f*f-6*f*f+4)/6,(3*g*g*g-6*g*g+4)/6,f*f*f/6]},a=w(u-i),b=w(v-j);let s=0;for(let q=0;q<4;q++){const k=(j+q-1)*nx+i-1;s+=b[q]*(a[0]*h[k]+a[1]*h[k+1]+a[2]*h[k+2]+a[3]*h[k+3])}return s}
  at(x,y){const n=this.nx,u=cl((x-this.x0)/this.cell,0,n-1.001),v=cl((y-this.y0)/this.cell,0,this.ny-1.001),i=floor(u),j=floor(v),a=u-i,b=v-j,k=j*n+i,h=this.h;return(h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+n]*(1-a)+h[k+n+1]*a)*b}}
const KEY='macro4_'+Math.round([200,700,1000,1300,1700,2300,2900,3500,3900,4500,5100,5800,6500,7000].reduce((a,s)=>(a*17+[20,45,90,180].reduce((q,t)=>q+beside(s,1,t)*3+beside(s,-1,t),0)*10)%1e9,1))+'_'+Math.round(SIDES.flat(3).reduce((a,v,i)=>(a*31+v*7+i)%1e9,1))+'_'+Math.round(FINISH);
const macros=(()=>{const l=[];for(let q=0;q<4;q++){const n=KEY+'_'+q+'.f32';if(have(n)){l.push(new Rect(NX,NY,C8,X0,Y0,read(n)));continue}const g=new Rect(NX,NY,C8,X0,Y0),A=q?CUTS4[q]+2:0,B=CUTS4[q+1]-1,P=smp(A,B,12),y0=Math.min(...P.map(p=>p.y))-1100,y1=Math.max(...P.map(p=>p.y))+1100;for(let j=0;j<NY;j++){const y=Y0+j*C8;if(y<y0||y>y1){g.h.fill(-2000,j*NX,(j+1)*NX);continue}const N=P.filter(p=>abs(p.y-y)<1100);for(let i=0;i<NX;i++)g.h[j*NX+i]=field(N,X0+i*C8,y)}save(n,g.h);l.push(g)}return l})();lap('the smooth mountain');
// the whole of it far off, coarse: for the hills
const ALL=smp(0,FINISH+700,40);export const wide=(x,y)=>field(ALL,x,y,3);
// ---------- metre of the course and metres across for a place, by squares of 8 m, as far as 260 m off
const CS=8,where=new Map();for(let s=0;s<FINISH+700;s+=2){const p=path.at(s),R_=s%16<2?33:9;for(let i=-R_;i<=R_;i++)for(let j=-R_;j<=R_;j++){const a=floor(p.x/CS)+i,b=floor(p.y/CS)+j,d=((a+.5)*CS-p.x)**2+((b+.5)*CS-p.y)**2,k=a*65536+b,q=where.get(k);if(!q)where.set(k,[s,d]);else if(d<q[1]){q[0]=s;q[1]=d}}}
export const su=(x,y)=>{const q=where.get(floor(x/CS)*65536+floor(y/CS));if(!q)return null;let s=q[0],p;for(let i=0;i<4;i++){p=path.at(s);const e=(x-p.x)*sin(p.h)+(y-p.y)*cos(p.h);s=cl(s+e*min(1,1/max(.4,1-p.k*((x-p.x)*cos(p.h)-(y-p.y)*sin(p.h)))),0,FINISH+800);if(abs(e)<.002)break}p=path.at(s);return[s,(x-p.x)*cos(p.h)-(y-p.y)*sin(p.h),p.z]};
export const cut=(s,o)=>{const h=cutAt(s,o);return h?h*(.80+.26*fbm(s/17+o*3,h>4?4:3,3)+.10*fbm(s/3.1,o*9,2)):0};
// ---------- snow beside the way: the ridge the groomer leaves, a bank with a steep front, humps behind it. (old plan, same numbers). none where walls of a pipe go on, little on a ridge
export const banked=(s,t,o,x,y)=>{if(t<=0)return 0;const G0=RUN.GATE,snow=sst(G0-6,G0+14,s);let fl=0,lipK=1;for(const f of FLIGHTS){fl=max(fl,sst(f.lip-30,f.lip-8,s)*(1-sst(f.land-6,f.land+30,s)));if(s>f.lip-46&&s<=f.lip+1)lipK=min(lipK,sst(f.lip-6,f.lip-46,s))}
  const thin=max(inPart('ridge',s,20),inPart('cornices',s,20)),pipe=max(inPart('gully',s,30),inPart('gorge',s,30)),lake=sst(FINISH-90,FINISH-20,s);lipK*=(1-.75*thin)*(1-pipe)*(1-.9*lake);
  const w=t+(.9*vn(s/3.7,o*9+3)+.45*vn(s/1.3+7,o*5))*sst(.3,2.2,t),slow=sst(-.42,.40,fbm(s/64+o*5.3,o*2.1,3)*1.5),B=mix(.55,2.7,slow)*lipK*(1-.85*fl),deep=1.6+1.5*slow;
  let h=.17*exp(-(((t-.85-.3*vn(s/9,o))/.42)**2))*(1+.7*vn(s/2.3,o*3))*lipK;const F_=mix(.45,.9,snow);h+=B*sst(F_,F_+deep,w)*(1-.32*sst(4,17,t))+.10*vn(x/1.7,y/1.7)*sst(1.2,3,t)*(1-.6*fl)*(1-lake);
  const a=x*.829+y*.559,b=-x*.559+y*.829;h+=(1.05*max(0,fbm(a/15,b/9,3)*1.7)**1.25+.55*ridge(a/27+4,b/12,2)-.18)*sst(1.6,8,t)*(1-.45*fl)*(1-lake);
  const c=cut(s,o);if(c>.02){const back=sst(2,13,t)*.22*c;h=mix(h,(c-.06)*sst(.42,.62,t)+min(h,1.1)*.45*sst(1,4,t)-back,sst(0,.5,c))}return h};
// great pillows the wind has laid on the ridges and the glacier: a long soft back, a sharp crest, a steep hollow in its lee
const pillow=(x,y)=>{const a=x*.42+y*.91+7*fbm(x/60,y/60,3),b=x*.91-y*.42,p=a/37+.5*vn(b/52,3),f=p-floor(p),k=h2(floor(p),floor(b/52+.5*vn(a/80,5))),up=f<.74?sst(0,.74,f)**1.25:1-sst(.74,1,f)**.75;return up*(1.2+3.4*k)*(.55+.45*sst(-.5,.3,vn(b/34+floor(p)*3.1,7)))};
// cracks in the glacier, across the way the ice flows, wherever it is stretched: 0 none, 1 the middle of one
export const crack=(x,y,s,t)=>{const k=max(inPart('glacier',s,30),.8*inPart('icefall',s,30));if(k<=0||t<4.5||t>190)return 0;const a=y+.18*x+9*fbm(x/47,y/47,3),v=1-abs(vn(x/74+5,a/19)),on=sst(-.10,.16,fbm(x/120+9,y/95,3));return k*on*sst(.925,.972,v)*sst(4.5,9,t)*(1-sst(150,190,t))};
// steep places are no smooth ramps: ribs and gullies down the slope, ledges along it, and where it is a wall needles on its crest
export const craggy=(x,y,z,l,much=1)=>{const st=sst(.62,1.25,l);if(st<=0)return 0;const w=z+.055*x-.035*y,a=fbm(x/90,y/90,4),but=8.5*fbm(x/41,y/41+z/170,4)+3.8*fbm(x/12,y/12+z/50,3)+1.3*fbm(x/4,y/4+z/16,2),n=ridge(x/33+3,y/33-z/210,3)-.45,
  p=(w+26*a+7*fbm(x/24,y/24,3))/17,k=floor(p),q=p-k,T=.25+.75*h2(k,7),on=sst(-.12,.22,fbm(x/57+k*3.7,y/57,3)),led=(sst(.30,.62,q)-q)*17*T*on,p2=(w+9*a+3*fbm(x/19,y/19,3))/4.3,k2=floor(p2),q2=p2-k2,led2=(sst(.3,.75,q2)-q2)*4.3*sst(-.1,.25,fbm(x/21+k2*5.1,y/21,2));return st*much*(but+13*n+led*.75+led2*.55)};
const SHAPE=(x,y)=>{const a=x*.829+y*.559,b=-x*.559+y*.829;return 2.6*fbm(a/74+2,b/46,4)+.85*fbm(a/21,b/11+3,3)};
export const PADS=[];
// the frozen lake: an oval behind and right of the finish. above 0 on the ice, 1 in its middle
const LK=(()=>{const p=place(path,FINISH+130,52),h=path.at(FINISH+130).h;return{x:p[0],y:p[1],c:cos(h),z:sin(h)}})();export const lakeAt=(x,y)=>{const dx=x-LK.x,dy=y-LK.y,a=(dx*LK.z+dy*LK.c)/235,b=(dx*LK.c-dy*LK.z)/150;return 1-hypot(a,b)-.07*vn(x/70,y/70)-.03*vn(x/22,y/22)};
const NAMES=['ridge','cornices','gully','gorge','glacier','icefall','flight1','flight2','flight3','forest','village','shelf','meadow'],amounts=s=>{const o={};for(const n of NAMES)o[n]=inPart(n,s,40);return o},AM=[];for(let s=0;s<FINISH+900;s+=4)AM.push(amounts(s));
// the ground at a place. q: su(x,y), e: edge(x,y). up: 1 the upper land only, -1 the lower one only (for the cliffs, which want both)
export function ground(x,y,q=su(x,y),e=edge(x,y),up=0){
  // which stretch: the one he stands on, or by the edges
  let k=0,z=0,g=[0,0],c=0;const s0=q?q[0]:null;
  const at=(m)=>{const h=m.cubic(x,y);return[h,(m.at(x+5,y)-m.at(x-5,y))/10,(m.at(x,y+5)-m.at(x,y-5))/10]};
  if(e){k=e[2].q;c=CLIFF(e[1]);const hi=at(macros[k]),lo=at(macros[k+1]),u=up?up>0:e[0]>0,soft=60+.35*max(0,abs(e[1])-150),w=sst(-soft,soft,e[0]),d=u?hi:lo;const m=[0,1,2].map(j=>mix(mix(lo[j],hi[j],w),d[j],c));z=m[0];g=[m[1],m[2]];if(up)k=up>0?k:k+1;else k=e[0]>0?k:k+1}
  else{const m=plain_(x,y);k=m[3];z=m[0];g=[m[1],m[2]]}
  if(z<-1500)return null;
  const mine=q&&q[0]>=CUTS4[k]-.2&&q[0]<=CUTS4[k+1]+.2;if(mine&&abs(q[1])<BAND)return band(x,y,q,e,up,k,z,g,c);
  const s=mine?q[0]:0,u=mine?q[1]:0,t=mine?abs(u-mid(s))-half(s):1e9,o=u<0?-1:1,A=mine?AM[min(AM.length-1,round_(s/4))]:null,l=hypot(g[0],g[1]);
  // near the way the land goes by the metre of the course he is at, farther off by the smooth mountain
  let kk=SHAPE(x,y),pipe=0;const lk=y>4800?lakeAt(x,y):-9,lake=lk>-9?sst(-.32,-.02,lk):0;
  if(A){pipe=max(A.gully,A.gorge);kk+=(A.ridge*1.0+A.cornices*.8+A.glacier*1.15)*(pillow(x,y)-1.2)*sst(3,16,t)*(1-sst(120,230,t))}
  const far=1-sst(200,260,t<1e8?t:300);
  if(pipe>0&&t<240){// walls of a gully: towers and notches along their crest
    const nd=ridge(s/58+o*7,t/70+o*3,3)-.42,sp=max(0,1-abs(vn(s/23+o*11,t/34)))**3;kk+=pipe*sst(9,42,t)*(46*nd+30*sp)*(1-sst(150,240,t))}
  if(A&&(A.ridge>0||A.cornices>0)&&t<260)kk-=0;
  const cr=craggy(x,y,z,max(l,pipe>0&&t<130?1.1*pipe:0),1+.4*pipe);kk+=cr;
  kk*=(t<1e8?sst(pipe>.3?1.5:5,pipe>.3?14:34,t):1)*(1-lake);
  if(A&&(A.glacier>0||A.icefall>0))kk-=7.5*crack(x,y,s,t);
  // what falls from the cliffs lies at their foot, and the snow with it
  if(e&&c>0&&(up?up<0:e[0]<0)){const a=-e[0];if(a>=0&&a<44)kk+=7.5*c*(1-a/44)**1.7*(.75+.6*vn(e[1]/15,a/40))*(mine&&t<6?0:1)}
  let w=0;if(mine&&t<130){const steep=pipe>.3;w=1-sst(steep?14:3,steep?60:34,t);const H=half(s),own=q[2]-drop(s)+(abs(u)<RHW?crown(u):-.02)+across(s,cl(u,-H,H))[0]+(t>0?side(s,o,t)*sst(0,3,t)+(t<8?0:0):0);z=mix(z,own,w)}
  z+=kk;if(mine&&t>0&&abs(u)<150)z+=banked(s,t,o,x,y)*(1-sst(16,75,t));
  for(const[px,py,pz,r]of PADS){const X=x-px,Y=y-py;if(X>r*2.1||X<-r*2.1||Y>r*2.1||Y<-r*2.1)continue;const d=hypot(X,Y);if(d<r*2.1&&t>.4)z=mix(pz,z,sst(r,r*2.1,d+.8*vn(x/4,y/4)))}
  // the last metres before an edge bend down
  if(e&&c>.3&&(up?up>0:e[0]>0)&&(!mine||t>-1)){const b=e[0];if(b<5&&b>-1)z-=.9*(1-sst(0,5,b))*c*(mine&&t<2&&abs(s-e[2].f.lip)<8?0:1)}
  // the lake is level, and nothing round the finish lies lower than its ice
  if(lake>0&&t>.4)z=mix(z,mix(max(z,LAKEZ+.9),LAKEZ-.02,sst(-.05,.03,lk)),lake*sst(.4,3,t));
  return z}
// ---------- the ground one rides on, within 200 m of the line: the plan of the ride (shape), and on it waves, pillows, rock and cracks, none of them where a lane runs. d: metres beside the nearest lane
const into=[0],low=s=>{let k=0;for(const[a,,w]of NOTCHES)k=max(k,1-sst(w*.6,w*1.3,abs(s-a)));return k};
export let ROCK=0;   // how much of the last place that was asked is bare rock, for the map of what lies there (field.mjs)
function band(x,y,q,e,up,k,far,g,c){const s=q[0],u=q[1],cm=mid(s),x_=u-cm,o=x_<0?-1:1,t=abs(x_)-half(s),d=max(0,-insideOf(s,u)),S=shape(s,u,into),A=AM[min(AM.length-1,round_(s/4))],p=path.at(s);
  // toward the rim it goes over into the smooth mountain, and so it does right under a cliff, away from the middle
  let w=1-sst(148,197,abs(u));if(k>0)w*=mix(1,sst(CUTS4[k]+2,CUTS4[k]+60,s),sst(30,64,abs(x_)));// the lower land right at the metre of a lip: the table of depths begins behind it
  const own=q[2]-(k>0&&s<=CUTS4[k]+.02?drop(CUTS4[k]+.6):drop(s))+S;let z=mix(far,own,w);
  const free=sst(0,13,d),off=sst(6,28,d),open=1-low(s)*sst(75,50,abs(x_)),lk=y>4800?lakeAt(x,y):-9,lake=lk>-9?sst(-.32,-.02,lk):0,road=sst(GATE_-30,GATE_+20,s);ROCK=0;
  if(d>0||t>0){let kk=SHAPE(x,y)*.85*free;kk+=(A.ridge*.9+A.cornices*.75+A.glacier*1.0+.35*A.icefall+.9*(A.flight1+A.flight2+A.flight3)+.5*A.forest+.25*A.village+.5*A.shelf+.45*A.meadow)*(pillow(x,y)-1.2)*sst(3,17,d);
    // the open slopes roll: hollows and backs of some fifty metres, on which one takes off by himself
    kk+=(A.flight1+A.flight2+A.flight3+.7*A.glacier+.5*A.shelf+.5*A.meadow+.4*A.forest)*2.4*fbm(x/43+5,y/52,2)*sst(6,30,d);
    // steep places are rock: ribs, ledges and needles, but none so near a lane that it would hang over it
    const h=2.5,l=mix(hypot(g[0],g[1]),hypot((shape(s+h,u)-shape(s-h,u))/2/h-p.g,(shape(s,u+h)-shape(s,u-h))/2/h),w),pipe=max(A.gully,A.gorge),cr=craggy(x,y,z,l*(.92+.22*pipe),1);kk+=cr*.55*off;ROCK=sst(.62,.95,l)*sst(3,9,d);
    if(pipe>0){const nd=ridge(s/58+o*7,t/70+o*3,3)-.42,sp=max(0,1-abs(vn(s/23+o*11,t/34)))**3,top=pipe*off*open*sst(12,24,d);kk+=top*(24*max(-.2,nd)+18*sp);ROCK=max(ROCK,top*sst(.25,.6,sp))}
    kk*=(1-lake)*(s<GATE_?mix(.5,1,road)*sst(2,20,t):1);if(A.glacier>0||A.icefall>0)kk-=3.2*crack(x,y,s,max(d-1,0))*sst(2,8,d);z+=kk;
    if(e&&c>0&&(up?up<0:e[0]<0)){const a=-e[0];if(a>=0&&a<44)z+=5.5*c*(1-a/44)**1.7*(.75+.6*vn(e[1]/15,a/40))*sst(4,26,abs(x_)-half(s)*.5)}
    // a low bank where the groomer leaves off, gentle enough to be ridden over, and drifts behind it
    if(s<GATE_)z+=banked(s,t,o,x,y)*(1-sst(16,75,t));else if(d>0)z+=banked(s,d,o,x,y)*.42*sst(0,2.2,d)*(1-sst(16,75,d))}
  for(const[px,py,pz,r]of PADS){const X=x-px,Y=y-py;if(X>r*2.1||X<-r*2.1||Y>r*2.1||Y<-r*2.1)continue;const D=hypot(X,Y);if(D<r*2.1&&d>.4)z=mix(z,mix(pz,z,sst(r,r*2.1,D+.8*vn(x/4,y/4))),sst(.4,3,d))}
  if(e&&c>.3&&(up?up>0:e[0]>0)&&d>1){const b=e[0];if(b<5&&b>-1)z-=.9*(1-sst(0,5,b))*c}
  if(lake>0&&d>.4)z=mix(z,mix(max(z,LAKEZ+.6),LAKEZ-.02,sst(-.05,.03,lk)),lake*sst(.4,5,d));return z}
const GATE_=RUN.GATE;
// the smooth mountain, where no edge is near: its stretches go over into each other, the more softly the farther off
export const plain_=(x,y)=>{let k=0,near=null;for(const e of EDGES){const d=edgeSide(e,x,y);if(d<0)k=e.q+1;if(!near||abs(d)<abs(near[0]))near=[d,e.q]}const at=m=>[m.cubic(x,y),(m.at(x+5,y)-m.at(x-5,y))/10,(m.at(x,y+5)-m.at(x,y-5))/10],e=EDGES[near[1]],r=hypot(x-e.x,y-e.y),S=min(420,60+.35*max(0,r-150));if(abs(near[0])>S)return[...at(macros[k]),k];const w=sst(-S,S,near[0]),hi=at(macros[near[1]]),lo=at(macros[near[1]+1]);return[0,1,2].map(j=>mix(lo[j],hi[j],w)).concat(k)};
const edgeSide=(e,x,y)=>{const d=(x-e.x)*e.z+(y-e.y)*e.c;return -d};
// is that place ice of the lake?
export const onLake=(x,y,z)=>lakeAt(x,y)>.0&&abs(z-LAKEZ)<.25;
// ---------- houses, told by the course: metre, metres across, which way the front looks (90: over the way from the left side), tone. near: with its small parts
const C_=(k,s,u0,h,t=0,near=true)=>{const u=u0+(abs(u0)<45?mid(s):0),p=place(path,s,u);return{k,x:p[0],y:p[1],h:path.at(s).h+h*PI/180,t,near}};
const ROOM_={towerA:12,towerB:11,towerC:14,blockA:18,blockB:16,chaletA:9.5,chaletB:10.5,hut:5};
export const HOUSES=[C_('hut',60,17,265,1),C_('chaletA',150,-24,75,1),C_('hut',206,-19,95,2),C_('hut',R+18,16,250,0),
  C_('chaletB',V-24,-24,75,1),C_('hut',V-6,21,262,0),C_('towerA',V+38,-30,80,2),C_('chaletA',V+30,25,265,1),C_('blockB',V+84,-33,88,1),C_('towerC',V+92,31,272,0),C_('chaletA',V+128,-22,82,0),C_('blockA',V+146,33,265,2),C_('towerB',V+176,-29,92,1),C_('chaletB',V+196,24,260,2),C_('chaletA',V+226,-23,88,2),C_('towerA',V+252,32,268,0),C_('hut',V+262,-19,95,1),C_('blockB',V+302,-31,92,0),C_('chaletB',V+318,25,265,1),C_('towerC',V+352,33,270,2),C_('chaletA',V+364,-24,85,1),C_('towerB',V+402,-31,95,0),C_('chaletA',V+412,23,262,0),C_('hut',V+448,-20,90,2),C_('chaletB',V+462,26,268,1),C_('blockA',V+498,-35,88,2),C_('chaletA',V+522,24,265,2),
  C_('towerA',V+70,-78,70,1,false),C_('blockA',V+130,-82,84,0,false),C_('towerB',V+206,-74,95,2,false),C_('towerC',V+286,-84,80,1,false),C_('blockB',V+366,-80,96,0,false),C_('chaletA',V+160,-58,80,1,false),C_('chaletB',V+246,-56,85,0,false),C_('chaletA',V+330,-60,95,2,false),C_('chaletB',V+430,-66,88,1,false),C_('towerB',V+120,72,275,0,false),C_('blockB',V+214,76,264,1,false),C_('towerA',V+306,74,270,2,false),C_('chaletA',V+64,58,262,0,false),C_('chaletB',V+176,56,268,1,false),C_('chaletA',V+390,60,272,2,false),
  C_('hut',S+60,-23,80,1),C_('chaletA',S+170,25,262,0),C_('chaletA',M+92,27,265,1),C_('hut',M+176,-22,85,0),C_('chaletB',M+236,-29,80,2),C_('hut',M+300,31,268,1),C_('chaletA',M+396,-28,95,0),C_('chaletB',M+420,30,262,2),C_('hut',M+470,-24,88,1),C_('chaletA',M+520,28,270,0),C_('chaletA',FINISH-40,-34,95,1),C_('chaletB',FINISH-14,38,268,2),C_('hut',FINISH+34,-27,100,0),C_('chaletA',FINISH+70,-52,120,2),
  // by the ways at the sides
  C_('hut',F+392,-158,60,1),C_('hut',F+330,154,250,2),C_('hut',V+470,-139,70,0),C_('chaletA',V+214,158,262,1),C_('hut',V+262,160,258,2),C_('chaletB',FINISH+22,-122,70,1),C_('hut',FINISH-34,-114,60,2),C_('hut',FINISH-60,112,280,0),C_('hut',FINISH+6,113,275,1)].filter(h=>{const q=su(h.x,h.y);return q&&insideOf(q[0],q[1])<-ROOM_[h.k]-2});
const ROOM=ROOM_;
for(const h of HOUSES){const q=su(h.x,h.y);h.z=ground(h.x,h.y);h.r=ROOM[h.k];h.s=q[0];h.u=q[1]}for(const h of HOUSES)PADS.push([h.x,h.y,h.z,h.r]);
// ---------- where the woods are: how many trees a part has, and patches of them. none higher than TOP, none where it is steeper than a tree can hold
export const TOP=path.at(F).z+60,WOODS=[[0,.0],[I,0],[G+300,0],[G+470,.25],[F+20,.75],[F+110,1.05],[V-40,1.0],[V+30,.34],[E-40,.40],[E+60,.30],[E+430,.42],[O+40,.55],[f2.lip,.8],[f2.land,.95],[f3.land,.92],[M+300,.80],[FINISH,.62],[FINISH+400,.7]];
export const wood=(x,y,z,sl)=>{const big=fbm(x/520+3,y/520+8,3)*2,mid=fbm(x/150,y/150,3)*2,fine=fbm(x/38+5,y/38,2)*2,line=TOP+70*big+30*mid,q=su(x,y);let m;if(q){let i=1;while(i<WOODS.length-1&&WOODS[i][0]<q[0])i++;m=mix(WOODS[i-1][1],WOODS[i][1],sst(WOODS[i-1][0],WOODS[i][0],q[0]));m=mix(m,.85,sst(120,260,abs(q[1])))}else m=.85;
  const ch=1-abs(vn(x/62+.9*vn(x/150,y/150),y/200+3));let w=m-.36+.42*big+.60*mid+.50*fine-.50*ch**5-.30*sst(.12,.42,fbm(x/64+11,y/47,3))*(1-sst(.8,1,m));
  return cl(w)*sst(line+60,line-90,z)*sst(1.12,.72,sl)*sst(LAKEZ+1,LAKEZ+5,z)};
