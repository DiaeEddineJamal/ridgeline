// The roads, in the order they open. Every new player begins on the first, and beating Nico on one opens the next. name: its run file (run-<name>.js). word: how the page calls it. free: open to everybody from the first day. ends: it has a beginning and an end and no way back to the top, so there are no endless rides on it and no races of several rounds
export const ROADS=[{name:'coast',word:'the coast'},{name:'canyon',word:'the canyon'},
  {name:'taghazout',word:'Taghazout',free:true,ends:true,about:'The real road from the argan hills down to the surf village, Morocco.'},
  {name:'agadir',word:'Agadir',free:true,ends:true,about:'The real road from the old Kasbah round its hill, down to the bay of Agadir.'},
  {name:'khenifra',word:'Khenifra',free:true,ends:true,about:'The real road through the cedars of the Middle Atlas, down to the springs of the Oum er-Rbia.'}];
// what the browser keeps of a road (told in play.js): every road its own
// the number belongs to the shape of the road and the rules of riding: a time from before can't be compared
const kept=(n,k)=>`low-sun-best-${k}${n==='coast'?'':'-'+n}`;export const keyOf=n=>kept(n,3);
// what is kept of any road. of the shorter roads there were before (number 2) only this is left: whoever had beaten Nico there has beaten him, and the next road stays open
export const saved=n=>read(keyOf(n))||(read(kept(n,2))?.r>1?{r:2}:{});
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},PICK='low-sun-road';
// the roads open so far: the first, and each one after a road where Nico has been beaten (r, the ride one is on there, has gone past the first)
export const opened=()=>ROADS.filter((_,i)=>i===0||ROADS[i].free||saved(ROADS[i-1].name).r>1);
// the road to load when the address names none: the one picked last, if it is open
export const chosen=()=>{const n=read(PICK);return opened().some(r=>r.name===n)?n:ROADS[0].name};
// to another road: it is kept, written into the address (that lasts where the browser keeps nothing) and loaded
export const go=n=>{try{localStorage.setItem(PICK,JSON.stringify(n))}catch(e){}const h=new URLSearchParams(location.hash.slice(1));h.set('run',n);h.delete('time');location.hash=h.toString();location.reload()};
