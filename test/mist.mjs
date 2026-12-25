// The low clouds of the roads (mist.js): does the known land reach far enough round every road, does the text of the clouds take all its changes for a road, and has the snow course none of them?   node test/mist.mjs
globalThis.location={search:'',hash:'',host:'',reload(){}};globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.document={documentElement:{classList:{add(){},toggle(){}}},addEventListener(){}};
let bad=0;const is=(w,ok,m='')=>{if(!ok)bad++;console.log(ok?'ok  ':'BAD ',w,m)};
await import('../roads.js');const W=await import('../world.js'),{MISTS,misted}=await import('../mist.js'),C=await import('../peak-clouds.js');
for(const n in MISTS){W.use((await import(`../run-${n}.js`)).default);const o=MISTS[n],p=new W.Path();let least=1e9;for(let s=0;s<p.len;s+=10){const q=p.at(s);least=Math.min(least,o.span*.45-Math.abs(q.x-o.mid[0]),o.span*.45-Math.abs(q.y-o.mid[1]))}is(n+': known land round the road',least>o.clear[1]+90,Math.round(least)+' m');
  try{const all=C.light({...C.SEA,...o,road:true},C.LEVEL.high)+C.picture({...C.SEA,...o,road:true},C.LEVEL.high);is(n+': nothing fixed is left',!/SUN_|\bCOVER\b|\bTOP\b|WS\*/.test(all))}catch(e){is(n+': shaders',false,e.message)}
  is(n+': small clouds give way',!misted(n,['low','haze'],'high').includes('low')&&misted(n,['low'],'low').includes('low'))}
is('the snow course keeps its own',!/U\.(sun|run|way)/.test(C.light(C.SEA,C.LEVEL.high)+C.picture(C.SEA,C.LEVEL.high)));
console.log(bad?bad+' BAD':'all good');process.exit(bad?1:0);
