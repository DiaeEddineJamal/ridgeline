// Courage on the snow is worth speed: whoever passes close to a tree, a rock or a block of ice, and whoever stays long in the air and comes down on his feet, fills the flow (flow.js), and the flow is what makes him faster. Gates, tricks and the wing fill it where they are told (gates.js, game.js, wing.js).
// Only for whoever plays. Everybody who races has the same rules, so the clock stays fair
import {RUN,drop} from './world.js';
const {abs,min,max,round}=Math;
// NEAR: how close it has to be, metres of air between him and it. FAST: slower than that it is no feat, m/s. half his width: SIDE (as in gates.js)
const NEAR=1.15,FAST=12,SIDE=.24,AIR=[.7,.035,.12];   // AIR: from how many seconds on, how much of the flow for each, and at most
// in every step on the snow, after he has not run into anything (gates.js, heads). s0, s1: the metres he has come along
export const dare=(g,s0,s1)=>{if(g.alone||g.done||g.crash)return;
  for(const b of RUN.BLOCKS||[]){if(b.s<=s0||b.s>s1||b===g.brushed)continue;const gap=abs(g.u-b.u)-b.r-SIDE;if(gap<0||gap>NEAR||g.v<FAST||g.y+drop(s1)>b.hi)continue;
    const k=1-gap/NEAR,pts=round((20+80*k)*min(1.3,g.v/24)/10)*10*g.link();g.score+=pts;g.passes+=pts;g.flow?.add(g,.05+.08*k);g.events.push(['skim',b.k,pts])}
  if(g.air?.big||g.wing)g.up_??=g.time;else if(g.up_!==undefined){const t=g.time-g.up_;g.up_=undefined;if(t>AIR[0]&&t<60&&!(g.safe>0))g.flow?.add(g,min(AIR[2],AIR[1]*t))}};
