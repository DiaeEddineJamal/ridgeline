// The sound of snow and of the wing. Lives beside sound.js, which makes one of these in build() when the run has snow (RUN.GATE) and calls set() once a picture and land() when he comes down.
// after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission: loops in bands of speed, one gate for all that touches the snow, and an edge that comes back after the rest (its surfaces.ts, playback.ts, air.ts). none of its sounds
// all of it is made from numbers (build/sound/loops.mjs, shots.mjs), no recording. what drives which loop:
//   snow_a, _b, _c  a ski on groomed snow at 6, 15 and 27 m/s, faded into each other by his speed, so that none is ever stretched far
//   powder          loose snow: under a flight and beside the piste, and what an edge throws up on the piste
//   edge            the edge set across: depth of the slide and how hard he carves, times speed
//   ice             blue ice under him: hardly a rush, a bright hiss and the chatter of the edge
//   crunch, puff, rain  single sounds (build/peak/sound/crunch.mjs): crust that breaks under the edge, powder that gives way, snow that comes down again after a landing. which and how often is told by how hard the edge presses and by what lies there (snowkind.js)
//   wing, flap, line  the air at his ears, the cloth, the cords, by the speed of the air (not along the road)
import {RUN} from './world.js';
import {snowAt} from './snowkind.js';
import {phone} from './phone.js';
const {hypot,min,max,abs,sqrt,pow,random}=Math,clamp=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const loop=(f,x,rms)=>({f:f+'.mp3',loop:1,x,rms}),hit=f=>({f:f+'.mp3',peak:.8,hit:1});
export const SNOW={snow_a:loop('snow_a',.5,.12),snow_b:loop('snow_b',.5,.12),snow_c:loop('snow_c',.5,.12),powder:loop('powder',.6,.12),edge:loop("edge",.4,.12),ice:loop('ice',.4,.12),wing:loop('wing',.6,.12),flap:loop('flap',.3,.08),line:loop('line',.6,.08)};
const TURNS={soft:['land_a','land_b','land_c'],hard:['slam_a','slam_b','slam_c'],lip:['lip_a','lip_b'],chute:['chute_a','chute_b'],taut:['taut_a','taut_b'],open:['open_a','open_b'],fold:['fold_a','fold_b'],crunch:['crunch_a','crunch_b','crunch_c','crunch_d','crunch_e','crunch_f'],puff:['puff_a','puff_b'],rain:['rain_a','rain_b']};
for(const f of Object.values(TURNS).flat())SNOW[f]=hit(f);
// when, after the lip, each blow of the opening falls: the small chute snaps, the lines come tight, the wing bangs full (glide.js: open0 is 1 at 1.30)
export const WHEN={chute:.34,taut:.62,full:.98},V0=21;   // V0: the airspeed the loops of the flight are made for
const SPEEDS=[6,15,27];
export class White{
  // s: the Sound (F: a filter, G: a gain, line: joins them, bed, sum, shot). loop: what build() makes its loops with
  constructor(s,loop){const{F,G,line}=s;this.s=s;this.turn={};this.was={};this.since=9;this.here={ice:0,loose:0};this.next=1;
    // all that touches the snow goes through one gate, so that a jump cuts every one of them at once
    this.floor=G(0);this.tone=F('lowpass',4000,.5);line(this.tone,this.floor,s.bed);this.glide=['snow_a','snow_b','snow_c'].map(k=>loop(k,this.tone));this.pow=loop('powder',this.floor,this.powF=F('lowpass',2600,.5));
    this.edgeP=s.a.createStereoPanner();this.edgeP.connect(this.floor);this.edge=loop('edge',this.edgeP,this.edgeF=F('lowpass',6000,.5));
    this.hard=loop('ice',this.edgeP,this.hardF=F('lowpass',9000,.5));
    this.air=G(1);this.air.connect(s.sum);this.wing=loop('wing',this.air,this.wingF=F('lowpass',2500,.5));this.flap=loop('flap',this.air,this.flapF=F('lowpass',4200,.5));this.line=loop('line',this.air)}
  // wait: seconds until it begins, or with bang, until its loudest moment (rec.at, sound.js: the middle of the loudest 80 ms, which starts some 35 ms after the blow itself)
  one(kind,vol,rate=1,pan=0,wait=0,bang=false){const l=TURNS[kind].filter(k=>this.s.rec[k]);if(!l.length)return null;const i=this.turn[kind]=(this.turn[kind]??(random()*l.length|0))+1;const f=l[i%l.length],r=rate*(.96+.08*random());return this.s.shot(f,this.s.sum,vol,r,pan,0,bang?max(0,wait-max(0,this.s.rec[f].at-.035)/r):wait)}
  // he comes down on snow, k metres a second straight down. deep: 0 packed, 1 loose. wing: he had one, and it folds behind him
  land(k,deep,wing){deep=max(deep,this.here.loose*.9);const v=clamp(k/8,.12,1.1),h=(1-deep)*sst(2.2,5.5,k);
    // what flew up rains down half a second later: more of it, and longer, where it was loose. on ice there is nothing to come down
    if(k>1.8)this.one('rain',.62*v*(.45+.75*deep)*(1-.8*this.here.ice),1.04-.12*deep,(random()-.5)*.3,.16+.10*v);if(deep>.4)this.one('puff',1.2*v*deep,.92);
    if(h<.95)this.one('soft',1.45*v*(1-.7*h),1.08-.16*v);if(h>.05)this.one('hard',1.55*v*(.35+.65*h),1.07-.17*v);if(wing)this.one('fold',.80,1,.12,.09)}
  // one break after the other, by chance, the more of them the harder the edge presses: up to seven a second, on a phone four. in powder few and dull, on ice next to none
  breaks(dt,low,v,turn,{ice,loose},g){const press=turn*sst(4,16,v),bump=.10*sst(6,20,v);this.next-=dt*low*(press*6.5+bump*7)*(1-.9*ice)*(1-.6*loose)*(phone?.55:1);if(this.next>0)return;this.next=.35-Math.log(1-.98*random())*.65;
    const pan=clamp(.35*(g.lean||0)+(random()-.5)*.35,-.6,.6),l=clamp(.25+press,0,1);if(random()<loose)this.one('puff',.46*l,low*(.95+.25*random()),pan);else this.one('crunch',(.26+.40*l)*(1-.5*loose),low*(.86+.10*random()+.16*(1-l)),pan)}
  // it goes on where it was when he lets go or falls
  let_go(){for(const q of this.opening||[])try{q.g.setTargetAtTime(0,this.s.a.currentTime,.05);q.s.stop(this.s.a.currentTime+.3)}catch(e){}this.opening=null}
  // S: glides a number toward what it should be (sound.js, set). low: how slow the world runs. gives back how much the road's own wind should leave to the wing's
  set(g,dt,S,low,wave){const W=this.was,F=g.wing,on=!g.crash,snow=on&&g.snow&&!g.air&&!F,v=g.v,k=clamp(v/29,0,1.15),d=on?clamp(g.slideW,0,1):0;
    // over the lip: the board lets go, the small chute, the lines, and the wing so that it bangs just when it is seen full
    if(F&&!W.wing&&F.t<.5){const k=F.quick?.72:1,at=x=>max(0,(x-F.t)/(F.fast||1));/* opened in a jump: the same blows, closer together and lighter */if(!F.quick)this.one('lip',1.25);this.opening=[this.one('chute',1.35*k,1/k**.3,.15,at(WHEN.chute),true),this.one('taut',1.15*k,1/k**.3,0,at(WHEN.taut),true),this.one('open',2.1*k,1/k**.5,0,at(WHEN.full),true)].filter(Boolean)}
    if(!F&&W.wing&&g.crash)this.let_go();if(g.air?.big&&!W.air&&g.snow&&!F)this.one('lip',.7*clamp(v/22,.4,1),1.05);
    if(snow&&!W.snow)this.since=0;this.since+=dt;W.wing=!!F;W.air=!!g.air;W.snow=snow;
    // how firmly he stands on it: gone at once in the air, and back within a quarter of a second, the edge last
    const bite=sst(.01,.24,this.since),at=this.here=snowAt(g.s,g.u||0),deep=min(1,g.deep??at.loose*.92),ice=at.ice,acc=clamp(abs(g.acc||0)/9,0,1.3),carve=sst(.10,.48,abs(g.lean))*(1-d),turn=clamp(.75*carve*acc+d,0,1.2),rough=1+.16*wave(1.9,3.3,5.7)+.10*wave(7.3,11.9);
    // the blow of a landing is let through first: for a seventh of a second the snow under him is held at half, then it comes up
    S(this.floor.gain,snow?this.since<.14?.45:1:0,snow?this.since<.14?.010:.07:.02);
    const run=pow(k,1.05)*(.62+.55*k),q=v<SPEEDS[1]?(v-SPEEDS[0])/(SPEEDS[1]-SPEEDS[0]):1+(v-SPEEDS[1])/(SPEEDS[2]-SPEEDS[1]),b=clamp(q,0,2);
    this.glide.forEach((l,i)=>{if(l){S(l.g,.92*run*(1-.85*deep)*(1-.40*carve*acc-.55*d)*rough*sqrt(max(0,1-abs(b-i)))*(1-.62*ice),.05);S(l.r,low*clamp(1+.16*(q-b)+.05*(b-i),.8,1.14),.12)}});
    S(this.tone.frequency,1500+3300*k*k+1700*turn,.06);
    S(this.pow?.g,run*(1.05*deep*(1+.25*turn)+(.42*turn*(1-deep)+.10)*(1-.85*ice))*rough,.06);S(this.pow?.r,low*(.82+.26*k),.15);S(this.powF.frequency,(1300+3200*k)*(1-.38*deep),.1);
    const hiss=(1-.9*deep)*(1-.55*ice)*pow(clamp(v/24,0,1.15),1.35)*bite*(1.15*pow(d,1.2)+.50*carve*acc);S(this.edge?.g,hiss*(1+.16*wave(5.3,8.9,13.1)),.03);S(this.edge?.r,low*(.84+.20*clamp(v/27,0,1.1)-.05*d),.06);S(this.edgeF.frequency,3200+5200*k*(1-.3*d),.06);S(this.edgeP.pan,clamp((g.moves?.clip?-1:1)*.30*d+.35*g.lean,-.5,.5),.06);
    S(this.hard?.g,snow?ice*bite*pow(clamp(v/24,0,1.15),1.1)*(.33+.80*turn)*(1+.14*wave(4.1,9.7)):0,.05);S(this.hard?.r,low*(.84+.24*clamp(v/27,0,1.1)-.05*d),.07);S(this.hardF.frequency,4200+6500*k,.08);
    if(snow)this.breaks(dt,low,v,turn,at,g);
    // under the wing: everything by the speed of the air. the bang of the cloth is let through as well: the air is held back a little before it and comes back after it
    const hush=F?1-.55*sst(WHEN.full-.22,WHEN.full-.06,F.t)*(1-sst(WHEN.full+.10,WHEN.full+.75,F.t))-.35*sst(.02,.08,F.t)*(1-sst(.35,.8,F.t)):1;S(this.air.gain,hush,.03);
    if(!F){S(this.wing?.g,0,.10);S(this.flap?.g,0,.06);S(this.line?.g,0,.06);return 1}
    const a=hypot(v,F.w)/V0,open=F.open0,full=F.open,slack=open*(1-full),gust=1+.20*wave(.61,1.13,2.7);
    S(this.wing?.g,.80*pow(a,1.9)*sst(0,.5,F.t)*gust*(1-.18*F.brake),.09);S(this.wing?.r,low*clamp(.86+.16*a,.8,1.15),.2);S(this.wingF.frequency,900+2100*a*a+1500*F.dive,.15);
    S(this.flap?.g,open*(.10*a+.34*F.brake*F.brake+.20*abs(F.bank)+.10*F.dive+.60*slack)*(.8+.4*wave(.9,2.3)),.05);S(this.flap?.r,low*clamp(.70+.32*a-.12*F.brake,.6,1.2),.1);S(this.flapF.frequency,2600+1900*a,.1);
    // a cord sings at .2 v/d, so its pitch goes straight with the speed. hardly there at trim, plain in a dive
    S(this.line?.g,.105*full*pow(a,2.6)*(1+.5*F.dive),.12);S(this.line?.r,low*clamp(a,.72,1.4),.12);return hush*mix(1,.30,sst(.2,1.2,F.t))}
}
