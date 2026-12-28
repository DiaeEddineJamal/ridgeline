// The mountain as the ground he rides on: how high it lies, how steep it is and what lies there, for every place within 200 m of the line, and everything hard that stands on it. The land that is drawn is made out of the very same numbers (build/peak/field.mjs, land.mjs), so board and picture cannot differ.
//   lay(s,u)    metres over the line of the course, less the depth of a valley (drop)      slopes(s,u)   the same with how much it rises for a metre along and across: [height, along, across]
//   what(s,u)   0 powder, 1 groomed, 2 crust the wind has pressed, 3 ice, 4 rock, 5 the floor of a wood, 6 the lake      hard: trunks, boulders, blocks of ice, needles, houses, pylons: [x, y, radius, top, radius, kind]
// without a file (the grey course, ?grey=1) the shape alone is asked, metre by metre (peak-shape.js)
import {shape} from './peak-shape.js';
import {FLIGHTS,FINISH} from './peak-mount.js';
import {BAND,insideOf} from './peak-ways.js';
const {floor,min,max,abs,round}=Math;
export const STEP=.005,ROWS=FINISH+121,COLS=2*BAND+1,KS=2,KROWS=floor((ROWS-1)/KS)+1,KCOLS=BAND+1;   // STEP: metres of one count. a row every metre, a column every metre. the kinds lie two metres apart
const LIPS=FLIGHTS.map(f=>f.lip);
let F=null,W=null;export const bring=(field,what)=>{F=field;W=what},has=()=>!!F,grounds=()=>F;
// a cubic B-spline over four by four values: height and steepness come out soft and without corners. over the lip of a cliff nothing is mixed: what lies before it and what lies behind it are two grounds
const v=(r,c)=>F[r*COLS+c],B=new Float64Array(4),D=new Float64Array(4),A=new Float64Array(4),C=new Float64Array(4),out=[0,0,0];
const basis=(f,b,d)=>{const g=1-f;b[0]=g*g*g/6;b[1]=(3*f*f*f-6*f*f+4)/6;b[2]=(3*g*g*g-6*g*g+4)/6;b[3]=f*f*f/6;d[0]=-g*g/2;d[1]=(9*f*f-12*f)/6;d[2]=(12*g-9*g*g)/6;d[3]=f*f/2};
const look=(s,u)=>{let lo=0,hi=ROWS-1;for(const l of LIPS)if(s<=l){hi=l;break}else lo=l+1;
  const x=min(hi,max(lo,s)),y=min(BAND-1.01,max(1.01-BAND,u))+BAND,i=min(floor(x),max(lo,hi-1)),j=floor(y);basis(x-i,B,D);basis(y-j,A,C);let z=0,a=0,b=0;
  for(let p=0;p<4;p++){const r=i+p-1;let q0,q1=0,k=0;if(r<lo){q0=lo;q1=lo+1;k=lo-r}else if(r>hi){q0=hi;q1=hi-1;k=r-hi}else q0=r;let h=0,t=0;for(let c=0;c<4;c++){const n=j+c-1;let w=v(q0,n);if(k)w+=(w-v(q1,n))*k;h+=A[c]*w;t+=C[c]*w}z+=B[p]*h;a+=D[p]*h;b+=B[p]*t}
  out[0]=z*STEP;out[1]=a*STEP;out[2]=b*STEP;return out};
const side=(s,d)=>{for(const l of LIPS){if(s<=l)return min(l,s+d);if(s<=l+4&&s+d<l+.01)return l+.01}return s+d};
export const slopes=(s,u)=>{if(F)return look(s,u);const h=shape(s,u),a=side(s,.4),b=side(s,-.4);out[1]=(shape(a,u)-shape(b,u))/max(.05,a-b);out[2]=(shape(s,u+.3)-shape(s,u-.3))/.6;out[0]=h;return out};
export const lay=(s,u)=>F?look(s,u)[0]:shape(s,u);
export const what=(s,u)=>W?W[min(KROWS-1,max(0,round(s/KS)))*KCOLS+min(KCOLS-1,max(0,round((u+BAND)/KS)))]:insideOf(s,u)>0?1:0;
// ---------- what is hard, in squares of eight metres
let posts=new Map(),n=0;const key=(x,y)=>floor(x/8)*4096+floor(y/8);
export const stands=l=>{posts=new Map();n=l.length;for(const T of l){const r=T[2]>6?1:0;/* houses reach over more than one square */for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const k=key(T[0]+i*8,T[1]+j*8);posts.has(k)?posts.get(k).push(T):posts.set(k,[T])}}};
export const hardNear=(x,y,f)=>{if(!n)return;const a=floor(x/8),b=floor(y/8);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const l=posts.get(i*4096+j);if(l)for(const T of l)if(f(T)===false)return}};
export const HARDS=['tree','rock','ice','needle','house','pylon'];
// out of the file of the world: WJ.ground says where
export const furnishGround=(WJ,WB)=>{const g=WJ.ground;if(!g)return;bring(new Int16Array(WB,g.off,ROWS*COLS),new Uint8Array(WB,g.what,KROWS*KCOLS));const V=new Float32Array(WB,g.hard,g.n*4),K=new Uint8Array(WB,g.kinds,g.n),l=[];for(let i=0;i<g.n;i++)l.push([V[i*4],V[i*4+1],V[i*4+2],V[i*4+3],V[i*4+2],HARDS[K[i]]]);stands(l)};
