// What makes a run a race: it is cut into its parts, and each of them has a time, a best and a medal. Nothing in here is drawn and nothing changes the ride: whoever comes first by the clock has won.
// A run says where its parts begin with PARTS: [{name, at}], in metres of the course. One without them has no split times and no medals
import {MEDALS} from './medals.js';
const {max,min,round,abs}=Math;
const WORDS={ridge:'Ridge',gully:'Gully',icefall:'Icefall',glacier:'Glacier',forest:'Forest',village:'Village',cornices:'Cornices',gorge:'Gorge',shelf:'Shelf',meadow:'Meadow'};
// ---------- the parts that count: the road at the top belongs to the first of them, a flight to the one before it, and whatever is too short to have a time of its own (SHORT metres) to the one before as well
const SHORT=160;
export const parts=(RUN,from,to)=>{const l=[];for(const q of RUN.PARTS||[]){if(q.at>=to-SHORT||q.name==='end')break;const alone=!/^(road|flight)/.test(q.name)&&(!l.length||q.at-l.at(-1).from>SHORT||l.at(-1).name==='road');if(!alone&&l.length)continue;if(l.length===1&&l[0].name==='road'){Object.assign(l[0],{name:q.name});continue}l.push({name:q.name,from:l.length?q.at:from})}
  l.forEach((q,i)=>{q.to=l[i+1]?.from??to;q.word=WORDS[q.name]||q.name[0].toUpperCase()+q.name.slice(1).replace(/[-_]/g,' ')});return l.length>1?l:[]};
export const shape=l=>l.map(q=>q.name+round(q.from)).join()+(l.length?round(l.at(-1).to):'');
// ---------- medals: 0 none, 1 bronze, 2 silver, 3 gold. row: the three times
export const COLOURS=['','Bronze','Silver','Gold'],medal=(t,row)=>!row||!(t>0)?0:t<=row[2]?3:t<=row[1]?2:t<=row[0]?1:0;
// what is still missing to the next one: [which, its time, how many seconds], or nothing for whoever has gold
export const next=(t,row)=>{const m=medal(t,row);return!row||m===3?null:[m+1,row[m],t>0?t-row[m]:0]};
// the times for this run (medals.js, found by build/medals.mjs from how the rival rides). a part that has grown or shrunk since gets its share by its length, a new one what its neighbours ride
export const rows=(name,l)=>{const M=MEDALS[name];if(!M||!l.length)return null;const pace=[0,1,2].map(k=>M.run[k]/M.length),each=l.map(q=>{const m=M.parts[q.name],n=q.to-q.from;return[0,1,2].map(k=>m?m[k+1]*n/m[0]:pace[k]*n)});return{each,run:[0,1,2].map(k=>each.reduce((a,q)=>a+q[k],0))}};
// ---------- one ride. at: at which second he came to the end of each part, sec: how long each took. run, best: the same of the best ride and of each part by itself, from what is kept
export class Race{
  constructor(l,row,kept){this.l=l;this.row=row;this.best=kept?.best||[];this.run=kept?.run||[];this.begin()}
  begin(){this.at=[];this.sec=[];this.him=[];this.i=0;this.j=0;this.fell=0;this.flight=0;this.off=null;this.trick=null;this.new=[]}
  get kept(){return{best:this.best,run:this.run}}
  // where who is on the way, 0 to 1
  part(s){const l=this.l;return l.length?min(1,max(0,(s-l[0].from)/(l.at(-1).to-l[0].from))):0}
  // in every small step of a ride. gives back what there is to say when he comes out of a part: {word, t, sec, medal, best: against the best ride, him: against the rival, first: a best time for this part}
  step(g){const l=this.l,m=g.mate?.r;if(!l.length)return null;
    while(m&&this.j<l.length&&m.s>=l[this.j].to){this.him[this.j]=m.done&&this.j===l.length-1?m.done.t:g.time-(m.s-l[this.j].to)/max(3,m.v);this.j++}
    // how far one flight carries him, over a cliff or off a jump
    if(g.wing||g.air?.big)this.off??=g.s;else if(this.off!==null){if(!g.crash)this.flight=max(this.flight,g.s-this.off);this.off=null}
    if(this.i>=l.length||g.s<l[this.i].to||g.crash||this.i===l.length-1&&!g.done)return null;const i=this.i++,q=l[i],t=g.done&&i===l.length-1?g.done.t:g.time-(g.s-q.to)/max(3,g.v),sec=t-(this.at[i-1]??0);this.at[i]=t;this.sec[i]=sec;
    const first=!(this.best[i]<=sec);if(first)this.new[i]=sec;const M=medal(sec,this.row?.each[i]);
    return{i,word:q.word,t,sec,medal:M,first:first&&this.best[i]!==undefined,part:this.best[i]===undefined?undefined:sec-this.best[i],best:this.run[i]===undefined?undefined:t-this.run[i],him:m?this.him[i]!==undefined?t-this.him[i]:-(g.s-m.s)/max(8,m.v):undefined,last:i===l.length-1}}
  // the best trick of the ride: the landing that paid most
  landed(q){if(q.names?.length&&!q.how&&q.pts>(this.trick?.pts||0))this.trick={name:q.names.join(' + '),pts:q.pts}}
  // the best of each part counts whether or not he comes down, the best ride only as a whole
  keep(whole){let any=false;this.new.forEach((t,i)=>{if(t>0&&!(this.best[i]<=t)){this.best[i]=+t.toFixed(3);any=true}});this.new=[];if(whole&&this.at.length===this.l.length&&this.at.every(t=>t>0)){this.run=this.at.map(t=>+t.toFixed(3));any=true}return any}
  // where most is still to be won: the part that is farthest behind the time for the next medal, or behind his own best
  get weak(){let b=null;this.l.forEach((q,i)=>{const t=this.sec[i],r=next(t,this.row?.each[i]),d=r?r[2]:0;if(t>0&&d>(b?.by||0))b={i,word:q.word,by:d,to:r[0]}});return b}
}
// a difference in seconds as it is written: less is a minus, and good
export const apart=d=>(d<=-.05?'−':d<.05?'±':'+')+abs(d).toFixed(1);
