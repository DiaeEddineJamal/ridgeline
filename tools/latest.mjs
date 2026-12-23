// What installed copies ask for: latest.json, written by the release (.github/workflows/release.yml).   node tools/latest.mjs version address-of-the-release folder
// windows-x86_64: the whole game, for versions up to 1.0.6 and for when the parts can't be had. windows-x86_64-small: only the program. pack: which files it needs beside it, and from where (src-tauri/src/files.rs)
import {readFileSync as read,writeFileSync} from 'node:fs';
const [,,version,at,dir]=process.argv,one=f=>({signature:read(`${dir}/${f}.sig`,'utf8').trim(),url:`${at}/${f}`}),pack=JSON.parse(read('dist/files.json','utf8'));
if(!pack.from)throw new Error('nobody could fetch the files: dist/files.json does not say from where');
writeFileSync(`${dir}/latest.json`,JSON.stringify({version,pub_date:new Date().toISOString(),platforms:{'windows-x86_64':one('Ridgeline-setup.exe'),'windows-x86_64-small':one('Ridgeline-update.exe')},pack}));
