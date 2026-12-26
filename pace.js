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
// what each number below is for: FULL a picture that takes more of its time than this comes late now and then. GOAL what is aimed at after that. ROOM below this there is time for more
const FULL=.87,GOAL=.77,ROOM=.70,STILL=.34;   // STILL: about a third of the card's time does not depend on the size
export class Pace{
  constructor({min:lo,max:hi,cap}){this.lo=lo;this.hi=hi;this.cap=cap||TOP;this.scale=min(1,hi);this.period=1/60;this.i=0;this.gaps=[];this.l=[];this.wait=0;this.floor=0;this.t=0;this.longer=0;this.roof=hi;this.shut=[];this.back=[];this.worst=0}
  get rates(){return ratesOf(this.period,this.cap)}
  get rate(){const r=this.rates;return r[min(this.i,r.length-1)]}
  // what a picture would cost at size 1, from the last second
  get whole(){return this.g/(STILL+(1-STILL)*this.scale**2)}
  // every refresh of the screen. a busy script leaves refreshes out, and then all gaps look twice or three times as long: a longer beat is believed only when hardly any gap is as short as before, twice in a row. with a wrong beat the ride itself went on in uneven steps
  refresh(d){if(d>0&&d<.1){this.gaps.push(d);if(this.gaps.length>=90){const a=this.gaps.sort((x,y)=>x-y),p=periodOf(a),few=a[4];this.gaps=[];if(abs(p/this.period-1)<=.06){this.longer=0;return}
    if(p>this.period&&(few<this.period*1.3||++this.longer<2))return;this.longer=0;const old=this.rate;this.period=p;this.shut=[];this.back=[];this.i=max(0,this.rates.findIndex(r=>r<=old*1.25))}}}
  // where to begin. ms: what a picture costs the card at size 1. script: ms of the script, which works beside the card and not after it
  begin(ms,script=0){const r=this.rates;this.i=r.length-1;this.scale=min(1,this.hi);this.roof=this.hi;for(let i=0;i<r.length;i++){const T=1000/r[i],k=this.fits(ms,1,T*GOAL);if((k>=max(this.lo*.94,.70)||k>=this.lo&&i===r.length-1)&&(script<T*FULL||i===r.length-1)){this.i=i;this.scale=max(this.lo,min(k,1,this.hi));break}if(i===r.length-1)this.scale=this.lo}return this}
  // the size at which a picture that takes ms at size k takes want
  fits(ms,k,want){const still=ms*STILL/(STILL+(1-STILL)*k*k),q=(want-still)/max(ms-still,1e-3);return q>0?k*Math.sqrt(q):0}
  // after every picture. real: seconds since the last one, gpu, script: ms. answers true when the size has changed
  // a size that changes shows, and so does a pace that changes. so both go down when they must and up only once in a while, in one step instead of many, and never again to where it was too much: a size as long as the pace stays, a pace for a minute and a half, then for six
  drawn(real,gpu,script){this.t+=real;if(real>.25){this.l.length=0;return false}this.l.push([real,gpu,script]);const n=ceil(this.rate);if(this.l.length<n)return false;
    const l=this.l,time=1000/this.rate,late=l.filter(q=>q[0]>1/this.rate+this.period*.6).length/l.length,g=at(l.map(q=>q[1]),.6),s=at(l.map(q=>q[2]),.5);this.l=[];this.g=g;this.s=s;this.late=late;this.worst=max(this.worst*.993,this.whole);
    if(this.t<this.wait)return false;const r=this.rates,old=this.scale,to=k=>{this.scale=k;return abs(k-old)>.005};
    // too much. the card: smaller pictures first, then fewer. the script: size does not help it, so fewer at once
    // one bad second is another program or a hard corner. two in a row are too much
    const heavy=late>.12&&(g>time*FULL||s>time*FULL);this.bad=heavy?(this.bad||0)+1:0;if(heavy&&this.bad<2)return false;
    if(heavy){this.calm=this.bad=0;this.wait=this.t+1.5;const slower=k=>{this.shut[this.i]=this.t+(this.back[this.i]=min(900,(this.back[this.i]||22)*4));this.i++;return to(k)};
      if(s>time*FULL&&s>g){if(this.i<r.length-1)return slower(old);this.floor++;return false}
      const k=max(this.lo,min(old*.95,this.fits(g,old,time*GOAL)));this.roof=max(this.lo,min(this.roof,old*.97));if(old>this.lo*1.01&&(k>this.lo*1.01||this.i>=r.length-1))return to(k);
      if(this.i<r.length-1){const T=1000/r[this.i+1];this.roof=this.hi;return slower(min(1,this.hi,max(this.lo,this.fits(g,old,T*GOAL))))}this.floor++;return false}
    // room to spare, for some seconds on end: more pictures first, even if they have to be a little smaller, then larger ones
    // with this much room a late one is another program's doing
    if(late<(g<time*.55?.4:.06)&&g>0&&s<time*ROOM){this.calm=(this.calm||0)+1;if(this.calm<5)return false;
      if(this.i>0&&this.t>(this.shut[this.i-1]||0)){const T=1000/r[this.i-1],k=min(old,this.fits(this.worst,1,T*GOAL)),quick=s*(.5+.5*r[this.i]/r[this.i-1]);   // half of the script follows the time that has gone by, the other half comes with every picture
        if(quick<T*ROOM&&k>=max(this.lo*.94,r[this.i]<55?.70:min(old,1)*.85)){this.calm=0;this.wait=this.t+2;this.i--;this.roof=this.hi;return to(max(this.lo,k))}}
      // as large as the hardest place of the last minutes allows, not as the easy one he is at now. larger than the picture itself only where the pace is a quick one already, and with much room: that is a luxury
      if(g<time*ROOM&&this.calm>=7){const k=min(r[this.i]<55?1:this.hi,this.roof,max(min(1,this.fits(this.worst,1,time*GOAL)),this.fits(this.worst,1,time*.62)));if(k>old*1.12||k>old*1.03&&k>=min(1,this.hi)*.999&&old<1){this.calm=0;this.wait=this.t+20;return to(k)}}}
    else this.calm=0;return false}
}
