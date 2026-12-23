// The time of day a road is ridden at. 'day' is the light every road was built with, a low sun in the late afternoon. For the others the sun, or the moon, stands somewhere else, and all light was worked out again (build/times.mjs); what they need beside it lies in assets-<road>-<time>.
// roads: sun: compass direction and height in degrees. sky: the scanned sky (Poly Haven, CC0). light: how much its light outweighs that of the sky, and its colour. grade: what is done to the colours of the scan. lamps: how bright the lamps along the houses are
const M=(sun,sky,o={})=>({sun,sky,light:{outweigh:1.05,warm:[1,.77,.52],grade:'fresh',...o}}),E=(sun,sky,o={})=>({sun,sky,light:{outweigh:.95,warm:[1,.47,.15],grade:'amber',...o}}),N=(sun,lamps=0)=>({sun,sky:'qwantani_night_puresky',lamps,light:{outweigh:1.0,warm:[.72,.88,1.12],grade:'moon'}});
export const TIMES={
  day:{word:'Late afternoon',note:'The low sun these roads were made with.'},
  morning:{word:'Morning',note:'Fresh light, dew and mist in the hollows.',roads:{coast:M([118,13],'kloppenheim_06_puresky'),canyon:M([118,14],'kloppenheim_06_puresky'),taghazout:M([102,14],'industrial_sunset_puresky'),agadir:M([98,14],'kloppenheim_06_puresky'),khenifra:M([108,16],'kloppenheim_06_puresky')}},
  evening:{word:'Evening',note:'An amber sky, and the sun about to set.',roads:{coast:E([31,3.6],'belfast_sunset_puresky'),canyon:E([31,4.2],'industrial_sunset_02_puresky'),taghazout:E([256,4.5],'industrial_sunset_02_puresky'),agadir:E([264,4.5],'belfast_sunset_puresky'),khenifra:E([250,7],'belfast_sunset_puresky')}},
  night:{word:'Night',note:'Moon and stars. Cars have their lights on.',roads:{coast:N([40,27]),canyon:N([40,34]),taghazout:N([238,30],5),agadir:N([246,28],5),khenifra:N([215,38])}}};
const KEY='low-sun-time';let pick=null;
export const time=()=>pick??=(()=>{try{const q=new URLSearchParams(location.search.slice(1)+'&'+location.hash.slice(1)).get('time');if(TIMES[q])return q}catch(e){}try{const k=localStorage.getItem(KEY);if(TIMES[k])return k}catch(e){}return'day'})();
export const chooseTime=k=>{pick=k;try{localStorage.setItem(KEY,k)}catch(e){}};
