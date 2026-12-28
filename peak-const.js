// The numbers the snow course is made and drawn with, for each time of day. whoever bakes land, sky or shade for it takes the sun from here: change it, and all of that has to be made again (build/peak, for the other times build/peak/times.mjs)
const rad=Math.PI/180;
// az, up: where the sun or the moon stands: degrees from the way the course runs (+y) to the right, and over the horizon. by day low and ahead, as in the pictures it is made after. in the morning it comes over the ridge on the left, in the evening it goes down ahead, a hand over the clouds
// sunE: what it throws on a surface that faces it.   Es: what the open sky gives, over pi
export const LIGHTS={
  day:{az:30,up:19.5,sunE:[5.03,4.60,4.04],Es:[.17,.20,.31]},
  morning:{az:-52,up:11,sunE:[5.3,4.05,2.75],Es:[.165,.175,.27]},
  evening:{az:14,up:5.2,sunE:[6.3,2.75,.86],Es:[.175,.125,.20]},
  night:{az:-24,up:27,sunE:[2.75,3.2,3.8],Es:[.13,.165,.27]}};
const way=q=>[Math.sin(q.az*rad)*Math.cos(q.up*rad),Math.cos(q.az*rad)*Math.cos(q.up*rad),Math.sin(q.up*rad)];
export let SUN=way(LIGHTS.day),SUNE=LIGHTS.day.sunE,SKYE=LIGHTS.day.Es;
// run-peak.js says it before anything is made of them
export const lightOf=t=>{const q=LIGHTS[t]||LIGHTS.day;SUN=way(q);SUNE=q.sunE;SKYE=q.Es};
export const SNOWUP=[.42,.41,.47];       // what lit snow throws back up
