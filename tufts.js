// The pictures of torn snow: what the spray is made of when one looks closely (powder.wgsl.js). Snow that flies is grains that cling together, thick here and thin there, with a ragged rim, and never a soft ball. So each picture is heaped up out of some hundreds of grains, at start, and nothing has to be loaded
// one square of TILES x TILES pictures. of every dot: how thick the snow is there (0 to 1), which way its little heaps face across and up (.5: flat), and how thick it is seen without the grain
const{min,max,floor,sqrt,exp,hypot,cos,sin,PI}=Math;
export const TILES=4,DOTS=128,WIDE=TILES*DOTS;
export const heap=(seed=41)=>{let a=seed;const r=()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296},g=()=>r()+r()+r()-1.5,n=WIDE*WIDE,thick=new Float32Array(n),body=new Float32Array(n),D=DOTS;
  for(let t=0;t<TILES*TILES;t++){const X=t%TILES*D,Y=floor(t/TILES)*D,put=(f,x,y,R,m,hard)=>{const R1=R+1,x0=max(1,floor(x-R1)),x1=min(D-2,floor(x+R1)+1),y0=max(1,floor(y-R1)),y1=min(D-2,floor(y+R1)+1);for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=((i-x)**2+(j-y)**2)/(R*R);if(d<1){const q=1-d;f[(Y+j)*WIDE+X+i]+=m*(hard?sqrt(q):q*q)}}};
    // a few heaps, strung along the way it flies (across the picture), of very different size
    const heaps=[];let x=-.42+.1*r();while(heaps.length<9){heaps.push([x,g()*.26*(1-abs_(x)),.10+.20*r()*r()+.05*r()]);x+=.05+.13*r();if(x>.55)x=-.45+.8*r()}
    for(const[hx,hy,hr]of heaps){const cx=(hx+.5)*D,cy=(hy+.5)*D;put(body,cx,cy,hr*D*1.5,.55,false);for(let k=0;k<120;k++){const s=.75*hr*D,q=r();put(thick,cx+g()*s*1.5,cy+g()*s,.9+3.2*q*q*q,.34+.5*r(),true)}}
    // and single grains that have come loose round it
    for(let k=0;k<130;k++){const w=r()*2*PI,q=.15+.33*sqrt(r());put(thick,(.5+cos(w)*q)*D,(.5+sin(w)*q*.8)*D,.8+2.2*r()**4,.5,true)}}
  // the light and dark sides of the heaps come from how thick it lies, seen a little unsharp: every grain by itself would only flicker
  const at=(f,i,j)=>f[max(0,min(WIDE-1,j))*WIDE+max(0,min(WIDE-1,i))],h=new Float32Array(n),out=new Uint8Array(n*4);for(let j=0;j<WIDE;j++)for(let i=0;i<WIDE;i++){let s=0;for(let y=-1;y<=1;y++)for(let q=-1;q<=1;q++)s+=at(thick,i+q,j+y);h[j*WIDE+i]=s/9*.8+at(body,i,j)*1.6}
  for(let j=0;j<WIDE;j++)for(let i=0;i<WIDE;i++){const o=j*WIDE+i,u=(i%D+.5)/D*2-1,v=(j%D+.5)/D*2-1,rim=max(0,1-max(0,hypot(u,v)-.72)/.26),b=body[o],T=(thick[o]*.75+b*.55)*rim,gx=(at(h,i+2,j)-at(h,i-2,j))*.42,gy=(at(h,i,j+2)-at(h,i,j-2))*.42,l=sqrt(1+gx*gx+gy*gy);out[o*4]=255*(1-exp(-T));out[o*4+1]=127.5-127.5*gx/l;out[o*4+2]=127.5-127.5*gy/l;out[o*4+3]=255*(1-exp(-b*rim*1.1))}
  return out};
const abs_=x=>x<0?-x:x;
// its smaller copies, each the mean of four. they stop while a picture is still eight dots wide, or its neighbours would run into it
export const smaller=d=>{const l=[{w:WIDE,d}];for(let w=WIDE;w>TILES*8;w>>=1){const a=l.at(-1).d,b=w>>1,e=new Uint8Array(b*b*4);for(let j=0;j<b;j++)for(let i=0;i<b;i++)for(let c=0;c<4;c++){const o=(j*2*w+i*2)*4+c;e[(j*b+i)*4+c]=(a[o]+a[o+4]+a[o+w*4]+a[o+w*4+4]+2)>>2}l.push({w:b,d:e})}return l};
export const picture=D=>{const l=smaller(heap()),t=D.createTexture({size:[WIDE,WIDE],format:'rgba8unorm',mipLevelCount:l.length,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});l.forEach(({w,d},m)=>D.queue.writeTexture({texture:t,mipLevel:m},d,{bytesPerRow:w*4},[w,w]));return t};
