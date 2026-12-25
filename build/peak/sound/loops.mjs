// The loops: ski on snow at three speeds, powder, the edge, the air under the wing, its cloth and its lines. all made from numbers, no recording. node loops.mjs [name ...]
import{N18,SR,PI,dice,gauss,mix,sst,clamp,noise,wander,lognorm,biquad,stereo,add,ring,burst,norm,rms,peak,wav,mp3}from'./dsp.mjs';
const n=N18,T=n/SR,mul=(...e)=>Float64Array.from({length:n},(_,i)=>e.reduce((p,q)=>p*q[i],1));
// chance of the next event, `rate` a second on average, more where env is high
const events=(r,rate,env,f)=>{for(let t=-Math.log(1-r())/rate;t<T;t-=Math.log(1-r())/rate){const e=env?env[Math.min(n-1,t*SR|0)]:1;if(r()<e/3)for(let k=0;k<1;k++)f(t,e)}};   // env up to 3 times its mean: rate is given three times over
// GLIDE. a sole on groomed snow is thousands of crystals breaking a second (grains), the hiss they make together (bed), the ridges of the groomer passing under it (comb), bumps that lift and drop it (knock), and the hollow between deck and ski that answers (body)
const glide=(seed,{v,bed,low,grains,gf,gt,comb,combA,knock,knockA,modes,rough,chat,dull})=>{const r=dice(seed),o=stereo(n);
  const slow=wander(r,.25,2.5,1.2),fastm=wander(r,chat[0],chat[1],.5),tex=wander(r,8,70,.3);
  const eLow=lognorm(Float64Array.from({length:n},(_,i)=>.45*slow[i]+.9*fastm[i]),rough*1.15),eMid=lognorm(Float64Array.from({length:n},(_,i)=>.5*slow[i]+.6*fastm[i]+.6*tex[i]),rough),eHigh=lognorm(Float64Array.from({length:n},(_,i)=>.7*slow[(i+30011)%n]+.7*tex[(i+9001)%n]),rough*1.1);
  const B=noise(r,bed,f=>f<200?.85:f<900?.6:.38);const lo=B.map(x=>biquad(x,'lp',420,.6)),hi=B.map(x=>biquad(x,'hp',2300,.6)),md=B.map((x,c)=>x.map((q,i)=>q-lo[c][i]-hi[c][i]));add(o,lo,low,eLow);add(o,md,1,eMid);add(o,hi,1,eHigh);
  // grains: small, and now and then a big one
  const G=stereo(n);events(r,grains*3,eMid,(t,e)=>{const f=gf*Math.pow(2,gauss(r)*.75),a=Math.pow(1-r()*.995,-.42)-1;burst(G,r,t,clamp(f,350,12000),1.1+r()*1.5,gt*(.4+1.2*r())*Math.sqrt(2500/clamp(f,500,9000)),a,(r()*2-1)*.75)});{const g=1/Math.sqrt((rms(G[0])**2+rms(G[1])**2)/2);const G2=G.map(x=>biquad(biquad(x,'lp',dull,.6),'hp',300,.6));add(o,G2,.62*g)}
  // ridges: one short scrape after the other, uneven, fading in and out as he crosses them more or less slantwise
  const C=stereo(n),pres=wander(r,.2,1.1,1);for(let t=0;t<T;){const i=t*SR|0,p=clamp(.35+.8*pres[i],0,1.6),f=comb*(1+.10*slow[i])*(1+.16*gauss(r));burst(C,r,t,mix(500,1500,r()),.8,.0035,p*(.6+.8*r()),(r()-.5)*.6);t+=1/Math.max(12,f)}{const g=1/(rms(C[0])||1);add(o,C,combA*g)}
  // bumps
  const K=stereo(n);events(r,knock*3,eLow,(t,e)=>{const a=(.25+.75*r()**2)*e,p=(r()-.5)*.5;for(const[f,q,k]of modes)ring(K,t,f*(1+.02*gauss(r)),q/PI/f,a*k*(.6+.8*r()),p,r()*6.28,true,.0012);burst(K,r,t,900+1400*r(),.9,.006,a*.8,p)});{const g=1/Math.sqrt((rms(K[0])**2+rms(K[1])**2)/2||1);add(o,K,knockA*g)}
  return o};
const DECK=[[118,7,.9],[205,9,1],[338,11,.75],[560,12,.45],[910,12,.22]];
const make={
  snow_a:()=>glide(101,{v:6,rough:.34,low:1,chat:[3,22],bed:[[40,-40],[63,-27],[100,-15],[160,-9],[250,-6],[400,-3.5],[630,-1],[1000,0],[1600,-2],[2500,-6],[4000,-10],[6300,-15],[10000,-24],[14000,-34]],grains:900,gf:1900,gt:.0032,comb:46,combA:.34,knock:16,knockA:.42,modes:DECK,dull:3600}),
  snow_b:()=>glide(202,{v:15,rough:.29,low:1,chat:[6,34],bed:[[40,-36],[63,-22],[100,-12],[160,-8],[250,-6],[400,-4.5],[630,-2.5],[1000,-.5],[1600,0],[2500,-1.5],[4000,-5],[6300,-10],[10000,-17],[14000,-27]],grains:2200,gf:2600,gt:.0026,comb:88,combA:.26,knock:24,knockA:.36,modes:DECK,dull:5600}),
  snow_c:()=>glide(303,{v:27,rough:.25,low:1.05,chat:[9,48],bed:[[40,-32],[63,-18],[100,-9],[160,-6.5],[250,-6],[400,-5.5],[630,-4],[1000,-2],[1600,-.5],[2500,0],[4000,-1.5],[6300,-5.5],[10000,-12],[14000,-21]],grains:4200,gf:3400,gt:.0021,comb:140,combA:.18,knock:34,knockA:.33,modes:DECK,dull:8500}),
  // POWDER: no crackle, no hollow deck. a soft rush that comes in waves, with dull puffs in it where the nose ploughs up a drift
  powder:()=>{const r=dice(404),o=stereo(n),w1=wander(r,.4,3.2,1),w2=wander(r,2,14,.8),w3=wander(r,1,9,.8),e1=lognorm(w1.map((v,i)=>.8*v+.5*w2[i]),.36),e2=lognorm(w1.map((v,i)=>.6*v+.75*w3[i]),.41);
    const B=noise(r,[[40,-30],[63,-20],[100,-13],[160,-9],[250,-5],[400,-2],[630,0],[1000,-.5],[1600,-3],[2500,-7],[4000,-12],[6300,-18.5],[10000,-28],[14000,-40]],f=>f<250?.7:.35),hi=B.map(x=>biquad(x,'hp',1500,.6)),lo=B.map((x,c)=>x.map((q,i)=>q-hi[c][i]));add(o,lo,1,e1);add(o,hi,1,e2);
    const G=stereo(n);events(r,1100*3,e2,t=>{const f=1500*Math.pow(2,gauss(r)*.6);burst(G,r,t,clamp(f,500,5000),.9,.006+.008*r(),Math.pow(1-r()*.98,-.3)-.9,(r()*2-1)*.8,true,.002)});add(o,G.map(x=>biquad(x,'lp',2600,.6)),.35/(rms(G[0])||1));
    const P=stereo(n);events(r,3.2*3,e1,(t,e)=>burst(P,r,t,mix(90,230,r()),.8,.05+.05*r(),(.3+.7*r())*e,(r()-.5)*.8,true,.018));add(o,P,.42/(rms(P[0])||1));return o},
  // EDGE: steel set across hard snow. it bites, lets go and bites again, some thirty to sixty times a second and never evenly: a tearing hiss with a growl under it, and the thin edge sings a little
  edge:()=>{const r=dice(505),o=stereo(n),sl=wander(r,.6,5,1),tx=wander(r,14,85,.2),bite=new Float64Array(n);for(let t=0;t<T;){const i0=t*SR|0,gap=1/clamp(40*(1+.18*sl[i0])*(1+.26*gauss(r)),17,75),a=.45+.75*r()*r()+.25*r(),L=gap*SR|0;for(let i=0;i<L*1.35;i++){const u=i/L,j=(i0+i)%n;bite[j]=Math.max(bite[j]*.9995,a*(1-Math.exp(-u*14))*Math.exp(-u*1.9)*1.7)}t+=gap}
    const m=bite.reduce((p,q)=>p+q,0)/n,e=Float64Array.from({length:n},(_,i)=>(.34+.66*bite[i]/m)*Math.exp(.20*sl[i]+.16*tx[i]-.03));
    const B=noise(r,[[63,-34],[100,-24],[160,-17],[250,-10],[400,-7],[630,-5],[1000,-3],[1600,-1],[2500,0],[4000,-1],[6300,-4],[10000,-10],[14000,-18]],f=>f<400?.8:.42),hi=B.map(x=>biquad(x,'hp',5200,.6)),lo=B.map((x,c)=>x.map((q,i)=>q-hi[c][i])),e2=e.map((v,i)=>Math.pow(v,.55)*Math.exp(.18*tx[(i+4000)%n]));add(o,lo,1,e);add(o,hi,1,e2);
    const G=stereo(n);events(r,2600*3,e,(t,q)=>burst(G,r,t,clamp(3100*Math.pow(2,gauss(r)*.6),900,11000),1.8,.0016+.002*r(),Math.pow(1-r()*.99,-.45)-1,(r()*2-1)*.6));add(o,G,.75/(rms(G[0])||1));
    for(const[f,q,a]of[[1980,16,.16],[3270,20,.15],[4710,24,.11]]){const w=wander(r,.8,7,.8),x=norm(biquad(noise(r,[[100,0],[15000,0]]),'bp',f,q));add(o,x,a,e.map((v,i)=>v*v*Math.max(0,.6+.6*w[i])))}
    const L=norm(biquad(biquad(noise(r,[[40,0],[2000,0]]),'bp',150,1.3),'bp',190,1.2));add(o,L,.25,e.map(v=>v*v));return o},
  // AIR: what rushes past a helmet under a wing at twenty metres a second. eddies hammer on the ears, each on its own (lows, unlike left and right), and over it lies one steady breath
  wing:()=>{const r=dice(606),o=stereo(n),B=noise(r,[[25,-9],[40,-4],[63,-1],[100,0],[160,-1],[250,-2],[400,-3],[630,-4.5],[1000,-6.5],[1600,-9],[2500,-12],[4000,-16.5],[6300,-23],[10000,-33],[14000,-46]],f=>f<120?.30:f<500?.34:.5),sh=wander(r,.18,1.1,1.2);
    for(let c=0;c<2;c++){const lo=biquad(B[c],'lp',230,.6),md=biquad(B[c].map((v,i)=>v-lo[i]),'lp',1500,.6),hi=B[c].map((v,i)=>v-lo[i]-md[i]),a=wander(r,1.2,16,1.1),b=wander(r,.5,7,1),l=o[c];const ea=lognorm(a.map((v,i)=>.9*v+.45*sh[i]),.44),eb=lognorm(b.map((v,i)=>.7*v+.7*sh[i]),.24),ec=lognorm(b.map((v,i)=>.6*v+.8*sh[i]),.17);for(let i=0;i<n;i++)l[i]+=lo[i]*ea[i]+md[i]*eb[i]+hi[i]*ec[i]}
    // three hollows of the helmet that the air blows across, now this one, now that
    for(const[f,q,a]of[[370,2.2,.20],[610,2.6,.17],[940,3,.11]]){const w=[wander(r,.25,1.6,1),wander(r,.25,1.6,1)];for(let c=0;c<2;c++){const x=norm(biquad(noise(r,[[60,0],[6000,0]]),'bp',f*(c?1.05:.97),q));for(let i=0;i<n;i++)o[c][i]+=x[i]*a*Math.max(0,.6+.7*w[c][i])}}return o},
  // CLOTH: the back edge of the wing beats, some ten to twenty times a second, in fits, and all of the cloth rustles with it
  flap:()=>{const r=dice(707),o=stereo(n),fit=wander(r,.35,1.6,.8),fine=wander(r,6,40,.3),e=Float64Array.from({length:n},(_,i)=>clamp(.75+.34*fit[i],.25,1.7)),beat=new Float64Array(n);
    for(let t=0;t<T;){const i=t*SR|0,q=e[i],a=(.5+.7*r()*r())*q,p=clamp(gauss(r)*.45,-.9,.9),f=mix(650,1500,r());burst(o,r,t,f,.75,.010+.012*r(),1.25*a,p,true,.0012);burst(o,r,t+.0015,mix(2100,3900,r()),.9,.0035+.003*r(),.5*a,p,true,.0004);burst(o,r,t,mix(110,210,r()),1.1,.016,1.05*a,p*.6,true,.004);if(r()<.35)burst(o,r,t+.012+.015*r(),f*1.4,.8,.006,.7*a,-p);
      for(let k=0;k<SR*.05;k++)beat[(i+k)%n]=Math.max(beat[(i+k)%n],a*Math.exp(-k/SR/.018));t+=1/clamp(15*(.72+.38*q)*(1+.30*gauss(r)),5,34)}
    const g=1/Math.sqrt((rms(o[0])**2+rms(o[1])**2)/2);for(const x of o)for(let i=0;i<n;i++)x[i]*=g;
    const R=noise(r,[[160,-24],[250,-17],[400,-12],[630,-7],[1000,-2.5],[1600,0],[2500,-.5],[4000,-4],[6300,-9],[10000,-16],[14000,-25]],.35);add(o,R,.62,Float64Array.from({length:n},(_,i)=>(.38+.95*beat[i]+.45*e[i])*Math.exp(.22*fine[i])));
    const G=stereo(n);events(r,420*3,e,t=>burst(G,r,t,clamp(3400*Math.pow(2,gauss(r)*.55),1200,10500),1.6,.0012+.0015*r(),Math.pow(1-r()*.99,-.5)-1,(r()*2-1)*.8));add(o,G.map(x=>biquad(x,'lp',5200,.6)),.34/(rms(G[0])||1));return o},
  // LINES: air shed off thin cords sings near .2 v/d. at 21 m/s: 1 mm 4200 Hz, 1.5 mm 2800, 2.2 mm 1900. every cord is a little off the others, wavers with the gusts, and comes and goes; the broad webbing hums low
  line:()=>{const r=dice(808),o=stereo(n),gu=wander(r,.2,1.5,1.2);for(const d of[2.35,2.2,2.12,1.78,1.70,1.52,1.46,1.18,1.05,.92]){const f0=.2*21/(d/1000),w=wander(r,.3,3.5,1.1),p=clamp(gauss(r)*.5,-.9,.9),A=lognorm(wander(r,.35,2.4,.9),.95),lvl=Math.pow(1.5/d,-.55)*(d<1.3?.42:1);
      // a narrow band: a tone whose phase stumbles
      const j=wander(r,6,70,.1);let ph=r()*6.28;const x=new Float64Array(n);const inc=new Float64Array(n);let s=0;for(let i=0;i<n;i++){inc[i]=2*PI*f0*(1+.022*gu[i]+.009*w[i]+.006*j[i])/SR;s+=inc[i]}const fix=(Math.round(s/2/PI)*2*PI-s)/n;for(let i=0;i<n;i++){ph+=inc[i]+fix;x[i]=(Math.sin(ph)+.10*Math.sin(2*ph+1))*A[i]*(1+.35*j[(i+7000)%n])}const l=Math.cos((p+1)*PI/4),q=Math.sin((p+1)*PI/4);for(let i=0;i<n;i++){o[0][i]+=x[i]*lvl*l;o[1][i]+=x[i]*lvl*q}}
    const g=1/Math.sqrt((rms(o[0])**2+rms(o[1])**2)/2);for(const x of o)for(let i=0;i<n;i++)x[i]*=g;
    // breath round the cords, and the webbing
    add(o,noise(r,[[400,-22],[1000,-9],[1600,-3],[2500,0],[4000,-1.5],[6300,-6],[10000,-14]],.4),.42,lognorm(gu,.22));for(let c=0;c<2;c++){const x=norm(biquad(biquad(noise(r,[[60,0],[2000,0]]),'bp',208+9*c,7),'bp',214-6*c,5)),a=lognorm(wander(r,.4,3,1),.5);for(let i=0;i<n;i++)o[c][i]+=x[i]*a[i]*.42}return o}};
const want=process.argv.slice(2),RATE={line:112,wing:112};
for(const k of want.length?want:Object.keys(make)){const o=make[k](),g=.125/Math.sqrt((rms(o[0])**2+rms(o[1])**2)/2),top=Math.max(peak(o[0]),peak(o[1]))*g,lim=k==='flap'?.66:.80;   // the same level for all; the odd peak that is over is bent, not cut
  for(const x of o)for(let i=0;i<n;i++){let v=x[i]*g;const a=Math.abs(v);if(a>.5)v=Math.sign(v)*(.5+(lim-.5)*Math.tanh((a-.5)/(lim-.5)));x[i]=v}
  wav('wav/'+k+'.wav',o);mp3('wav/'+k+'.wav','out/'+k+'.mp3',RATE[k]||112);console.log(k,'top before',top.toFixed(2))}
