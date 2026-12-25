// The plan of the land round the snow course: an upper land that carries road, village and run, a lower one with the floor of the flight, the landing slope and the deep basin on the right, and the edge between them, along which the cliffs stand.
import {W,RUN,path,place,crown,RHW,GATE,LIP,LAND,FINISH,drop,wider,half,mix,cl,sst,fbm,vn,ridge,hypot,min,max,abs,floor,exp,sin,cos,PI,Grid,log2,sign} from './base.mjs';
const at=(s,u,dz=0)=>{const p=place(path,s,u);return[p[0],p[1],p[2]-drop(s)+dz]};
// ---------- the edge. it runs with the upper land on its left: from the south-east along the right of the run, round the lip, where it is as straight as the lip itself, and along the left of the valley he flies down
const lip=u=>at(LIP-.05,u).slice(0,2),EDGE_=[[3600,-2200],[1500,-420],[760,250],[640,335],[530,430],[462,540],[424,650],[408,745],[408,830],[414,905],[418,975],[409,1040],[394,1078],[370,1090],[350,1072],[341,1040],[333,1014],[316,1001],[300,1001],lip(24),lip(14),lip(6),lip(-6),lip(-14),lip(-24),[214,1022],[198,1046],[193,1085],[180,1128],[181,1178],[166,1226],[163,1276],[140,1322],[121,1376],[76,1418],[22,1462],[-58,1497],[-160,1530],[-290,1552],[-430,1590],[-1100,1800],[-3000,2400]];
const crom=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
export const EDGE=(()=>{const o=[];for(let i=0;i<EDGE_.length-1;i++){const p=k=>EDGE_[cl(k,0,EDGE_.length-1)],n=max(2,Math.round(hypot(p(i+1)[0]-p(i)[0],p(i+1)[1]-p(i)[1])/1));for(let k=0;k<n;k++)o.push([0,1].map(j=>crom(p(i-1)[j],p(i)[j],p(i+1)[j],p(i+2)[j],k/n)))}
  // bays and noses, none at the lip. then even steps of one metre
  const L=o.map((p,i)=>{const a=o[max(0,i-1)],b=o[min(o.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,n=[(b[1]-a[1])/l,-(b[0]-a[0])/l],d=hypot(p[0]-257,p[1]-1008),k=sst(20,70,d)*sst(1600,900,d),w=k*(9*vn(p[0]/47+3,p[1]/47)+5*vn(p[0]/19,p[1]/19+7));return[p[0]+n[0]*w,p[1]+n[1]*w]}),q=[L[0]];let c=0;for(let i=1;i<L.length;i++){let a=L[i-1],b=L[i],l=hypot(b[0]-a[0],b[1]-a[1]);while(c+l>=1){const t=(1-c)/l;a=[mix(a[0],b[0],t),mix(a[1],b[1],t)];q.push(a);l=hypot(b[0]-a[0],b[1]-a[1]);c=0}c+=l}return q})();
// which metre of the edge is nearest, and how far off: above 0 on the upper land. by squares of 16 m
const CELL=16,near=new Map(),REACH=11;EDGE.forEach((p,i)=>{if(i%4)return;const a=floor(p[0]/CELL),b=floor(p[1]/CELL);for(let x=-REACH;x<=REACH;x++)for(let y=-REACH;y<=REACH;y++){const k=(a+x)*65536+b+y,d=hypot((a+x+.5)*CELL-p[0],(b+y+.5)*CELL-p[1]),q=near.get(k);if(!q||d<q[1])near.set(k,[i,d])}});
export const edge=(x,y)=>{let q=near.get(floor(x/CELL)*65536+floor(y/CELL));let b=1e18;if(!q){let m=0;for(let i=0;i<EDGE.length;i+=12){const d=(EDGE[i][0]-x)**2+(EDGE[i][1]-y)**2;if(d<b){b=d;m=i}}q=[m];b=1e18}let k=q[0];for(let i=max(0,q[0]-26);i<=min(EDGE.length-1,q[0]+26);i++){const d=(EDGE[i][0]-x)**2+(EDGE[i][1]-y)**2;if(d<b){b=d;k=i}}const a=EDGE[max(0,k-1)],c=EDGE[min(EDGE.length-1,k+1)],l=hypot(c[0]-a[0],c[1]-a[1])||1,tx=(c[0]-a[0])/l,ty=(c[1]-a[1])/l,dx=x-EDGE[k][0],dy=y-EDGE[k][1];
  // to the left of the way it runs lies the upper land
  const n=tx*dy-ty*dx,al=tx*dx+ty*dy;return[abs(al)<1.5?n:sign(n)*Math.sqrt(b),k+al]};
// how much of a cliff it is: the two lands come together at both ends
export const FROM=EDGE.findIndex(p=>p[0]<730),TO=EDGE.length-1-EDGE.slice().reverse().findIndex(p=>p[0]>-330);
export const CLIFF=l=>sst(FROM,FROM+170,l)*sst(TO,TO-200,l),SOFT=l=>70+.35*max(0,FROM-l,l-TO);
// ---------- smooth surfaces through points: thin plates (Duchon)
const plate=P=>{const n=P.length,m=n+3,A=Array.from({length:m},()=>new Float64Array(m+1)),U=r2=>r2<1e-9?0:r2*Math.log(r2)*.5;P.forEach((p,i)=>{for(let j=0;j<n;j++)A[i][j]=U(((p[0]-P[j][0])**2+(p[1]-P[j][1])**2)/1e4);A[i][i]+=(p[3]??0);A[i][n]=1;A[i][n+1]=p[0]/100;A[i][n+2]=p[1]/100;A[n][i]=1;A[n+1][i]=p[0]/100;A[n+2][i]=p[1]/100;A[i][m]=p[2]});
  for(let c=0;c<m;c++){let b=c;for(let r=c+1;r<m;r++)if(abs(A[r][c])>abs(A[b][c]))b=r;[A[c],A[b]]=[A[b],A[c]];for(let r=0;r<m;r++){if(r===c)continue;const f=A[r][c]/A[c][c];if(f)for(let k=c;k<=m;k++)A[r][k]-=f*A[c][k]}}const w=A.map((r,i)=>r[m]/r[i]);return(x,y)=>{let s=w[n]+w[n+1]*x/100+w[n+2]*y/100;for(let i=0;i<n;i++)s+=w[i]*U(((x-P[i][0])**2+(y-P[i][1])**2)/1e4);return s}};
// the course begins higher than when these places were measured, and comes down to the same edge: what lies beside it goes up with it, less and less with the distance
const old_=new W.Path(W.COURSE.slice()),higher=(x,y)=>{let b=1e18,m=0;for(let s=0;s<LIP;s+=10){const p=path.at(s),d=(p.x-x)**2+(p.y-y)**2;if(d<b){b=d;m=s}}return(path.at(m).z-old_.at(m).z+old_.at(LIP-1).z-path.at(LIP-1).z)*(1-sst(160,900,Math.sqrt(b)))},up_=l=>l.map(([x,y,z])=>[x,y,z+higher(x,y)]);
const seq=(a,b,d,f)=>{const o=[];for(let s=a;s<=b+.01;s+=d)o.push(...f(s));return o};
const UP=[...seq(-0,1090,45,s=>[at(s,0)]),...seq(0,460,92,s=>[at(s,55,16),at(s,150,40),at(s,-50,-10),at(s,-150,-32)]),at(1050,22,0),at(1098,20,-1),at(1098,-24,0),
  // right of the run: a shelf that carries woods, then the edge
  ...up_([[330,600,497],[395,720,468],[300,700,480],[372,830,452],[335,905,432],[300,965,416],[372,960,424],[380,1030,417],[372,1070,411],[440,560,520],[560,400,560],[760,230,610],[500,150,680],[900,-100,720],[330,470,535],
  // left of it the terrace with the village, which goes on above the valley, and behind it the slope of the mountain
  [120,820,447],[150,905,433],[60,890,432],[-40,905,434],[-120,960,442],[165,985,421],[80,1000,422],[0,1020,427],[-80,1060,440],[185,1060,417],[120,1100,420],[40,1140,428],[165,1190,418],[90,1220,426],[150,1280,423],[70,1330,438],[-40,1240,452],[-50,1390,470],[-160,1180,478],[-220,1000,480],[-260,820,492],[-170,680,500],[-60,620,492],[-40,740,462],[40,760,460],[-150,820,470],
  [-300,540,545],[-300,300,560],[-320,0,600],[-450,700,580],[-480,1000,585],[-450,1300,590],[-300,1480,560],[-600,1500,690],[-800,1000,780],[-800,500,760],[-800,0,760],[-900,1500,860]])];
const LOW=[...seq(LIP+3,FINISH+280,36,s=>[at(s,0),at(s,22,.0),at(s,-22,.6)]),...seq(LIP+30,LAND,50,s=>[at(s,44,-3),at(s,80,-26),at(s,140,-78),at(s,250,-170),at(s,-48,7)]),...seq(LAND+50,FINISH+240,55,s=>[at(s,45,-4),at(s,85,-22),at(s,150,-66),at(s,-45,7),at(s,-95,24),at(s,-170,58)]),
  // the foot of the cliffs round the upper land, and the basin
  [300,1030,356],[325,1040,349],[330,1090,341],[380,1120,316],[440,1060,300],[448,980,316],[440,900,336],[440,760,378],[455,660,398],[500,560,430],[560,460,478],[660,360,540],[490,980,262],[480,850,300],[500,740,318],[540,640,340],[600,560,380],[520,960,215],[560,820,220],[600,700,228],[680,600,260],[700,460,390],[620,930,120],[680,780,110],[760,640,130],[850,480,230],[760,900,0],[850,700,-20],[980,500,60],[950,900,-120],[1100,700,-130],[1200,400,-60],[1200,1000,-190],[1300,1400,-200],[950,1200,-150],[700,1200,-10],[900,1700,-140],[1200,1900,-210],
  // ahead the shelf ends and goes under the clouds
  [760,2330,40],[850,2500,-50],[1000,2800,-140],[440,2200,120],[250,2250,185],[500,2500,10],[600,2900,-90],
  // under the wall on the left, and the slope that comes down from the mountain behind it
  [192,1180,352],[178,1260,336],[160,1330,328],[130,1400,330],[70,1450,352],[0,1500,380],[-100,1545,420],[-250,1590,500],[-420,1640,580],[-60,1740,385],[-300,1800,540],[-600,1700,740],[-900,1900,900],[-50,1950,310],[-300,2100,500],[-700,2300,760],[50,2300,225],[-200,2700,330]];
// both on a grid of eight metres, which is plenty for something so smooth
const N=321,C=8,X0=-1000,Y0=-250,grid=P=>{const f=plate(P),g=new Grid(N,C,X0,Y0);return g.each((x,y)=>f(x,y))};
export const upper=grid(UP),lower=grid(LOW);
// ---------- metre of the course and metres across for a place, by squares of 8 m, as far as 260 m off
const CS=8,where=new Map();for(let s=0;s<FINISH+420;s+=2){const p=path.at(s),R=s%16<2?33:9;for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){const a=floor(p.x/CS)+i,b=floor(p.y/CS)+j,d=((a+.5)*CS-p.x)**2+((b+.5)*CS-p.y)**2,k=a*65536+b,q=where.get(k);if(!q||d<q[1])where.set(k,[s,d])}}
export const su=(x,y)=>{const q=where.get(floor(x/CS)*65536+floor(y/CS));if(!q)return null;let s=q[0],p;for(let i=0;i<4;i++){p=path.at(s);const e=(x-p.x)*sin(p.h)+(y-p.y)*cos(p.h);s=cl(s+e*min(1,1/max(.4,1-p.k*((x-p.x)*cos(p.h)-(y-p.y)*sin(p.h)))),0,FINISH+500);if(abs(e)<.002)break}p=path.at(s);return[s,(x-p.x)*cos(p.h)-(y-p.y)*sin(p.h),p.z]};
// ---------- walls cut through the snow beside the way: from, to, side (+ right), how high
export const CUTS=[[262,352,1,2.3],[428,487,-1,2.6],[420,489,1,2.9],[545,655,-1,6.0],[584,664,1,3.9],[846,912,1,4.6],[930,985,-1,3.6],[1800,1872,-1,4.2],[1846,1902,1,2.8],[1968,2034,1,3.4]];
export const cut=(s,o)=>{let h=0;for(const[a,b,q,H]of CUTS)if(q===o)h=max(h,H*sst(a-2,a+16,s)*sst(b+2,b-18,s)*(.80+.26*fbm(s/17+q*3,H,3)+.10*fbm(s/3.1,q*9,2)));return h};
// houses stand on level ground: x, y, height, how far it is level. put in by village.mjs
// how the village stands: what (kit.mjs), where, which way its front looks (degrees from north to the east), tone. by the course they are told by metre and metres across, turned as the course runs there. near: with its small parts and all its windows
const V_=(k,x,y,h,t=0,near=true)=>({k,x,y,h:h*PI/180,t,near}),C_=(k,s,u,h,t=0,near=true)=>{const p=place(path,s,u);return{k,x:p[0],y:p[1],h:path.at(s).h+h*PI/180,t,near}};
export const HOUSES=[
  // along the edge over the valley, looking out over it
  V_('towerA',179,1064,80,0),V_('towerC',160,1108,90,2),V_('blockB',156,1160,85,1),V_('towerB',143,1204,100,1),V_('blockA',138,1252,95,0),V_('towerA',118,1298,100,2),V_('chaletB',100,1342,120,1),
  // the middle of it, on the terrace
  V_('towerC',62,1052,60,1),V_('blockB',92,1010,120,0),V_('towerB',28,1000,40,2),V_('blockA',40,1100,70,1),V_('towerA',-22,1048,30,0),V_('blockA',-12,960,140,2),V_('towerB',-70,1000,20,1),V_('blockB',10,1160,60,2),V_('towerC',58,1180,80,0),V_('blockA',-52,1110,45,0,false),V_('towerA',-4,1226,60,1,false),V_('towerB',50,1262,85,2,false),
  // chalets round about
  V_('chaletA',100,948,150,0),V_('chaletB',52,930,170,1),V_('chaletA',8,912,190,2),V_('chaletB',-40,914,165,0,false),V_('chaletA',-86,944,150,1,false),V_('chaletB',-118,1010,110,2,false),V_('chaletA',-108,1070,95,0,false),V_('chaletB',-90,1130,80,1,false),V_('chaletA',-60,1180,85,2,false),V_('chaletA',-46,1262,95,0,false),V_('chaletB',10,1300,90,1,false),V_('chaletA',30,1350,100,2,false),V_('chaletB',-160,980,100,2,false),V_('chaletA',-170,1050,90,1,false),V_('chaletA',-20,870,175,1),V_('chaletB',-70,860,160,0,false),
  // beside the run, so that one rides past them
  C_('hut',668,25,205,2),C_('chaletA',712,-25,65,1),C_('towerA',748,-33,70,2),C_('chaletB',790,-27,75,0),C_('towerB',834,-30,85,2),C_('chaletA',872,-25,80,0),C_('blockA',912,-36,90,1),C_('towerC',956,-34,95,0),C_('chaletB',1012,-28,95,2),C_('towerA',1046,-37,95,1),C_('blockB',806,36,262,1),C_('chaletA',872,30,265,1),C_('towerB',922,33,275,0),C_('hut',966,24,260,1),
  // by the road, and by the last slope
  C_('chaletA',118,-27,75,1),C_('chaletB',232,31,260,0),C_('hut',402,-19,95,2),C_('chaletA',1506,-42,85,0),C_('hut',1606,-32,70,1),C_('chaletB',1700,-38,95,1),C_('chaletA',1886,-31,80,2),C_('hut',1822,25,265,0),C_('chaletB',1936,-30,95,0),C_('chaletA',2046,29,265,1)];
const ROOM={towerA:12,towerB:11,towerC:14,blockA:18,blockB:16,chaletA:9.5,chaletB:10.5,hut:5};
// houses stand on level ground: x, y, height, how far it is level. the height is that of the land there, a little more where it falls away
export const PADS=[];
// how the snow lies beside the way, over the lie of the land: t metres outside of what is ridden. first the ridge the groomer leaves, then a bank with a steep front that slumps here and there, humps behind it
export const banked=(s,t,o,x,y)=>{if(t<=0)return 0;const snow=sst(GATE-6,GATE+14,s),flight=sst(LIP-30,LIP-8,s)*sst(LAND-6,LAND+30,s),lipK=sst(LIP-6,LIP-46,s)+sst(LIP+1,LIP+2,s);
  const w=t+(.9*vn(s/3.7,o*9+3)+.45*vn(s/1.3+7,o*5))*sst(.3,2.2,t),slow=sst(-.42,.40,fbm(s/64+o*5.3,o*2.1,3)*1.5),B=mix(.55,2.7,slow)*lipK*(1-.85*flight),deep=1.6+1.5*slow;
  let h=.17*exp(-(((t-.85-.3*vn(s/9,o))/.42)**2))*(1+.7*vn(s/2.3,o*3))*lipK;
  // on the road the plough has piled it up closer
  const F=mix(.45,.9,snow);h+=B*sst(F,F+deep,w)*(1-.32*sst(4,17,t))+.10*vn(x/1.7,y/1.7)*sst(1.2,3,t)*(1-.6*flight);
  // humps and hollows, longer along the wind than across it
  const a=x*.829+y*.559,b=-x*.559+y*.829;h+=(1.05*max(0,fbm(a/15,b/9,3)*1.7)**1.25+.55*ridge(a/27+4,b/12,2)-.18)*sst(1.6,8,t)*(1-.45*flight);
  const c=cut(s,o);if(c>.02){const back=sst(2,13,t)*.22*c;h=mix(h,(c-.06)*sst(.42,.62,t)+min(h,1.1)*.45*sst(1,4,t)-back,sst(0,.5,c))}return h};
const SHAPE=(x,y)=>{const a=x*.829+y*.559,b=-x*.559+y*.829;return 2.6*fbm(a/74+2,b/46,4)+.85*fbm(a/21,b/11+3,3)};
// steep places are no smooth ramps: ribs and gullies down the slope, ledges along it. gx, gy: how it falls there
export const craggy=(x,y,z,gx,gy)=>{const l=hypot(gx,gy),st=sst(.58,1.15,l);if(st<=0)return 0;const but=6.5*fbm(x/38,y/38+z/140,4)+3.2*fbm(x/11,y/11+z/45,3),p=(z+6*fbm(x/90,y/90,3))/13,q=p-floor(p),led=(sst(.30,.72,q)-q)*13;return st*(but+led*.62)};
const lean=g=>{const o=new Grid(N,C,X0,Y0),p=new Grid(N,C,X0,Y0);for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i;o.h[k]=(g.h[k+1]-g.h[k-1])/2/C;p.h[k]=(g.h[k+N]-g.h[k-N])/2/C}return[o,p]},LU=lean(upper),LL=lean(lower);
// the ground at a place. q: su(x,y), e: edge(x,y). far: what lies beyond the plan, the hills of alps.mjs
export function ground(x,y,q=su(x,y),e=edge(x,y),lower_=false){
  const U=upper.has(x,y,20)?upper.cubic(x,y):null;if(U===null)return null;let up=e[0]>0;const c=e?CLIFF(e[1]):0;let L=null;if(lower_)up=false;
  const sN=q?q[0]:0,onUp=sN<LIP;const t=q?abs(q[1])-half(sN):1e9,o=q&&q[1]<0?-1:1;
  if(!up||c<1){L=lower.cubic(x,y)}
  let z=up?U:L;if(e&&c<1&&up)z=mix(min(U,mix(L,U,sst(-SOFT(e[1]),SOFT(e[1]),e[0]))),U,c);else if(e&&c<1)z=mix(mix(L,U,sst(-SOFT(e[1]),SOFT(e[1]),e[0])),L,c);
  let w=0;if(q&&onUp===up&&abs(q[1])<120){w=1-sst(1.5,30,t);if(!onUp)w=1-sst(8,40,t)}
  const own=q?q[2]-drop(sN)+(abs(q[1])<RHW?crown(q[1]):-.02):0;
  const G=up?LU:LL,gx=G[0].at(x,y),gy=G[1].at(x,y);let k=(SHAPE(x,y)+craggy(x,y,z,gx,gy))*(q?sst(5,34,t):1);
  // what falls from the cliffs lies at their foot, and the snow with it
  if(!up&&c>0){const a=-e[0];if(a<44)k+=7.5*c*sst(4,45,U-L)*(1-a/44)**1.7*(.75+.6*vn(e[1]/15,a/40))}if(q&&!onUp&&sN<LIP+24)k*=.6;
  z=mix(z+k,own,w);if(q&&onUp===up&&t>0&&abs(q[1])<150)z+=banked(sN,t,o,x,y)*(1-sst(16,75,t));
  if(e[0]>1.5||!up)for(const[px,py,pz,r]of PADS){const X=x-px,Y=y-py;if(X>r*2.1||X<-r*2.1||Y>r*2.1||Y<-r*2.1)continue;const d=hypot(X,Y);if(d<r*2.1&&t>.4)z=mix(pz,z,sst(r,r*2.1,d+.8*vn(x/4,y/4))*(1-0)+0*t)}
  // the last metres before the edge bend down
  if(up&&e&&c>.3&&(!q||t>-1)){const b=e[0];if(b<5)z-=.9*(1-sst(0,5,b))*c*(q&&abs(q[1])<half(sN)+2&&abs(sN-LIP)<8?0:1)}
  return z}

for(const h of HOUSES){const r=ROOM[h.k];h.z=ground(h.x,h.y);h.r=r;const q=su(h.x,h.y);h.s=q?q[0]:null;h.u=q?q[1]:null}for(const h of HOUSES)PADS.push([h.x,h.y,h.z,h.r]);
// where the woods are: patches, thinner toward the tree line, ragged where a clearing begins, none where it is steeper than a tree can hold, none before a window. sl: how steep it is there
export const TOP=590,wood=(x,y,z,sl)=>{const big=fbm(x/520+3,y/520+8,3)*2,mid=fbm(x/150,y/150,3)*2,fine=fbm(x/38+5,y/38,2)*2,line=TOP+90*big+40*mid;const ch=1-abs(vn(x/62+.9*vn(x/150,y/150),y/200+3));let w=.37+.55*big+.80*mid+.56*fine-.62*ch**5-.34*sst(.12,.42,fbm(x/64+11,y/47,3));
  // the shelf right of the run, the slopes under the cliffs and those behind the village are wooded for sure, the terrace is not
  const q=edge(x,y);if(q[0]<0)w+=.26;else if(x>300&&y<1000)w+=.30;const v=hypot((x-60)/170,(y-1090)/190);w-=1.15*sst(1.25,.8,v);if(x<-210)w+=.12;
  return cl(w)*sst(line+70,line-130,z)*sst(1.12,.72,sl)};
