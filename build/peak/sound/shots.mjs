// The single sounds: landings, the lip, and the wing from the small chute to the last fold. made from numbers, no recording. every file begins at once and ends in silence. node shots.mjs [name ...]
import{SR,PI,dice,gauss,mix,sst,clamp,noise,stereo,ring,burst,norm,rms,peak,biquad,wav,mp3}from'./dsp.mjs';
const even=f=>Math.min(4.5,Math.sqrt(1200/f));
const make_=(sec,seed)=>{const o=stereo(Math.ceil(sec*SR)),r=dice(seed);return{o,r,sec,
  tone:(at,f,tau,a,p=0,rise=.0008)=>ring(o,at,f,tau,a,p,0,false,rise),puff:(at,f,q,tau,a,p=0,rise=.001,hold=0)=>burst(o,r,at,f,q,tau,a*even(f),p,false,rise,hold),
  // a tone that sinks, as anything heavy does that gives way
  drop:(at,f0,f1,fall,tau,a,rise=.003)=>{let ph=0,z=0,y=0;a*=.62;tau*=.6;for(let i=0;i<tau*7*SR;i++){const j=Math.round(at*SR)+i;if(j>=o[0].length)break;const t=i/SR,f=f1+(f0-f1)*Math.exp(-t/fall);z+=.012*((r()*2-1)-z*.5);y+=.004*(z-y);ph+=2*PI*f*(1+9*y)/SR;const v=a*(.7*Math.sin(ph)+4.5*z)*Math.exp(-t/tau)*(1-Math.exp(-t/rise));o[0][j]+=v;o[1][j]+=v}},
  // noise drawn out under a line of [second, level], through a band that slides from one place to another
  sweep:(pts,f,q,a,p=0,rate=0,depth=0)=>{const T=pts.at(-1)[0],n=T*SR|0;let x1=0,x2=0,y1=0,y2=0,ph=r()*6;const w0=r()*2-1,l=Math.cos((p+1)*PI/4)*1.414,rr=Math.sin((p+1)*PI/4)*1.414;for(let i=0;i<n;i++){const t=i/SR;let k=1;while(k<pts.length-1&&t>pts[k][0])k++;const u=(t-pts[k-1][0])/(pts[k][0]-pts[k-1][0]),e=mix(pts[k-1][1],pts[k][1],clamp(u,0,1)),fr=typeof f==='function'?f(t):f,w=2*PI*clamp(fr,30,SR*.45)/SR,al=Math.sin(w)/2/q,A=1+al,B=al/A*Math.sqrt(q)*2.2,A1=-2*Math.cos(w)/A,A2=(1-al)/A,x=r()*2-1,v=B*(x-x2)-A1*y1-A2*y2;x2=x1;x1=x;y2=y1;y1=v;ph+=2*PI*(typeof rate==='function'?rate(t):rate)/SR;const m=(1-depth*(.5+.5*Math.sin(ph)))*even(fr),j=Math.round(pts[0][0]*0)+i;if(j<o[0].length){o[0][j]+=a*e*v*m*l;o[1][j]+=a*e*v*m*rr}}},
  // grains: n of them between two moments, thick at the start (bias>1) and quieter toward the end
  grains:(t0,t1,n,f,oct,tau,a,bias=1.6,wide=.6,q=1.3)=>{for(let i=0;i<n;i++){const u=Math.pow(r(),bias);burst(o,r,mix(t0,t1,u),clamp(f*Math.pow(2,gauss(r)*oct),200,13000),q,tau*(.5+r()),a*(Math.pow(1-r()*.99,-.4)-.75)*(1-.75*u)*(u>.45?Math.exp(-(u-.45)*2.6):1),(r()*2-1)*wide,false,.0004)}}}};
// SNOW GIVES WAY. a dull push downwards, the crust breaking in one long crunch, then what was thrown up coming down again. hard: 0 soft powder, 1 packed. k: how heavy
const land=(seed,hard,k)=>{const s=make_(mix(.95,1.05,hard),seed),{r}=s,q=1+.12*gauss(r);
  s.drop(.001,mix(92,128,hard)*q,mix(46,52,hard),.05,mix(.075,.060,hard),mix(.62,.95,hard)*k,.004);s.puff(.0005,mix(150,210,hard)*q,.6,mix(.050,.036,hard),.55*k,0,.003);s.puff(.004,mix(330,480,hard)*q,.6,mix(.040,.026,hard),.42*k,0,.004);s.puff(.001,mix(84,98,hard)*q,.75,mix(.040,.036,hard),mix(.9,2.3,hard)*k,0,.004);
  s.sweep([[0,0],[.008,1],[.055,.72],[.16,.26],[.34,.05],[.42,0]],t=>mix(mix(620,1300,hard),mix(330,650,hard),sst(0,.2,t))*q,.55,mix(.50,.60,hard));
  s.grains(.002,mix(.20,.15,hard),mix(110,140,hard)|0,mix(950,1900,hard)*q,.7,.0040,mix(.26,.42,hard),1.5);
  if(hard>.4){for(const[f,tau,a]of[[176,.026,.55],[342,.018,.45],[590,.011,.32],[1180,.006,.18]])s.tone(.0004,f*q,tau,a*k);const t2=.040+.022*r();for(const[f,tau,a]of[[205,.022,.36],[402,.014,.30],[760,.008,.18]])s.tone(t2,f*q,tau,a*k,.2);s.puff(t2,900,.8,.014,.35*k,.2);s.grains(t2,t2+.10,70,2500,.8,.0028,.36,1.5)}
  // it hisses down again
  s.sweep([[0,0],[.05,.02],[.13,.17],[.30,.12],[.60,.035],[.86,0]],t=>mix(1500,mix(2200,3000,hard),sst(.05,.6,t)),.6,mix(.40,.42,hard));s.grains(.10,.82,mix(70,120,hard)|0,mix(1700,2900,hard),.6,.0024,.09,1.3,.9);return s};
// OFF THE LIP. the tail is loaded, scrapes up to the edge and is let go: a hollow clap of the deck, then nothing under him but a puff of snow
const lip=(seed,q)=>{const s=make_(.42,seed),t=.055;s.sweep([[0,0],[.012,.35],[t-.004,1],[t+.004,.25],[t+.03,0]],u=>1500+1700*u/t,.8,.62,0,()=>62,.5);for(const[f,tau,a]of[[196,.017,.62],[388,.013,.72],[655,.009,.50],[1090,.005,.30]])s.tone(t,f*q,tau,a);s.puff(t,1700,.7,.0045,1.0,0,.0003);s.puff(t,310*q,.7,.018,.45,0,.001);s.drop(t,120*q,70,.03,.035,.35);s.sweep([[0,0],[t,0],[t+.03,.35],[t+.12,.14],[t+.30,0]],1500,.5,.34);s.grains(t,t+.24,46,2400,.7,.0025,.20,1.3,.8);return s};
// THE SMALL CHUTE. thrown out, it flutters once and snaps full: a little sheet cracking on a cord
const chute=(seed,q)=>{const s=make_(.40,seed),t=.085;s.sweep([[0,0],[.02,.25],[t,.75],[t+.02,.1],[t+.05,0]],u=>700+2600*u/t,.7,.45,-.15,()=>44,.8);s.puff(t,1900*q,.6,.0070,1.8,0,.0003);s.puff(t+.0008,900*q,.7,.012,1.1,0,.0006);s.puff(t,330*q,.9,.016,.75,0,.001);s.grains(t,t+.10,40,3300*q,.6,.0018,.26,1.6);s.puff(t+.034,1500*q,.7,.007,.55,.25,.0005);s.puff(t+.071,1250*q,.7,.006,.30,-.25,.0005);s.sweep([[0,0],[t+.01,0],[t+.03,.30],[t+.16,.08],[t+.30,0]],2600,.6,.30,.1,()=>31,.6);return s};
// THE LINES RUN OUT of their loops one after the other, quicker and quicker, and all come tight at once: cord on webbing, and his weight in the straps
const taut=(seed,q)=>{const s=make_(.72,seed),{r}=s;let t=.004,g=.034;const n=11;for(let i=0;i<n;i++){const k=.35+.5*i/n;s.puff(t,(2600+900*r())*q,1.6,.0026,.75*k,(i%2?1:-1)*.45,.0003);s.puff(t+.001,(820+300*r())*q,1.3,.006,.55*k,(i%2?1:-1)*.4,.0006);t+=g*(.85+.3*r());g*=.885}
  s.sweep([[0,0],[.03,.18],[t,.85],[t+.012,0]],u=>1700+2300*u/t,1.1,.34,0,()=>95,.4);
  for(const[f,tau,a]of[[143,.026,.62],[214,.022,.55],[437,.017,.36],[886,.010,.24],[1710,.006,.16]])s.tone(t,f*q,tau,a);s.drop(t,96,58,.05,.075,.85);s.puff(t,1300*q,.7,.010,1.0,0,.0005);s.puff(t,240*q,.6,.034,.75,0,.0015);s.puff(t+.0006,3400,.7,.004,.7,0,.0003);
  // webbing creaks as it takes the load
  for(let i=0,u=t+.05;i<9;i++){s.puff(u,(520+60*i)*q,5,.007,.30*(1-i/11),(r()-.5)*.6,.001);u+=.012+.010*r()}s.sweep([[0,0],[t+.01,0],[t+.05,.30],[t+.18,.08],[t+.34,0]],900,.6,.36);return s};
// THE WING OPENS. a long bundle in the wind, beating faster and faster while the air gets into the middle; the cells bang full from the middle outward; one great crack as the cloth comes hard all over; then it breathes twice and is still. CRACK: when that is, seconds from the start of the file
export const CRACK=.80;
const open=(seed,q)=>{const s=make_(1.95,seed),{r}=s;
  s.sweep([[0,0],[.06,.22],[.40,.55],[CRACK-.05,1],[CRACK+.02,.6],[CRACK+.35,.20],[1.6,.05],[1.85,0]],u=>u<CRACK?mix(420,1150,sst(0,CRACK,u))*q:mix(1150,520,sst(CRACK,CRACK+.5,u))*q,.55,.34);
  for(let t=.03,g=.085;t<CRACK-.03;){const u=t/CRACK,p=(r()*2-1)*.7,a=(.26+.42*u)*(.7+.6*r());s.puff(t,mix(520,1100,r())*q,.7,.013+.008*r(),1.0*a,p,.0015);s.puff(t+.001,mix(1900,3300,r()),.8,.005,.50*a,p,.0005);s.puff(t,mix(110,190,r()),.9,.024,.95*a,p*.5,.004);s.grains(t,t+.03,10,4300,.6,.0014,.20*a,1.2,.8);t+=g*(.75+.5*r());g=mix(.085,.036,u)}
  // the cells: from the middle outward, both sides at once
  for(let i=0;i<7;i++){const t=CRACK-.19+.19*Math.pow(i/6,.8),p=i/6*.8;for(const o of[-1,1])s.puff(t+.004*r(),mix(170,240,r())*q,.9,.020,(.42+.10*i)*.7,o*p,.003)}
  s.drop(CRACK,118*q,46,.07,.12,1.5,.003);s.puff(CRACK,190*q,.6,.055,1.5,0,.002);s.puff(CRACK,390*q,.6,.036,1.5,0,.0012);s.puff(CRACK,820*q,.6,.022,2.2,0,.0008);s.puff(CRACK+.0006,2400*q,.6,.010,2.2,0,.0003);s.puff(CRACK,5200,.7,.004,1.1,0,.0002);s.puff(CRACK+.021,1500*q,.6,.016,1.1,.5,.0006);s.puff(CRACK+.037,1250*q,.6,.016,.8,-.5,.0006);s.grains(CRACK,CRACK+.22,120,3800,.7,.0018,.42,1.7,.9);
  // it swings back over him and fills again, softly, twice
  for(const[d,a]of[[.27,.75],[.56,.42]]){s.puff(CRACK+d,130*q,.8,.060,a,0,.020);s.puff(CRACK+d,520*q,.6,.040,.55*a,0,.012);s.grains(CRACK+d,CRACK+d+.12,26,2900,.6,.0018,.18*a,1.2,.9)}return s};
// IT COMES DOWN. the wind goes out of it, the cloth beats slower and slower, folds over itself and settles on the snow
const fold=(seed,q)=>{const s=make_(2.3,seed),{r}=s;s.puff(.002,620*q,.6,.030,1.0,0,.003);s.drop(.002,105*q,55,.06,.07,.7,.006);
  for(let t=.03,g=.050;t<1.45;){const u=t/1.45,p=(r()*2-1)*.8,a=Math.pow(1-u,.8)*(.55+.7*r());s.puff(t,mix(420,1150,r())*q,.7,.016+.012*u,.95*a,p,.002+.004*u);s.puff(t+.002,mix(1700,3000,r()),.8,.006,.34*a,p,.0008);s.puff(t,mix(90,150,r()),.9,.028,.75*a,p*.5,.006);g=mix(.050,.150,Math.pow(u,1.2));t+=g*(.7+.6*r())}
  s.sweep([[0,0],[.04,.7],[.35,.62],[.9,.42],[1.5,.24],[1.9,.09],[2.2,0]],u=>mix(1500,2300,sst(0,1.6,u))*q,.5,.50,0,u=>mix(19,5,sst(0,1.4,u)),.55);s.grains(.05,1.9,300,2700,.6,.0020,.13,1.15,.9);
  s.puff(1.32,150*q,.7,.070,.60,.1,.030);s.puff(1.32,640*q,.5,.060,.42,.1,.025);s.puff(1.58,120*q,.7,.060,.30,-.2,.030);return s};
export const LIST={land_a:()=>land(11,.12,.8),land_b:()=>land(12,.05,.75),land_c:()=>land(13,.22,.9),slam_a:()=>land(21,.85,1.15),slam_b:()=>land(22,1,1.2),slam_c:()=>land(23,.75,1.1),lip_a:()=>lip(31,1),lip_b:()=>lip(32,.90),chute_a:()=>chute(41,1),chute_b:()=>chute(42,.88),taut_a:()=>taut(51,1),taut_b:()=>taut(52,.92),open_a:()=>open(61,1),open_b:()=>open(62,.90),fold_a:()=>fold(71,1),fold_b:()=>fold(72,.9)};
const WIDE=/open|fold/,want=process.argv.slice(2);if(process.argv[1].endsWith('shots.mjs'))for(const k of want.length?want:Object.keys(LIST)){const{o,sec}=LIST[k]();
  for(let c=0;c<2;c++)o[c]=biquad(biquad(o[c],'hp',34,.7,false),'lp',{l:6200,s:9500,f:6000,o:9000,c:10000}[k[0]]||11000,.55,false);
  // weight: what lies under 170 Hz of a landing is brought up by some ten decibels
  if(/^(land|slam)/.test(k))for(let c=0;c<2;c++){const w=biquad(o[c],'lp',170,.6,false);for(let i=0;i<w.length;i++)o[c][i]+=w[i]*(k[0]==='s'?2.6:1.7)}
  const top=Math.max(peak(o[0]),peak(o[1])),n=o[0].length,end=.09*SR;for(const x of o)for(let i=0;i<n;i++){let v=x[i]/top*1.5;const a=Math.abs(v);if(a>.6)v=Math.sign(v)*(.6+.25*Math.tanh((a-.6)/.25));x[i]=v*Math.min(1,(n-1-i)/end)**1.5*Math.min(1,i/8)}   // the very tips are rounded off, as a microphone does: what is under them gets louder
  const ch=WIDE.test(k)?o:[o[0].map((v,i)=>(v+o[1][i])/2)];const g=.85/Math.max(...ch.map(peak));for(const x of ch)for(let i=0;i<n;i++)x[i]*=g;wav('wav/'+k+'.wav',ch);mp3('wav/'+k+'.wav','out/'+k+'.mp3',WIDE.test(k)?112:80)}
