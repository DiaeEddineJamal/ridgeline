// What everybody wears, and whether the finish stands on the road. main.js hands these numbers to the shaders (Frame.sty), the menu changes them while they ride
const KEY='low-sun-style';
// colours as the light meets them (linear). the first of each is how they were drawn from the start. trousers: what the cloth's own colour is multiplied with
const c={white:['White',[.460,.440,.400]],black:['Black',[.040,.040,.043]],navy:['Navy',[.030,.055,.120]],olive:['Olive',[.115,.125,.050]],mustard:['Mustard',[.480,.270,.045]],sky:['Sky',[.190,.330,.430]],rust:['Rust red',[.170,.046,.038]],teal:['Teal',[.016,.108,.150]],rose:['Rose',[.400,.135,.165]],lilac:['Lilac',[.250,.185,.400]],coral:['Coral',[.430,.105,.060]]},
  h={black:['Black',[.0135,.0145,.017]],bone:['Bone',[.50,.475,.42]],red:['Red',[.330,.028,.018]],forest:['Forest',[.020,.095,.055]],blue:['Blue',[.022,.080,.230]],coral:['Coral',[.420,.082,.050]],lilac:['Lilac',[.230,.165,.400]]},
  w={orange:['Orange',[.72,.085,.018]],yellow:['Yellow',[.75,.42,.030]],blue:['Blue',[.030,.150,.480]],purple:['Purple',[.230,.045,.420]],white:['White',[.66,.62,.55]],green:['Green',[.050,.33,.20]],violet:['Violet',[.300,.105,.560]],pink:['Pink',[.68,.13,.26]]};
export const WEAR={
  me:{
    shirt:{word:'Shirt',of:[['Washed white',null],c.black,c.navy,c.olive,c.mustard,c.sky]},
    trousers:{word:'Trousers',of:[['Old denim',[1,1,1]],['Black',[.42,.38,.34]],['Pale denim',[1.9,1.9,1.9]],['Sand',[3.4,2.25,1.25]]]},
    helmet:{word:'Helmet',of:[h.black,h.bone,h.red,h.forest,h.blue]},
    wheels:{word:'Wheels',of:[w.orange,w.yellow,w.blue,w.purple,w.white]}},
  nico:{
    shirt:{word:'T-shirt',of:[c.rust,c.white,c.black,c.navy,c.olive,c.mustard,c.sky]},
    trousers:{word:'Trousers',of:[['Khaki',[1,1,1]],['Black',[.20,.28,.46]],['Olive',[.52,.86,.72]],['Navy',[.22,.44,1.35]],['Grey',[.72,1.05,1.75]]]},
    helmet:{word:'Helmet',of:[h.bone,h.black,h.red,h.forest,h.blue]},
    wheels:{word:'Wheels',of:[w.green,w.orange,w.yellow,w.blue,w.purple,w.white]}},
  aicha:{
    shirt:{word:'T-shirt',of:[c.teal,c.rose,c.lilac,c.coral,c.white,c.black,c.mustard,c.sky]},
    sleeves:{word:'Sleeves',of:[['Cream',[.440,.405,.340]],['Like the shirt','shirt'],c.black,c.rose,c.teal]},
    trousers:{word:'Jeans',of:[['Black',[.36,.33,.31]],['Blue denim',[1,1,1]],['Pale denim',[1.9,1.9,1.9]],['Sand',[3.4,2.25,1.25]],['Plum',[1.15,.55,.75]]]},
    helmet:{word:'Helmet',of:[h.coral,h.bone,h.black,h.lilac,h.forest,h.blue]},
    wheels:{word:'Wheels',of:[w.violet,w.pink,w.orange,w.yellow,w.blue,w.white]}}};
const ORDER=['shirt','trousers','helmet','wheels','sleeves'];   // their places in Frame.sty
const has=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}})();
// the player's own rider was the first with an outfit: theirs is kept at the top, those of the others under their names
const kept=who=>who==='me'?has:has[who]&&typeof has[who]==='object'?has[who]:has[who]={};
export const worn=(who,k)=>{const i=kept(who)[k]|0;return WEAR[who][k].of[i]?i:0};
// n goes up with every change, so that the numbers are sent only then. of: those of one rider. theirs: the outfit of a friend who rides him or her in an online race, as numbers by the names above
export const look={n:1,finish:true,size:ORDER.length*16,of(who,theirs){const o=new Float32Array(ORDER.length*4),get=k=>{const l=WEAR[who][k]?.of;return l&&(l[theirs?theirs[k]|0:worn(who,k)]||l[0])[1]};ORDER.forEach((k,i)=>{let v=get(k);if(v==='shirt')v=get('shirt');o.set(v?[...v,1]:[0,0,0,0],i*4)});o[7]=look.finish?1:0;return o}};
// the same colour for the screen, as a small square in the menu. trousers are given as what their cloth is multiplied with
export const chip=(who,k)=>{let v=WEAR[who][k].of[worn(who,k)][1];if(v==='shirt')return chip(who,'shirt');v=k==='trousers'?v.map((x,i)=>x*(who==='nico'?[.20,.145,.085]:[.066,.078,.102])[i]):v||[.62,.60,.55];return`rgb(${v.map(x=>Math.round(255*Math.min(1,x*1.25)**(1/2.2))).join(' ')})`};
// all of it, to tell friends
export const outfit=who=>Object.fromEntries(Object.keys(WEAR[who]).map(k=>[k,worn(who,k)]));
export const wear=(who,k,d)=>{const n=WEAR[who][k].of.length;kept(who)[k]=(worn(who,k)+d+n)%n;try{localStorage.setItem(KEY,JSON.stringify(has))}catch(e){}look.n++};
export const finishing=on=>{if(look.finish!==on){look.finish=on;look.n++}};
