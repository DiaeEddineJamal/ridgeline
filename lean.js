// The one lean of a rider on snow. A key, a stick or a thumb only says how far over he shall lean; a spring takes him there, and board, body and picture all follow this same spring. So left to right is one movement: nobody of them starts later than the others or swings on alone.
// The spring and the order of things (key, lean, heading, grip) after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission. Ours is a little stiffer (196, 25 where theirs has 130, 19.5), because a board has more way to go from edge to edge than two skis
const {exp,sin,cos,sqrt,atan2,min,abs}=Math,W=14,Z=.89,G=9.81;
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
