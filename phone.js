// Phones and tablets: whether this is one, and what the thumbs do there. The left one steers, the right one holds Slide or Tuck. Everything else about them is in the page (index.html, .phone) and in quality.js.
const Q=new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)),can=q=>matchMedia(q).matches;
// a laptop whose screen can be touched as well keeps the keys, since a finger is not what it is mostly used with. whether there is a pen or a mouse too says nothing: many phones claim to have one. ?phone=1: the same on a computer, to work on it
const UA=navigator.userAgent,hand=navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/.test(UA)||/Mac/.test(UA)&&navigator.maxTouchPoints>1;
export const phone=Q.get('phone')==='1'||!window.APP&&(hand||can('(pointer:coarse)'));
// an iPhone or iPad gives a page far less memory than others do, and doesn't say how much
export const ios=phone&&(/iPhone|iPad|iPod/.test(UA)||/Mac/.test(UA)&&navigator.maxTouchPoints>1);
if(phone){document.documentElement.classList.add('phone');
  // the page is as large as what can really be seen of it, or after turning an iPhone the buttons may lie under the bars of the browser. not while somebody writes: the keyboard takes half of it
  const v=window.visualViewport,pin=()=>{if(!v||Math.abs(v.scale-1)>.02||document.activeElement?.tagName==='INPUT')return;const b=document.body.style;b.width=v.width+'px';b.height=v.height+'px';b.top=v.offsetTop+'px';b.left=v.offsetLeft+'px'},late=()=>{pin();setTimeout(()=>{pin();dispatchEvent(new Event('resize'))},400)};
  pin();v?.addEventListener('resize',pin);v?.addEventListener('scroll',pin);addEventListener('orientationchange',late);addEventListener('focusout',()=>setTimeout(pin,350))}
const REACH=46;   // pixels the thumb moves for the whole of the steering
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export class Thumbs{
  // press(what): 'l' when the steering is taken hold of, 's' or 'u' when Slide or Tuck goes down
  // trick(which arrow, which of its three) when one of the four buttons goes down that stand there while the rider is in the air
  // side: which of the three the ring says. in the middle the first, to the left the second, to the right the third
  constructor(press,trick){const side=()=>this.x<-.45?1:this.x>.45?2:0;this.x=0;this.fly=false;this.trick=null;const TR=['up','down','left','right'].map(w=>['trick',w,$('t_'+w)]);this.slide=this.tuck=false;this.hold=new Map();const box=$('touch'),stick=$('stick'),knob=stick.lastElementChild,keys=[['slide','s',$('tslide')],['tuck','u',$('ttuck')]];
    // the nearest of the two buttons, so that the thumb can roll from one to the other without looking
    const near=e=>{let b=null,d=1.35;for(const k of this.fly?TR:keys){const r=k[2].getBoundingClientRect(),q=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)/(r.width/2);if(q<d){d=q;b=k}}return b};
    const show=()=>{const had={slide:this.slide,tuck:this.tuck};this.slide=this.tuck=false;this.x=0;let on=false;
      this.trick=null;for(const h of this.hold.values())if(h.key&&h.key[0]==='trick')this.trick=h.key[1];else if(h.key)this[h.key[0]]=true;else if(h.steer){on=true;const q=clamp(h.dx/REACH,-1,1);this.x=Math.abs(q)<.06?0:Math.sign(q)*Math.pow(Math.abs(q),1.25)}
      for(const[,w,e]of TR)e.classList.toggle('on',this.trick===w);this.name();
      for(const[n,k,e]of keys){e.classList.toggle('on',this[n]);if(this[n]&&!had[n])press(k)}stick.classList.toggle('on',on);knob.style.transform=`translateX(${(this.x*34).toFixed(1)}px)`};
    box.addEventListener('pointerdown',e=>{e.preventDefault();const key=near(e);if(key){this.hold.set(e.pointerId,{key,right:true});if(key[0]==='trick'){press('');trick(key[1],side())}}else if(e.clientX<innerWidth*.5){this.hold.set(e.pointerId,{steer:true,at:e.clientX,dx:0});
        // a thumb that comes down on one side of the ring steers there at once, anywhere else it is the middle
        const r=stick.getBoundingClientRect(),q=(e.clientX-r.left-r.width/2);if(e.clientY>r.top-20&&Math.abs(q)<r.width*.75){const h=this.hold.get(e.pointerId);h.at-=q;h.dx=q}press('l')}
      else press('');try{box.setPointerCapture(e.pointerId)}catch(x){}show()});
    // the middle comes along when the thumb goes farther than the whole of it, so that turning back answers at once
    box.addEventListener('pointermove',e=>{const h=this.hold.get(e.pointerId);if(!h)return;if(h.steer){h.dx=e.clientX-h.at;if(Math.abs(h.dx)>REACH){h.at=e.clientX-Math.sign(h.dx)*REACH;h.dx=Math.sign(h.dx)*REACH}}
      // a thumb that was on Slide or Tuck when he took off stays that until it is lifted, and so does one that has begun a trick
      else if(!this.fly&&h.key[0]!=='trick')h.key=near(e)||h.key;show()});
    // what each of the four does now, large, and below it what it does with the ring elsewhere, ‹ to the left and › to the right. names: from play.js, three for each
    this.names=null;let as=null;this.name=()=>{const alt=side();if(!this.names||as===alt)return;as=alt;for(const[,w,e]of TR){const n=this.names[w],l=[1,0,2].filter(k=>k!==alt).map(k=>{const s=document.createElement('small');s.textContent=(k===1?'‹ ':'')+n[k]+(k===2?' ›':'');return s});e.replaceChildren(n[alt],...l)}};
    // he takes off or lands: the buttons change places
    this.air=on=>{if(on===this.fly)return;this.fly=on;box.classList.toggle('fly',on)};
    const off=e=>{if(this.hold.delete(e.pointerId))show()};for(const n of['pointerup','pointercancel','lostpointercapture'])box.addEventListener(n,off);this.clear=()=>{this.hold.clear();show()};
    addEventListener('blur',this.clear);for(const n of['contextmenu','gesturestart','dblclick'])document.addEventListener(n,e=>{if(e.target?.tagName!=='INPUT')e.preventDefault()});document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false})}
}
// the whole screen, whichever way the phone is held. only where the browser has it (not on an iPhone), and only from a touch
export const canFill=!!document.documentElement.requestFullscreen;
export const fill=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){}};
