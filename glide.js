// The flight under the wing, for runs that have a cliff (RUN.LIP, from where he flies, RUN.LAND, where line and ground meet again): what the air does to him, step by step, and a pilot for whoever rides by himself
import {RUN,drop,clamp,mix,sst} from './world.js';
import {flights} from './flights.js';
const {sin,cos,abs,sign,min,max,sqrt,hypot,atan2,PI}=Math,ends=s=>(flights().findLast(f=>f.lip<=s)||{}).land??RUN.LAND;
const G=9.81,OPEN=[.55,1.5],BANK=.80,SIDE=.30,HALF=25;
//            neutral  dive   brake
const CL=[.0190,.0125,.0300],CD=[.0056,.0050,.0090],DAMP=1.3,MOST=1.4*G,BODY=.0012;   // steady: neutral 20.8 m/s along, 7.4 down, dive 23.8 and 11.8, brake 16.7 and 5.7. MOST: no more pull than this
export const start=(v,w,t=0)=>({t,w,bank:0,dive:0,brake:0,open:t>OPEN[1]?1:0,open0:t>OPEN[1]?1:0,roll:0,nod:0,nose:atan2(w,v)*.5,load:t>OPEN[1]?1:0});   // open: how much it carries, open0: how much of it is seen. roll, nod: how he hangs under it, nose: how it stands in the air
const ease=(x,to,r,dt)=>to+(x-to)*Math.exp(-r*dt);
// one step. r: the ride (v along, vu across, y over the line of the path). gives how hard it is pulled to the side
export const fly=(r,dt,inp,p)=>{const F=r.wing;F.t+=dt;F.open0=sst(OPEN[0]-.25,OPEN[1]-.2,F.t);F.open=sst(OPEN[0],OPEN[1],F.t)*(1-.55*sst(ends(r.s),ends(r.s)+40,r.s));F.brake=ease(F.brake,inp.slide?1:0,4,dt);F.dive=ease(F.dive,inp.tuck&&!inp.slide?1:0,3,dt);
  // near the ground the air under him carries better and holds back less, and it levels him: low is quick, and nobody touches down on the tip of his wing
  const high=r.y+drop(r.s),near=(1-sst(2.5,9,high))*F.open;F.bank=ease(F.bank,clamp(inp.steer,-1,1)*BANK*F.open*mix(.38,1,sst(.5,5,high)),mix(6,3.4,sst(.5,5,high)),dt);
  const m=l=>mix(mix(l[0],l[1],F.dive),l[2],F.brake),cl=m(CL)*F.open*(1+.12*near),cd=(m(CD)*F.open+BODY)*(1-.55*near),v=r.v,w=F.w,S=hypot(v,w),L=min(cl*S*S,MOST),D=cd*S*S,up=L*cos(F.bank);
  F.load=L/G;const dv=(-D*v-up*w)/S,dw=-G+(-D*w+up*v)/S-DAMP*F.open*(w+(m(CD)+BODY)/m(CL)*v);
  r.v=max(6,v+dv*dt);F.w=w+dw*dt;const o=sign(r.u),far=max(0,HALF-abs(r.u))*.9;if(r.vu*o>far)r.vu=ease(r.vu,far*o,6,dt);return L*sin(F.bank)-SIDE*r.vu};
export const pilot=r=>{const e=ends(r.s),a=(RUN.ARCHES||[]).find(a=>a.at>r.s-2&&a.at<e),yt=a?a.y:0,u=a?a.u:0,y=r.y+(r.vy||0)*.9,flare=!a&&r.y+drop(r.s)<2.2;
  return{steer:clamp((u-r.u)*.10-r.vu*.16,-1,1),slide:flare||y<yt-1.6,tuck:!flare&&y>yt+1.6,side:1,to:0,line:u,need:0,free:true,sure:false}};
