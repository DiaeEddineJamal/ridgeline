// Another map from the lobby: is everybody told, does everybody come back to the seat they had, and is the host still the host. needs the room server on this computer (npm run dev in server/).   node test/lobby.mjs
const B=process.argv[2]||'http://127.0.0.1:8787',H={origin:'http://localhost:5173'},wait=ms=>new Promise(f=>setTimeout(f,ms));let bad=0;const is=(what,ok,more='')=>{if(!ok)bad++;console.log(ok?'ok  ':'BAD ',what,more)};
for(let i=0;i<60;i++){try{await fetch(B+'/new',{headers:H});break}catch(e){await wait(500)}}
const open=async road=>(await(await fetch(`${B}/new?road=${road}&m=3`,{method:'POST',headers:H})).json()).code;
const join=(code,name,v=3,seat=0)=>new Promise((f,g)=>{const w=new WebSocket(`${B.replace('http','ws')}/join/${code}?m=3${seat?'&seat='+seat:''}`,{headers:H}),p={w,name,state:null,n:0,say:o=>w.send(JSON.stringify(o)),close:()=>w.close()};w.onopen=()=>p.say({k:'me',v,name,who:'me'});w.onmessage=e=>{if(typeof e.data!=='string')return;const d=JSON.parse(e.data);if(d.k==='room'){p.state=d;p.n++;if(p.n===1)f(p)}else if(d.k==='no')g(new Error(d.why));else p[d.k]=d};w.onerror=()=>g(new Error('line'))});
const c=await open('agadir'),a=await join(c,'Ana');await wait(60);const b=await join(c,'Ben');await wait(60);const d=await join(c,'Dan');await wait(150);
is('host may change the map',a.state.roads===true&&a.state.host===a.state.you);const ids=[a,b,d].map(p=>p.state.you);
b.say({k:'road',road:'khenifra'});await wait(150);is('somebody else may not',a.state.road==='agadir');a.say({k:'road',road:'nowhere'});await wait(150);is('nor to a road that does not exist',a.state.road==='agadir');
a.say({k:'road',road:'khenifra'});await wait(200);is('everybody is told',[a,b,d].every(p=>p.state.road==='khenifra'));
// all of them load it: the last in the list is the quickest one back
for(const p of[a,b,d])p.close();await wait(200);const d2=await join(c,'Dan',3,ids[2]);await wait(100);const x=await join(c,'Eve');await wait(100);const b2=await join(c,'Ben',3,ids[1]);await wait(100);const a2=await join(c,'Ana',3,ids[0]);await wait(200);
is('each has the seat from before',[a2,b2,d2].every((p,i)=>p.state.you===ids[i]),[a2,b2,d2].map(p=>p.state.you).join());is('somebody new gets a free one',!ids.includes(x.state.you));is('the host is still the host',a2.state.host===ids[0]&&a2.state.list[0].name==='Ana');
a2.say({k:'go'});await wait(250);is('and starts the race there',!!d2.go&&d2.state.road==='khenifra'&&d2.go.grid.length===4);a2.say({k:'road',road:'coast'});await wait(150);is('no change while they race',a2.state.road==='khenifra');
{const c=await open('coast'),n=await join(c,'New');await wait(50);const o=await join(c,'Old',2);await wait(150);is('not with an older version of the game in the room',n.state.roads===false);n.say({k:'road',road:'canyon'});await wait(150);is('  and it stays where it is',n.state.road==='coast');n.close();o.close()}
for(const p of[a2,b2,d2,x])p.close();console.log(bad?bad+' BAD':'all good');process.exit(bad?1:0);
