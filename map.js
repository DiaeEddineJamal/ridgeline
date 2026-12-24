// The map in the corner: the road ahead, always turned so that ahead is up. The whole road is drawn once, after that it is only moved and turned, which costs next to nothing.
// The bends ahead say whether one is too fast for them: orange when they want a slide at this speed, red and thicker when not even a slide will hold.
import {FINISH,place} from './world.js';
const AHEAD=205,BEHIND=38;   // metres of road above and below the rider
const SLIDE=9,LOST=14.5;   // turning force, m/s2, above which carving slips, and a slide too (see grip in game.js)
export class RoadMap{
  constructor(box,path){this.box=box;this.path=path;const el=(t,c)=>{const e=document.createElement(t);e.className=c;return e};
    this.land=el('div','land');this.road=document.createElement('canvas');this.land.append(this.road);this.cars=[0,1,2].map(()=>{const e=el('i','car');this.land.append(e);return e});
    this.mates=[0,1,2,3,4].map(()=>{const e=el('i','car mate');e.hidden=true;this.land.append(e);return e});this.me=el('b','me');this.svg=document.createElementNS('http://www.w3.org/2000/svg','svg');this.road.after(this.svg);box.append(this.land,this.me);
    this.svgs=[];this.plot();
    // how far the person has come on their best ride so far
    this.far=document.createElementNS('http://www.w3.org/2000/svg','line');this.far.setAttribute('class','far');this.svg.append(this.far);
    this.fit();addEventListener('resize',()=>this.fit())}
  // the road as it lies. closed to a ring, the tunnels belong to it, each with some of what comes behind them, so that nothing changes on the map either where its end becomes its beginning
  plot(){const{path}=this,q=path.ring;this.ring=!!q;const P=[],a=this.s0=q?q.first-46:0,z=q?q.out+212:path.len;for(const b of this.bends||[])b.e.remove();for(let s=a;s<z;s+=2)P.push([...place(path,s,0),Math.abs(path.at(s).k)]);this.P=P;
    // every bend sharp enough to matter: where it starts and ends, how tight it gets
    this.bends=[];let b=null;for(let i=0;i<P.length;i++){const k=P[i][3];if(k>1/90&&(q||a+i*2<FINISH)){if(!b)this.bends.push(b={a:i,b:i,k:0,lv:0,e:null});b.b=i;b.k=Math.max(b.k,k)}else b=null}
    for(const b of this.bends){b.e=document.createElementNS('http://www.w3.org/2000/svg','polyline');this.svg.append(b.e)}
    this.x0=Math.min(...P.map(p=>p[0]))-20;this.y1=Math.max(...P.map(p=>p[1]))+20;this.w=Math.max(...P.map(p=>p[0]))+20-this.x0;this.h=this.y1-Math.min(...P.map(p=>p[1]))+20}
  // draw the road for the panel's present size
  fit(){const H=this.box.clientHeight||260,W=this.box.clientWidth||200,k=this.k=H/(AHEAD+BEHIND),q=Math.min(2,devicePixelRatio||1,Math.sqrt(4e6/(this.w*this.h))/k),   // a long road makes a large picture: never more than 16 MB of it
    c=this.road,P=this.P;this.cx=W/2;this.cy=H*AHEAD/(AHEAD+BEHIND);this.me.style.transform=`translate(${this.cx}px,${this.cy}px)`;
    c.width=Math.ceil(this.w*k*q);c.height=Math.ceil(this.h*k*q);c.style.width=c.width/q+'px';c.style.height=c.height/q+'px';const g=c.getContext('2d'),X=p=>(p[0]-this.x0)*k*q,Y=p=>(this.y1-p[1])*k*q,line=(a,b,w,col)=>{g.lineWidth=w*q;g.strokeStyle=col;g.beginPath();g.moveTo(X(a),Y(a));g.lineTo(X(b),Y(b));g.stroke()};
    g.lineCap=g.lineJoin='round';const wide=H*.028;for(let i=1;i<P.length;i++)line(P[i-1],P[i],wide+H*.02,'#0b0f15b0');
    for(let i=1;i<P.length;i++)line(P[i-1],P[i],wide,'#fff7e8');
    this.svg.setAttribute('width',c.width/q);this.svg.setAttribute('height',c.height/q);for(const b of this.bends){b.e.setAttribute('points',P.slice(b.a,b.b+1).map(p=>`${(X(p)/q).toFixed(1)},${(Y(p)/q).toFixed(1)}`).join(' '));b.e.style.setProperty('--w',(wide*1.06).toFixed(1)+'px')}
    // the finish: a bar across the road
    if(this.open){this.far.style.display='none';return}
    const a=place(this.path,FINISH,-14),b=place(this.path,FINISH,14);g.lineCap='butt';line(a,b,H*.024,'#fff');this.mark(this.best||0)}
  // open: a ride without a finish has no bar across the road
  finish(on){if(!this.open===on&&this.ring===!!this.path.ring)return;this.open=!on;this.plot();this.fit()}
  mark(s){this.best=s;const e=this.far;e.style.display=s?'':'none';if(!s)return;const k=this.k,a=place(this.path,s,-13),b=place(this.path,s,13);for(const[n,v]of[['x1',a[0]-this.x0],['y1',this.y1-a[1]],['x2',b[0]-this.x0],['y2',this.y1-b[1]]])e.setAttribute(n,(v*k).toFixed(1))}
  set(g){const{k,path}=this,p=place(path,g.s,g.u),h=path.at(g.s+12).h;
    this.land.style.transform=`translate(${this.cx}px,${this.cy}px) rotate(${(-h).toFixed(4)}rad) translate(${((this.x0-p[0])*k).toFixed(2)}px,${((p[1]-this.y1)*k).toFixed(2)}px)`;
    // a level is left again only a little below the speed that reached it, so that nothing flickers
    for(const b of this.bends){let lv=0;if(g.s<this.s0+b.b*2){const need=g.v*g.v*b.k;lv=need>LOST*(b.lv>1?.94:1)?2:need>SLIDE*(b.lv>0?.94:1)?1:0}if(lv!==b.lv){b.lv=lv;b.e.setAttribute('class',['','warm','hot'][lv])}}
    this.mates.forEach((e,i)=>{const m=g.mates[i];e.hidden=!m||m.gone||Math.abs(m.gap)>AHEAD;if(!e.hidden){const c=place(path,m.r.s,m.r.u*1.4);e.style.transform=`translate(${((c[0]-this.x0)*k).toFixed(2)}px,${((this.y1-c[1])*k).toFixed(2)}px)`}});
    const l=g.traffic.list.filter(q=>!q.parked);this.cars.forEach((e,i)=>{const q=l[i];if(!q){e.hidden=true;return}const c=place(path,q.s,q.u*1.4);e.hidden=false;e.style.transform=`translate(${((c[0]-this.x0)*k).toFixed(2)}px,${((this.y1-c[1])*k).toFixed(2)}px)`});}
}
