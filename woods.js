// Which plants and stones a picture shows, and in which of their shapes: by how far each really is from the camera, not by how far along the road it stands. Where one shape gives way to the next, or a thing comes into reach, both are there over a stretch of the way and dissolve into each other dot by dot (faded in air.js), so nothing ever appears or vanishes at once.
// used by runs with RUN.WOODS. the last byte of a thing's fifth number tells how much of it is there: 128 all of it, 1 to 120 coming in, 136 to 249 going out
const {hypot,min,max,floor,ceil,round}=Math,STEP=8,WIDE=58,BAND=.16,CELL=48;
// 0: a ball is out of the picture, 1: partly in it, 2: all of it
const whole=(P,x,y,z,r)=>{let k=2;for(let i=0;i<20;i+=4){const d=P[i]*x+P[i+1]*y+P[i+2]*z+P[i+3];if(d<-r)return 0;if(d<r)k=1}return k};
export class Woods{
  constructor(path){const n=this.n=ceil(path.len/STEP);this.x=new Float32Array(n*3);this.d=new Float32Array(n);this.v=new Uint8Array(n);for(let i=0;i<n;i++){const p=path.at(i*STEP+STEP/2);this.x.set([p.x,p.y,p.z],i*3)}this.now=0}
  // once a picture: how far off each eight metres of the road are, and whether anything beside them can be in view
  look(see,c){this.c=c;this.now=performance.now();const{x,d,v}=this;for(let i=0;i<this.n;i++){const a=x[i*3],b=x[i*3+1],e=x[i*3+2];d[i]=max(0,hypot(a-c[0],b-c[1],e-c[2])-WIDE);v[i]=whole(see.P,a,b,e,WIDE)}}
  // the things of w between d0 and d1 metres, with soft ends. gives back how many, they lie at see.at
  put(see,w,d0,d1,first,end=1e9){see.at=see.n;const[cx,cy,cz]=this.c,P=see.P,o=see.out,F=w.F||(w.F=new Float32Array(w.raw.buffer,w.raw.byteOffset,w.raw.length)),R=w.raw,B=w.ball,a0=first?0:d0*(1-BAND),a2=a0*a0,b2=d1*d1,in_=d0*d0,out=d1*(1-BAND),o2=out*out,born=w.born?min(1,(this.now-w.born)/1100):1;let n=see.n*7;const cap=see.cap*7-14;if(!w.full){w.full=true;for(let i=4;i<R.length;i+=7)R[i]=R[i]&0xffffff|128<<24}   // every thing says of itself that all of it is there, so that whole patches can be copied as they are
    const all=(i,j)=>{const m=Math.min((j-i)*7,cap-n);if(m<=0)return;o.set(R.subarray(i*7,i*7+m),n);n+=m};
    const run=(i,j)=>{for(let k=i;k<j;k++){const s=k*7,x=F[s]-cx,y=F[s+1]-cy,z=F[s+2]-cz,q=x*x+y*y+z*z;if(q<a2||q>=b2)continue;const e=k*4,X=B[e],Y=B[e+1],Z=B[e+2],r=-B[e+3];if(P[0]*X+P[1]*Y+P[2]*Z+P[3]<r||P[4]*X+P[5]*Y+P[6]*Z+P[7]<r||P[8]*X+P[9]*Y+P[10]*Z+P[11]<r||P[12]*X+P[13]*Y+P[14]*Z+P[15]<r||P[16]*X+P[17]*Y+P[18]*Z+P[19]<r)continue;
        let c=128;if(q>o2)c=136+min(113,113*(Math.sqrt(q)-out)/(d1-out)|0);else if(!first&&q<in_)c=1+min(119,119*(Math.sqrt(q)-a0)/(d0-a0)|0);if(born<1&&(c>=128||c>born*120))c=1+(born*119|0);
        if(n>=cap)return;o[n]=R[s];o[n+1]=R[s+1];o[n+2]=R[s+2];o[n+3]=R[s+3];o[n+4]=R[s+4]&0xffffff|c<<24;o[n+5]=R[s+5];o[n+6]=R[s+6];n+=7}};
    if(w.cells){const C=w.cells,one=i=>{const X=C[i]-cx,Y=C[i+1]-cy,Z=C[i+2]-cz,e=Math.sqrt(X*X+Y*Y+Z*Z),r=C[i+3];if(e-r<d1&&e+r>a0){const v=whole(P,C[i],C[i+1],C[i+2],r);if(v===2&&born>=1&&e+r<out&&(first||e-r>d0))all(C[i+4],C[i+5]);else if(v)run(C[i+4],C[i+5])}};
      // what is only wanted near by is looked up in the squares round the camera, or a whole forest would be gone through for a few trees
      if(w.grid&&d1<700){const m=ceil(d1/CELL)+1,a=floor(cx/CELL),b=floor(cy/CELL);for(let x=a-m;x<=a+m;x++)for(let y=b-m;y<=b+m;y++){const i=w.grid.get(x*65536+y);if(i!==undefined)one(i)}}else for(let i=0;i<C.length;i+=6)one(i)}
    else{const from=w.from||0,a=floor(from/STEP),b=min(this.n,ceil((w.to??this.n*STEP)/STEP),ceil(end/STEP)),bins=w.bins,m=bins.length-1;for(let i=a;i<b;i++){if(!this.v[i]||this.d[i]>=d1||this.d[i]+2*WIDE<a0)continue;const q=(i-a)*2,g=this.d[i];if(this.v[i]===2&&born>=1&&g+2*WIDE<out&&(first||g>d0))all(bins[min(m,q)],bins[min(m,q+2)]);else run(bins[min(m,q)],bins[min(m,q+2)])}}
    see.n=n/7;return see.n-see.at}
  // the nearest a stretch of the road comes to the camera
  near(from,to){let m=1e9;for(let i=floor(from/STEP);i<min(this.n,ceil(to/STEP));i++)if(this.d[i]<m)m=this.d[i];return m}
}
// things strewn over the country, put in order by squares of the map: x y z r and from which to which of them, for every square
export function cells(raw){const n=raw.length/7,F=new Float32Array(raw.buffer,raw.byteOffset,raw.length),K=new Map();for(let i=0;i<n;i++){const k=floor(F[i*7]/CELL)*65536+floor(F[i*7+1]/CELL);const l=K.get(k);l?l.push(i):K.set(k,[i])}const out=new Uint32Array(raw.length),C=[],grid=new Map();let at=0;for(const[k,l]of K){grid.set(k,C.length);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;const a=at;for(const i of l){out.set(raw.subarray(i*7,i*7+7),at*7);at++;const x=F[i*7],y=F[i*7+1],z=F[i*7+2];x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);z0=min(z0,z);z1=max(z1,z)}C.push((x0+x1)/2,(y0+y1)/2,(z0+z1)/2+6,hypot(x1-x0,y1-y0,z1-z0)/2+14,a,at)}return{raw:out,cells:C,grid}}
