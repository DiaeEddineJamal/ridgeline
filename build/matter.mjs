// What the scans leave out: how high every dot lies, how dull it is and how much sky reaches it (matter.js uses them on High and Ultra, main.js loads them behind the reliefs of stones and bark).
//   node build/matter.mjs        writes assets/mt_0.jpg to mt_5.jpg out of pictures that are in the game already, and one scan of plaster (polyhaven.com/a/white_plaster_rough_02, CC0) from the folder in SCANS
// 0 to 3: rock in beds, cracked rock, gravel, stony soil. red height, green roughness, blue how open it lies.   4: plaster. red and green the way it faces, blue height.   5: a sheet of plywood, worked out here. red light and dark, green roughness, blue height
// height is what the relief adds up to: the slopes are taken apart into waves (Fourier) and put together again as a surface. roughness is an estimate and not a measurement: hollows full of dust are dull, a pale fresh face is less so
import {execFileSync} from 'node:child_process';import fs from 'node:fs';
const N=2048,SCANS=process.env.SCANS||'build/cache/ma/tex/',{sin,cos,PI,sqrt,max,min,abs,floor,round}=Math,sat=x=>min(1,max(0,x)),sst=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
const read=(f,g=[])=>execFileSync('magick',[f,'-filter','Box','-resize',`${N}x${N}!`,...g,'-depth','8','RGB:-'],{maxBuffer:1e9});
// ---------- waves
const co=new Float64Array(N/2),si=new Float64Array(N/2);for(let i=0;i<N/2;i++){co[i]=cos(2*PI*i/N);si[i]=sin(2*PI*i/N)}
const fft1=(re,im,inv)=>{for(let i=1,j=0;i<N;i++){let b=N>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let l=2;l<=N;l<<=1){const h=l>>1,s=N/l;for(let i=0;i<N;i+=l)for(let k=0;k<h;k++){const c=co[k*s],d=inv?si[k*s]:-si[k*s],a=i+k,b=a+h,x=re[b]*c-im[b]*d,y=re[b]*d+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}};
const fft=(R,I,inv)=>{const re=new Float64Array(N),im=new Float64Array(N);for(const st of[1,N])for(let r=0;r<N;r++){const o=st===1?r*N:r;for(let i=0;i<N;i++){re[i]=R[o+i*st];im[i]=I[o+i*st]}fft1(re,im,inv);const k=inv?1/N:1;for(let i=0;i<N;i++){R[o+i*st]=re[i]*k;I[o+i*st]=im[i]*k}}};
const F=a=>{const R=Float64Array.from(a),I=new Float64Array(N*N);fft(R,I);return[R,I]},wave=i=>i<N/2?i:i-N;
// slopes (to the right and down the picture, a picture wide) into a height, and how much of them no surface could have
const surface=(p,q)=>{const[pr,pi]=F(p),[qr,qi]=F(q),R=new Float64Array(N*N),I=new Float64Array(N*N);let lost=0,all=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=2*PI*wave(x),v=2*PI*wave(y),k=u*u+v*v;if(!k)continue;const a=u*pr[i]+v*qr[i],b=u*pi[i]+v*qi[i];R[i]=b/k;I[i]=-a/k;const e=u*qr[i]-v*pr[i],f=u*qi[i]-v*pi[i];lost+=(e*e+f*f)/k;all+=(a*a+b*b)/k}const S=[R.slice(),I.slice()];fft(R,I,true);return{h:R,S,lost:lost/(lost+all)}};
// the same surface seen through a frosted glass s dots wide
const soft=(S,s)=>{const R=S[0].slice(),I=S[1].slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,g=Math.exp(-2*PI*PI*s*s*(wave(x)**2+wave(y)**2)/N/N);R[i]*=g;I[i]*=g}fft(R,I,true);return R};
const spread=a=>{const s=Float64Array.from(a).sort();return[s[floor(s.length*.004)],s[floor(s.length*.5)],s[floor(s.length*.996)]]};
const write=(n,f)=>{const o=Buffer.alloc(N*N*3);for(let i=0;i<N*N;i++){const c=f(i);for(let k=0;k<3;k++)o[i*3+k]=round(sat(c[k])*255)}execFileSync('magick',['-size',`${N}x${N}`,'-depth','8','RGB:-','-sampling-factor','4:4:4','-quality','86',`assets/mt_${n}.jpg`],{input:o,maxBuffer:1e9});console.log(`mt_${n}`,(fs.statSync(`assets/mt_${n}.jpg`).size/1e3|0)+' KB')};
// the relief of a picture as slopes. which way green points is told by which of the two is a surface at all
const slopes=(b,k=1)=>{const make=s=>{const p=new Float64Array(N*N),q=new Float64Array(N*N);for(let i=0;i<N*N;i++){const x=b[i*3]/127.5-1,y=(b[i*3+1]/127.5-1)*s,z=max(sqrt(max(1-x*x-y*y,0)),.25);p[i]=-x/z*k;q[i]=y/z*k}return surface(p,q)},a=make(1),c=make(-1);console.log('  not a surface: green up',a.lost.toFixed(3),'green down',c.lost.toFixed(3));return a.lost<c.lost?a:c};
const only=process.argv[2];
for(const[n,f,lo,hi,part]of[[0,'cliff_side',.60,.96,14],[1,'rock_face_03',.58,.95,14],[2,'rocks_ground_02',.62,.96,40],[3,'dry_ground_rocks',.72,.97,60]]){if(only&&+only!==n)continue;const src=q=>fs.existsSync(`assets-4k/${f}_${q}.webp`)?`assets-4k/${f}_${q}.webp`:`assets/${f}_${q}.jpg`,{h,S}=slopes(read(src('n'))),col=read(src('d'));
  // the slow rise over the whole picture is no crack and no stone: only what stands out from the ground right round it counts
  const base=soft(S,N/part),d=h.map((v,i)=>v-base[i]),[a,,b]=spread(d),r=b-a,near=soft(S,5),mid=soft(S,18),wide=soft(S,60),lum=new Float64Array(N*N);for(let i=0;i<N*N;i++)lum[i]=(.2126*col[i*3]+.7152*col[i*3+1]+.0722*col[i*3+2])/255;const ls=soft(F(lum),40);
  console.log(f,`from lowest to highest ${r.toFixed(4)} of its width`);
  write(n,i=>{const H=(d[i]-a)/r,ao=(1-.42*sat((near[i]-h[i])/r*16))*(1-.50*sat((mid[i]-h[i])/r*7))*(1-.45*sat((wide[i]-h[i])/r*3.2)),fresh=sat(.5+(lum[i]-ls[i])*2.6);return[H,hi-(hi-lo)*fresh*sst(.45,.95,ao),ao]})}
if(!only||+only===4){const b=read(SCANS+'white_plaster_rough_02_n.jpg'),{h,S}=slopes(b),base=soft(S,N/12),d=h.map((v,i)=>v-base[i]),[a,,c]=spread(d);console.log('plaster',(c-a).toFixed(4));const at=(x,y)=>d[((y+N)%N)*N+(x+N)%N];
  // it faces the way the height says, without the slow bulges that would show as a pattern along a street
  write(4,i=>{const x=i%N,y=floor(i/N),p=(at(x+1,y)-at(x-1,y))*N/2,q=(at(x,y+1)-at(x,y-1))*N/2,l=1/sqrt(1+p*p+q*q);return[.5-.5*p*l,.5+.5*q*l,(d[i]-a)/(c-a)]})}
// ---------- plywood. a log is peeled like a roll of paper, so its rings come out as long flames that close here and there, and pores as short strokes along the sheet. the picture is a sheet 2.44 metres long (across) and 1.22 wide, and goes on past its edges
if(!only||+only===5){const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296},vn=(x,y,w,t,s)=>{const i=floor(x),j=floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=(p,q)=>hash(((p%w)+w)%w+s*977,((q%t)+t)%t+s*131);return(a(i,j)*(1-u)+a(i+1,j)*u)*(1-v)+(a(i,j+1)*(1-u)+a(i+1,j+1)*u)*v};
  const m=(u,v,a,b,s)=>vn(u*a,v*b,a,b,s),L=new Float64Array(N*N),H=new Float64Array(N*N),R=new Float64Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,i=y*N+x,bend=(m(u,v,2,5,1)*.60+m(u,v,5,11,2)*.28+m(u,v,11,23,3)*.12),t=bend*5+v*13,f=t-floor(t),late=sst(.45,.90,f)*sst(1,.95,f)*(.35+.65*m(u,v,2,13,13)),fibre=m(u,v,28,900,4)*.6+m(u,v,90,1024,5)*.4,band=m(u,v,3,40,6),pore=sst(.80,.95,m(u,v,110,1000,7))*sst(.35,.7,m(u,v,9,60,8)),stain=m(u,v,4,6,9)*.6+m(u,v,13,19,10)*.4;
    L[i]=.60+.15*(band-.5)+.16*(fibre-.5)-.17*late-.26*pore-.10*sst(.55,.85,stain);H[i]=.62+.12*(fibre-.5)-.16*late-.45*pore;R[i]=.66+.14*late+.12*pore+.10*(stain-.5)}
  // two knots, cut out and closed with a boat of new wood, as at the mill
  for(const[cx,cy]of[[.23,.31],[.71,.74]])for(let y=0;y<N;y++)for(let x=0;x<N;x++){const e=(x/N-cx)*2.44,f=(y/N-cy)*1.22,b=abs(f)-.020*(1-(e/.060)**2);if(abs(e)<.060&&b<.0015){const i=y*N+x,ln=sst(-.0015,0,b);L[i]=.70+.10*(m(x/N,y/N,40,1000,12)-.5)-.38*ln;H[i]=.62-.3*ln;R[i]=.62}}
  write(5,i=>[L[i],R[i],H[i]])}
