// How the shaders look into the mirror that mirror.js draws. A file of its own, for the shaders are there before the world is
// ---------- the look into it. T: how the text reads the mirror at uv, u and level l.   F.mir: from the world to the mirror. F.mirC: where its eye is, and which share of its rows is drawn. F.mirN: the surface, n x = w. F.mirK: how much water and ice show of it, how much the road, radians a dot, last level
// the road is no plane, so a dot of it lies above or below that surface: how far off the mirrored thing is, is read from the mirror (it keeps 1 / distance beside the colour), and then the thing itself is looked for from where the dot really is. twice over is enough
// P: where, R: which way, w: how wide the mirror scatters, tangent of half the cone.   rgb, how much is known. gone_: how far off the thing is
export const glass=(fn,T)=>/*wgsl*/`
var<private> gone_${fn}:f32=0.;
fn ${fn}(P:vec3f,R:vec3f,w:f32)->vec4f{let e=distance(F.mirC.xyz,P);let C0=F.mir*vec4f(P,1.);if(C0.w<=.01){return vec4f(0.);}var u=C0.xy/C0.w*vec2f(.5,-.5)+.5;var l=1.;var q=${T};var t=0.;
 for(var i=0;i<2;i++){t=clamp(1./max(q.a,2e-5)-e,0.,5e4);let C=F.mir*vec4f(P+R*t,1.);if(C.w<=.01){return vec4f(0.);}u=C.xy/C.w*vec2f(.5,-.5)+.5;l=clamp(log2(max(2.*w*t/((t+e)*F.mirK.z),1.)),0.,F.mirK.w);q=${T};}
 gone_${fn}=t;let d=min(min(u.x,1.-u.x),min(u.y,F.mirC.w-u.y));return vec4f(q.rgb,smoothstep(0.,.05,d));}
`;
export const GLASS=glass('glassy','textureSampleLevel(tArt,sL,u,0,l)');   // tArt: the shirts, which nothing but a rider wears, give their place to the mirror while the world is drawn
