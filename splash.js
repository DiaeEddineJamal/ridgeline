// Where water stands on a wet road, for whatever rides through it. The same sum as pool() in air.js, which paints the puddles, in the same short numbers the card has: so a wheel splashes just where a puddle is to be seen
const f=Math.fround,fr=x=>f(x-Math.floor(x)),mix=(a,b,k)=>a+(b-a)*k,sst=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const h21=(x,y)=>{let a=fr(f(x*f(123.34))),b=fr(f(y*f(456.21)));const d=f(f(a*f(a+f(45.32)))+f(b*f(b+f(45.32))));a=f(a+d);b=f(b+d);return fr(f(a*b))};
const vn2=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(h21(i,j),h21(i+1,j),u),mix(h21(i,j+1),h21(i+1,j+1),u),v)};
// 0 to 1. wet, deep: as weather.js tells them (F.wx[0].w, F.wx[3].x)
export const pool=(x,y,wet,deep=1)=>{const lv=mix(.72,.535,sst(.20,.85,wet))-.06*(deep-1);return sst(lv,lv+.035,vn2(x*.23+4,y*.23+4)*.58+vn2(x*.71+9,y*.71+9)*.32+vn2(x*2.9+2,y*2.9+2)*.10)*sst(.25,.45,wet)};
// how the water leans that his board has pushed aside: a wave runs off to either side behind him and dies away over a few metres. only while he rolls through it and does not fly over it
export const WAKE=/*wgsl*/`
fn wake_(P:vec3f)->vec2f{let at=F.rm[3].xyz;let v=P-at;if(dot(v.xy,v.xy)>90.||abs(v.z)>.6+.16*length(v.xy)){return vec2f(0.);}let go=at.xy-F.rmP[3].xy;let l=length(go);if(l<.004){return vec2f(0.);}let f=go/l;let a=-dot(v.xy,f);if(a<-.45||a>9.){return vec2f(0.);}let s=vec2f(f.y,-f.x);let b=dot(v.xy,s);let c=abs(b)-.10-.24*max(a+.4,0.);
 return s*sign(b)*sin(c*24.-1.)*exp(-c*c*9.)*smoothstep(-.45,.25,a)*exp(-a*.36);}
`;
