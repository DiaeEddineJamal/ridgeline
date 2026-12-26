// Low clouds, sea mist and blown dust on the five real roads. The clouds themselves are those of the snow course (peak-clouds.js); here is said where they lie, how high, when, and how much of them there is
//   misted(road, steps, level)   finish.js: which steps the shaders of a road get. where the big clouds run the small ones (low) are left out, and the canyon gets its dust
//   dusty(label, text)           the dust in the shaders: a second haze that lies on the floor of the canyon, as much of it as F.wx[0].z says
//   misty({..})                  main.js, instead of cloudSea(): null for a road or a level without. see(cur, dt) once a picture, before the frame's numbers are sent; fog: what is left of the plain morning mist of times.js, for F.wx[3].z, for where the clouds lie it would only wash them out. then light, draw and over as on the snow course, which do nothing while there is no cloud. dust: for F.wx[0].z
// Low, and phones: none. Medium: a third of the picture's size, High and Ultra: half of it. nothing is loaded for it: the land is drawn from the files a road has anyway
const {min,max,abs,floor,hypot}=Math,clamp=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// top, bottom: metres, as heights are counted on the road. mid, span: middle and width of the part whose land is known; the whole road and 900 m round it have to lie in there. sea: how high the water stands
// when: how much of the sky it covers, at the start and at the finish of a ride, for each time of day: it clears while he rides. under .2 there is none. wet: how much more after rain. sink: when he comes down to it, it goes down before him, by so many metres at most
// thin: how much less of it there is close to the ground. wind: where to it mostly goes. speed: metres a second in a light breeze. clear: nearer than the first there is none, from the second on all of it, metres from the road
const NEAR=[400,470],SEA={top:-68,bottom:-149,sea:-150,span:8192,clear:NEAR,speed:3,when:{day:[.30,.26],morning:[.82,.78],evening:[.56,.60],night:[.46,.46]},wet:.10,sink:12,thin:.6};
export const MISTS={
 khenifra:{top:1205,bottom:1045,mid:[1300,2200],span:8192,clear:NEAR,speed:1.6,wind:[.92,-.38],when:{day:[.55,.48],morning:[.92,.86],evening:[.68,.74],night:[.72,.72]},wet:.14,sink:0,thin:.25},
 coast:{...SEA,top:-62,mid:[-2200,-700],wind:[.80,.60],when:{day:[.28,.24],morning:[.68,.60],evening:[.46,.50],night:[.46,.46]}},
 taghazout:{...SEA,top:-54,mid:[600,0],wind:[.86,-.50]},
 agadir:{...SEA,top:-60,mid:[700,200],wind:[.86,-.50]}};
// how many looks along a line of sight, and what else of LEVEL (peak-clouds.js) is another on a road: there the clouds are far off, and the picture has less time for them
const STEPS={medium:{steps:16,rich:false},high:{steps:16,rich:false},ultra:{steps:28,rich:true}};
const asked=()=>{try{const q=new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)).get('finish');return q===null?null:q.split(',')}catch(e){return null}};
const runs=(road,level)=>!!MISTS[road]&&!!STEPS[level]&&(asked()?.includes('mist')??true);
export const misted=(road,steps,level)=>{const a=asked(),l=runs(road,level)?steps.filter(k=>k!=='low'):steps;return road==='canyon'&&(a?a.includes('dust'):true)?[...l.filter(k=>k!=='dust'),'dust']:l};
// ---------- dust. it lies on the floor of the canyon, thins out going up, high: down to this share of it in all the air, and takes the colour of the ground
const DUST={floor:60,H:260,much:6e-4,high:.15,tint:[1.16,.98,.76]};
export const dusty=(label,s)=>{const a='fn fog(c:vec3f,P:vec3f)->vec3f{',i=s.indexOf(a);if(i<0)return s;const r='return mix(c,hz,k);',j=s.indexOf('let k=1.-exp(-e',i),x=s.indexOf(';',j),k=s.indexOf(r,i);if(j<0||k<j)throw new Error('mist: no haze to put the dust in');const H=DUST.H+'.';
  return s.slice(0,j)+`let dq=select((P.z-F.cam.z)/${H},.002,abs(P.z-F.cam.z)<.24);let du=F.wx[0].z*(.35+1.3*vn2(P.xy*.0014-F.wx[2].xy*.56))*${DUST.much.toExponential(2)}*(exp(-max((F.cam.z-${DUST.floor}.)/${H},-.4))*(1.-exp(-max(dq,-6.)))/dq+${DUST.high})*d;${s.slice(j,x+1)}`+s.slice(x+1,k)+`hz=mix(hz,dot(hz,vec3f(.2126,.7152,.0722))*vec3f(${DUST.tint.join()}),clamp(du/max(e.y+du,1e-6),0.,1.)*.85);return mix(c,hz,1.-(1.-k)*exp(-du));`+s.slice(k+r.length)};   // the line of k stays word for word: times.js looks for it
const N=256;
// how high the land lies, in N x N cells: the far land of the road's own files is drawn from above into them, so whatever is changed about it counts here too. what is cut away under the road has the height of the road, other holes grow shut from their rims
export function landOf(WJ,WB,path,o){const c=o.span/N,x0=o.mid[0]-o.span/2,y0=o.mid[1]-o.span/2,G=new Float32Array(N*N).fill(-1e9),m=WJ.mesh.far;
  const V=new Float32Array(WB,m.off,m.n*m.stride/4),I=new Uint32Array(WB,m.ioff,m.ni),st=m.stride/4;
  for(let t=0;t<m.ni;t+=3){const a=I[t]*st,b=I[t+1]*st,d=I[t+2]*st,ax=(V[a]-x0)/c-.5,ay=(V[a+1]-y0)/c-.5,bx=(V[b]-x0)/c-.5,by=(V[b+1]-y0)/c-.5,dx=(V[d]-x0)/c-.5,dy=(V[d+1]-y0)/c-.5,i0=max(0,Math.ceil(min(ax,bx,dx))),i1=min(N-1,floor(max(ax,bx,dx))),j0=max(0,Math.ceil(min(ay,by,dy))),j1=min(N-1,floor(max(ay,by,dy)));if(i0>i1||j0>j1)continue;
    const q=(bx-ax)*(dy-ay)-(dx-ax)*(by-ay);if(abs(q)<1e-9)continue;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const u=((i-ax)*(dy-ay)-(dx-ax)*(j-ay))/q,v=((bx-ax)*(j-ay)-(i-ax)*(by-ay))/q;if(u<-1e-6||v<-1e-6||u+v>1.000001)continue;const z=V[a+2]+(V[b+2]-V[a+2])*u+(V[d+2]-V[a+2])*v,k=j*N+i;if(z>G[k])G[k]=z}}
  for(let s=0;s<path.len;s+=8){const p=path.at(s),k=floor((p.y-y0)/c)*N+floor((p.x-x0)/c);if(!(G[k]>-1e8))G[k]=p.z}
  for(let r=0;r<12;r++){const H=G.slice();let left=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;if(H[k]>-1e8)continue;let s=0,w=0;for(const[e,f]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+e,y=j+f;if(x<0||y<0||x>=N||y>=N)continue;const z=H[y*N+x];if(z>-1e8){s+=z;w++}}if(w){G[k]=s/w}else left++}if(!left)break}
  const low=o.sea??o.bottom;for(let k=0;k<N*N;k++)if(G[k]<low)G[k]=low;return{mid:[...o.mid],span:o.span,n:N,G}}
// ---------- once a picture
class Mist{
  constructor(sea,o,X){Object.assign(this,{sea,o,X,flow:[0,0],run:0,amount:null,sun:[...X.WJ.sun],awake:true})}
  size(...a){this.sea.size(...a)}
  // how much there is now. the time of day may be going over into another one (shift.js)
  see(cur,dt){const{o,X:{WJ,path,now,times,finish}}=this,x=clamp(((cur.r?.s??0)-40)/(finish-40),0,1),of=t=>mix(...(o.when[t]||o.when.day),x),[a,b,t]=times(),w=cur.wx||{},st=w.st??.2;
    const want=clamp(mix(of(a),b?of(b):0,b?t:0)+o.wet*max(w.wet||0,w.rain||0)-.10*sst(.7,1.3,st),0,.86),d=clamp(dt||0,0,.1);if(this.amount===null)this.amount=want;this.amount+=(want-this.amount)*(1-Math.exp(-d/5));
    const v=o.speed*(.6+1.6*st)*d;this.run+=v;for(let i=0;i<2;i++)this.flow[i]+=o.wind[i]*v+(w.W?.[i]||0)*1.2*d;
    const thin=sst(.18,.34,this.amount),z=cur.c?.c?.[2]??path.at(cur.r?.s??0).z,sink=-clamp(o.top+55-z,0,o.sink);this.awake=thin>.004;
    if(hypot(...WJ.sun.map((q,i)=>q-this.sun[i]))>.002){this.sun=[...WJ.sun];this.sea.lit(this.sweep(this.sun))}
    this.fog=mix(1,.35,thin)*(now.fog||0);this.sea.now=[...WJ.sun,thin,...this.flow,this.run,this.amount,sink,mix(1,.35,now.night||0),.8*(1-.7*(now.night||0)),0]}
  // the box a layer every second picture: from a road nobody sees the difference
  light(e,clock){if(this.awake&&((this.odd=!this.odd)||Math.abs(clock-this.sea.t)>3))this.sea.light(e,clock)}
  draw(e,frame){if(this.awake)this.sea.draw(e,frame);else this.sea.cut=true}
  over(k){if(this.awake)this.sea.over(k)}}
class Dust{constructor(){this.dust=0;this.st=null}
  size(){}light(){}draw(){}over(){}
  // it takes a while until the wind has raised it, and rain lays it at once
  see(cur,dt){const w=cur.wx||{},st=w.st??.2;this.st=this.st===null?st:this.st+(st-this.st)*(1-Math.exp(-clamp(dt||0,0,.1)/7));this.dust=sst(.24,.56,this.st)*(1-sst(.05,.5,w.wet||0))}}
export async function misty(X){const{L,phone,run,WJ,WB,path}=X,level=phone||L.lean?'low':L.name;if(run.name==='canyon')return new Dust();if(!runs(run.name,level))return null;
  const{CloudSea,swept}=await import('./peak-clouds.js'),o={...MISTS[run.name],road:true},land=landOf(WJ,WB,path,o),c=o.span/N,sweep=sun=>swept(land.G,N,c,sun);land.B=sweep(WJ.sun);
  const m=new Mist(new CloudSea({...X,land,run:{...run,CLOUDSEA:o,LIP:0,drop:null},steps:STEPS[level]}),o,X);m.sweep=sweep;return m}
