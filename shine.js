// What shines in the picture spreads in the lens: lamps, lit windows, the sun's glints on water, chrome, wet road and snow. And the last step of the film: the colours of a place and an hour (grade.js), a red rim of light round hard bright edges, grain and darker corners.
// Before this a fortieth of a blurred picture was laid over everything, five times over: a pale veil on road and snow, and a lamp got no more of it than a white wall. Now only what is brighter than the film can hold gives light away, and exactly as much as it gives appears round about it (shining, past_).
// The blurred picture itself is still made for the exposure and for the light round about a dot (main.js, bd and bu from the fourth on), only no longer in its three largest sizes, which pays for most of this.
// KNEE: from how many times the light of a sunlit wall on something counts as shining
const KNEE=2.1,KEEP=.70;
export const shining=s=>{const swap=(a,b)=>{const n=typeof a==='string'?s.split(a).length-1:(s.match(new RegExp(a,'g'))||[]).length;if(n!==1)throw new Error(`shine: ${n} times in the shaders: `+a);s=s.replace(a,(...m)=>typeof b==='string'?b:b(...m))};
  // drops on the lens show the picture out of focus, taken from what is blurred for the exposure
  swap(/c=mix\(c,bl,(F\.ex\.y|max\(F\.ex\.y,wet_\.w\))\);/,(_,m)=>`c=min(c,vec3f(3e4));let hal_=textureLoad(lut,vec3i(0),0).a;c+=(bl-c*past_(c))*min(F.ex.y*8.,.5);c+=max(bl-c*.35,vec3f(0.))*vec3f(1.,.26,.07)*hal_;c*=1.+F.ex.y*2.6;${/wet_/.test(m)?'if(wet_.w>.001){c=mix(c,textureSampleLevel(lo,s,uv,0.).rgb*.313,min(wet_.w*4.,.42));}':''}`);
  swap(' let nz=wn(o.p.xy,F.t.w)',` g*=1.-textureLoad(lut,vec3i(2,0,0),0).a*pow(clamp(r2/(as_*as_*.25+.25),0.,1.),1.5);
 {let e_=select(1.055*pow(clamp(g,vec3f(0.),vec3f(1.)),vec3f(1./2.4))-.055,g*12.92,g<vec3f(.0031308));let q_=textureSampleLevel(lut,s,clamp(e_,vec3f(0.),vec3f(1.))*(31./32.)+.5/32.,0.).rgb;g=select(pow((q_+.055)/1.055,vec3f(2.4)),q_/12.92,q_<vec3f(.04045));}
 let nz=wn(o.p.xy,F.t.w)`);
  swap(/g\+=nz\*(\.\d+)\*/,(_,k)=>`g+=nz*(${k}+textureLoad(lut,vec3i(1,0,0),0).a)*`);
  return s+/*wgsl*/`
@group(0) @binding(7) var lut:texture_3d<f32>;
fn open_()->f32{let e=textureLoad(v,vec2i(0),0).x;return F.cam.w*select(select(1.4,e,e>.1&&e<9.),F.pU.w,F.pU.w>0.);}
// which share of its light a dot gives away: none up to the knee, then more and more, all of it where it burns
fn past_(c:vec3f)->f32{let l=min(max(lum(c),.6*max(c.r,max(c.g,c.b)))*open_(),1e4);let q=clamp(l-${(KNEE-.6).toFixed(2)},0.,1.2);return max(q*q/2.4,l-${KNEE.toFixed(2)})/max(l,1e-4);}
fn gives(uv:vec2f)->vec3f{let n=smoothstep(.10,1.,F.wx[3].y);let c=min(max(textureSampleLevel(a,s,uv,0.).rgb,vec3f(0.)),vec3f(mix(60.,100.,n)/open_()));
 // a lamp at night is a few dots that are cut off at what the picture before this one holds (down): it gives back some of what it lost
 return c*past_(c)*(1.+2.*n*smoothstep(12.,40.,max(c.r,max(c.g,c.b))));}
fn calm_(c:vec3f)->vec4f{let w=1./(1.+lum(c)*open_()*.5);return vec4f(c*w,w);}
fn four(a_:vec3f,b_:vec3f,c_:vec3f,d_:vec3f)->vec3f{let q=calm_(a_)+calm_(b_)+calm_(c_)+calm_(d_);return q.rgb/q.w;}
// a single burning dot counts less among its neighbours the brighter it is, or the glow would blink with it as it moves from dot to dot
@fragment fn hot(o:O)->@location(0) vec4f{let t=1./vec2f(textureDimensions(a));var g:array<vec3f,9>;for(var i=0;i<9;i++){g[i]=gives(o.uv+vec2f(f32(i%3)-1.,f32(i/3)-1.)*2.*t);}
 let m=four(gives(o.uv+vec2f(-1.,-1.)*t),gives(o.uv+vec2f(1.,-1.)*t),gives(o.uv+vec2f(-1.,1.)*t),gives(o.uv+vec2f(1.,1.)*t));
 return vec4f(m*.5+(four(g[0],g[1],g[3],g[4])+four(g[1],g[2],g[4],g[5])+four(g[3],g[4],g[6],g[7])+four(g[4],g[5],g[7],g[8]))*.125,1.);}
// from one size to the next, as down in shaders.js, which cuts everything off at 45: by night that is less than a lamp has to give
@fragment fn thin(o:O)->@location(0) vec4f{let t=1./vec2f(textureDimensions(a));var c=vec3f(0.);for(var i=0;i<13;i++){let p=array<vec3f,13>(vec3f(0,0,.125),vec3f(-1,-1,.125),vec3f(1,-1,.125),vec3f(-1,1,.125),vec3f(1,1,.125),vec3f(-2,-2,.03125),vec3f(2,-2,.03125),vec3f(-2,2,.03125),vec3f(2,2,.03125),vec3f(0,-2,.0625),vec3f(-2,0,.0625),vec3f(2,0,.0625),vec3f(0,2,.0625))[i];c+=textureSampleLevel(a,s,o.uv+p.xy*t,0.).rgb*p.z;}return vec4f(c,1.);}
// each size gives a share, all of them together one: a tight core and a wide soft rest
@fragment fn wide(o:O)->@location(0) vec4f{let t=1./vec2f(textureDimensions(b));var c=vec3f(0.);for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let w=f32((2-abs(x))*(2-abs(y)))/16.;c+=textureSampleLevel(b,s,o.uv+vec2f(f32(x),f32(y))*t,0.).rgb*w;}}return vec4f(mix(textureSampleLevel(a,s,o.uv,0.).rgb,c,${KEEP}),1.);}`};
export class Shine{
  // plain: from the picture at half its size, as Low and phones have it
  constructor(plain){this.plain=plain;this.n=plain?5:6}
  // pg, make: as in setSize (main.js). mb: the picture, half: the same at half its size, eye: the two exposures
  size(w,h,{pg,make,mb,half,eye,format}){const s=this.plain?2:1,src=this.plain?half:mb,two=()=>Array.from({length:this.n},(_,i)=>make(Math.max(2,w>>i+s),Math.max(2,h>>i+s),format)),d=two(),u=two().slice(0,-1),V=t=>t.createView(),last=this.n-1;
    this.top=u[0];this.d=d.map(V);this.u=u.map(V);this.hot=[0,1].map(k=>pg(src,src,eye[1-k]));this.down=d.slice(1).map((_,i)=>pg(d[i],d[i]));this.up=u.map((_,i)=>pg(d[i],i===last-1?d[last]:u[i+1]))}
  draw(ps,X,flip){ps(this.d[0],X.hot,this.hot[flip]);this.down.forEach((g,i)=>ps(this.d[i+1],X.thin,g));for(let i=this.u.length-1;i>=0;i--)ps(this.u[i],X.wide,this.up[i])}
}
