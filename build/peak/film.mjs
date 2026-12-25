// after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: src/engine/film.ts develop() for WORLD
const {min,max,pow,sqrt}=Math,cl=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},lum=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
export const W={white:8,contrast:2.63,shoulder:.967,grey:.168,toe:.344,foot:.12,chroma:.81,pale:.74,warmth:1.03,dense:.68,amber:.16,saturation:1.02,shade:1.03,rose:[.06,.2],black:[.043,.045,.049]};
const PR=.08;export const knee=({white:w,contrast:a,shoulder,grey:g})=>{const d=a*shoulder,sp=(w**d-g**d)*PR;return[(w**a*PR-g**a)/sp,(w**d*g**a-w**a*g**d*PR)/sp]};
const oetf=x=>x<.0031308?x*12.92:1.055*x**(1/2.4)-.055;
export function develop(l,cold=1,S=W){const[bend,base]=knee(S);let x=l.map(v=>cl(v,1e-5,S.white));{const g=lum(x),warm=(x[0]-x[2])/max(...x,1e-5),st=warm-sst(.25,.7,lum(x))*.25,r=mix(S.chroma,mix(mix(S.pale,S.warmth,sst(.35,.6,st)),S.dense,sst(.45,.95,st)),sst(-.02,.12,warm));x=x.map(v=>(v/g)**r*g)}
  const warm=max(x[0]-x[2],1e-5),lean=(x[1]-x[2])/warm;x=[x[0],x[1]-warm*max(lean-.43,0)*S.amber*sst(1.5,1,lean),x[2]];
  let d=x.map(v=>v**S.contrast/(v**(S.contrast*S.shoulder)*bend+base)+v*S.toe/((v/S.foot)**2+1));const lo=min(...x),hi=max(...x),sp=max(hi-lo,1e-5),dl=min(...d),dh=max(...d),k=cl((x[0]-x[2])/hi*3,0,1);d=d.map((v,i)=>mix(v,mix(dl,dh,(x[i]-lo)/sp),k));
  const y=lum(d),s=mix(S.shade,S.saturation,sst(0,.16,y));let c=d.map(v=>oetf(cl(mix(y,v,s),0,1)));
  // slate
  {const chill=max(c[2]-c[0],0),ln=(c[1]-c[0])/max(chill,1e-3),sn=sst(.25,.45,ln),kept=chill*mix(1,.69,sn*cold)/(chill*cold*mix(1.75,2,sn)+1),gr=kept*mix(.55,cl(ln,.34,1),.55),rd=lum(c)-gr*.7152-kept*.0722,k=sst(0,.03,chill)*sst(1.15,.9,ln)*sst(0,.1,cold);c=[mix(c[0],rd,k),mix(c[1],rd+gr,k),mix(c[2],rd+kept,k)]}
  {const ch=max(...c)-min(...c),sh=max(mix(c[2],c[0],.45)-c[1],0);c[1]+=sh*sst(S.rose[1],S.rose[0],ch)*.85}
  c=c.map((v,i)=>sqrt(v*v+S.black[i]**2*(1-v)));const vi=max(c[2]-mix(c[1],c[0],.12),0)*sst(-.06,.05,c[0]-c[2]);c[2]-=vi;const q=sst(.62,.88,c[1]);return[c[0],c[1]*mix(1,.998,q),c[2]*mix(1,.995,q)]}
