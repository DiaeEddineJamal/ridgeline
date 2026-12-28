// The ways he has ridden down a mountain that has more than one (RUN.CHOICES): of each whole way, from the first sign to the last, the quickest ride is kept, and the ghost (ghost.js) takes the way he takes, as soon as he has chosen it. A run with one way only has one of them, and its name is empty
// Which way he goes is told by the lane he is on some way behind each sign: l the left one, m the middle, r the right, one letter for every sign
import {RUN} from './world.js';
import {part,keepPart,dropPart} from './roads.js';
const SURE=220,MOST=14;   // SURE: so many metres behind a sign he has chosen. MOST: of so many ways the ride is kept, the slowest goes first: each is some twenty kilobytes
export class Ways{
  // n: the run, as: how it is cut up (race.js, shape). all: {way: seconds}
  constructor(n,as,blank){this.n=n;this.as=as;this.all=!blank&&part(n,'ways',as)?.all||{};this.begin()}
  begin(){this.way=''}
  // in every small step. says whether he has just chosen
  step(g){const c=RUN.CHOICES?.[this.way.length];if(!c||g.done||g.s<c.at+SURE)return false;this.way+='lmr'[RUN.lane(g.s,g.u).r+1];return true}
  // the quickest of all that begin like that, or nothing
  best(like=''){let b;for(const k in this.all)if(k.startsWith(like)&&!(this.all[b]<=this.all[k]))b=k;return b}
  // the ride down that way as it was kept: {t, run: seconds at the end of each part, who, wear, ...} (ghost.js, Tape.out)
  ride(w){return w===undefined?null:part(this.n,'ghost',this.as,w)}
  // t: how long he took for the way he has come down. o: the ride
  keep(t,o){if(this.way.length<(RUN.CHOICES?.length||0)||this.all[this.way]<=t)return false;const l=Object.keys(this.all);if(this.all[this.way]===undefined&&l.length>=MOST){const w=l.reduce((a,b)=>this.all[a]>this.all[b]?a:b);delete this.all[w];dropPart(this.n,'ghost',w)}
    if(!keepPart(this.n,'ghost',this.as,o,this.way))return false;this.all[this.way]=+t.toFixed(3);return keepPart(this.n,'ways',this.as,{all:this.all})}
}
