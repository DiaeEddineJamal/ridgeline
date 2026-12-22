// Plays the ride on screen: keys, even frame pacing, the small display, starting over.
import {Ride,autopilot,START,timeWorth,goalFor,goalOf,goalAt} from './game.js';
import {Sound} from './sound.js';
import {clip} from './clip.js';
import {FINISH,RUN,RHW,place,crown,nrm,cross} from './world.js';
import {RoadMap} from './map.js';
import {ROADS,keyOf,opened,saved,go} from './roads.js';
import {Menu} from './menu.js';
import {app} from './desktop.js';
import {RIDERS,RIVALS,LONGEST,riders} from './riders.js';
import {WEAR,worn,wear,chip,finishing,outfit} from './style.js';
import {Net,online,open as openRoom,about,why,tidy,invite,CODE,MOST} from './net.js';
import {Room,PUSH} from './friends.js';
import {Pace,periodOf} from './pace.js';
import {phone,Thumbs,canFill,fill} from './phone.js';
import {install} from './install.js';
import {stands,kept,keep as keepQ,NAMES,WORDS,choice,BLURS,blurring} from './quality.js';
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},num=x=>Math.round(x).toLocaleString('en');

export async function play({level,frame,stats,D,cv,say,Q,setSize,cut,move,ts,light,bright,lab,size}){
  // ---------- picture size: fills the window. about as many pixels as 1080p are drawn, and on a screen that has more of them the steadying pass builds the picture up to out pixels, from many slightly shifted ones
  const force=+(Q.get('fps')||0);let scale=+(Q.get('scale')||1),area=level.area,out=Q.has('out')?+Q.get('out')*1e6:level.out;const fixed=Q.has('scale'),P=new Pace({min:level.min,max:level.max,cap:force||(phone?60:0)});   // a phone gets hot and slow when more is asked of it
  let filming=null;const fit=()=>{if(filming){setSize(1920,1080,scale);return}const w=innerWidth,h=innerHeight,q=devicePixelRatio||1,k=Math.min(q,Math.sqrt(area/(w*h))),o=Math.min(q,Math.sqrt(out/(w*h))),f=o>k*1.12?o:k;setSize(Math.max(320,Math.round(w*f)&~1),Math.max(180,Math.round(h*f)&~1),scale*k/f)};
  // another size while the ride goes on. what the steadying pass has gathered is lost with it, so it starts anew, but dust and marks stay
  const resize=()=>{scale=P.scale;fit()};
  // HDR: the sun and its glints brighter than white, on screens that can show it. X turns it off and on, and the choice is kept
  let hdr=Q.get('hdr')!=='0';try{if(localStorage.getItem('low-sun-hdr')==='0')hdr=false}catch(e){}const lit=()=>light(hdr&&!filming);matchMedia('(dynamic-range: high)').addEventListener?.('change',lit);
  lit();fit();let sized=0;addEventListener('resize',()=>{clearTimeout(sized);sized=setTimeout(()=>{fit();cut()},180)});
  const g=new Ride(),snd=new Sound(),map=new RoadMap($('map'),g.path);g.reset(...START);
  // ---------- draw every kind of place once behind the loading text, so nothing stalls later, and time it
  // how often the screen is refreshed, before anything heavy runs
  let period=1/60;{const t=[];await Promise.race([(async()=>{while(t.length<26)t.push(await new Promise(requestAnimationFrame))})(),new Promise(f=>setTimeout(f,1500))]);if(t.length>12)P.period=period=periodOf(t.slice(1).map((x,i)=>(x-t[i])/1000))}
  say('Warming up');LOAD.push(['Warming up',performance.now()/1e3]);let cost=0;
  const warm=+(Q.get('warm')??6);for(const s of RUN.PLACES){g.ride=RUN.TWICE?.includes(s)?2:1;g.reset(s,21);for(let k=0;k<warm;k++){g.step(1/60,autopilot(g));frame(g.view(),1/60,g.time)}await D.queue.onSubmittedWorkDone()}
  // then time each place with nothing in the way: the slowest one decides how many pictures a second to promise
  const time=async s0=>{s0?g.reset(s0,21):g.reset(...START);cut();const go=async n=>{for(let k=0;k<n;k++){g.step(1/60,autopilot(g));frame(g.view(),1/60,g.time)}await D.queue.onSubmittedWorkDone()};await go(warm?4:1);const t0=performance.now(),n=warm?9:1;await go(n);return(performance.now()-t0)/n};
  // other programs and a chip that has not sped up yet only ever make a place look slower than it is, so the slowest one is timed again until it stops getting faster, and its best time counts
  // once all of them have been timed, only the slowest one is timed again at another size
  let hard=null;const survey=async()=>{if(hard!==null)return Math.min(await time(hard),await time(hard));if(warm)await time(0);const q=warm?RUN.SURVEY||[0,...RUN.PLACES.filter((_,i)=>i%2)]:[0],t=[];for(const s of q)t.push(await time(s));
    for(let k=0;warm&&k<5;k++){const m=Math.max(...t),i=t.indexOf(m);t[i]=Math.min(m,await time(q[i]));if(t[i]>m*.97)break}hard=q[t.indexOf(Math.max(...t))];return Math.max(...t)};
  // what was found the last time still holds for the same card, level, road and window, and saves some seconds of loading
  const FIT=[RUN.name,level.name,innerWidth,innerHeight].join(),known=kept.fit?.[FIT];cost=known>0?known:await survey();if(!known&&warm&&!fixed)keepQ({fit:{...kept.fit,[FIT]:+cost.toFixed(1)}});
  // from here on size and pace follow the ride (pace.js)
  P.begin(cost);if(!fixed)resize();
  // ---------- keys, gamepad, touch
  const down=new Set(),K={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',Space:'s',ArrowDown:'s',KeyS:'s',ShiftLeft:'s',ShiftRight:'s'};let mine=false,steer=0,paused=false,rides=0,downs=0;   // rides: how often the person has already come to the end of one, down or in the gravel. downs: how often down
  // hurry: a fall is over at .9 s. the jump keys ask for that from the moment the fall can be seen, a steering key only later, since most of those are still an answer to the bend
  let hurry=false;const take=(again,k)=>{if(M.on||!live)return;snd.wake();if(!again&&g.crash>(k==='s'||k==='u'?.35:.8))hurry=true;if(room){if(!again&&ended&&panel.shown&&k!=='l'&&k!=='r')toRoom();return}if(!again&&ended&&panel.shown&&k!=='l'&&k!=='r')restart();if(!mine){mine=true;restart()}};
  // ---------- picture quality. another level needs other textures, so the page is loaded again
  const ABOUT={auto:`Measured on this ${phone?'phone':'computer'}. The picture size follows the ride, so it stays smooth.`,low:'For small laptops and Intel graphics: smaller pictures, plainer plants and shade.',medium:'For stronger laptops without a graphics card of their own.',high:'The full picture. For a graphics card of its own.',ultra:'More pixels than the screen has, sharper shade, plants kept in full much farther off. For a strong graphics card.',
    ...(phone?{low:'For older phones, or to save the battery.',medium:'For most phones.',high:'For the fastest phones.',ultra:'More than most phones can keep up for long. It gets warm.'}:{})};
  // a chip that is part of the processor, on a laptop that may well have a card of its own
  const WEAK=!phone&&/^intel (?!.*xe-(hpg|2hpg))|^amd (rdna-2|rdna-3|gcn)|^(?:amd|intel) *$/i.test(level.who)&&level.name!=='high';
  const OPTS=['auto',...NAMES],inUse=()=>level.auto?'auto':level.name,use=n=>{if(n===inUse()){M.back();return}keepQ({pick:n,lean:0,...(n==='auto'?{most:undefined,ms:undefined}:{})});if(net)rejoin(net.code);const u=new URL(location.href);u.searchParams.delete('q');{const h=new URLSearchParams(u.hash.slice(1));h.delete('q');u.hash=h.toString()}history.replaceState(null,'',u);location.reload()};
  // ---------- the roads: which ones are open. after Nico is beaten, N goes on to the next
  const NEXT=ROADS[ROADS.findIndex(r=>r.name===RUN.name)+1];
  // P or Escape holds the game and opens the menu over it
  // a race with friends can't be held: it goes on behind the menu
  const hold=on=>{paused=on&&!room;snd.rest(paused);if(on)M.open('pause');else M.close()};
  const sound=()=>{snd.wake();snd.mute();try{localStorage.setItem('low-sun-sound',snd.off?'0':'1')}catch(e){}},shine=()=>{hdr=!hdr;try{localStorage.setItem('low-sun-hdr',hdr?'1':'0')}catch(x){}return lit()},wide=()=>app?app.wide():document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});
  // ---------- the camera of the menu. it does not follow like the one of a ride: it drifts along low at the side of the road behind them and looks out over the open side, with the rider in the right part of the picture, away from the words.
  // no cars come while it films, since it rides where they would. x: where in the picture the rider is, 0 the middle, 1 the right edge. on the page with the clothes it comes closer
  // on a phone the picture is much wider than high, or higher than wide: then it opens so far that neither the road nor the rider is cut off
  const open_=f=>{const a=innerWidth/innerHeight;return!phone?f:Math.atan(Math.tan(f*Math.PI/360)*(a/1.778)**(a>1.778?.9:.55))*360/Math.PI};
  // held upright, there is little room at the sides: the camera turns a little towards the rider, who else rides along the very edge
  const upright=(c,P)=>{const k=clamp((1.2-innerWidth/innerHeight)/.5,0,1);if(!k)return c;const d=[0,1,2].map(i=>P[i]-c.c[i]),A=.62*k*Math.atan2(dot3(d,c.R),Math.max(.5,dot3(d,c.F))),C=Math.cos(A),S=Math.sin(A);return{...c,F:c.F.map((x,i)=>x*C+c.R[i]*S),R:c.R.map((x,i)=>x*C-c.F[i]*S)}},dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const lens={on:false,shoot(v,dt){const near=M.on&&M.page.name==='wear',c=this.c??={back:5.6,side:1.9,up:.78,fov:46,x:.36,u:g.u,at:.62},to=near?{back:3.9,side:1.8,up:1.0,fov:45,x:.46,at:.52}:M.on&&M.stack.length>1?{back:5.2,side:1.9,up:.80,fov:46,x:.44,at:.64}:{back:5.6,side:1.9,up:.70,fov:48,x:.36,at:.66},k=1-Math.exp(-dt*2.2),t=this.t=(this.t||0)+dt;
      if(Math.abs(c.u-g.u)>4)c.u=g.u;for(const q in to)c[q]+=(to[q]-c[q])*k;c.u+=(g.u-c.u)*(1-Math.exp(-dt*3));
      const d=c.back+.35*Math.sin(t*.21),u=clamp(c.u+c.side+.25*Math.sin(t*.16+1),-RHW+.4,RHW-.35),P=g.path,at=place(P,g.s-d,u,crown(u)+c.up+.05*Math.sin(t*.27)),me=place(P,g.s,c.u,crown(c.u)+c.at),T=Math.tan(open_(c.fov)*Math.PI/360),x=innerWidth>innerHeight?c.x:0,A=Math.atan(x*T);
      let F=nrm([me[0]-at[0],me[1]-at[1],0]);F=[F[0]*Math.cos(A)-F[1]*Math.sin(A),F[1]*Math.cos(A)+F[0]*Math.sin(A),0];const z=(me[0]-at[0])*F[0]+(me[1]-at[1])*F[1];F=nrm([F[0],F[1],(me[2]-at[2])/z+.10*T]);
      const R=nrm(cross(F,[0,0,1])),U=cross(R,F);v.c={c:at,R,U,F,fov:c.fov};
      v.rush=0}};
  // ---------- the menu. while it is open on the first page the two of them ride on behind it, without end
  const far=m=>`${(m/1609.344).toFixed(m<16093?2:1)} miles`,kept_=n=>n===RUN.name?top:saved(n),called=n=>ROADS.find(r=>r.name===n).word,cap=t=>t[0].toUpperCase()+t.slice(1),isOpen=n=>opened().some(r=>r.name===n);let where=RUN.name;
  const start=(m,n=RUN.name)=>{leave();if(n!==RUN.name){try{sessionStorage.setItem('low-sun-start',m)}catch(e){}go(n);return}mode=m;mine=true;paused=false;M.close();snd.rest(false);snd.wake();restart()};
  const home=()=>{leave();mine=false;paused=false;snd.rest(false);M.open('main');restart()};
  const back={t:'Back',gap:true,go:()=>M.back()};
  // ---------- a race with friends. net: the line to the room one is in. room: the race that goes on there right now (friends.js)
  let net=null,room=null,typed='',trouble='',busy=false;const self=()=>({name:riders.typed.trim()||(riders.me==='me'?'Guest':riders.name),who:riders.me,wear:outfit(riders.me)}),tellMe=()=>net?.tell(self()),rejoin=c=>{try{sessionStorage.setItem('low-sun-room',c)}catch(e){}},redraw=()=>{if(M.on&&!M.writing)M.draw()};
  const solo=()=>{g.party=null;g.mate=rival_;room=null;document.body.classList.remove('friends')},rival_=g.mate;
  const leave=()=>{if(net){net.close();net=null}if(room){solo();mine=false}};
  // back from the road to the room, where the next race starts
  const toRoom=()=>{if(!room)return;solo();net?.say({k:'out'});mine=false;restart();M.open('lobby')};
  const lost=k=>{net=null;trouble=why(k);const on=room;if(on){solo();mine=false;restart()}if(on||M.on&&M.page.name==='lobby'){M.open('main');M.to('friends')}};
  const enter=async code=>{if(busy)return;busy=true;trouble='';redraw();try{const a=await about(code);if(a.road!==RUN.name){rejoin(code);go(a.road);return}
      const n=new Net(code,{end:lost,room:d=>{room?.news(d.list);if(room&&ended)results();if(room&&!d.racing&&!ended&&room.t>30)toRoom();if(M.on&&M.page.name==='lobby')M.draw()},place:(id,q)=>room?.place(id,q),
        go:d=>{if(room)solo();room=new Room(n,g,d);paused=false;snd.rest(false);snd.wake();M.close();document.body.classList.add('friends');mine=true;fadeTo=1;hurry=false}});
      await n.join(self());leave();net=n;M.open('lobby')}catch(e){trouble=why(e.message);if(M.page?.name!=='friends'&&M.page?.name!=='join'){M.open('main');M.to('friends')}}finally{busy=false;if(M.on&&!net)M.draw()}};
  const create=async()=>{if(busy)return;busy=true;trouble='';M.draw();let c=null;try{c=await openRoom(where)}catch(e){trouble=why(e.message)}busy=false;if(c)enter(c);else M.draw()};
  // the link to the room: a phone offers its own ways to send it, elsewhere it is copied
  let sent='';const ask=async()=>{const url=invite(net.code);try{if(phone&&navigator.share)await navigator.share({title:'Ridgeline',text:'Race me down the mountain:',url});else{await navigator.clipboard.writeText(url);sent='Copied. Paste it into a message to your friend.'}}catch(e){if(e?.name!=='AbortError')sent=url}redraw();setTimeout(()=>{sent=''},8000)};
  const nth=n=>['','1st','2nd','3rd','4th'][n]||n+'th',listed=()=>{const s=net?.state;return s?s.list:[]};
  const goals=()=>[
    ['Win the race on the coast','race','coast',t=>t.r>1,t=>t.t?`Your best time is ${t.t.toFixed(1)} s.`:'First one to the bottom.'],
    ['Coast in 42 seconds','race','coast',t=>t.t<=42,t=>t.t?`Your best time is ${t.t.toFixed(1)} s.`:'Tuck on the straights, slide late.'],
    ['10,000 points on the coast','race','coast',t=>t.p>=10000,t=>t.p?`Your most is ${num(t.p)}.`:'Close passes and fast slides pay most.'],
    ['Two miles without a fall','endless','coast',t=>t.e>=3218,t=>t.e?`Your farthest is ${far(t.e)}.`:'Endless ride on the coast.'],
    ['Five miles without a fall','endless','coast',t=>t.e>=8046,t=>t.e?`Your farthest is ${far(t.e)}.`:'Endless ride on the coast.'],
    ['Win the race in the canyon','race','canyon',t=>t.r>1,t=>t.t?`Your best time is ${t.t.toFixed(1)} s.`:'First one to the bottom.']];
  const onOff=(t,on,flip,note)=>({t,v:on?'On':'Off',turn:flip,note});
  // who rides: the name over the player's head and whom they race. both show on the two riders behind the menu at once
  const naming=go=>({t:'Your name',field:{value:riders.typed,max:LONGEST,hint:riders.plain,set:s=>{riders.name=s}},note:'It stands over your head on the road.',go}),
    rider=()=>({t:'Ride as',v:RIDERS[riders.me].name,note:RIDERS[riders.me].about,turn:d=>{const k=Object.keys(RIDERS);riders.me=k[(k.indexOf(riders.me)+d+k.length)%k.length];g.swap();tellMe()}}),
    rival=()=>{const k=riders.rivals;return{t:'Rival',v:riders.them,note:k.length>1?RIVALS[riders.rival].about:`You ride as ${RIDERS[riders.me].name}, so ${riders.them} is the one to beat.`,...(k.length>1?{turn:d=>{riders.rival=k[(k.indexOf(riders.rival)+d+k.length)%k.length];g.swap()}}:{})}},
    ready=()=>{if(!riders.asked)riders.name='';M.open('main');if(guest){const c=guest;guest=null;enter(c)}};let guest=null;   // guest: the room somebody was invited to who has never been here
  // how good the rival is. it counts from the start of a ride on
  const SKILLS={easy:['Easy',()=>`${riders.them} rides calmly and leaves you time for mistakes.`],medium:['Medium',()=>`${riders.them} rides about as fast as your best time.`],hard:['Hard',()=>`${riders.them} rides flat out and never waits for you.`]};
  let skill='medium',copied='';try{const k=localStorage.getItem('low-sun-skill');if(k in SKILLS)skill=k}catch(e){}
  const harder=d=>{const k=Object.keys(SKILLS);skill=k[(k.indexOf(skill)+d+k.length)%k.length];try{localStorage.setItem('low-sun-skill',skill)}catch(e){}};
  const tally=()=>{const q=goals();return`${q.filter(([,,n,ok])=>isOpen(n)&&ok(kept_(n))).length} of ${q.length} done`};
  const PAGES={
    hello:{title:'Who is riding?',items:()=>[naming(()=>M.move(1)),rider(),rival(),{t:'Ready',gap:true,note:'You can change both later, under Play and Settings.',go:ready}]},
    main:{items:()=>[{t:'Play',note:`Race ${riders.them}, or ride without a finish line`,go:()=>M.to('play')},{t:'Challenges',note:tally(),go:()=>M.to('goals')},{t:'Customize',note:'Rider, clothes, helmet and wheels',go:()=>M.to('wear')},{t:'Settings',note:'Picture, sound and controls',go:()=>M.to('settings')},...(app?.next?[{t:'Update ready',note:`Version ${app.next}. The game restarts once, or it updates by itself when you quit.`,go:()=>app.restart()}]:[]),...(install.way?[{t:'Install the game',note:install.note,go:()=>install.way==='ask'?install.ask().then(redraw):M.to('install')}]:[]),...(phone?[]:[{t:'Quit',gap:true,go:()=>M.to('quit')}])]},
    play:{title:'Play',items:()=>{const t=kept_(where),shut=!isOpen(where),why='Win the race on the coast to open the canyon.';return[
      {t:`Race ${riders.them}`,off:shut,note:shut?why:`First one to the bottom. Difficulty: ${SKILLS[skill][0].toLowerCase()}.`+(t.t?` Your best time is ${t.t.toFixed(1)} s.`:''),go:()=>start('race',where)},
      {t:'Endless',off:shut,note:shut?why:'No finish line. Ride until you fall.'+(t.e?` Your farthest is ${far(t.e)}.`:''),go:()=>start('endless',where)},...(online?[{t:'Race friends',note:'A live race for two to four, each on their own computer or phone.',go:()=>{trouble='';M.to('friends')}}]:[]),
      rider(),rival(),
      {t:'Road',v:cap(called(where))+(shut?' (locked)':''),note:shut?why:'Which road you ride.',turn:d=>{const i=ROADS.findIndex(r=>r.name===where);where=ROADS[(i+d+ROADS.length)%ROADS.length].name}},back]}},
    friends:{title:'Race friends',sub:()=>busy?'Connecting':'',items:()=>{const shut=!isOpen(where);return[{t:'Create a race',off:shut||busy,note:trouble||(shut?'Win the race on the coast to open the canyon.':'You get a code to send to up to three friends.'),go:create},{t:'Join a race',off:busy,note:trouble||'With the code a friend has sent you.',go:()=>{trouble='';M.to('join')}},
      {t:'Road',v:cap(called(where))+(shut?' (locked)':''),note:'The road for a race that you create.',turn:d=>{const i=ROADS.findIndex(r=>r.name===where);where=ROADS[(i+d+ROADS.length)%ROADS.length].name}},naming(()=>M.move(1)),rider(),back]}},
    join:{title:'Join a race',sub:()=>busy?'Connecting':trouble,items:()=>{const j=()=>{if(typed.length===CODE)enter(typed);else{trouble=`A code has ${CODE} letters.`;M.draw()}};return[{t:'Code',field:{value:typed,max:12,hint:'five letters',caps:true,set:s=>{typed=tidy(s)}},note:'Your friend sees it on the page of the race.',go:j},{t:'Join',off:busy,go:j},back]}},
    // the room before and between races: who is there, and for the first of them the start
    lobby:{title:'Race with friends',sub:()=>cap(called(RUN.name)),back:()=>home(),items:()=>{const s=net?.state,l=listed();if(!s)return[back];const host=s.host===s.you,first=l.find(p=>p.id===s.host)?.name||'';return[
      host?{t:'Start the race',off:l.length<2||s.racing,note:s.racing?'The last race is still going on.':l.length<2?'It takes at least two. Send your friends the code.':'Everybody sets off together.',go:()=>net.say({k:'go'})}:{t:s.racing?'A race is going on':`Waiting for ${first} to start`,off:true,note:s.racing?'You ride along in the next one.':''},
      {t:phone?'Invite friends':'Copy an invitation',note:sent||'A link that opens the game in the browser, on a phone or a computer, and brings your friend straight here.',go:ask},
      {t:'Code',v:net.code,note:copied===net.code?'Copied. Send it to your friends.':(phone?'Tap to copy it.':'Enter copies it.')+' A friend picks Play, Race friends, Join a race.',go:async()=>{try{await navigator.clipboard.writeText(net.code);copied=net.code;M.draw()}catch(e){}}},
      rider(),...Array.from({length:MOST},(_,i)=>{const p=l[i];return{t:p?p.name+(p.id===s.you?' (you)':''):'Free place',v:p?RIDERS[p.who].name+(p.time?`, ${p.time.toFixed(1)} s`:p.in&&s.racing?', on the road':''):'',off:!p,gap:!i}}),{t:'Leave',gap:true,go:home}]}},
    goals:{title:'Challenges',sub:tally,items:()=>[...goals().map(([t,m,n,ok,note])=>{const shut=!isOpen(n),k=kept_(n),done=!shut&&!!ok(k);return{t,done,off:shut,v:done?'Done':shut?'Locked':'',note:shut?'Win the race on the coast to open the canyon.':note(k),go:()=>start(m,n)}}),back]},
    wear:{title:'Customize',items:()=>[rider(),...Object.entries(WEAR[riders.me]).map(([k,q])=>({t:q.word,v:q.of[worn(riders.me,k)][0],chip:chip(riders.me,k),turn:d=>{wear(riders.me,k,d);tellMe()},note:'Each rider keeps their own outfit, even as your rival.'})),back]},
    settings:{title:'Settings',sub:()=>app?`Version ${app.version}`:'',items:()=>[naming(()=>M.move(1)),{t:'Difficulty',v:SKILLS[skill][0],turn:harder,note:SKILLS[skill][1]()+(mine?' Counts from the next ride.':'')},{t:'Picture quality',v:WORDS[inUse()]+(level.auto?` (${WORDS[level.name]})`:''),go:()=>M.to('quality',OPTS.indexOf(inUse())),note:'How much the graphics card has to draw.'},{t:'Motion blur',v:BLURS[blurring()][0],note:'How much the road and what stands beside it streak past. You see it at once.',turn:d=>{const k=Object.keys(BLURS);keepQ({blur:k[(k.indexOf(blurring())+d+k.length)%k.length]})}},onOff('Sound',!snd.off,sound),...(bright()?[onOff('HDR',hdr,shine,'The sun brighter than white.')]:[]),...(phone&&!canFill?[]:[onOff('Full screen',app?app.full:!!document.fullscreenElement,wide)]),{t:'Controls',go:()=>M.to('keys')},back]},
    quality:{title:'Picture quality',items:()=>[...OPTS.map(n=>({t:WORDS[n],v:n===inUse()?'In use':'',go:()=>use(n),note:ABOUT[n]+(n!==inUse()?' The game loads again.':'')+(WEAK?'\nIf this computer has a second, faster graphics card, Windows lets the browser use it: Settings, System, Display, Graphics.':'')})),back]},
    keys:{title:'Controls',items:()=>phone?[...[['Steer','Left thumb','Anywhere on the left half. The farther you push, the harder the turn.'],['Slide','Right thumb','Tap to tighten your line, hold to slow down.'],['Tuck, to go faster','Right thumb','Hold it on the straights. Roll your thumb over to Slide before a bend.'],['Pause','Top right','A gamepad works too: stick to steer, A to slide, left trigger to tuck.']].map(([t,v,note])=>({t,v,note})),back]:[...[['Steer','← →'],['Tuck, to go faster','↑'],['Slide','Space'],['Start over','R'],['Pause','Esc'],['Film a clip','C']].map(([t,v])=>({t,v,note:t==='Slide'?'Tap to tighten your line, hold to slow down.':t==='Film a clip'?'Starts the ride over and records it. C again stops it.':'With a gamepad: stick to steer, A to slide, left trigger to tuck, Start to pause.'})),back]},
    install:{title:'Install the game',items:()=>[...install.steps.map(([n,t,note])=>({t:`${n}.  ${t}`,note})),back]},
    quit:{title:'Quit the game?',items:()=>[{t:'Quit',go:quit},{t:'Stay',go:()=>M.back()}]},
    bye:{title:'See you on the road',items:()=>[{t:'Back to the menu',note:'You can close this tab now.',go:home}]},
    pause:{title:'Paused',sub:()=>room?'Your friends ride on':'',items:()=>[{t:'Resume',go:()=>hold(false)},room?{t:'Leave the race',note:'Back to the room. The others finish without you.',go:toRoom}:{t:'Start over',go:()=>{hold(false);restart()}},{t:'Settings',go:()=>M.to('settings')},{t:'Main menu',gap:true,go:home}]}};
  // a page may only close itself if a script opened it. where the browser refuses, the game stops drawing and says so
  const quit=()=>{if(app){app.quit();return}if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});window.close();setTimeout(()=>{paused=true;snd.rest(true);M.open('bye')},250)};
  const M=new Menu(PAGES,{leave:n=>{if(n==='pause')hold(false);else if(n==='bye')home();else if(n==='hello')ready()}});try{if(localStorage.getItem('low-sun-sound')==='0')snd.off=true}catch(e){}
  app?.watch(()=>{if(M.on&&!M.writing)M.draw()});install.watch(redraw);
  document.addEventListener('fullscreenchange',()=>{if(M.on)M.draw()});
  addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=K[e.code];if(M.on){if(M.key(e)){e.preventDefault();snd.wake();return}if(M.writing||e.code!=='KeyF'&&e.code!=='KeyM')return}else if(k){e.preventDefault();down.add(k);take(e.repeat,k);return}if(e.repeat)return;if(e.code==='KeyN'&&ended&&panel.shown&&!$('e_next').hidden){go(NEXT.name);return}
    if(room&&/^Key[COTK]$/.test(e.code))return;
    if(e.code==='KeyR'){restart();snd.wake()}else if(e.code==='KeyH')document.body.classList.toggle('clean');else if(e.code==='KeyF'){tested=false;$('fps').hidden=!$('fps').hidden}else if(e.code==='KeyM'){sound();if(M.on)M.draw()}else if(e.code==='KeyP'||e.code==='Escape'){if(live&&!testing&&!prep)hold(true)}else if(e.code==='KeyO'){mine=false;snd.wake()}else if(e.code==='KeyT')test();else if(!$('fps').hidden&&e.key==='6'&&!filming&&!testing&&!prep){out=out?0:level.out||5.4e6;fit();cut()}else if(e.code==='KeyQ'&&live&&!filming&&!testing&&!prep){hold(true);M.to('settings');M.to('quality',OPTS.indexOf(inUse()))}else if(e.code==='KeyK'&&lab)costs();else if(e.code==='KeyC')film();else if(e.code==='KeyX'&&bright()&&!filming){pop(shine()?'HDR on':'HDR off',hdr?'the sun is brighter than white':'')}else if(e.code==='Enter')ended?restart():wide()});
  addEventListener('keyup',e=>{const k=K[e.code];if(k)down.delete(k)});addEventListener('blur',()=>down.clear());document.addEventListener('visibilitychange',()=>snd.leave(document.hidden));
  // a phone: thumbs instead of keys. the first touch also takes the whole screen where the browser has that, and wakes the sound, which some browsers allow only when the finger comes off again
  const thumbs=phone&&new Thumbs(k=>take(false,ended?'s':k));if(phone){let first=true;addEventListener('pointerup',()=>{snd.wake();if(first&&live){first=false;if(canFill&&!Q.has('nofill'))fill()}},true);$('tpause').onclick=()=>{if(live&&!testing&&!prep)hold(true)};$('e_next').onclick=e=>{e.stopPropagation();if(NEXT)go(NEXT.name)};document.addEventListener('visibilitychange',()=>{if(document.hidden&&live&&mine&&!M.on&&!room)hold(true)})}
  const SLIDE=phone?'Slide':'space',AGAIN=phone?'tap':'space';
  let fingers=false;const pts=new Map(),touch=()=>{for(const k of['l','r','s'])down.delete('t'+k);for(const x of pts.values())down.add(x<.33?'tl':x>.67?'tr':'ts')};
  cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){snd.wake();return}fingers=true;pts.set(e.pointerId,e.clientX/innerWidth);touch();take(false,'s')});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{pts.delete(e.pointerId);touch()});
  const input=dt=>{let x=(down.has('r')||down.has('tr')?1:0)-(down.has('l')||down.has('tl')?1:0),sl=down.has('s')||down.has('ts'),up=down.has('u')||fingers&&!pts.size;for(const p of navigator.getGamepads?.()||[])if(p){const a=p.axes[0]||0;if(Math.abs(a)>.12){x=a;take(true)}const go=!!(p.buttons[0]?.pressed||p.buttons[7]?.value>.3);if(go){sl=true;take(p.was,'s')}p.was=go;if(p.buttons[9]?.pressed&&!p.held&&live)hold(true);p.held=!!p.buttons[9]?.pressed;if(p.buttons[6]?.value>.3||(p.axes[1]||0)<-.6){up=true;take(true)}}
    if(thumbs){if(thumbs.x)x=thumbs.x;sl||=thumbs.slide;up||=thumbs.tuck}
    steer+=(x-steer)*(1-Math.exp(-dt*(x?thumbs?13:9:14)));return{steer,slide:sl,tuck:up}};
  // the first bend of the very first ride: it steers by itself and keys only nudge it, but sliding and tucking already answer, as far as the bend allows
  const guide=a=>{const q=autopilot(g),need=g.v*g.v*Math.abs(g.path.at(g.s+3).k),slide=a.slide||q.slide&&!(a.tuck&&need<8.5);return{...q,steer:clamp(q.steer+a.steer*.3,-1,1),slide,tuck:!slide&&(q.tuck||a.tuck&&need<5.8)}};
  // ---------- start over: a white-out into the sun, then the top of the road again
  let mode='race',trip={m:0,lap:0};const gone=()=>Math.max(0,trip.m+g.s-START[0]);   // mode: 'race' to the bottom against Nico, or 'endless'. trip: metres and laps behind him on an endless ride
  const still_=matchMedia('(prefers-reduced-motion: reduce)').matches;   // who asked for calm pictures sees a crash without slow motion
  let fade=0,fadeTo=0,lastNear=-9,slid=false,tucked=false,whole=true;const bends=(RUN.BENDS||[]).map(b=>({...b,new:true}));const veil=$('veil');const restart=()=>{if(room){if(ended)toRoom();return}fadeTo=1};
  // what a new ride clears away
  let seenAt=0;const past=x=>seenAt<=x&&g.s>x;   // seenAt: the place in the last picture. a picture takes several small steps, so g.ps would miss most crossings
  const fresh=()=>{ended=0;trip={m:0,lap:0};seenAt=g.s;word=null;queue=null;stays=0;popE.style.opacity=TRACE;panel.shown=false;panel.e.classList.add('off');document.body.classList.remove('over');whole=true;$('clock').lastChild.textContent=room?'':g.endless?top.e?`farthest ${far(top.e)}`:'':top.t?`best ${top.t.toFixed(1)}`:'';$('clock').classList.toggle('off',!mine);if(room);else if(mine&&g.endless)pop('Endless','ride until you fall',1700);else if(mine&&rides)pop(next?'Next ride':'Same ride','',1300);next=false};
  let next=false;   // Nico was beaten, so another ride comes
  // the words in the middle. their layer is there all the time, at least a trace of it, and only its opacity changes with the pictures: an animation that ends, or a layer that comes and goes over an HDR canvas, cost one picture of 65 ms each time
  let told=['',-1e9],word=null,stays=0;let queue=null;const popE=$('pop'),TRACE=.006,silent=Q.has('nopop'),show=now=>{if(queue&&now>=queue[4]){const q=queue;queue=null;pop(...q)}if(!word)return;const k=(now-word.at)/word.ms;if(k>=1){told=['end of '+told[0],now];word=null;popE.style.opacity=TRACE;return}
      const p=1-Math.pow(1-Math.max(0,k),1.7),a=Math.min(1,p/.12),b=Math.max(0,(p-.7)/.3);popE.style.opacity=clamp(a*(1-b),TRACE,.996);popE.style.transform=`translateY(${(14*(1-a)-12*b).toFixed(2)}px) scale(${(.9+.1*a).toFixed(4)})`},
    // firm: such a text stays its full time, and an ordinary one that comes meanwhile is refused
    pop=(a,b,ms=1300,firm)=>{const n=performance.now();if(!firm&&n<stays)return false;
    // a word that counts can be read before the next one takes its place. firm: 1 waits its turn, 1.5 is a warning and waits half as long, 2 comes at once
    const due=firm&&firm<2&&word?.firm?word.at+(firm>1?450:900):0;if(due>n){queue=[a,b,ms,2,due];return true}if(firm)queue=null;stays=firm?n+ms*.9:0;told=[a,n];if(silent)return true;const[x,y]=popE.children;x.textContent=a;y.textContent=b;word={at:n,ms,firm};show(n);return true};
  // ---------- the end of a ride: the world slows down while he rolls on into the sun, and the time and the points stand over it until a key starts the next one
  // what is kept in the browser: t the best time, p the most points, r the road the person is on, g the time Nico rides there, l how often he has won there, s the number the cars come from, d how far down somebody got who has never come to the end. where that is not allowed it lasts until the page is closed, and a page that is steered from outside (window.HANDS) neither reads nor writes any of it
  const BEST=keyOf(RUN.name);   // every run has its own. the number belongs to the rules of riding: times ridden by other rules can't be compared, so they get another number, and what other rules kept (they use 'low-sun-best') is neither read nor written
  const top=(()=>{try{return window.HANDS?{}:JSON.parse(localStorage.getItem(BEST))||{}}catch(e){return{}}})(),keep=()=>{try{if(!window.HANDS)localStorage.setItem(BEST,JSON.stringify(top))}catch(e){}};
  if(top.d&&top.t===undefined)map.mark(START[0]+top.d);
  // road: the ride the person is on, the same one until Nico is beaten there. it is kept too, with the number its cars come from
  let road=top.r||(top.t?2:1),salt=Q.has('slow')?0:top.s??=Math.random()*1e5|0;if(top.t)downs=1;
  // his time belongs to the road: found when the road comes up, kept until he is beaten there
  const meet=()=>{top.g=goalFor(road>1?top.t:undefined);top.l=0;top.r=road};if(!(top.r===road&&top.g))meet();const alone=()=>{lens.on=!mine&&M.on;if(lens.on){g.traffic.cars=[];g.traffic.clear()}},begin=()=>{if(room){lens.on=false;g.party=room;g.mate=null;g.ride=room.d.ride;g.salt=room.d.salt;g.endless=false;g.more=0;g.skill='';g.goal=undefined;g.path.round(false);finishing(true);map.finish(true);g.reset(START[0]+.01,0,room.grid);g.stand();g.mine=true;g.time=Math.min(-.01,room.t);counted=9;return}g.ride=mine||demos<2?road:demos;g.endless=mine?mode==='endless':M.on;g.more=0;g.path.round(g.endless);finishing(!g.endless);map.finish(!g.endless);g.salt=g.endless&&mine?Math.random()*1e5|0:salt;g.skill=mine?skill:'';g.goal=mine?goalAt(skill,goalOf(top.g,top.l)):undefined;g.reset(...START);alone();if(mine)g.ease()};
  // with friends the ride keeps to the server's clock, so that everybody is at the same second of the race. who was away for a moment has stood still meanwhile
  let counted=9;const together=(dt,now)=>{const t=room.t;let d=t-g.time;if(d>.8){g.time=t-dt;d=dt}d=Math.max(0,d);const n=Math.max(1,Math.ceil(d*120-.01)),h=d/n;if(d>0)for(let i=0;i<n;i++){const go=g.time+h>0;if(go&&!g.done&&!g.crash&&g.v<1)g.v=PUSH;own=M.on?{steer:0,slide:false,tuck:false}:input(h);if(!go)g.wait(h);else{const k=ended?clamp((RUN.STOP-g.s)/14,0,1):1;g.step(h*k,own);g.time+=h*(1-k)}room.step(h,g.time)}
    const c=t<0?Math.ceil(-t):0;if(c!==counted&&c<=3){counted=c;pop(c?String(c):'Go',c?`${room.of} riders`:'',c?950:900,2)}if(own)room.send(own,now/1e3)};
  let own=null;   // what the person's own keys ask for right now
  let ended=0;const panel={e:$('end'),shown:false};   // ended: seconds since the line
  // whether he was beaten and by how much, then the time, the points and one thing to tell others: the closest pass, or the top speed if no car came close
  const finish=()=>{if(room){ended=1e-6;net?.say({k:'done',t:g.done.t});results();return}$('e_list').hidden=true;const t=g.done.t,m=g.mate,first=!m||m.gap<0,lead=m?Math.abs(m.gap)/Math.max(first?m.r.v:g.v,8):0,sum=Math.round(g.slides)+g.passes+timeWorth(t)+(m&&first?500:0)+(RUN.extra?.(g)||[0])[0],rec=mine&&whole,oldT=top.t,oldP=top.p,newT=rec&&!(oldT<=t),newP=rec&&!(oldP>=sum),inch=Math.max(1,Math.round(g.close*39.37));ended=1e-6;g.score=sum;
    if(rec){if(newT)top.t=t;if(newP)top.p=sum;delete top.d;if(first){road++;next=true;meet()}else if(g.skill==='medium')top.l++;keep();map.mark(0)}
    const put=(k,v,w,best)=>{$(k).textContent=v;$(k+'_').textContent=w;$(k+'_').classList.toggle('new',!!best)};$('e_who').textContent=!m?t.toFixed(1)+' s':first?`You beat ${riders.them}`:`${riders.them} wins`;$('e_by').textContent=!m?'':`by ${lead<.1?Math.max(.01,lead).toFixed(2):lead.toFixed(1)} s`;
    put('e_t',`${t.toFixed(1)} s`,!rec||oldT===undefined?'time':newT?'your best time':`time, best ${oldT.toFixed(1)}`,newT&&oldT!==undefined);put('e_a',num(sum),!rec||oldP===undefined?'points':newP?'points, your most':`points, most ${num(oldP)}`,newP&&oldP!==undefined);
    if(inch<=24)put('e_b',inch<12?`${inch} in`:`${Math.floor(inch/12)} ft${inch%12?` ${inch%12} in`:''}`,'closest pass');else put('e_b',`${Math.round(g.top*2.23694)} mph`,'top speed');$('e_do').textContent=phone?first&&rec?'Tap for the next ride':'Tap to ride it again':first&&rec?'next ride':'same ride again';$('e_next').hidden=!(NEXT&&first&&rec);if(NEXT)$('e_nx').textContent=(phone?'Ride ':'')+NEXT.word;$('e_go').style.visibility=mine?'':'hidden'};
  // ---------- film a clip: C starts the ride over and records the live picture and sound at 1920 x 1080. C again, or the end of the road, stops it
  // a race with friends: everybody who has come down, by their times, and who is still on the way
  const results=()=>{const l=[{name:riders.name,own:1,t:g.done.t},...room.friends.filter(f=>!f.gone).map(f=>({name:f.name,t:f.time}))].sort((a,b)=>(a.t||1e4)-(b.t||1e4)),n=l.findIndex(q=>q.own)+1;$('e_who').textContent=n===1?'You win':`${nth(n)} place`;$('e_by').textContent='';
    $('e_list').hidden=false;$('e_list').replaceChildren(...l.map((q,i)=>{const e=document.createElement('li');e.className=q.own?'own':q.t?'':'out';for(const t of[q.t?i+1:'',q.name,q.t?q.t.toFixed(1)+' s':'on the way']){const s=document.createElement('span');s.textContent=t;e.append(s)}return e}));$('e_do').textContent=phone?'Tap to go back to the room':'back to the room';$('e_next').hidden=true;$('e_go').style.visibility=''};
  const saver=window.claude?.use?.('downloads');let dl=null;saver?.then?.(d=>dl=d,()=>{});const card=$('card');let prep=false,rolled=0;
  const filmed=()=>{filming=null;lit();cv.style.objectFit='';fit();cut()};
  const offer=(b,ext,sec)=>{window.CLIP=b;$('cardt').textContent=`Clip ready: ${sec.toFixed(0)} seconds, ${Math.round(b.size/1e6)} MB`;const btn=$('save');btn.textContent='Save';btn.disabled=false;card.hidden=false;
    btn.onclick=async()=>{const filename=`ridgeline-${new Date().toISOString().slice(0,16).replace(/[-:T]/g,'')}.${ext}`;if(dl){btn.disabled=true;try{await dl.save({filename,data:b});card.hidden=true}catch(e){btn.disabled=false;btn.textContent=e?.code==='declined'?'Save':'Try again'}}else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);card.hidden=true}}};
  const film=async()=>{
    if(filming){filming.stop();return}if(testing||prep)return;snd.wake();
    filming={stop(){}};prep=true;lit();fit();cv.style.objectFit='contain';g.reset(...START);cut();fade=fadeTo=0;lastNear=-9;fresh();
    card.hidden=false;$('cardt').textContent='Getting ready to film';$('save').disabled=true;$('save').textContent='Save';
    const au=snd.stream();let rec=null,old=null;try{rec=await clip(cv,1920,1080,au)}catch(e){}
    if(!rec){old=await recorder(au);if(!old){filmed();prep=false;$('cardt').textContent='This browser can\'t film';return}}
    // the frames just before the opening are drawn but not kept: the first one of the clip is already steady, and the encoder is up to speed
    const lead=rec?+(Q.get('lead')||24):8;g.reset(...START,lead/30);cut();for(let i=0;i<lead;i++){for(let k=0;k<2;k++)g.step(1/60,autopilot(g));if(i===lead-1)rec?.roll();frame(g.view(),1/30,g.time);rec?.grab(1/30);await D.queue.onSubmittedWorkDone()}g.events.length=0;
    if(rec)filming={grab:dt=>rec.grab(dt),async stop(){const sec=rec.seconds;filmed();$('cardt').textContent='Putting the clip together';$('save').disabled=true;card.hidden=false;try{offer(await rec.stop(),rec.ext,sec)}catch(e){$('cardt').textContent=`The clip did not work: ${e?.message||e}`}}};
    else{filming=old;old.start()}
    rolled=last=lastDraw=performance.now();prep=false;$('cardt').textContent='Filming. C stops it'};
  // for browsers without an encoder that pages can use: the recorder they do have
  const recorder=async au=>{if(typeof MediaRecorder==='undefined'||!cv.captureStream)return null;
    const type=['video/mp4;codecs=avc1.640033,mp4a.40.2','video/mp4;codecs=avc1.640033,opus','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t)),parts=[],opt={mimeType:type,videoBitsPerSecond:42e6,audioBitsPerSecond:192e3},st=cv.captureStream(60);if(au)for(const t of au.getAudioTracks())st.addTrack(t);
    // a new picture size and a starting encoder both stall for a moment: let that happen on a recording that is thrown away
    try{const dry=new MediaRecorder(st,opt);dry.start();for(let i=0;i<16;i++){frame(g.view(),1/60,g.time);await D.queue.onSubmittedWorkDone();await new Promise(requestAnimationFrame)}dry.stop()}catch(e){}
    const m=new MediaRecorder(st,opt);let t0=0;m.onstart=()=>{t0=performance.now()};m.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};m.onstop=()=>{filmed();for(const t of st.getVideoTracks())t.stop();offer(new Blob(parts,{type:type.split(';')[0]}),type.includes('mp4')?'mp4':'webm',(performance.now()-t0)/1000)};return{start:()=>m.start(1000),stop:()=>m.stop()}};
  $('shut').onclick=()=>{card.hidden=true};
  // ---------- speed test: times the same seven places at several picture sizes, as fast as the graphics card can go
  let testing=false;const test=async()=>{if(testing)return;testing=true;const box=$('fps');box.hidden=false;const places=RUN.TEST||RUN.PLACES,sizes=[.6,.75,.85,1],rows=[];const show=t=>box.textContent=['Speed test, 1920 x 1080 window, ms a frame',`drawn at  ${places.map(p=>(p+' m').padStart(6)).join('')}   worst  even rate`,...rows,t||''].join('\n');show('running');
    for(const k of sizes){setSize(1920,1080,k);cut();const ms=[];for(const s of places){g.reset(s,21);const go=async n=>{for(let i=0;i<n;i++){g.step(1/60,autopilot(g));frame(g.view(),1/60,g.time)}await D.queue.onSubmittedWorkDone()};await go(5);const t0=performance.now();await go(24);ms.push((performance.now()-t0)/24);show(`running ${Math.round(1920*k)} x ${Math.round(1080*k)}`)}
      const w=Math.max(...ms);rows.push(`${(Math.round(1920*k)+'x'+Math.round(1080*k)).padEnd(10)}${ms.map(x=>x.toFixed(1).padStart(6)).join('')}  ${w.toFixed(1).padStart(5)}   ${w<15.8?60:w<32?30:'under 30'}   ${stats.parts.map(x=>x.toFixed(1)).join(' ')}`)}
    show('done. columns at the end: rider, rider shadow, scene, steadying, blur, final');window.SPEED=rows;fit();g.reset(...START);cut();last=lastDraw=performance.now();testing=false;tested=true};
  // what each part costs, only when the page was opened with #cost
  const costs=async()=>{if(testing)return;testing=true;const box=$('fps');box.hidden=false;await lab.run({g,frame,stats,D,setSize,cut,autopilot,show:t=>box.textContent=t});fit();g.reset(...START);cut();last=lastDraw=performance.now();testing=false;tested=true};
  let tested=false;
  // ---------- pacing: every picture is shown for the same number of screen refreshes. 60 a second when the slowest place allows it, else 40 on a 120 Hz screen, else 30
  let slideAt=-1e9,last=0,shown=0,ema=0,lastDraw=0;const pictures=()=>filming?(cost<12.5?60:30):P.rate;const seen=[];let log=[],work=0,parts='';const RIDES=window.RIDES=[];   // log: place on the road, time since the last picture, how much of it was this script
  const pace=now=>{const d=(now-last)/1000;last=now;P.refresh(d);period=P.period};
  // a card that is too slow for this level at its smallest size and pace gets the next lower one the next time the page is loaded
  let told_=false;const tooMuch=()=>{const i=NAMES.indexOf(level.name);if(told_||P.floor<4||i<1)return;told_=true;if(level.auto)keepQ({most:NAMES[i-1],when:Date.now()});pop(phone?'Picture quality':'Q: picture quality',level.auto?`${WORDS[NAMES[i-1]]} from the next start`:`${WORDS[NAMES[i-1]]} would run smoother`,2600,1)};
  // the first second and a half is drawn behind the loading text, at the real pace, so that the graphics card is up to speed. then the ride opens out of white
  let live=Q.has('slow'),born=0,demos=1;const open=()=>{stands();document.body.classList.add('on');LOAD.push(['done',performance.now()/1e3]);live=true;{let m=null;try{m=sessionStorage.getItem('low-sun-start');sessionStorage.removeItem('low-sun-start')}catch(e){}if(m){mode=m;mine=true}else if(!window.HANDS)M.open(riders.asked?'main':'hello')}begin();g.events.length=0;cut();fresh();{let c=null;try{c=sessionStorage.getItem('low-sun-room');sessionStorage.removeItem('low-sun-room')}catch(e){}if(c&&online&&!window.HANDS){if(riders.asked)enter(c);else guest=c}}lastNear=-9;seen.length=0;fade=1;fadeTo=0;say('');};g.reset(...START);cut();if(live)open();
  // at most three pictures are under way at once, which only acts when the graphics card is really jammed. two cost a frame a second on the M1 Pro and cured no long picture. RIDE.line=0 takes the limit away
  let line=0,waited=0;let LINE=+(Q.get('line')??3)||99;
  const loop=now=>{requestAnimationFrame(loop);pace(now);const rate=pictures();if(now-lastDraw<(1/rate-period*.5)*1000||line>=LINE)return;   // by the clock, not by counting refreshes: the browser leaves some out while the graphics card is busy
    const real=(now-lastDraw)/1000;lastDraw=now;show(now);if(M.on)M.pad(now);if(!live&&(born+=Math.min(real,.5))>1.5)open();if(real>.25&&!Q.has('slow')||paused||testing||prep||document.hidden){return}
    const dt=filming&&now-rolled<1200?1/rate:Math.min(1,Math.max(1,Math.round(real/period))*period);ema+=(real-ema)*.05;if(live){log.push([g.s,real*1e3,work,parts,stats.gpu,stats.parts,now-told[1]<250?told[0]:'']);}const begun=performance.now();seen.push(real);if(seen.length>120)seen.shift();
    // without a clock on the card, how long it took until the picture was done stands in for it
    if(live&&!fixed&&!filming&&!force){if(P.drawn(real,ts?stats.gpu:waited,work))resize();if(P.floor)tooMuch()}
    const calm=room&&g.party?1:ended?(1-(RUN.CALM??.76)*sst(0,.9,ended))*clamp((RUN.STOP-g.s)/14,0,1):g.crash&&!hurry&&!still_?g.slowed:1,n=Math.max(1,Math.ceil(dt*120-.01)),h=dt/n*calm;if(ended)ended+=dt;if(room&&g.party)together(dt,now);else for(let i=0;i<n;i++){const a=mine?input(h):null;own=a;if(a&&rides&&g.guided&&(a.slide||Math.abs(a.steer)>.3))g.mine=true;g.step(h,!a?autopilot(g):g.guided?guide(a):a)};   // who has ridden before is in charge as soon as they steer
    for(const[what,q,pts]of g.events.splice(0)){if(RUN.say?.(what,q,{g,snd,pop,mine,live},pts))continue;if(what==='near'){const two=g.time-lastNear<.5;lastNear=g.time;{const w=two?'Between them':'Close pass';room?pop(w,'',900):pop(`+${g.near.pts}`,w)}snd.horn(q.u<g.u?-1:1,g.near.pts/300)}else if(what==='mate'){if(mine)pop(`+${pts}`,`Past ${riders.them}`,1300,1)}else if(what==='finish'){finish();if(mine){rides++;downs++}}else if(what==='clear'){{const w=q==='works'?'Through the roadworks':'Past the rocks';if(room)pop(w,'',1100);else if(mine)pop(`+${pts}`,w)}}else if(what==='stone'){if(live)snd.stone(q,g)}else if(what==='birds'){if(live)snd.birds()}else if(what==='cone'){if(live)snd.cone()}else if(what==='knock'){if(live&&!g.crash)snd.pebble(clamp(q*.85,.2,1))}else{if(!live)continue;snd.crash(g.fall);hurry=false;if(room){pop('Crashed',g.fall.by?'into a car':g.fall.rock?'into a rock':'off the road',1500,2);continue}const went=g.endless&&mine&&whole?gone():0,most=went>(top.e||0);if(most){top.e=went;keep()}const down_=Math.min(g.s,FINISH)-START[0];if(mine&&whole&&!g.endless&&top.t===undefined&&!(top.d>=down_)){top.d=down_;keep();map.mark(START[0]+down_)}
        // what he fell over. until the first ride to the end, a fall off the road says what to do about it
        const why=mine&&!downs&&{fast:`too fast for the bend, hold ${SLIDE} sooner`,cut:'too tight on the inside'}[g.why]||(g.fall.by?'into a car':g.fall.rock?'into a rock':'off the road');
        if(went)pop(far(went),`${why}\n${most?'your farthest yet':`your farthest is ${far(top.e)}`}${rides<4?`\n${AGAIN}: ride again`:''}`,3400,2);else pop('Crashed',why+(mine&&rides<4?`\n${AGAIN}: same ride again`:''),mine&&rides<4?2600:1900,2);if(mine)rides++}}
    // a fall is watched until the body lies still, or until it has gone far down the bank. a key held all the while shortens it, one pressed during the fall ends it
    if(g.crash>(room?hurry?1.4:2.4:hurry?.8:mine&&(down.size||thumbs&&thumbs.hold.size)?2.4:g.gone?2.2:4.6)||g.fall?.still>.5)fadeTo=fadeTo||1;
    if(mine&&!downs&&!slid&&!g.crash){if(own.slide&&g.slideW>.5&&!g.guided)slid=true;else if(past(RUN.TIPS[1]))pop(`Hold ${SLIDE}`,'to slide through the bend')}
    if(mine&&!downs&&!tucked&&!g.crash){if(own.tuck&&g.tuck>.6&&!g.guided)tucked=true;else if(past(RUN.TIPS[0]))pop(phone?'Hold Tuck':'Hold up','to tuck and go faster')}
    // both hairpins, for whoever has not come down yet, until they are round them, and is too fast for them
    if(mine&&!downs)for(const b of bends){if(g.crash){if(g.s>b.at&&g.s<b.end)b.new=true}else if(g.s>b.end){if(seenAt<=b.end&&!fadeTo)b.new=false}else if(b.new&&past(b.at)&&g.v>b.v)pop('Sharp bend',`hold ${SLIDE} early to slow down`,1700,1)}
    seenAt=g.s;
    // an endless ride goes on through the tunnel at the end of the road and out of it at the top, without a break: in the middle of it only the numbers change
    {const w=g.wrap();if(w){move(w);trip={m:trip.m+w.L,lap:trip.lap+1};if(mine)g.mine=true;seenAt=g.s;alone()}}
    if(ended){if(!panel.shown&&ended>.35){panel.shown=true;panel.e.classList.remove('off');document.body.classList.add('over')}
      if(filming?.grab||filming?.stop&&!prep){if(ended>3.2)filming.stop()}else if(!mine&&!room&&ended>5)fadeTo=1}
    fade+=(fadeTo-fade)*(1-Math.exp(-dt*(fadeTo?g.crash||ended?11:5:rides?4.5:2.6)));if(fadeTo&&fade>.97&&room&&g.party===room&&g.crash){g.again();cut();fadeTo=0;hurry=false}else if(fadeTo&&fade>.97){demos++;begin();cut();fadeTo=0;lastNear=-9;fresh();RIDES.push(log);log=[];if(P.g>0&&!fixed&&!force&&!filming)keepQ({fit:{...kept.fit,[FIT]:+P.whole.toFixed(1)}})}veil.style.opacity=fade<.004?0:fade;
    const view=g.view();if(lens.on&&!g.crash)lens.shoot(view,dt);if(phone)view.c={...(lens.on||g.crash?view.c:upright(view.c,view.r.P)),fov:open_(view.c.fov)};view.slow=calm;const ridden=performance.now()-begun;frame(view,dt,g.time);name(view);line++;{const t0=performance.now(),done=()=>{line--;waited=performance.now()-t0};D.queue.onSubmittedWorkDone().then(done,done)}filming?.grab?.(dt);snd.set(g,dt,calm);if(!g.crash&&!ended)map.set(g);work=performance.now()-begun;const sp=stats.split;parts=work>30&&sp?` (ride ${ridden.toFixed(0)}, body ${sp[0].toFixed(0)}, shadows ${sp[1].toFixed(0)}, picture ${sp[2].toFixed(0)}, sending ${sp[3].toFixed(0)}, sound ${(work-ridden-sp[0]-sp[1]-sp[2]-sp[3]).toFixed(0)})`:'';
    if(++shown%3===0&&mine&&!g.crash&&!ended)$('clock').firstChild.textContent=g.endless?far(gone()):Math.max(0,g.time).toFixed(1);
    if(shown%3===0)RUN.hud?.(g,{mine,ended,map,snd,slow:calm});
    if(shown%6===0){$('mph').textContent=Math.round(g.v*2.23694);$('pts').textContent=room?`${nth(room.rank)} of ${room.of}`:num(g.score);{const n=g.crash||ended||room?0:g.chain,x=$('x');x.textContent=n>1?`x${n}`:'';x.style.opacity=n>1?clamp((4.5-(g.time-g.chainT))/1.2,.25,1):0}
      // while he slides it counts up. what it came to stays for a second and a bit after the board is straight again
      const on=g.slideRun>0,run=on?[g.slideRun,g.runPts]:g.lastRun;if(on)slideAt=now;$('sl').style.opacity=run&&run[0]>3&&now-slideAt<1300?1:0;$('sl').classList.toggle('sum',!on);if(run)$('slm').textContent=`${(run[0]*3.28084).toFixed(0)} ft`+(run[1]>=10&&!room?`  +${num(run[1])}`:'');
      if(!$('fps').hidden&&!tested){const a=[...seen].sort((x,y)=>x-y);$('fps').textContent=`${(1/ema).toFixed(0)} fps, aiming for ${pictures().toFixed(0)} on a ${(1/period).toFixed(0)} Hz screen, ${WORDS[level.name]}${level.auto?' (auto)':''}\n${level.who}\ndrawn ${size().slice(0,2).join(' x ')}, shown ${size().slice(2).join(' x ')}${light(hdr&&!filming)?', HDR':''}\nslowest 1 in 20: ${(a[Math.floor(a.length*.95)]*1000).toFixed(1)} ms\ngraphics card: ${stats.gpu.toFixed(1)} ms\n${stats.parts.map(x=>x.toFixed(1)).join(' ')}\n${Math.round(stats.tris/1000)}k triangles, ${Math.round(scale*100)}% size\nwarm-up ${cost.toFixed(1)} ms\nloading: ${LOAD.map(([t,s],i)=>LOAD[i+1]?`${t} ${(LOAD[i+1][1]-s).toFixed(1)} s`:'').filter(Boolean).join(', ')}, in all ${LOAD.at(-1)[1].toFixed(1)} s\nlongest waits: ${[...log].sort((x,y)=>y[1]-x[1]).slice(0,4).map(x=>`${x[1].toFixed(0)} ms at ${x[0].toFixed(0)} m, script ${x[2].toFixed(0)}${x[3]||''}${x[6]?`, just after "${x[6]}"`:''}`).join('\n  ')}`}}};
  // ---------- the names over the two heads. they keep nearly the same size on the screen: the rival's gets a little smaller with the distance and is gone where one could not tell who it is anyway
  const tags=['tag0','tag1','tag2','tag3'].map(id=>({e:$(id),t:null,w:0,h:0,o:-1,up:0})),name=v=>{const c=v.c,W=innerWidth,H=innerHeight,T=Math.tan(c.fov*Math.PI/360),at=[];document.body.classList.toggle('tags',M.on&&(M.page.name==='hello'||M.page.name==='play'||room&&M.page.name==='pause'));
    tags.forEach((q,i)=>{const h=stats.heads?.[i],t=!i?riders.name:room?room.friends[i-1]?.name||'':i>1?'':riders.them;if(q.t!==t){q.t=q.e.textContent=t;q.w=0}if(!q.w){q.w=q.e.offsetWidth;q.h=q.e.offsetHeight}let o=0;
      if(h){const d=[h[0]-c.c[0],h[1]-c.c[1],h[2]+.25-c.c[2]],dot=a=>d[0]*a[0]+d[1]*a[1]+d[2]*a[2],z=dot(c.F);if(z>.8){const k=i?clamp(Math.sqrt(7/z),.72,1):1,x=(1+dot(c.R)/z/T)*W/2;let y=H/2-dot(c.U)/z/T*W/2-q.h*k/2;const wide=.5/z/T*W/2;o=.92*(i?1-sst(55,85,z):1-sst(0,.35,g.crash));
          // where the rival is hidden behind the player, or both names would stand in one place, the rival's goes over the player's
          let lift=0;for(const a of at){const gap=(a.h+q.h*k)/2+2,y_=y-lift;if(Math.abs(a.x-x)<Math.max((a.w+q.w*k)/2+8,q.w*k/2+a.wide)&&y_>a.y-gap&&y_<a.y+a.wide*3.2)lift=y-a.y+gap}if(i){q.up+=(lift-q.up)*.16;y-=q.up}
          y=Math.max(y,q.h);at.push({x,y,w:q.w*k,h:q.h*k,wide});q.e.style.transform=`translate(${(x-q.w/2).toFixed(1)}px,${(y-q.h/2).toFixed(1)}px) scale(${k.toFixed(3)})`}}
      o=+o.toFixed(2);if(o!==q.o){q.o=o;q.e.style.opacity=o}})};addEventListener('resize',()=>{for(const q of tags)q.w=0});
  window.RIDE={g,snd,stats,get room(){return room},get net(){return net},enter,get line(){return LINE},set line(n){LINE=n||99},get log(){return log},P,level,get rate(){return pictures()},get scale(){return scale},get seen(){return seen},
    // where a ride costs what: for each 100 m the usual time of the graphics card and of its six steps (rider, shade maps, scene, steadying, blur, final), in ms. n: which ride, the last one if left out
    where(n=RIDES.length-1){const l=RIDES[n]||log,mid=a=>a.sort((x,y)=>x-y)[a.length>>1]||0,o={};for(const q of l)if(q[4])(o[Math.floor(q[0]/100)]??=[]).push(q);return Object.entries(o).map(([k,a])=>`${k*100} m  ${mid(a.map(q=>q[4])).toFixed(1)}  =  ${a[0][5].map((_,i)=>mid(a.map(q=>q[5][i])).toFixed(1)).join('  ')}`).join('\n')},get cost(){return cost},set scale(v){scale=v;fit();cut()},go(s){g.reset(s,21);cut();fresh();whole=false},set mine(v){mine=v}};
  requestAnimationFrame(t=>{last=lastDraw=t;requestAnimationFrame(loop)});
}
