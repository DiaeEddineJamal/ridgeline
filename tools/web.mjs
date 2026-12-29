// Puts the game for the browser into dist-web/, which the race server gives out as well (server/wrangler.jsonc). The same scripts and pictures as the desktop app (dist.mjs), and what only a visitor over the internet needs:
// - all files lie in a folder named after what is in them, so a browser can keep them for good and still gets a new version at once
// - the textures of trees, cliffs and props are there a second time at half their width, which is what phones and the lower picture qualities use (main.js: halved)
// - the first scripts are named in the page, so that they come all at once
// needs ImageMagick (magick)
import {readFileSync as read,writeFileSync as write,mkdirSync as dir,rmSync,readdirSync as list,cpSync as cp,statSync,existsSync} from 'node:fs';
import {kept} from './kept-back.mjs';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const OUT='dist-web',HOME='https://ridgeline.ridgeline-game.workers.dev',KEEP='node_modules/.half/',HALF=/^(ta|tn|cd|cn|wd|wn|pd|pn)_\d+\.(webp|jpg)$/;
const PLACES=list('.').filter(d=>/^assets/.test(d)&&!kept(d)),js=list('.').filter(f=>f.endsWith('.js')&&!kept(f)),files=[...js,...PLACES.flatMap(d=>list(d,{recursive:true}).map(f=>d+'/'+f.replaceAll('\\','/')).filter(f=>!f.endsWith('.txt')&&statSync(f).isFile()))];
// the half ones are made once and kept
dir(KEEP,{recursive:true});const half={};let less=0;
for(const f of list('assets').filter(f=>HALF.test(f))){const id=createHash('sha1').update(read('assets/'+f)).digest('hex').slice(0,10),n=f.replace(/\.\w+$/,'')+'_half.webp',k=KEEP+id+'.webp',normal=/^.n_/.test(f);
  if(!existsSync(k))execFileSync('magick',['assets/'+f,'-filter','Box','-resize','50%','-quality',normal?'90':'86','-define','webp:method=6','-define','webp:alpha-quality=95',...(normal?['-define','webp:use-sharp-yuv=true']:[]),k]);half[f]=n;less+=statSync('assets/'+f).size-statSync(k).size;half[f+' ']=k}
const hash=createHash('sha1');for(const f of files)hash.update(f).update(read(f));hash.update(JSON.stringify(half));const at=`a/${hash.digest('hex').slice(0,10)}/`,to=`${OUT}/${at}`;
rmSync(OUT,{recursive:true,force:true});for(const d of PLACES)dir(to+d,{recursive:true});
for(const f of files)cp(f,to+f);for(const f in half)if(!f.endsWith(' '))cp(half[f+' '],`${to}assets/${half[f]}`);else delete half[f];
// the icon has black corners: once cut to its middle, whole for systems that round it themselves (iPhone, Android, Mac), and once with corners one can see through
const icon=(n,size,round)=>execFileSync('magick',['src-tauri/icons/icon.png','-shave','24x24','-resize','512x512!',...(round?['(','-size','512x512','xc:black','-fill','white','-draw','roundrectangle 0,0 511,511 92,92',')','-alpha','off','-compose','CopyOpacity','-composite']:['-alpha','off']),'-resize',`${size}x${size}`,`${OUT}/${n}`]);
for(const s of[32,192,512])icon(`icon-${s}.png`,s,true);icon('icon-full-512.png',512);icon('icon-full-180.png',180);cp('docs/start.jpg',OUT+'/preview.jpg');
write(OUT+'/manifest.webmanifest',JSON.stringify({id:'/',name:'Ridgeline',short_name:'Ridgeline',description:'Downhill longboarding into the low sun.',start_url:'/',scope:'/',categories:['games','sports'],display:'fullscreen',orientation:'any',background_color:'#0a0d12',theme_color:'#0a0d12',icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png'},{src:'/icon-512.png',sizes:'512x512',type:'image/png'},{src:'/icon-full-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}],screenshots:[{src:'/preview.jpg',sizes:'1920x1080',type:'image/jpeg',form_factor:'wide',label:'Racing down the coast road'},{src:'/preview.jpg',sizes:'1920x1080',type:'image/jpeg',label:'Racing down the coast road'}]}));
write(OUT+'/_headers','/a/*\n  Cache-Control: public, max-age=31536000, immutable\n/sw.js\n  Cache-Control: no-cache\n');write(OUT+'/sw.js',read('tools/sw.js','utf8').replace('@AT@',at));
// what main.js asks for before it does anything else
const first=new Set(),need=f=>{if(first.has(f))return;first.add(f);for(const m of read(f,'utf8').matchAll(/^import[^'"]*['"]\.\/([\w-]+\.js)['"]/gm))need(m[1])};need('main.js');need('play.js');
const about='Downhill longboarding into the low sun, on a phone or a computer. Race the rival, ride without end, or race your friends live.';
const head=`<meta name="description" content="${about}"><meta name="theme-color" content="#0a0d12"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon-32.png"><link rel="apple-touch-icon" href="/icon-full-180.png"><meta name="apple-mobile-web-app-title" content="Ridgeline">
<meta property="og:title" content="Ridgeline"><meta property="og:description" content="${about}"><meta property="og:image" content="${HOME}/preview.jpg"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
${[...first].map(f=>`<link rel="modulepreload" href="${at}${f}">`).join('')}
<script>window.WEB=${JSON.stringify({at,half,less})};addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.OFFER=e;dispatchEvent(new Event('offer'))});if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))</script>
</head>`;
const page=read('index.html','utf8');for(const s of['</head>','src="main.js"'])if(page.split(s).length!==2)throw new Error('the page has changed: '+s);
write(OUT+'/index.html',page.replace('</head>',()=>head).replace('src="main.js"',`src="${at}main.js"`));
const all=list(to,{recursive:true}).map(f=>to+f).filter(f=>statSync(f).isFile()),big=all.filter(f=>statSync(f).size>25*2**20);if(big.length)throw new Error('over 25 MB: '+big);
console.log(`${OUT}: ${all.length} files, ${(all.reduce((a,f)=>a+statSync(f).size,0)/1e6).toFixed(0)} MB, ${(less/1e6).toFixed(0)} MB less for phones`);
