// Keeps the game in the browser, so that it opens at once and without the internet too (races with friends need it). AT: the folder all files lie in, written in by web.mjs; another folder is another version, and the old one is thrown away
const AT='@AT@',NAME='ridgeline '+AT;
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(NAME).then(c=>c.add(new Request('/',{cache:'reload'}))))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(n=>n.startsWith('ridgeline ')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
  // the page: always the newest, and the kept one only without a connection
  if(q.mode==='navigate'&&u.pathname==='/')e.respondWith(fetch(q).catch(()=>caches.match('/',{ignoreSearch:true}).then(r=>r||Response.error())));
  // the files never change
  else if(u.pathname.startsWith('/'+AT))e.respondWith(caches.open(NAME).then(async c=>{const had=await c.match(u.pathname);if(had)return had;const r=await fetch(q);if(r.status===200)e.waitUntil(c.put(u.pathname,r.clone()).catch(()=>{}));return r}))});
