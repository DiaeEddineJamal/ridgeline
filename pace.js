// Even pictures. Two things are decided here while the ride goes on: how many pictures a second to promise, and how large to draw them.
// the promise is always the screen's own rate divided by a whole number. any other rate comes out uneven: 60 a second on a 144 Hz screen is one picture after 14 ms and the next after 21
// a picture that comes late does not mean that the card is too slow: the browser, another program or the screen can hold one up as well. so less is asked of the card only when it, or the script, really took longer than there was time
const {round,abs,min,max,ceil}=Math,SCREENS=[50,60,72,75,90,100,120,144,165,180,200,240,280,300,360];
export const TOP=92,LOW=28;   // no more pictures a second than this are asked for, and no fewer if it can be helped
// the screen's period from measured gaps between its refreshes: those left out by a busy browser make gaps too long, so the middle one of the shorter half counts, moved to a rate screens really have
export const periodOf=gaps=>{const a=[...gaps].sort((x,y)=>x-y),p=a[a.length>>2]||1/60,s=SCREENS.reduce((b,r)=>abs(r*p-1)<abs(b*p-1)?r:b);return abs(s*p-1)<.06?1/s:p};
// the rates that come out even, from fast to slow
export const ratesOf=(period,cap=TOP)=>{const o=[];for(let n=1;n<=16;n++){const r=1/(period*n);if(r<=cap*1.02&&r>=LOW*.98)o.push(r)}return o.length?o:[1/period]};
const at=(l,q)=>{const a=[...l].sort((x,y)=>x-y);return a[min(a.length-1,Math.floor(a.length*q))]||0};
export class Pace{
  constructor({min:lo,max:hi,cap}){this.lo=lo;this.hi=hi;this.cap=cap||TOP;this.scale=min(1,hi);this.period=1/60;this.i=0;this.gaps=[];this.l=[];this.wait=0;this.floor=0;this.t=0}
  get rates(){return ratesOf(this.period,this.cap)}
  get rate(){const r=this.rates;return r[min(this.i,r.length-1)]}
  // what a picture would cost at size 1, from the last second
  get whole(){return this.g/(.34+.66*this.scale**2)}
  // every refresh of the screen
  refresh(d){if(d>0&&d<.1){this.gaps.push(d);if(this.gaps.length>=90){const p=periodOf(this.gaps);this.gaps.length=0;if(abs(p/this.period-1)>.06){const old=this.rate;this.period=p;this.i=max(0,this.rates.findIndex(r=>r<=old*1.25))}}}}
  // where to begin. ms: what a picture costs at size 1
  begin(ms){const r=this.rates;this.i=r.length-1;this.scale=min(1,this.hi);for(let i=0;i<r.length;i++){const k=this.fits(ms,1,1000/r[i]*.80);if(k>=max(this.lo,.72)||k>=this.lo&&i===r.length-1){this.i=i;this.scale=min(k,1,this.hi);break}if(i===r.length-1)this.scale=this.lo}return this}
  // the size at which a picture that takes ms at size k takes want: about a third of the time does not depend on the size
  fits(ms,k,want){const F=.34,still=ms*F,q=(want-still)/max(ms-still,1e-3);return q>0?k*Math.sqrt(q):0}
  // after every picture. real: seconds since the last one, gpu, script: ms. answers true when the size has changed
  drawn(real,gpu,script){this.t+=real;if(real>.25){this.l.length=0;return false}this.l.push([real,gpu,script]);const n=ceil(this.rate);if(this.l.length<n)return false;
    const l=this.l,time=1000/this.rate,late=l.filter(q=>q[0]>1/this.rate+this.period*.6).length/l.length,g=at(l.map(q=>q[1]),.6),s=at(l.map(q=>q[2]),.5);this.l=[];this.g=g;this.s=s;this.late=late;
    if(this.t<this.wait)return false;const r=this.rates,old=this.scale;
    // too much. the card: smaller pictures first, then fewer. the script: size does not help it, so fewer at once
    // one bad second is another program or a hard corner. two in a row are too much
    const heavy=late>.12&&(g>time*.86||s>time*.85);this.bad=heavy?(this.bad||0)+1:0;if(heavy&&this.bad<2)return false;
    if(heavy){this.calm=this.bad=0;this.block=this.t+(this.back=min(60,(this.back||4)*2));this.wait=this.t+1.5;
      if(s>time*.85&&s>g){if(this.i<r.length-1)this.i++;else this.floor++}
      else{const k=max(this.lo,min(this.scale*.93,this.fits(g,this.scale,time*.78)));if(this.scale>this.lo*1.01&&(k>this.lo*1.01||this.i>=r.length-1))this.scale=k;else if(this.i<r.length-1){this.i++;this.scale=min(1,this.hi,max(this.lo,this.fits(g,old,1000/r[this.i]*.75)))}else this.floor++}
      return abs(this.scale-old)>.005}
    // room to spare, for some seconds on end: larger again, then more. what failed before is not tried again at once
    if(late<.05&&g>0&&g<time*.66&&s<time*.6){this.calm=(this.calm||0)+1;if(this.calm>=4&&this.t>(this.block||0)){this.calm=0;this.wait=this.t+2;
        if(this.i>0){const t2=1000/r[this.i-1],k=min(this.scale,this.fits(g,this.scale,t2*.78));if(s<t2*.6&&k>=max(this.lo,min(this.scale,1)*.8)){this.i--;this.scale=k;return abs(k-old)>.005}}
        if(this.scale<this.hi*.99){this.scale=min(this.hi,this.scale*1.12,this.fits(g,this.scale,time*.76));return abs(this.scale-old)>.005}}}
    else this.calm=0;return false}
}
