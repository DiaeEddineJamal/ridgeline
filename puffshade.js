// The shade inside the snow he throws up: how much sunlight still comes through the cloud, for the cloud itself and for whoever rides behind it. High and Ultra only.
// the idea of a coarse box in which the light toward the sun is added up: after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT. theirs is filled and lit by the card, 128 x 80 x 160 cells; ours by the script, 24 x 24 x 16 and every other picture, for a cloud's own shade is soft: some tenths of a millisecond, and nothing at all when no snow flies
// The box stands across the light: its first side runs toward the sun, so that adding up is one walk along that side, a little higher with every step. it is handed over in a corner of the picture behind the tracks (tracks.js), which every shader can read
import {wide,eased,FALL,N} from './powder.js';
export const NX=24,NY=24,NZ=16,CELL=.44,ROW=520;const TILE=NX+2,W=TILE*NZ,{min,max,floor,exp,hypot}=Math;
const h16=x=>{F_[0]=x;const v=U_[0],e=(v>>>23&255)-112;return v>>>16&32768|(e<=0?0:e>30?31743:e<<10|v>>>13&1023)},F_=new Float32Array(1),U_=new Uint32Array(F_.buffer),ONE=15360;
export class Shade{
  constructor(){this.d=new Float32Array(NX*NY*NZ);this.a=new Float32Array(NX*NY*NZ);this.out=new Uint16Array(W*(NY+2)*4).fill(ONE);this.l=new Float32Array(NY*NZ);this.head=new Uint16Array(8);this.on=false;this.o=[0,0,0]}
  // rings: all the dust and all the tufts there are (powder.js), t: the clock, wind, sun, P: the rider. true: there is something to hand over
  fill(rings,t,wind,sun,P){const l=hypot(sun[0],sun[1])||1,X=[sun[0]/l,sun[1]/l],Y=[-X[1],X[0]],D=this.d,A=this.a,step=3;let any=0;D.fill(0);
    // he stands a third of the way from the sun's side: more of the cloud hangs behind him. the corner of the box keeps to steps of a thirty-second of a metre, or half numbers could not tell where it is
    const mid=(NX*.5)*CELL,half=NY*.5*CELL,O=this.o=[P[0]-X[0]*mid-Y[0]*half,P[1]-X[1]*mid-Y[1]*half,P[2]-.8].map(x=>floor(x*32)/32);
    // where a puff is: at() in powder.js, written out, for it is asked for some hundreds of them. cells: along the light first, then up, then across, so that what is added up below lies side by side
    const X0=X[0]/CELL,X1=X[1]/CELL,Y0=Y[0]/CELL,Y1=Y[1]/CELL;for(const{d}of rings)for(let o=0;o<d.length;o+=N*step){const s=t-d[o+3],life=d[o+9];if(s<0||s>life||d[o+11]===2)continue;const K=d[o+15],tuft=d[o+11]>3.5,e=tuft?s:eased(s),q=(1-exp(-K*e))/K,wx=tuft?wind[0]*.6:wind[0],wy=tuft?wind[1]*.6:wind[1],sinks=tuft?9.81/K:FALL,x=d[o]+d[o+4]*(s-e)+wx*e+(d[o+4]-wx)*q-O[0],y=d[o+1]+d[o+5]*(s-e)+wy*e+(d[o+5]-wy)*q-O[1],i=x*X0+y*X1,j=x*Y0+y*Y1;if(i<0||j<0||i>=NX-1||j>=NY-1)continue;
      const z=max(d[o+2]+d[o+6]*(s-e)-sinks*e+(d[o+6]+sinks)*q,d[o+12]+d[o+13]*(x+O[0]-d[o])+d[o+14]*(y+O[1]-d[o+1]))-O[2],k=z/CELL;if(k<0||k>=NZ-1)continue;
      const f=s/life,m=(tuft?d[o+8]*TUFT:d[o+8])*step*(1-max(0,(f-.35)/.65))*THICK*Math.sqrt(min(1,.35/wide(d,o,s))),a=floor(i),b=floor(j),c=floor(k),u=i-a,v=j-b,w=k-c,n=(a*NZ+c)*NY+b;any+=m;
      const p=m*(1-u),r=m*u,A1=(1-v)*(1-w),B1=v*(1-w),C1=(1-v)*w,E1=v*w,g=n+NZ*NY;D[n]+=p*A1;D[n+1]+=p*B1;D[n+NY]+=p*C1;D[n+NY+1]+=p*E1;D[g]+=r*A1;D[g+1]+=r*B1;D[g+NY]+=r*C1;D[g+NY+1]+=r*E1}
    this.any=any;if(any<.02){const was=this.on;this.on=false;return was}this.on=true;
    // from the sun's side inward: what a cell gets went through the cell before it, up is how much higher that lies. spread a little to the sides at every step
    const up=min(1.5,sun[2]/l),u0=floor(up),uf=up-u0,B=this.out,P0=NZ*NY,L=this.l;A.fill(0);for(let i=NX-2;i>=0;i--){const n=i*P0,q=n+P0;for(let k=0;k<NZ;k++)for(let j=0;j<NY;j++){const c=k*NY+j,x=A[q+c]+D[q+c];L[c]=j>0&&j<NY-1?(x*2+A[q+c-1]+D[q+c-1]+A[q+c+1]+D[q+c+1])*.25:x}
      for(let k=0;k<NZ;k++){const a=k+u0,b=a+1;for(let j=0;j<NY;j++)A[n+k*NY+j]=(a<NZ?L[a*NY+j]*(1-uf):0)+(b<NZ?L[b*NY+j]*uf:0)}}
    // light goes round and through much more than one straight line tells: it never gets darker than three tenths. every tile holds its slice and the one above it, so that one look gives both
    for(let k=0;k<NZ;k++)for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const n=(i*NZ+k)*NY+j,rim=min(1,min(i,j,NX-1-i,NY-1-j)/2),x=A[n]+D[n]*.3,h=x<.004?ONE:h16(1-(1-FLOOR)*(1-exp(-x))*rim),o=((j+1)*W+k*TILE+i+1)*4;B[o]=h;if(k>0)B[o-TILE*4+1]=h}return true}
  // into the last layer of the tracks
  send(D,map,layer){const H=this.head,O=this.o;for(let i=0;i<3;i++){const hi=floor(O[i]/32);H[i]=h16(hi);H[i+4]=h16(O[i]-hi*32)}H[3]=this.on?ONE:0;D.queue.writeTexture({texture:map,origin:[0,ROW,layer]},H,{bytesPerRow:16},[2,1]);if(this.on)D.queue.writeTexture({texture:map,origin:[0,ROW+1,layer]},this.out,{bytesPerRow:W*8},[W,NY+2])}
}
const THICK=1.35,FLOOR=.30,TUFT=.007;   // TUFT: as much light is lost in one tuft as in this much dust
// how much of the sun comes to P through the cloud. 1 where there is none
export const PUFFS=/*wgsl*/`
const SNOWQ=3;
fn puffS(P:vec3f)->f32{if(SNOWQ<2){return 1.;}let l=i32(textureNumLayers(tSea))-1;if(textureDimensions(tSea).x<600u){return 1.;}let a=textureLoad(tSea,vec2i(0,${ROW}),l,0);if(a.w<.5){return 1.;}let q=P-a.xyz*32.-textureLoad(tSea,vec2i(1,${ROW}),l,0).xyz;let X=normalize(F.sun.xy);let c=vec3f(dot(q.xy,X),dot(q.xy,vec2f(-X.y,X.x)),q.z)/${CELL};
 if(any(c<vec3f(0.))||c.x>${NX-1}.||c.y>${NY-1}.||c.z>=${NZ-1}.){return 1.;}let k=floor(c.z);let t=textureSampleLevel(tSea,sW,(vec2f(k*${TILE}.,${ROW+1}.)+c.xy+1.5)/f32(textureDimensions(tSea).x),l,0.).rg;return mix(t.x,t.y,c.z-k);}
`;
