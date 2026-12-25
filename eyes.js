// Through his own eyes: on a run with a cliff the picture moves into the rider's head just before the edge, stays there under the wing, and goes back out behind him once he rides on the snow again.
// game.js says how far in it is (want), main.js, which knows where his head is, puts the camera there (Eyes)
import {RUN,drop,clamp,mix,sst,cross,nrm,add,mul,dot} from './world.js';
import {tillLip} from './flights.js';
import {spin,spun,calmed} from './wing.js';
const {sin,cos,atan2,asin,max,min,abs,exp,PI}=Math;
// seconds: before the edge it begins, how long the way in and the way out take, how long he rides on before the way out begins
const SOON=.62,IN=.60,STAY=.55,OUT=1.15,WIDE=92;
// how far in, 0 to 1. g: the ride. was: the same a moment ago
export const want=(g,was,dt)=>{if(!RUN.LIP)return 0;const before=!g.crash&&g.v>6&&tillLip(g.s,g.v)>-SOON,on=!g.crash&&!g.done&&(before||g.wing||g.kite&&g.kite.t<STAY||g.shed&&!g.shed.plain&&g.shed.t<STAY);return clamp(was+(on?dt/IN:-dt/(g.crash?.30:OUT)),0,1)};
// where he looks, up or down from the way he flies, seconds since the edge: over the edge, down into the valley, up at the wing while it opens, and out over the land
const LOOK=[[-.7,-.12],[-.1,-.30],[.35,-.62],[.75,-.50],[1.02,-.34],[1.30,.18],[1.58,.98],[1.86,.92],[2.30,-.05],[2.9,-.42]];
const along=(l,t)=>{if(t<=l[0][0])return l[0][1];for(let i=1;i<l.length;i++)if(t<=l[i][0]){const x=(t-l[i-1][0])/(l[i][0]-l[i-1][0]);return mix(l[i-1][1],l[i][1],x*x*(3-2*x))}return l.at(-1)[1]};
// what the ride tells about it, for the picture
export const gaze=g=>{const F=g.wing,w=g.cam.eye;if(!w)return null;const e=tillLip(g.s,g.v),t=F?F.t:e>-1.5?e:9,off=g.kite?g.kite.t:g.shed?g.shed.t:9,near=F&&t>2.5?1-sst(1,9,g.y+drop(g.s)):0;
  return{w:sst(0,1,w),flip:spin(g),nod:F?.quick?mix(-.16,-.34,sst(0,.6,F.age))+.05*F.brake-.13*F.dive+.12*near:F||t<0?along(LOOK,t)+(F?(.05*F.brake-.13*F.dive)*sst(2,3,t)+.14*near:0):mix(-.19,-.12,sst(0,.6,off)),side:F?F.bank*sst(1.8,2.6,t):0,hit:g.cam.hit||0,t}};
export class Eyes{
  constructor(){this.p=null;this.f=null;this.u=null}
  // v: what is shown now. head: where his eyes are on him (right, ahead, up from his feet, in the metres of his body), as he was drawn last
  see(v,head,dt,tall){const e=v.look;if(!e||!head){this.p=this.f=this.u=null;return v.c}const c=v.c,k=a=>1-exp(-a*max(dt,0));let r=v.r;
    // the neck takes the small shocks out of it
    this.p=this.p?this.p.map((x,i)=>x+(head[i]-x)*k(i===2?16:20)):head.slice();const P=add(add(add(r.P,mul(r.r,this.p[0])),mul(r.f,this.p[1])),mul(r.up,this.p[2]));
    r=spun(r,e.flip,-1);   // in a roll or a loop he looks as if he were not turning, and the whole picture is turned at the end
    // the way he flies, turned a little into the bend. he keeps his head a good part of the way upright while the wing leans, and hardly nods along with his swings
    const h=atan2(r.f[0],r.f[1])+.30*e.side,z=.45*asin(clamp(r.f[2],-1,1))+e.nod+.02*e.hit*sin(e.t*41),F=[sin(h)*cos(z),cos(h)*cos(z),sin(z)],up=nrm(add(mul(r.up,.68),[0,0,.32]));
    if(!this.f)this.f=F;else this.f=nrm(this.f.map((x,i)=>x+(F[i]-x)*k(11)));if(!this.u)this.u=up;else this.u=nrm(this.u.map((x,i)=>x+(up[i]-x)*k(9)));
    const w=e.w,at=c.c.map((x,i)=>mix(x,P[i],w)),g=nrm(add(mul(c.F,1-w),mul(this.f,w))),U0=nrm(add(mul(c.U,1-w),mul(this.u,w))),R=nrm(cross(g,U0)),U=cross(R,g);
    // as wide as a look through goggles. a narrow window shows less to the sides and not more above
    const wide=2*Math.atan(Math.tan(WIDE*PI/360)*min(1,tall))*180/PI;const[R_,U_,g_]=calmed(e.flip,R,U,g);return{...c,c:at,R:R_,U:U_,F:g_,fov:2*Math.atan(mix(Math.tan(c.fov*PI/360),Math.tan(wide*PI/360),w))*180/PI}}
}
// for the shaders of his body: what lies round the eye itself is not drawn, or one would look at the inside of his helmet
export const hollow=s=>{const a='@fragment fn fs(o:VO,@builtin(front_facing) ff_:bool)->FO{';if(s.split(a).length!==2)throw new Error('eyes: the shader of his body has changed');return s.replace(a,()=>a+'let me_=distance(F.cam.xyz,o.w);if(me_<select(select(.17,.24,o.id==5u),.42,o.id==4u)){discard;}')};
