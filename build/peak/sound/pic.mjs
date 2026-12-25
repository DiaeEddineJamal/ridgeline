// a spectrum picture with a true log axis, 40 Hz to 16 kHz: long windows for the low half, short ones for the high. node pic.mjs out.png file ...
import{read,fft,SR,PI,clamp}from'./dsp.mjs';import fs from'fs';import{spawnSync}from'child_process';
const [out,...files]=process.argv.slice(2),W=760,H=230,F0=40,F1=16000,tiles=[];
for(const file of files){const c=read(file),x=c[0].map((v,i)=>(v+c[1][i])/2),n=x.length,img=Buffer.alloc(W*(H+50)*3),win=[[8192,F0,220],[2048,220,1400],[512,1400,F1]],M=new Float64Array(W*H);
  for(const[N,lo,hi]of win){const N2=Math.min(N,Math.max(512,1<<Math.floor(Math.log2(n/3))));for(let px=0;px<W;px++){const at=Math.round(px/(W-1)*(n-1)-N2/2),re=new Float64Array(N2),im=new Float64Array(N2);let s=0;for(let i=0;i<N2;i++){const w=.5-.5*Math.cos(2*PI*i/N2);s+=w*w;re[i]=(x[at+i]||0)*w}fft(re,im);for(let y=0;y<H;y++){const f=F0*Math.pow(F1/F0,1-y/(H-1));if(f<lo||f>=hi)continue;const k0=f/1.03*N2/SR,k1=Math.max(k0+1,f*1.03*N2/SR);let e=0,c=0;for(let k=Math.max(1,Math.round(k0));k<=Math.min(N2/2-1,Math.round(k1));k++){e+=re[k]**2+im[k]**2;c++}M[y*W+px]=10*Math.log10(e/(c||1)*f/s+1e-14)}}}
  let top=-1e9;for(const v of M)top=Math.max(top,v);const col=t=>[clamp(t*3,0,1),clamp(t*3-1,0,1),clamp(t<.35?t*2.2:t*3-2,0,1)];
  for(let y=0;y<H;y++)for(let i=0;i<W;i++){const q=col(clamp((M[y*W+i]-top+66)/66,0,1));for(let j=0;j<3;j++)img[(y*W+i)*3+j]=q[j]*255}
  for(const f of[100,1000,10000]){const y=Math.round((1-Math.log(f/F0)/Math.log(F1/F0))*(H-1));for(let i=0;i<W;i+=6)for(let j=0;j<3;j++)img[(y*W+i)*3+j]=130}
  let m=1e-9;for(const v of x)m=Math.max(m,Math.abs(v));for(let i=0;i<W;i++){let a=0,b=0;for(let k=Math.floor(i/W*n);k<(i+1)/W*n;k++){a=Math.min(a,x[k]);b=Math.max(b,x[k])}for(let y=Math.round(25-b/m*24);y<=Math.round(25-a/m*24);y++)for(let j=0;j<3;j++)img[((H+y)*W+i)*3+j]=210}
  const p='an/_'+tiles.length+'.ppm',name=file.split('/').pop().replace(/\..*/,'')+'  '+(n/SR).toFixed(2)+' s';fs.writeFileSync(p,Buffer.concat([Buffer.from(`P6 ${W} ${H+50} 255\n`),img]));tiles.push('-label',name,p)}
const q=spawnSync('magick',['montage',...tiles,'-background','#ddd','-tile','2x','-geometry','+5+5',out]);if(q.status)console.log(String(q.stderr));
