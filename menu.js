// The menu: a list on the left of the picture while the ride goes on behind it. It knows how to be steered by keys, mouse, touch and gamepad, and nothing about the game: what is in it comes from play.js.
// a page: {title, items(), sub(): a word beside the title}. an item: {t: its name, go: what it does, turn(d): another value to the left or right, v: the value now, note: a line about it, done, off, gap: stands a little apart, chip: a colour shown beside the value, field: {value, max, set(text), caps: capital letters}: a line to write in}. a page may have back(): what going back does there, when it is more than turning a page
import {phone} from './phone.js';
const $=id=>document.getElementById(id),arrow=d=>`<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${d<0?'M8 1.5L3.5 6L8 10.5':'M4 1.5L8.5 6L4 10.5'}"/></svg>`;
export class Menu{
  constructor(pages,{first='main',leave}={}){this.pages=pages;this.first=first;this.leave=leave;this.on=false;this.stack=[];this.was={};this.stick=false;this.list=$('mlist');
    // the band of light goes along when the list is pushed with a finger. on a phone the heading is the way back
    this.list.addEventListener('scroll',()=>this.glow(),{passive:true});if(phone)$('mhead').onclick=()=>this.canBack&&this.back()}
  get canBack(){return this.stack.length>1||this.page.name==='pause'||!!this.pages[this.page.name].back}
  glow(){const e=this.list.children[this.page?.at];if(!e)return;const b=$('mglow').style,y=e.offsetTop-this.list.scrollTop;b.height=e.offsetHeight+'px';b.transform=`translateY(${y}px)`;this.list.classList.toggle('more',this.list.scrollHeight-this.list.scrollTop-this.list.clientHeight>8);b.opacity=y<-6||y+e.offsetHeight>this.list.clientHeight+6?0:1}
  get page(){return this.stack.at(-1)}
  open(name=this.first){this.stack=[{name,at:0}];this.on=true;document.body.classList.add('menu');this.draw(true);if(this.writing)setTimeout(()=>{if(this.writing)this.write()},400)}
  close(){this.on=false;document.activeElement?.blur?.();document.body.classList.remove('menu')}
  to(name,at=0){this.stack.push({name,at});this.draw(true)}
  // one page back. on the first page of all there is nowhere to go, except out of a pause
  back(){const b=this.pages[this.page.name].back;if(b)b();else if(this.stack.length>1){this.stack.pop();this.draw(true)}else this.leave?.(this.page.name)}
  // fresh: the page has just come up, so its lines rise into place one after the other
  draw(fresh){const p=this.page,d=this.pages[p.name],items=this.items=d.items();p.at=Math.min(p.at,items.length-1);$('mhead').textContent=d.title||'';$('mhead').hidden=!d.title;$('mhead').classList.toggle('back',this.canBack);if(fresh)this.list.scrollTop=0;$('msub').textContent=d.sub?.()||'';const box=$('ridge');box.classList.remove('in');if(fresh){void box.offsetWidth;box.classList.add('in')}box.classList.toggle('sub',!!d.title);box.classList.toggle('dense',items.length>6);
    this.list.replaceChildren(...items.map((q,i)=>{const e=document.createElement(q.field?'label':'button');if(!q.field)e.type='button';e.tabIndex=-1;e.style.setProperty('--i',i);e.className='mi'+(q.gap?' gap':'')+(q.off?' none':'')+(q.done?' done':'');const t=document.createElement('span');t.textContent=q.t;e.append(t);
      if(q.field){const v=document.createElement('em'),x=document.createElement('input');Object.assign(x,{type:'text',value:q.field.value,maxLength:q.field.max,placeholder:q.field.hint||'',autocomplete:'off',spellcheck:false,enterKeyHint:'done'});x.setAttribute('aria-label',q.t);if(q.field.caps)x.style.textTransform='uppercase';x.oninput=()=>q.field.set(x.value);v.append(x);e.append(v)}
      if(q.v!==undefined){const v=document.createElement('em');if(q.turn){for(const k of[-1,0,1]){const x=document.createElement('i');if(k){x.className='arr';x.innerHTML=arrow(k)}else{if(q.chip){const s=document.createElement('span');s.className='chip';s.style.background=q.chip;x.append(s)}x.append(q.v)}if(k)x.onclick=ev=>{ev.stopPropagation();p.at=i;q.turn(k);this.draw()};else x.className='val';v.append(x)}}else v.textContent=q.v;e.append(v)}
      e.onpointermove=ev=>{if(ev.pointerType!=='touch'&&p.at!==i){p.at=i;this.mark()}};e.onclick=()=>{p.at=i;this.mark();if(!q.field)this.go()};return e}));this.mark()}
  mark(){const p=this.page;[...this.list.children].forEach((e,i)=>{e.classList.toggle('on',i===p.at);if(i===p.at){e.setAttribute('aria-current','true');e.scrollIntoView({block:'nearest'});}else e.removeAttribute('aria-current')});this.glow();$('mnote').textContent=this.items[p.at]?.note||'';this.hints();if(this.writing)this.write();else if(this.list.contains(document.activeElement))document.activeElement.blur()}
  // which keys do something here, or which buttons, for whoever holds a gamepad
  hints(){const q=this.items[this.page.at],P=this.stick,k=[...(q?.turn?[['Change',P?['◂▸']:['←','→']]]:[]),...(q&&!q.off&&(q.go||q.field)?[[q.field?'Next':'Select',[P?'A':'Enter']]]:[]),...(this.stack.length>1||this.page.name==='pause'||this.pages[this.page.name].back?[[this.pages[this.page.name].back?'Leave':'Back',[P?'B':'Esc']]]:[])],b=$('mkeys');b.classList.toggle('pad',P);b.replaceChildren(...k.map(([t,c])=>{const s=document.createElement('span');for(const x of c){const e=document.createElement('kbd');e.textContent=x;s.append(e)}s.append(t);return s}))}
  hand(pad){if(this.stick!==pad){this.stick=pad;if(this.on)this.hints()}}
  // the cursor goes into the line. while the menu is still coming up the browser refuses that, so the first key asks again
  write(){if(phone)return;const x=this.list.children[this.page.at]?.querySelector('input');if(x&&document.activeElement!==x){x.focus({preventScroll:true});x.select()}}
  // somebody is writing: letters are letters then, not keys of the game
  get writing(){return this.on&&!!this.items[this.page.at]?.field}
  move(d){const p=this.page,n=this.items.length;p.at=(p.at+d+n)%n;this.mark()}
  turn(d){const q=this.items[this.page.at];if(q?.turn){q.turn(d);if(this.on)this.draw()}}
  go(){const q=this.items[this.page.at];if(!q||q.off)return;if(q.go)q.go();else if(q.turn)this.turn(1)}
  // true when the key was one of the menu's
  key(e){this.hand(false);const c=e.code||e.key;if(this.writing){if(e.isComposing)return false;this.write();if(c==='ArrowUp')this.move(-1);else if(c==='ArrowDown'||c==='Tab')this.move(1);else if(c==='Enter'||c==='NumpadEnter'){if(!e.repeat)this.items[this.page.at].go?.()}else if(c==='Escape'){if(!e.repeat)this.back()}else return false;return true}
    if(c==='ArrowUp'||c==='KeyW')this.move(-1);else if(c==='ArrowDown'||c==='KeyS')this.move(1);else if(c==='ArrowLeft'||c==='KeyA')this.turn(-1);else if(c==='ArrowRight'||c==='KeyD')this.turn(1);else if(c==='Enter'||c==='NumpadEnter'||c==='Space'){if(!e.repeat)this.go()}else if(c==='Escape'||c==='Backspace'){if(!e.repeat)this.back()}else return false;return true}
  // stick or cross to move, A to choose, B to go back. a held direction moves on after a moment
  pad(now){for(const p of navigator.getGamepads?.()||[])if(p){const b=i=>!!p.buttons[i]?.pressed,y=p.axes[1]||0,x=p.axes[0]||0,s={u:b(12)||y<-.55,d:b(13)||y>.55,l:b(14)||x<-.55,r:b(15)||x>.55,a:b(0),b:b(1)};
      const w=this.was[p.index]||(this.was[p.index]={...s,t:now});for(const[k,f]of[['u',()=>this.move(-1)],['d',()=>this.move(1)],['l',()=>this.turn(-1)],['r',()=>this.turn(1)],['a',()=>this.go()],['b',()=>this.back()]]){const again=s[k]&&w[k]&&!'ab'.includes(k)&&now>w.t;if(this.on&&s[k]&&(!w[k]||again)){this.hand(true);w.t=now+(again?130:380);f()}w[k]=s[k]}}}
}
