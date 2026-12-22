// What the player's rider wears, and whether the finish stands on the road. main.js hands these numbers to the shaders (Frame.sty), the menu changes them while he rides
const KEY='low-sun-style';
// colours as the light meets them (linear). the first of each is how he was drawn from the start
export const WEAR={
  shirt:{word:'Shirt',of:[['Washed white',null],['Black',[.040,.040,.043]],['Navy',[.030,.055,.120]],['Olive',[.115,.125,.050]],['Mustard',[.480,.270,.045]],['Sky',[.190,.330,.430]]]},
  trousers:{word:'Trousers',of:[['Old denim',[1,1,1]],['Black',[.42,.38,.34]],['Pale denim',[1.9,1.9,1.9]],['Sand',[3.4,2.25,1.25]]]},
  helmet:{word:'Helmet',of:[['Black',[.0135,.0145,.017]],['Bone',[.50,.475,.42]],['Red',[.330,.028,.018]],['Forest',[.020,.095,.055]],['Blue',[.022,.080,.230]]]},
  wheels:{word:'Wheels',of:[['Orange',[.72,.085,.018]],['Yellow',[.75,.42,.030]],['Blue',[.030,.150,.480]],['Purple',[.230,.045,.420]],['White',[.66,.62,.55]]]}};
const has=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}})();
export const worn=k=>{const i=has[k]|0;return WEAR[k].of[i]?i:0};
// n goes up with every change, so that the numbers are sent only then
export const look={n:1,finish:true,data:new Float32Array(16)};
const put=()=>{Object.keys(WEAR).forEach((k,i)=>{const c=WEAR[k].of[worn(k)][1];look.data.set(c?[...c,1]:[0,0,0,0],i*4)});look.data[7]=look.finish?1:0;look.n++};
export const wear=(k,d)=>{const n=WEAR[k].of.length;has[k]=(worn(k)+d+n)%n;try{localStorage.setItem(KEY,JSON.stringify(has))}catch(e){}put()};
export const finishing=on=>{if(look.finish!==on){look.finish=on;put()}};
put();
