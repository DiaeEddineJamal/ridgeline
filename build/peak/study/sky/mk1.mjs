import {Grid,erode,shade,fbm,ridge,vn,mix,cl,sst,segd,snowed,blunt} from './terra.mjs';import fs from 'fs';
const {hypot,exp,abs,min,max}=Math,CX=250,CY=1200,t0=Date.now(),lap=s=>console.log(((Date.now()-t0)/1e3).toFixed(1)+' s',s);
// the ranges: lines in kilometres from the middle of the course (east, north), how hard they are lifted, how wide
export const R=[[[[-1.9,-5],[-1.6,-2.2],[-1.75,.3],[-2.3,2.2],[-3.5,4.4],[-5.2,6.6]],.62,1.0],[[[-1.5,11.5],[1.2,10.2],[3.6,10.6],[6,9.2],[8.2,8.8]],1.28,1.35],[[[6,15],[10.5,13.5],[14.5,11]],1.5,1.7],[[[7.6,4.4],[9.2,1.2],[9.4,-2.2],[8.2,-5.6]],1.12,1.5],[[[13.5,-7],[9,-11],[3,-12.5]],1.25,1.9],[[[-6.6,11],[-8.8,5.5],[-7.6,-1.5],[-9,-8.5]],1.2,1.7],[[[-9,17],[-1,17.4],[4,18.4]],1.4,1.6],[[[16.5,6],[17.6,.5],[16.2,-3.5]],1.45,1.7],[[[-4.5,-10.5],[-.5,-9]],.95,1.5]];
// the deep valley east of the course, and its way out in the north west
const VAL=[[5.6,-20],[4.6,-9],[3.9,-3],[4.2,2],[3.2,5.6],[.4,7.6],[-3.4,8.6],[-5.6,13],[-5,20]];
const U=(x,y)=>{const wx=(x-CX)/1e3+.75*fbm(x/3600,y/3600+3,4),wy=(y-CY)/1e3+.75*fbm(x/3600+7,y/3600,4);let u=0;for(const[l,s,w]of R){const d=segd(wx,wy,l)/w;if(d<3)u=max(u,s*1.22*exp(-d*d))}return .001*(.10+.22*ridge(x/7000+.3,y/7000+.7,3)+u*(.80+.40*vn(x/1900+4,y/1900)))};
let g=new Grid(512,80,CX,CY);for(let j=0;j<512;j++)for(let i=0;i<512;i++)g.h[j*512+i]=-950+80*fbm(g.X(i)/3000,g.Y(j)/3000,5)+500*U(g.X(i),g.Y(j))/.001;
erode(g,{steps:60,dt:1.2e5,K:3.6e-6,U,soft:.60,hard:1.05,beds:.6,log:20});lap('512');
let f=new Grid(1024,40,CX,CY);for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){const x=f.X(i),y=f.Y(j);const wx=(x-CX)/1e3+.5*fbm(x/2600,y/2600+9,3),wy=(y-CY)/1e3+.5*fbm(x/2600+5,y/2600,3),d=segd(wx,wy,VAL)/2.0;f.h[j*1024+i]=g.cubic(x,y)+9*fbm(x/420,y/420,4)-820*exp(-d*d*1.1)}
erode(f,{steps:10,dt:1.2e5,K:4.2e-6,U,soft:.62,hard:2.1,beds:.85,diff:.10,log:5});lap('1024');for(let k=0;k<f.h.length;k++)f.h[k]=Math.max(f.h[k],-1e4);blunt(f,.34,3);snowed(f,{pass:8,from:38,to:52});lap('snow');
fs.writeFileSync('out/L2.f32',Buffer.from(f.h.buffer));shade(f,'out/L2.ppm');
