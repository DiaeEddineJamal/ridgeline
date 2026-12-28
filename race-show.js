// What the page shows of the race (race.js): the line under the clock at the end of each part, the bar of the whole way, what has just paid, and the parts on the page after the finish. Strings and small elements, no riding in here
import {COLOURS,medal,next,apart} from './race.js';
const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
export const clock=t=>{const q=Math.round(Math.max(0,t)*10),m=Math.floor(q/600);return m?`${m}:${((q-m*600)/10).toFixed(1).padStart(4,'0')}`:(q/10).toFixed(1)};
const dot=m=>`<em class="md m${m}"></em>`,gap=d=>`<i class="${d<.05?'win':'lose'}">${apart(d)}</i>`;
// one short line: the medal and the time of the part, then how he stands against his best ride and against the rival
export const splitLine=(q,them)=>`${q.medal!==undefined?dot(q.medal):''}${esc(q.word)} ${clock(q.sec)}${q.best!==undefined?`  ${gap(q.best)}`:''}${q.him!==undefined?`  ${esc(them)} ${gap(q.him)}`:''}`;
// what the medals say, in a sentence. t: the time, nothing if there is none yet
export const medalLine=(t,row)=>{if(!row)return'';const m=medal(t,row),n=next(t,row);return!n?'Gold. Quicker than the best rival.':`${m?COLOURS[m]+'. ':''}${COLOURS[n[0]]} is ${clock(n[1])}${t>0?`, ${n[2].toFixed(1)} s to go`:''}.`};
// the parts after a ride: name, medal, time, and against the best so far. was: the best of each before this ride
export const partsList=(R,was)=>R.l.map((q,i)=>{const t=R.sec[i],d=was[i]>0&&t>0?t-was[i]:undefined;return`<li><span>${esc(q.word)}</span><b>${t>0?dot(medal(t,R.row?.each[i]))+clock(t)+(d!==undefined?gap(d):''):'–'}</b></li>`}).join('');
// ---------- the bar of the whole way
export class Way{
  constructor(e,R){this.e=e;this.R=R;if(!R.l.length)return;e.innerHTML=R.l.slice(1).map(q=>`<i style="left:${(R.part(q.from)*100).toFixed(2)}%"></i>`).join('')+'<u hidden></u>'.repeat(5)+'<u class="ghost" hidden></u><u class="me"></u>';this.dots=[...e.querySelectorAll('u')];this.size();globalThis.addEventListener?.('resize',()=>this.size())}
  size(){this.w=this.e.clientWidth||200}
  // others: [{s, mate}], ghost: a metre or nothing. a few times a second
  set(on,s,others,ghost){if(!this.dots)return;if(on!==this.on){this.on=on;this.e.classList.toggle('off',!on)}if(!on)return;const D=this.dots,put=(e,x)=>{const t=`translateX(${(this.R.part(x)*this.w).toFixed(1)}px)`;if(e.t!==t)e.style.transform=e.t=t;if(e.hidden)e.hidden=false};for(let i=0;i<5;i++){const q=others[i];if(!q){if(!D[i].hidden)D[i].hidden=true;continue}const c=q.mate?'mate':'';if(D[i].className!==c)D[i].className=c;put(D[i],q.s)}if(ghost===undefined){if(!D[5].hidden)D[5].hidden=true}else put(D[5],ghost);put(D[6],s)}
}
// ---------- what has just paid, over the points: two lines, the newest below. each stays LIFE ms and goes softly, and only its opacity changes with the pictures (play.js, pop)
const LIFE=2100;
export const gainLine=(pay,word,note)=>`${note?`<i>${esc(note)}</i>  `:''}${esc(word)}${pay?`  <b>${esc(pay)}</b>`:''}`;
export class Gain{
  constructor(e){this.p=[...e.children];this.l=[null,null]}
  // the same words again, a gate after a gate, only change the line that is there. key: what counts as the same
  add(pay,word,note='',key=word,now=performance.now()){if(note.length>34)note='';const[,a]=this.l,q={html:gainLine(pay,word,note),at:now,key};if(a&&a.key!==key&&now-a.at<LIFE*.75)this.put(0,a);this.put(1,q)}
  put(i,q){this.l[i]=q;this.p[i].innerHTML=q.html}
  clear(){this.l=[null,null];for(const p of this.p)p.style.opacity=.006}
  show(now){this.l.forEach((q,i)=>{if(!q)return;const x=(now-q.at)/LIFE;if(x>=1){this.l[i]=null;this.p[i].style.opacity=.006;return}this.p[i].style.opacity=Math.max(.006,Math.min(.996,(now-q.at)/90,(1-x)*4)*(i?1:.7)).toFixed(3)})}
}
