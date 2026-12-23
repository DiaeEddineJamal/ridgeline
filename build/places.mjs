// The real places the builder knows. via: the way along the roads of the map, [lat, lon]. cut: from which metre of that way to which the ride goes (the last RUNOUT metres lie past the finish)
// plan: middle and size of the square whose streets, lawns and tracks are drawn as the map has them (plan.mjs). R: the tightest bend that can be ridden, in metres. grade: least and most, and most in a tight bend. sun: compass direction and height of it. sky: the scanned sky (Poly Haven, CC0). box: the piece of the map
export const RUNOUT=190;
export const PLACES={
  taghazout:{map:'taghazout',built:'built-taghazout',via:[[30.5855,-9.6905],[30.5487,-9.70899],[30.54545,-9.71026],[30.5462,-9.7165]],cut:[1500,6900],R:29,grade:[.035,.135,.062],sun:[250,10.5],sky:'hilly',sea:true,cover:[30.50,-9.78,30.62,-9.64],far:20000,core:[30.5455,-9.7098,420],street:[4490,5060],plan:[650,-650,1500]},
  // from the gate of the old Kasbah round its hill, with the bay below, and across to the marina
  agadir:{map:'agadir',built:'built-agadir',via:[[30.43017,-9.62367],[30.42944,-9.61658],[30.42719,-9.61619],[30.42612,-9.61559],[30.42349,-9.60947]],cut:[30,4400],R:29,grade:[.020,.135,.062],rows:false,sun:[262,9],sky:'wasteland',light:{outweigh:1.2},sea:true,cover:[30.38,-9.68,30.48,-9.54],far:20000,homes:2200,core:[30.4262,-9.6135,900],sprawl:.02,lush:1.15,edge:[60,2600],walls_:'kasbah',plan:[1350,1550,2400]},
  // RP7311 north-east of Khenifra: from the plateau by the lake of Azigza through cedars and holm oaks, on red earth, down to the springs of the Oum er-Rbia
  khenifra:{map:'springs2',via:[[33.0375,-5.4402],[33.0510,-5.4348],[33.0537,-5.4157]],cut:[0,6100],R:29,grade:[.022,.125,.058],sun:[248,14],sky:'table_mountain_2',light:{outweigh:1.25,warm:[1,.70,.42]},sea:false,cover:[32.95,-5.56,33.14,-5.30],far:16000,lush:1.0,sprawl:.015,homes:1800,keep:13,plan:[1500,1650,2700]},
};
