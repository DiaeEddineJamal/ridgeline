// The shape of the mountain within 200 m of the line, without its roughness: what lies between the lanes, and the lanes laid into it. Metres over the line of the course (less the depth of a valley, drop). The bake adds rock, waves and drifts to it (build/peak/mount.mjs), and the grey course is ridden on it as it is
import {LANES,on,at,mid,insideOf} from './peak-ways.js';
import {half,across,LEVEL,P_,FLIGHTS,GATE,FINISH} from './peak-mount.js';
const {abs,min,max,sign,floor,round,sin,exp,PI}=Math,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const {ridge:R,gully:U,icefall:I,glacier:G,forest:F,village:V,cornices:E,gorge:O,shelf:S,meadow:M}=P_,[f1,f2,f3]=FLIGHTS;
// ---------- how the land lies beside the middle lane, metres over it, at so many metres beyond its edge: [metre, left, right]. farther out: build/peak/mount.mjs
export const NEAR=[0,8,20,45,90,180];
const SIDES=[
 [0,            [0,2,6,14,20,30],     [0,-1,-3,-8,-20,-70]],
 [R-20,         [0,1,3,7,8,0],        [0,-1,-3,-8,-18,-80]],
 [R+90,         [0,0,-2,-5,-9,-60],   [0,0,1,2,3,-60]],
 [R+330,        [0,-1,-4,-9,-9,-40],  [0,1,3,6,10,-40]],
 [U-60,         [0,2,8,16,4,-10],     [0,2,8,18,18,-30]],
 [U+70,         [0,9,24,40,12,44],    [0,8,22,44,28,-20]],
 [f1.lip-160,   [0,10,26,42,16,60],   [0,9,24,48,34,-10]],
 [f1.lip-40,    [0,5,14,26,16,50],    [0,4,14,34,34,0]],
 [f1.lip+30,    [0,2,6,14,22,80],     [0,2,5,9,8,-40]],
 [(f1.lip+f1.land)/2,[0,2,7,13,20,86],[0,2,6,11,9,-50]],
 [f1.land+30,   [0,2,5,12,18,80],     [0,2,4,7,8,-10]],
 [I+240,        [0,2,6,14,17,66],     [0,2,5,10,15,-6]],
 [G+60,         [0,1,3,9,14,60],      [0,0,-1,-2,-5,-40]],
 [G+430,        [0,1,2,5,8,40],       [0,0,1,3,6,-20]],
 [F+100,        [0,1,2,2,-4,40],      [0,1,5,10,12,40]],
 [V+40,         [0,2,4,6,-14,24],     [0,2,6,16,28,60]],
 [E-60,         [0,1,3,4,-16,20],     [0,1,4,18,38,66]],
 [E+60,         [0,-2,-6,-16,-16,24], [0,-2,-4,8,42,66]],
 [E+430,        [0,-1,-4,-8,-6,30],   [0,-1,-1,14,42,64]],
 [O+60,         [0,18,32,30,6,50],    [0,18,36,50,45,74]],
 [f2.lip-150,   [0,20,36,34,9,54],    [0,18,38,52,44,72]],
 [f2.lip-40,    [0,6,18,24,14,46],    [0,6,20,38,37,56]],
 [f2.lip+30,    [0,2,6,12,18,80],     [0,2,5,10,10,-20]],
 [(f2.lip+f2.land)/2,[0,2,6,12,19,84],[0,2,6,12,11,-30]],
 [f2.land+40,   [0,1,4,10,18,70],     [0,1,3,6,8,-10]],
 [f3.lip+20,    [0,2,6,12,18,70],     [0,1,4,8,8,-20]],
 [M+20,         [0,1,3,8,12,60],      [0,1,2,3,3,-8]],
 [M+330,        [0,1,2,4,4,40],       [0,.5,1,0,-2,1]],
 [FINISH-130,   [0,.6,1.4,3,3,34],    [0,.4,.6,.4,0,1]],
 [FINISH+40,    [0,.2,.6,1.2,2,24],   [0,.1,.2,.3,.3,.3]],
 [FINISH+260,   [0,0,.2,.6,2,16],     [0,0,0,0,0,0]]];
export const nearRows=SIDES;
const kn=(l,t)=>{let i=1;while(i<NEAR.length-1&&NEAR[i]<t)i++;const a=NEAR[i-1],b=NEAR[i];return l[i-1]+(l[i]-l[i-1])*(t-a)/(b-a)},soft=(l,t)=>{const e=min(7,t*.3);return .25*kn(l,t-e)+.5*kn(l,t)+.25*kn(l,t+e)};
export const beside=(s,o,t)=>{let i=1;while(i<SIDES.length-1&&SIDES[i][0]<s)i++;const a=SIDES[i-1],b=SIDES[i],k=o>0?2:1;return mix(soft(a[k],t),soft(b[k],t),sst(a[0],b[0],s))};
// ---------- the calm line: the course without its lips, which belong to the middle lane alone. metres it lies over the line
const EASE=(()=>{const n=LEVEL.length,d=40,w=[];let q=0;for(let i=-60;i<=60;i++){const v=exp(-(((i*2/2)/d)**2)/2);w.push(v);q+=v}const m=floor(n/2),o=new Float32Array(m+1);for(let i=0;i<=m;i++){let a=0;for(let j=-60;j<=60;j++){const k=min(n-1,max(0,i*2+j*2)),x=i*2+j*2;a+=w[j+60]*(LEVEL[k]+(x<0?-x*.07:x>n-1?-(x-n+1)*.004:0))}o[i]=a/q-LEVEL[min(n-1,i*2)]}return o})();
const calm_=s=>{const x=min(EASE.length-1.001,max(0,s)),i=floor(x),f=x-i;return EASE[i]*(1-f)+EASE[i+1]*f};
export const calm=s=>{let k=sst(GATE+10,GATE+70,s)*(1-sst(FINISH-90,FINISH-20,s));for(const f of FLIGHTS)k*=1-sst(f.lip-60,f.lip-10,s)*(1-sst(f.land+20,f.land+90,s));return k?k*calm_(s):0};
// ---------- edges and pillows on the ways at the sides, by nature: [lane, metre, how high]. the snow swells before one, falls away down a short face, and comes back over forty metres
export const DROPS=[['bowl',560,2.4],['bowl',905,3.2],['bowl',1105,3.0],['crest',545,2.2],['crest',870,3.4],['crest',1052,2.6],['crest',1228,3.6],['woods',3300,2.4],['woods',3470,3.0],['woods',3650,2.6],['woods',3835,3.4],['woods',4030,2.6],['woods',4215,3.2],['woods',4395,2.4],['woods',4640,2.6],['woods',4940,2.6],['woods',5150,3.4],['high',3270,2.4],['high',3480,3.2],['high',3715,3.6],['high',3950,3.2],['high',4185,3.8],['high',4415,3.4],['high',4655,3.0],['high',4880,3.0],['high',5035,2.6],['high',5185,3.6],['hut',6934,2.4],['hut',7030,2.4],['shore',6934,2.6],['shore',7030,2.2]];
const fall=(x,h)=>{const L=3+h*1.5;return x<=-30||x>=L+58?0:x<0?.42*h*sst(-30,-2,x):x<L?mix(.42*h,-.58*h,sst(0,L,x)):-.58*h*(1-sst(L+2,L+58,x))};
const own=Object.fromEntries(LANES.map(l=>[l.id,DROPS.filter(q=>q[0]===l.id)])),bumps=(l,s)=>{let h=0;for(const[,a,k]of own[l.id])if(abs(s-a)<75)h+=fall(s-a,k);if(l.id==='bowl')h+=.8*sin(s/12.5)*sst(420,500,s)*(1-sst(1340,1390,s));return h};
// how high a lane runs over the line, all told
export const laneHigh=(l,s)=>at(l,s,2)+calm(s)+bumps(l,s);
// ---------- places where a ridge between two lanes is low, so that one can drop through it: [metre, side, half its width]
export const NOTCHES=[[640,-1,30],[960,-1,22],[1180,-1,20],[640,1,30],[1000,1,20],[1220,1,18],[3960,1,24],[4310,1,24],[3960,-1,30],[4830,1,44],[5010,-1,16],[5200,-1,16],[5130,1,14]];
const notch=(s,o)=>{let k=0;for(const[a,q,w]of NOTCHES)if(q===o)k=max(k,1-sst(w*.45,w*1.25,abs(s-a)));return k};
// ---------- the floor of a valley: long rolls and three small lips across the lane, 24 m to each side
const floor_=(s,a)=>{for(const f of FLIGHTS)if(s>f.lip+60&&s<f.land-20){const x=(s-f.lip)/(f.land-f.lip),L=f.land-f.lip,k=sst(f.lip+60,f.lip+110,s)*(1-sst(f.land-70,f.land-20,s));let h=.55*sin((s-f.lip)/55*2*PI);for(const[p,q]of[[.35,2.0],[.55,2.4],[.75,1.8]])h+=fall(s-f.lip-p*L,q*(L>500?1:.8));return h*k*(1-sst(26,60,a))}return 0};
const SOFT={bowl:30,crest:15,woods:18,high:14,hut:16,shore:24};
// ---------- all of it. m: how much of a place belongs to a lane, 0 to 1 (into[0])
export const shape=(s,u,into)=>{const c=mid(s),x=u-c,o=x<0?-1:1,a=abs(x),H=half(s),t=a-H,road=sst(GATE-10,GATE+20,s);let z=across(s,o*min(a,H))[0],m=t<=0?1:1-sst(0,14,t);const wm=m,E=calm(s);
  if(t>0){let y=beside(s,o,t);const n=notch(s,o);if(n>0){const L=LANES.find(l=>l.r===o&&on(l,s));if(L){const d=abs(at(L,s,0)-c),k=min(1,max(0,a-H)/max(8,d-H-at(L,s,1))),chord=at(L,s,2)*sst(0,1,k);if(k<1)y=mix(y,min(y,chord+1.5),n)}}
    let q=z+y+E*(1-wm);for(const l of LANES){if(!l.r||l.r!==o||!on(l,s))continue;const d=abs(u-at(l,s,0))-at(l,s,1),e=SOFT[l.id];if(d>=e)continue;const w=(1-sst(0,e,max(0,d)))*(1-sst(0,-1,0)*0),h=laneHigh(l,s),inn=l.from+1>s?0:1;q=mix(q,h*(1-wm)+z*wm,w*inn);m=max(m,1-sst(0,12,max(0,d)))}z=q}
  z+=floor_(s,a);if(into)into[0]=m;return z*1};
