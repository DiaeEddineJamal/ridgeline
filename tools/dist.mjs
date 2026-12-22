// Puts what the game needs into dist/, which the desktop app is built from: the page, its scripts and the two folders of assets
import {cpSync,rmSync,mkdirSync,readdirSync} from 'node:fs';
rmSync('dist',{recursive:true,force:true});mkdirSync('dist');
for(const f of readdirSync('.'))if(f==='index.html'||f.endsWith('.js')||f==='assets'||f==='assets-canyon')cpSync(f,'dist/'+f,{recursive:true});
