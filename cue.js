// The card in the lower right corner: the one place where the picture says which key does what. It comes up before a jump with the tricks, under the wing with what can be done there, and now and then with a single hint, and it goes again by itself.
// Four short lines at most, large keys with a name beside each, one line for what one hand does: turning, flips, grabs, and the last for one more key. What he is doing is marked, what there is no time for any more goes pale.
// The better somebody knows it the shorter it gets (level): the lines, then only the keys, then nothing. On a phone the four buttons say it themselves, there only the hints are shown
import {TRICKS,SNOW,trickOf,fits} from './tricks.js';
import {can,LOW,LIFT} from './wing.js';
import {over} from './glide.js';
// how a key is called: on a keyboard, a gamepad, a phone. on snow X opens the wing, so there the left of the cross does the trick
export const SIGN={up:['↑','Y','Top'],down:['↓','A','Bottom'],left:['←','X','Left'],right:['→','B','Right'],alt:['Space','RB','Ring'],wing:['E','X','Wing'],flow:['Shift','LB','Flow'],slide:['Space','A','Slide'],tuck:['↑','LT','Tuck'],pull:['↓','Stick ↓','Slide'],dive:['↑','Stick ↑','Tuck'],sides:['← →','Stick','Ring'],ends:['↑ ↓','Stick','Ring'],turn:['← →','Stick','Ring']};
export const sign=(k,how=0,snow=false)=>k==='left'&&snow&&how===1?'←':SIGN[k][how];
export const short=q=>q.name.replace(/ grab$/,'').replace('360 shove-it','Shove-it').replace(/^Backside 360$/,'Backside').replace(/^Frontside 360$/,'Frontside').replace(/ 360$/,'');
// ---------- how much of it. HELP: what can be chosen under Controls. by itself it is the lines until he has landed FULL jumps with a trick, then the keys alone until KNOWN of them, then nothing
export const HELP={auto:['By itself','All of it at first, then only the keys, then nothing, as you learn them.'],full:['Full','Every key with its name, from just before a jump until you are down.'],short:['Short','Only the keys. The one you hold lights up.'],off:['Off','No keys in the picture.']},FULL=12,KNOWN=40;
export const level=(help,did,full=FULL,known=KNOWN)=>help==='off'?'':help==='full'||help==='short'?help:did<full?'full':did<known?'short':'';
const pair=(caps,name,more)=>({caps:[].concat(caps),name,...more});
// ---------- the tricks. how: 0 keys, 1 gamepad. alt: the slide key is held. air: he is in the air already, else he is about to be
export const trickRows=(g,{how=0,alt=0,said}={})=>{const A=g.air?.big?g.air:null,snow=!!g.strapped,list=snow?SNOW:TRICKS,left=A?A.left??9:9,on=A?.turn?.q,grip=A?.grip||0,one=way=>{const id=trickOf(way,alt,snow),q=list[id],other=way==='up'&&grip&&list[grip],run=other||(on&&(on.id===id||on.key===way))||grip===id,name=other?short(other):run&&on&&grip!==id?short(on):short(q);
    return pair(sign(way,how,snow),name+(run&&!other&&A.turn?.n>1?` x${A.turn.n}`:''),{now:!!run||!!on?.pair?.includes(way),pale:!!A&&!run&&!fits(id,left-(A.busy||0),A.T),then:other&&A.over?short(TRICKS[A.over]):''})};
  // a trick of two arrows: both keys are lit, and its name stands once, beside the last of them
  const flip=one('down'),turns=[one('left'),one('right')];if(on?.pair){const l=[[turns[0],'left'],[turns[1],'right'],[flip,'down']].filter(q=>on.pair.includes(q[1])).map(q=>q[0]);l.forEach((p,i)=>{p.pale=false;p.name=i===l.length-1?short(on):''})}
  const last=said?.what==='fall'?fallRow(said,how):A?can(g)?pair(sign('wing',how),'Wing',{hot:true}):null:pair(sign('alt',how),alt?'The other tricks':'Hold for others',{now:!!alt});
  return[turns,[flip],[one('up')],...(last?[[last]]:[])]};
// falling free: how high, and whether to open the wing or to land it like this. only just is said in amber, green is for clean
export const fallRow=(said,how=0)=>pair(said.wing&&how<2?sign('wing',how):[],said.name,{hot:said.hot||said.wing||said.hard,now:said.hot,good:said.good});
// ---------- under the wing: what can be tried next stands alone until he knows it (wingkeys.js), then rolls and loops. near the ground there is no beginning a roll or a loop
export const wingRows=(g,{how=0,said}={})=>{const F=g.wing;if(!F)return[];const k=F.trick?.kind,low=over(g)<LOW+1||F.open<.9,with_=x=>[SIGN.slide[how],SIGN[x][how]];
  return[...(said?.what==='try'?[[pair(said.caps,said.name)]]:[[pair(with_('sides'),'Roll',{now:k==='roll',pale:low&&k!=='roll'})],[pair(with_('ends'),'Loop',{now:k==='loop',pale:low&&k!=='loop'})]]),[pair(SIGN.pull[how],'Climb',{now:F.brake>.5}),pair(SIGN.dive[how],'Dive',{now:F.dive>.5})],[pair(SIGN.wing[how],'Let go',{pale:!!F.trick})]]};
// riding with the wing still over his head
export const kiteRows=(g,{how=0}={})=>g.kite&&g.v>LIFT[0]?[[pair(SIGN.pull[how],'Lift off again')]]:[];
// ---------- as text for the page. in the short form the keys stand in one row, and only what he is doing has its name
const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),key=(p,name)=>`<span class="k${p.now?' now':''}${p.pale?' pale':''}${p.hot?' hot':''}${p.good?' good':''}">${p.caps.map(c=>`<kbd>${esc(c)}</kbd>`).join('')}${name&&p.name?`<b>${esc(p.name)}</b>`:''}${name&&p.then?`<i>then ${esc(p.then)}</i>`:''}</span>`;
export const html=(rows,how='full')=>how==='short'?`<p>${rows.flat().map(p=>key(p,p.now&&!p.caps.includes('Space')||p.hot||p.good)).join('')}</p>`:rows.slice(0,4).map(r=>`<p>${r.map(p=>key(p,true)).join('')}</p>`).join('');
// ---------- the card itself
const TRACE='.006';   // never quite gone: a layer that comes and goes over the picture costs one long picture each time (play.js)
export class Cue{
  constructor(e){this.e=e;this.was='';this.hint=null}
  // one line on its own: [key, or nothing] and what it does. it stays for ms, unless there are tricks to be shown, which come first. warn: in amber. hints with the same words don't start over
  tip(caps,text,ms=2600,{warn,now=performance.now()}={}){this.hint={rows:[[pair(caps||[],text)]],to:now+ms,warn}}
  hush(){this.hint=null}
  // rows: what there is to show, how: 'full', 'short' or ''. once a picture
  show(rows,how,{now=performance.now(),shut}={}){const T=this.hint&&now<this.hint.to?this.hint:null;if(!T)this.hint=null;const go=!shut&&how&&rows?.length?[rows,how,'']:!shut&&T?[T.rows,'full',' tip'+(T.warn?' warn':'')]:null,t=go?html(go[0],go[1]):'',as=go?t+go[1]+go[2]:'';if(as===this.was)return;const e=this.e;
    if(go){e.innerHTML=t;e.className='hud on '+go[1]+go[2]}else e.classList.remove('on');this.was=as}
}
