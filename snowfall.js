// The weather on the snow mountain: it never rains there. Clear, wind that drives the loose snow along, light snow, snowfall, a snowstorm, and a blizzard in which one sees no farther than the next flags. Drawn before the start from the same numbers as the weather of the roads (weather.js), which does the wind, the gusts and the showers; here is what falls out of them, how far one sees and what it is called.
//   rain is how thick it falls, 0 to 1.   nothing gets wet (wet), and what sticks to the goggles is said by lens
import {RUN,FINISH} from './world.js';
import {Weather,kept} from './weather.js';
const {sin,cos,min,max,abs,PI}=Math,clamp=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const KINDS={auto:['As it comes','Clear, wind or snow, different every ride.'],clear:['Clear','Blue sky and a light breeze.'],wind:['Windy','Gusts drive the loose snow along and push you in the air. Where from and how hard is different every ride.'],light:['Light snow','A few flakes, and still far to see.'],snow:['Snowfall','Thick flakes and a grey sky. The far mountains are gone.'],storm:['Snowstorm','Driven snow and hard gusts. Watch for the flags.'],blizzard:['Blizzard','The wind howls, and you see no farther than the next flags. Only for those who know the way.']};
// as: which weather of the roads it goes by. fall: how thick, from and to. blow: how hard the gusts are against those of the roads. haze: what the air hides, a metre, and all: whether it lasts the whole way down
const OF={clear:{as:'clear',fall:[0,0],blow:1,haze:0},wind:{as:'wind',fall:[0,0],blow:1.1,haze:.00025},light:{as:'rain',fall:[.10,.24],blow:.5,haze:.0007,all:1},snow:{as:'rain',fall:[.42,.72],blow:.8,haze:.0042,all:1},storm:{as:'storm',fall:[.70,.95],blow:1.15,haze:.011,all:1},blizzard:{as:'storm',fall:[.95,1],blow:1.5,haze:.024,all:1}};
export const SKY={from:285,odds:{clear:4,wind:2,light:2,snow:2,storm:1,blizzard:.5},first:'clear',gale:1};
const pick=kept('low-sun-weather-snow',KINDS);export const choice=pick.choice,choose=pick.choose;
export class Snowfall extends Weather{
  constructor(g){super(g,{own:g.party?'auto':choice(),as:k=>OF[k].as,asked:choice()});const q=OF[this.name],r=x=>{const v=sin((this.seed+x)*12.9898)*43758.5453;return v-Math.floor(v)};this.of=q;this.snow=true;this.gale*=q.blow;this.thick=mix(...q.fall,r(1));
    // on a ride as it comes snow may begin on the way, or stop. asked for it is there from the first metre to the last
    this.span=!q.fall[1]?[9,9]:(g.party||choice()==='auto')&&!g.endless&&r(2)<.5?(r(3)<.5?[mix(.15,.5,r(4)),9]:[-9,mix(.45,.8,r(4))]):[-9,9];this.wetting=q.fall[1]>0;this.showers=[];this.told={};this.flash=0;this.rain=this.cloud=this.lens=this.wet=0;this.haze=0;
    this.set(g.s,0);this.rain=this.rain_;this.cloud=this.cloud_;this.haze=this.haze_;this.lens=.6*this.rain}
  // thicker and thinner within half a minute, and in every gust the air is full of it
  set(s,t=0){if(!this.of)return;const x=(s-40)/(FINISH-40),[a,b]=this.span,md=this.mood(t),k=sst(a-.03,a+.05,x)*(1-sst(b-.04,b+.05,x)),n=clamp(.62+.5*md.wet,.65,1.15);this.rain_=min(1,this.thick*k*n);this.cloud_=min(1,(this.of.fall[1]>.3?1:.62)*sst(a-.16,a,x)*(1-sst(b,b+.16,x))*(this.wetting?1:0));this.haze_=this.of.haze*(this.wetting?k*mix(.7,1.2,(n-.65)/.5):1)}
  step(dt,g){const l=g.events.length;super.step(dt,g);const k=1-Math.exp(-dt*.8);this.haze+=(this.haze_*(1+.55*min(1,this.gust))-this.haze)*k;this.wet=0;this.lens+=((this.rain>.05?.25+.6*this.rain:0)-this.lens)*(1-Math.exp(-dt*(this.rain>.05?.7:.14)));
    // it says what comes in its own words, and there is no thunder. in the air a gust pushes, on the edge it hardly does
    for(let i=g.events.length-1;i>=l;i--)if(g.events[i][0]==='thunder'||g.events[i][0]==='weather'&&g.events[i][1]!=='gust')g.events.splice(i,1);
    if(!g.alone&&!g.done&&g.s>RUN.GATE&&!g.crash&&g.v>4)g.u+=this.side*(g.wing||g.air?.55:.16)*dt;
    if(this.wetting&&!g.alone&&g.time>1.5){const x=(g.s-40)/(FINISH-40),[a,b]=this.span;if(!this.told.on&&x>a-.05){this.told.on=1;g.events.push(['weather','snow',this.name])}else if(!this.told.off&&this.told.on&&x>b){this.told.off=1;g.events.push(['weather','clears'])}}}
  // new snow holds as well as old, and brakes as well. riding through it pays more
  get grip(){return 1}get brake(){return 1}get pay(){return 1+.3*this.rain}
  view(){return{...super.view(),wet:0,deep:1,flash:0,snow:true,haze:this.haze,kind:this.name}}}
// what the run takes over (run-peak.js), in place of weather of weather.js
const TELL={light:['Light snow',''],snow:['Snowfall','the air gets thick'],storm:['Snowstorm','watch for the flags'],blizzard:['Blizzard','you see only the next flags, ride by them']};
export const snowfall={WEATHER:SKY,weather:g=>new Snowfall(g),rainAt:cur=>cur.wx?.rain||0,
  // the sixteen numbers of the shaders (air.js): wind, nothing wet, clouds before the sun, what sticks to the goggles, haze a metre, how thick it falls
  frame(cur){const w=cur.wx,o=new Float32Array(16),a=(SKY.from+180)*PI/180;if(!w){o[0]=sin(a)*.22;o[1]=cos(a)*.22;o[2]=o[12]=1;return o}const M=snowfall,t=cur.t||0,d=M.was===undefined?0:clamp(t-M.was,0,.1);M.was=t;M.far??=[0,0];M.far[0]=(M.far[0]+w.W[0]*d*.02)%100;M.far[1]=(M.far[1]+w.W[1]*d*.02)%100;o.set([w.W[0],w.W[1],1,0,w.cloud,w.lens,w.haze||0,w.rain,M.far[0],M.far[1],0,0,1,0,0,w.sky??.3]);return o},
  tell(what,q,{snd,pop,mine,live},pts){if(what!=='weather')return false;if(mine){if(q==='snow'&&TELL[pts])pop(...TELL[pts],2100,1);else if(q==='clears')pop('It clears up','',1500,1);else if(q==='gust')pop(`${pts.hard?'Hard gust':'Gust'} from the ${pts.from}`,`lean ${pts.from} to hold your line`,1500,1)}if(q==='gust'&&live)snd.gust?.();return true}};
