// The camera close behind the rider on snow, for whoever rather sees him than looks through his eyes (C). Low and near: three metres behind him, a little over his hip, so that the snow he rides through is right there. He stands in the lower third, the horizon hardly tips.
// Everything is kept as a place beside him and not in the world, so speed alone never pulls it away from him: only what changes is followed with some weight. eyes.js puts it into the picture
import {clamp,mix,sst,cross,nrm,add,mul} from './world.js';
const {sin,cos,atan,atan2,tan,tanh,max,abs,exp,PI}=Math,TAU=2*PI,near=a=>a-TAU*Math.round(a/TAU);
// BACK, UP: how far behind and how high over the snow, metres, riding and under the wing. LOW: how far below the middle of the picture his hips are, 1 is the edge. WIDE: degrees, slow and fast
const BACK=[2.75,5.6],UP=[1.3,2.3],LOW=.32,WIDE=[74,86];
export class Near{
  constructor(){this.fresh()}
  fresh(){this.on=false}
  see(v,e,dt,tall){const k=a=>1-exp(-a*max(dt,0)),P=v.r.P,t=this;if(!t.on)Object.assign(t,{on:true,h:e.h,z:e.z,lean:e.bank,wing:e.wing,y:P[2],vy:0,fov:WIDE[0],roll:0});
    // behind the way he goes. it comes round after him, sooner the harder he turns
    t.h+=near(e.h+.10*e.bank-t.h)*k(6.5);t.z+=(clamp(e.z,-.75,.35)-t.z)*k(e.air?2.2:4.5);t.lean+=(e.bank-t.lean)*k(5);t.wing+=(e.wing-t.wing)*k(1.8);
    // his height: along the slope without delay, but a landing or a bump goes through him first and through the camera after
    {const w=9,d=P[2]-t.y;if(abs(d)>6){t.y=P[2];t.vy=0}t.y+=e.up*dt;const x=P[2]-t.y;t.vy+=(w*w*x-2*.95*w*t.vy)*dt;t.y+=t.vy*dt}
    const back=mix(BACK[0],BACK[1],t.wing)+.35*sst(15,40,e.v)+.18*abs(t.lean),up=mix(UP[0],UP[1],t.wing)-.12*e.tuck,S=sin(t.h),C=cos(t.h),out=-.42*tanh(t.lean*1.1),rise=-tan(t.z)*back;
    // a little to the outside of the turn, so that one sees past him to where he goes
    const y=P[2]+clamp(t.y-P[2],-.9,.9),c=[P[0]-S*back+C*out,P[1]-C*back-S*out,y+max(rise,-.3)+up];
    // aimed so that he keeps his place in the lower third, however steep it is
    const T=tan(WIDE[0]*PI/360)*.5625,down=atan2(c[2]-(y+.75),back),z=-down+atan(LOW*T*mix(1,.25,t.wing)),q=t.h+.05*t.lean;
    t.roll+=(clamp(.16*e.bank,-.13,.13)-t.roll)*k(5);t.fov+=(mix(WIDE[0],WIDE[1],sst(10,42,e.v))-t.fov)*k(2);
    const F=[sin(q)*cos(z),cos(q)*cos(z),sin(z)],R0=[cos(q),-sin(q),0],U0=cross(R0,F),a=cos(t.roll),b=sin(t.roll),R=nrm(add(mul(R0,a),mul(U0,-b)));return{c,F,R,U:cross(R,F),fov:2*atan(tan(t.fov*PI/360)*Math.min(1,tall*1.1))*360/TAU}}
}
