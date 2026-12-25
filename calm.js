// A calmer picture: what several pictures in a row are made into one of (shaders.js: taa), with two things taken over from Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission (src/engine/resolve.ts: lock and doubt).
//   calm(text)   changes the text of the shaders. it stops with an error when a mark is no longer there
// lock: a wire, a twig, a seam or a far fence is thinner than a dot, so one picture hits it and the next does not. held to what this one picture shows, it came and went. where the very same surface was seen a picture ago and hardly moves, its past is believed even though this picture says otherwise
// doubt: where the past had to be bent far to fit, it counts for less from then on, so that a shade or a glint that moves on leaves nothing behind it
export function calm(c){if(!c.includes('@fragment fn taa('))return c;const swap=(a,b)=>{if(c.split(a).length!==2)throw new Error('calm: not once in the shaders: '+a);c=c.replace(a,()=>b)};
  swap('let u=abs(q/ex);let mm=max(u.x,max(u.y,u.z));if(mm>1.){h=ce+q/mm;}',`let u=abs(q/ex);let mm=max(u.x,max(u.y,u.z));let h0_=h;if(mm>1.){h=ce+q/mm;}
 let was_=seen(textureLoad(b,clamp(vec2i(uv*hd_),vec2i(0),vec2i(hd_)-1),0).a);let same_=1.-smoothstep(.02,.05,abs(was_.x-zc)/zc);
 let lock_=smoothstep(.02,.20,abs(cur.x-m1.x)/max(m1.x,1e-3))*same_*select(smoothstep(10.,2.,fast),.8*smoothstep(4.,1.,fast),lf)*smoothstep(2.,8.,was_.y)*step(1e-7,dc);h=mix(h,h0_,lock_*.85);
 let doubt_=clamp((mm-1.)*.35,0.,.6)*(1.-lock_)*smoothstep(1.,6.,fast);`);
  swap('),0).a).y;let even=','),0).a).y*(1.-doubt_);let even=');
  return c}
