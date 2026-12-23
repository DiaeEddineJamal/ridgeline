// The weather of a ride on the real roads. Drawn before the start from the same two numbers as cars and events, so everybody in a race with friends has the same: rain that comes up on the way and moves on again, gusts that push across the road, or neither.
// a run says in WEATHER: from: where the wind comes from, degrees from north. odds: how often each kind comes. first: that of the very first ride. gale: how hard the gusts are here
import {RUN,FINISH} from './world.js';
import {dice} from './rocks.js';
const {sin,cos,min,max,abs,floor,PI}=Math,clamp=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const KINDS={auto:['As it comes','Rain, wind or sun, different from ride to ride.'],clear:['Clear','A light breeze and a dry road.'],wind:['Windy','Gusts push you across the road. Lean into them.'],rain:['Rain','Less grip, and slides run longer.'],storm:['Storm','Rain and hard gusts together.']};
const KEY='low-sun-weather',asked=()=>{try{const q=new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)).get('weather');if(KINDS[q])return q}catch(e){}return null};
let pick=null;export const choice=()=>pick??=asked()||(()=>{try{const k=localStorage.getItem(KEY);return KINDS[k]?k:'auto'}catch(e){return'auto'}})(),choose=k=>{pick=k;try{localStorage.setItem(KEY,k)}catch(e){}};
// a smooth chance between 0 and 1 that wanders with t
const h1=i=>{const v=sin(i*127.1+11.7)*43758.5453;return v-floor(v)},wander=(t,s)=>{const i=floor(t),f=t-i,u=f*f*(3-2*f);return h1(i+s)+(h1(i+1+s)-h1(i+s))*u};
export class Weather{
  constructor(g){const W=RUN.WEATHER,r=dice(g.salt*7919+g.ride*31+977);r();const x=r(),own=g.party?'auto':choice(),odds=Object.entries(W.odds);let k=odds[0][0],a=0;const all=odds.reduce((s,o)=>s+o[1],0);for(const[n,w]of odds){if(x*all>=a)k=n;a+=w}this.kind=own!=='auto'?own:g.ride<=1&&W.first?W.first:k;
    this.seed=floor(r()*997);this.wetting=this.kind==='rain'||this.kind==='storm';const early=own==='rain'||own==='storm';
    // where the rain begins and where it has moved on, as shares of the road. somebody who has asked for rain gets it from the start
    this.a=early?-.2:.05+.10*r();this.b=this.kind==='storm'?1.3:.66+.14*r();this.gale=({clear:.0,wind:1,rain:.35,storm:1.1})[this.kind]*(W.gale||1)*(g.skill==='hard'?1.2:1);this.base=({clear:.22,wind:.50,rain:.40,storm:.62})[this.kind];this.turn=(r()-.5)*.7;
    Object.assign(this,{rain:0,cloud:0,wet:0,lens:0,side:0,head:0,st:this.base,gust:0,flash:0,W:[0,0],told:{},t:0});if(early){this.set(g.s);this.rain=this.rain_;this.cloud=this.cloud_;this.wet=this.rain*.9}else this.cloud=this.wetting?.25:0}
  set(s){const x=(s-40)/(FINISH-40),on=this.wetting?1:0,peak=this.kind==='storm'?1:.8;this.rain_=on*peak*sst(this.a,this.a+.09,x)*(1-sst(this.b,this.b+.10,x));this.cloud_=on*max(.25*(1-sst(this.b,this.b+.2,x)),sst(this.a-.09,this.a+.03,x)*(1-sst(this.b+.02,this.b+.22,x)))}
  step(dt,g){this.set(g.s);const ease=(a,b,r)=>b+(a-b)*Math.exp(-r*dt);this.t+=dt;this.rain=ease(this.rain,this.rain_,1.2);this.cloud=ease(this.cloud,this.cloud_,.7);this.wet=clamp(this.wet+dt*(this.rain>.05?.085*this.rain:-.010),0,1);this.lens=ease(this.lens,this.rain>.05?.30+.62*this.rain:0,this.rain>.05?.9:.16);
    // gusts: they swell within a second, hold, and let go. by the clock of the race, so that they are the same for all
    const t=max(0,g.time),n=wander(t*.31,this.seed),m=wander(t*1.3,this.seed+50);this.gust=this.gale*sst(.52,.84,n)*(.72+.5*m);this.st=this.base+.95*this.gust+.10*(m-.5);
    const A=(RUN.WEATHER.from+180)*PI/180+this.turn+.35*(wander(t*.11,this.seed+90)-.5),x=sin(A),y=cos(A);this.W=[x*this.st,y*this.st];const p=g.path.at(g.s),c=x*cos(p.h)-y*sin(p.h),f=x*sin(p.h)+y*cos(p.h);
    // a slope or houses on the side it comes from keep some of it off
    const up=RUN.shape?.side(g.s,c>0?-1:1)??0,lee=1-.72*sst(.06,.40,up),k=this.gust*lee;this.side=ease(this.side,clamp(c*k*k*2.3+c*k*.7,-2.6,2.6),6);this.head=ease(this.head,f*k*.9,3);
    this.flash=max(0,this.flash-dt*5);if(this.kind==='storm'&&this.rain>.5){const w=floor(t/11),at=w*11+8*h1(w+this.seed*3+7);if(this.last!==w&&t>at&&t-at<.5&&h1(w+this.seed+31)<.7){this.last=w;this.flash=1;g.events.push(['thunder',1+3*h1(w)])}}
    if(!this.told.rain&&this.rain>.25){this.told.rain=1;g.events.push(['weather','rain'])}if(!this.told.wind&&abs(this.side)>1.0){this.told.wind=1;g.events.push(['weather',this.side>0?'left':'right'])}}
  // a wet road holds less, a slide on it brakes less and pays more
  get grip(){return 1-.20*this.wet}get brake(){return 1-.34*this.wet}get pay(){return 1+.3*this.wet}
  view(){const{rain,cloud,wet,lens,W,st,gust,flash,side}=this;return{rain,cloud,wet,lens,W:[...W],st,gust,flash,side}}}
// what a run takes over. haze: how much the rain hides, a metre
export const weather={weather:g=>new Weather(g),SPRAY:1.35,rainAt:cur=>cur.wx?.rain||0,
  frame(cur){const w=cur.wx,o=new Float32Array(16),t=(cur.t||0);if(!w){const a=(RUN.WEATHER.from+180)*PI/180;o[0]=sin(a)*.22;o[1]=cos(a)*.22;return o}o.set([w.W[0],w.W[1],0,w.wet,w.cloud,w.lens,.00022*w.cloud+.0011*w.rain,w.rain]);weather.far=weather.far||[0,0];const d=weather.was===undefined?0:clamp(t-weather.was,0,.1);weather.was=t;weather.far[0]=(weather.far[0]+w.W[0]*d*.02)%100;weather.far[1]=(weather.far[1]+w.W[1]*d*.02)%100;o[8]=weather.far[0];o[9]=weather.far[1];o[11]=w.flash;return o},
  say(what,q,{snd,pop,mine,live}){if(what==='thunder'){if(live)snd.thunder?.(q);return true}if(what!=='weather')return false;if(mine)q==='rain'?pop('Rain','less grip, slides run longer',2100,1):pop(`Gusts from the ${q}`,`lean ${q} to hold your line`,2100,1);return true}};
