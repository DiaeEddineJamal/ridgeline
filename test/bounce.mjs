// Light thrown from thing to thing (bounce.js) and the calmer picture (calm.js): do they still find their marks in the shaders of all six maps, and does whoever reads what they pack know how?   node test/bounce.mjs
globalThis.location={search:'',hash:'',host:'',reload(){}};globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.document={documentElement:{classList:{add(){},toggle(){}}},addEventListener(){}};
import fs from 'fs';const World=await import('../world.js');const S=await import('../shaders.js'),{timed}=await import('../times.js'),{tells,packed,opened,SUNS}=await import('../bounce.js'),{calm}=await import('../calm.js'),{LEVELS}=await import('../quality.js');
let bad=0;const is=(w,ok,m='')=>{if(!ok)bad++;console.log(ok?'ok  ':'BAD ',w,m)};
// both numbers come back out of the one, also after the picture has rounded it to half precision
{const half=x=>{if(!x)return 0;const e=2**(Math.floor(Math.log2(x))-10);return Math.round(x/e)*e};let a=0,b=0;for(let i=0;i<=50;i++)for(let j=0;j<=50;j++){const s=i/50*.999,q=opened(half(packed(s,j/50)));a=Math.max(a,Math.abs(q.soft-s));b=Math.max(b,Math.abs(q.sunny-j/50))}is('soft light and sun in one number',a<.02&&b<=.5/SUNS+1e-6,`off by ${a.toFixed(3)} and ${b.toFixed(3)} at most`);is('who says nothing is known as such',opened(.4).sunny===null&&opened(1).soft===1)}
for(const n of['coast','canyon','taghazout','agadir','khenifra','peak'])try{const R=(await import(`../run-${n}.js`)).default;if(n==='peak')World.use(R);const f=(l,c)=>timed(l,R.shaders?R.shaders(l,c):c),w=tells(f('world',S.COMMON+S.WORLD)),r=tells(f('rider',S.COMMON+S.RIDER)),p=f('post',S.COMMON.split('@group(0)')[0]+S.POST),
  // whatever works out its soft light also passes on what the sun gives. vel() adds it by itself, everything written by hand has to
  lost=[...w.matchAll(/fo\.v=vec4f\([^;]*shr\([^;]*;/g)].map(x=>x[0]).filter(x=>!x.includes('sun_'));
  is(n+': surfaces tell of the sun',w.includes('sun_=2.*floor')&&w.includes('k,sh+sun_)')&&!lost.length,lost.join(' ').slice(0,200));is(n+': the rider too',/\.985,2\.\*floor\(/.test(r));is(n+': the calmer picture',calm(p)!==p&&calm(p).includes('lock_'))}catch(e){is(n,false,e.message)}
{const W=await import('../winter.js'),t=fs.readFileSync('winter.js','utf8');is('board and pack',!!W&&tells(t).includes('.985,2.*floor('))}
{const t=tells(fs.readFileSync('peak-clouds.js','utf8'));is('the shade of the clouds opens the number',t.includes('let k_=floor(v.w*.5)'))}
// whoever else reads the fourth value of that picture has to be told here
{const known=new Set(['shaders.js','bounce.js','peak-clouds.js']),l=fs.readdirSync('.').filter(f=>/\.js$/.test(f)&&!known.has(f)&&/textureLoad\(vlT,[^;]*\)\.w|let v=textureLoad\(vlT/.test(fs.readFileSync(f,'utf8')));is('nobody else reads it',!l.length,l.join(' '))}
// bounce.js takes colour, motion and depth as the first three pictures of all (main.js: setSize)
is('colour, motion, depth come first',/const all=\[\],N=.{0,80}col=N\(RW,RH,hdrF\),vl=N\(RW,RH,hdrF\),dep=N\(RW,RH,'depth32float'\)/.test(fs.readFileSync('main.js','utf8')));
is('one kind of shade in corners a level',Object.values(LEVELS).every(l=>!(l.bounce&&l.corners))&&!LEVELS.low.bounce&&LEVELS.high.bounce.light&&!LEVELS.medium.bounce.light);
console.log(bad?bad+' BAD':'all good');process.exit(bad?1:0);
