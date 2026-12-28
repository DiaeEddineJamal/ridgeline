// What grows on the land beyond the strip beside the road: tufts, spurge and low scrub, too small to be seen from a satellite, so they are sown. Thick where the picture from above is green, thin where it is bare, and never on a street, a pavement or in a house.
// Only where the picture is asked for it (quality.js, wild), and laid stretch by stretch with the road (main.js). RUN.WILD: kinds, how many on a hundred square metres, least and most size, how far they are seen, how far from the road they stand. an eighth number: they grow in groups, whose middles lie about so many metres apart
// Also here: what is sown on the strip beside the road (strew, RUN.LUSH), and the woods along the road (Grove, RUN.GROVE)
import {clamp,mix,sst,RHW} from './world.js';
const {floor,ceil,hypot,abs,min,max,round,sin}=Math,CELL=24;
// h: a throw of the dice that always falls the same for the same three whole numbers
const h=(x,y,z=0)=>{let v=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1442695041)|0;v=Math.imul(v^v>>>13,1274126177);v=Math.imul(v^v>>>15,1911520717);return((v^v>>>16)>>>0)/4294967296},soft=t=>t*t*(3-2*t),n2=(x,y)=>{const i=floor(x),j=floor(y),u=soft(x-i),v=soft(y-j);return mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v)};
// Plants stand in families, not in even gaps. the land is cut into squares G metres wide, most of them hold the middle of one group, and a place belongs to the group it lies deepest in. gives back how deep: 1 in its middle, 0 at its rim, below 0 in the clearing between. clump.id: a number from 0 to 1 that all of one group share
const middles=new Map(),middle=(i,j,G,n)=>{let M=middles.get(n);if(!M)middles.set(n,M=new Map());let q=M.get(i*65536+j);if(q===undefined){const e=h(i,j,n*5+1);M.set(i*65536+j,q=e>.74?null:[(i+.15+.7*h(i,j,n*5+3))*G,(j+.15+.7*h(i,j,n*5+4))*G,.8+.5*h(j,i,n),1/(G*(.22+.36*h(i,j,n*5+2))),e/.74])}return q};
export const clump=(x,y,G,n=0)=>{const a=floor(x/G),b=floor(y/G);let k=-1;for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const q=middle(i,j,G,n);if(!q)continue;const u=x-q[0],v=(y-q[1])*q[2],d=1-Math.sqrt(u*u+v*v)*q[3];if(d>k){k=d;clump.id=q[4]}}return k};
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
  *sow(from,to,edge,more){const{V,U,I}=this,out={};for(const[nk,[kinds,per,s0,s1,,lo,hi,G]]of this.rows.entries()){const D=per*more/100;let done=0;for(let k=floor(from/60)-1;k<=floor(to/60)+1;k++)for(const t of this.by.get(k)||[]){if(++done>320){done=0;yield}const a=I[t]*12,b=I[t+1]*12,c=I[t+2]*12,ax=V[b]-V[a],ay=V[b+1]-V[a+1],bx=V[c]-V[a],by=V[c+1]-V[a+1],want=abs(ax*by-ay*bx)/2*D,n=floor(want)+(h(t,nk,1)<want%1?1:0);
      done+=n;for(let i=0;i<n;i++){if((i&255)===255)yield;let u=h(t,i,nk*7+2),v=h(i,t,nk*7+3);if(u+v>1){u=1-u;v=1-v}const x=V[a]+ax*u+bx*v,y=V[a+1]+ay*u+by*v,nz=V[a+5]*(1-u-v)+V[b+5]*u+V[c+5]*v;if(nz<.62)continue;const green=V[a+7]*(1-u-v)+V[b+7]*u+V[c+7]*v;let size=h(t,i,nk*7+6)**1.3,tint=h(i,t,nk*7+8),much;if(G){const k=clump(x,y,G,nk+50);if(k<=0)continue;much=k*1.9;size=k*(.35+.65*size);tint=.35*tint+.65*clump.id}else much=sst(.22,.62,.6*n2(x*.05+nk*7,y*.05)+.4*n2(x*.21,y*.21+nk*3))*1.25;
        // where the road is takes longest to find out: it comes last
        const luck=h(t,i,nk*7+4);much*=.40+.9*green;if(luck>much||!this.free(x,y))continue;const q=this.near(x,y);if(!q||q[0]<from||q[0]>=to)continue;const d=q[1]-edge(q[0],q[2]);if(d<lo-.6||d>hi||luck>much*(1-.6*sst(hi*.6,hi,d)))continue;
        const e=this.lit(a,b,c,u+v<.5?a:u>v?b:c);(out[kinds[floor(h(t,i,nk*7+5)*kinds.length)]]??=[]).push([x,y,V[a+2]*(1-u-v)+V[b+2]*u+V[c+2]*v-.04,mix(s0,s1,size),h(i,t,nk*7+7),tint*.97,e/12,nk])}}}if(this.grove)yield*this.trees(from,to,edge,out);return out}
  // the woods go on over the land behind the strip, up to a ragged edge
  *trees(from,to,edge,out){const{V,I,grove:g}=this,{step,land}=g.row;let done=0;
    // here and there the land lies in two sheets, one over the other: a tree on the lower one would stick in the ground. T: the pieces of the land by squares of eight metres
    const T=new Map();for(let k=floor(from/60)-2;k<=floor(to/60)+2;k++)for(const t of this.by.get(k)||[]){if((++done&511)===0)yield;const a=I[t]*12,b=I[t+1]*12,c=I[t+2]*12,x1=floor(max(V[a],V[b],V[c])/8),y1=floor(max(V[a+1],V[b+1],V[c+1])/8);for(let i=floor(min(V[a],V[b],V[c])/8);i<=x1;i++)for(let j=floor(min(V[a+1],V[b+1],V[c+1])/8);j<=y1;j++){const q=i*65536+j,l=T.get(q);l?l.push(t):T.set(q,[t])}}
    const under=(x,y,z)=>{for(const t of T.get(floor(x/8)*65536+floor(y/8))||[]){const a=I[t]*12,b=I[t+1]*12,c=I[t+2]*12,D=(V[b+1]-V[c+1])*(V[a]-V[c])+(V[c]-V[b])*(V[a+1]-V[c+1]),u=((V[b+1]-V[c+1])*(x-V[c])+(V[c]-V[b])*(y-V[c+1]))/D,v=((V[c+1]-V[a+1])*(x-V[c])+(V[a]-V[c])*(y-V[c+1]))/D;if(u>=0&&v>=0&&u+v<=1&&V[a+2]*u+V[b+2]*v+V[c+2]*(1-u-v)>z+1.2)return true}return false};
    for(let k=floor(from/60)-1;k<=floor(to/60)+1;k++)for(const t of this.by.get(k)||[]){if((++done&255)===0)yield;const a=I[t]*12,b=I[t+1]*12,c=I[t+2]*12,ax=V[b]-V[a],ay=V[b+1]-V[a+1],bx=V[c]-V[a],by=V[c+1]-V[a+1],want=abs(ax*by-ay*bx)/2/step/step*1.15,n=floor(want)+(h(t,91,1)<want%1?1:0);
      for(let i=0;i<n;i++){let u=h(t,i,92),v=h(i,t,93);if(u+v>1){u=1-u;v=1-v}const x=V[a]+ax*u+bx*v,y=V[a+1]+ay*u+by*v;if(V[a+5]*(1-u-v)+V[b+5]*u+V[c+5]*v<(g.row.steep||.70))continue;const p=g.thick(x,y);if(h(t,i,94)>p)continue;const q=this.near(x,y);if(!q||q[0]<from||q[0]>=to||g.shut(q[0]))continue;const d=q[1]-edge(q[0],q[2]);if(d<0||d>land*(.55+.45*h(i,t,95)))continue;
        const z=V[a+2]*(1-u-v)+V[b+2]*u+V[c+2]*v-.12,w=this.free(x,y)&&g.grow(x,y,p,h(t,i,96),h(t,i,97),min(q[1],g.off(x,y)),z-this.path.at(q[0]).z,q[0],q[2],this);if(!w||g.twice(x,y,q[0])||under(x,y,z)||!g.fits(x,y,w[2]))continue;const e=this.lit(a,b,c,u+v<.5?a:u>v?b:c);(out[w[0]]??=[]).push([x,y,z,w[1],h(i,t,98),w[3],e/12,-1])}}}
  // whose light a plant takes: that of the nearest corner of the ground it stands on. a few of those were never lit, since nobody could see them from the road when it was bare, and what stands there would be black: then another corner, or the last one that had light
  lit(a,b,c,e){const U=this.U;for(const i of[e,a,b,c])if(!dark(U,i))return this.good=i;return this.good??e}
  // free for r metres round about as well
  clear(x,y,r){for(let q=r;q>1;q-=2)for(let i=0;i<8;i++)if(!this.free(x+q*Math.cos(i*.7854+q),y+q*sin(i*.7854+q)))return false;return this.free(x,y)}
}
// ---------- the strip beside the road, laid out in rows across it, .6 m apart
export class Ground{
  constructor(buf,{off,grid:{rows,cols,ds}}){Object.assign(this,{rows,cols,ds});this.V=new Float32Array(buf,off,rows*cols*12);this.U=new Uint32Array(buf,off,rows*cols*12)}
  // S metres along the stretch, A metres from the middle of the road. false: too steep there, or the strip has ended. what it finds stays in x, y, z, o (whose light it has) and town
  at(S,A,steep=.6){const{V,cols}=this,r=clamp(round(S/this.ds),0,this.rows-1);let c=0;while(c<cols-2&&abs(V[(r*cols+c+1)*12+7])<A)c++;const o=(r*cols+c)*12,q=o+12,w0=abs(V[o+7]),w1=abs(V[q+7]);if(A>w1-.1||w1-w0<.01||V[o+5]<steep)return false;const t=clamp((A-w0)/(w1-w0),0,1);this.x=mix(V[o],V[q],t);this.y=mix(V[o+1],V[q+1],t);this.z=mix(V[o+2],V[q+2],t);this.o=o;this.town=V[o+9]<-.02;return true}
  // how far it reaches at S
  reach(S){const{V,cols}=this;return abs(V[(clamp(round(S/this.ds),0,this.rows-1)*cols+cols-1)*12+7])}
}
// more grass and undergrowth than the files hold. rows: RUN.LUSH: kinds, how many on ten square metres, from and to how far from the middle, least and most size, up to how far they are seen, how far apart the middles of their groups are (left out: loosely everywhere), and whether only High and Ultra get them
// more: how much of it this level shows. ground: the strip on the right (1) and on the left (-1). wall: how far off a wall of rock stands. wild, grove: may be missing. gives back a list of plants for every row: S x y z size, turn, tint, place of the light, and where that is kept
export function*strew({rows,more,ground,wall,over=1e9,from,wild,grove,shut}){const all=[];
  for(const[nk,[kinds,per,lo,hi,s0,s1,,G,top]]of rows.entries()){const F=Object.fromEntries(kinds.map(q=>[q,[]]));all.push(F);if(top&&more<1)continue;yield;const grass=/^g/.test(kinds[0]);
    for(const sg of[1,-1]){const g=ground[sg],side=wall?.[sg];if(!g)continue;const step=Math.sqrt(10/(per*more)),end=(g.rows-1)*g.ds;for(let s=step/2,done=0;s<end;s+=step){for(let a=lo;a<hi;a+=step){if(++done>240){done=0;yield}const i=round(s/step),j=round(a/step),S=s+(h(i,j,nk*9+1)-.5)*step,A=a+(h(i,j,nk*9+2)-.5)*step*1.2;if(!grass&&(A<5.6||shut(from+S)))continue;if(!g.at(S,A))continue;const{x,y}=g;
        if(g.town?more<1||A<RHW+3.2||h(i,j,nk*9+8)>.45||!wild||!wild.free(x,y):false)continue;if(side&&A<over&&side[clamp(round((from+S)/2),0,side.length-1)]<A+.6)continue;
        // below the trees the grass gives way to bare earth, and scrub takes its place
        const deep=grove&&!grass?grove.thick(x,y):0;let much,size=h(i,j,nk*9+5)**1.3,tint=h(i,j,nk*9+7);if(G){const k=clump(x,y,G,nk+20*(sg+1));if(k<=0)continue;much=k*1.9*(1+.5*deep);size=k*(.35+.65*size);tint=.35*tint+.65*clump.id}else much=sst(.24,.62,.6*n2(x*.11+nk*7,y*.11)+.4*n2(x*.43,y*.43+nk*3))*1.15;
        const luck=h(i,j,nk*9+3);if(luck>much||grass&&grove&&A>6&&luck>much*(1-.62*grove.thick(x,y)*sst(6,10,A))||wild&&!g.town&&!wild.free(x,y))continue;F[kinds[floor(h(i,j,nk*9+4)*kinds.length)]].push([S,x,y,g.z-.03,mix(s0,s1,size),h(i,j,nk*9+6),tint*.97,g.o,g.U])}}}}
  return all}
// the coast's tall pine for roads that have none of their own (build/pine.mjs): where its shapes lie in assets/pine
// the plainer shape of that pine was made by taking points away until few were left, and where thin boughs lost theirs, broad flat plates of bark hang in the crown. a plate faces another way than its corners say, which the stem never does (STEM: its middle, metre by metre from 2 on). gives back how many it took out
const STEM=[[.27,-.33],[.30,-.67],[.10,-1.17],[-.06,-1.72]];
export function plates(V,I){let n=0;for(let t=0;t<I.length;t+=3){const[i,j,k]=[I[t]*10,I[t+1]*10,I[t+2]*10],z=(V[i+2]+V[j+2]+V[k+2])/3;if(V[i+8]<19.5||z<2)continue;const ax=V[j]-V[i],ay=V[j+1]-V[i+1],az=V[j+2]-V[i+2],bx=V[k]-V[i],by=V[k+1]-V[i+1],bz=V[k+2]-V[i+2],x=ay*bz-az*by,y=az*bx-ax*bz,q=ax*by-ay*bx,L=Math.hypot(x,y,q)||1e-9,e=Math.max(Math.hypot(ax,ay,az),Math.hypot(bx,by,bz),Math.hypot(bx-ax,by-ay,bz-az));if(L/e<.09)continue;
  const s=z<5?STEM[Math.min(3,Math.floor(z-1.5))]:null;if(s&&Math.hypot((V[i]+V[j]+V[k])/3-s[0],(V[i+1]+V[j+1]+V[k+1])/3-s[1])<.4)continue;if(Math.min(...[i,j,k].map(c=>Math.abs(V[c+3]*x+V[c+4]*y+V[c+5]*q)/L))<.6){I[t+1]=I[t+2]=I[t];n++}}return n}
export const PINE={tree4:{off:0,n:2191,stride:40,ioff:87640,ni:7974},tree41:{off:0,n:2191,stride:40,ioff:87640,ni:7974},tree42:{off:119536,n:12,stride:40,ioff:120016,ni:18}};
// ---------- woods along the road: several rows of trees from the shoulder on, in stands with clearings between, on top of the trees that really stand there. RUN.GROVE:
//   kinds           [name, how often, least and most size, [from, to]: on these metres of the road only]. a kind keeps to its own part of the wood
//   cover           [a, b]: how much of the land is wooded. a patchy number from 0 to 1 lies over it: below a there is no tree, from b on closed wood
//   step            metres between trees where the wood is closed
//   lo, land        the first ones stand so far from the middle of the road, the last ones so far behind the strip beside it
//   far             how far they are seen
//   near            up to how many metres those with many corners keep their full and their plainer shape (main.js, full_)
//   turn            [kinds, share, share within 40 m of the road]: so many of these have turned yellow or brown. a plant whose tint is above .985 has (turned, below)
//   edge            how closed the wood is at the rim of the land that falls away, at least: the trees farther down stand too low to be seen
//   steep           how steep the ground may be: 1 is level, .70 (left out) as steep as it is high
//   gap             the share of the road along which the side that falls away stays open, so that the sea or the depth shows: there no crown rises above the road
//   over            where a wall of rock stands beside the road: so far from the middle the ground on top of it begins (WJ.wall)
//   town, slim      the share of the free places between houses that have a tree, and the kind that is taken where no other has room
export class Grove{
  // shape(kind): how far the tree reaches in every metre of its height, at size 1. stand: what is there already, as [x, y, reach]. shut(s): no trees on this metre
  constructor({row,path,shape,stand,shut}){Object.assign(this,{row,path,shut});this.S=Object.fromEntries(row.kinds.map(([k])=>[k,shape(k)]));this.sq=new Map();this.road=new Map();for(const q of stand)this.put(...q);for(let s=0;s<path.len;s+=3){const p=path.at(s),k=floor(p.x/24)*65536+floor(p.y/24),l=this.road.get(k);l?l.push(p.x,p.y,s):this.road.set(k,[p.x,p.y,s])}}
  thick(x,y){const[a,b]=this.row.cover;return sst(a,b,.60*n2(x/64+11.3,y/64+3.1)+.40*n2(x/23,y/23+5.7))}
  put(x,y,r){(this.told??=[]).push([x,y,r]);const k=floor(x/12)*65536+floor(y/12),l=this.sq.get(k);l?l.push(x,y,r):this.sq.set(k,[x,y,r])}
  // whether a crown that reaches r metres has room there: crowns run into one another, but no trunk stands under the middle of another tree. if so the place is taken
  fits(x,y,r){const a=floor(x/12),b=floor(y/12);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const l=this.sq.get(i*65536+j);if(l)for(let q=0;q<l.length;q+=3)if(hypot(l[q]-x,l[q+1]-y)<max(3,(l[q+2]+r)*.42))return false}this.put(x,y,r);return true}
  // the nearest the road comes, whichever leg of it
  off(x,y){const a=floor(x/24),b=floor(y/24);let d=1e9;for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const l=this.road.get(i*65536+j);if(l)for(let q=0;q<l.length;q+=3)d=min(d,hypot(l[q]-x,l[q+1]-y))}return d}
  // whether a place on the land lies beside another leg of the road as well (s: the metre of the nearest one): the strip along that one has a ground of its own there, over or under the land
  twice(x,y,s){const a=floor(x/24),b=floor(y/24);for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){const l=this.road.get(i*65536+j);if(l)for(let q=0;q<l.length;q+=3)if(abs(l[q+2]-s)>70&&hypot(l[q]-x,l[q+1]-y)<49)return true}return false}
  // which tree, how big, how far it reaches and its tint. deep: how deep in the wood, the tallest stand in the middle of it. room: metres to the asphalt. dz: how much higher than the road it stands. no bough hangs over the road lower than four metres and a half, a smaller tree is taken instead
  pick(x,y,deep,h1,h2,room,dz,s=0){const{kinds,turn}=this.row,much=k=>k[4]&&(s<k[4][0]||s>k[4][1])?0:k[1];let w=null,a=clamp((n2(x/47+31,y/47)*.72+h1*.28-.16)/.68,0,.9999)*kinds.reduce((a,k)=>a+much(k),0);for(const k of kinds){if(a<much(k)){w=k;break}a-=much(k)}if(!w)return null;const R=this.S[w[0]];let c=mix(w[2],w[3],.35*deep+.65*h2);
    for(;;c*=.86){if(c<w[2]*.8)return null;let r=0;for(let i=max(0,floor((-1-dz)/c)),e=min(R.length-1,floor((4.5-dz)/c));i<=e;i++)r=max(r,R[i]);if(r*c<=room)break}
    return[w[0],c,max(...R)*c,turn&&turn[0].includes(w[0])&&h(floor(x),floor(y),9)<(room<36?turn[2]??turn[1]:turn[1])?.99+.01*h2:.97*h(floor(y),floor(x),7)]}
  // the same, where it stands: smaller under a window through which the sea or the depth is seen (view), and beside a house, or none at all. off: metres to the middle of the road
  grow(x,y,deep,h1,h2,off,dz,s,sg,wild){const low=this.row.edge&&dz<-1.2;let w=this.pick(x,y,deep,h1,low?.6+.4*h2:h2,off-4.4,dz,s);const open=dz<-1.2&&this.view(s,sg),top=w=>w?dz+this.S[w[0]].length*w[1]:-1e9;
    // where the land falls away only what is tall enough is seen from the road: the tallest of a few that have room, and taller ones the lower they stand
    if(low&&!open)for(const e of[.19,.41,.63,.82]){const q=this.pick(x,y,1,(h1+e)%1,(1+min(1,max(0,-dz-2)*.11))*(.72+.28*h2),off-4.4,dz,s);if(top(q)>top(w)+.5&&this.S[q[0]].length*q[1]<18.5)w=q}
    if(!w)return null;const R=this.S[w[0]],r=max(...R),least=this.row.kinds.find(k=>k[0]===w[0])[2];
    if(open&&top(w)>.8)w[1]=(.8-dz)/R.length;if(w[1]<least*.6)return null;
    if(wild)for(let i=0;!wild.clear(x,y,max(1.6,r*w[1]*.62));i++){if(i>2||w[1]<least*.75)return w[0]!==this.row.slim?this.slim(x,y,h1,h2,off,dz,s,wild):null;w[1]*=.72}
    w[2]=r*w[1];return w}
  // where nothing broad has room: the narrow kind (RUN.GROVE.slim, a tall palm), where that grows
  slim(x,y,h1,h2,off,dz,s,wild){const k=this.row.kinds.find(k=>k[0]===this.row.slim);if(!k||k[4]&&(s<k[4][0]||s>k[4][1]))return null;const c=mix(k[2],k[3],h2),r=max(...this.S[k[0]])*c;return r<=off-3&&wild.clear(x,y,max(1.6,r*.62))?[k[0],c,r,.97*h1]:null}
  view(s,sg){return n2(s/75+sg*17.3+40,sg*5.1+9)<.5+((this.row.gap||0)-.5)*.62&&!!this.row.gap}
  // the inner side of a bend stays open as far as somebody has to look through it
  open(s,sg,A){const p=this.path.at(s),X=Math.cos(p.h)*sg,Y=-sin(p.h)*sg;for(const e of[20,38]){const a=this.path.at(max(0,s-e)),b=this.path.at(min(this.path.len-1,s+e));if(((a.x+b.x)/2-p.x)*X+((a.y+b.y)/2-p.y)*Y>A-3.2)return false}return true}
  // one stretch, lists as strew gives them
  *strip({ground,wall,from,wild}){const{step,lo,kinds}=this.row,F=Object.fromEntries(kinds.map(([q])=>[q,[]]));for(const sg of[1,-1]){const g=ground[sg],side=wall?.[sg];if(!g)continue;const end=(g.rows-1)*g.ds;for(let s=step/2;s<end;s+=step){yield;for(let a=lo,n=0;a<140;a+=n&&n<5?step/2:step,n++){/* at the rim of falling land twice as many places are tried: only what stands right there is seen */const i=round((from+s)/step),j=(this.row.edge?round(a/step*2)+(n&&n<5?0:400):round(a/step))*sg,S=clamp(s+(h(i,j,81)-.5)*step,0,end),A=max(lo,a+(h(i,j,82)-.5)*step);if(n&&n<5&&n%2&&!(this.row.edge&&g.at(S,A,this.row.steep||.70)&&g.z-this.path.at(from+S).z<-.8))continue;if(!g.at(S,A,this.row.steep||.70)){if(A>g.reach(S))break;continue}const{x,y,o}=g,z=g.z-.10;
        const dz=z-this.path.at(from+S).z,p=this.thick(x,y);if(h(i,j,83)>(g.town?wild&&A>6.6&&this.row.town||0:A<26&&dz<-.8?max(p,this.row.edge||0):p)||this.shut(from+S)||side&&A<(this.row.over||1e9)&&side[clamp(round((from+S)/2),0,side.length-1)]<A+3||wild&&!wild.free(x,y))continue;const off=this.off(x,y);if(off<A-2.5&&off<16||dz<2.2&&!this.open(from+S,sg,A))continue;
        const w=this.grow(x,y,p,h(i,j,84),h(i,j,85),min(A,off),dz,from+S,sg,wild);if(w&&this.fits(x,y,w[2])){if(!dark(g.U,o))this.good=[o,g.U];const[o_,U_]=dark(g.U,o)&&this.good||[o,g.U];F[w[0]].push([S,x,y,z,w[1],h(i,j,86),w[3],o_,U_,w[2]])}}}}return F}
}
// how dark it is below the trees: the light from the sky is kept off the earth, the grass and the scrub under their crowns
export class Shade{
  constructor(){this.m=new Map()}
  put(x,y,r){const R=r*1.05,C=1.6;for(let i=floor((x-R)/C);i<=floor((x+R)/C);i++)for(let j=floor((y-R)/C);j<=floor((y+R)/C);j++){const d=hypot((i+.5)*C-x,(j+.5)*C-y)/R;if(d<1){const k=i*65536+j;this.m.set(k,(this.m.get(k)??1)*(1-.42*(1-d*d)))}}}
  at(x,y){return max(.30,this.m.get(floor(x/1.6)*65536+floor(y/1.6))??1)}
  // H: the half numbers of a list, o: where the light of one begins
  dim(H,o,k){if(k<1)for(let e=0;e<3;e++)H[o+e]=faint(H[o+e],k)}
}
// whether a point of the ground (o: where it begins) has next to no light: its green, a half number, below .23
const dark=(U,o)=>(U[o+10]>>>16)<0x3360;
const faint=(v,k)=>{const e=v>>10&31;if(!e)return round(v*k);const f=2**(e-15)*(1+(v&1023)/1024)*k,g=floor(Math.log2(f));if(g<-14)return round(f*2**24);const m=round((f/2**g-1)*1024);return(g+15<<10)+m};
// for the shaders of the coast and the canyon where woods stand on them (WOODS, main.js): flat pictures of whole trees far off are thinned out dot by dot, as on the real roads (real.js says why). they are told by the fraction in their number, which main.js gives them there
export const crowns=s=>{for(const[a,b]of[['if(near1(gx,gy,mo,noiseT(o.p.xy+11.))','if(fract(o.a.z)<.1&&near1(gx,gy,mo,noiseT(o.p.xy+11.))'],['if(near1(gx,gy,mo,.35)','if(fract(o.a.z)<.1&&near1(gx,gy,mo,.35)'],[' if(min(t.a*(1.+.22*mip),1.)*smoothstep(.14,.42,abs(dot(G,V)))<',' if(fract(o.a.z)>.1){if(min(t.a*(1.+.25*mip),1.)*smoothstep(.36,.64,abs(dot(G,V)))<.06+.88*noiseT(o.p.xy)){discard;}return;}\n if(min(t.a*(1.+.22*mip),1.)*smoothstep(.14,.42,abs(dot(G,V)))<']]){if(!s.includes(a))throw new Error('crowns: not in the shaders: '+a);s=s.replace(a,()=>b)}return s};
// for the shaders of a road (RUN.shaders): leaves that have turned, from yellow over ochre to rust
export const turned=(name,s)=>{if(name!=='world')return s;const a='fn leafy(c:vec3f,uv:vec2f,b:f32,lf:f32)->vec3f{';if(!s.includes(a))throw new Error('no leaves in the shaders');return s.replace(a,()=>a+'if(b>.985&&b<1.01){let q=fract(b*255.*.37);return mix(c,max(lum3(c),.02)*1.25*mix(mix(vec3f(2.05,1.22,.22),vec3f(1.95,.84,.20),smoothstep(.0,.5,q)),vec3f(1.45,.62,.26),smoothstep(.5,.95,q))*(.80+.45*vn2(uv*34.+b*61.)),lf);}')};
