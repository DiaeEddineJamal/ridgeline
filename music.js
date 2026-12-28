// The music: hip hop with a voice. What is played goes by what he rides: a race or a challenge drives, an endless ride, the menu and the replays are calm. The songs are streamed while they play (assets-music), so nothing waits for them, and a song that is not there is left out.
// It has a loudness of its own and is not in the clips a player saves (sound.js, stream), so nobody gets into trouble with a video.
// CC BY 3.0: every name here has to stay in the credits (credits.js reads them from here). from: whose voice or beat it was made from
const P='https://ccmixter.org/files/';
export const SONGS=[
 {f:'streets-odyssey',mood:'race',t:'The Streets Odyssey (OM Remix)',by:'onlymeith',from:'rokamic',p:P+'onlymeith/19356'},
 {f:'this-is-our-music',mood:'race',t:'This Is Our Music',by:'naetica',from:'FORENSIC',p:P+'NAETICA/34291'},
 {f:'game-has-changed',mood:'race',t:'The Game Has Changed (cdk RumbleStep Mix)',by:'cdk',from:'My Free Mickey, Kamihamiha!',p:P+'cdk/41830'},
 {f:'be-cool',mood:'race',t:'Be Cool - Club Mix',by:'J.Lang',from:'FORENSIC',p:P+'djlang59/12749'},
 {f:'on-my-way',mood:'calm',t:'On My Way',by:'magmavander',from:'Donnie Ozone',p:P+'magmavander/43060'},
 {f:'city-life',mood:'calm',t:'City Life (Backyard Echo Chamber Raw Mix)',by:'earritation',from:'Donnie Ozone',p:P+'earritation/46750'},
 {f:'give-it-up',mood:'calm',t:'Give It Up - Urban Mix',by:'J.Lang',from:'Subliminal, Snowflake',p:P+'djlang59/31698'},
 {f:'paycheck',mood:'calm',t:'Paycheck',by:'Ms.Vybe',from:'cdk, Gurdonark',p:P+'kendra/23154'}];
const {min,max}=Math,KEY='low-sun-music';
// IN, OUT: seconds a song takes to come and to go. TOP: how loud it is at most: under the wheels and the wind, not over them
const IN=2.2,OUT=1.1,TOP=.62;
export class Music{
  constructor({make=f=>new Audio(f),dice=Math.random,store=globalThis.localStorage}={}){Object.assign(this,{make,dice,store});this.vol=.6;this.dead=new Set();this.had=[];this.a=null;this.song=null;this.k=0;this.duck=1;this.ok=false;try{const v=store?.getItem(KEY);if(v!==null&&v!==undefined&&+v>=0&&+v<=100)this.vol=+v/100}catch(e){}}
  volume(v){this.vol=v;try{this.store?.setItem(KEY,Math.round(v*100))}catch(e){}}
  // a page may make no sound before the first key or touch
  wake(){this.ok=true}
  get left(){return SONGS.filter(s=>!this.dead.has(s.f))}
  // the next one of this mood, not one of those heard last
  next(mood){const l=this.left.filter(s=>s.mood===mood);if(!l.length)return null;const old=this.had.slice(-(l.length-1)||this.had.length),f=l.filter(s=>!old.includes(s.f)),n=f.length?f:l;return n[min(n.length-1,this.dice()*n.length|0)]}
  drop(){const a=this.a;this.a=this.song=null;this.k=0;if(a){try{a.pause();a.removeAttribute?.('src');a.load?.()}catch(e){}}}
  play(mood){const s=this.next(mood);if(!s)return;const a=this.make(`assets-music/${s.f}.mp3`);this.a=a;this.song=s;this.k=0;a.volume=0;a.preload='auto';const gone=()=>{if(this.a===a)this.drop()};a.onended=gone;a.onerror=()=>{this.dead.add(s.f);gone()};this.had.push(s.f);this.had=this.had.slice(-6);
    a.play()?.catch?.(e=>{if(e?.name==='NotAllowedError'&&this.a===a){this.had.pop();this.drop();this.ok=false}})}
  // once a picture. mood: 'race' or 'calm'. soft: 0 to 1, how far it steps back: after a fall, in the pause. off: no sound wanted, or nobody looks at the page
  step(dt,{mood,soft=0,off=false}){const quiet=off||!this.ok||this.vol<=0;this.duck+=(1-.68*soft-this.duck)*(1-Math.exp(-dt*(soft>1-this.duck?7:1.6)));
    if(!this.a){if(!quiet)this.play(mood);return}
    const go=quiet||this.song.mood!==mood;this.k=go?max(0,this.k-dt/OUT):min(1,this.k+dt/IN);
    if(go&&this.k<=0){if(quiet){if(!this.a.paused){this.a.volume=0;this.a.pause()}}else this.drop();return}
    if(!go&&this.a.paused&&!this.a.ended&&this.a.readyState!==0)this.a.play()?.catch?.(()=>{});
    this.a.volume=min(1,max(0,this.k*this.k*(3-2*this.k)*this.vol**1.6*TOP*this.duck))}}
