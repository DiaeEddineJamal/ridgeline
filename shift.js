// From one time of day to another while the ride goes on. The light of the other time is loaded in the background, everything that carries light is looked up in it, and then all of it slides over: the light in the land and on the plants, the sky, what things mirror, mist, stars and lamps. The sun goes out before the moon comes up, so shadows never jump from one direction to the other.
// On a computer only: it needs the land once more in the ordinary memory. Worked on a few milliseconds a picture.
import {TIMES} from './times.js';
import {around} from './loop.js';
const {min,max,floor,round}=Math,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const de=(v,o,i)=>{const k=2**((v>>>27)-24);o[i]=(v&511)*k;o[i+1]=(v>>>9&511)*k;o[i+2]=(v>>>18&511)*k},en=(r,g,b)=>{const m=max(r,g,b,1e-9),e=min(31,max(0,floor(Math.log2(m))+16)),k=2**(24-e),q=x=>min(511,max(0,round(x*k)));return(q(r)|q(g)<<9|q(b)<<18|e<<27)>>>0};
const A=[0,0,0],B=[0,0,0],blend=(a,b,t)=>{if(a===b)return a;de(a,A,0);de(b,B,0);return en(mix(A[0],B[0],t),mix(A[1],B[1],t),mix(A[2],B[2],t))};
const full=h=>h>>10?2**((h>>10&31)-15)*(1+(h&1023)/1024):h/2**24;
export class Shift{
  // X: D, world, pieces, cliffs, soft, path, WJ, WB, sun, now (what the shaders are told), load(name, kind, folder), picture(folder) -> the sky as a texture, skyT, envT, tSky: the textures in use, sky(a, texture): lays it over the one in use with the weight a
  constructor(X,name){Object.assign(this,{X,name,t:0,ready:false,done:false});const{WJ,now}=X;this.from={sun:[...WJ.sun],sunE:[...WJ.sunE],Es:[...WJ.Es],...now};this.go=this.gather().catch(e=>{console.warn('time of day',e);this.failed=true})}
  async gather(){const{X,name}=this,{WJ,pieces,world,load}=X,T=TIMES[name],dir=X.folder(name),day=!dir;
    // the light of every file: for each part of it four half numbers a point
    const J=day?await load('world.json','json',''):await load('light.json','json',dir),of={},files=['world',...pieces.map(p=>p.name)];this.J=J;
    const own=(f,M_,b)=>{const o=of[f]={},H=new Uint16Array(b),take=(k,at,n,st)=>{const a=new Uint16Array(n*4);for(let i=0;i<n;i++)for(let e=0;e<4;e++)a[i*4+e]=H[at+i*st+e];o[k]=a};for(const[k,m]of Object.entries(M_.mesh))if(m.stride===48)take(k,m.off/2+20,m.n,24);for(const[k,m]of Object.entries(M_.inst||{}))take('i'+k,m.off/2+10,m.n,14);for(const[k,c]of Object.entries(M_.cliff||{}))o['c'+k]=H.slice(c.loff/2,(c.loff+c.llen)/2)};
    for(const f of files){if(day){const b=await load(f+'.bin','arrayBuffer','');own(f,f==='world'?J:J.pieces.find(p=>p.name===f),b);if(f==='world'){this.sky=new Uint32Array(b,J.sky.off,J.sky.w*J.sky.h);this.env=new Uint32Array(b,J.env.off,J.env.w*J.env.h*J.env.layers)}}
      else{const l=new Uint16Array(await load('l_'+f+'.bin','arrayBuffer',dir)),o=of[f]={};for(const[k,kind,to,n]of J.parts[f])o[(kind===1?'i':kind===2?'c':'')+k]=l.subarray(to*4,(to+n)*4)}await this.rest()}
    if(!day){const a=await load('around.bin','arrayBuffer',dir);this.sky=new Uint32Array(a,J.sky.off,J.sky.w*J.sky.h);this.env=new Uint32Array(a,J.env.off,J.env.w*J.env.h*J.env.layers)}
    this.skyNew=await X.picture(dir);const pr=await load('probes.json','json',dir);{const e=new Uint32Array(Uint8Array.from(atob(pr.light),c=>c.charCodeAt(0)).buffer);this.pTo=new Float32Array(e.length*3);for(let i=0;i<e.length;i++)de(e[i],this.pTo,i*3);this.pFrom=X.soft.C.slice()}
    // every list and every surface once, with the light it has and the light it is to have
    const units=this.units=[],seen=new Set();this.of=of;for(const w of[...world])await this.take(w,units,seen);for(const c of X.cliffs)if(!seen.has(c.lb)){seen.add(c.lb);const k=Object.keys(WJ.cliff).find(k=>WJ.cliff[k].llen===c.lb.size&&of.world['c'+k]);if(k)units.push({gpu:c.lb,H:new Uint16Array(X.WB,WJ.cliff[k].loff,WJ.cliff[k].llen/2),st:4,at:0,n:WJ.cliff[k].llen/8,a:new Uint16Array(X.WB,WJ.cliff[k].loff,WJ.cliff[k].llen/2).slice(),b:of.world['c'+k],t:0,far:1})}
    this.to={sun:J.sun,sunE:J.sunE,Es:J.Es,night:T.night||0,fog:T.fog||0,ev:T.ev||1,norm:J.sunE[1]*J.sun[2]+J.Es[1]};this.sky0=new Uint32Array(WJ.sky.bin||X.WB,WJ.sky.off,WJ.sky.w*WJ.sky.h);this.env0=new Uint32Array(WJ.env.bin||X.WB,WJ.env.off,WJ.env.w*WJ.env.h*WJ.env.layers);this.mixed=new Uint32Array(this.sky0.length);this.ready=true}
  // the script stops for the picture whenever it has worked for some milliseconds
  rest(){const t=performance.now();if(t-(this.since||0)<4)return null;return new Promise(f=>setTimeout(()=>{this.since=performance.now();f()},8))}
  async take(w,units,seen){const file=w.from===undefined||w.to===undefined&&!w.src?.piece?'world':w.piece||'world',o=this.of[w.piece||'world'];if(!o)return;
    if(w.src&&!seen.has(w.vb)){seen.add(w.vb);const b=o[w.name];if(!b||b.length!==w.src.length/3)return;const H=new Uint16Array(w.src.buffer,w.src.byteOffset,w.src.length*2),n=b.length/4,a=new Uint16Array(n*4);for(let i=0;i<n;i++)for(let e=0;e<4;e++)a[i*4+e]=H[i*24+20+e];units.push({gpu:w.vb,H,st:24,at:20,n,a,b,t:0,s:w.from,e:w.to});await this.rest();return}
    if(!w.raw||seen.has(w.raw)||w.name==='lamp')return;seen.add(w.raw);const R=w.raw,n=R.length/7,H=new Uint16Array(R.buffer,R.byteOffset,R.length*2),name=w.name.replace(/^(real_)/,'far_').replace(/^(lush_|lee_r_|lee_|loop_)/,''),a=new Uint16Array(n*4),b=new Uint16Array(n*4);
    // the lists were put in a new order when they were loaded: each thing is found again by its place
    let M=this.maps??={},key=(w.piece||'world')+(w.name.startsWith('real_')?'*'+name:name),m=M[key];if(!m){m=M[key]=new Map();const src=this.places(w.piece||'world',w.name.startsWith('real_')?new RegExp('^'+name+'_'):name);for(const[F,l,k]of src){for(let i=0;i<k;i++)m.set(F[i*7]*1e3+F[i*7+1]*7.13,[l,i*4]);await this.rest()}}
    const F=new Float32Array(R.buffer,R.byteOffset,R.length);let r=[1,1,1],sw=null;for(let i=0;i<n;i++){const q=m.get(F[i*7]*1e3+F[i*7+1]*7.13);for(let e=0;e<4;e++)a[i*4+e]=H[i*14+10+e];if(q){for(let e=0;e<4;e++)b[i*4+e]=q[0][q[1]+e];for(let e=0;e<3;e++)r[e]=b[i*4+e]-a[i*4+e];sw=b[i*4+3]}else{/* a copy that stands somewhere else changes as the last one before it does. half numbers a step apart are light in even shares */for(let e=0;e<3;e++)b[i*4+e]=min(0x7bff,max(0,a[i*4+e]+(r[e]===1?0:r[e])));b[i*4+3]=sw??a[i*4+3]}if((i&4095)===4095)await this.rest()}
    units.push({gpu:w.all||!w.bins?w.inst:null,whole:R,H,st:14,at:10,n,a,b,t:0,s:w.from,e:w.to,thing:true,U:new Uint8Array(R.buffer,R.byteOffset,R.length*4)})}
  // where the things of a file stand, and the new light of each
  places(f,name){const X=this.X,M_=f==='world'?X.WJ:X.pieces.find(p=>p.name===f),b=f==='world'?X.WB:M_.kept,o=this.of[f],l=[];if(!b)return l;for(const[k,q]of Object.entries(M_.inst||{}))if((typeof name==='string'?k===name:name.test(k))&&o['i'+k])l.push([new Float32Array(b,q.off,q.n*7),o['i'+k],q.n]);return l}
  lay(u,t){const{H,a,b,n,st,at}=u;for(let i=0;i<n;i++){const o=i*st+at,q=i*4;H[o]=a[q]+(b[q]-a[q])*t;H[o+1]=a[q+1]+(b[q+1]-a[q+1])*t;H[o+2]=a[q+2]+(b[q+2]-a[q+2])*t;H[o+3]=a[q+3]+(b[q+3]-a[q+3])*t;if(u.thing)u.U[i*28+18]=min(255,full(H[o+3])*255)}u.t=t;if(u.gpu){const v=u.whole||H;this.X.D.queue.writeBuffer(u.gpu,0,v.buffer,v.byteOffset,v.byteLength)}}
  // once a picture. s: where the rider is. true: all of it is done
  step(dt,s,long=9){if(this.failed)return true;if(!this.ready)return false;const{X}=this,{WJ,D,now}=X,f=this.from,g=this.to;this.t=min(1,this.t+min(dt,.05)/long);const t=ease(this.t),t0=performance.now();
    // the sun goes, then the other light comes, from its own place
    const half=t<.5,k=half?1-2*t:2*t-1,k2=k*k*(3-2*k),E=half?f.sunE:g.sunE,S=half?f.sun:g.sun;for(let i=0;i<3;i++){WJ.sun[i]=S[i];WJ.sunE[i]=E[i]*k2;WJ.Es[i]=mix(f.Es[i],g.Es[i],t)}for(const q of['night','fog','ev','norm'])now[q]=mix(f[q],g[q],t);
    this.n=(this.n||0)+1;const m=this.mixed;if(this.n%2===0||this.t===1){for(let i=0;i<m.length;i++)m[i]=blend(this.sky0[i],this.sky[i],t);D.queue.writeTexture({texture:X.skyT},m,{bytesPerRow:WJ.sky.w*4,rowsPerImage:WJ.sky.h},[WJ.sky.w,WJ.sky.h,1])}
    else if(this.n%4===1){const a=min(1,(t-(this.laid||0))/max(1e-4,1-(this.laid||0)));if(a>.012){X.sky(a,this.skyNew);this.laid=t}}
    const W=WJ.env.w,Hh=WJ.env.h*6,ns=WJ.env.layers/6,one=W*Hh,mid=round(around(X.path,s,ns)),put=(l,t)=>{if(l<0||l>=ns)return;const o=new Uint32Array(one);if(t>=1)o.set(this.env.subarray(l*one,(l+1)*one));else for(let i=0;i<one;i++)o[i]=blend(this.env0[l*one+i],this.env[l*one+i],t);D.queue.writeTexture({texture:X.envT,origin:[0,0,l]},o,{bytesPerRow:W*4,rowsPerImage:Hh},[W,Hh,1])};put(mid+[0,1,2,-1,3][this.n%5],t);
    if(this.n%3===0){const C=X.soft.C;for(let i=0;i<C.length;i++)C[i]=this.pFrom[i]+(this.pTo[i]-this.pFrom[i])*t}
    // the land, as much of it as there is time for. what lies round the rider has its turn more often
    const u=this.units;let left=u.length;this.i??=0;while(left-->0&&performance.now()-t0<3){const q=u[this.i=(this.i+1)%u.length];const near=q.s===undefined||s>q.s-250&&s<(q.e??q.s+240)+700;if(q.t<t&&(near||this.t===1||(this.n+this.i)%4===0))this.lay(q,t)}
    if(this.t<1)return false;for(let i=0;i<14&&(this.l??=0)<ns;i++)put(this.l++,1);if(this.l<ns||u.some(q=>q.t<1))return false;
    X.sky(1,this.skyNew);this.skyNew.destroy();X.soft.C.set(this.pTo);WJ.sky={...WJ.sky,off:this.sky.byteOffset,bin:this.sky.buffer};WJ.env={...WJ.env,off:this.env.byteOffset,bin:this.env.buffer};return true}
}
