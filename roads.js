// The roads, in the order they open. Every new player begins on the first, and beating Nico on one opens the next. name: its run file (run-<name>.js). word: how the page calls it. free: open to everybody from the first day. ends: it has no ride without a finish line. still: one light and one weather only. alone: no races with friends there yet: the server (server/worker.js) has to know it first.
export const ROADS=[{name:'coast',word:'the coast'},{name:'canyon',word:'the canyon'},
  {name:'taghazout',word:'Taghazout',free:true,about:'The real road from the argan hills down to the surf village, Morocco.'},
  {name:'agadir',word:'Agadir',free:true,about:'The real road from the old Kasbah round its hill, down to the bay of Agadir.'},
  {name:'khenifra',word:'Khenifra',free:true,about:'The real road through the cedars of the Middle Atlas, down to the springs of the Oum er-Rbia.'},
  {name:'peak',word:'the snow mountain',free:true,ends:true,still:true,alone:true,about:'Seven kilometres of open snow from the summit to a frozen lake, on a snowboard and under a wing. Twelve ways down.'}];
// what the browser keeps of a road (told in play.js): every road its own
// the number belongs to the shape of the road and the rules of riding: a time from before can't be compared
const kept=(n,k)=>`low-sun-best-${k}${n==='coast'?'':'-'+n}`;export const keyOf=n=>kept(n,n==='peak'?5:3);   // 5: the open mountain with its three ways, a time from the one way before it says nothing there
// what is kept of any road. of the shorter roads there were before (number 2) only this is left: whoever had beaten Nico there has beaten him, and the next road stays open
export const saved=n=>read(keyOf(n))||(read(kept(n,2))?.r>1?{r:2}:{});
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},PICK='low-sun-road';
// the roads open so far: the first, and each one after a road where Nico has been beaten (r, the ride one is on there, has gone past the first)
export const opened=()=>ROADS.filter((_,i)=>i===0||ROADS[i].free||saved(ROADS[i-1].name).r>1);
// the road to load when the address names none: the one picked last, if it is open
export const chosen=()=>{const n=read(PICK);return opened().some(r=>r.name===n)?n:ROADS[0].name};
// to another road: it is kept, written into the address (that lasts where the browser keeps nothing) and loaded
export const go=n=>{try{localStorage.setItem(PICK,JSON.stringify(n))}catch(e){}const h=new URLSearchParams(location.hash.slice(1));h.set('run',n);h.delete('time');
  // a road named before the # would win over the one behind it, for good
  const q=new URLSearchParams(location.search);if(q.has('run')){q.delete('run');try{history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash)}catch(e){}}location.hash=h.toString();location.reload()};
// what the browser keeps of the parts of a run and of the best ride down it (race.js, ghost.js). way: another way down has its own. sort: 'parts' or 'ghost'. as: how the run is cut up right now: what was kept of a mountain of another shape is not read any more
const partOf=(n,sort,way='')=>`low-sun-${sort}-${n}${way?'-'+way:''}`;
export const part=(n,sort,as,way)=>{const q=read(partOf(n,sort,way));return q&&q.as===as?q:null};
export const dropPart=(n,sort,way)=>{try{localStorage.removeItem(partOf(n,sort,way))}catch(e){}};
export const keepPart=(n,sort,as,o,way)=>{try{localStorage.setItem(partOf(n,sort,way),JSON.stringify({...o,as}));return true}catch(e){return false}};
