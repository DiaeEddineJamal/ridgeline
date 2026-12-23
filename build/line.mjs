// A real road as a course: its line on the map, bent open where it is too tight to ride, its fall from the heights of the land, and how the ground lies to both sides of it.   node build/line.mjs taghazout
// writes line-<name>.js, from which the run file lays the road (real.js)
import fs from 'fs';import path from 'path';import {overpass,height,local,route,evenly} from './geo.mjs';import {PLACES,RUNOUT} from './places.mjs';import {ROOT} from './lib.mjs';
const {sin,cos,hypot,atan2,abs,min,max,round,exp,PI}=Math,name=process.argv[2],Q=PLACES[name],E=await overpass('all-'+Q.map,''),clamp=(x,a,b)=>min(b,max(a,x));
// the middle of the place is metre 1500, 1500 of the world, where the shore map has its middle too (shaders.js, fsSea). the sea lies at -150
const mid=[Q.via[0][0]/2+Q.via.at(-1)[0]/2,Q.via[0][1]/2+Q.via.at(-1)[1]/2],P=local(mid),STEP=4;
let L=[];for(let i=1;i<Q.via.length;i++){const l=route(E,P,Q.via[i-1],Q.via[i]);L.push(...(i>1?l.slice(1):l))}
// a dead end that is ridden in and out again where two parts meet is left out
for(let i=1;i<L.length-1;)if(hypot(L[i-1][0]-L[i+1][0],L[i-1][1]-L[i+1][1])<.5){L.splice(i,2);i=max(1,i-1)}else i++;
const all=evenly(L,STEP),R0=all.slice(round(Q.cut[0]/STEP),round(Q.cut[1]/STEP)+1);console.log('the way on the map',all.length*STEP,'m, of it',R0.length*STEP);
const gauss=(a,s)=>{const w=Math.ceil(s*3);return a.map((_,i)=>{let v=0,t=0;for(let k=-w;k<=w;k++){const j=i+k;if(j<0||j>=a.length)continue;const g=exp(-k*k/2/s/s);v+=a[j]*g;t+=g}return v/t})};
const smooth=(l,s)=>{const x=gauss(l.map(p=>p[0]),s),y=gauss(l.map(p=>p[1]),s);return x.map((v,i)=>[v,y[i]])};
const curv=l=>{const h=l.slice(1).map((p,i)=>atan2(p[0]-l[i][0],p[1]-l[i][1]));for(let i=1;i<h.length;i++){while(h[i]-h[i-1]>PI)h[i]-=2*PI;while(h[i]-h[i-1]<-PI)h[i]+=2*PI}const k=[0];for(let i=1;i<h.length;i++)k.push((h[i]-h[i-1])/hypot((l[i+1][0]-l[i-1][0])/2,(l[i+1][1]-l[i-1][1])/2));k.push(0);return{h,k}};
// where a bend is tighter than can be ridden it opens outward, pulled back to the real line all the while
let X=smooth(R0,3.2);const lim=1/(Q.R*1.16);
for(let n=0;n<2400;n++){const{k}=curv(X),s=gauss(k,1.5),d=X.map(()=>[0,0]);for(let i=2;i<X.length-2;i++){const o=abs(s[i])-lim;if(o<=0)continue;const a=X[i-2],b=X[i],c=X[i+2],m=[(a[0]+c[0])/2-b[0],(a[1]+c[1])/2-b[1]],w=min(.35,o/lim*.8);for(let e=0;e<2;e++){d[i][e]+=m[e]*w;d[i-2][e]-=m[e]*w*.5;d[i+2][e]-=m[e]*w*.5}}
  // back to the map, softly, and to the nearest place of it, not to the same number
  for(let i=0;i<X.length;i++){let b=1e9,q;const r=round(i*(R0.length-1)/(X.length-1));for(let j=max(0,r-14);j<=min(R0.length-1,r+14);j++){const e=hypot(R0[j][0]-X[i][0],R0[j][1]-X[i][1]);if(e<b){b=e;q=R0[j]}}for(let e=0;e<2;e++)X[i][e]+=d[i][e]+(q[e]-X[i][e])*.008}
  if(n%20===19)X=evenly(smooth(X,.42),STEP)}
X=evenly(smooth(X,1.6),STEP);let{h,k}=curv(X);
const off=X.map(p=>min(...R0.map(q=>hypot(q[0]-p[0],q[1]-p[1]))));
// ---------- the fall. it follows the land, within what can be ridden, and hairpins lie flatter
const sea=-150,Zt=gauss(X.map(p=>height(...P.from(...p))),9),n=X.length,g=new Array(n).fill(0),Z=[Zt[0]];const tight=gauss(k.map(v=>abs(v)>1/46?1:0),2.5);
for(let i=0;i<n-1;i++){const a=min(n-1,i+6),b=max(0,i-4),want=(Zt[b]-Zt[a])/((a-b)*STEP)+(Z[i]-Zt[i])/130;g[i]=clamp(want,Q.grade[0],Q.grade[1]+(Q.grade[2]-Q.grade[1])*clamp(tight[i]*1.3,0,1));Z.push(Z[i]-g[i]*STEP)}g[n-1]=g[n-2];
const G=gauss(g,3.5);{let z=Z[0];for(let i=0;i<n;i++){Z[i]=z;z-=G[i]*STEP}const d=(Z.at(-1)-Zt.at(-1))/2;Z.forEach((_,i)=>Z[i]-=d*0)}
// ---------- how the land lies across the road: metres up or down over the first 20 and the first 45 m on either side
const side=o=>{const a=X.map((p,i)=>{const H=h[min(h.length-1,i)],at=u=>height(...P.from(p[0]+cos(H)*o*u,p[1]-sin(H)*o*u));return[(at(24)-Zt[i])/24]});return gauss(a.map(q=>clamp(q[0],-.9,.9)),4)};
const[sr,sl]=[side(1),side(-1)],K=gauss(k,1.4);
// laid by its bends alone the road drifts away from the map a little: the bends are corrected until it comes back to where it belongs
const laid=K=>{let x=X[0][0],y=X[0][1],H=h0;const o=[[x,y]];for(let i=0;i<K.length-1;i++){for(let j=0;j<8;j++){const w=(j+.5)/8,e=w*w*(3-2*w);H+=(K[i]+(K[i+1]-K[i])*e)*STEP/8;x+=sin(H)*STEP/8;y+=cos(H)*STEP/8}o.push([x,y])}return o};let h0=h[0],aim=X.map(p=>p.slice());
for(let t=0;t<14;t++){const l=laid(K),dx=gauss(X.map((p,i)=>p[0]-l[i][0]),12),dy=gauss(X.map((p,i)=>p[1]-l[i][1]),12);aim=aim.map((p,i)=>[p[0]+dx[i]*.6,p[1]+dy[i]*.6]);const c=curv(aim);const q=gauss(c.k,1.4);h0=c.h[0];for(let i=0;i<n;i++)K[i]=q[i]}
{const l=laid(K);console.log('laid by its bends it is off by at most',max(...l.map((p,i)=>hypot(p[0]-X[i][0],p[1]-X[i][1]))).toFixed(1),'m')}
const num=(a,f)=>`[${a.map(v=>round(v*f)).join(',')}]`;
const out=`// made by build/line.mjs from the road as it runs on the map (OpenStreetMap) and the heights of the land (Copernicus GLO-30). every ${STEP} m: k how much it bends (1e-5 a metre, + to the right), g how much it falls (1e-4), r and l how the land lies across, right and left (1e-3)
export default{step:${STEP},mid:[${mid.map(v=>v.toFixed(6))}],at:[${(X[0][0]+1500).toFixed(2)},${(X[0][1]+1500).toFixed(2)},${(Z[0]+sea).toFixed(2)},${h0.toFixed(5)}],finish:${(n-1)*STEP-RUNOUT},
k:${num(K,1e5)},
g:${num(G,1e4)},
r:${num(sr,1e3)},
l:${num(sl,1e3)}};
`;fs.writeFileSync(path.join(ROOT,`line-${name}.js`),out);
console.log('course',(n-1)*STEP,'m, falls',(Z[0]-Z.at(-1)).toFixed(0),'m from',Z[0].toFixed(0),'to',Z.at(-1).toFixed(0),'| off the real line: mean',(off.reduce((a,b)=>a+b)/n).toFixed(1),'most',max(...off).toFixed(0),'m | tightest',(1/max(...K.map(abs))).toFixed(0),'m | road over or under the land: most',max(...Z.map((z,i)=>abs(z-Zt[i]))).toFixed(1),'m');
const bends=[];for(let i=0;i<n;i++)if(abs(K[i])>1/90){const l=bends.at(-1);if(l&&i-l.b<3&&l.s*K[i]>0){l.b=i;l.k=max(l.k,abs(K[i]));l.t+=K[i]*STEP}else bends.push({a:i,b:i,s:K[i],k:abs(K[i]),t:K[i]*STEP})}
console.log('bends',bends.length,bends.map(b=>`${b.a*STEP}:${(b.t*57.3).toFixed(0)}/R${(1/b.k).toFixed(0)}`).join(' '));
let s='';for(let i=0;i<n;i+=50)s+=`${i*STEP}:${(G[i]*100).toFixed(1)}% `;console.log(s);
