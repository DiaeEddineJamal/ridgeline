// The sky of a place out of a scanned one (Poly Haven, CC0): turned so that its sun stands where it does there, the sun itself taken out, and split in two: a small picture with the light, and a large one with the clouds the small one lacks.
import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';import {MA} from './geo.mjs';import {toE9} from './lib.mjs';
const {sin,cos,sqrt,asin,abs,min,max,floor,round,log2,PI,hypot,acos,atan2}=Math;
function hdr(f){const b=fs.readFileSync(f);let p=0,l='';const line=()=>{let e=b.indexOf(10,p);const s=b.toString('latin1',p,e);p=e+1;return s};while((l=line())!=='');const[,H,,W]=line().split(' ').map((v,i)=>i%2?+v:v),D=new Float32Array(W*H*3),r=new Uint8Array(W*4);
  for(let y=0;y<H;y++){p+=4;for(let c=0;c<4;c++)for(let x=0;x<W;){let n=b[p++];if(n>128){n-=128;const v=b[p++];while(n--)r[c*W+x++]=v}else while(n--)r[c*W+x++]=b[p++]}for(let x=0;x<W;x++){const e=r[3*W+x]?2**(r[3*W+x]-136):0;for(let c=0;c<3;c++)D[(y*W+x)*3+c]=r[c*W+x]*e}}return{W,H,D}}
// az: where the sun is to stand, degrees from north. el: how high. sunk: metres a metre the light of the sun outweighs that of the sky, on level ground. warm: its colour
export function sky(file,{az,el,outweigh=1.15,warm=[1,.60,.27],cool=1},out){const{W,H,D}=hdr(path.join(MA,'hdr',file+'.hdr')),L=i=>D[i*3]*.2126+D[i*3+1]*.7152+D[i*3+2]*.0722;let m=0,mi=0;for(let i=0;i<W*H/2;i++){const v=L(i);if(v>m){m=v;mi=i}}
  // the middle of the brightest spot
  {let sx=0,sy=0,w=0;const x0=mi%W,y0=floor(mi/W);for(let y=max(0,y0-20);y<y0+20;y++)for(let x=x0-20;x<x0+20;x++){const v=L(y*W+(x+W)%W);if(v>m*.3){sx+=x*v;sy+=y*v;w+=v}}var X=sx/w,Y=sy/w}
  const el0=90-Y/H*180,shift=X/W-az/360,lift=el0-el;console.log(file,W,H,'sun at',(X/W*360).toFixed(1),'height',el0.toFixed(1),'brightest',m.toFixed(0));
  // the brightness right round the sun is held to what the haze has a few degrees off, so that its disc is not there twice
  const S=[],dir=(x,y)=>{const e=(.5-y)*PI,a=x*2*PI;return[sin(a)*cos(e),cos(a)*cos(e),sin(e)]},sd=dir(X/W,Y/H);let cap=0,cn=0;for(let y=0;y<H/2;y+=2)for(let x=0;x<W;x+=2){const d=dir((x+.5)/W,(y+.5)/H),c=d[0]*sd[0]+d[1]*sd[1]+d[2]*sd[2];if(c>cos(5/57.3)&&c<cos(3.5/57.3)){cap+=L(y*W+x);cn++}}cap=cap/cn*1.6;
  const at=(a,e)=>{// el raised or lowered a little near the horizon, so that the glow sits round the sun
    const q=max(.05,e+lift*max(0,1-abs(e-el)/45)),x=((a/360+shift)%1+1)%1*W-.5,y=(90-q)/180*H-.5,i=floor(x),j=min(H/2-1,max(0,floor(y))),u=x-i,v=y-floor(y),o=[0,0,0];for(const[p,l,w]of[[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,min(H/2-1,j+1),(1-u)*v],[i+1,min(H/2-1,j+1),u*v]]){const k=(l*W+(p+W)%W);const g=min(1,cap/max(1e-9,L(k)));for(let c=0;c<3;c++)o[c]+=D[k*3+c]*g*w}return o};
  // the small picture: 256 x 128, the horizon in the middle, rows closer together near it
  const w=256,h=128,low=new Float32Array(w*h*3),N=6;for(let y=0;y<h/2;y++)for(let x=0;x<w;x++){const c=[0,0,0];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const t=((y+(j+.5)/N)/(h/2)),e=t*t*90,q=at((x+(i+.5)/N)/w*360,e);for(let k=0;k<3;k++)c[k]+=q[k]/N/N}low.set(c,((h/2+y)*w+x)*3);low.set(c,((h/2-1-y)*w+x)*3)}
  let Es=[0,0,0];for(let y=h/2;y<h;y++){const a=(y-h/2)/(h/2),b=(y+1-h/2)/(h/2),e0=a*a*PI/2,e1=b*b*PI/2,k=(sin(e1)**2-sin(e0)**2)/w;for(let x=0;x<w;x++)for(let c=0;c<3;c++)Es[c]+=low[(y*w+x)*3+c]*k}
  const G=.72/Es[1];for(let i=0;i<low.length;i++)low[i]*=G;Es=Es.map(v=>v*G);const s=[sin(az*PI/180)*cos(el*PI/180),cos(az*PI/180)*cos(el*PI/180),sin(el*PI/180)],E1=Es[1]*outweigh/s[2]/(warm[1]),sunE=warm.map(v=>v*E1);
  // the large one
  const BW=4096,BH=640,im=Buffer.alloc(BW*BH*3),smp=(a,e)=>{const x=a*w-.5,y=h/2+sqrt(e/90)*h/2-.5,i=floor(x),j=floor(y),u=x-i,v=y-j,g=(p,l,c)=>low[(min(h-1,l)*w+(p+w)%w)*3+c];return[0,1,2].map(c=>(g(i,j,c)*(1-u)+g(i+1,j,c)*u)*(1-v)+(g(i,j+1,c)*(1-u)+g(i+1,j+1,c)*u)*v)};
  for(let y=0;y<BH;y++){const e=(1-(y+.5)/BH)**2*90;for(let x=0;x<BW;x++){const a=(x+.5)/BW,q=at(a*360,e),l=smp(a,e);for(let c=0;c<3;c++)im[(y*BW+x)*3+c]=min(255,max(0,round((log2(max(1e-5,q[c]*G)/max(1e-5,l[c]))/3+.5)*255)))}}
  fs.writeFileSync(out+'.ppm',Buffer.concat([Buffer.from(`P6 ${BW} ${BH} 255\n`),im]));execFileSync('magick',[out+'.ppm','-quality','88',out]);fs.unlinkSync(out+'.ppm');
  console.log('sky light',Es.map(v=>v.toFixed(2)).join(),'sun',sunE.map(v=>v.toFixed(2)).join());const e9=new Uint32Array(w*h);for(let i=0;i<w*h;i++)e9[i]=toE9([low[i*3],low[i*3+1],low[i*3+2]]);return{low,w,h,sun:s,sunE,Es,e9}}
