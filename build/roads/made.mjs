// The country behind the coast and the canyon, which are no real places: a shore that goes on as it does by the road, and behind it ranges cut by their own rivers (coast) or a high desert of mesas, buttes and benches in level beds (canyon). far(road, sheet to be filled, the land that is there round the road): TURN says from where on the new land takes over
import {Grid,erode,fbm,ridge,vn,mix,sst,segd,cl,strata,blunt} from '../peak/terra.mjs';
import {FROM} from '../../farther.js';
const {min,max,abs,hypot,floor,exp}=Math,SEA=-150;
// the shore, in metres of the game, the sea on its left: at the canyon it comes from the west, at the coast from the south
const EAST=[[0,480],[2300,3300],[4300,6100],[7900,8800],[11900,10600],[18800,15200],[31000,19500],[46000,30500],[80000,41000]],SHORE={canyon:[[-78000,-9500],[-52000,-7600],[-24000,-7300],[-9000,-7200],[-5000,-2500],...EAST],coast:[[-9000,-80000],[-4800,-45000],[-2700,-25000],[-1700,-12000],[-1100,-5000],[-700,-1900],...EAST.slice(0,3),[7000,8800],[8200,15500],[10600,18200],[13000,16600],[13600,13000],...EAST.slice(5)]};
export const shore=(x,y,r)=>{const L=SHORE[r],near=sst(2500,9000,hypot(x-700,y)),wx=x+900*near*fbm(x/5200,y/5200+4,4),wy=y+900*near*fbm(x/5200+9,y/5200,4);let d=1e18,o=1;for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,e]=L[i],X=c-a,Y=e-b,t=cl(((wx-a)*X+(wy-b)*Y)/(X*X+Y*Y)),q=(wx-a-X*t)**2+(wy-b-Y*t)**2;if(q<d){d=q;o=X*(wy-b)-Y*(wx-a)>0?-1:1}}return Math.sqrt(d)*o};
// a mountainous cape before the rider, some fifteen kilometres off where the road looks into the sun
const cape=(x,y)=>exp(-(((x-10700)/3000)**2+((y-14200)/3900)**2));
// from where to where the new land takes over: at the coast the mountains that stood there stay longer
export const TURN={canyon:[5600,9200],coast:[8500,14000]};
// a table that stands where a slow noise is high: a wall, and rubble at its foot that is as steep as rubble lies
const table=(n,t,hi,wall)=>{const u=(n-t)/wall;return hi*(.40*sst(-3.2,0,u)**1.6+.60*sst(0,.55,u))};
const DUST=(x,y,d)=>{const lo=40+min(420,d*.034)+60*fbm(x/9000,y/9000,4),wx=x+1500*fbm(x/7000+2,y/7000,4),wy=y+1500*fbm(x/7000,y/7000+6,4),n=fbm(wx/9500+3,wy/9500+1,3)*1.15+.10*fbm(x/1500,y/1500,3),m=fbm(wx/4200+13,wy/4200+31,3)+.10*fbm(x/900,y/900,3),f=sst(2500,9000,d);
  // the high plateau far inland, its edge one long scarp with bays, then single tables before it, and slender ones left of others
  const pl=.62*sst(17000,42000,d)+n*.62;return SEA+lo*sst(0,2600,d)+f*(table(pl,.30,330,.030)+table(pl,.47,300,.034)+table(pl,.66,340,.040)+table(m,.21,210,.026)*sst(.62,.20,pl)+table(m,.33,150,.022)*sst(.62,.20,pl))+(24*fbm(x/700,y/700,4)+60*fbm(x/2100,y/2100+3,4))*sst(150,1500,d)};
// hard beds over soft ones, 118 m each, a little tilted, as the paint has them (farther.js, canyon): a slope of rubble, a wall, a bench on top. k: how much of it
export const beds=(x,y,h,k)=>{if(k<=0||h<SEA+40)return h;const w=.020*x-.014*y+16*fbm(x/2400+5,y/2400,3),u=(h+w)/118,i=floor(u),t=u-i,s=t<.58?.40*t/.58:t<.74?.40+.58*(t-.58)/.16:.98+.02*(t-.74)/.26;return mix(h,(i+s)*118-w,k*sst(SEA+40,SEA+160,h))};
export function far(road,b,old,say){const n=b.n,rocky=road==='canyon';
  if(rocky){for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=b.X(i),y=b.Y(j),d=shore(x,y,road);b.h[j*n+i]=d<0?SEA-20:DUST(x,y,d)}say('tables');erode(b,{steps:5,dt:3e4,K:2.6e-6,soft:.62,hard:7,beds:1,edge:(x,y)=>b.at(x,y)<SEA+1,drain:false});say('gullies')}
  else{// chains that run along the shore, the higher the farther inland, lifted for some million years and cut by their rivers
    const g=new Grid(512,288,b.cx,b.cy),D=new Float32Array(512*512);for(let k=0;k<D.length;k++)D[k]=shore(g.X(k%512),g.Y(k/512|0),road);const U=(x,y)=>{const d=D[cl(Math.round((y-g.y0)/288-.5),0,511)*512+cl(Math.round((x-g.x0)/288-.5),0,511)];if(d<=0)return 0;const wx=x+2600*fbm(x/11000,y/11000,3),wy=y+2600*fbm(x/11000+5,y/11000,3),a=(wx*.62-wy*.35),e=(-wx*.35-wy*.62),ch=.45+.75*ridge(a/26000+2.3,e/8200+.4,3);return .00052*ch*mix(1.1,2.0,sst(1000,16000,d))*(.75+.5*vn(x/3000,y/3000))+.0013*cape(x,y)*(.6+.8*ridge(x/4200,y/4200,3))};
    for(let k=0;k<D.length;k++)g.h[k]=D[k]<0?SEA-20:SEA+4+min(300,D[k]*.05)+40*fbm(g.X(k%512)/2600,g.Y(k/512|0)/2600,5);erode(g,{steps:46,dt:1.2e5,K:3.0e-6,U,soft:.62,hard:.95,beds:.5,edge:(x,y)=>D[cl(Math.round((y-g.y0)/288-.5),0,511)*512+cl(Math.round((x-g.x0)/288-.5),0,511)]<0});say('chains');
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=b.X(i),y=b.Y(j),d=shore(x,y,road);b.h[j*n+i]=d<0?SEA-20:max(SEA+2+min(40,d*.2),g.cubic(x,y)+34*fbm(x/900,y/900,5)*sst(200,2500,d))}erode(b,{steps:5,dt:6e4,K:4e-6,soft:.70,hard:1.5,beds:.6,edge:(x,y)=>b.at(x,y)<SEA+1,drain:false});say('valleys')}
  // round the road lies what was there before
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=b.X(i),y=b.Y(j),d=hypot(x-b.cx,y-b.cy),t=sst(...TURN[road],d+500*fbm(x/2500,y/2500,3));if(t<1)b.h[j*n+i]=mix(old.at(x,y),b.h[j*n+i],t)}
  if(rocky)for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=b.X(i),y=b.Y(j);b.h[j*n+i]=beds(x,y,b.h[j*n+i],sst(FROM[road]+100,FROM[road]+1700,hypot(x-b.cx,y-b.cy)))}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)b.h[j*n+i]-=((b.X(i)-b.cx)**2+(b.Y(j)-b.cy)**2)/2/(6371e3/(1-.13))}
