// The houses of the snow course: the house shader of the real roads (real.js, HOUSES) with coats of shingle, boards and rubble, and snow and ice on them.   shaders:(l,s)=>housed(l,wooded(l,...))
// layers of tCl and tClN (binding 12 and 13): 0 shingles, 1 boards, 2 rubble, 3 not used, 4 windows and doors. in run-peak.js: TILES:['alp_0','alp_1','alp_2','alp_3','alp_4']
import {pictures} from './real.js';
import {WORLD} from './shaders.js';
import {helped} from './peak-trees.js';
const once=(s,a,b)=>{const n=s.split(a).length-1;if(n!==1)throw new Error('housed: '+n+' times in the shaders: '+a.slice(0,90));return s.replace(a,()=>b)};
// how the wood of a house is toned, and its doors and shutters
const WOOD=['1.,.97,.93','.90,.84,.78','1.06,.94,.82','.82,.80,.79','.96,.88,.80','1.02,.90,.76'],TRIM=['.17,.045,.022','.055,.095,.060','.16,.095,.050','.050,.085,.13'];
export const housed=(l,s,{walls=WOOD,trim=TRIM}={})=>{if(l!=='world')return s;s=helped(s);
  // the house shader of the real roads, with its own numbers for wood in place of plaster. real.js keeps it to itself, so it is taken out of what that gives
  const r=pictures({walls,trim})('world',WORLD),q=r.indexOf('const PLASTER=');if(q<0)throw new Error('housed: no houses in real.js');s+=(s.includes('const LITE=')?'':'\nconst LITE=false;')+'\n'+r.slice(q);const a=s.indexOf('fn wallOf('),b=s.indexOf('@fragment fn fsTown(o:VO)->FO{');if(a<0||b<0)throw new Error('alpine: no houses in the shaders');
  s=s.slice(0,a)+/*wgsl*/`// 20 shingles, 21 rubble, 22 boards, 23 boards gone golden. paint: the tone of the house, old: how grey the weather has made it. a sheet is three metres wide; every bay is laid from another place, so that no pattern comes twice
fn wallOf(k:f32,q:vec2f,x:vec2f,y:vec2f,paint:vec3f,old:f32)->Wl{var o:Wl;o.r=.86;
 if(k>20.5&&k<21.5){let t=cd_(2,q/2.3,x/2.3,y/2.3);o.a=mix(vec3f(lum3(t)),t,.35)*vec3f(1.05,1.05,1.06);o.n=cn_(2,q/2.3,x/2.3,y/2.3)*vec3f(1.5,-1.5,1.);return o;}
 let ly=select(1,0,k<20.5);let bay=floor(q/vec2f(9.,6.));let p=q/3.+vec2f(floor(h21(bay+3.)*7.)*.3333,floor(h21(bay+8.)*23.)/23.)*step(k,20.5);let t=cd_(ly,p,x/3.,y/3.);let n=cn_(ly,p,x/3.,y/3.);let l=lum3(t);
 // the sun takes the brown out of larch and leaves silver, most where rain reaches it
 let run=vn2(vec2f(q.x*1.3,q.y*.12)+7.)*.6+vn2(q*.23)*.4;let gr=sat(old*1.2+smoothstep(.45,.85,run)*.45);var c=mix(t,vec3f(l)*vec3f(1.10,1.02,.93),gr*.8)*paint;if(k>22.5){c=t*vec3f(1.62,1.18,.74)*(.85+.3*run);}else if(k>21.5){c*=.62;}
 o.a=c;o.n=n*vec3f(1.25,-1.25,1.);return o;}
`+s.slice(b);
  const sw=(x,y)=>{s=once(s,x,y)};
  sw('else if(c<25.5){let t=cd_(1,m/3.7,gx/3.7,gy/3.7);','else if(c<25.5){W=wallOf(20.,m,gx,gy,vec3f(.42,.38,.35),.6);}\n else if(c<25.6){let t=cd_(1,m/3.7,gx/3.7,gy/3.7);');   // a roof laid bare: dark wet shingles
  sw('else if(c<26.5){let g=','else if(c<26.5){W=wallOf(22.,m.yx,gx.yx,gy.yx,vec3f(.66,.58,.52),.2);}\n else if(c<26.6){let g=');   // beams and edges: the boards run along them
  // 27 is snow here, 31 ice. both leave by a door of their own, before the walls' own dirt
  sw('let ux=dpdx(uv)*F.cF.w;let uy=dpdy(uv)*F.cF.w;\n var W:Wl;','let ux=dpdx(uv)*F.cF.w;let uy=dpdy(uv)*F.cF.w;\n let cc=floor(o.a.z+.01);if(cc>26.5&&cc<27.5){let G_=normalize(o.n);let s_=shadowW(o.w,G_,noiseT(o.p.xy),6,o.l.w)*shadowR(o.w,G_,o.p.xy).x*step(-.10,dot(G_,F.sun.xyz));/* where it broke off, layers show */let ly_=smoothstep(.45,.62,abs(fract(o.a.x*6.5+.35*vn2(o.w.xy*1.3))-.5)*2.)*o.a.y*step(abs(G_.z),.55);return snowLit(o,G_,(.70+.30*sat(o.a.x*3.))*(1.-.22*ly_),sat(1.-o.a.x*4.),s_);}\n if(cc>30.5){let G_=normalize(o.n);let V_=normalize(F.cam.xyz-o.w);let fr=pow(1.-sat(dot(G_,V_)),3.);let c_=mix(vec3f(.30,.42,.50)*o.l.rgb*1.2,sky(vec3f(reflect(-V_,G_).xy,abs(reflect(-V_,G_).z)+.05)),.25+.6*fr)+F.sunE.rgb*pow(sat(dot(reflect(-V_,G_),F.sun.xyz)),60.)*.5;var fi:FO;fi.v=vel(o,1.,0.);fi.c=vec4f(fog(c_,o.w),1.);return fi;}\n var W:Wl;');
  // no carpets, no blue tanks, no earth splashed up the wall: what is splashed up is snow
  return s.split('vec3f(.30,.215,.135)').join('vec3f(.66,.70,.76)')};
