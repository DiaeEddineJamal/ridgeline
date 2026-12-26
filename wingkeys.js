// The wing at the keys: E, X on a gamepad and a button on phones open it and let it go, the slide key with an arrow turns him over, down pulls. the other stunts are flown with the arrows alone (wing.js, round_). And what the picture says about it: when it can be opened, what can be done under it, and what it was worth. wing.js does the rest.
import {RUN} from './world.js';
import {can,CALM,LOW,LIFT} from './wing.js';
import {over} from './glide.js';
import {phone} from './phone.js';
const TRACE='.006';   // never quite gone: a layer that comes and goes over the picture costs one long picture each time (play.js)
const keep={get(k,d){try{return localStorage.getItem(k)??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
// what can be tried next, one at a time, until each has been done a few times: [which, from how high to how high, keys, gamepad, what it is]
const TRY=[['roll',12,99,'space + ← →','A + stick','Barrel roll'],['loop',14,99,'space + ↑ ↓','A + stick','Loop'],['over',14,99,'← → ← →','stick, side to side','Swing: Wingover'],['spiral',34,99,'hold ↑ and ←','stick up, to a side','Spiral dive'],['swoop',2,16,'hold ↑','stick up','Low over the snow: Swoop'],['off',22,99,'E','X','Let go'],['stall',30,99,'hold ↓','stick back','Stall']];
const KINDS={'Barrel roll':'roll','Loop':'loop','Front loop':'loop','Wingover':'over','Spiral dive':'spiral','Stall':'stall'};
export class WingKeys{
  // down: the keys that are held, K: which key is which, PADS: the buttons of the tricks, pop: the words in the middle
  constructor({g,down,K,PADS,pop,snd}){Object.assign(this,{g,down,pop,snd});this.on=!!RUN.SAILS;this.was=new Set();this.pad=new Map();this.told=+keep.get('low-sun-wing',0)||0;this.rose=+keep.get('low-sun-rises',0)||0;this.shown='';this.tap=0;this.held=0;this.done={};try{this.done=JSON.parse(keep.get('low-sun-stunts','{}'))||{}}catch(e){}this.fast=[0,0];
    CALM.k=keep.get('low-sun-turns',globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'0':'1')==='0'?.6:1;if(!this.on)return;
    // on the other roads E stays the second key for Flow, and X does a trick. here both open the wing: Shift and LB spend the Flow, the left of the cross does the trick
    K.KeyE='e';if(PADS)PADS[1][1]=PADS[1][0];
    const e=this.e=document.createElement('div');e.style.cssText=`position:fixed;left:50%;bottom:23vh;transform:translateX(-50%);display:flex;gap:.5em;align-items:center;padding:.4em .8em;border-radius:10px;background:#0b142894;color:#fff7e8;font-weight:650;font-size:clamp(14px,2.1vh,24px);pointer-events:none;white-space:nowrap;opacity:${TRACE};transition:opacity .12s;will-change:opacity`;e.className='hud';e.append(document.createElement('span'),document.createElement('b'));document.body.append(e);
    const box=phone&&document.getElementById('touch');if(box){const b=this.b=document.createElement('div');b.style.cssText=`position:absolute;right:calc(var(--r) + 128px);bottom:calc(var(--b) + 176px);width:86px;height:86px;border-radius:50%;background:#ffcf6b52;box-shadow:inset 0 0 0 2px #ffcf6b;display:grid;place-items:center;color:#fff7e8;font-weight:700;font-size:17px;text-shadow:0 1px 6px #0008;opacity:${TRACE};transition:opacity .12s`;b.textContent='Wing';box.append(b);
      b.addEventListener('pointerdown',q=>{if(b.style.opacity===TRACE)return;q.stopPropagation();q.preventDefault();if(this.g.wing)this.held=performance.now();else this.tap=1});
      // under the wing a tap turns him over, and whoever holds the button lets go of the wing
      for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{if(this.held){this.held=0;this.tap=1}})}}
  // what the hands ask of the wing, added to the other keys. once in every small step. dt: how long that is
  keys(inp){if(!this.on)return inp;const g=this.g,d=this.down,w=this.was,F=g.wing,hit=k=>d.has(k)&&!w.has(k);let ask=hit('e'),pull=d.has('d')?1:0,stunt='',way=1;
    // two keys together: whichever comes last begins it
    if(F&&d.has('s')){for(const[k,s,o]of[['l','roll',-1],['r','roll',1],['d','loop',1],['u','loop',-1]])if(d.has(k)&&(hit(k)||hit('s'))){stunt=s;way=o;break}}
    for(const p of navigator.getGamepads?.()||[])if(p){const q=this.pad.get(p.index)||{},a=!!p.buttons[0]?.pressed,x=!!p.buttons[2]?.pressed,[X=0,Y=0]=p.axes;if(x&&!q.x)ask=true;if(F&&a&&!q.a&&(Math.abs(X)>.5||Math.abs(Y)>.5)){stunt=Math.abs(X)>=Math.abs(Y)?'roll':'loop';way=stunt==='roll'?Math.sign(X):Y>0?1:-1}if(Y>.25&&(F||g.kite))pull=Math.max(pull,(Y-.25)/.65);this.pad.set(p.index,{a,x})}
    // a phone: the same button opens it, and under it turns him over, to the side he steers to, or in a loop
    if(this.held&&performance.now()-this.held>380){this.held=0;if(F)ask=true}
    if(this.tap){this.tap=0;if(F&&F.open>.9){stunt=Math.abs(inp.steer)>.25?'roll':'loop';way=stunt==='roll'?Math.sign(inp.steer):1}else ask=true}
    w.clear();for(const k of d)w.add(k);
    if(F&&(F.trick||!phone&&d.has('s')&&!d.has('d')&&(d.has('l')||d.has('r')||d.has('u'))))inp.slide=false;   // the slide key pulls as well, but not while it is part of a trick
    if(ask)inp.wing=true;if(pull)inp.pull=Math.min(1,pull);if(stunt){inp.stunt=stunt;inp.way=way}return inp}
  // what has happened since the last picture. takes what is its own out of the list
  news({mine,live,room}){const g=this.g;if(!this.on)return;const l=g.events;for(let i=0;i<l.length;i++){const[what,a,pts,near]=l[i];if(what==='gate'&&a==='wing'){l.splice(i--,1);if(live)this.snd.gust?.();if(mine)this.pop('Wing',phone?'Slide climbs, Tuck dives, Roll turns you over':'↓ climbs, ↑ dives, E lets go of it',2300,1);continue}if(what!=='stunt')continue;l.splice(i--,1);
      if(a==='open'){this.told++;keep.set('low-sun-wing',this.told);if(live)this.snd.gust?.()}else if(a==='up'){this.rose++;keep.set('low-sun-rises',this.rose);if(live)this.snd.gust?.()}else if(a==='go'||a==='off'){if(a==='off'&&mine)this.learnt('off');if(live)this.snd.gust?.()}
      // what a good landing has given him: said small, and a breath of wind
      else if(a==='fast'){this.fast=[Math.round(pts),performance.now()+1300];if(live&&pts>12)this.snd.gust?.()}
      else{if(mine)this.learnt(KINDS[a]||(/^Swoop|^Hand/.test(a)?'swoop':''));if(mine)room?this.pop(a,near,900):this.pop(a,`+${Math.round(pts).toLocaleString('en')}${near?'  '+near:''}`,1000)}}}
  learnt(k){if(!k)return;this.done[k]=(this.done[k]||0)+1;if(this.done[k]<4)keep.set('low-sun-stunts',JSON.stringify(this.done))}
  // once a picture: what can be done now. how: 0 keys, 1 gamepad, 2 phone
  show({mine,how=0,shut}){if(!this.on)return;const g=this.g,F=g.wing;let k='',t='',hot=0;if(mine&&!shut&&!g.crash&&!g.done){
      // falling free: how high he is, whether he can land it like this, and the last moment to open
      const f=g.air?.free&&g.fore,high=f&&f.high>20?Math.round(f.high/5)*5:f?Math.round(f.high):0;
      if(f){k=how===1?'X':how===2?'':'E';if(f.how>1){t=`Wing  ${high} m`;hot=f.t-f.need<.8?1:0}else{t=`Land it  ${high} m`;hot=2}}
      else if(this.fast[1]>performance.now()){t=`+${this.fast[0]} km/h`}
      else if(can(g)&&(g.air.left||0)>.3){k=how===1?'X':'E';t='Wing'}
      else if(F&&F.open>.9&&over(g)>LOW+1&&!F.trick&&!F.helix&&!F.skim&&F.t>3){// each stands for three seconds and then leaves the picture alone for a while
        const h=over(g),now=performance.now(),q=how<2&&TRY.find(([n,a,b])=>(this.done[n]||0)<2&&h>a&&h<b);if(q){if(this.try_!==q[0]&&now-(this.tryAt||-1e5)>5000||now-this.tryAt>11000){this.try_=q[0];this.tryAt=now}if(this.try_===q[0]&&now-this.tryAt<3200){k=how===1?q[4]:q[3];t=q[5]}}}
      else if(g.kite&&g.v>LIFT[0]&&this.rose<4){k=how===1?'stick back':'↓';t='Lift off again'}}
    const s=t+k+hot;if(s!==this.shown){this.shown=s;if(!phone||g.air?.free||hot||/km/.test(t)||this.up_){this.up_=!!t;this.e.children[0].hidden=!k;this.e.style.color=hot===1?'#ffcf6b':hot===2?'#bdf5c8':'#fff7e8';this.e.style.opacity=t?'.996':TRACE;if(t){this.e.children[0].textContent=k;this.e.children[1].textContent=t}}}
    if(this.b){const x=F?'Roll':t==='Wing'||g.air?.free?'Wing':'';if(x!==this.x_){this.x_=x;this.b.style.opacity=x?'.996':TRACE;if(x)this.b.textContent=x}}}
  // two lines for the menu: the switch, and the keys
  page(PAGES,onOff,redraw){if(!this.on)return;const a=PAGES.settings.items,b=PAGES.keys?.items;
    PAGES.settings.items=()=>{const l=a(),i=l.findIndex(q=>q.t==='Sound');l.splice(i+1,0,onOff('Picture turns with you',CALM.k>=1,()=>{CALM.k=CALM.k>=1?.6:1;keep.set('low-sun-turns',CALM.k>=1?1:0);redraw()},'In a roll or a loop under the wing the whole picture turns over. Off: it only tips a little.'));return l};
    if(b)PAGES.keys.items=()=>{const l=b(),i=Math.max(0,l.findIndex(q=>q.go));l.splice(i,0,...(phone?[{t:'Wing',v:'Wing button',note:'In the air, when there is room below. Under it: Slide climbs, Tuck dives, a tap on the button turns you over, holding it lets go of the wing. Tuck and a side: a spiral dive.'}]:[{t:'Wing, in the air',v:'E',note:'X on a gamepad. Pressed again it lets go, and you fall free with all your tricks: up falls faster, space slower. Down climbs, up dives. Just after a landing down lifts off again.'},{t:'Roll and loop',v:'Space + arrow',note:'Under the wing. Sideways a barrel roll, up or down a loop. Close to the ground they pay more.'},{t:'More under the wing',v:'Arrows',note:'From side to side in rhythm: a wingover, higher each time. Up and a side held: a spiral dive. Up held to the ground: along the snow. Down held too long: a stall.'}]));return l}}
}
