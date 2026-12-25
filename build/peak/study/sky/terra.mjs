// Mountains of our own: land that is lifted, cut by its rivers and held by its rock. One seed, no measured heights.
// stream power (Braun & Willett 2013: solved downstream to upstream, any step is stable) with a steepest slope that depends on the layer of rock: hard beds stand as cliffs, soft ones lie as benches
import fs from 'fs';
const {floor,min,max,abs,sqrt,sin,cos,exp,hypot,PI,round,log2,atan2}=Math;export const mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>min(b,max(a,x)),sst=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const h2=(i,j)=>{let x=(Math.imul(i,374761393)+Math.imul(j,668265263))|0;x=Math.imul(x^(x>>>13),1274126177);return((x^(x>>>16))>>>0)/4294967295};
export const vn=(x,y)=>{const i=floor(x),j=floor(y);let a=x-i,b=y-j;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);return mix(mix(h2(i,j),h2(i+1,j),a),mix(h2(i,j+1),h2(i+1,j+1),a),b)*2-1};
export const fbm=(x,y,o=5,g=.5)=>{let s=0,a=.5;for(let k=0;k<o;k++){s+=a*vn(x,y);const t=x*1.6-y*1.2+17.1;y=x*1.2+y*1.6-9.7;x=t;a*=g}return s};
export const ridge=(x,y,o=5)=>{let s=0,a=.5,w=1;for(let k=0;k<o;k++){let v=1-abs(vn(x,y));v*=v*w;w=cl(v*1.6);s+=a*v;const t=x*1.6-y*1.2+17.1;y=x*1.2+y*1.6-9.7;x=t;a*=.5}return s};
export class Grid{constructor(n,cell,cx,cy,h){this.n=n;this.cell=cell;this.x0=cx-n*cell/2;this.y0=cy-n*cell/2;this.cx=cx;this.cy=cy;this.h=h||new Float32Array(n*n)}
  X(i){return this.x0+(i+.5)*this.cell}Y(j){return this.y0+(j+.5)*this.cell}
  at(x,y,h=this.h){const n=this.n;let u=cl((x-this.x0)/this.cell-.5,0,n-1.001),v=cl((y-this.y0)/this.cell-.5,0,n-1.001);const i=floor(u),j=floor(v);u-=i;v-=j;const k=j*n+i;return(h[k]*(1-u)+h[k+1]*u)*(1-v)+(h[k+n]*(1-u)+h[k+n+1]*u)*v}
  // smooth, for a finer grid out of a coarser one
  cubic(x,y,h=this.h){const n=this.n,u=cl((x-this.x0)/this.cell-.5,1,n-2.001),v=cl((y-this.y0)/this.cell-.5,1,n-2.001),i=floor(u),j=floor(v),w=f=>{const g=1-f;return[g*g*g/6,(3*f*f*f-6*f*f+4)/6,(3*g*g*g-6*g*g+4)/6,f*f*f/6]},a=w(u-i),b=w(v-j);let s=0;for(let q=0;q<4;q++){const k=(j+q-1)*n+i-1;s+=b[q]*(a[0]*h[k]+a[1]*h[k+1]+a[2]*h[k+2]+a[3]*h[k+3])}return s}}
// the layers of rock: 0 soft, 1 hard. warped and tilted a little, so that a cliff runs along a mountain and does not lie flat
export const strata=(x,y,z)=>{const w=z+.055*x-.035*y+90*fbm(x/5200+3,y/5200,3)+12*fbm(x/420,y/420+5,2),p=w/290,a=p-floor(p),k=floor(p);const wide=.30+.22*h2(k,7);return sst(0,.05,a)*sst(wide,wide-.07,a)};
// from the rim inward, always the lowest first (Barnes 2014): gives every hollow its way out, so that valleys drain and no bowl is left without an outlet
function flood(h,n,fix,par,ord){const N=n*n,K=new Float32Array(N),V=new Int32Array(N),F=new Float32Array(N),seen=new Uint8Array(N);let z=0,e=0;const push=(k,v)=>{let i=z++;while(i>0){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v},pop=()=>{const r=V[0],k=K[--z],v=V[z];let i=0;for(;;){let c=2*i+1;if(c>=z)break;if(c+1<z&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=v;return r};
  for(let k=0;k<N;k++)if(fix[k]){seen[k]=1;par[k]=k;F[k]=h[k];push(h[k],k)}const O=[-n,-1,1,n,-n-1,-n+1,n-1,n+1];while(z){const k=pop();ord[e++]=k;const i=k%n,j=k/n|0;for(const o of O){const q=k+o;if(q<0||q>=N||abs(q%n-i)>1||seen[q])continue;seen[q]=1;par[q]=k;F[q]=max(h[q],F[k]);push(F[q],q)}}return e}
export function erode(g,{steps=40,dt=1e5,K=4e-6,m=.5,U=()=>0,soft=.72,hard=2.6,edge=null,diff=0,beds=1,rain=null,log,drain=true}={}){const n=g.n,N=n*n,h=g.h,c=g.cell,rec=new Int32Array(N),nd=new Int32Array(N+1),don=new Int32Array(N),st=new Int32Array(N),A=new Float64Array(N),D=c*Math.SQRT2,up=new Float32Array(N),kk=new Float32Array(N),par=new Int32Array(N),fix=new Uint8Array(N);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=g.X(i),y=g.Y(j);up[k]=U(x,y);kk[k]=K*(1+.45*vn(x/900+9,y/900));if(i===0||j===0||i===n-1||j===n-1||edge&&edge(x,y))fix[k]=1}
  const O=[[-1,-n-1,D],[0,-n,c],[1,-n+1,D],[-1,-1,c],[1,1,c],[-1,n-1,D],[0,n,c],[1,n+1,D]];
  for(let s=0;s<steps;s++){for(let k=0;k<N;k++){if(!fix[k])h[k]+=up[k]*dt;}
    nd.fill(0);for(let k=0;k<N;k++){rec[k]=k;if(fix[k])continue;let b=0;const z=h[k];for(const[,o,d]of O){const q=(z-h[k+o])/d;if(q>b){b=q;rec[k]=k+o}}}
    for(let k=0;k<N;k++)if(rec[k]!==k)nd[rec[k]+1]++;for(let k=0;k<N;k++)nd[k+1]+=nd[k];const w=nd.slice(0,N);for(let k=0;k<N;k++)if(rec[k]!==k)don[w[rec[k]]++]=k;
    let e=0;if(drain){flood(h,n,fix,par,st);for(let k=0;k<N;k++)if(rec[k]===k)rec[k]=par[k]}else for(let k=0;k<N;k++)if(rec[k]===k){let t=e;st[e++]=k;while(t<e){const q=st[t++];for(let d=nd[q];d<nd[q+1];d++)st[e++]=don[d]}}
    A.fill(c*c);for(let i=N-1;i>=0;i--){const k=st[i];if(rec[k]!==k)A[rec[k]]+=A[k]}
    for(let i=0;i<N;i++){const k=st[i],r=rec[k];if(r===k)continue;const dq=abs(r-k),d=dq===1||dq===n?c:D,H=beds?strata(g.X(k%n),g.Y(k/n|0),h[k])*beds:0,f=kk[k]*(1-.72*H)*A[k]**m*dt/d;let z=(h[k]+f*h[r])/(1+f);const S=mix(soft,hard,H);z=min(z,h[r]+S*d);h[k]=max(z,h[r]+.002*d)}
    if(diff)for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=j*n+i;if(!fix[k])h[k]+=diff*(h[k-1]+h[k+1]+h[k-n]+h[k+n]-4*h[k])*.25}
    if(log&&s%log===0){let a=1e9,b=-1e9,t=0;for(let k=0;k<N;k++){a=min(a,h[k]);b=max(b,h[k]);t+=h[k]}console.log(' step',s,'low',a.toFixed(0),'high',b.toFixed(0),'mean',(t/N).toFixed(0))}}
  g.A=A;return g}
export function shade(g,f,{az=75,el=20,w=0}={}){const n=g.n,b=Buffer.alloc(n*n*3),L=[sin(az*PI/180)*cos(el*PI/180),cos(az*PI/180)*cos(el*PI/180),sin(el*PI/180)];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const J=n-1-j,k=J*n+i,a=k-(i>0),q=k+(i<n-1),c=k-(J>0?n:0),d=k+(J<n-1?n:0),gx=(g.h[q]-g.h[a])/2/g.cell,gy=(g.h[d]-g.h[c])/2/g.cell,l=hypot(gx,gy,1),nl=max(0,(-gx*L[0]-gy*L[1]+L[2])/l),s=.12+.88*nl;const z=g.h[k],o=(j*n+i)*3;const rk=l>1.35?.45:1;b[o]=255*s**.6*rk;b[o+1]=255*s**.6*rk;b[o+2]=min(255,(255*s**.6+20)*rk)}
  fs.writeFileSync(f,Buffer.concat([Buffer.from(`P6 ${n} ${n} 255\n`),b]))}
// snow lies: it fills hollows and rounds what is not too steep, and leaves the steep rock bare
export function snowed(g,{pass=10,from=36,to=50,amount=.8}={}){const n=g.n,h=g.h,t=new Float32Array(h.length),a=Math.tan(from*PI/180),b=Math.tan(to*PI/180);for(let s=0;s<pass;s++){t.set(h);for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=j*n+i,gx=(t[k+1]-t[k-1])/2/g.cell,gy=(t[k+n]-t[k-n])/2/g.cell,w=sst(b,a,hypot(gx,gy));if(w<=0)continue;const m=(t[k-1]+t[k+1]+t[k-n]+t[k+n])*.17+(t[k-n-1]+t[k-n+1]+t[k+n-1]+t[k+n+1])*.08,d=m-t[k];h[k]+=w*amount*(d>0?d:d*.55)}}return g}
export const segd=(x,y,L)=>{let b=1e9;for(let i=0;i<L.length-1;i++){const[ax,ay]=L[i],[bx,by]=L[i+1],dx=bx-ax,dy=by-ay,t=cl(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));b=min(b,hypot(x-ax-dx*t,y-ay-dy*t))}return b};
// single cells that stand out of a crest like a tooth are taken down: no point may stand higher over the middle of its eight neighbours than k cells
export function blunt(g,k=.30,pass=3){const n=g.n,h=g.h;for(let s=0;s<pass;s++){const t=h.slice();for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const q=j*n+i,m=(t[q-1]+t[q+1]+t[q-n]+t[q+n]+t[q-n-1]+t[q-n+1]+t[q+n-1]+t[q+n+1])/8;h[q]=min(t[q],m+k*g.cell)}}return g}
