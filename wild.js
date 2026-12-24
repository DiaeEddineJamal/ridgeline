// What grows on the land beyond the strip beside the road: tufts, spurge and low scrub, too small to be seen from a satellite, so they are sown. Thick where the picture from above is green, thin where it is bare, and never on a street, a pavement or in a house.
// Only where the picture is asked for it (quality.js, wild), and laid stretch by stretch with the road (main.js). RUN.WILD: kinds, how many on a hundred square metres, least and most size, how far they are seen, how far from the road they stand
import {clamp,mix,sst} from './world.js';
const {floor,ceil,hypot,abs,min,max,round,sin}=Math,CELL=24;
const h=(x,y,z=0)=>{const v=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-floor(v)},soft=t=>t*t*(3-2*t),n2=(x,y)=>{const i=floor(x),j=floor(y),u=soft(x-i),v=soft(y-j);return mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v)};
export class Wild{
  // far: the land, twelve numbers a corner. town: the houses. plan: how far it is to a street (dots of a picture, build/plan.mjs) and where that lies
  constructor({path,V,U,I,rows,town,plan}){Object.assign(this,{path,V,U,I,rows});this.reach=max(...rows.map(r=>r[6]))+50;
    // the road in squares of the map: which metres of it pass by
    this.at=new Map();const R=ceil(this.reach/CELL);for(let s=0;s<path.len;s+=6){const p=path.at(s),a=floor(p.x/CELL),b=floor(p.y/CELL);for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){const x=(a+i+.5)*CELL-p.x,y=(b+j+.5)*CELL-p.y,d=hypot(x,y);if(d>this.reach+CELL)continue;const k=(a+i)*65536+b+j,q=this.at.get(k);if(!q||d<q[1])this.at.set(k,[s,d])}}
    // the pieces of the land that lie near enough, by the hundred metres of road they lie at
    this.by=new Map();for(let t=0;t<I.length;t+=3){const a=I[t]*12,b=I[t+1]*12,c=I[t+2]*12,x=(V[a]+V[b]+V[c])/3,y=(V[a+1]+V[b+1]+V[c+1])/3,q=this.at.get(floor(x/CELL)*65536+floor(y/CELL));if(!q)continue;const k=floor(q[0]/60),l=this.by.get(k);l?l.push(t):this.by.set(k,[t])}
    this.house=new Set();if(town)for(let t=0;t<town.I.length;t+=3){const T=town.V,a=town.I[t]*12,b=town.I[t+1]*12,c=town.I[t+2]*12,x0=min(T[a],T[b],T[c]),x1=max(T[a],T[b],T[c]),y0=min(T[a+1],T[b+1],T[c+1]),y1=max(T[a+1],T[b+1],T[c+1]);if(x1-x0>40||y1-y0>40)continue;for(let i=floor(x0/2);i<=floor(x1/2);i++)for(let j=floor(y0/2);j<=floor(y1/2);j++)this.house.add(i*65536+j)}
    this.plan=plan}
  // 0: built over, 1: free
  free(x,y){if(this.house.has(floor(x/2)*65536+floor(y/2)))return false;const p=this.plan;if(!p)return true;const u=(x-p.x)/p.size+.5,v=(y-p.y)/p.size+.5;if(u<.002||v<.002||u>.998||v>.998)return true;const o=(floor(v*p.h)*p.w+floor(u*p.w))*4;return(p.px[o]/255-.5)*32>2.4&&(p.px[o+2]/255-.5)*32>.2}
  // the nearest place on the road: at which metre, how far off, and on which side
  near(x,y){const q=this.at.get(floor(x/CELL)*65536+floor(y/CELL));if(!q)return null;let s=q[0],d=1e9;for(let e=max(0,q[0]-36);e<=min(this.path.len-1,q[0]+36);e+=6){const p=this.path.at(e),k=hypot(x-p.x,y-p.y);if(k<d){d=k;s=e}}const p=this.path.at(s);return[s,d,(x-p.x)*Math.cos(p.h)-(y-p.y)*sin(p.h)>0?1:-1]}
  // one stretch, as a list of small steps. edge(s, side): how far the strip beside the road reaches there. more: how much of it this level shows
  *sow(from,to,edge,more){const{V,U,I}=this,out={};for(const[nk,[kinds,per,s0,s1,,lo,hi]]of this.rows.entries()){const D=per*more/100;let done=0;for(let k=floor(from/60)-1;k<=floor(to/60)+1;k++)for(const t of this.by.get(k)||[]){if((++done&511)===0)yield;const a=I[t]*12,b=I[t+1]*12,c=I[t+2]*12,ax=V[b]-V[a],ay=V[b+1]-V[a+1],bx=V[c]-V[a],by=V[c+1]-V[a+1],want=abs(ax*by-ay*bx)/2*D,n=floor(want)+(h(t,nk,1)<want%1?1:0);
      for(let i=0;i<n;i++){let u=h(t,i,nk*7+2),v=h(i,t,nk*7+3);if(u+v>1){u=1-u;v=1-v}const x=V[a]+ax*u+bx*v,y=V[a+1]+ay*u+by*v,nz=V[a+5]*(1-u-v)+V[b+5]*u+V[c+5]*v;if(nz<.62)continue;const q=this.near(x,y);if(!q||q[0]<from||q[0]>=to)continue;const d=q[1]-edge(q[0],q[2]);if(d<lo-.6||d>hi)continue;
        const green=V[a+7]*(1-u-v)+V[b+7]*u+V[c+7]*v,thick=.6*n2(x*.05+nk*7,y*.05)+.4*n2(x*.21,y*.21+nk*3);if(h(t,i,nk*7+4)>sst(.16,.66,thick)*(.40+.9*green)*(1-.6*sst(hi*.6,hi,d))*1.25||!this.free(x,y))continue;
        const e=u+v<.5?a:u>v?b:c;(out[kinds[floor(h(t,i,nk*7+5)*kinds.length)]]??=[]).push([x,y,V[a+2]*(1-u-v)+V[b+2]*u+V[c+2]*v-.04,mix(s0,s1,h(t,i,nk*7+6)**1.3),h(i,t,nk*7+7),h(i,t,nk*7+8),e/12,nk])}}}return out}
}
