// How much time the ride goes on from one picture to the next. A screen with a fixed beat shows pictures at that beat only, so the ride goes on by whole beats, whatever the clock of the browser says a little too early or too late: then everything moves the same way from picture to picture.
// A screen without one (G-Sync, FreeSync) shows a picture when it is done. There the time that really went by is the right one: rounded to beats, every other step came out too long or too short, by up to twenty centimetres of road
const {round,abs,max,min}=Math;
export class Even{
  constructor(){this.off=0;this.free=false}   // off: how far the gaps lie from whole beats on average, 0 to 1. a clock that shivers by half a millisecond stays under .1
  // real: seconds since the picture before. period: the beat of the screen. gives the seconds the ride goes on
  step(real,period){const q=real/period;if(real<.1)this.off+=(min(1,2*abs(q-round(q)))-this.off)*.06;this.free=this.off>(this.free?.09:.14);
    return this.free&&real<.1?max(real,1/400):min(1,max(1,round(q))*period)}
}
