// Who rides: the player's own name, the two they can race against, and Aicha's body.
// Both rivals are the same rider's file: one mesh, one skeleton, the same clips, the same live shirt. Aicha is that body reshaped at rest, once, while the page loads: reshape() moves every point,
// joint() the shoulders, arms and hands that go with it. Everything that moves him afterwards moves her the same way.
const KEY='low-sun-riders',{min,max,abs,exp,hypot}=Math,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const kept=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}})(),keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(kept))}catch(e){}};
// size: how much wider and taller than the file's rider they are drawn. he is 1.72 m without shoes and helmet, Aicha 1.55
export const RIVALS={nico:{name:'Nico',size:[1.06,1.06,1.03],about:'Broad and low on the board.'},aicha:{name:'Aicha',size:[.90,.90,.90],about:'Small and light on her feet, arms wide in the bends.'}};
// everybody the player can be
export const RIDERS={me:{name:'My rider',size:[1,1,1],about:'Your own rider, with the print on the shirt.'},...RIVALS};
export const LONGEST=14;
const clean=s=>String(s||'').replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trimStart().slice(0,LONGEST);
export const riders={
  // me: whom the player rides as. rival: whom they race, never the same one
  get me(){return RIDERS[kept.me]?kept.me:'me'},set me(k){kept.me=RIDERS[k]?k:'me';keep()},
  get rivals(){return Object.keys(RIVALS).filter(k=>k!==this.me)},
  get rival(){const l=this.rivals;return l.includes(kept.rival)?kept.rival:l[0]},set rival(k){kept.rival=RIVALS[k]?k:'nico';keep()},
  get them(){return RIVALS[this.rival].name},
  // nobody has said a name yet: the game asks once, before the first ride
  get asked(){return typeof kept.name==='string'},get name(){return(kept.name||'').trim()||this.plain},get plain(){return this.me==='me'?'You':RIDERS[this.me].name},get typed(){return kept.name||''},set name(s){kept.name=clean(s).trimEnd();keep()},clean};
// ---------- Aicha's body. metres at rest, z up, she faces -y
const table=(...q)=>z=>{let i=0;while(i<q.length-2&&z>q[i+1][0])i++;return mix(q[i][1],q[i+1][1],sst(q[i][0],q[i+1][0],z))};
const S=[.198,-.0177,1.387],E=[.38314,-.01585,1.17461],W=[.5124,-.2001,1.0511],IN=.027,HAND=.89;   // shoulder, elbow, wrist of the left arm, how much closer the shoulders stand, how large the hands are
const WIDE=table([.76,1.07],[.86,1.145],[.93,1.12],[1.01,.955],[1.10,.80],[1.17,.785],[1.26,.83],[1.34,.86],[1.40,.87],[1.45,.86],[1.51,.84]),DEEP=table([.78,1.05],[.88,1.11],[1.0,.99],[1.12,.84],[1.22,.87],[1.36,.87],[1.44,.86],[1.51,.84]),
  // the shirt is cut closer than his, most at the waist
  WIDE0=table([.84,1.10],[.92,1.075],[1.01,.875],[1.09,.715],[1.16,.705],[1.24,.79],[1.33,.855],[1.40,.87],[1.45,.86],[1.51,.84]),DEEP0=table([.84,1.09],[.93,1.03],[1.03,.87],[1.11,.755],[1.18,.775],[1.27,.86],[1.36,.87],[1.44,.86],[1.51,.84]),
  LEG=table([.07,.93],[.13,.88],[.20,.80],[.32,.80],[.46,.83],[.56,.93],[.68,1.09],[.80,1.11]),ARM=table([0,.85],[.10,.77],[.24,.77],[.284,.81],[.36,.78],[.50,.80],[.545,.86]);   // LEG by height, ARM by the way from the shoulder
const near=(p,a,b)=>{const d=b.map((x,i)=>x-a[i]),t=min(1,max(0,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2])/(d[0]**2+d[1]**2+d[2]**2))),c=a.map((x,i)=>x+d[i]*t);return{t,c,d:hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])}};
const leg=z=>z<.511?[mix(.198,.149,(z-.072)/.439),mix(-.014,-.027,(z-.072)/.439)]:[mix(.149,.109,(z-.511)/.418),mix(-.027,-.025,(z-.511)/.418)];
const hand=p=>W.map((w,i)=>w+(p[i]-w)*HAND);
// one point of the body, part: which part it belongs to (pid in the rider's file). the board stays as long and as wide as his although she is drawn smaller; the wheels stay as they are here, main.js moves them out to its trucks
export const BOARD=1/RIVALS.aicha.size[0];
export function reshape(x,y,z,part){if(part===8)return[x,y,z];if(part>=6&&part<=9)return[x*BOARD,y*BOARD,z];const o=x<0?-1:1;let p=[abs(x),y,z];
  if(part===2||part===14)return[o*(.203+(p[0]-.203)*.92),-.045+(y+.045)*.93,z];
  if(part===4)return[x*.955,-.02+(y+.02)*.955,1.588+(z-1.588)*.965];
  if(part===3||part===10){if(hypot(p[0]-W[0],y-W[1],z-W[2])>.02&&(p[1]-W[1])*(W[1]-E[1])+(p[0]-W[0])*(W[0]-E[0])+(z-W[2])*(W[2]-E[2])>0){p=hand(p);return[o*(p[0]-IN),p[1],p[2]]}}
  const al=(p[0]-S[0])*.6575-(z-S[2])*.7533,away=hypot(p[0]-S[0],y-S[1],z-S[2]),off=Math.sqrt(max(0,away*away-al*al)),arm=(part===0||part===5||part===3||part===10)&&p[0]>.15&&z>1.0?part===0?sst(-.03,.07,al)*(1-sst(.088,.098,off)*sst(.05,.09,al)):p[0]>.17?1:0:0;
  // trunk: shoulders, chest, waist, hips
  let q=part===0?[p[0]*WIDE0(z),-.025+(y+.025)*DEEP0(z),z]:[p[0]*WIDE(z),-.025+(y+.025)*DEEP(z),z];
  if(part<=1||part===5||part>10){/* bust and seat. the shirt spans from one side to the other, it does not follow the body in between */const w=part===0&&p[0]<.077?.100:.058;q[1]-=.061*exp(-(((p[0]-.077)/w)**2)-((z-1.256)/(z>1.256?.066:.052))**2)*(1-sst(-.100,-.045,y));q[1]+=.043*exp(-(((p[0]-.078)/.080)**2)-((z-.872)/.078)**2)*sst(.02,.085,y)}
  if(part===1){const w=1-sst(.74,.85,z);if(w>0){const c=leg(z),k=LEG(z);q=[mix(q[0],c[0]+(p[0]-c[0])*k,w),mix(q[1],c[1]+(y-c[1])*k,w),z]}}
  // under the sleeve the arm is thinner still, or it would come through the cloth
  if(arm>0){const a=near(p,S,E),b=near(p,E,W),c=a.d<b.d?a:b,k=ARM(a.d<b.d?a.t*.284:.284+b.t*.261)*(part===5?1-.24*(1-sst(.200,.235,al)):1),r=p.map((v,i)=>c.c[i]+(v-c.c[i])*k);r[0]-=IN;q=q.map((v,i)=>mix(v,r[i],arm))}
  return[q[0]*o,q[1],q[2]]}
// where one of the skeleton's joints goes
export function joint(name,J){if(!/^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/.test(name))return J;const o=J[0]<0?-1:1;let p=[abs(J[0]),J[1],J[2]];if(/^(index|middle|ring|pinky|thumb)/.test(name))p=hand(p);return[o*(p[0]-IN),p[1],p[2]]}
// one of the rounded bars her shirt lies on in a fall (Cage.shapes in cloth.js): the same bar on her body
export const bar=q=>{const out=(x)=>x<0?-1:1,arm=p=>abs(p[0])>.15&&p[2]>1,thin=[0,1].map(e=>{const p=q.p[e*2];return q.own===1?DEEP(p[2]):q.side?arm(p)?.75:p[2]<1?LEG(p[2]):.86:.86}),r=q.r.map((x,e)=>x*thin[e]);
  return{...q,r,p:q.p.map((p,k)=>{const e=k>>1;if(q.own===1)return[out(p[0])*max(0,(abs(p[0])+q.r[e])*WIDE(p[2])-r[e]),-.02+(p[1]+.02)*DEEP(p[2]),p[2]];return q.side&&arm(p)?[p[0]-out(p[0])*IN,p[1],p[2]]:p})}};
