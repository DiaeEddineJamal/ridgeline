// The game in the browser as an app of its own, with an icon and a window without the browser around it. Chrome, Edge and Samsung offer that by themselves and let the page ask for it (the offer is caught in the page, tools/web.mjs). Safari, on an iPhone, iPad or Mac, only has it in its own menu, so there the game says where.
import {phone} from './phone.js';
const UA=navigator.userAgent,can=q=>matchMedia(q).matches,ios=/iPhone|iPad|iPod/.test(UA)||/Mac/.test(UA)&&navigator.maxTouchPoints>1,mac=!ios&&/Mac/.test(UA)&&/Version\/\d+.*Safari/.test(UA)&&!/Chrom/.test(UA);
// it is the app already, or the desktop one
const inside=!window.WEB||!!window.APP||can('(display-mode: standalone)')||can('(display-mode: fullscreen)')&&!document.fullscreenElement||navigator.standalone===true;
export const install={
  // 'ask': the browser can be asked. 'ios', 'mac': the person has to do it. '': nothing to offer
  get way(){return inside||this.done?'':window.OFFER?'ask':ios?'ios':mac?'mac':''},done:false,
  async ask(){const o=window.OFFER;if(!o)return;window.OFFER=null;try{await o.prompt();if((await o.userChoice).outcome==='accepted')this.done=true}catch(e){}},
  // tells when the offer comes or the game has been installed
  watch(tell){addEventListener('offer',tell);addEventListener('appinstalled',()=>{this.done=true;tell()})},
  steps:ios?[['1','Tap Share','The square with the arrow, in the bar of the browser. It may be behind the three dots.'],['2','Add to Home Screen','A little farther down in the list. Then tap Add.'],['3','Open Ridgeline there','It fills the whole screen. Your name and best times start anew in the app.']]
    :[['1','Open the File menu','At the top of the screen, while Safari is in front.'],['2','Add to Dock','Then choose Add.'],['3','Open Ridgeline there','It gets a window of its own. Your name and best times start anew in the app.']],
  note:phone?'On your home screen, in full screen.':'With its own icon and window.'};
