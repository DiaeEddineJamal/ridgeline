// Puts what the desktop app is built from into two folders.
// dist/: the page and its scripts, which are packed into the program, and files.json, the list of everything in pack/
// pack/: the pictures, sounds and roads, each named after what is in it (sha256). they lie beside the program (files/), so an update brings only the ones that are new (src-tauri/src/files.rs)
import {cpSync,rmSync,mkdirSync,readdirSync,readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';import {createHash} from 'node:crypto';import {kept} from './kept-back.mjs';
rmSync('dist',{recursive:true,force:true});mkdirSync('dist');mkdirSync('pack',{recursive:true});const files={};
for(const f of readdirSync('.'))if(kept(f))continue;else if(f==='index.html'||f.endsWith('.js'))cpSync(f,'dist/'+f);
  else if(/^assets/.test(f)&&statSync(f).isDirectory())for(const n of readdirSync(f,{recursive:true})){const p=(f+'/'+n).replaceAll('\\','/');if(!statSync(p).isFile())continue;if(!/^[\w./-]+$/.test(p))throw new Error('a name that does not fit in an address: '+p);
    const b=readFileSync(p),id=createHash('sha256').update(b).digest('hex');files[p]=[id,b.length];if(!existsSync('pack/'+id)||statSync('pack/'+id).size!==b.length)writeFileSync('pack/'+id,b)}
const ids=new Set(Object.values(files).map(q=>q[0]));for(const f of readdirSync('pack'))if(!ids.has(f))rmSync('pack/'+f);
// from: where each of these files can be had one by one, for good: this very commit on GitHub
const {GITHUB_REPOSITORY:repo,GITHUB_SHA:sha,FILES_FROM}=process.env,from=FILES_FROM||(repo&&sha?`https://raw.githubusercontent.com/${repo}/${sha}/`:'');
writeFileSync('dist/files.json',JSON.stringify({from,files}));
console.log(`dist: ${readdirSync('dist').length} files. pack: ${ids.size} files, ${([...ids].reduce((a,i)=>a+statSync('pack/'+i).size,0)/1e6).toFixed(0)} MB`);
