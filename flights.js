// Where one can fly on a run with cliffs. A run says it with FLIGHTS: [{lip, land}], in metres of the course, one after the other: lip is where the ground falls away, land where the line of the course and the ground meet again. LIP and LAND are the first of them, for whoever knows only one
import {RUN} from './world.js';
export const flights=()=>RUN.FLIGHTS||(RUN.LIP?[{lip:RUN.LIP,land:RUN.LAND}]:[]);
// the one he is over at metre s, or nothing.   the next one whose lip lies ahead of s, or nothing
export const flightAt=s=>flights().find(f=>s>=f.lip&&s<f.land)||null;
export const nextFlight=s=>flights().find(f=>f.lip>s)||null;
