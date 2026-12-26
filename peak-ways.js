// The ways down the long mountain: lanes of prepared snow, laid over ground that can be ridden everywhere. Pure tables and sums, shared by the game and by the bake of the land.
// Everything counts along ONE gentle line (peak-mount.js, COURSE): s metres along it, u metres to its right. A lane swings about on it: c, metres right of the line, w, half its width, h, metres higher than the calm line. r says which it is: -1 left, 0 middle, 1 right
// The line itself never bends harder than a radius of 560 m, so that a place 200 m beside it still belongs to one metre only
const {abs,max,min,atan,hypot,floor}=Math,sst=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const read=l=>s=>{if(s<=l[0][0])return l[0][1];let i=1;while(i<l.length-1&&l[i][0]<s)i++;const[a,x]=l[i-1],[b,y]=l[i];return x+(y-x)*sst(a,b,s)};
// REACH: so far to each side one can ride. BAND: so far the ground is known to the ride, metre by metre (peak-ground.js)
export const REACH=186,BAND=200;
// the middle lane: today's pistes. the old tight bends of the course are swings of this lane now
const MID=[[241,0],[300,0],[440,-12],[580,12],[720,-12],[850,0],[970,-10],[1105,12],[1240,-10],[1340,0],[2170,0],[2310,12],[2450,-12],[2590,0],[2700,0],[2850,-18],[3010,14],[3150,-6],[3240,0],[3560,0],[3680,12],[3800,0],[3910,-9],[4050,10],[4190,-8],[4310,0],[4350,0],[4480,12],[4620,-12],[4760,10],[4860,0],[4900,0],[5020,-12],[5150,10],[5270,-8],[5350,0],[6160,0],[6240,6],[6300,0],[6730,0],[6870,-13],[7010,12],[7130,0],[7251,0]];
const K=v=>()=>v;
// the lanes at the sides. a lane that begins at 0 comes out of the middle one, a lane that ends at a cliff has a take-off of its own there
export const LANES=[
 {id:'middle',r:0,from:0,to:1e5,c:read(MID),w:K(8),h:K(0)},
 {id:'bowl',r:-1,from:300,to:1435,c:read([[300,0],[620,-104],[820,-118],[1010,-92],[1200,-116],[1390,-88],[1435,-88]]),h:read([[300,0],[520,-9],[760,-6],[1000,6],[1250,16],[1435,16]]),w:read([[300,8],[520,20],[900,24],[1250,21],[1435,18]])},
 {id:'crest',r:1,from:300,to:1435,c:read([[300,0],[600,84],[780,104],[960,82],[1140,108],[1300,86],[1435,86]]),h:read([[300,0],[600,6],[850,18],[1150,30],[1435,34]]),w:read([[300,8],[520,10],[900,9],[1435,11]])},
 {id:'woods',r:-1,from:3060,to:5424,c:read([[3060,0],[3380,-112],[3560,-100],[3740,-130],[3930,-108],[4120,-134],[4320,-108],[4500,-112],[4740,-46],[4830,-46],[5050,-96],[5250,-84],[5424,-70]]),h:read([[3060,0],[3380,-5],[3650,-15],[4050,-21],[4350,-14],[4600,-8],[4790,0],[5050,8],[5424,14]]),w:read([[3060,9],[3300,13],[3700,11],[4500,13],[4790,13],[5424,13]])},
 {id:'high',r:1,from:3040,to:5424,c:read([[3040,8],[3360,112],[3600,128],[3830,110],[4070,134],[4300,112],[4530,130],[4780,98],[4960,112],[5110,94],[5260,108],[5424,78]]),h:read([[3040,0],[3360,9],[3700,24],[4100,36],[4450,44],[4800,42],[5000,46],[5200,44],[5424,36]]),w:read([[3040,9],[3400,11],[4000,10],[4700,11],[5000,9.5],[5424,11]])},
 {id:'hut',r:-1,from:6690,to:1e5,c:read([[6690,0],[6930,-88],[7080,-72],[7251,-92],[7340,-92]]),h:read([[6690,0],[6930,4],[7251,2]]),w:read([[6690,9],[6900,11],[7200,12],[7290,16]])},
 {id:'shore',r:1,from:6690,to:1e5,c:read([[6690,0],[6930,82],[7080,96],[7251,84]]),h:read([[6690,0],[6930,-2],[7150,0],[7251,.3]]),w:read([[6690,9],[6900,13],[7200,14],[7290,18]])}];
// how wide the middle one is, is told by the course (peak-mount.js, half)
export const wide=f=>{LANES[0].w=f};
// ---------- where one chooses, and what the ways are called. col: B blue on the left, R red in the middle, O orange on the right, on every sign, flag and gate
export const CHOICES=[
 {id:'summit',at:300,to:1435,ways:[{r:-1,name:'Powder Bowl',word:'BOWL',col:'B',to:1435},{r:0,name:'The Needles',word:'NEEDLES',col:'R',to:1435},{r:1,name:'The Crest',word:'CREST',col:'O',to:1435}]},
 {id:'treeline',at:3040,to:4740,ways:[{r:-1,name:'Pillow Woods',word:'WOODS',col:'B',to:4740},{r:0,name:'The Village',word:'VILLAGE',col:'R',to:4860},{r:1,name:'High Line',word:'HIGH LINE',col:'O',to:4780}]},
 {id:'saddle',at:4740,to:5424,ways:[{r:-1,name:'The Balcony',word:'BALCONY',col:'B',to:5424},{r:0,name:'The Gorge',word:'GORGE',col:'R',to:5424},{r:1,name:'The Rim',word:'RIM',col:'O',to:5424}]},
 {id:'valley',at:6690,to:7251,ways:[{r:-1,name:'Hut in the Woods',word:'HUT',col:'B',to:7251},{r:0,name:'Village Square',word:'SQUARE',col:'R',to:7251},{r:1,name:'Lake Shore',word:'LAKE',col:'O',to:7251}]}];
export const ROUTES=CHOICES.flatMap(c=>c.ways.map(w=>({choice:c.id,from:c.at,...w})));
export const choiceAt=s=>CHOICES.find(c=>s>=c.at-60&&s<c.to)||null,nextChoice=s=>CHOICES.find(c=>s<c.at)||null;
// ---------- the lanes metre by metre, so that asking is cheap: c, w, h, how far it runs to the side for every metre, and how hard it bends
const END=8400;for(const l of LANES){const a=max(0,l.from-4),n=min(END,l.to+6)-a|0;l.a=a;l.n=n}
const table=l=>{const T=l.T=new Float32Array(l.n*5);for(let i=0;i<l.n;i++){const s=l.a+i,c=l.c(s),p=l.c(s-1),q=l.c(s+1),t=(q-p)/2;T[i*5]=c;T[i*5+1]=l.w(s);T[i*5+2]=l.h(s);T[i*5+3]=t;T[i*5+4]=(q-2*c+p)/(1+t*t)**1.5}return T};
export const at=(l,s,k)=>{const T=l.T||table(l),x=min(l.n-1.001,max(0,s-l.a)),i=floor(x),f=x-i,o=i*5+k;return T[o]*(1-f)+T[o+5]*f};
export const on=(l,s)=>s>=l.from&&s<=l.to;
// the lane of side r at metre s, or the middle one
export const laneAt=(s,r=0)=>r&&LANES.find(l=>l.r===r&&on(l,s))||LANES[0];
// how far to the right of the line the middle of a lane lies
export const mid=s=>at(LANES[0],s,0);
export const middleOf=(s,r=0)=>at(laneAt(s,r),s,0);
// the lane he is deepest in, or nearest to. ins: metres inside its edge, below 0 beside it. where two lie over one another the middle one counts
export const lane=(s,u)=>{let b=null,m=-1e9;for(const l of LANES){if(!on(l,s))continue;const c=at(l,s,0),w=at(l,s,1),ins=w-abs(u-c);if(ins>m&&!(b&&m>0)){m=ins;b=l}}const c=at(b,s,0);return{id:b.id,r:b.r,c,w:at(b,s,1),h:at(b,s,2),tan:at(b,s,3),bend:at(b,s,4),ins:m,l:b}};
export const insideOf=(s,u)=>{let m=-1e9;for(const l of LANES)if(on(l,s))m=max(m,at(l,s,1)-abs(u-at(l,s,0)));return m};
