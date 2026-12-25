// The one lean of a rider on snow. A key, a stick or a thumb only says how far over he shall lean; he makes up his mind (Will), and a weight on a spring takes him there (Lean). Board, body, turn and picture all follow this one lean, so left to right is one movement: nobody of them starts later than the others or swings on alone.
// The order of things (key, lean, heading, grip) after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission. The numbers are ours
// A person is no switch: he has to roll some seventy kilos over the board, up from one edge and down onto the other. Two soft things one after the other begin without a jerk, are quickest half way and arrive without one, however the keys are hit. no steady roll and no stop: that is what makes it feel like weight on snow
const {exp,sin,cos,sqrt,atan2,min,max,abs}=Math,G=9.81,sst=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// MIND: how soon he wants what the hands ask for, onto an edge and off it, a second. HEAVY: how quick the weight on the spring is, slow and fast, a second: at speed everything he does has to go against more. Z: it runs over its aim by a hair and settles, as a body does
const MIND=[9.5,11],HEAVY=[9.0,6.3],Z=.84;
export const heavy=v=>HEAVY[0]+(HEAVY[1]-HEAVY[0])*sst(5,20,v);
export class Will{
  constructor(x=0){this.x=x}
  step(to,dt){return this.x=to+(this.x-to)*exp(-MIND[abs(to)<abs(this.x)||to*this.x<0?1:0]*dt)}
}
// a key is on or off and no thumb on a stick. a short press is a small turn, and the longer it is held the more he lays himself into it: three quarters at once, all of it after a good second. t: how long it has been held
export const deepen=t=>.72+.28*sst(.25,1.2,t);
export class Lean{
  // x: how far over, -1 to 1. v: how fast that changes, a second
  constructor(x=0,v=0){this.x=x;this.v=v}
  // worked out exactly and not in small steps, so it is the same at every number of pictures a second
  step(to,dt,w=HEAVY[1],z=Z){const d=this.x-to,q=w*sqrt(1-z*z),e=exp(-z*w*dt),c=cos(q*dt),s=sin(q*dt)/q,v=this.v;this.x=to+e*(d*c+(v+z*w*d)*s);this.v=e*(v*c-(z*w*v+w*w*d)*s);return this.x}
}
// an edge gives way softly before it has given all it can. a hard stop there is felt as a jolt in every turn
export const firm=(q,most)=>q/sqrt(sqrt(1+(q/most)**4));
// how far he leans with all of the steering, radians: as far as the edge can hold at this speed. go: the sideways force he would turn with, m/s2
export const reach=(go,most)=>atan2(min(go,most),G);
