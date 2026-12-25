// The one lean of a rider on snow. A key, a stick or a thumb only says how far over he shall lean; a spring takes him there, and board, body and picture all follow this same spring. So left to right is one movement: nobody of them starts later than the others or swings on alone.
// The spring and the order of things (key, lean, heading, grip) after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission. The numbers are ours
// A person is no switch: he has to roll some seventy kilos over the board, up from one edge and down onto the other. ROLL: how much of the whole lean he asks of himself in a second, onto an edge and back off it (Will). so a short tap is a small turn, a held key a full one, and from edge to edge takes him about three quarters of a second
const {exp,sin,cos,sqrt,atan2,min,max,abs,sign}=Math,W=15,Z=.98,G=9.81,ROLL=[2.9,4.4];
// what he wants to do, made out of what the hands say. fast: 0 to 1, the faster he goes the heavier it gets
export class Will{
  constructor(x=0){this.x=x}
  step(to,dt,fast=0){const k=1.12-.24*fast;let d=dt,x=this.x;
    // off the old edge first, then onto the new one
    if(x&&x*to<=0||abs(to)<abs(x)){const end=x*to>0?to:0,r=ROLL[1]*k,t=min(d,abs(x-end)/r);x+=sign(end-x)*r*t;d-=t;if(abs(x-end)<1e-9)x=end}
    if(d>0&&x!==to){const r=ROLL[0]*k*d;x=abs(to-x)<=r?to:x+sign(to-x)*r}return this.x=x}
}
export class Lean{
  // x: how far over, -1 to 1. v: how fast that changes, a second
  constructor(x=0,v=0){this.x=x;this.v=v}
  // worked out exactly and not in small steps, so it is the same at every number of pictures a second
  step(to,dt,w=W){const d=this.x-to,q=w*sqrt(1-Z*Z),e=exp(-Z*w*dt),c=cos(q*dt),s=sin(q*dt)/q,v=this.v;this.x=to+e*(d*c+(v+Z*w*d)*s);this.v=e*(v*c-(Z*w*v+w*w*d)*s);return this.x}
}
// an edge gives way softly before it has given all it can. a hard stop there is felt as a jolt in every turn
export const firm=(q,most)=>q/sqrt(sqrt(1+(q/most)**4));
// how far he leans with all of the steering, radians: as far as the edge can hold at this speed. go: the sideways force he would turn with, m/s2
export const reach=(go,most)=>atan2(min(go,most),G);
