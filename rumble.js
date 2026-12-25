// What the hand feels: a gamepad that shakes, or a phone. A short knock where he lands or is hit, a long one when he falls, and a light tremble while the wheels, or the edge, are about to let go (strain in game.js). It asks the ride and changes nothing in it.
// That a landing deserves one short knock and a fall a longer, stronger one is taken from Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT; written new, since theirs is for the Mac only
const KEY='low-sun-shake',{min,max,abs}=Math,clamp=(x,a,b)=>min(b,max(a,x));
// a stick: nothing within REST, then softly, and all of it a little before the rim, so that small corrections are easy and a hard turn takes no strength
const REST=.12,RIM=.95;export const stick=a=>{const x=clamp((abs(a)-REST)/(RIM-REST),0,1);return Math.sign(a)*x*(.42+.58*x*x)};
// what an event of the ride feels like: [weak and fast motor, strong and slow one, milliseconds]
export const feltAs=(what,q)=>{if(what==='crash')return[.9,1,320];if(what==='land'){const k=clamp((q?.hard||2)/7,.15,1);return[.25+.35*k,.2+.6*k*(q?.how?1.25:1),50+70*k]}if(what==='jump')return q?[.25,.1,45]:null;if(what==='knock'){const k=clamp(q||0,0,1);return k<.12?null:[.2+.5*k,.75*k,40+90*k]}if(what==='bump')return[.5,.35+.4*clamp(q||0,0,1),90];return null};
export class Rumble{
  constructor(){this.off=false;try{this.off=localStorage.getItem(KEY)==='0'}catch(e){}this.busy=0;this.next=0;this.trembles=0}
  set(on){this.off=!on;try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}if(on)this.play(.5,.5,120);else for(const p of this.pads())try{p.vibrationActuator?.reset?.()?.catch?.(()=>{})}catch(e){}}
  pads(){return[...globalThis.navigator?.getGamepads?.()||[]].filter(p=>p&&p.connected!==false&&p.vibrationActuator)}
  play(weak,strong,ms){for(const p of this.pads())try{p.vibrationActuator.playEffect('dual-rumble',{startDelay:0,duration:Math.round(ms),weakMagnitude:clamp(weak,0,1),strongMagnitude:clamp(strong,0,1)})?.catch?.(()=>{})}catch(e){}}
  // before the events of this picture are read by anybody else. on: somebody is playing. pad, phone: what they play with
  step(g,on,{pad,phone},now=performance.now()){if(this.off||!on||!pad&&!phone)return;let m=null;for(const[what,q]of g.events){const f=feltAs(what,q);if(f&&(!m||f[1]+f[0]>m[0]+m[1]))m=f}
    if(m){if(pad)this.play(...m);else if(m[2]>60)try{globalThis.navigator.vibrate?.(Math.round(m[2]*.45))}catch(e){}this.busy=now+m[2];return}
    // the tremble comes in short pieces that follow each other. a phone has only on and off, there it would be a nuisance
    const x=g.strain||0;if(pad&&x>.14&&now>this.busy&&now>this.next){this.trembles++;this.play(.10+.34*x,.05*x,90);this.next=now+80}}
}
