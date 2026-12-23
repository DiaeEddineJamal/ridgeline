// The desktop app around the page (src-tauri). In a browser there is none, and app is null.
const ask=(c,a)=>window.__TAURI__.core.invoke(c,a);
export const app=window.APP&&window.__TAURI__?{
  version:window.APP.version,full:false,next:null,coming:null,quit:()=>ask('quit'),restart:()=>ask('restart'),
  wide(){this.full=!this.full;return ask('full',{on:this.full})},
  // tells when the state of the window is known, when a new version begins to come (coming: {version, part: 0 to 1}), how far it is (then with true, only that has changed), and when it is here
  watch(tell){ask('is_full').then(f=>{this.full=f;tell()});const look=async()=>{this.next=await ask('update');const c=this.next?null:await ask('coming'),was=this.coming;this.coming=c&&{version:c[0],part:Math.min(1,c[1]/Math.max(1,c[2]))};if(this.next||!c!==!was)tell();else if(c)tell(true);if(!this.next)setTimeout(look,c||performance.now()<3e4?700:5000)};look();addEventListener('contextmenu',e=>e.preventDefault())}}:null;
