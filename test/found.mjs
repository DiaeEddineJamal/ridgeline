// What the reviewers of the joined snow course found, so that it does not come back.   node test/found.mjs
globalThis.location={search:'?run=peak',hash:'',host:'',reload(){}};globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.sessionStorage={setItem(){}};globalThis.document={documentElement:{classList:{add(){},toggle(){}}},addEventListener(){}};
const W=await import('../world.js'),run=(await import('../run-peak.js')).default;W.use(run);const G=await import('../game.js');G.begin(W.RUN);const{SNOW}=await import('../tricks.js'),{RUN}=W;
let bad=0;const is=(w,ok,m='')=>{if(!ok)bad++;console.log(ok?'ok  ':'BAD ',w,m)},fresh=(s,v=24,u=0)=>{const g=new G.Ride();g.skill='medium';g.goal=85;g.manual=true;g.reset(...G.START);g.reset(s,v,u);return g};
// tricks pressed on the ramp come from the list of whoever is strapped in
{const r=RUN.RAMPS.find(q=>q.kind==='ramp'&&Math.abs(q.u||0)<4&&q.s>RUN.GATE+200);let broke='',list=true;for(let k=0;k<SNOW.length;k++){if(!SNOW[k])continue;const g=fresh(r.s-30,24,r.u||0);try{let on=false;for(let i=0;i<60*6&&!g.crash;i++){g.step(1/60,{manual:true,steer:0,tuck:false,slide:false,trick:!on&&(g.s>r.s+r.len-1.2||g.air)?(on=true,[k,0]):undefined,hold:true});if(g.air?.big&&g.air.list!==SNOW)list=false;g.air?.over?.(0);g.view()}}catch(e){broke=k+': '+e.message}}is('any trick pressed at the lip',!broke,broke);is('taken from the list for snow',list)}
// with the help on the board follows the bends on snow as well
{const g=fresh(510,20);let far=0;for(let i=0;i<60*60&&!g.crash&&g.s<RUN.LIP-5;i++){g.step(1/60,{manual:false,steer:0,tuck:false,slide:false});far=Math.max(far,Math.abs(g.u))}is('hands off with steering help: to the cliff',!g.crash&&g.s>=RUN.LIP-6,`metre ${g.s.toFixed(0)}, ${far.toFixed(1)} m from the middle at most`)}
// a fall in the fork: up again on the side one was on
if(RUN.FORK)for(const o of[-1,1]){const u0=o<0?RUN.FORK.left:RUN.FORK.right,g=fresh((RUN.FORK.from+RUN.FORK.to)/2,20,u0);g.tumble();for(let i=0;i<90;i++)g.step(1/60,{steer:0,manual:true});g.again();is('gets up on his side of the fork, '+(o<0?'left':'right'),g.u*o>0,g.u.toFixed(1))}
// deep snow beside the piste: no leap where a wall begins
{let most=0;for(const s of[520,560,905,1945])for(const o of[-1,1]){const H=W.RHW+W.extra(s),g=fresh(s,20,o*(H+1.5));for(let i=0;i<120*3&&!g.crash;i++){const u=g.u;g.step(1/120,{manual:true,steer:o*.25,tuck:false,slide:false});most=Math.max(most,Math.abs(g.u-u))}}is('no leap sideways at a wall',most<.35,most.toFixed(2)+' m in a step at most')}
// the slide key held: he stops, and stays on the piste
{const g=fresh(560,24);for(let i=0;i<60*8&&!g.crash;i++)g.step(1/60,{manual:true,steer:0,slide:true,tuck:false});is('slide held: nearly stands, does not fall',!g.crash&&g.v<4.5,(g.v*3.6).toFixed(0)+' km/h, '+g.u.toFixed(1)+' m out')}
console.log(bad?bad+' BAD':'all good');process.exit(bad?1:0);
