// The numbers the snow course is made and drawn with. whoever bakes land, sky or shade for it takes the sun from here: change it, and all of that has to be made again (build/peak)
const rad=Math.PI/180,AZ=30,UP=19.5;   // where the sun stands: degrees from the way the course runs (+y) to the right, and over the horizon. low and ahead, as in the pictures it is made after
export const SUN=[Math.sin(AZ*rad)*Math.cos(UP*rad),Math.cos(AZ*rad)*Math.cos(UP*rad),Math.sin(UP*rad)];
export const SUNE=[5.03,4.60,4.04];      // what it throws on a surface that faces it
export const SKYE=[.17,.20,.31];         // what the open sky gives, over pi
export const SNOWUP=[.42,.41,.47];       // what lit snow throws back up
