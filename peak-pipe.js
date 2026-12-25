// Where the snow rises to both sides like a pipe, or falls away from the crest of a ridge (RUN.across, peak-mount.js): the ride follows it. Up the wall it carries him, and down again it gives back what it took
import {RUN,sst,profile} from './world.js';
import {Carve,snowy} from './carve.js';
const {hypot,abs,max,sin,cos,exp}=Math,G=9.81,unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// how high it is under him and how steep across. beyond the edge of what one rides on, the lie of the land says it (carve.js, bank)
const under=g=>{if(!RUN.across||!snowy(g))return null;const H=3.75+RUN.wider(g.s),u=max(-H,Math.min(H,g.u)),q=RUN.across(g.s,u);return q[0]||q[1]?q:null};
// beyond the edge of the piste, where a wall or a bank stands: how steep it goes up from him outward. there nothing holds him but his speed: what he climbs he loses
const wall=g=>{if(!snowy(g))return 0;const H=3.75+(RUN.wider?.(g.s)||0),o=g.u<0?-1:1;return g.u*o>H?o*Math.min(3.5,max(0,(profile(g.s,g.u+o*.2)-profile(g.s,g.u))/.2)):0};
export const piped=Ride=>{
  const root=Ride.prototype.root;Ride.prototype.root=function(){const q=root.call(this),b=under(this);if(!b||this.fall)return q;const[h,t]=b;q.P=[q.P[0],q.P[1],q.P[2]+h];
    // the board lies on the slope as it is there. in the air it comes level again, the higher he is the more
    const k=1-sst(.1,1.6,this.y||0),p=this.path.at(this.s),R=[cos(p.h),-sin(p.h),0],n=unit([q.up[0]-R[0]*t*k,q.up[1]-R[1]*t*k,q.up[2]]),r=unit(cross(q.f,n)),f=cross(n,r);return{...q,r,f,up:n,m:new Float32Array([...r,0,...f,0,...n,0,...q.P,1])}};
  // the slope across pulls him back to the middle, as any slope pulls down. the edge takes most of it while he steers into the wall
  const force=Carve.prototype.force;Carve.prototype.force=function(g,dt,steer,held,p,flies){const a=force.call(this,g,dt,steer,held,p,flies),b=!flies&&under(g),c=flies?0:wall(g);if(!b&&!c)return a;const t=b?b[1]/hypot(1,b[1]):0,v=max(g.v,3),pull=-G*(t*(1-.45*abs(steer))+1.15*c)/v*dt;this.way+=pull;this.yaw+=pull*.9;return(v*sin(this.way)-g.vu)/dt};
};
