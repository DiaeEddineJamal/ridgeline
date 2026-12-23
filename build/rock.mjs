// Rock walls beside the new road. Each is a run of the old walls laid along it again: cross-sections, each kept as what it differs from the ground profile() gives there, and put on the profile here. So beds, joints and colours are those of the old ones, while height and foot follow the new road.
const {sin,cos,hypot,floor,round,min,max,abs}=Math;
export function rocks({path,N,run,J,B,W}){const sh=run.shape,{sst,mix,clamp}=W,M={},w0=W.RHW+.35;
  for(const[k,o]of[['R',1],['L',-1]]){const m=J.mesh['rock'+k];M[o]={V:new Float32Array(B,m.off,m.n*12),C:m.grid.cols,R:m.grid.rows,ds:m.grid.ds}}
  // one row of an old wall: how far from the road, how high over it, over the profile, colour of the bed, and which way it faces is found anew
  const row=(o,r)=>{const m=M[o],p=path.at(N+r*m.ds),f=w0+sh.FOOT(N+r*m.ds,o),l=[];let top=-9;for(let c=0;c<m.C;c++){const i=(r*m.C+c)*12,u=abs((m.V[i]-p.x)*cos(p.h)-(m.V[i+1]-p.y)*sin(p.h)),z=m.V[i+2]-p.z;top=max(top,z);l.push([u-f,z-W.profile(N+r*m.ds,o*u),m.V[i+8]])}return{l,top}};
  // where the old ones stand, without their ends
  const runs=[];for(const o of[1,-1]){let a=-1;for(let r=0;r<=M[o].R;r++){const on=r<M[o].R&&row(o,r).top>-2.5&&r*M[o].ds<1500;if(on&&a<0)a=r;if(!on&&a>=0){const x=a?a+26:0,y=r-27;if(y-x>70)runs.push({o,a:x,b:y,used:0});a=-1}}}
  // where one is wanted
  const want={};for(const o of[1,-1]){const l=[];let a=-1;for(let s=0;s<=N;s+=2){const on=sh.rock(s,o)>.43;if(on&&a<0)a=s;if((!on||s===N)&&a>=0){if(l.length&&a-l.at(-1)[1]<16)l.at(-1)[1]=s;else l.push([a,s]);a=-1}}want[o]=l.filter(q=>q[1]-q[0]>24)}
  // how much of a wall there is: its ends rise out of the ground over some metres
  const pres=(s,o)=>{let v=0;for(const[a,b]of want[o])v=max(v,(a<=0?1:sst(a-1,a+11,s))*(b>=N-1?1:sst(b+1,b-11,s)));return v};
  // the ground stands back behind the rock
  const back=(s,o,u)=>{const p=s>N?0:pres(s,o);if(!p)return 0;const d=u-w0-sh.FOOT(s,o),c=sh.brow(s,o)/sh.bank(s,o).steep;return p*3.6*sst(0,1.6,d)*(1-sst(c*.8,c+4.5,d))};
  const strips=(over)=>{const S={},wall={};for(const[k,o]of[['R',1],['L',-1]]){const ds=M[o].ds,C=M[o].C,rows=round(N/ds)+1,V=new Float32Array(rows*C*12),src=new Array(rows);
      for(const[a,b]of want[o]){const ra=max(0,round((a-3)/ds)),rb=min(rows-1,round((b+3)/ds)),n=rb-ra+1;let q,from,dir;
        // the one that runs into an old wall is that wall again, backwards from its first row
        const first=runs.find(r=>r.o===o&&r.a===0);if(b>=N-1&&first){q=first;from=0;dir=1;const L=q.b-q.a;for(let r=rb;r>=ra;r--){const t=(rb-r)%(2*L);src[r]=[q.o,q.a+(t>L?2*L-t:t)]}q.used+=n;continue}
        q=runs.reduce((x,y)=>{const f=z=>z.used/(z.b-z.a)+2*max(0,n/(z.b-z.a)-1)+(z.o===o?0:.15);return f(y)<f(x)?y:x});const L=q.b-q.a;from=round((ra*7919)%max(1,L-min(n,L-1)));for(let r=ra;r<=rb;r++){const t=(from+r-ra)%(2*L);src[r]=[q.o,q.a+(t>L?2*L-t:t)]}q.used+=n}
      let way=2,px=null;for(let r=0;r<rows;r++){const s=r*ds,p=path.at(s),f=w0+sh.FOOT(s,o),h=pres(s,o),e=src[r]&&h>0?row(...src[r]).l:null,fx=p.x+cos(p.h)*o*f,fy=p.y-sin(p.h)*o*f;if(px)way+=hypot(fx-px[0],fy-px[1]);px=[fx,fy];
        for(let c=0;c<C;c++){let u=f+.8*c/(C-1),z=-3,t=.5;if(e){u=max(w0+.25,f+e[c][0]);t=e[c][2];z=W.profile(s,o*u)+e[c][1];const q=sst(C*.66,C-1,c);if(q)z=mix(z,min(z,over(s,o,u)-p.z-.35*q),q);z-=(1-h)*max(0,z+1.5)}
          V.set([p.x+cos(p.h)*o*u,p.y-sin(p.h)*o*u,p.z+z,0,0,1,s,o*u,t,way],(r*C+c)*12)}}
      const at=(r,c)=>{const i=(clamp(r,0,rows-1)*C+clamp(c,0,C-1))*12;return[V[i],V[i+1],V[i+2]]};for(let r=0;r<rows;r++)for(let c=0;c<C;c++)V.set(W.nrm(W.cross(W.sub(at(r,c+1),at(r,c-1)),W.sub(at(r+1,c),at(r-1,c))).map(x=>x*o)),(r*C+c)*12+3);
      // the last metres go over into the old one's first row
      const O=new Float32Array(B,J.mesh['rock'+k].off,C*12),z0=(rows-1)*C*12,d=Array.from({length:C},(_,c)=>[0,1,2].map(j=>O[c*12+j]-V[z0+c*12+j]));for(let r=rows-1;r>rows-1-round(12/ds);r--){const w=sst(N-12,N,r*ds);for(let c=0;c<C;c++)for(let j=0;j<3;j++)V[(r*C+c)*12+j]+=d[c][j]*w}for(let c=0;c<C;c++)for(let j=3;j<6;j++)V[z0+c*12+j]=O[c*12+j];
      S['rock'+k]={V,C,rows,ds,flip:o<0?1:0,o,way:way-O[9]};
      // how far off the rock is, for whoever slides into it: its closest point between shin and head
      wall[k]=Array.from({length:N/2},(_,i)=>{let m=99;for(let r=max(0,(i*2-1)/ds);r<=min(rows-1,(i*2+1)/ds);r++){const p=path.at(r*ds);for(let c=0;c<C;c++){const j=(r*C+c)*12,z=V[j+2]-p.z;if(z>.15&&z<1.9)m=min(m,abs(V[j+7]))}}return+m.toFixed(2)})}
    return{S,wall}};
  return{strips,back,pres,want,runs}}
