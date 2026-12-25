// what changes in sound.js: every place is named, and each must be there exactly once
import fs from'fs';const R='C:/Users/Luziv/Desktop/Low Sun (Copy)/.claude/worktrees/six-riders/';let s=fs.readFileSync(R+'sound.js','utf8');const sw=(a,b)=>{if(s.split(a).length!==2)throw Error('not once: '+a);s=s.replace(a,()=>b)};
sw("const clamp=(x,a,b)=>","import{White,SNOW}from'./snow-sound.js';import{RUN}from'./world.js';\nconst clamp=(x,a,b)=>");
sw("for(const f of new Set([...Object.values(KNOCKS)","if(RUN.GATE)Object.assign(FILES,SNOW);   // only a run with snow fetches them\nfor(const f of new Set([...Object.values(KNOCKS)");
sw("this.passes=new Map();this.nextPass=0;","this.white=R.snow_b?new White(this,loop):null;this.passes=new Map();this.nextPass=0;");
sw("leap(){const n=","leap(snow){if(snow&&this.white)return;const n=");
sw("land(k){if(!this.a)return;","land(k,on){if(!this.a)return;if(on&&this.white)return this.white.land(on.hard,on.deep||0,on.wing);");
sw("if(snow)S(this.wetR?.g,.50*Math.pow(k,1.2)*(1+1.4*d),.06);","const W_=this.white;if(snow&&!W_)S(this.wetR?.g,.50*Math.pow(k,1.2)*(1+1.4*d),.06);");
sw("if(fly)S(this.windA.g,1.25*air*g1,.10);","if(fly)S(this.windA.g,1.25*air*g1,.10);if(W_){const q=W_.set(g,dt,S,low,wave);if(q<1){S(this.windA.g,1.25*air*g1*q,.10);S(this.windB.g,.62*air*k*g2*q,.12);S(this.cloth?.g,0,.1)}}");
sw("*(g.snow?.10:1);\n","*(g.snow?W_?0:.10:1);\n");sw("(g.snow?.08:1)*1.1*sst(.35,.9,d)","(g.snow?W_?0:.08:1)*1.1*sst(.35,.9,d)");
fs.writeFileSync('sound-patched.js',s.replace("'./world.js'",JSON.stringify('file:///'+R+'world.js')));
