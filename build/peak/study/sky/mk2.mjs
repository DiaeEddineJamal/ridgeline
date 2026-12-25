// the two finer grids round the course: 10 m to 5 km, 2.5 m to 1.28 km
import {Grid,erode,shade,fbm,vn,mix,cl,sst,snowed,strata,blunt} from './terra.mjs';import fs from 'fs';
const {hypot,max,min,abs}=Math,L2=new Grid(1024,40,250,1200,new Float32Array(fs.readFileSync('out/L2.f32').buffer.slice(0))),Q=JSON.parse(fs.readFileSync('out/path.json')),t0=Date.now(),lap=s=>console.log(((Date.now()-t0)/1e3).toFixed(1)+' s',s);
// how far from the line of the course, on which side (+ right, east), and how high the course lies there
const near=(x,y)=>{let b=1e12,k=0;for(let i=0;i<Q.l.length;i++){const p=Q.l[i],d=(p[0]-x)**2+(p[1]-y)**2;if(d<b){b=d;k=i}}const p=Q.l[k];return[Math.sqrt(b)*((x-p[0])*Math.cos(p[3])-(y-p[1])*Math.sin(p[3])>=0?1:-1),p[2]]};
export const course=(x,y,far)=>{const[u,z]=near(x,y),a=abs(u);const own=z+(u<0?.07*max(0,a-40)+.0001*max(0,a-250)**2:-.035*max(0,a-60)),w=u<0?sst(1000,260,a):sst(1500,330,a);return[mix(far,own,w),a]};
export function make(par,n,cell,cx,cy,o){const g=new Grid(n,cell,cx,cy),A=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=g.X(i),y=g.Y(j);let h=par.cubic(x,y);if(o.blend){const[q,a]=course(x,y,h);h=q;A[j*n+i]=a}g.h[j*n+i]=h+o.rough*fbm(x/o.size,y/o.size,5)}
  const was=g.h.slice();erode(g,o);blunt(g,.30,4);snowed(g,o);
  // at the rim it is the coarser land again
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,e=min(i,j,n-1-i,n-1-j)/n;g.h[k]=mix(par.cubic(g.X(i),g.Y(j)),g.h[k],sst(0,.05,e))}return g}
if(process.argv[1].endsWith('mk2.mjs')){
const L1=make(L2,1024,10,250,1200,{blend:true,rough:7,size:160,steps:9,dt:3e4,K:3.2e-6,soft:.60,hard:3.0,edge:(x,y)=>Math.abs(near(x,y)[0])<60,diff:.10,pass:6});lap('L1');fs.writeFileSync('out/L1.f32',Buffer.from(L1.h.buffer));shade(L1,'out/L1.ppm');
// the finest: no more rivers (their eight directions would show), but ledges, buttresses and chimneys where it is steep, and wind-worn snow where it is not
const L0=new Grid(1024,2.5,150,1000);{const n=1024,g=L0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=g.X(i),y=g.Y(j),e=12,h=L1.cubic(x,y),gx=(L1.cubic(x+e,y)-L1.cubic(x-e,y))/2/e,gy=(L1.cubic(x,y+e)-L1.cubic(x,y-e))/2/e,l=hypot(gx,gy),steep=sst(.75,1.5,l),a=abs(near(x,y)[0]),free=sst(30,120,a);
  const nx=gx/max(l,.01),ny=gy/max(l,.01),al=-ny*x+nx*y; // al: along the cliff
  const but=fbm(x/46,y/46+h/160,4)*16+fbm(x/15,y/15+h/60,3)*5,led=(b=>{const p=(h+7*fbm(x/90,y/90,3))/15,q=p-Math.floor(p);return(sst(.25,.75,q)-q)*15*b})(steep);
  g.h[j*n+i]=h+free*steep*(but*.75+led*.8)+free*(1-steep)*(1.5*fbm(x/70,y/38,4)+.35*fbm(x/9,y/14,3))}snowed(g,{pass:3,amount:.6})}lap('L0');fs.writeFileSync('out/L0.f32',Buffer.from(L0.h.buffer));shade(L0,'out/L0.ppm')}
