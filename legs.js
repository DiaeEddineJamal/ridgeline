// The legs inside the trousers. The stored folds draw the cloth in wherever it hangs loose, and nothing held against it: a shin came out thinner than bare bone and skin, the right one most of all. Here is what holds: ankle, calf, knee and the lower half of the thigh, as a person has them.
// The cloth comes as close as that and no closer; folds that stand off it stay as they are. metres at rest, z up, he faces -y
//   legs()          the same for the graphics card, called by the skinning in shaders.js
//   filled(p, her)  where a point of the trousers goes (tests)
// height, half as wide, half as deep, how far back its middle lies. the calf sits behind the shin and is widest a third of the way down
export const LEG=[[.13,.046,.054,-.012],[.20,.052,.058,-.006],[.28,.060,.068,.002],[.35,.066,.076,.006],[.43,.066,.075,.004],[.50,.067,.078,-.008],[.58,.075,.085,-.022],[.68,.089,.093,-.030]];
// her: how much slimmer Aicha's are, before she is drawn smaller as a whole. it ends above the shoe and below the seat
export const HER=.98,ENDS=[.085,.125,.62,.74];
// from hip to ankle: where the middle of a leg is to the side of him
const KNEE=[.511,.149],HIP=[.929,.109],ANKLE=[.072,.198],SOFT=10;
const sst=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,at=(k,z)=>LEG.slice(1).reduce((s,q,i)=>s+(q[k]-LEG[i][k])*sst(LEG[i][0],q[0],z),LEG[0][k]);
const mid=z=>z<KNEE[0]?mix(ANKLE[1],KNEE[1],(z-ANKLE[0])/(KNEE[0]-ANKLE[0])):mix(KNEE[1],HIP[1],(z-KNEE[0])/(HIP[0]-KNEE[0]));
export const filled=([x,y,z],her)=>{const k=sst(ENDS[0],ENDS[1],z)*(1-sst(ENDS[2],ENDS[3],z));if(!(k>0))return[x,y,z];const o=x<0?-1:1,s=her?HER:1,a=at(1,z)*s,b=at(2,z)*s,cx=o*mid(z),cy=at(3,z),u=(x-cx)/a,v=(y-cy)/b,r=Math.max(Math.hypot(u,v),1e-3),g=mix(1,(r**SOFT+1)**(1/SOFT)/r,k);return[cx+(x-cx)*g,cy+(y-cy)*g,z]};
const f=x=>{const s=String(+x.toFixed(5));return/[.e]/.test(s)?s:s+'.'},sum=k=>f(LEG[0][k])+LEG.slice(1).map((q,i)=>`${q[k]<LEG[i][k]?'-':'+'}${f(Math.abs(q[k]-LEG[i][k]))}*smoothstep(${f(LEG[i][0])},${f(q[0])},z)`).join('');
export const legs=()=>`fn filled(p:vec3f,s:f32)->vec3f{let z=p.z;let k=smoothstep(${f(ENDS[0])},${f(ENDS[1])},z)*(1.-smoothstep(${f(ENDS[2])},${f(ENDS[3])},z));if(k<=0.){return p;}
 let c=vec2f(sign(p.x)*select(mix(${f(KNEE[1])},${f(HIP[1])},(z-${f(KNEE[0])})/${f(HIP[0]-KNEE[0])}),mix(${f(ANKLE[1])},${f(KNEE[1])},(z-${f(ANKLE[0])})/${f(KNEE[0]-ANKLE[0])}),z<${f(KNEE[0])}),${sum(3)});
 let h=s*vec2f(${sum(1)},${sum(2)});let q=p.xy-c;let r=max(length(q/h),1e-3);return vec3f(c+q*mix(1.,pow(pow(min(r,8.),${f(SOFT)})+1.,${f(1/SOFT)})/min(r,8.),k),z);}`;
