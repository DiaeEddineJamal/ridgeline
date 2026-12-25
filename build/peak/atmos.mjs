// after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: pipeline/sky/bake.py in plain JavaScript, one sun height at a time
const {exp,sqrt,max,min,abs,sin,cos,PI,floor,acos,asin}=Math;
const RG=6360,RT=6460,RAY=[5.802e-3,13.558e-3,33.1e-3],MS=3.6e-3,MA=.4e-3,G=.78,OZ=[.650e-3,1.881e-3,.085e-3],ALB=.62;
export function atmosphere({eye=2,turbid=1}={}){
  const mS=MS*turbid,mA=MA*turbid,den=h=>{h=max(h,0);return[exp(-h/8),exp(-h/1.25),max(0,1-abs(h-25)/15)]},ext=(d,c)=>d[0]*RAY[c]+d[1]*(mS+mA)+d[2]*OZ[c];
  const top=(r,mu)=>-r*mu+sqrt(max(0,r*r*(mu*mu-1)+RT*RT)),hit=(r,mu)=>mu<0&&r*r*(mu*mu-1)+RG*RG>=0,gd=(r,mu)=>-r*mu-sqrt(max(0,r*r*(mu*mu-1)+RG*RG));
  const TR=48,TM=384,T=new Float64Array(TR*TM*3);for(let i=0;i<TR;i++)for(let j=0;j<TM;j++){const r=RG+.001+(i/(TR-1))**2*(RT-RG-.01),mu=-.35+1.35*j/(TM-1),d=top(r,mu),t=[0,0,0];for(let k=0;k<80;k++){const s=d*(k+.5)/80,h=sqrt(max(0,r*r+s*s+2*r*mu*s))-RG,q=den(h);for(let c=0;c<3;c++)t[c]+=ext(q,c)*d/80}const hz=-sqrt(max(0,1-(RG/r)**2)),lit=min(1,max(0,(mu-hz)/.0093+.5));for(let c=0;c<3;c++)T[(i*TM+j)*3+c]=exp(-t[c])*lit}
  const sunT=(r,mu,o)=>{const u=min(TR-1.001,sqrt(max(0,r-RG)/(RT-RG))*(TR-1)),v=min(TM-1.001,max(0,(mu+.35)/1.35*(TM-1))),i=floor(u),j=floor(v),a=u-i,b=v-j;for(let c=0;c<3;c++)o[c]=(T[(i*TM+j)*3+c]*(1-a)+T[((i+1)*TM+j)*3+c]*a)*(1-b)+(T[(i*TM+j+1)*3+c]*(1-a)+T[((i+1)*TM+j+1)*3+c]*a)*b;return o};
  const MR=20,MM=40,N=128,P=new Float64Array(MR*MM*3),D=[];for(let k=0;k<N;k++){const z=1-2*(k+.5)/N,a=PI*(1+5**.5)*(k+.5),s=sqrt(1-z*z);D.push([s*cos(a),z,s*sin(a)])}
  const o=[0,0,0];for(let i=0;i<MR;i++)for(let j=0;j<MM;j++){const r=RG+.01+(i/(MR-1))**2*60,ms=-.35+1.35*j/(MM-1),sx=sqrt(max(0,1-ms*ms)),L=[0,0,0],F=[0,0,0];
    for(const v of D){const mu=v[1],g=hit(r,mu),d=g?gd(r,mu):top(r,mu),tr=[1,1,1],n=32;for(let k=0;k<n;k++){const t=d*(k+.5)/n,dt=d/n,rr=sqrt(r*r+t*t+2*r*mu*t),cs=(v[0]*t*sx+(v[1]*t+r)*ms)/rr,q=den(rr-RG);sunT(rr,cs,o);for(let c=0;c<3;c++){const sc=q[0]*RAY[c]+q[1]*mS,e=ext(q,c),sg=(1-exp(-e*dt))/e;L[c]+=tr[c]*sc*o[c]*sg/(4*PI);F[c]+=tr[c]*sc*sg;tr[c]*=exp(-e*dt)}}
      if(g){const cs=(v[0]*d*sx+(v[1]*d+r)*ms)/RG;sunT(RG+.01,cs,o);for(let c=0;c<3;c++)L[c]+=tr[c]*o[c]*max(0,cs)*ALB/PI}}
    for(let c=0;c<3;c++)P[(i*MM+j)*3+c]=L[c]/N/(1-F[c]/N)}
  const psi=(r,mu,o)=>{const u=min(MR-1.001,sqrt(max(0,r-RG-.01)/60)*(MR-1)),v=min(MM-1.001,max(0,(mu+.35)/1.35*(MM-1))),i=floor(u),j=floor(v),a=u-i,b=v-j;for(let c=0;c<3;c++)o[c]=(P[(i*MM+j)*3+c]*(1-a)+P[((i+1)*MM+j)*3+c]*a)*(1-b)+(P[(i*MM+j+1)*3+c]*(1-a)+P[((i+1)*MM+j+1)*3+c]*a)*b;return o};
  // radiance of the sky for a sun of strength 1.  mu: height of the look, ms: height of the sun, nu: cosine between the two
  const q1=[0,0,0],q2=[0,0,0];const sky=(mu,ms,nu,steps=72)=>{const r0=RG+eye,g=hit(r0,mu),d=g?gd(r0,mu):top(r0,mu),pr=3/(16*PI)*(1+nu*nu),pm=3/(8*PI)*(1-G*G)*(1+nu*nu)/((2+G*G)*(1+G*G-2*G*nu)**1.5),L=[0,0,0],tr=[1,1,1];let pv=0;for(let i=0;i<steps;i++){const t1=d*((i+1)/steps)**2,t=(pv+t1)/2,dt=t1-pv;pv=t1;const rr=sqrt(r0*r0+t*t+2*r0*mu*t),cs=(r0*ms+t*nu)/rr,q=den(rr-RG);sunT(rr,cs,q1);psi(rr,cs,q2);for(let c=0;c<3;c++){const sr=q[0]*RAY[c],sm=q[1]*mS,e=ext(q,c),sg=(1-exp(-e*dt))/e;L[c]+=tr[c]*sg*(q1[c]*(sr*pr+sm*pm)+q2[c]*(sr+sm));tr[c]*=exp(-e*dt)}}return L};
  return{sky,sun:ms=>sunT(RG+eye,ms,[0,0,0]).slice()}}
