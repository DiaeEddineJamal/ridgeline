// The menu: a list on the left of the picture while the ride goes on behind it. It knows how to be steered by keys, mouse, touch and gamepad, and nothing about the game: what is in it comes from play.js.
// a page: {title, items()}. an item: {t: its name, go: what it does, turn(d): another value to the left or right, v: the value now, note: a line about it, done, off, gap: stands a little apart, field: {value, max, set(text)}: a line to write in}
const $=id=>document.getElementById(id);
export class Menu{
  constructor(pages,{first='main',leave}={}){this.pages=pages;this.first=first;this.leave=leave;this.on=false;this.stack=[];this.was={};this.list=$('mlist')}
  get page(){return this.stack.at(-1)}
  open(name=this.first){this.stack=[{name,at:0}];this.on=true;document.body.classList.add('menu');this.draw();if(this.writing)setTimeout(()=>{if(this.writing)this.write()},400)}
  close(){this.on=false;document.activeElement?.blur?.();document.body.classList.remove('menu')}
  to(name,at=0){this.stack.push({name,at});this.draw()}
  // one page back. on the first page of all there is nowhere to go, except out of a pause
  back(){if(this.stack.length>1){this.stack.pop();this.draw()}else this.leave?.(this.page.name)}
  draw(){const p=this.page,d=this.pages[p.name],items=this.items=d.items();p.at=Math.min(p.at,items.length-1);$('mhead').textContent=d.title||'';$('mhead').hidden=!d.title;const box=$('ridge');box.classList.toggle('sub',!!d.title);box.classList.toggle('dense',items.length>6);
    this.list.replaceChildren(...items.map((q,i)=>{const e=document.createElement(q.field?'label':'button');if(!q.field)e.type='button';e.tabIndex=-1;e.className='mi'+(q.gap?' gap':'')+(q.off?' none':'')+(q.done?' done':'');const t=document.createElement('span');t.textContent=q.t;e.append(t);
      if(q.field){const v=document.createElement('em'),x=document.createElement('input');Object.assign(x,{type:'text',value:q.field.value,maxLength:q.field.max,placeholder:q.field.hint||'',autocomplete:'off',spellcheck:false,enterKeyHint:'done'});x.setAttribute('aria-label',q.t);x.oninput=()=>q.field.set(x.value);v.append(x);e.append(v)}
      if(q.v!==undefined){const v=document.createElement('em');if(q.turn){for(const[c,k]of[['‹',-1],[null,0],['›',1]]){const x=document.createElement('i');x.textContent=c||q.v;if(k)x.onclick=ev=>{ev.stopPropagation();p.at=i;q.turn(k);this.draw()};else x.className='val';v.append(x)}}else v.textContent=q.v;e.append(v)}
      e.onpointermove=()=>{if(p.at!==i){p.at=i;this.mark()}};e.onclick=()=>{p.at=i;this.mark();if(!q.field)this.go()};return e}));this.mark()}
  mark(){const p=this.page;[...this.list.children].forEach((e,i)=>{e.classList.toggle('on',i===p.at);if(i===p.at){e.setAttribute('aria-current','true');e.scrollIntoView({block:'nearest'});$('mglow').style.transform=`translateY(${e.offsetTop+e.offsetHeight/2-this.list.scrollTop}px)`}else e.removeAttribute('aria-current')});$('mnote').textContent=this.items[p.at]?.note||'';if(this.writing)this.write();else if(this.list.contains(document.activeElement))document.activeElement.blur()}
  // the cursor goes into the line. while the menu is still coming up the browser refuses that, so the first key asks again
  write(){const x=this.list.children[this.page.at]?.querySelector('input');if(x&&document.activeElement!==x){x.focus({preventScroll:true});x.select()}}
  // somebody is writing: letters are letters then, not keys of the game
  get writing(){return this.on&&!!this.items[this.page.at]?.field}
  move(d){const p=this.page,n=this.items.length;p.at=(p.at+d+n)%n;this.mark()}
  turn(d){const q=this.items[this.page.at];if(q?.turn){q.turn(d);if(this.on)this.draw()}}
  go(){const q=this.items[this.page.at];if(!q||q.off)return;if(q.go)q.go();else if(q.turn)this.turn(1)}
  // true when the key was one of the menu's
  key(e){const c=e.code;if(this.writing){if(e.isComposing)return false;this.write();if(c==='ArrowUp')this.move(-1);else if(c==='ArrowDown'||c==='Tab')this.move(1);else if(c==='Enter'||c==='NumpadEnter'){if(!e.repeat)this.items[this.page.at].go?.()}else if(c==='Escape'){if(!e.repeat)this.back()}else return false;return true}
    if(c==='ArrowUp'||c==='KeyW')this.move(-1);else if(c==='ArrowDown'||c==='KeyS')this.move(1);else if(c==='ArrowLeft'||c==='KeyA')this.turn(-1);else if(c==='ArrowRight'||c==='KeyD')this.turn(1);else if(c==='Enter'||c==='NumpadEnter'||c==='Space'){if(!e.repeat)this.go()}else if(c==='Escape'||c==='Backspace'){if(!e.repeat)this.back()}else return false;return true}
  // stick or cross to move, A to choose, B to go back. a held direction moves on after a moment
  pad(now){for(const p of navigator.getGamepads?.()||[])if(p){const b=i=>!!p.buttons[i]?.pressed,y=p.axes[1]||0,x=p.axes[0]||0,s={u:b(12)||y<-.55,d:b(13)||y>.55,l:b(14)||x<-.55,r:b(15)||x>.55,a:b(0),b:b(1)};
      const w=this.was[p.index]||(this.was[p.index]={...s,t:now});for(const[k,f]of[['u',()=>this.move(-1)],['d',()=>this.move(1)],['l',()=>this.turn(-1)],['r',()=>this.turn(1)],['a',()=>this.go()],['b',()=>this.back()]]){const again=s[k]&&w[k]&&!'ab'.includes(k)&&now>w.t;if(this.on&&s[k]&&(!w[k]||again)){w.t=now+(again?130:380);f()}w[k]=s[k]}}}
}
