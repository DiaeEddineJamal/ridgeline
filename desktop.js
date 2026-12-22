// The desktop app around the page (src-tauri). In a browser there is none, and app is null.
const ask=(c,a)=>window.__TAURI__.core.invoke(c,a);
export const app=window.APP&&window.__TAURI__?{
  version:window.APP.version,full:false,next:null,quit:()=>ask('quit'),restart:()=>ask('restart'),
  wide(){this.full=!this.full;return ask('full',{on:this.full})},
  // tells when the state of the window is known, and later when a new version has been downloaded
  watch(tell){ask('is_full').then(f=>{this.full=f;tell()});const look=async()=>{this.next=await ask('update');if(this.next)tell();else setTimeout(look,5000)};look();addEventListener('contextmenu',e=>e.preventDefault())}}:null;
