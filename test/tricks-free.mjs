// Off a cliff without the wing: whoever does tricks there may do them one after the other, all the way down, and the wing comes by itself only where he would not stand the landing.   node test/tricks-free.mjs
globalThis.location={search:'?run=peak&grey=1',hash:'',host:'',reload(){}};globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.localStorage={getItem:()=>null,setItem(){}};
const {ready,stub}=await import('./ground.mjs');stub();
const W=await import('../world.js'),run=(await import('../run-peak.js')).default;W.use(run);const G=await import('../game.js');G.begin(W.RUN);const{RUN}=W,{over}=await import('../glide.js');if(!await ready())throw new Error('no ground');
let bad=0;const is=(w,ok,m='')=>{if(!ok)bad++;console.log(ok?'ok  ':'BAD ',w,m)};
// from each edge. want(n, A): the trick he asks for next, or 0. he asks whenever nothing is on, as a hand does
const off=(f,want,{wait=0}={})=>{const g=new G.Ride();g.skill='medium';g.goal=75;g.manual=true;g.mate=null;g.reset(...G.START);g.reset(f.lip-60,27,0);let t0=null,n=0,opened=null,down=null,turns=[],rest=0,high=0;const ev=[];
  for(let i=0;i<120*14&&!g.crash;i++){const t=t0===null?-1:g.time-t0,A=g.air,inp=t0===null||g.wing?{...G.autopilot(g),manual:true,sure:undefined,slide:false}:{steer:0,manual:true};
    if(t0!==null&&!g.wing&&A){rest=A.turn||A.grab?0:rest+1;if(t>=wait&&(want.quick?!A.next&&!A.grab&&(!A.turn||A.turn.t>.3):!A.turn&&!A.grab&&!A.next&&rest>4)){const q=want(n,A);if(q){inp.trick=q;n++}}inp.hold=!!A.grab&&A.grab.on<.35;inp.again=want.again}
    g.step(1/120,inp);if(t0===null&&g.s>=f.lip){t0=g.time;high=over(g)}for(const e of g.events.splice(0))ev.push(e);
    if(t0!==null&&g.air)turns=g.air.done.length+(g.air.turn?1:0);if(t0!==null&&g.wing&&opened===null){opened=g.time-t0;ev.names=[...g.wing.names]}if(t0!==null&&!g.air&&!g.wing){down=g.time-t0;break}if(opened!==null&&g.time-t0>opened+3)break}
  return{lip:f.lip,high,opened,down,turns,crash:!!g.crash,names:ev.names,land:ev.find(e=>e[0]==='land')?.[1],n}};
const RING=[5,7,8,2,6,1],say=r=>`${r.lip}: ${r.high.toFixed(0)} m, ${r.turns} tricks${r.opened!==null?`, wing at ${r.opened.toFixed(1)} s`:''}${r.down!==null?`, down at ${r.down.toFixed(1)} s`:''}${r.crash?' FELL':''} ${(r.names||r.land?.names||[]).map(q=>q[0]?.length>1?q[0]:q).join(' + ')}`;
const chain=RUN.FLIGHTS.map(f=>off(f,n=>RING[n%RING.length]));for(const r of chain)console.log('    ',say(r));
const quick=RUN.FLIGHTS.map(f=>off(f,Object.assign(n=>[5,7,8,2,11][n%5],{quick:true})));for(const r of quick)console.log("    ",say(r));is("whoever asks for the next one early turns quicker, and more of them fit",quick.every(r=>!r.crash&&r.turns>=(r.high>40?4:2)),quick.map(r=>r.turns).join(", "));
const again=RUN.FLIGHTS.map(f=>off(f,Object.assign(n=>n?0:5,{again:true}))),none=RUN.FLIGHTS.map(f=>off(f,()=>0)),late=RUN.FLIGHTS.map(f=>off(f,(n,A)=>n||A.t>.6?0:7));for(const l of[again,none,late])for(const r of l)console.log('    ',say(r));
is('trick after trick from every cliff, until the wing or the snow',chain.every(r=>r.turns>=(r.high>40?3:2)),chain.map(r=>r.turns).join(', '));
is('and nobody falls for it: the wing comes in time, or he lands',[...chain,...again,...late].every(r=>!r.crash));
is('the wing waits while there is room: it does not come after the first trick',late.every((r,i)=>r.opened===null||r.opened>1.6),late.map(r=>r.opened?.toFixed(1)).join(', '));
is('who does nothing flies, as ever',none.every(r=>!r.crash&&r.opened!==null&&r.opened<.9),none.map(r=>r.opened?.toFixed(2)).join(', '));
is('a key held down goes on turning',again.some(r=>/x|Triple|720|1080/.test(JSON.stringify(r.names||r.land?.names))));
is('all of it is told and paid',chain.every(r=>(r.names||r.land?.names||[]).length>=(r.high>40?3:2)));
// careless hands: anything at any moment, two at once, held and let go, at every speed
{let n=0,fell=[],most=0,x=7;const r=()=>(x=(x*48271)%2147483647)/2147483647,IDS=[1,2,3,5,6,7,8,9,11,12,14,15];for(const f of RUN.FLIGHTS)for(let k=0;k<30;k++){const g=new G.Ride();g.skill="medium";g.goal=75;g.manual=true;g.mate=null;g.reset(...G.START);const v=17+r()*18;g.reset(f.lip-30,v,(r()-.5)*8);let t0=null,said=0,hold=0,after=0;const log=[];for(let i=0;i<120*12&&!g.crash;i++){const inp=t0===null||g.wing?{...G.autopilot(g),manual:true,sure:undefined,slide:false}:{steer:(r()-.5)*2,tuck:r()<.3,manual:true};if(t0!==null&&g.air&&!after&&r()<.05){inp.trick=IDS[r()*IDS.length|0];hold=r()*60;log.push(inp.trick+"@"+(g.time-t0).toFixed(2))}inp.hold=hold-->0;inp.again=hold>0;g.step(1/120,inp);if(t0===null&&g.s>=f.lip)t0=g.time;if(g.air?.edge)said=g.air.done.length;if(t0!==null&&!g.air){after||=g.time;if(!g.wing||g.time-after>2)break}}n++;most=Math.max(most,said);if(g.crash)fell.push(`${f.lip} ${v.toFixed(0)} m/s ${g.wing?"wing":""} ${log.join(" ")}`)}
  is("careless hands: whatever is pressed on the way down, nobody falls to his death for it",fell.length<=n*.03,`${fell.length} of ${n} fell, up to ${most} tricks ${fell.slice(0,4).join(" | ")}`)}
console.log(bad?bad+' BAD':'all good');process.exit(bad?1:0);
