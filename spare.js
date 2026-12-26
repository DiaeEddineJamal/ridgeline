// Work that goes on beside the ride: land that arrives, its nets, mountains far off. Whoever has something long to do does it as a list of small steps (function*), and gets one turn after every picture, never longer than what that picture has left over.
//   sliced(steps)   all steps, spread over as many pictures as they need. before the ride (spare.on false) at once
//   easy()          for loops that wait anyway: await it now and then, it lets the picture go first when the turn is over
//   shown(script, time)   main.js, after every picture: what the script took of it and how much time there is from one picture to the next, ms
// a turn used to begin by the clock, every four milliseconds, so it also began right before a picture, and that one came a refresh of the screen too late
const now=()=>performance.now(),MOST=4.5,LEAST=1.4;
export const spare={on:false,until:0,turn:3,long:null};   // long: a list for tests, every step that took more than its share
const ENOUGH=Symbol();let sent=0,waiting=[],clock=0,asked=false;const go=ms=>{asked=false;clearTimeout(clock);clock=0;spare.until=now()+ms;for(const f of waiting.splice(0))f()},
  port=typeof MessageChannel==='function'?(()=>{const c=new MessageChannel();c.port1.onmessage=()=>go(spare.turn);c.port1.unref?.();return c.port2})():{postMessage:()=>setTimeout(()=>go(spare.turn),0)};
export const shown=(script,time)=>{if(!waiting.length||asked)return;spare.turn=Math.min(MOST,Math.max(LEAST,time-script-3));asked=true;port.postMessage(0)};
// while nothing is drawn, in a menu or behind another window, it goes on by itself
export const rest=()=>new Promise(f=>{waiting.push(f);if(!clock)clock=setTimeout(()=>go(6),60)});
export const easy=()=>spare.on&&now()>spare.until?rest():undefined;
export const sliced=async steps=>{for(;;){if(spare.on&&now()>spare.until)await rest();const t=spare.long&&now(),{done,value}=steps.next();if(t&&now()-t>1.5)spare.long.push([+(now()-t).toFixed(1),steps.tag||'']);if(done)return value;if(value===ENOUGH)spare.until=0}};
export const whole=steps=>{for(;;){const{done,value}=steps.next();if(done)return value}};
// a list for the card, sent a piece at a time, and no more than some megabytes a picture
export const pour=function*(D,a,usage){const n=a.byteLength,b=D.createBuffer({size:Math.max(4,Math.ceil(n/4)*4),usage:usage|GPUBufferUsage.COPY_DST}),u=new Uint8Array(a.buffer,a.byteOffset,n),P=393216;for(let o=0;o<n;o+=P){let p=u.subarray(o,Math.min(n,o+P));if(p.length%4){const q=new Uint8Array(Math.ceil(p.length/4)*4);q.set(p);p=q}D.queue.writeBuffer(b,o,p);yield(sent+=p.length)>2.5e6?(sent=0,ENOUGH):0}return b};
