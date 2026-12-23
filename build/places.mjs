// The real places the builder knows. via: the way along the roads of the map, [lat, lon]. cut: from which metre of that way to which the ride goes (the last RUNOUT metres lie past the finish)
// R: the tightest bend that can be ridden, in metres. grade: least and most, and most in a tight bend. sun: compass direction and height of it. sky: the scanned sky (Poly Haven, CC0). box: the piece of the map
export const RUNOUT=190;
export const PLACES={
  taghazout:{map:'taghazout',built:'built-taghazout',via:[[30.5855,-9.6905],[30.5487,-9.70899],[30.54545,-9.71026],[30.5462,-9.7165]],cut:[1500,6900],R:29,grade:[.035,.135,.062],sun:[250,10.5],sky:'hilly',sea:true,cover:[30.50,-9.78,30.62,-9.64],far:20000,core:[30.5455,-9.7098,420],street:[4490,5060]},
  // from the gate of the old Kasbah round its hill, with the bay below, and across to the marina
  agadir:{map:'agadir',built:'built-agadir',via:[[30.43017,-9.62367],[30.42944,-9.61658],[30.42719,-9.61619],[30.42612,-9.61559],[30.42349,-9.60947]],cut:[30,4400],R:29,grade:[.035,.135,.062],sun:[262,9],sky:'syferfontein',light:{outweigh:1.2},sea:true,cover:[30.38,-9.68,30.48,-9.54],far:20000,homes:2600,core:[30.4262,-9.6135,900]},
  // RP7308 in the mountains east of Khenifra: cedars and holm oaks at the top, red earth, green valleys, farms of stone and block
  khenifra:{map:'khenifra',built:'built-khenifra',via:[[32.8044,-5.2508],[32.7981,-5.2971],[32.7995,-5.3120]],cut:[0,6300],R:29,grade:[.035,.13,.062],sun:[248,14],sky:'wasteland',light:{outweigh:1.25,warm:[1,.70,.42]},sea:false,cover:[32.72,-5.40,32.88,-5.16],far:20000,lush:.8},
};
