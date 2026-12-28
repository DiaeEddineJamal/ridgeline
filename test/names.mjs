// A name brought in from another file and given to something else in this one: whoever then calls it gets the wrong thing. That is how the settings once stopped opening. node test/names.mjs
// looked at by hand: these are used only within the few lines that make them
const KNOWN=['game.js want','game.js free','main.js lit','play.js go','play.js why'];
import fs from 'node:fs';const dir=new URL('../',import.meta.url);let bad=0;
const plain=t=>t.replace(/\/\*[\s\S]*?\*\//g,' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g,'$1').replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g,"''");
for(const n of fs.readdirSync(dir).filter(n=>n.endsWith('.js'))){const raw=fs.readFileSync(new URL(n,dir),'utf8'),names=new Set();for(const m of raw.matchAll(/import\s*\{([^}]*)\}\s*from/g))for(const p of m[1].split(',')){const a=p.trim().split(/\s+as\s+/).pop();if(a)names.add(a)}
  const t=plain(raw);for(const a of names){if(KNOWN.includes(n+' '+a))continue;const q=a.replace(/\$/g,'\\$');if(new RegExp(`\\b(?:let|const|var|function)\\s+${q}\\s*(?:[=;,(]|$)`,'m').test(t)&&new RegExp(`\\b${q}\\(`).test(t)){bad++;console.log(`BAD  ${n}: ${a} comes from another file and is made anew here`)}}}
console.log(bad?bad+' BAD':'ok   no name brought in is given to something else\nall good');process.exit(bad?1:0);
