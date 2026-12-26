// Does the pace hold still? A made-up card and screen ride along pace.js, and what arrives beside the ride comes in small steps.   node test/even.mjs
globalThis.window??=globalThis;globalThis.location??={search:'',hash:''};globalThis.localStorage??={getItem:()=>null,setItem(){}};globalThis.matchMedia??=()=>({matches:false,addEventListener(){}});globalThis.addEventListener??=()=>{};
import {Pace,ratesOf} from '../pace.js';import {spare,sliced,easy,shown,rest} from '../spare.js';import {Heap,Sheet} from '../see.js';
let bad=0;const is=(w,ok,m='')=>{if(!ok)bad++;console.log(ok?'ok  ':'BAD ',w,m)};
// hz: the screen. cost(t): ms of the card at size 1. script ms. busy: share of refreshes a busy script leaves out
const ride=({hz=144,cost,script=6,sec=240,lo=.77,hi=1.4,begin=11,busy=0,P=new Pace({min:lo,max:hi})})=>{P.period=1/hz;P.begin(begin,script);let t=0,last=0,q=7;const rnd=()=>(q=q*16807%2147483647)/2147483647,sizes=[],rates=[P.rate],gaps=[];const beat=1/hz;let shown_=0;
  while(t<sec){t+=beat;if(rnd()>=busy){P.refresh(t-shown_);shown_=t}const want=1/P.rate;const g=cost(t)*(.34+.66*P.scale**2),need=Math.max(g,script+1)/1000;if(t-last<want-beat*.5||t-last<need)continue;const real=t-last;last=t;gaps.push(real);if(P.drawn(real,g,script))sizes.push([+t.toFixed(0),+P.scale.toFixed(2)]);if(rates.at(-1)!==P.rate)rates.push(P.rate)}
  let turns=0;for(let i=60;i<gaps.length;i++)if(Math.abs(gaps[i]-gaps[i-1])>beat*.5)turns++;return{P,sizes,rates,uneven:turns/gaps.length,mean:gaps.length/sec}};
// the mountain on Ultra as measured on an RTX 4060 for laptops: 8.5 to 11.5 ms, now and then a dear place
const hill=t=>8.6+1.4*Math.sin(t/9)+1.2*Math.sin(t/23+1)+(t%70>62?1.6:0);
{const r=ride({cost:hill});is('144 Hz, Ultra: 72 pictures a second all the way',r.rates.every(x=>Math.abs(x-72)<.1),r.rates.map(x=>x.toFixed(0)).join());is('and the size changes seldom',r.sizes.length<=4,JSON.stringify(r.sizes));is('hardly an uneven picture',r.uneven<.02,(r.uneven*100).toFixed(2)+' %')}
{const r=ride({cost:hill,busy:.45});is('a busy script does not make another screen of it',Math.abs(r.P.period*144-1)<.01,(1/r.P.period).toFixed(0)+' Hz')}
{const r=ride({cost:hill,hz:60});is('60 Hz: 60',r.rates.every(x=>Math.abs(x-60)<.1)&&r.sizes.length<=3,JSON.stringify([r.rates,r.sizes]))}
{const r=ride({cost:t=>hill(t)*1.9,begin:21});is('a card half as fast settles',r.sizes.length+r.rates.length<=9&&r.P.scale<=1,JSON.stringify([r.rates.map(x=>+x.toFixed(0)),r.sizes]));const n=r.sizes.length;const s=ride({cost:t=>hill(t)*1.9,begin:21,sec:900});is('and stays settled',s.sizes.length<=14&&s.rates.length<=8,JSON.stringify([s.rates.map(x=>+x.toFixed(0)),s.sizes]))}
{const r=ride({cost:()=>6,begin:22,sec:40});is('begun too low, it is quick within some seconds',r.P.rate>70&&r.P.scale>.95,`${r.P.rate.toFixed(0)}, size ${r.P.scale.toFixed(2)}`)}
{const r=ride({cost:()=>45,begin:45,lo:.85,hi:1.4,sec:30,hz:60});is('a card that cannot is told so',r.P.floor>=4,r.P.floor)}
{const p=new Pace({min:.8,max:1});p.period=1/144;p.begin(9,5);for(let i=0;i<400;i++)p.refresh(1/60);is('another screen is noticed',Math.abs(p.period*60-1)<.01,(1/p.period).toFixed(0)+' Hz')}
{const{over}=await import('../quality.js');is('Ultra on a small built-in chip: Low or Medium is offered',over('ultra',.37)==='low'&&over('high',.25)==='medium');is('nobody is told on a strong card, nor on a level that fits',over('ultra',.11)===null&&over('low',.37)===null&&over('medium',.25)===null)}
// ---------- small steps
{const n=300,V=new Float32Array(n*n*12),I=new Uint32Array((n-1)*(n-1)*6);let k=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++)V.set([x*7+Math.sin(y),y*9,Math.sin(x)*5],(y*n+x)*12);for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const i=y*n+x;I.set([i,i+1,i+n,i+1,i+n+1,i+n],k);k+=6}
  const a=new Heap(I,V,12,[400,500]);let most=0,steps=0;const g=Heap.steps(I,V,12,[400,500]);for(;;){const t=performance.now(),{done,value}=g.next();most=Math.max(most,performance.now()-t);steps++;if(done){is('the bunches of the land are the same made in small steps',Buffer.compare(Buffer.from(a.index.buffer),Buffer.from(value.index.buffer))===0&&a.B.every((x,i)=>x===value.B[i]),steps+' steps');break}}
  // the order is that of a plain sort
  const m=I.length/3,seen=new Set();for(let i=0;i<m;i++)seen.add(a.index[i*3]*1e6+a.index[i*3+1]+a.index[i*3+2]/1e6);is('no triangle is lost',seen.size===m&&a.index.length===I.length)}
{spare.on=true;const order=[];const work=function*(){for(let i=0;i<30;i++){const t=performance.now();while(performance.now()-t<1);yield}order.push('done')};const p=sliced(work());for(let i=0;i<40&&!order.length;i++){const t=performance.now();shown(6,13.9);await new Promise(f=>setTimeout(f,0));const w=performance.now()-t;order.most=Math.max(order.most||0,w);await new Promise(f=>setTimeout(f,2))}await p;is('beside the ride it comes in turns',order[0]==='done');spare.on=false;is('before the ride nothing waits',easy()===undefined)}
console.log(bad?bad+' BAD':'all good');process.exit(bad?1:0);
